export type TextMotionPhase = "in" | "out" | "loop";
export type TextMotionDefinition = {
  id: string;
  name: string;
  phase: TextMotionPhase;
  durationMs: number;
  easing: string;
  iterations: number | "infinite";
  keyframes: Array<{ offset: number; opacity: number; transform: string; filter?: string; clipPath?: string }>;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
const ease = (name: string) => /elastic|bounce/i.test(name) ? "cubic-bezier(.2,1.6,.35,1)" : /fast|impact/i.test(name) ? "cubic-bezier(.16,1,.3,1)" : /smooth|soft/i.test(name) ? "cubic-bezier(.22,.61,.36,1)" : "cubic-bezier(.4,0,.2,1)";

function framesFor(name: string, phase: TextMotionPhase): TextMotionDefinition["keyframes"] {
  const n = name.toLowerCase();
  if (phase === "loop") {
    if (/pulse|heartbeat|pop/i.test(n)) return [{offset:0,opacity:1,transform:"scale(1)"},{offset:.5,opacity:.92,transform:"scale(1.07)"},{offset:1,opacity:1,transform:"scale(1)"}];
    if (/float|drift|swing|wave/i.test(n)) return [{offset:0,opacity:1,transform:"translate3d(0,0,0) rotate(0deg)"},{offset:.5,opacity:1,transform:"translate3d(0,-9px,0) rotate(1deg)"},{offset:1,opacity:1,transform:"translate3d(0,0,0) rotate(0deg)"}];
    return [{offset:0,opacity:.78,transform:"scale(1)",filter:"brightness(1)"},{offset:.5,opacity:1,transform:"scale(1.015)",filter:"brightness(1.25)"},{offset:1,opacity:.78,transform:"scale(1)",filter:"brightness(1)"}];
  }
  const hidden = /slide|rise|drop|sweep/i.test(n) ? "translate3d(0,24px,0)" : /zoom|shrink|pop|impact|power/i.test(n) ? "scale(.72)" : /glitch|digital|warp/i.test(n) ? "translate3d(12px,0,0) skewX(8deg)" : "translate3d(0,0,0)";
  const visible = "translate3d(0,0,0) scale(1)";
  const start = phase === "out" ? visible : hidden;
  const finish = phase === "out" ? hidden : visible;
  const startClip = /wipe|reveal|sweep/i.test(n) ? "inset(0 100% 0 0)" : undefined;
  const endClip = startClip ? "inset(0 0 0 0)" : undefined;
  return [
    {offset:0,opacity:phase==="out"?1:0,transform:start,filter:/blur/i.test(n)?"blur(12px)":undefined,clipPath:phase==="out"?endClip:startClip},
    {offset:.72,opacity:phase==="out"?.08:1,transform:finish,filter:"blur(0px)",clipPath:phase==="out"?startClip:endClip},
    {offset:1,opacity:phase==="out"?0:1,transform:finish,filter:"blur(0px)",clipPath:phase==="out"?startClip:endClip}
  ];
}

/** Resolve a catalogue label to a deterministic, reusable CSS/Web Animations definition. */
export function resolveTextMotion(name: string, phase?: TextMotionPhase, durationMs = 520): TextMotionDefinition {
  const normalized = name.trim().toLowerCase();
  const resolvedPhase = phase || (/\bout\b/.test(normalized) ? "out" : /\bloop\b/.test(normalized) ? "loop" : "in");
  const id = normalized.replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"") || "text-motion";
  return {
    id,
    name: name.trim() || "Fade In",
    phase: resolvedPhase,
    durationMs: clamp(durationMs, 80, 10000),
    easing: ease(name),
    iterations: resolvedPhase === "loop" ? "infinite" : 1,
    keyframes: framesFor(name, resolvedPhase)
  };
}

export function createTextMotionCss(definition: TextMotionDefinition): string {
  const frames = definition.keyframes.map(frame => {
    const declarations = [
      `opacity:${frame.opacity}`,
      `transform:${frame.transform}`,
      frame.filter ? `filter:${frame.filter}` : "",
      frame.clipPath ? `clip-path:${frame.clipPath}` : ""
    ].filter(Boolean).join(";");
    return `${Math.round(frame.offset * 100)}%{${declarations}}`;
  }).join("");
  return `@keyframes nexus-${definition.id}{${frames}}\n.nexus-motion-${definition.id}{animation:nexus-${definition.id} ${definition.durationMs}ms ${definition.easing} ${definition.iterations};}`;
}
