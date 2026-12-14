import { describe, expect, it } from "vitest";
import { createTextMotionCss, resolveTextMotion } from "./text-motion-engine";
import { resolveTextEffect } from "./text-effect-engine";

describe("reusable text motion engine", () => {
  it("resolves entrance, exit and loop phases from catalogue labels", () => {
    expect(resolveTextMotion("Fade In").phase).toBe("in");
    expect(resolveTextMotion("Slide Out").phase).toBe("out");
    expect(resolveTextMotion("Float Loop").phase).toBe("loop");
  });

  it("clamps durations and provides valid repeat behavior", () => {
    expect(resolveTextMotion("Pulse Loop", "loop", 1).durationMs).toBe(80);
    expect(resolveTextMotion("Fade In", "in", 20000).durationMs).toBe(10000);
    expect(resolveTextMotion("Pulse Loop").iterations).toBe("infinite");
  });

  it("creates CSS keyframes and an animation class", () => {
    const css = createTextMotionCss(resolveTextMotion("Zoom In"));
    expect(css).toContain("@keyframes nexus-zoom-in");
    expect(css).toContain(".nexus-motion-zoom-in");
    expect(css).toContain("animation:nexus-zoom-in");
  });
});

describe("adjustable text effect renderer", () => {
  it("creates a gradient text treatment with adjustable colors and angle", () => {
    const style = resolveTextEffect("Aurora Gradient", { color:"#ff00aa", secondaryColor:"#00ddff", angle:45 });
    expect(style.backgroundImage).toContain("45deg");
    expect(style.backgroundImage).toContain("#ff00aa");
    expect(style.WebkitTextFillColor).toBe("transparent");
  });

  it("creates outline and 3D treatments", () => {
    expect(resolveTextEffect("Bold Stroke", { spread:5 }).WebkitTextStroke).toContain("px");
    expect(resolveTextEffect("3D Depth", { intensity:90 }).textShadow?.split(",").length).toBeGreaterThan(2);
  });

  it("clamps controls and rejects unsafe CSS color strings", () => {
    const style = resolveTextEffect("Neon Glow", { intensity:500, opacity:250, color:"red;position:fixed" });
    expect(style.opacity).toBe(1);
    expect(style.textShadow).toContain("#8b5cf6");
  });
});
