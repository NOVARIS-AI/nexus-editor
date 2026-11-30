/**
 * NEXUS Media Engine
 * Mediabunny handles incremental, timestamp-aware decoding for timeline assets.
 * The UI keeps lightweight browser-native fallbacks for older Android WebViews.
 */
/** Choose a useful thumbnail density without exhausting low-memory phones. */
export function getFilmstripFrameCount(durationSeconds: number, performanceTier: string = "balanced"): number {
  const safeDuration = Number.isFinite(durationSeconds) ? Math.max(0, durationSeconds) : 0;
  const limit = performanceTier === "compact" ? 24 : performanceTier === "power" ? 64 : 40;
  return Math.max(12, Math.min(limit, Math.ceil(safeDuration * 0.75)));
}

export async function extractNativeVideoFilmstripFrames(file: File, sourceStart: number, sourceEnd: number, count: number): Promise<string[]> {
  const video = document.createElement("video");
  const objectUrl = URL.createObjectURL(file);
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  video.src = objectUrl;
  const frames: string[] = Array.from({ length: count }, () => '');
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error("Native video metadata timed out")), 12000);
      video.addEventListener("loadedmetadata", () => { window.clearTimeout(timer); resolve(); }, { once: true });
      video.addEventListener("error", () => { window.clearTimeout(timer); reject(new Error("Native video decoder could not open this file")); }, { once: true });
      video.load();
    });
    const width = 112;
    const height = Math.max(48, Math.min(180, Math.round(width * (video.videoHeight || 9) / Math.max(1, video.videoWidth || 16))));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context || !video.videoWidth || !video.videoHeight) return [];
    const span = Math.max(0.04, Math.min(sourceEnd, video.duration) - Math.max(0, sourceStart));
    for (let index = 0; index < count; index++) {
      const timestamp = Math.max(0, Math.min(video.duration - 0.06, sourceStart + span * ((index + 0.5) / count)));
      try {
        await new Promise<void>((resolve, reject) => {
          const timer = window.setTimeout(() => reject(new Error("Native video frame seek timed out")), 5000);
          const onSeeked = () => {
            window.clearTimeout(timer);
            video.removeEventListener("error", onError);
            // Allow the WebView compositor one paint after the seek completes.
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
          };
          const onError = () => {
            window.clearTimeout(timer);
            video.removeEventListener("seeked", onSeeked);
            reject(new Error("Native video frame decode failed"));
          };
          video.addEventListener("seeked", onSeeked, { once: true });
          video.addEventListener("error", onError, { once: true });
          video.currentTime = timestamp;
        });
        if (video.readyState < 2 || !video.videoWidth) continue;
        context.drawImage(video, 0, 0, width, height);
        const pixels = context.getImageData(0, 0, width, height).data;
        let total = 0;
        let totalSquared = 0;
        const samples = Math.max(1, Math.floor(pixels.length / 4));
        for (let p = 0; p < pixels.length; p += 4) {
          const luminance = pixels[p] * 0.2126 + pixels[p + 1] * 0.7152 + pixels[p + 2] * 0.0722;
          total += luminance;
          totalSquared += luminance * luminance;
        }
        const mean = total / samples;
        const variance = Math.max(0, totalSquared / samples - mean * mean);
        if (mean > 4 || variance > 5) frames[index] = canvas.toDataURL("image/jpeg", 0.74);
      } catch {
        // Skip only the failed timestamp; later frames may still decode.
      }
    }
  } finally {
    video.pause();
    video.removeAttribute("src");
    try { video.load(); } catch {}
    URL.revokeObjectURL(objectUrl);
  }
  return frames;
}

export async function extractVideoFilmstripFrames(
  file: File,
  clipDuration: number,
  sourceIn = 0,
  sourceOut?: number,
  onProgress?: (frames: string[]) => void,
  performanceTier: string = "balanced",
): Promise<string[]> {
  const { Input, ALL_FORMATS, BlobSource, CanvasSink } = await import("mediabunny");
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  const track = await input.getPrimaryVideoTrack();
  if (!track || !(await track.canDecode())) throw new Error("Video track cannot be decoded");
  const firstTimestamp = await track.getFirstTimestamp();
  const trackDuration = await track.computeDuration();
  const trackEnd = firstTimestamp + trackDuration;
  const start = Math.max(firstTimestamp, firstTimestamp + Math.max(0, sourceIn));
  const requestedEnd = Number.isFinite(sourceOut) && (sourceOut as number) > sourceIn
    ? firstTimestamp + (sourceOut as number)
    : start + Math.max(0.1, clipDuration);
  const end = Math.min(trackEnd, Math.max(start + 0.04, requestedEnd));
  if (!(end > start)) throw new Error("Video clip has no decodable duration");

  // Sparse timestamp decoding avoids repeatedly seeking a DOM video element.
  // A one-canvas pool bounds GPU memory on lower-end Android devices.
  const sink = new CanvasSink(track, { width: 112, poolSize: 1 });
  // Keep a continuous-looking filmstrip while bounding image memory on Android.
  // Compact phones receive fewer cells; higher-end devices can retain more detail.
  const sampleSpan = Math.max(0.04, end - start);
  const count = getFilmstripFrameCount(sampleSpan, performanceTier);
  const timestamps = Array.from({ length: count }, (_, index) =>
    start + sampleSpan * ((index + 0.5) / count)
  );
  const outputCanvas = document.createElement("canvas");
  const outputContext = outputCanvas.getContext("2d");
  if (!outputContext) throw new Error("Canvas rendering is unavailable");
  const frames: string[] = Array.from({ length: count }, () => '');
  let decodedNonBlackFrames = 0;
  let frameIndex = 0;

  for await (const result of sink.canvasesAtTimestamps(timestamps)) {
    const fallbackIndex = frameIndex++;
    if (!result?.canvas) continue;
    // CanvasSink may omit unavailable timestamps. Use the decoded timestamp
    // when provided so a skipped frame never shifts every later thumbnail.
    const decodedTimestamp = Number(result.timestamp);
    const currentIndex = Number.isFinite(decodedTimestamp)
      ? timestamps.reduce((best, time, index) =>
          Math.abs(time - decodedTimestamp) < Math.abs(timestamps[best] - decodedTimestamp) ? index : best, 0)
      : fallbackIndex;
    if (currentIndex < 0 || currentIndex >= count) continue;
    const source = result.canvas;
    const width = 112;
    const height = Math.max(48, Math.min(180, Math.round(width * source.height / Math.max(1, source.width))));
    outputCanvas.width = width;
    outputCanvas.height = height;
    outputContext.drawImage(source, 0, 0, width, height);
    // Mediabunny can occasionally yield an allocated but unpainted canvas on
    // Android WebView. Detect a uniformly empty frame before accepting it.
    let looksDecoded = true;
    try {
      const pixels = outputContext.getImageData(0, 0, width, height).data;
      let total = 0;
      let totalSquared = 0;
      const samples = Math.max(1, Math.floor(pixels.length / 4));
      for (let p = 0; p < pixels.length; p += 4) {
        const luminance = (pixels[p] * 0.2126 + pixels[p + 1] * 0.7152 + pixels[p + 2] * 0.0722);
        total += luminance;
        totalSquared += luminance * luminance;
      }
      const mean = total / samples;
      const variance = Math.max(0, totalSquared / samples - mean * mean);
      looksDecoded = mean > 4 || variance > 5;
    } catch {
      // If pixel inspection is blocked, retain the decoded frame.
    }
    if (looksDecoded) {
      decodedNonBlackFrames++;
      frames[currentIndex] = outputCanvas.toDataURL("image/jpeg", 0.74);
    }
    if ((currentIndex + 1) % 8 === 0) onProgress?.([...frames]);
  }

  // If the decoder returned only black/empty canvases, retry with the browser's
  // native video decoder. This is especially important on Android WebView.
  if (decodedNonBlackFrames < count) {
    const nativeFrames = await extractNativeVideoFilmstripFrames(file, start - firstTimestamp, end - firstTimestamp, count);
    // Keep every valid frame from both decoders. A partial native fallback
    // must not replace and discard good Mediabunny frames at other timestamps.
    const mergedFrames = frames.map((frame, index) => frame || nativeFrames[index] || '');
    if (mergedFrames.some((frame) => Boolean(frame))) {
      onProgress?.([...mergedFrames]);
      return mergedFrames;
    }
  }
  onProgress?.([...frames]);
  return frames;
}

export async function extractAudioWaveformPeaks(file: File, requestedBars = 144): Promise<number[]> {
  const { Input, ALL_FORMATS, BlobSource, AudioSampleSink } = await import("mediabunny");
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  const track = await input.getPrimaryAudioTrack();
  if (!track || !(await track.canDecode())) throw new Error("Audio track cannot be decoded");
  const sampleRate = await track.getSampleRate();
  const duration = await track.computeDuration();
  const firstTimestamp = await track.getFirstTimestamp();
  if (!sampleRate || !duration) throw new Error("Audio track has no duration");

  const tierLimit = requestedBars <= 96 ? 96 : requestedBars <= 144 ? 144 : 240;
  const count = Math.max(48, Math.min(tierLimit, requestedBars));
  const peaks = new Float32Array(count);
  const sink = new AudioSampleSink(track);

  // Decode short audio samples incrementally; never load the entire audio file
  // into one giant AudioBuffer (which can exhaust memory on mobile).
  for await (const sample of sink.samples(firstTimestamp, firstTimestamp + duration)) {
    try {
      const byteLength = sample.allocationSize({ format: "f32", planeIndex: 0 });
      const channel = new Float32Array(Math.floor(byteLength / 4));
      await sample.copyTo(channel, { format: "f32", planeIndex: 0 });
      const sampleStart = sample.timestamp - firstTimestamp;
      for (let index = 0; index < channel.length; index++) {
        const time = sampleStart + index / sampleRate;
        const bar = Math.min(count - 1, Math.floor((time / duration) * count));
        if (bar >= 0) peaks[bar] = Math.max(peaks[bar], Math.abs(channel[index] || 0));
      }
    } finally {
      sample.close();
    }
  }

  let maximum = 0;
  for (const peak of peaks) maximum = Math.max(maximum, peak);
  if (maximum <= 0) return Array.from({ length: count }, () => 0.04);
  return Array.from(peaks, peak => Math.max(0.045, Math.sqrt(peak / maximum)));
}
