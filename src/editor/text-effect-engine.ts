export type TextEffectControls = {
  intensity?: number;
  blur?: number;
  spread?: number;
  angle?: number;
  color?: string;
  secondaryColor?: string;
  opacity?: number;
};
export type TextEffectStyle = {
  color: string;
  backgroundImage?: string;
  textShadow?: string;
  filter?: string;
  WebkitTextStroke?: string;
  backgroundClip?: string;
  WebkitBackgroundClip?: string;
  WebkitTextFillColor?: string;
  transform?: string;
  opacity: number;
  paintOrder?: string;
};

const clamp = (value: number, min: number, max: number, fallback: number) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : fallback));
const safeColor = (value: string | undefined, fallback: string) =>
  value && /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\))$/i.test(value) ? value : fallback;

/** Convert a catalogue effect label and user controls into a renderer-ready CSS style. */
export function resolveTextEffect(name: string, controls: TextEffectControls = {}): TextEffectStyle {
  const label = name.toLowerCase();
  const amount = clamp(controls.intensity ?? 55, 0, 100, 55) / 100;
  const blur = clamp(controls.blur ?? 12, 0, 48, 12);
  const spread = clamp(controls.spread ?? 2, 0, 16, 2);
  const opacity = clamp(controls.opacity ?? 100, 0, 100, 100) / 100;
  const color = safeColor(controls.color, "#8b5cf6");
  const secondary = safeColor(controls.secondaryColor, "#22d3ee");
  const shadow = `0 0 ${(blur * amount).toFixed(1)}px ${(spread * amount).toFixed(1)}px ${color}`;
  const base: TextEffectStyle = { color:"#ffffff", opacity, textShadow:shadow };
  if (/outline|stroke|border/i.test(label)) {
    return {...base, WebkitTextStroke:`${Math.max(1, spread * amount).toFixed(1)}px ${color}`, paintOrder:"stroke fill", textShadow:"none"};
  }
  if (/gradient|sunrise|ocean|aurora|sunset|candy|prism/i.test(label)) {
    return {...base, backgroundImage:`linear-gradient(${clamp(controls.angle ?? 110,0,360,110)}deg, ${color}, ${secondary})`, backgroundClip:"text", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent", textShadow:"none"};
  }
  if (/metal|chrome|gold|silver|copper|foil/i.test(label)) {
    return {...base, backgroundImage:`linear-gradient(135deg, #fff8d7 0%, ${color} 28%, #fff 48%, ${secondary} 70%, #6b4b24 100%)`, backgroundClip:"text", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent", textShadow:"none"};
  }
  if (/glass|frost|crystal/i.test(label)) {
    return {...base, color, textShadow:`0 1px 1px rgba(255,255,255,.65), 0 0 ${(blur*amount).toFixed(1)}px ${color}`, WebkitTextStroke:`0.5px rgba(255,255,255,${(0.35*amount).toFixed(2)})`};
  }
  if (/glitch|rgb|scanline|signal|pixel/i.test(label)) {
    return {...base, color, textShadow:`-${(spread*amount).toFixed(1)}px 0 ${color}, ${(spread*amount).toFixed(1)}px 0 ${secondary}, 0 0 ${(blur*amount).toFixed(1)}px ${color}`};
  }
  if (/3d|extrude|bevel|emboss|depth|perspective/i.test(label)) {
    return {...base, color, textShadow:Array.from({length:Math.max(1,Math.round(1+amount*5))},(_,i)=>`${(i+1)*spread*amount}px ${(i+1)*spread*amount}px 0 ${i%2?secondary:color}`).join(",")};
  }
  if (/fire|energy|lightning|plasma|spark/i.test(label)) {
    return {...base, color, textShadow:`0 0 ${(blur*amount).toFixed(1)}px #ffcf70, 0 0 ${(blur*2*amount).toFixed(1)}px ${color}, 0 0 ${(blur*3*amount).toFixed(1)}px ${secondary}`};
  }
  if (/ice|water|frozen|frost|ripple/i.test(label)) {
    return {...base, color:"#e8faff", textShadow:`0 0 ${(blur*amount).toFixed(1)}px #b8f2ff, 0 2px ${(spread*amount).toFixed(1)}px ${color}`};
  }
  return base;
}
