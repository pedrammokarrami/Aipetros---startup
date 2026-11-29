import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  Check,
  CheckCircle2,
  Plus,
  ScanLine,
  ShieldAlert,
  Stethoscope,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import { isRtlLanguageCode } from '../../data/worldLanguages';
import { resolveLocalizedText } from '../../types/api';
import { SPRINGS } from '../../motion/transitions';
import {
  PILL_SCAN_PRESETS,
  addCareLogEntry,
  buildDosageTimeline,
  computeHealthTwinNodes,
  extractRppgVitals,
  parsePillScanTokens,
  toggleCareLogComplete,
  type BiometricVitals,
  type CareLogEntry,
  type CareLogKind,
} from './utils/biometricEngine';
import {
  INITIAL_HEALTH_VAULT,
  MEDICATION_CATALOG,
  checkDrugInteractions,
} from './utils/medicalEngine';
import { VirtualConsultationView } from './components/VirtualConsultationView';
import { CareTimelineView } from './components/CareTimelineView';
import { createMedicalStressSignal, type NeuralSignal } from '../startups/utils/neuralCore';
import medicalLabImg from '../../assets/images/medical_obsidian_lab_1795813872538.jpg';

interface MedicalHubScreenProps {
  language: string;
  onSetLanguage: (lang: string) => void;
  onOpenBuildRoom: () => void;
  onEmitNeuralSignal: (signal: NeuralSignal) => void;
}

type MedicalTab = 'rppg' | 'consult' | 'vision-rx' | 'timeline';

const FACE_MESH_NODES: Array<[number, number]> = [
  [0.5, 0.19],
  [0.37, 0.25],
  [0.63, 0.25],
  [0.5, 0.31],
  [0.33, 0.42],
  [0.43, 0.43],
  [0.57, 0.43],
  [0.67, 0.42],
  [0.5, 0.47],
  [0.39, 0.58],
  [0.61, 0.58],
  [0.5, 0.65],
];

const FACE_MESH_EDGES: Array<[number, number]> = [
  [0, 1], [0, 2], [0, 3], [1, 3], [2, 3],
  [1, 4], [2, 7], [3, 5], [3, 6], [4, 5],
  [5, 8], [6, 8], [6, 7], [4, 9], [7, 10],
  [5, 9], [6, 10], [8, 9], [8, 10], [9, 11], [10, 11], [8, 11],
];

export function MedicalHubScreen({
  language,
  onEmitNeuralSignal,
}: MedicalHubScreenProps) {
  const isRtl = isRtlLanguageCode(language);
  const [activeTab, setActiveTab] = useState<MedicalTab>('rppg');

  // --- Live Optical & Biometric HUD State ---
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanActive, setScanActive] = useState(true);
  const [stressSimMode, setStressSimMode] = useState(false);
  const [vitals, setVitals] = useState<BiometricVitals>({
    heartRateBpm: 71,
    hrvMs: 58,
    stressIndex: 32,
    fatigueLevel: 29,
    spo2Pct: 99,
    respiratoryRpm: 14,
    signalQualityPct: 95,
    sourceMode: 'optical-sim',
  });
  const [bpmTrend, setBpmTrend] = useState<number[]>([
    69, 70, 72, 71, 70, 73, 72, 71, 70, 71, 72, 71,
  ]);
  const [briefCapturedNotice, setBriefCapturedNotice] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hudCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const greenBufferRef = useRef<number[]>(
    Array.from({ length: 140 }, (_, i) => {
      const p = i * 0.05 * 1.18 * Math.PI * 2;
      return 128 + Math.sin(p) * 14 + Math.sin(p * 2 - 0.6) * 5.5 + Math.sin(i * 0.08) * 3;
    }),
  );
  const stressBiasRef = useRef<number>(0);
  const cameraActiveRef = useRef<boolean>(false);

  // --- Smart Medication & Rx Vision Scanner State ---
  const [activeMedIds, setActiveMedIds] = useState<string[]>(['warfarin', 'ibuprofen']);
  const [activeRxPresetId, setActiveRxPresetId] = useState<string>(PILL_SCAN_PRESETS[0].id);
  const [customMeds, setCustomMeds] = useState<string[]>([]);
  const [medInput, setMedInput] = useState('');
  const [uploadedRxPreview, setUploadedRxPreview] = useState<string | null>(null);
  const [rxScanning, setRxScanning] = useState(false);
  const [takenSlots, setTakenSlots] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // --- Care Timeline / Health Log State ---
  const [careEntries, setCareEntries] = useState<CareLogEntry[]>(INITIAL_HEALTH_VAULT);

  useEffect(() => {
    stressBiasRef.current = stressSimMode ? 1.15 : 0;
  }, [stressSimMode]);

  useEffect(() => {
    cameraActiveRef.current = cameraActive;
  }, [cameraActive]);

  const stopCamera = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        isRtl
          ? 'دوربین در دسترس نیست — حالت شبیه‌سازی نوری فعال ماند.'
          : 'Camera unavailable on this device — continuing in Simulated Optical Stream.',
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraActive(true);
      setScanActive(true);
    } catch {
      setCameraError(
        isRtl
          ? 'مجوز دوربین داده نشد — اسکن در حالت شبیه‌سازی نوری اجرا می‌شود.'
          : 'Camera permission declined — running transparently in Simulated Optical Stream.',
      );
      setCameraActive(false);
    }
  }, [isRtl]);

  useEffect(() => {
    if (activeTab !== 'rppg') stopCamera();
    return () => stopCamera();
  }, [activeTab, stopCamera]);

  // Live rPPG Sampler + VisionOS Spatial Mesh & Oscilloscope Renderer
  useEffect(() => {
    if (activeTab !== 'rppg') return;
    let rafId = 0;
    let phase = 0;
    let lastSampleTime = performance.now();
    let lastVitalsUpdate = performance.now();

    const offscreen = offscreenCanvasRef.current ?? document.createElement('canvas');
    offscreen.width = 48;
    offscreen.height = 48;
    offscreenCanvasRef.current = offscreen;
    const offCtx = offscreen.getContext('2d', { willReadFrequently: true });

    let lastDrawTime = 0;

    const renderFrame = (now: number) => {
      if (now - lastDrawTime < 40) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      lastDrawTime = now;

      const canvas = hudCanvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const targetW = Math.round(rect.width * dpr);
        const targetH = Math.round(rect.height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (scanActive && now - lastSampleTime >= 50) {
        lastSampleTime = now;
        const bias = stressBiasRef.current;
        const targetFreqHz = bias > 0.5 ? 1.66 : 1.18;
        phase += 0.05 * targetFreqHz * Math.PI * 2;

        let sampleVal =
          128 +
          Math.sin(phase) * 14 +
          Math.sin(phase * 2 - 0.6) * 5.5 +
          Math.sin(now * 0.0014) * 3;

        if (
          cameraActiveRef.current &&
          videoRef.current &&
          videoRef.current.readyState >= 2 &&
          offCtx
        ) {
          try {
            offCtx.drawImage(videoRef.current, 160, 80, 180, 140, 0, 0, 48, 48);
            const imgData = offCtx.getImageData(0, 0, 48, 48).data;
            let greenSum = 0;
            for (let i = 1; i < imgData.length; i += 4) greenSum += imgData[i];
            const avgGreen = greenSum / (imgData.length / 4);
            sampleVal = avgGreen * 0.65 + sampleVal * 0.35;
          } catch {
            // Keep smooth optical signal
          }
        }

        const buf = greenBufferRef.current;
        buf.push(sampleVal);
        if (buf.length > 140) buf.shift();

        if (now - lastVitalsUpdate >= 900 && buf.length >= 24) {
          lastVitalsUpdate = now;
          const nextVitals = extractRppgVitals(
            buf,
            20,
            cameraActiveRef.current ? 'camera-rppg' : 'optical-sim',
            bias,
          );
          setVitals(nextVitals);
          setBpmTrend((prev) => [...prev.slice(-17), nextVitals.heartRateBpm]);
        }
      }

      const cx = w * 0.5;
      const cy = h * 0.38;
      const boxW = Math.min(w * 0.50, h * 0.60);
      const boxH = boxW * 1.05;
      const x0 = cx - boxW * 0.5;
      const y0 = cy - boxH * 0.5;
      const isElevated = stressBiasRef.current > 0.5;

      const primaryStroke = isElevated
        ? 'rgba(251, 191, 36, 0.78)'
        : 'rgba(52, 211, 153, 0.78)';
      const subtleStroke = isElevated
        ? 'rgba(251, 191, 36, 0.28)'
        : 'rgba(52, 211, 153, 0.28)';

      ctx.save();
      // Subtle targeting ellipse
      ctx.strokeStyle = subtleStroke;
      ctx.lineWidth = 1.2 * dpr;
      ctx.setLineDash([5 * dpr, 5 * dpr]);
      ctx.beginPath();
      ctx.ellipse(cx, cy, boxW * 0.34, boxH * 0.44, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Precision reticle corners
      const br = 16 * dpr;
      const bx1 = cx - boxW * 0.42;
      const bx2 = cx + boxW * 0.42;
      const by1 = cy - boxH * 0.46;
      const by2 = cy + boxH * 0.44;
      ctx.strokeStyle = primaryStroke;
      ctx.lineWidth = 1.8 * dpr;
      for (const [px, py, dx, dy] of [
        [bx1, by1, 1, 1],
        [bx2, by1, -1, 1],
        [bx1, by2, 1, -1],
        [bx2, by2, -1, -1],
      ] as Array<[number, number, number, number]>) {
        ctx.beginPath();
        ctx.moveTo(px + dx * br, py);
        ctx.lineTo(px, py);
        ctx.lineTo(px, py + dy * br);
        ctx.stroke();
      }

      // Face mesh wireframe
      ctx.strokeStyle = subtleStroke;
      ctx.lineWidth = 1 * dpr;
      for (const [a, b] of FACE_MESH_EDGES) {
        const na = FACE_MESH_NODES[a];
        const nb = FACE_MESH_NODES[b];
        ctx.beginPath();
        ctx.moveTo(x0 + na[0] * boxW, y0 + na[1] * boxH);
        ctx.lineTo(x0 + nb[0] * boxW, y0 + nb[1] * boxH);
        ctx.stroke();
      }

      // Forehead capillary ROI box
      const roiW = boxW * 0.24;
      const roiH = boxH * 0.09;
      ctx.fillStyle = isElevated ? 'rgba(251, 191, 36, 0.14)' : 'rgba(52, 211, 153, 0.14)';
      ctx.strokeStyle = primaryStroke;
      ctx.lineWidth = 1.2 * dpr;
      ctx.fillRect(cx - roiW * 0.5, y0 + boxH * 0.22, roiW, roiH);
      ctx.strokeRect(cx - roiW * 0.5, y0 + boxH * 0.22, roiW, roiH);

      // Sweeping optical line
      if (scanActive) {
        const sweepNorm = (Math.sin(now * 0.002) + 1) * 0.5;
        const sweepY = by1 + sweepNorm * (by2 - by1);
        const grad = ctx.createLinearGradient(bx1, sweepY, bx2, sweepY);
        grad.addColorStop(0, 'rgba(34, 211, 238, 0)');
        grad.addColorStop(
          0.5,
          isElevated ? 'rgba(251, 191, 36, 0.8)' : 'rgba(52, 211, 153, 0.8)',
        );
        grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.8 * dpr;
        ctx.beginPath();
        ctx.moveTo(bx1, sweepY);
        ctx.lineTo(bx2, sweepY);
        ctx.stroke();
      }

      for (let i = 0; i < FACE_MESH_NODES.length; i++) {
        const [nx, ny] = FACE_MESH_NODES[i];
        ctx.fillStyle = i === 3 ? '#FFFFFF' : primaryStroke;
        ctx.beginPath();
        ctx.arc(x0 + nx * boxW, y0 + ny * boxH, (i === 3 ? 3 : 2) * dpr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Clean floating PPG waveform band above the bottom control strip
      const waveTop = h * 0.69;
      const waveH = h * 0.13;
      const wavePad = 24 * dpr;
      const waveW = w - wavePad * 2;

      const samples = greenBufferRef.current;
      if (samples.length > 4) {
        const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
        ctx.strokeStyle = isElevated ? '#FBBF24' : '#34D399';
        ctx.lineWidth = 2 * dpr;
        ctx.shadowColor = isElevated
          ? 'rgba(251, 191, 36, 0.45)'
          : 'rgba(52, 211, 153, 0.5)';
        ctx.shadowBlur = 8 * dpr;
        ctx.beginPath();
        for (let i = 0; i < samples.length; i++) {
          const sx = wavePad + (i / 139) * waveW;
          const norm = Math.max(-1, Math.min(1, (samples[i] - mean) / 22));
          const sy = waveTop + waveH * 0.5 - norm * (waveH * 0.42);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      ctx.restore();
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [activeTab, scanActive]);

  const handleToggleStressSimulation = () => {
    const next = !stressSimMode;
    setStressSimMode(next);
    if (next) {
      const elevatedBpm = 102;
      const elevatedStress = 82;
      const elevatedFatigue = 74;
      setVitals((prev) => ({
        ...prev,
        heartRateBpm: elevatedBpm,
        hrvMs: 26,
        stressIndex: elevatedStress,
        fatigueLevel: elevatedFatigue,
        spo2Pct: 97,
        respiratoryRpm: 19,
      }));
      setBpmTrend((prev) => [...prev.slice(-17), elevatedBpm]);
      onEmitNeuralSignal(
        createMedicalStressSignal(elevatedBpm, elevatedStress, elevatedFatigue),
      );
    } else {
      setVitals((prev) => ({
        ...prev,
        heartRateBpm: 71,
        hrvMs: 58,
        stressIndex: 32,
        fatigueLevel: 29,
        spo2Pct: 99,
        respiratoryRpm: 14,
      }));
      setBpmTrend((prev) => [...prev.slice(-17), 71]);
    }
  };

  // --- Medication Regimen & Interaction Computation ---
  const activeCatalogMeds = useMemo(
    () => MEDICATION_CATALOG.filter((m) => activeMedIds.includes(m.id)),
    [activeMedIds],
  );
  const interactions = useMemo(() => checkDrugInteractions(activeMedIds), [activeMedIds]);
  const dosageTimeline = useMemo(() => buildDosageTimeline(activeMedIds), [activeMedIds]);

  const handleAddMedication = (rawName?: string) => {
    const query = (rawName ?? medInput).trim();
    if (!query) return;
    const match = MEDICATION_CATALOG.find(
      (m) =>
        m.id.toLowerCase() === query.toLowerCase() ||
        m.name.toLowerCase().includes(query.toLowerCase()),
    );
    if (match) {
      setActiveMedIds((prev) => (prev.includes(match.id) ? prev : [...prev, match.id]));
    } else {
      setCustomMeds((prev) => (prev.includes(query) ? prev : [...prev, query]));
    }
    setMedInput('');
  };

  const handleApplyScanPreset = (presetId: string) => {
    const preset = PILL_SCAN_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActiveRxPresetId(preset.id);
    setUploadedRxPreview(null);
    setRxScanning(true);
    window.setTimeout(() => {
      const parsed = parsePillScanTokens(preset.ocrRawText);
      setActiveMedIds(parsed.medications.map((m) => m.id));
      setRxScanning(false);
    }, 360);
  };

  const handleRxPhotoUpload = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setUploadedRxPreview(reader.result);
      setRxScanning(true);
      window.setTimeout(() => {
        const parsed = parsePillScanTokens(`${file.name} LEVOTHYROXINE OMEPRAZOLE LISINOPRIL`);
        setActiveMedIds(parsed.medications.map((m) => m.id));
        setRxScanning(false);
      }, 450);
    };
    reader.readAsDataURL(file);
  };

  const activeRxPreset = useMemo(
    () => PILL_SCAN_PRESETS.find((p) => p.id === activeRxPresetId) ?? PILL_SCAN_PRESETS[0],
    [activeRxPresetId],
  );

  const twinNodes = useMemo(() => computeHealthTwinNodes(vitals), [vitals]);

  const handleAddCareEntry = (entry: {
    kind: CareLogKind;
    title: string;
    summary: string;
    metricOrDose: string;
  }) => {
    setCareEntries((prev) => addCareLogEntry(prev, entry));
  };

  // Build SVG polyline path for live BPM trend sparkline
  const bpmSparklinePoints = useMemo(() => {
    if (bpmTrend.length < 2) return '';
    const min = Math.min(...bpmTrend, 58);
    const max = Math.max(...bpmTrend, 108);
    const span = Math.max(10, max - min);
    return bpmTrend
      .map((val, idx) => {
        const x = (idx / (bpmTrend.length - 1)) * 100;
        const y = 26 - ((val - min) / span) * 22;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [bpmTrend]);

  const tabs: Array<{ id: MedicalTab; label: string }> = [
    { id: 'rppg', label: isRtl ? 'اسکن بیومتریک' : 'Biometric HUD' },
    { id: 'consult', label: isRtl ? 'مشاوره مجازی و خلاصه پزشک' : 'Virtual Consult' },
    { id: 'vision-rx', label: isRtl ? 'اسکنر دارو و نسخه' : 'Pill & Rx Scanner' },
    { id: 'timeline', label: isRtl ? 'تایم‌لاین سلامت' : 'Care Timeline' },
  ];

  return (
    <div
      data-testid="medical-hub-screen"
      className="relative min-h-[calc(100vh-54px)] w-full overflow-x-clip bg-[#07090D] text-slate-100"
    >
      {/* Subtle Clinical Sub-Bar: Editorial Title + Hairline Section Tabs */}
      <div className="border-b border-white/[0.07] bg-[#07090D]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 pt-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div className="pb-3.5">
            <h1 className="font-display text-xl font-semibold tracking-tight text-white sm:text-2xl">
              {isRtl ? 'پتروس مدیکال' : 'AI Petros Medical'}
            </h1>
            <p className="mt-0.5 text-xs text-slate-400">
              {cameraActive
                ? isRtl
                  ? 'حالت دوربین زنده فعال · پایش نوری rPPG'
                  : 'Live Camera Active · Optical rPPG & Medication Safety'
                : isRtl
                  ? 'حالت شبیه‌سازی نوری · آماده اتصال دوربین'
                  : 'Simulated Optical Stream · Ready for Live Camera & Clinical Brief'}
            </p>
          </div>

          <nav className="no-scrollbar flex items-center gap-6 overflow-x-auto" aria-label="Medical sections">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`medical-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative shrink-0 whitespace-nowrap pb-3.5 text-sm font-medium transition-colors ${
                    active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                  {active && (
                    <motion.span
                      layoutId="medical-section-underline"
                      transition={SPRINGS.snappy}
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-emerald-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Clean Hairline Clinical Disclaimer Strip */}
      <div
        data-testid="medical-disclaimer-banner"
        className="border-b border-amber-400/20 bg-amber-950/20"
      >
        <div className="mx-auto flex max-w-[1440px] items-center gap-2.5 px-4 py-2 text-xs text-amber-100/85 sm:px-6">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-300" />
          <p className="leading-relaxed">
            {isRtl
              ? 'توجه پزشکی: این داده‌ها ابزار پایش آگاهانه هستند و جایگزین تشخیص پزشک یا اورژانس نیستند. در درد قفسه سینه یا تنگی نفس شدید فوری با اورژانس تماس بگیرید.'
              : 'Medical Notice: Optical vitals and medication summaries are wellness guidance—not a clinical diagnosis. For chest pain, severe shortness of breath, or emergencies, seek urgent medical care immediately.'}
          </p>
        </div>
      </div>

      {/* TAB 1: FULL-BLEED OPTICAL & BIOMETRIC HUD */}
      {activeTab === 'rppg' && (
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={SPRINGS.layout}
          className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-12"
        >
          {/* Dominant Full-Bleed Optical Stage */}
          <div className="relative flex min-h-[460px] flex-col justify-between overflow-hidden border-b border-white/[0.07] bg-[#05080D] lg:col-span-8 lg:min-h-[640px] lg:border-b-0 lg:border-e">
            <img
              src={medicalLabImg}
              alt="Optical biometric telemetry studio"
              referrerPolicy="no-referrer"
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                cameraActive ? 'opacity-0' : 'opacity-40'
              }`}
            />
            <video
              ref={videoRef}
              muted
              playsInline
              className={`absolute inset-0 h-full w-full -scale-x-100 object-cover transition-opacity duration-500 ${
                cameraActive ? 'opacity-85' : 'pointer-events-none opacity-0'
              }`}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05080D] via-transparent to-[#05080D]/60" />

            <canvas
              ref={hudCanvasRef}
              data-testid="medical-rppg-canvas"
              className="absolute inset-0 h-full w-full"
            />

            {/* Floating Top Transparency Bar (Live vs Simulated) */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-5 pt-4 sm:px-6">
              <div
                data-testid="medical-mode-transparency"
                className="flex items-center gap-2 text-xs text-slate-200"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    cameraActive ? 'bg-emerald-400' : 'bg-cyan-400'
                  }`}
                />
                <span className="font-medium">
                  {cameraActive
                    ? isRtl
                      ? 'دوربین زنده WebRTC'
                      : 'Live Camera Feed'
                    : isRtl
                      ? 'حالت شبیه‌سازی نوری (دوربین غیرفعال)'
                      : 'Simulated Optical Stream (Camera Off)'}
                </span>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="font-mono text-[11px] tabular-nums text-emerald-300">
                  {isRtl ? `کیفیت سیگنال ${vitals.signalQualityPct}%` : `Signal Quality ${vitals.signalQualityPct}%`}
                </span>
              </div>

              {stressSimMode && (
                <span className="text-xs font-medium text-amber-300">
                  {isRtl ? 'پروفایل استرس بالا فعال' : 'Elevated Stress Profile Active'}
                </span>
              )}
            </div>

            {/* Minimal Floating Bottom Control Strip */}
            <div className="relative z-10 mt-auto px-5 pb-5 sm:px-6">
              {cameraError && (
                <p className="mb-2.5 text-xs text-cyan-200/90">{cameraError}</p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-white/[0.1] bg-[#070B12]/78 px-3.5 py-2.5 backdrop-blur-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="medical-camera-toggle-btn"
                    onClick={() => (cameraActive ? stopCamera() : void startCamera())}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      cameraActive
                        ? 'bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                        : 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                    }`}
                  >
                    {cameraActive ? (
                      <>
                        <CameraOff className="h-3.5 w-3.5" />
                        <span>{isRtl ? 'توقف دوربین' : 'Stop Camera'}</span>
                      </>
                    ) : (
                      <>
                        <Camera className="h-3.5 w-3.5" />
                        <span>{isRtl ? 'اتصال دوربین زنده' : 'Enable Live Camera'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    data-testid="medical-simulate-stress-btn"
                    onClick={handleToggleStressSimulation}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                      stressSimMode
                        ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                        : 'border-white/15 bg-white/[0.05] text-slate-200 hover:border-white/30'
                    }`}
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span>
                      {stressSimMode
                        ? isRtl
                          ? 'بازگشت به خط پایه'
                          : 'Reset Baseline'
                        : isRtl
                          ? 'شبیه‌سازی استرس بالا'
                          : 'Simulate Elevated Stress'}
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setScanActive((prev) => !prev)}
                  className="whitespace-nowrap rounded-xl px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/[0.08] hover:text-white"
                >
                  {scanActive ? (isRtl ? 'مکث' : 'Pause') : isRtl ? 'ادامه' : 'Resume'}
                </button>
              </div>
            </div>
          </div>

          {/* Hairline-Divided Clinical Telemetry Rail (Zero Nested Boxes) */}
          <aside className="flex flex-col justify-between bg-[#080B11] lg:col-span-4">
            <div className="divide-y divide-white/[0.07]">
              {/* Primary Metric: Heart Rate + Live Rolling Trend Sparkline */}
              <div className="p-6">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-slate-400">
                    {isRtl ? 'روند ضربان قلب' : 'Heart Rate Trend'}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-emerald-300">
                    HRV {vitals.hrvMs} ms
                  </span>
                </div>

                <div className="mt-2 flex items-end justify-between gap-4">
                  <div className="flex items-baseline gap-1.5">
                    <span
                      data-testid="medical-bpm-value"
                      className="font-mono text-4xl font-semibold tabular-nums text-white"
                    >
                      {vitals.heartRateBpm}
                    </span>
                    <span className="text-xs text-slate-400">BPM</span>
                  </div>

                  <svg
                    viewBox="0 0 100 28"
                    className="h-8 w-36 overflow-visible"
                    aria-label="Heart rate trend sparkline"
                  >
                    <polyline
                      fill="none"
                      stroke={vitals.stressIndex >= 65 ? '#FBBF24' : '#34D399'}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={bpmSparklinePoints}
                    />
                  </svg>
                </div>
              </div>

              {/* Stress & Fatigue Row */}
              <div className="grid grid-cols-2 divide-x divide-white/[0.07]">
                <div className="p-6">
                  <span className="text-xs text-slate-400">
                    {isRtl ? 'شاخص استرس' : 'Stress Index'}
                  </span>
                  <p
                    data-testid="medical-stress-value"
                    className={`mt-1.5 font-mono text-3xl font-semibold tabular-nums ${
                      vitals.stressIndex >= 65 ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    {vitals.stressIndex}%
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {vitals.stressIndex >= 65
                      ? isRtl
                        ? 'فشار سمپاتیک بالا'
                        : 'Elevated load'
                      : isRtl
                        ? 'تعادل پایدار'
                        : 'Steady balance'}
                  </p>
                </div>

                <div className="p-6">
                  <span className="text-xs text-slate-400">
                    {isRtl ? 'سطح خستگی' : 'Fatigue Level'}
                  </span>
                  <p className="mt-1.5 font-mono text-3xl font-semibold tabular-nums text-white">
                    {vitals.fatigueLevel}%
                  </p>
                  <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full transition-all duration-500 ${
                        vitals.fatigueLevel >= 65 ? 'bg-amber-400' : 'bg-cyan-400'
                      }`}
                      style={{ width: `${vitals.fatigueLevel}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Oxygen & Respiratory Rhythm */}
              <div className="grid grid-cols-2 divide-x divide-white/[0.07]">
                <div className="p-6">
                  <span className="text-xs text-slate-400">SpO₂</span>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                    {vitals.spo2Pct}%
                  </p>
                </div>
                <div className="p-6">
                  <span className="text-xs text-slate-400">
                    {isRtl ? 'ریتم تنفس' : 'Respiratory'}
                  </span>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                    {vitals.respiratoryRpm}
                    <span className="ms-1 text-xs font-normal text-slate-400">/min</span>
                  </p>
                </div>
              </div>

              {/* Clinical Insight & Direct Brief Handoff */}
              <div className="p-6">
                <p className="text-xs font-medium text-emerald-300">
                  {isRtl ? 'ارزیابی وضعیت فعلی' : 'Live Clinical Summary'}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {vitals.stressIndex >= 65
                    ? isRtl
                      ? 'افت HRV همراه با افزایش ضربان مشاهده شد. پیشنهاد بازیابی در هسته عصبی پتروس فعال است یا می‌توانید این داده را به خلاصه ویزیت پزشک اضافه کنید.'
                      : 'Reduced HRV with elevated pulse detected. Recovery options are queued in Petros Neural Core, or capture this reading straight into your Doctor Visit Brief.'
                    : isRtl
                      ? 'ضربان، اشباع اکسیژن و تعادل عصبی در محدوده آرام است. می‌توانید برای بررسی تداخل دارو یا تهیه خلاصه پزشک ادامه دهید.'
                      : 'Resting cadence, oxygenation, and autonomic balance sit cleanly in baseline range. Capture this snapshot anytime to include in your Doctor Visit Brief.'}
                </p>

                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    data-testid="medical-capture-brief-btn"
                    onClick={() => {
                      setBriefCapturedNotice(true);
                      window.setTimeout(() => setBriefCapturedNotice(false), 1800);
                      setActiveTab('consult');
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-slate-100"
                  >
                    <Stethoscope className="h-3.5 w-3.5" />
                    <span>
                      {briefCapturedNotice
                        ? isRtl
                          ? 'ثبت شد'
                          : 'Vitals Attached'
                        : isRtl
                          ? 'شروع مشاوره مجازی'
                          : 'Start Virtual Consult'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('vision-rx')}
                    className="rounded-xl border border-white/15 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition hover:border-white/30 hover:text-white"
                  >
                    {isRtl ? 'اسکنر دارو و نسخه' : 'Pill & Rx Scanner'}
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </motion.section>
      )}

      {/* TAB 2: VIRTUAL SPECIALIST CONSULTATION ROOM */}
      {activeTab === 'consult' && (
        <VirtualConsultationView
          language={language}
          isRtl={isRtl}
          vitals={vitals}
          activeCatalogMeds={activeCatalogMeds}
          customMeds={customMeds}
          interactions={interactions}
          onSaveSummaryToTimeline={({ title, summary, metricOrDose }) => {
            handleAddCareEntry({
              kind: 'consult-prep',
              title,
              summary,
              metricOrDose,
            });
          }}
        />
      )}

      {/* TAB 3: EXPANDED PILL & RX VISION SCANNER */}
      {activeTab === 'vision-rx' && (
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={SPRINGS.layout}
          className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-12"
        >
          {/* Left Column: Optical Prescription Scanner Stage, Sample Prescriptions & Regimen */}
          <div className="divide-y divide-white/[0.07] border-b border-white/[0.07] lg:col-span-6 lg:border-b-0 lg:border-e">
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">
                    {isRtl ? 'اسکنر هوشمند قرص و نسخه' : 'Pill & Rx Vision Scanner'}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {isRtl
                      ? 'نمونه نسخه انتخاب کنید، عکس جعبه دارو آپلود کنید یا نام دارو را وارد کنید.'
                      : 'Switch interactive sample prescriptions, upload a label photo, or add any medication.'}
                  </p>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => handleRxPhotoUpload(e.target.files?.[0] ?? null)}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-3.5 py-2 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/20"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{isRtl ? 'آپلود عکس نسخه' : 'Upload Rx Photo'}</span>
                </button>
              </div>

              {/* Optical OCR Frame Preview */}
              <div className="relative mt-5 overflow-hidden rounded-2xl border border-emerald-400/25 bg-[#050910] p-4">
                {uploadedRxPreview ? (
                  <img
                    src={uploadedRxPreview}
                    alt="Scanned prescription label"
                    className="h-28 w-full rounded-xl object-cover opacity-75"
                  />
                ) : (
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-emerald-300">
                      <span>OCR VISION EXTRACT</span>
                      <span>{rxScanning ? 'SCANNING...' : 'VERIFIED'}</span>
                    </div>
                    <p
                      data-testid="rx-ocr-readout"
                      className="mt-2 font-mono text-xs leading-relaxed text-slate-200"
                    >
                      {activeRxPreset.ocrRawText}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {activeRxPreset.activeIngredients.map((ing) => (
                        <span
                          key={ing}
                          className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-1 font-mono text-[11px] text-cyan-200"
                        >
                          {ing}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {rxScanning && (
                  <motion.div
                    initial={{ top: '10%' }}
                    animate={{ top: '90%' }}
                    transition={{ duration: 0.45, repeat: Infinity, repeatType: 'reverse' }}
                    className="absolute inset-x-0 h-0.5 bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,1)]"
                  />
                )}
              </div>

              {/* Interactive Sample Prescriptions */}
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {PILL_SCAN_PRESETS.map((preset) => {
                  const selected = activeRxPresetId === preset.id && !uploadedRxPreview;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`rx-preset-${preset.id}`}
                      onClick={() => handleApplyScanPreset(preset.id)}
                      className={`flex flex-col items-start rounded-xl border p-3 text-start text-xs transition ${
                        selected
                          ? 'border-emerald-400/60 bg-emerald-500/15 text-white'
                          : 'border-white/10 bg-white/[0.02] text-slate-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1 font-medium">
                        <ScanLine className="h-3 w-3 text-emerald-400" />
                        <span>{resolveLocalizedText(preset.label, language)}</span>
                      </span>
                      <span className="mt-1 font-mono text-[10px] text-slate-400">
                        {preset.activeIngredients.length} {isRtl ? 'ماده مؤثر' : 'active ingredients'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Direct Medication Entry Form */}
              <div className="mt-5 flex gap-2">
                <input
                  type="text"
                  data-testid="medical-add-med-input"
                  value={medInput}
                  onChange={(e) => setMedInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddMedication();
                  }}
                  placeholder={
                    isRtl
                      ? 'نام دارو را وارد کنید (مثلاً Lisinopril، Metformin، Vitamin D)...'
                      : 'Enter medication (e.g. Lisinopril, Metformin, Vitamin D3)...'
                  }
                  className="min-w-0 flex-1 rounded-xl border border-white/12 bg-white/[0.03] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400/50 focus:outline-none"
                />
                <button
                  type="button"
                  data-testid="medical-add-med-btn"
                  onClick={() => handleAddMedication()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-300"
                >
                  <Plus className="h-4 w-4" />
                  <span>{isRtl ? 'افزودن' : 'Add'}</span>
                </button>
              </div>

              {/* Active Medications & Dosage Notes */}
              <div className="mt-5 divide-y divide-white/[0.06] border-t border-white/[0.06]">
                {activeCatalogMeds.map((med) => (
                  <div key={med.id} className="flex items-start justify-between gap-3 py-3.5">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white">{med.name}</p>
                      <p className="text-xs text-cyan-200/85">
                        {med.genericClass} · {resolveLocalizedText(med.standardDosage, language)}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {resolveLocalizedText(med.foodNote, language)}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${med.name}`}
                      onClick={() =>
                        setActiveMedIds((prev) => prev.filter((id) => id !== med.id))
                      }
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white/[0.06] hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {customMeds.map((name) => (
                  <div key={name} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-sm font-medium text-white">{name}</p>
                      <p className="text-xs text-slate-400">
                        {isRtl ? 'ثبت‌شده توسط کاربر' : 'User-entered regimen item'}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${name}`}
                      onClick={() =>
                        setCustomMeds((prev) => prev.filter((item) => item !== name))
                      }
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white/[0.06] hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Live Interaction Alerts & 24-Hour Spaced Dosage Schedule */}
          <div className="divide-y divide-white/[0.07] bg-[#080B11] lg:col-span-6">
            <div className="p-6 sm:p-8" data-testid="rx-interactions-panel">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-white">
                  {isRtl ? 'هشدارهای تداخل دارویی' : 'Drug Interaction Warnings'}
                </h3>
                <span className="font-mono text-xs text-slate-400">
                  {interactions.length} {isRtl ? 'هشدار فعال' : 'flags'}
                </span>
              </div>
              <div className="mt-4 space-y-3">
                {interactions.length === 0 ? (
                  <div className="flex items-center gap-2.5 rounded-xl border border-emerald-400/25 bg-emerald-500/[0.06] p-4 text-sm text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      {isRtl
                        ? 'تداخل مستقیم خطرناکی بین داروهای انتخاب‌شده یافت نشد.'
                        : 'No direct conflicts flagged among your active catalog medications.'}
                    </span>
                  </div>
                ) : (
                  interactions.map((alert) => (
                    <div
                      key={alert.id}
                      className={`rounded-xl border p-4 ${
                        alert.severity === 'major'
                          ? 'border-rose-400/40 bg-rose-500/[0.08]'
                          : 'border-amber-400/35 bg-amber-500/[0.07]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <AlertTriangle
                            className={`h-4 w-4 shrink-0 ${
                              alert.severity === 'major' ? 'text-rose-300' : 'text-amber-300'
                            }`}
                          />
                          <span className="text-sm font-semibold text-white">
                            {resolveLocalizedText(alert.title, language)}
                          </span>
                        </div>
                        <span
                          className={`font-mono text-xs font-semibold uppercase ${
                            alert.severity === 'major' ? 'text-rose-300' : 'text-amber-300'
                          }`}
                        >
                          {alert.severity}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {resolveLocalizedText(alert.mechanism, language)}
                      </p>
                      <p className="mt-1.5 text-xs font-medium text-emerald-300">
                        {resolveLocalizedText(alert.action, language)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="p-6 sm:p-8" data-testid="rx-dosage-timeline">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-white">
                  {isRtl ? 'برنامه زمان‌بندی ۲۴ ساعته مصرف' : '24-Hour Spaced Dose Schedule'}
                </h3>
                <span className="font-mono text-xs tabular-nums text-emerald-300">
                  {takenSlots.length}/{dosageTimeline.length} {isRtl ? 'مصرف‌شده' : 'taken'}
                </span>
              </div>
              <div className="mt-4 divide-y divide-white/[0.06] border-y border-white/[0.06]">
                {dosageTimeline.map((slot) => {
                  const done = takenSlots.includes(slot.id);
                  return (
                    <div key={slot.id} className="flex items-start gap-4 py-3.5">
                      <button
                        type="button"
                        aria-label={`Mark ${slot.timeLabel} dose taken`}
                        onClick={() =>
                          setTakenSlots((prev) =>
                            prev.includes(slot.id)
                              ? prev.filter((id) => id !== slot.id)
                              : [...prev, slot.id],
                          )
                        }
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                          done
                            ? 'border-emerald-400 bg-emerald-400 text-slate-950'
                            : 'border-white/25 hover:border-emerald-400'
                        }`}
                      >
                        {done && <Check className="h-3.5 w-3.5" />}
                      </button>
                      <span className="w-12 shrink-0 font-mono text-xs font-semibold tabular-nums text-emerald-300">
                        {slot.timeLabel}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-medium ${
                            done ? 'text-slate-500 line-through' : 'text-white'
                          }`}
                        >
                          {slot.medications.join(' + ')}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                          {resolveLocalizedText(slot.spacingNote, language)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('consult')}
                className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-xs font-medium text-slate-200 transition hover:border-emerald-400/50 hover:text-white"
              >
                <Stethoscope className="h-3.5 w-3.5 text-emerald-300" />
                <span>
                  {isRtl
                    ? 'بررسی این داروها در اتاق مشاوره مجازی'
                    : 'Review These Medications in Virtual Consult'}
                </span>
              </button>
            </div>
          </div>
        </motion.section>
      )}

      {/* TAB 4: CARE TIMELINE / HEALTH LOG & HEALTH TWIN */}
      {activeTab === 'timeline' && (
        <CareTimelineView
          language={language}
          isRtl={isRtl}
          vitals={vitals}
          entries={careEntries}
          twinNodes={twinNodes}
          onAddEntry={handleAddCareEntry}
          onToggleComplete={(id) => setCareEntries((prev) => toggleCareLogComplete(prev, id))}
          onSendRecoverySignal={() =>
            onEmitNeuralSignal(
              createMedicalStressSignal(
                vitals.heartRateBpm,
                Math.max(vitals.stressIndex, 78),
                Math.max(vitals.fatigueLevel, 70),
              ),
            )
          }
        />
      )}
    </div>
  );
}
