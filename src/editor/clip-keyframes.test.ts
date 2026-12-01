import { describe, expect, it } from "vitest";
import { evaluateClipKeyframes, toggleClipPropertyKeyframe, upsertClipPropertyKeyframe } from "./clip-keyframes";
import type { ClipKeyframe } from "../types";

const base = { zoom: 100, rotation: 0, offsetX: 0, offsetY: 0, opacity: 1 };
const frame = (time: number, patch: Partial<ClipKeyframe> = {}): ClipKeyframe => ({ ...base, time, easing: "linear", ...patch });

describe("CapCut-style property keyframes", () => {
  it("interpolates only properties that own keyframes", () => {
    const frames = [
      frame(0, { offsetX: 0, properties: ["offsetX"] }),
      frame(2, { offsetX: 40, properties: ["offsetX"] })
    ];
    expect(evaluateClipKeyframes(base, frames, 1)).toEqual({ ...base, offsetX: 20 });
  });

  it("keeps other properties at their base values when one property is animated", () => {
    const frames = [
      frame(0, { zoom: 100, rotation: 0, properties: ["zoom"] }),
      frame(2, { zoom: 200, rotation: 90, properties: ["zoom"] })
    ];
    expect(evaluateClipKeyframes(base, frames, 1)).toMatchObject({ zoom: 150, rotation: 0 });
  });

  it("automatically merges changed properties at the same timestamp", () => {
    const first = upsertClipPropertyKeyframe([], base, 1, ["offsetX"]);
    const second = upsertClipPropertyKeyframe(first, { ...base, zoom: 140 }, 1, ["zoom"]);
    expect(second).toHaveLength(1);
    expect(second[0].properties?.sort()).toEqual(["offsetX", "zoom"]);
    expect(second[0].zoom).toBe(140);
  });

  it("toggles a property marker without deleting other properties at that time", () => {
    const frames = [frame(1, { properties: ["offsetX", "zoom"] })];
    const withoutZoom = toggleClipPropertyKeyframe(frames, base, 1, "zoom");
    expect(withoutZoom[0].properties).toEqual(["offsetX"]);
    expect(toggleClipPropertyKeyframe(withoutZoom, base, 1, "offsetX")).toEqual([]);
  });

  it("preserves legacy keyframes as full-transform keyframes", () => {
    const legacy = [frame(0, { zoom: 100 }), frame(2, { zoom: 200 })];
    expect(evaluateClipKeyframes(base, legacy, 1).zoom).toBe(150);
  });
});
