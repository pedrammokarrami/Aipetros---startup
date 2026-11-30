import type { DemoPreset, DeviceType, TrainingSequence } from '../types/trainer';

export interface DevicePlatformMeta {
  id: DeviceType;
  label: string;
  shortLabel: string;
  brandName: string;
  subtitle: string;
  accentHex: string;
  pedestalGlowHex: string;
  defaultScale?: number;
}

export interface DeviceButtonSpec {
  id: string;
  label: string;
  defaultTouch?: { x: number; y: number };
}

export const DEVICE_PLATFORMS: DevicePlatformMeta[] = [
  {
    id: 'ps5',
    label: 'PS5 DualSense',
    shortLabel: 'PS5',
    brandName: 'PlayStation 5',
    subtitle: 'DualSense Wireless',
    accentHex: '#38bdf8',
    pedestalGlowHex: '#38bdf8',
  },
  {
    id: 'xbox',
    label: 'Xbox Wireless',
    shortLabel: 'XBOX',
    brandName: 'Xbox Series X',
    subtitle: 'Wireless Controller',
    accentHex: '#22c55e',
    pedestalGlowHex: '#22c55e',
  },
  {
    id: 'pc',
    label: 'Mouse & Keyboard',
    shortLabel: 'KBM',
    brandName: 'Mouse & Keyboard',
    subtitle: 'موس و کیبورد · Mouse & Keyboard',
    accentHex: '#a78bfa',
    pedestalGlowHex: '#a78bfa',
  },
  {
    id: 'ipad',
    label: 'iPad Touch',
    shortLabel: 'iPAD',
    brandName: 'iPad Pro',
    subtitle: '4-Finger Claw HUD',
    accentHex: '#f59e0b',
    pedestalGlowHex: '#f59e0b',
  },
];

export const DEVICE_BUTTONS: Record<DeviceType, DeviceButtonSpec[]> = {
  ps5: [
    { id: 'cross', label: 'Cross (X)' },
    { id: 'circle', label: 'Circle (O)' },
    { id: 'square', label: 'Square' },
    { id: 'triangle', label: 'Triangle' },
    { id: 'l1', label: 'L1' },
    { id: 'r1', label: 'R1' },
    { id: 'l2', label: 'L2' },
    { id: 'r2', label: 'R2' },
  ],
  xbox: [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
    { id: 'x', label: 'X' },
    { id: 'y', label: 'Y' },
    { id: 'lb', label: 'LB' },
    { id: 'rb', label: 'RB' },
    { id: 'lt', label: 'LT' },
    { id: 'rt', label: 'RT' },
  ],
  pc: [
    { id: 'w', label: 'W' },
    { id: 'a', label: 'A' },
    { id: 's', label: 'S' },
    { id: 'd', label: 'D' },
    { id: 'space', label: 'Space' },
    { id: 'mouse_left', label: 'LMB' },
    { id: 'mouse_right', label: 'RMB' },
  ],
  ipad: [
    { id: 'shoot', label: 'Fire', defaultTouch: { x: 0.82, y: 0.62 } },
    { id: 'aim', label: 'ADS', defaultTouch: { x: 0.72, y: 0.45 } },
    { id: 'move', label: 'Move', defaultTouch: { x: 0.22, y: 0.68 } },
    { id: 'jump', label: 'Jump', defaultTouch: { x: 0.88, y: 0.35 } },
  ],
};

export function normalizeDeviceType(raw: unknown): DeviceType {
  const s = String(raw ?? '').toLowerCase();
  if (s.includes('xbox')) return 'xbox';
  if (s.includes('pc') || s.includes('keyboard')) return 'pc';
  if (s.includes('ipad') || s.includes('mobile') || s.includes('touch')) return 'ipad';
  return 'ps5';
}

export const DEFAULT_SEQUENCES: Record<DeviceType, TrainingSequence> = {
  ps5: { title: '', duration_ms: 0, events: [] } as TrainingSequence,
  xbox: { title: '', duration_ms: 0, events: [] } as TrainingSequence,
  pc: { title: '', duration_ms: 0, events: [] } as TrainingSequence,
  ipad: { title: '', duration_ms: 0, events: [] } as TrainingSequence,
};

export const PS5_DEMO_PRESETS: DemoPreset[] = [];

export const DEVICE_DEMO_PRESETS: Record<DeviceType, DemoPreset[]> = {} as Record<DeviceType, DemoPreset[]>;
