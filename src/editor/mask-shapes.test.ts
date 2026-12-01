import { describe, expect, it } from "vitest";
import { getMaskClipPath } from "./mask-shapes";

describe("shared preview clip masks", () => {
  it("returns geometry for every mask offered by the editor", () => {
    for (const shape of ["circle", "rounded", "horizontal", "vertical", "diamond", "hexagon", "star"] as const) {
      expect(getMaskClipPath(shape)).not.toBe("none");
    }
  });

  it("keeps no-mask clips unmasked", () => {
    expect(getMaskClipPath("none")).toBe("none");
    expect(getMaskClipPath(undefined)).toBe("none");
  });

  it("clamps rounded-mask radius to the supported range", () => {
    expect(getMaskClipPath("rounded", 90)).toBe("inset(0 round 50%)");
    expect(getMaskClipPath("rounded", -4)).toBe("inset(0 round 0%)");
  });
});
