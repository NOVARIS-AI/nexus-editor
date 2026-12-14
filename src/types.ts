export type MediaKind = "video" | "audio" | "image";
export interface MediaAsset {
  id: string; name: string; kind: MediaKind; duration: number;
  width?: number; height?: number; mimeType: string; file?: File; objectUrl?: string;
  source?: { type: "personal" | "commons" | "stock" | "generated"; pageUrl?: string; creator?: string; license?: string; licenseUrl?: string; attribution?: string };
}
export type ClipKeyframeProperty = "zoom" | "rotation" | "offsetX" | "offsetY" | "opacity";
export interface ClipKeyframe { time: number; zoom: number; rotation: number; offsetX: number; offsetY: number; opacity: number; properties?: ClipKeyframeProperty[]; easing?: "linear" | "ease-in" | "ease-out" | "ease-in-out"; }
export interface TimelineClip {
  id: string; assetId: string; trackId: string; start: number;
  sourceIn: number; sourceOut: number; label: string;
  exposure?: number; temperature?: number; tint?: number; highlights?: number; shadows?: number; vignette?: number; blendMode?: "normal" | "multiply" | "screen" | "overlay" | "darken" | "lighten" | "soft-light" | "hard-light"; maskShape?: "none" | "circle" | "rounded" | "horizontal" | "vertical" | "diamond" | "hexagon" | "star"; maskRadius?: number; gain?: number; pan?: number; muted?: boolean; highPassHz?: number; lowPassHz?: number; compression?: number; noiseGate?: number; voiceFx?: "none" | "telephone" | "radio" | "warm" | "echo"; fadeIn?: number; fadeOut?: number; speed?: number; reverse?: boolean; speedCurve?: { position: number; speed: number }[]; chromaKeyEnabled?: boolean; chromaKeyColor?: string; chromaKeyTolerance?: number; chromaKeySoftness?: number; chromaKeySpill?: number; rotation?: number; brightness?: number; contrast?: number; saturation?: number; zoom?: number; offsetX?: number; offsetY?: number; filter?: string; visualEffect?: string; visualEffectIntensity?: number; opacity?: number; transitionIn?: number; transitionOut?: number; transitionStyle?: "fade" | "zoom" | "wipe" | "slide" | "blur"; fit?: "cover" | "contain"; flipHorizontal?: boolean; flipVertical?: boolean; keyframes?: ClipKeyframe[];
  aiScene?: { productionSceneId?: string; title: string; visual: string; narration: string; sourceType: "personal" | "commons" | "generated" | "native-fallback" };
}
export interface TimelineTrack {
  id: string; name: string; kind: "video" | "audio" | "overlay"; muted: boolean; hidden: boolean;
  volume?: number; pan?: number; solo?: boolean; locked?: boolean; opacity?: number; blendMode?: "normal" | "multiply" | "screen" | "overlay" | "darken" | "lighten" | "soft-light" | "hard-light";
}
export interface TimelineTextLayer {
  id: string; trackId: string; start: number; duration: number; text: string; productionSceneId?: string;
  blendMode?: "normal" | "multiply" | "screen" | "overlay" | "darken" | "lighten" | "soft-light" | "hard-light";
  color: string; fontSize: number; fontFamily: string; x?: number; y?: number; opacity?: number; rotation?: number; backgroundColor?: string; padding?: number; bubbleRadius?: number; bubbleBorder?: string; textShadow?: string; align?: "left" | "center" | "right"; shadow?: boolean; visible?: boolean; locked?: boolean; stackOrder?: number; groupId?: string; groupName?: string; animation?: "none" | "fade" | "pop" | "rise" | "drop" | "slide-left" | "slide-right" | "zoom-in" | "zoom-out" | "rotate" | "bounce" | "flip" | "blur-in" | "type-reveal" | "tracking" | "glow-pulse" | "shake" | "swing" | "elastic" | "wipe" | "drift" | "pulse" | "flicker" | "float" | "spin-pop"; animationMode?: "In" | "Out" | "Loop"; effectPreset?: string; effectIntensity?: number; effectColor?: string; effectSecondaryColor?: string;
}
export interface TimelineImageLayer {
  id: string; assetId: string; trackId: string; start: number; duration: number;
  x: number; y: number; scale: number; rotation: number; opacity: number;
  visible: boolean; locked: boolean; stackOrder?: number; groupId?: string; groupName?: string; fit?: "contain" | "cover"; blendMode?: "normal" | "multiply" | "screen" | "overlay" | "darken" | "lighten" | "soft-light" | "hard-light";
  maskShape?: "none" | "circle" | "rounded" | "horizontal" | "vertical" | "diamond" | "hexagon" | "star"; maskRadius?: number;
  generationPrompt?: string; generationJobId?: string;
}
export interface NexusProject {
  format: "nexusproj"; schemaVersion: 1; name: string; createdAt: string; updatedAt: string;
  frameRate: number; width: number; height: number;
  assets: Omit<MediaAsset, "file" | "objectUrl">[]; tracks: TimelineTrack[]; clips: TimelineClip[]; textLayers?: TimelineTextLayer[]; imageLayers?: TimelineImageLayer[];
}