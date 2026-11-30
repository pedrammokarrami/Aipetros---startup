"""Background auto-enrichment worker for Tier-4 ('closest') search misses.

Enqueues missing gaming queries asynchronously (deduplicated + rate-limited),
generates structured tactics/buttons/Q&A via llm_router, validates strictly
through isolation.assert_isolated, and upserts into aigameria_api.sqlite.
"""
from __future__ import annotations

import queue
import re
import threading
import time
from datetime import datetime, timezone
from typing import Any, Callable

from . import db, isolation, llm_router

_ALNUM_RX = re.compile(r"[A-Za-z0-9\u0600-\u06FF]{2,}")


class EnrichmentWorker:
    def __init__(
        self,
        *,
        rate_limit_seconds: float = 8.0,
        generate_fn: Callable[..., dict[str, Any]] | None = None,
    ) -> None:
        self.rate_limit_seconds = rate_limit_seconds
        self.generate_fn = generate_fn or llm_router.generate_json
        self._queue: queue.Queue[dict[str, str]] = queue.Queue(maxsize=128)
        self._seen: set[str] = set()
        self._lock = threading.Lock()
        self._last_run_at = 0.0
        self._started = False
        self._thread: threading.Thread | None = None

    def ensure_started(self) -> None:
        with self._lock:
            if self._started:
                return
            self._started = True
            self._thread = threading.Thread(target=self._run_loop, name="aigameria-enrichment", daemon=True)
            self._thread.start()

    def enqueue_missing_topic(
        self,
        query: str,
        *,
        game_id: str = "",
        realm: str = "",
        lang: str = "en",
        start_worker: bool = True,
    ) -> bool:
        q = (query or "").strip()
        if len(q) < 3 or not _ALNUM_RX.search(q):
            return False
        gid = (game_id or "cs2").lower().strip() or "cs2"
        key = f"{gid}::{q.lower()}"
        with self._lock:
            if key in self._seen:
                return False
            if len(self._seen) > 2000:
                self._seen.clear()
            self._seen.add(key)

        if start_worker:
            self.ensure_started()
        try:
            self._queue.put_nowait({"query": q, "game_id": gid, "realm": realm or "general", "lang": lang or "en"})
            return True
        except queue.Full:
            return False

    def process_item(self, item: dict[str, str]) -> int:
        query = item["query"]
        gid = item["game_id"]
        now_iso = datetime.now(timezone.utc).isoformat()

        prompt = (
            f'Generate concise, accurate gaming knowledge for game_id="{gid}" matching query="{query}". '
            'Return strict JSON with key "records": list of objects '
            '[{"layer":"tactics"|"qa"|"controls","title":"...","body":"..."}]. '
            f'Never include football/soccer terms unless game_id is a football game.'
        )
        payload = self.generate_fn(
            prompt,
            required_keys=["records"],
            provider="free-gateway",
            max_tokens=900,
            timeout=35,
        )
        raw_records = payload.get("records") or []
        candidate_items: list[dict[str, Any]] = []
        for idx, rec in enumerate(raw_records[:6]):
            if not isinstance(rec, dict):
                continue
            title = str(rec.get("title") or "").strip()
            body = str(rec.get("body") or "").strip()
            layer = str(rec.get("layer") or "tactics").strip().lower()
            if layer not in ("tactics", "qa", "controls", "maps"):
                layer = "tactics"
            if not title or not body:
                continue
            candidate_items.append({
                "game_id": gid,
                "layer": layer,
                "title": title[:140],
                "body": body[:600],
                "idx": idx,
            })

        safe_items = isolation.assert_isolated(gid, candidate_items)
        if not safe_items:
            return 0

        conn = db.get_db()
        inserted = 0
        for it in safe_items:
            dedupe_key = f"auto::{gid}::{it['layer']}::{query.lower()[:40]}::{it['idx']}"
            conn.execute(
                """
                INSERT OR REPLACE INTO training_records
                  (dedupe_key, game_id, genre, platforms, layer, title, body, source, url, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    dedupe_key,
                    gid,
                    item.get("realm") or "general",
                    '["pc","ps5","xbox"]',
                    it["layer"],
                    it["title"],
                    it["body"],
                    "free_gateway_enrichment",
                    f"/game-database/{gid}/{it['layer']}.md",
                    now_iso,
                ),
            )
            inserted += 1
        conn.commit()
        return inserted

    def _run_loop(self) -> None:
        while True:
            item = self._queue.get()
            try:
                wait = self.rate_limit_seconds - (time.time() - self._last_run_at)
                if wait > 0:
                    time.sleep(wait)
                self._last_run_at = time.time()
                self.process_item(item)
            except Exception:
                # Never crash background enrichment thread
                pass
            finally:
                self._queue.task_done()


_DEFAULT_WORKER = EnrichmentWorker()


def enqueue_missing_topic(query: str, *, game_id: str = "", realm: str = "", lang: str = "en") -> bool:
    return _DEFAULT_WORKER.enqueue_missing_topic(query, game_id=game_id, realm=realm, lang=lang)
