import type { ClipKeyframe, ClipKeyframeProperty } from "../types";

export type ClipMotionValues = Pick<ClipKeyframe, "zoom" | "rotation" | "offsetX" | "offsetY" | "opacity">;
export const CLIP_KEYFRAME_PROPERTIES: ClipKeyframeProperty[] = ["offsetX", "offsetY", "zoom", "rotation", "opacity"];

const ease = (value: number, mode: ClipKeyframe["easing"] = "linear") => {
  const t = Math.max(0, Math.min(1, value));
  if (mode === "ease-in") return t * t;
  if (mode === "ease-out") return 1 - (1 - t) * (1 - t);
  if (mode === "ease-in-out") return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  return t;
};

export function evaluateClipKeyframes(base: ClipMotionValues, frames: ClipKeyframe[] = [], time: number): ClipMotionValues {
  const result = { ...base };
  for (const property of CLIP_KEYFRAME_PROPERTIES) {
    const points = frames.filter(frame => Number.isFinite(frame.time) && (!frame.properties?.length || frame.properties.includes(property))).sort((a,b)=>a.time-b.time);
    if (!points.length) continue;
    if (time <= points[0].time) { result[property] = points[0][property]; continue; }
    if (time >= points[points.length-1].time) { result[property] = points[points.length-1][property]; continue; }
    const rightIndex = points.findIndex(frame => frame.time >= time);
    const left = points[rightIndex-1], right = points[rightIndex];
    const progress = ease((time-left.time)/Math.max(.0001,right.time-left.time), left.easing);
    result[property] = left[property] + (right[property]-left[property]) * progress;
  }
  return result;
}

export function upsertClipPropertyKeyframe(frames: ClipKeyframe[] = [], values: ClipMotionValues, time: number, properties: ClipKeyframeProperty[]): ClipKeyframe[] {
  const next = frames.map(frame => ({ ...frame, properties: frame.properties?.length ? [...frame.properties] : [...CLIP_KEYFRAME_PROPERTIES] }));
  const existing = next.findIndex(frame => Math.abs(frame.time-time) <= .04);
  if (existing >= 0) {
    const frame = next[existing];
    next[existing] = { ...frame, ...values, time, properties: [...new Set([...(frame.properties || []), ...properties])] };
  } else {
    next.push({ ...values, time, properties: [...new Set(properties)], easing: "ease-in-out" });
  }
  return next.sort((a,b)=>a.time-b.time);
}

/** Adds a gesture-driven keyframe using CapCut's start-state + changed-state behaviour. */
export function upsertGestureKeyframe(
  frames: ClipKeyframe[] = [],
  base: ClipMotionValues,
  values: ClipMotionValues,
  time: number,
  properties: ClipKeyframeProperty[]
): ClipKeyframe[] {
  const selected = [...new Set(properties)];
  let next = [...frames];
  if (time > .04) {
    const missing = selected.filter(property => !next.some(frame => !frame.properties?.length || frame.properties.includes(property)));
    if (missing.length) {
      const startValues = evaluateClipKeyframes(base, next, 0);
      next = upsertClipPropertyKeyframe(next, startValues, 0, missing);
    }
  }
  return upsertClipPropertyKeyframe(next, values, time, selected);
}

export function toggleClipPropertyKeyframe(frames: ClipKeyframe[] = [], values: ClipMotionValues, time: number, property: ClipKeyframeProperty): ClipKeyframe[] {
  const next = frames.map(frame => ({ ...frame, properties: frame.properties?.length ? [...frame.properties] : [...CLIP_KEYFRAME_PROPERTIES] }));
  const index = next.findIndex(frame => Math.abs(frame.time-time) <= .04 && frame.properties?.includes(property));
  if (index >= 0) {
    next[index].properties = next[index].properties!.filter(item => item !== property);
    if (!next[index].properties.length) next.splice(index,1);
  } else {
    const sameTime = next.findIndex(frame => Math.abs(frame.time-time) <= .04);
    if (sameTime >= 0) next[sameTime] = { ...next[sameTime], ...values, properties: [...(next[sameTime].properties || []), property] };
    else next.push({ ...values, time, properties: [property], easing: "ease-in-out" });
  }
  return next.sort((a,b)=>a.time-b.time);
}
