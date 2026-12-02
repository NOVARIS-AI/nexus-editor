const safeBase = (value) => {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.toString().replace(/\/$/, "");
  } catch { return null; }
};

export default async function handler(req, res, workerEnv = {}) {
  res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=900");
  if (req.method !== "GET") return res.status(405).json({ error: "Use GET to retrieve current audio trend metadata." });
  const region = String(req.query?.region || "NG").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2) || "NG";
  const base = safeBase(process.env.NEXUS_AUDIO_ENGINE_URL || process.env.NEXUS_ENGINE_WORKER_URL || workerEnv.NEXUS_AUDIO_ENGINE_URL || workerEnv.NEXUS_ENGINE_WORKER_URL || "");
  const token = process.env.NEXUS_AUDIO_ENGINE_TOKEN || process.env.NEXUS_ENGINE_WORKER_TOKEN || workerEnv.NEXUS_AUDIO_ENGINE_TOKEN || workerEnv.NEXUS_ENGINE_WORKER_TOKEN;
  if (!base || !token) return res.status(503).json({ error: "Audio trend discovery is not connected to its background worker." });
  try {
    const upstream = await fetch(base + "/trends?region=" + encodeURIComponent(region), {
      headers: { Authorization: "Bearer " + token, Accept: "application/json" },
      signal: AbortSignal.timeout(15000)
    });
    const payload = await upstream.json().catch(() => null);
    if (!upstream.ok || !payload || !Array.isArray(payload.tracks)) {
      return res.status(upstream.status >= 500 ? 502 : upstream.status || 502).json({ error: "The background trend service is temporarily unavailable." });
    }
    const tracks = payload.tracks.slice(0, 60).filter((item) =>
      item && typeof item.title === "string" && typeof item.artist === "string" &&
      typeof item.url === "string" && /^https:\/\//i.test(item.url)
    );
    return res.status(200).json({
      region,
      updatedAt: typeof payload.updatedAt === "string" ? payload.updatedAt : null,
      providers: Array.isArray(payload.providers) ? payload.providers.filter((item) => typeof item === "string").slice(0, 8) : [],
      tracks,
      warnings: Array.isArray(payload.warnings) ? payload.warnings.filter((item) => typeof item === "string").slice(0, 6) : []
    });
  } catch {
    return res.status(502).json({ error: "The background trend service timed out or could not be reached." });
  }
}
