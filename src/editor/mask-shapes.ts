export type ClipMaskShape = "none" | "circle" | "rounded" | "horizontal" | "vertical" | "diamond" | "hexagon" | "star";

/** CSS mask geometry shared by the live preview for clips and overlay layers. */
export function getMaskClipPath(shape: ClipMaskShape | undefined, radius = 12): string {
  switch (shape || "none") {
    case "circle": return "ellipse(50% 50% at 50% 50%)";
    case "rounded": return `inset(0 round ${Math.max(0, Math.min(50, Number.isFinite(radius) ? radius : 12))}%)`;
    case "horizontal": return "inset(25% 0)";
    case "vertical": return "inset(0 25%)";
    case "diamond": return "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)";
    case "hexagon": return "polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)";
    case "star": return "polygon(50% 0, 61% 35%, 98% 35%, 68% 57%, 79% 93%, 50% 71%, 21% 93%, 32% 57%, 2% 35%, 39% 35%)";
    default: return "none";
  }
}
