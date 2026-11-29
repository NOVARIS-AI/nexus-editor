import { describe, expect, it } from "vitest";
import { getSoftNoiseGateGain, getVoiceFxSettings } from "./audio-processing";

describe("voice FX presets", () => {
  it("keeps the original preset neutral", () => {
    expect(getVoiceFxSettings("none")).toEqual({
      highPassHz: 20, lowPassHz: 20000, compression: 0,
      delayMix: 0, delayTime: 0.24, delayFeedback: 0
    });
  });

  it("narrows the frequency range for telephone and radio", () => {
    const telephone = getVoiceFxSettings("telephone");
    const radio = getVoiceFxSettings("radio");
    expect(telephone.highPassHz).toBeGreaterThan(20);
    expect(telephone.lowPassHz).toBeLessThan(4000);
    expect(radio.compression).toBeGreaterThan(telephone.compression);
  });

  it("adds a bounded delay send only for echo", () => {
    expect(getVoiceFxSettings("echo").delayMix).toBeGreaterThan(0);
    expect(getVoiceFxSettings("echo").delayFeedback).toBeLessThan(0.5);
    expect(getVoiceFxSettings("warm").delayMix).toBe(0);
  });

  it("falls back safely for unknown presets", () => {
    expect(getVoiceFxSettings("unrecognised")).toEqual(getVoiceFxSettings("none"));
  });
});

describe("soft noise gate", () => {
  it("is transparent when disabled and bounded when enabled", () => {
    expect(getSoftNoiseGateGain(0, 0)).toBe(1);
    expect(getSoftNoiseGateGain(0, 100)).toBeGreaterThanOrEqual(0.16);
    expect(getSoftNoiseGateGain(1, 100)).toBeLessThanOrEqual(1);
  });
});
