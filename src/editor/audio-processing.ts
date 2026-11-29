/**
 * Shared live/export audio processing helpers.
 * Presets are deterministic and intentionally conservative so speech remains intelligible.
 */
export type VoiceFxPreset = "none" | "telephone" | "radio" | "warm" | "echo";
export type VoiceFxSettings = {
  highPassHz: number;
  lowPassHz: number;
  compression: number;
  delayMix: number;
  delayTime: number;
  delayFeedback: number;
};

const VOICE_FX: Record<VoiceFxPreset, VoiceFxSettings> = {
  none: { highPassHz: 20, lowPassHz: 20000, compression: 0, delayMix: 0, delayTime: 0.24, delayFeedback: 0 },
  telephone: { highPassHz: 320, lowPassHz: 3400, compression: 42, delayMix: 0, delayTime: 0.18, delayFeedback: 0 },
  radio: { highPassHz: 180, lowPassHz: 5200, compression: 58, delayMix: 0, delayTime: 0.18, delayFeedback: 0 },
  warm: { highPassHz: 55, lowPassHz: 10500, compression: 24, delayMix: 0, delayTime: 0.2, delayFeedback: 0 },
  echo: { highPassHz: 70, lowPassHz: 15000, compression: 12, delayMix: 0.2, delayTime: 0.28, delayFeedback: 0.22 }
};

export function getVoiceFxSettings(preset?: VoiceFxPreset | string): VoiceFxSettings {
  return VOICE_FX[(preset as VoiceFxPreset) in VOICE_FX ? preset as VoiceFxPreset : "none"];
}

/** Soft downward-expander for the editor's live/export noise-gate control. */
export function getSoftNoiseGateGain(rms: number, strength: number): number {
  const level = Math.max(0, Number.isFinite(rms) ? rms : 0);
  const amount = Math.max(0, Math.min(100, Number.isFinite(strength) ? strength : 0));
  if (amount === 0) return 1;
  const threshold = 0.00045 + amount * 0.00032;
  const floor = 0.16;
  const knee = Math.max(0.00025, threshold * 0.8);
  if (level >= threshold + knee) return 1;
  if (level <= Math.max(0, threshold - knee)) return floor;
  const position = (level - (threshold - knee)) / (2 * knee);
  const eased = position * position * (3 - 2 * position);
  return floor + (1 - floor) * eased;
}
