import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  AudioLines,
  Camera,
  CameraOff,
  Check,
  Mic,
  MicOff,
  Plus,
  Send,
  Stethoscope,
  Upload,
} from 'lucide-react';
import { isRtlLanguageCode } from '../../data/worldLanguages';
import { resolveLocalizedText } from '../../types/api';
import { SPRINGS } from '../../motion/transitions';
import {
  ACOUSTIC_DEMO_TRIGGERS,
  INITIAL_PET_ROUTINE,
  PET_PROFILES,
  PET_RADAR_BLIPS,
  addPetRoutineTask,
  classifyPetAudioSpectrum,
  computeRoutineCompletionPct,
  evaluatePetPoseKeypoints,
  filterPetMatches,
  togglePetRoutineTask,
  type AcousticClassification,
  type AcousticDemoTrigger,
  type PetProfile,
  type PetRoutineTask,
} from './utils/acousticVisionEngine';
import { createPetAlertSignal, type NeuralSignal } from '../startups/utils/neuralCore';
import petCompanionImg from '../../assets/images/pet_obsidian_companion_1795813872218.jpg';

interface PetHubScreenProps {
  language: string;
  onSetLanguage: (lang: string) => void;
  onOpenBuildRoom: () => void;
  onEmitNeuralSignal: (signal: NeuralSignal) => void;
}

type PetTab = 'studio' | 'care' | 'social';
type StudioViewportMode = 'acoustic' | 'pose';
type PoseMode = 'relaxed' | 'playful' | 'guarded' | 'mobility-watch';
type RadarFilter = 'all' | 'playdate' | 'park' | 'vet';
type TemperamentFilter = 'all' | 'calm' | 'playful' | 'gentle';
type SpeciesFilter = 'all' | 'dog' | 'cat';

export function PetHubScreen({
  language,
  onEmitNeuralSignal,
}: PetHubScreenProps) {
  const isRtl = isRtlLanguageCode(language);
  const [activeTab, setActiveTab] = useState<PetTab>('studio');
  const [viewportMode, setViewportMode] = useState<StudioViewportMode>('acoustic');

  // --- Live Acoustic & Waveform State ---
  const [micActive, setMicActive] = useState(false);
  const [micStatusNote, setMicStatusNote] = useState<string | null>(null);
  const [activeTriggerId, setActiveTriggerId] = useState<string>(ACOUSTIC_DEMO_TRIGGERS[0].id);
  const [classification, setClassification] = useState<AcousticClassification>(() =>
    classifyPetAudioSpectrum(
      ACOUSTIC_DEMO_TRIGGERS[0].baseHz,
      ACOUSTIC_DEMO_TRIGGERS[0].energyNorm,
      ACOUSTIC_DEMO_TRIGGERS[0].modHz,
    ),
  );

  const spectrogramCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const simParamsRef = useRef<{ baseHz: number; modHz: number; energyNorm: number }>({
    baseHz: ACOUSTIC_DEMO_TRIGGERS[0].baseHz,
    modHz: ACOUSTIC_DEMO_TRIGGERS[0].modHz,
    energyNorm: ACOUSTIC_DEMO_TRIGGERS[0].energyNorm,
  });
  const micActiveRef = useRef(false);

  // --- Camera Pose & Body-Language State ---
  const [poseMode, setPoseMode] = useState<PoseMode>('relaxed');
  const [poseCamActive, setPoseCamActive] = useState(false);
  const [poseUploadPreview, setPoseUploadPreview] = useState<string | null>(null);
  const poseVideoRef = useRef<HTMLVideoElement | null>(null);
  const poseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const poseStreamRef = useRef<MediaStream | null>(null);
  const poseFileRef = useRef<HTMLInputElement | null>(null);

  const [activeProfileId, setActiveProfileId] = useState<string>(PET_PROFILES[0].id);
  const activeProfile: PetProfile = useMemo(
    () => PET_PROFILES.find((p) => p.id === activeProfileId) ?? PET_PROFILES[0],
    [activeProfileId],
  );

  // --- Daily Care Routine & Social Hub State ---
  const [routineTasks, setRoutineTasks] = useState<PetRoutineTask[]>(INITIAL_PET_ROUTINE);
  const [newTaskTime, setNewTaskTime] = useState('15:30');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<PetRoutineTask['category']>('play');

  const [radarFilter, setRadarFilter] = useState<RadarFilter>('all');
  const [temperamentFilter, setTemperamentFilter] = useState<TemperamentFilter>('all');
  const [speciesFilter, setSpeciesFilter] = useState<SpeciesFilter>('all');
  const [selectedBlipId, setSelectedBlipId] = useState<string>(PET_RADAR_BLIPS[0].id);
  const [invitedBlipIds, setInvitedBlipIds] = useState<string[]>([]);
  const [triagePrompt, setTriagePrompt] = useState('');
  const [triageReply, setTriageReply] = useState<string | null>(null);
  const [triageLoading, setTriageLoading] = useState(false);
  const triageInputRef = useRef<HTMLInputElement | null>(null);

  const poseTelemetry = useMemo(() => evaluatePetPoseKeypoints(poseMode), [poseMode]);
  const routineProgressPct = useMemo(
    () => computeRoutineCompletionPct(routineTasks),
    [routineTasks],
  );

  const filteredBlips = useMemo(
    () =>
      filterPetMatches(
        PET_RADAR_BLIPS,
        radarFilter,
        temperamentFilter,
        speciesFilter,
      ),
    [radarFilter, temperamentFilter, speciesFilter],
  );

  const selectedBlip =
    filteredBlips.find((b) => b.id === selectedBlipId) ??
    filteredBlips[0] ??
    PET_RADAR_BLIPS[0];

  useEffect(() => {
    micActiveRef.current = micActive;
  }, [micActive]);

  const stopMic = useCallback(() => {
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    analyserRef.current = null;
    setMicActive(false);
  }, []);

  const startMic = useCallback(async () => {
    setMicStatusNote(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicStatusNote(
        isRtl
          ? 'میکروفون در دسترس نیست — حالت سنتز صوتی آزمایشی فعال ماند.'
          : 'Microphone unavailable — continuing with live synthesized audio triggers.',
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current ?? new AudioCtx();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);
      micStreamRef.current = stream;
      analyserRef.current = analyser;
      setMicActive(true);
    } catch {
      setMicStatusNote(
        isRtl
          ? 'دسترسی میکروفون داده نشد — طیف‌نگار در حالت شبیه‌سازی صوتی اجرا می‌شود.'
          : 'Mic permission declined — running transparently in Demo Synth mode.',
      );
      setMicActive(false);
    }
  }, [isRtl]);

  const triggerAcousticDemo = useCallback(
    (trigger: AcousticDemoTrigger) => {
      setActiveTriggerId(trigger.id);
      simParamsRef.current = {
        baseHz: trigger.baseHz,
        modHz: trigger.modHz,
        energyNorm: trigger.energyNorm,
      };
      const nextClass = classifyPetAudioSpectrum(
        trigger.baseHz,
        trigger.energyNorm,
        trigger.modHz,
      );
      setClassification(nextClass);

      if (nextClass.needsAlert) {
        onEmitNeuralSignal(
          createPetAlertSignal(
            resolveLocalizedText(nextClass.label, 'en'),
            nextClass.confidencePct,
          ),
        );
      }

      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = audioCtxRef.current ?? new AudioCtx();
        audioCtxRef.current = ctx;
        if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = trigger.baseHz < 200 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(Math.min(1400, trigger.baseHz), ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(80, Math.min(1600, trigger.baseHz * 0.82)),
          ctx.currentTime + 0.25,
        );
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      } catch {
        // Ignore headless autoplay constraints
      }
    },
    [onEmitNeuralSignal],
  );

  const handleSelectProfile = useCallback(
    (profile: PetProfile) => {
      setActiveProfileId(profile.id);
      setPoseMode(profile.defaultPoseMode);
      const defaultTrigger = ACOUSTIC_DEMO_TRIGGERS.find(
        (t) => t.id === profile.defaultTriggerId,
      );
      if (defaultTrigger) {
        triggerAcousticDemo(defaultTrigger);
      }
    },
    [triggerAcousticDemo],
  );

  const stopPoseCamera = useCallback(() => {
    if (poseStreamRef.current) {
      poseStreamRef.current.getTracks().forEach((t) => t.stop());
      poseStreamRef.current = null;
    }
    if (poseVideoRef.current) poseVideoRef.current.srcObject = null;
    setPoseCamActive(false);
  }, []);

  const startPoseCamera = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      poseStreamRef.current = stream;
      if (poseVideoRef.current) {
        poseVideoRef.current.srcObject = stream;
        await poseVideoRef.current.play().catch(() => {});
      }
      setPoseCamActive(true);
    } catch {
      setPoseCamActive(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab !== 'studio' || viewportMode !== 'acoustic') stopMic();
    if (activeTab !== 'studio' || viewportMode !== 'pose') stopPoseCamera();
    return () => {
      stopMic();
      stopPoseCamera();
    };
  }, [activeTab, viewportMode, stopMic, stopPoseCamera]);

  // Live Scrolling Acoustic Spectrogram + Time-Domain Waveform Canvas
  useEffect(() => {
    if (activeTab !== 'studio' || viewportMode !== 'acoustic') return;
    let rafId = 0;
    let lastMicClassify = performance.now();
    const binsCount = 36;
    const maxCols = 96;

    const historyCols: number[][] = Array.from({ length: maxCols }, (_, colIdx) => {
      const { baseHz, modHz, energyNorm } = simParamsRef.current;
      const tSim = colIdx * 0.04;
      const pulse = 0.62 + 0.38 * Math.sin(tSim * modHz * Math.PI);
      const centerBin = Math.min(binsCount - 3, Math.max(2, (baseHz / 2000) * binsCount));
      return Array.from({ length: binsCount }, (_, b) => {
        const dist = Math.abs(b - centerBin);
        const primary = Math.exp(-(dist * dist) / 14) * energyNorm * pulse;
        const harmonic = Math.exp(-Math.pow(b - centerBin * 1.6, 2) / 18) * energyNorm * 0.4;
        const floor = 0.04 + 0.025 * Math.sin(tSim * 2.1 + b * 0.6);
        return Math.min(1, primary + harmonic + floor);
      });
    });

    let lastDrawTime = 0;

    const drawSpectrogram = (now: number) => {
      if (now - lastDrawTime < 40) {
        rafId = requestAnimationFrame(drawSpectrogram);
        return;
      }
      lastDrawTime = now;

      const canvas = spectrogramCanvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(drawSpectrogram);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const tw = Math.round(rect.width * dpr);
        const th = Math.round(rect.height * dpr);
        if (canvas.width !== tw || canvas.height !== th) {
          canvas.width = tw;
          canvas.height = th;
        }
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(drawSpectrogram);
        return;
      }

      const w = canvas.width;
      const h = canvas.height;
      const col = new Array<number>(binsCount).fill(0);
      let timeSamples: number[] | null = null;

      if (micActiveRef.current && analyserRef.current && audioCtxRef.current) {
        const analyser = analyserRef.current;
        const freqData = new Uint8Array(analyser.frequencyBinCount);
        const waveData = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(waveData);
        timeSamples = Array.from(waveData, (v) => (v - 128) / 128);

        let weightedHz = 0;
        let magSum = 0;
        const binHz = audioCtxRef.current.sampleRate / analyser.fftSize;
        for (let i = 0; i < binsCount; i++) {
          const idx = Math.min(freqData.length - 1, Math.floor((i / binsCount) * 48));
          const v = freqData[idx] / 255;
          col[i] = v;
          weightedHz += idx * binHz * v;
          magSum += v;
        }
        if (now - lastMicClassify > 700 && magSum > 1.8) {
          lastMicClassify = now;
          const centroid = Math.max(90, weightedHz / magSum);
          const avgEnergy = Math.min(1, magSum / (binsCount * 0.45));
          setClassification(classifyPetAudioSpectrum(centroid, avgEnergy, 3.8));
        }
      } else {
        const { baseHz, modHz, energyNorm } = simParamsRef.current;
        const t = now * 0.001;
        const pulse = 0.65 + 0.35 * Math.sin(t * modHz * Math.PI);
        const centerBin = Math.min(binsCount - 3, Math.max(2, (baseHz / 2000) * binsCount));
        for (let i = 0; i < binsCount; i++) {
          const dist = Math.abs(i - centerBin);
          const primary = Math.exp(-(dist * dist) / 14) * energyNorm * pulse;
          const harmonic = Math.exp(-Math.pow(i - centerBin * 1.6, 2) / 18) * energyNorm * 0.4;
          const floor = 0.04 + 0.03 * Math.sin(t * 2.5 + i * 0.7);
          col[i] = Math.min(1, primary + harmonic + floor);
        }
      }

      historyCols.push(col);
      if (historyCols.length > maxCols) historyCols.shift();

      ctx.fillStyle = '#06090F';
      ctx.fillRect(0, 0, w, h);

      const specHeight = h * 0.64;
      const colW = w / maxCols;
      const binH = specHeight / binsCount;

      for (let x = 0; x < historyCols.length; x++) {
        const c = historyCols[x];
        const px = x * colW;
        for (let b = 0; b < binsCount; b++) {
          const val = c[b];
          if (val < 0.05) continue;
          const py = specHeight - (b + 1) * binH;
          if (val > 0.66) {
            ctx.fillStyle = `rgba(251, 191, 36, ${val * 0.92})`;
          } else if (val > 0.32) {
            ctx.fillStyle = `rgba(45, 212, 191, ${val * 0.85})`;
          } else {
            ctx.fillStyle = `rgba(20, 184, 166, ${val * 0.52})`;
          }
          ctx.fillRect(px, py, Math.ceil(colW + 0.5), Math.ceil(binH + 0.5));
        }
      }

      // Live crisp acoustic waveform ribbon below spectrogram
      const waveCenterY = h * 0.78;
      const waveAmp = h * 0.1;
      const { baseHz, modHz, energyNorm } = simParamsRef.current;
      const t = now * 0.004;

      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1 * dpr;
      ctx.beginPath();
      ctx.moveTo(0, waveCenterY);
      ctx.lineTo(w, waveCenterY);
      ctx.stroke();

      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2 * dpr;
      ctx.shadowColor = 'rgba(251,191,36,0.45)';
      ctx.shadowBlur = 8 * dpr;
      ctx.beginPath();
      const wavePts = timeSamples ? timeSamples.length : 120;
      for (let i = 0; i < wavePts; i++) {
        const sx = (i / (wavePts - 1)) * w;
        const yNorm = timeSamples
          ? timeSamples[i]
          : Math.sin(i * 0.25 + t * (baseHz / 320)) *
            Math.sin((i / wavePts) * Math.PI) *
            (0.45 + 0.55 * Math.sin(t * modHz * 0.3)) *
            energyNorm;
        const sy = waveCenterY + yNorm * waveAmp;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      rafId = requestAnimationFrame(drawSpectrogram);
    };

    rafId = requestAnimationFrame(drawSpectrogram);
    return () => cancelAnimationFrame(rafId);
  }, [activeTab, viewportMode]);

  // 12-Point Pet Pose Keypoint Skeleton Canvas
  useEffect(() => {
    if (activeTab !== 'studio' || viewportMode !== 'pose') return;
    let rafId = 0;

    const drawPoseHud = (now: number) => {
      const canvas = poseCanvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(drawPoseHud);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const tw = Math.round(rect.width * dpr);
        const th = Math.round(rect.height * dpr);
        if (canvas.width !== tw || canvas.height !== th) {
          canvas.width = tw;
          canvas.height = th;
        }
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(drawPoseHud);
        return;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const t = now * 0.0028;
      const breath = Math.sin(t) * 0.008;
      const wag =
        poseMode === 'playful'
          ? Math.sin(t * 3.8) * 0.045
          : poseMode === 'relaxed'
            ? Math.sin(t * 1.4) * 0.018
            : 0;
      const earOffset =
        poseMode === 'guarded'
          ? -0.055
          : poseMode === 'playful'
            ? 0.04
            : poseMode === 'mobility-watch'
              ? -0.02
              : 0.015;
      const chestDrop = poseMode === 'playful' ? 0.065 : 0;
      const rearLift = poseMode === 'mobility-watch' ? -0.04 : 0;
      const tailY =
        poseMode === 'guarded'
          ? 0.64
          : poseMode === 'playful'
            ? 0.28
            : poseMode === 'mobility-watch'
              ? 0.56
              : 0.39;

      const pts: Array<[number, number]> = [
        [0.24, 0.34 + chestDrop],
        [0.31, 0.24 + chestDrop - earOffset],
        [0.35, 0.25 + chestDrop - earOffset * 0.8],
        [0.36, 0.38 + chestDrop],
        [0.45, 0.45 + chestDrop + breath],
        [0.57, 0.44 + breath],
        [0.69, 0.45 + rearLift],
        [0.82 + wag, tailY],
        [0.42, 0.72],
        [0.49, 0.74],
        [0.67, 0.73 + rearLift],
        [0.74, 0.71],
      ];

      const edges: Array<[number, number]> = [
        [0, 3], [1, 3], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7],
        [4, 8], [4, 9], [6, 10], [6, 11],
      ];

      const isAlert = poseMode === 'guarded' || poseMode === 'mobility-watch';
      ctx.save();
      ctx.strokeStyle = isAlert ? '#FBBF24' : '#2DD4BF';
      ctx.lineWidth = 2.2 * dpr;
      ctx.shadowColor = isAlert ? 'rgba(251,191,36,0.45)' : 'rgba(45,212,191,0.45)';
      ctx.shadowBlur = 8 * dpr;
      for (const [a, b] of edges) {
        ctx.beginPath();
        ctx.moveTo(pts[a][0] * w, pts[a][1] * h);
        ctx.lineTo(pts[b][0] * w, pts[b][1] * h);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      for (let i = 0; i < pts.length; i++) {
        const px = pts[i][0] * w;
        const py = pts[i][1] * h;
        const highlightLimb = poseMode === 'mobility-watch' && (i === 6 || i === 10);
        ctx.fillStyle = highlightLimb ? '#FB7185' : i === 7 || i === 1 ? '#FBBF24' : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(px, py, (highlightLimb ? 5 : 3.5) * dpr, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = `600 ${11 * dpr}px ui-monospace, SFMono-Regular, monospace`;
      ctx.fillStyle = '#FDE68A';
      ctx.fillText(
        `EAR ${poseTelemetry.earPitchDeg > 0 ? '+' : ''}${poseTelemetry.earPitchDeg}°`,
        pts[1][0] * w - 24 * dpr,
        pts[1][1] * h - 12 * dpr,
      );
      ctx.fillStyle = '#99F6E4';
      ctx.fillText(
        `TAIL ${poseTelemetry.tailVectorDeg > 0 ? '+' : ''}${poseTelemetry.tailVectorDeg}°`,
        pts[7][0] * w - 26 * dpr,
        pts[7][1] * h - 12 * dpr,
      );
      ctx.restore();

      rafId = requestAnimationFrame(drawPoseHud);
    };

    rafId = requestAnimationFrame(drawPoseHud);
    return () => cancelAnimationFrame(rafId);
  }, [activeTab, viewportMode, poseMode, poseTelemetry.earPitchDeg, poseTelemetry.tailVectorDeg]);

  const handleAddRoutineTask = () => {
    if (!newTaskTitle.trim()) return;
    setRoutineTasks((prev) =>
      addPetRoutineTask(prev, newTaskTime, newTaskTitle, newTaskCategory),
    );
    setNewTaskTitle('');
  };

  const handleAskVetTriage = async () => {
    const q = triagePrompt.trim();
    if (!q) return;
    setTriageLoading(true);
    setTriageReply(null);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `AI Petros Pet Vet Triage (Acoustic: ${resolveLocalizedText(classification.label, 'en')} @ ${classification.dominantHz}Hz; Pose: ${resolveLocalizedText(poseTelemetry.postureLabel, 'en')}). Owner asks: ${q}. Give calm, practical observation checks and when to contact a vet.`,
          language,
        }),
      });
      if (!res.ok) throw new Error('offline');
      const data = (await res.json()) as { reply?: string };
      setTriageReply(
        data.reply ||
          (isRtl
            ? 'رنگ لثه، تعداد تنفس در استراحت و آب‌نوشی را بررسی کنید؛ در صورت تکرار بی‌قراری یا لنگش با کلینیک شبانه‌روزی Harbor تماس بگیرید.'
            : 'Check gum moisture, resting breaths (<30/min), and appetite. Contact Harbor 24/7 Vet Clinic if pain vocalizations or limping persist.'),
      );
    } catch {
      setTriageReply(
        isRtl
          ? 'بر اساس داده‌های صوتی و حرکتی زنده: پنجه و گوش را به آرامی بررسی کنید، محیط را آرام نگه دارید و در صورت تداوم علامت با دامپزشک ۲۴ ساعته تماس بگیرید.'
          : 'Based on live vocal & posture telemetry: gently inspect paws/ears without pressure, lower room noise, and reach Harbor 24/7 Vet Clinic (1.8 km away) if signs persist.',
      );
    } finally {
      setTriageLoading(false);
    }
  };

  const tabs: Array<{ id: PetTab; label: string }> = [
    {
      id: 'studio',
      label: isRtl ? 'پایش زنده صدا و حرکت' : 'Live Monitor',
    },
    {
      id: 'care',
      label: isRtl ? 'مفسر رفتار و مراقبت' : 'Decoder & Care',
    },
    {
      id: 'social',
      label: isRtl ? 'اجتماع و قرار بازی پت' : 'Social & Playdates',
    },
  ];

  return (
    <div
      data-testid="pet-hub-screen"
      className="relative min-h-[calc(100vh-54px)] w-full overflow-x-clip bg-[#07090D] text-slate-100"
    >
      {/* Editorial Sub-Bar + Interactive Pet Profile Switcher */}
      <div className="border-b border-white/[0.07] bg-[#07090D]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 pt-4 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-4 pb-3.5">
            <div>
              <h1 className="font-display text-xl font-semibold tracking-tight text-white sm:text-2xl">
                {isRtl ? 'پتروس پت' : 'AI Petros Pet'}
              </h1>
              <p className="mt-0.5 text-xs text-slate-400">
                {activeProfile.name} · {resolveLocalizedText(activeProfile.breed, language)} ·{' '}
                {resolveLocalizedText(activeProfile.moodPreset, language)}
              </p>
            </div>

            {/* Tactile Pet Profile Switcher */}
            <div
              role="group"
              aria-label="Active pet profile"
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1"
            >
              {PET_PROFILES.map((prof) => {
                const selected = prof.id === activeProfile.id;
                return (
                  <button
                    key={prof.id}
                    type="button"
                    data-testid={`pet-profile-${prof.id}`}
                    onClick={() => handleSelectProfile(prof)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      selected
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    {prof.name}{' '}
                    <span className={selected ? 'text-slate-800' : 'text-slate-500'}>
                      ({prof.species === 'dog' ? (isRtl ? 'سگ' : 'Dog') : isRtl ? 'گربه' : 'Cat'})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <nav className="no-scrollbar flex items-center gap-6 overflow-x-auto" aria-label="Pet sections">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`pet-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative shrink-0 whitespace-nowrap pb-3.5 text-sm font-medium transition-colors ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                  {active && (
                    <motion.span
                      layoutId="pet-section-underline"
                      transition={SPRINGS.snappy}
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-amber-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* TAB 1: LIVE ACOUSTIC & BEHAVIOR STUDIO */}
      {activeTab === 'studio' && (
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={SPRINGS.layout}
          className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-12"
        >
          {/* Full-Bleed Acoustic / Pose Spatial Stage */}
          <div className="relative flex min-h-[480px] flex-col justify-between overflow-hidden border-b border-white/[0.07] bg-[#06090F] lg:col-span-8 lg:min-h-[640px] lg:border-b-0 lg:border-e">
            {/* Stage Media / Canvas */}
            {viewportMode === 'acoustic' ? (
              <canvas
                ref={spectrogramCanvasRef}
                data-testid="pet-spectrogram-canvas"
                className="absolute inset-0 h-full w-full"
              />
            ) : (
              <>
                <img
                  src={poseUploadPreview ?? petCompanionImg}
                  alt="Pet companion body-language stage"
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity ${
                    poseCamActive ? 'opacity-0' : 'opacity-65'
                  }`}
                />
                <video
                  ref={poseVideoRef}
                  muted
                  playsInline
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity ${
                    poseCamActive ? 'opacity-90' : 'pointer-events-none opacity-0'
                  }`}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06090F] via-transparent to-[#06090F]/55" />
                <canvas
                  ref={poseCanvasRef}
                  data-testid="pet-pose-canvas"
                  className="absolute inset-0 h-full w-full"
                />
              </>
            )}

            {/* Floating Top Stage Mode Toggle + Telemetry Transparency */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-5 pt-4 sm:px-6">
              <div className="inline-flex rounded-xl border border-white/12 bg-black/55 p-1 backdrop-blur-xl">
                <button
                  type="button"
                  data-testid="pet-mode-acoustic"
                  onClick={() => setViewportMode('acoustic')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    viewportMode === 'acoustic'
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <AudioLines className="h-3.5 w-3.5" />
                  <span>{isRtl ? 'طیف‌نگار صدا' : 'Acoustic Spectrogram'}</span>
                </button>
                <button
                  type="button"
                  data-testid="pet-mode-pose"
                  onClick={() => setViewportMode('pose')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    viewportMode === 'pose'
                      ? 'bg-teal-400 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Activity className="h-3.5 w-3.5" />
                  <span>{isRtl ? 'زبان بدن دوربین' : 'Body-Language Pose'}</span>
                </button>
              </div>

              <span className="font-mono text-xs tabular-nums text-amber-200/90">
                {viewportMode === 'acoustic'
                  ? `${micActive ? 'Live Mic' : 'Demo Synth'} · ${classification.dominantHz} Hz · ${classification.energyDb} dB`
                  : `Symmetry ${poseTelemetry.mobilitySymmetryPct}% · Spine ${poseTelemetry.spineTensionPct}%`}
              </span>
            </div>

            {/* Minimal Floating Bottom Controls */}
            <div className="relative z-10 mt-auto px-5 pb-5 sm:px-6">
              {micStatusNote && viewportMode === 'acoustic' && (
                <p className="mb-2 text-xs text-teal-200/90">{micStatusNote}</p>
              )}

              {viewportMode === 'acoustic' ? (
                <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/[0.1] bg-[#070B12]/80 p-3 backdrop-blur-xl">
                  <button
                    type="button"
                    data-testid="pet-mic-toggle-btn"
                    onClick={() => (micActive ? stopMic() : void startMic())}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      micActive
                        ? 'bg-rose-500/20 text-rose-200'
                        : 'bg-teal-400 text-slate-950 hover:bg-teal-300'
                    }`}
                  >
                    {micActive ? (
                      <>
                        <MicOff className="h-3.5 w-3.5" />
                        <span>{isRtl ? 'توقف میکروفون' : 'Stop Mic'}</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5" />
                        <span>{isRtl ? 'شنود زنده میکروفون' : 'Listen via Mic'}</span>
                      </>
                    )}
                  </button>

                  <span className="mx-1 hidden h-5 w-px bg-white/10 sm:inline-block" />

                  <div className="flex flex-wrap gap-1.5">
                    {ACOUSTIC_DEMO_TRIGGERS.map((trigger) => {
                      const active = activeTriggerId === trigger.id && !micActive;
                      return (
                        <button
                          key={trigger.id}
                          type="button"
                          data-testid={`pet-acoustic-trigger-${trigger.id}`}
                          onClick={() => triggerAcousticDemo(trigger)}
                          className={`whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                            active
                              ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                              : 'border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                          }`}
                        >
                          {resolveLocalizedText(trigger.label, language)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.1] bg-[#070B12]/80 p-3 backdrop-blur-xl">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => (poseCamActive ? stopPoseCamera() : void startPoseCamera())}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-teal-300"
                    >
                      {poseCamActive ? (
                        <>
                          <CameraOff className="h-3.5 w-3.5" />
                          <span>{isRtl ? 'توقف دوربین' : 'Stop Camera'}</span>
                        </>
                      ) : (
                        <>
                          <Camera className="h-3.5 w-3.5" />
                          <span>{isRtl ? 'دوربین زنده' : 'Live Camera'}</span>
                        </>
                      )}
                    </button>
                    <input
                      ref={poseFileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') setPoseUploadPreview(reader.result);
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => poseFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-xs font-medium text-slate-200 hover:border-white/30"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{isRtl ? 'آپلود عکس' : 'Upload Photo'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['relaxed', isRtl ? 'آرام' : 'Balanced'],
                        ['playful', isRtl ? 'بازی' : 'Play Bow'],
                        ['guarded', isRtl ? 'استرس' : 'Guarded'],
                        ['mobility-watch', isRtl ? 'پایش لنگش' : 'Mobility Watch'],
                      ] as Array<[PoseMode, string]>
                    ).map(([mode, label]) => (
                      <button
                        key={mode}
                        type="button"
                        data-testid={`pet-pose-mode-${mode}`}
                        onClick={() => setPoseMode(mode)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                          poseMode === mode
                            ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                            : 'border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Hairline-Divided Behavior Insight & Care Steps Rail */}
          <aside className="flex flex-col justify-between bg-[#080B11] lg:col-span-4">
            <div className="divide-y divide-white/[0.07]">
              {/* Decoded Vocal / Posture Insight */}
              <div className="p-6" data-testid="pet-acoustic-result">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-amber-300">
                    {viewportMode === 'acoustic'
                      ? isRtl
                        ? 'تشخیص صوتی زنده'
                        : 'Vocal Behavior Readout'
                      : isRtl
                        ? 'تحلیل زبان بدن'
                        : 'Body-Language Insight'}
                  </span>
                  <span className="font-mono tabular-nums text-slate-300">
                    {viewportMode === 'acoustic'
                      ? `${classification.confidencePct}% confidence`
                      : `${poseTelemetry.mobilitySymmetryPct}% symmetry`}
                  </span>
                </div>

                <h2 className="mt-2 font-display text-xl font-semibold text-white">
                  {viewportMode === 'acoustic'
                    ? resolveLocalizedText(classification.label, language)
                    : resolveLocalizedText(poseTelemetry.postureLabel, language)}
                </h2>

                {/* Calibrated Confidence / Tension Bar */}
                <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full transition-all duration-500 ${
                      classification.needsAlert || poseTelemetry.alertFlag
                        ? 'bg-amber-400'
                        : 'bg-teal-400'
                    }`}
                    style={{
                      width: `${
                        viewportMode === 'acoustic'
                          ? classification.confidencePct
                          : poseTelemetry.mobilitySymmetryPct
                      }%`,
                    }}
                  />
                </div>

                <p className="mt-3.5 text-sm leading-relaxed text-slate-300">
                  {viewportMode === 'acoustic'
                    ? resolveLocalizedText(classification.interpretation, language)
                    : poseTelemetry.alertFlag
                      ? resolveLocalizedText(poseTelemetry.alertFlag, language)
                      : isRtl
                        ? 'زاویه گوش، ستون فقرات و تقارن حرکتی متعادل و بدون نشانه درد است.'
                        : 'Ear carriage, spine alignment, and gait symmetry indicate relaxed comfort with no pain-guarding.'}
                </p>
              </div>

              {/* Telemetry Numbers Strip */}
              <div className="grid grid-cols-2 divide-x divide-white/[0.07]">
                <div className="p-5">
                  <span className="text-xs text-slate-400">
                    {viewportMode === 'acoustic'
                      ? isRtl
                        ? 'فرکانس غالب'
                        : 'Dominant Frequency'
                      : isRtl
                        ? 'زاویه گوش'
                        : 'Ear Pitch'}
                  </span>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-amber-200">
                    {viewportMode === 'acoustic'
                      ? `${classification.dominantHz} Hz`
                      : `${poseTelemetry.earPitchDeg > 0 ? '+' : ''}${poseTelemetry.earPitchDeg}°`}
                  </p>
                </div>
                <div className="p-5">
                  <span className="text-xs text-slate-400">
                    {viewportMode === 'acoustic'
                      ? isRtl
                        ? 'شدت صوت'
                        : 'Acoustic Energy'
                      : isRtl
                        ? 'بردار دم'
                        : 'Tail Vector'}
                  </span>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-teal-200">
                    {viewportMode === 'acoustic'
                      ? `${classification.energyDb} dB`
                      : `${poseTelemetry.tailVectorDeg > 0 ? '+' : ''}${poseTelemetry.tailVectorDeg}°`}
                  </p>
                </div>
              </div>

              {/* Actionable Care Steps (Play | Calm | Routine | Vet Check) */}
              <div className="p-6">
                <span className="text-xs font-medium text-teal-300">
                  {isRtl ? 'گام‌های مراقبتی پیشنهادی' : 'Actionable Care Steps'}
                </span>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                  {resolveLocalizedText(classification.action, language)}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  <span className="font-medium text-amber-300">{activeProfile.name}: </span>
                  {resolveLocalizedText(activeProfile.careFocus, language)}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('social');
                      setRadarFilter('playdate');
                    }}
                    className="rounded-xl border border-white/12 px-3 py-2.5 text-start text-xs font-medium text-slate-200 transition hover:border-amber-400/45 hover:bg-amber-500/10"
                  >
                    <span className="block font-semibold text-white">
                      {isRtl ? 'بازی و قرار محلی' : 'Playdate Match'}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {isRtl ? 'یافتن هم‌بازی' : 'Find local match'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onEmitNeuralSignal(
                        createPetAlertSignal(
                          resolveLocalizedText(classification.label, 'en'),
                          classification.confidencePct,
                        ),
                      )
                    }
                    className="rounded-xl border border-white/12 px-3 py-2.5 text-start text-xs font-medium text-slate-200 transition hover:border-teal-400/45 hover:bg-teal-500/10"
                  >
                    <span className="block font-semibold text-white">
                      {isRtl ? 'آرام‌سازی صوتی' : 'Calm Audio'}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {isRtl ? 'ارسال به موزیک پتروس' : 'Queue ambient audio'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('care')}
                    className="rounded-xl border border-white/12 px-3 py-2.5 text-start text-xs font-medium text-slate-200 transition hover:border-white/30"
                  >
                    <span className="block font-semibold text-white">
                      {isRtl ? 'برنامه مراقبت' : 'Daily Care'}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {routineProgressPct}% {isRtl ? 'تکمیل امروز' : 'completed today'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('care');
                      window.setTimeout(() => triageInputRef.current?.focus(), 120);
                    }}
                    className="rounded-xl border border-white/12 px-3 py-2.5 text-start text-xs font-medium text-slate-200 transition hover:border-rose-400/45 hover:bg-rose-500/10"
                  >
                    <span className="block font-semibold text-white">
                      {isRtl ? 'بررسی دامپزشکی' : 'Vet Check'}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {isRtl ? 'تریاژ و راهنما' : 'AI triage & care'}
                    </span>
                  </button>
                </div>

                {poseTelemetry.alertFlag && (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-100">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <span>{resolveLocalizedText(poseTelemetry.alertFlag, language)}</span>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </motion.section>
      )}

      {/* TAB 2: DECODER & DAILY CARE CHECKLIST */}
      {activeTab === 'care' && (
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={SPRINGS.layout}
          className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-12"
        >
          {/* Left Column: Smart Daily Routine & Care Checklist */}
          <div className="border-b border-white/[0.07] p-6 sm:p-8 lg:col-span-7 lg:border-b-0 lg:border-e">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  {activeProfile.name} ·{' '}
                  {isRtl ? 'برنامه هوشمند مراقبت روزانه' : 'Smart Daily Care Checklist'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {isRtl
                    ? 'بازی، تغذیه، پیاده‌روی و چک سلامت را تیک بزنید یا یادآور جدید اضافه کنید.'
                    : 'Check off play, feeding, walks & wellness routines or add custom reminders.'}
                </p>
              </div>
              <span
                data-testid="pet-routine-progress"
                className="font-mono text-lg font-semibold tabular-nums text-amber-300"
              >
                {routineProgressPct}%
              </span>
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-amber-400 transition-all duration-300"
                style={{ width: `${routineProgressPct}%` }}
              />
            </div>

            <div
              data-testid="pet-routine-list"
              className="mt-5 divide-y divide-white/[0.07] border-y border-white/[0.07]"
            >
              {routineTasks.map((task) => (
                <div key={task.id} className="flex items-center gap-3.5 py-3.5">
                  <button
                    type="button"
                    data-testid={`pet-routine-toggle-${task.id}`}
                    aria-label={`Toggle ${resolveLocalizedText(task.title, language)}`}
                    onClick={() =>
                      setRoutineTasks((prev) => togglePetRoutineTask(prev, task.id))
                    }
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                      task.completed
                        ? 'border-amber-400 bg-amber-400 text-slate-950'
                        : 'border-white/25 hover:border-amber-400'
                    }`}
                  >
                    {task.completed && <Check className="h-3.5 w-3.5" />}
                  </button>

                  <span className="w-12 shrink-0 font-mono text-xs font-semibold tabular-nums text-teal-300">
                    {task.time}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm ${
                        task.completed ? 'text-slate-500 line-through' : 'text-white'
                      }`}
                    >
                      {resolveLocalizedText(task.title, language)}
                    </p>
                  </div>

                  <span className="text-xs capitalize text-slate-500">{task.category}</span>
                </div>
              ))}
            </div>

            {/* Add Custom Care Task */}
            <div className="mt-5 flex flex-wrap gap-2">
              <input
                type="time"
                aria-label="Care task time"
                value={newTaskTime}
                onChange={(e) => setNewTaskTime(e.target.value)}
                className="rounded-xl border border-white/12 bg-white/[0.03] px-3 py-2 font-mono text-xs text-white focus:border-amber-400/50 focus:outline-none"
              />
              <input
                type="text"
                data-testid="pet-routine-input"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddRoutineTask();
                }}
                placeholder={
                  isRtl ? 'کار مراقبتی جدید اضافه کنید...' : 'Add play, feeding, or wellness check...'
                }
                className="min-w-[180px] flex-1 rounded-xl border border-white/12 bg-white/[0.03] px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
              />
              <select
                aria-label="Care task category"
                value={newTaskCategory}
                onChange={(e) =>
                  setNewTaskCategory(e.target.value as PetRoutineTask['category'])
                }
                className="rounded-xl border border-white/12 bg-[#0B1018] px-2.5 py-2 text-xs text-slate-200 focus:outline-none"
              >
                <option value="walk">Walk</option>
                <option value="meal">Feeding</option>
                <option value="play">Play</option>
                <option value="care">Wellness</option>
              </select>
              <button
                type="button"
                data-testid="pet-routine-add-btn"
                onClick={handleAddRoutineTask}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isRtl ? 'افزودن' : 'Add'}</span>
              </button>
            </div>
          </div>

          {/* Right Column: Profile Decoder Summary + Instant AI Vet Check */}
          <div className="divide-y divide-white/[0.07] bg-[#080B11] lg:col-span-5">
            <div className="p-6 sm:p-8">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-white">
                  {activeProfile.name} · {resolveLocalizedText(activeProfile.ageLabel, language)}
                </h3>
                <span className="font-mono text-xs text-amber-300">
                  {classification.dominantHz} Hz
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {activeProfile.temperamentTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <p className="mt-4 text-xs font-medium text-teal-300">
                {isRtl ? 'توصیه اختصاصی امروز' : 'Personalized Care Focus'}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-slate-200">
                {resolveLocalizedText(activeProfile.careFocus, language)}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                {isRtl ? 'آخرین سیگنال صوتی:' : 'Latest decoded signal:'}{' '}
                <span className="text-white">
                  {resolveLocalizedText(classification.label, language)}
                </span>{' '}
                — {resolveLocalizedText(classification.action, language)}
              </p>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Stethoscope className="h-4 w-4 text-teal-300" />
                <span>{isRtl ? 'تریاژ فوری دامپزشکی' : 'Instant AI Vet Check'}</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {isRtl
                  ? 'خلاصه طیف‌نگار صوتی و حرکتی به‌صورت خودکار همراه سوال شما بررسی می‌شود.'
                  : 'Automatically pairs live acoustic & posture telemetry with your question.'}
              </p>

              <div className="mt-3 flex gap-2">
                <input
                  ref={triageInputRef}
                  type="text"
                  value={triagePrompt}
                  onChange={(e) => setTriagePrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleAskVetTriage();
                  }}
                  placeholder={
                    isRtl
                      ? 'مثلاً: سگم بعد از پارک پای عقبش را بالا نگه می‌دارد...'
                      : 'e.g. Dog whining softly & lifting rear paw after park run...'
                  }
                  className="min-w-0 flex-1 rounded-xl border border-white/12 bg-white/[0.03] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-teal-400/50 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={triageLoading}
                  onClick={() => void handleAskVetTriage()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-400 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-teal-300 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{triageLoading ? '...' : isRtl ? 'بررسی' : 'Ask'}</span>
                </button>
              </div>

              {triageReply && (
                <p className="mt-3 rounded-xl border border-teal-400/25 bg-teal-500/[0.08] p-3.5 text-xs leading-relaxed text-teal-50">
                  {triageReply}
                </p>
              )}
            </div>
          </div>
        </motion.section>
      )}

      {/* TAB 3: PET MATCH & PLAYDATE SOCIAL FEED */}
      {activeTab === 'social' && (
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={SPRINGS.layout}
          data-testid="pet-social-feed-view"
          className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-12"
        >
          {/* Left: Filterable Pet Match & Playdate Feed */}
          <div className="border-b border-white/[0.07] p-6 sm:p-8 lg:col-span-8 lg:border-b-0 lg:border-e">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  {isRtl ? 'شبکه اجتماعی و قرار بازی پت' : 'Pet Match & Playdate Feed'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {isRtl
                    ? 'بر اساس نوع حیوان و خلق‌وخو فیلتر کنید و درخواست قرار بازی بفرستید.'
                    : 'Filter nearby compatible pets by species or temperament and send playdate requests.'}
                </p>
              </div>

              <span
                data-testid="pet-sent-requests-count"
                className="font-mono text-xs tabular-nums text-emerald-300"
              >
                {invitedBlipIds.length} {isRtl ? 'درخواست فعال' : 'active requests'}
              </span>
            </div>

            {/* Clean Multi-Axis Filter Bar */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {/* Kind Filter */}
              <div className="inline-flex rounded-lg border border-white/10 p-0.5 text-xs">
                {(
                  [
                    ['all', isRtl ? 'همه' : 'All'],
                    ['playdate', isRtl ? 'هم‌بازی' : 'Playdates'],
                    ['park', isRtl ? 'پارک' : 'Parks'],
                    ['vet', isRtl ? 'دامپزشک' : 'Vets'],
                  ] as Array<[RadarFilter, string]>
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    data-testid={`pet-filter-kind-${val}`}
                    onClick={() => setRadarFilter(val)}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      radarFilter === val
                        ? 'bg-white/[0.14] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Species Filter */}
              <div className="inline-flex rounded-lg border border-white/10 p-0.5 text-xs">
                {(
                  [
                    ['all', isRtl ? 'سگ و گربه' : 'All Pets'],
                    ['dog', isRtl ? 'سگ‌ها' : 'Dogs'],
                    ['cat', isRtl ? 'گربه‌ها' : 'Cats'],
                  ] as Array<[SpeciesFilter, string]>
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    data-testid={`pet-filter-species-${val}`}
                    onClick={() => setSpeciesFilter(val)}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      speciesFilter === val
                        ? 'bg-amber-400/20 text-amber-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Temperament Filter */}
              <div className="inline-flex rounded-lg border border-white/10 p-0.5 text-xs">
                {(
                  [
                    ['all', isRtl ? 'همه خلق‌وخوها' : 'Any Mood'],
                    ['calm', isRtl ? 'آرام' : 'Calm'],
                    ['playful', isRtl ? 'پرانرژی' : 'Playful'],
                    ['gentle', isRtl ? 'ملایم' : 'Gentle'],
                  ] as Array<[TemperamentFilter, string]>
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    data-testid={`pet-filter-temp-${val}`}
                    onClick={() => setTemperamentFilter(val)}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      temperamentFilter === val
                        ? 'bg-teal-400/20 text-teal-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Companion Rows */}
            <div className="mt-5 divide-y divide-white/[0.07] border-y border-white/[0.07]">
              {filteredBlips.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  {isRtl
                    ? 'نتیجه‌ای با این فیلتر یافت نشد — فیلتر خلق‌وخو یا نوع حیوان را بازنشانی کنید.'
                    : 'No nearby matches for that exact filter—reset temperament or species filter.'}
                </div>
              ) : (
                filteredBlips.map((blip) => {
                  const invited = invitedBlipIds.includes(blip.id);
                  const active = selectedBlip.id === blip.id;
                  return (
                    <div
                      key={blip.id}
                      onClick={() => setSelectedBlipId(blip.id)}
                      className={`flex flex-col gap-3 py-4 transition sm:flex-row sm:items-center sm:justify-between ${
                        active ? 'opacity-100' : 'opacity-85 hover:opacity-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-sm font-semibold text-white">{blip.name}</span>
                          <span className="text-xs text-slate-500">·</span>
                          <span className="font-mono text-xs tabular-nums text-teal-300">
                            {blip.distanceKm}
                          </span>
                          {blip.compatibilityPct && (
                            <>
                              <span className="text-xs text-slate-500">·</span>
                              <span className="font-mono text-xs tabular-nums text-amber-300">
                                {blip.compatibilityPct}% match
                              </span>
                            </>
                          )}
                          {blip.temperament && (
                            <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] capitalize text-slate-300">
                              {blip.temperament}
                            </span>
                          )}
                          {blip.availability && (
                            <span className="font-mono text-[11px] text-slate-400">
                              {blip.availability}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">
                          {resolveLocalizedText(blip.detail, language)}
                        </p>
                      </div>

                      <button
                        type="button"
                        data-testid={`pet-invite-btn-${blip.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setInvitedBlipIds((prev) =>
                            prev.includes(blip.id)
                              ? prev.filter((id) => id !== blip.id)
                              : [...prev, blip.id],
                          );
                        }}
                        className={`shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                          invited
                            ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                            : 'bg-white text-slate-950 hover:bg-slate-100'
                        }`}
                      >
                        {invited
                          ? isRtl
                            ? 'درخواست ارسال شد'
                            : 'Request Sent'
                          : blip.kind === 'vet'
                            ? isRtl
                              ? 'ارسال خلاصه به کلینیک'
                              : 'Share Telemetry'
                            : isRtl
                              ? 'درخواست قرار بازی'
                              : 'Send Playdate Request'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Selected Match Inspector & Active Playdate Summary */}
          <aside className="flex flex-col justify-between bg-[#080B11] p-6 sm:p-8 lg:col-span-4">
            <div className="space-y-5">
              <div>
                <span className="text-xs font-medium text-amber-300">
                  {isRtl ? 'پروفایل انتخاب‌شده' : 'Selected Local Match'}
                </span>
                <h3 className="mt-1 font-display text-xl font-semibold text-white">
                  {selectedBlip.name}
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  {resolveLocalizedText(selectedBlip.subtitle, language)} ·{' '}
                  {selectedBlip.distanceKm}
                </p>
              </div>

              <p className="text-sm leading-relaxed text-slate-300">
                {resolveLocalizedText(selectedBlip.detail, language)}
              </p>

              <div className="grid grid-cols-2 gap-3 border-y border-white/[0.07] py-4 text-xs">
                <div>
                  <span className="text-slate-500">{isRtl ? 'زمان آزاد' : 'Next Window'}</span>
                  <p className="mt-0.5 font-mono font-semibold text-white">
                    {selectedBlip.availability ?? 'Today'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">{isRtl ? 'تناسب با پروفایل' : 'Match Score'}</span>
                  <p className="mt-0.5 font-mono font-semibold text-amber-300">
                    {selectedBlip.compatibilityPct ? `${selectedBlip.compatibilityPct}%` : 'Verified'}
                  </p>
                </div>
              </div>

              <div>
                <span className="text-xs font-medium text-teal-300">
                  {isRtl ? 'وضعیت پروفایل شما' : 'Matching For Your Profile'}
                </span>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {activeProfile.name} ({resolveLocalizedText(activeProfile.breed, language)}) —{' '}
                  {resolveLocalizedText(activeProfile.moodPreset, language)}
                </p>
              </div>
            </div>
          </aside>
        </motion.section>
      )}
    </div>
  );
}
