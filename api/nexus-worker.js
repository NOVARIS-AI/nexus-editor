const json = (res, status, body) => res.status(status).json(body);
const workerBase = (value) => {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || !url.hostname.endsWith(".workers.dev")) return null;
    return url.toString().replace(/\/$/, "");
  } catch { return null; }
};
const cleanPrompt = (value) => typeof value === "string" && value.trim().length > 0 && value.length <= 12000;
const buckets = new Map();
const allowRequest = (key, task, now = Date.now()) => {
  const windowMs = 10 * 60_000;
  const limit = task === "image" ? 3 : 12;
  const current = buckets.get(key);
  if (!current || now - current.startedAt >= windowMs) {
    buckets.set(key, { startedAt: now, count: 1 });
    if (buckets.size > 2000) for (const [id, value] of buckets) if (now - value.startedAt >= windowMs) buckets.delete(id);
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
};
export default async function handler(req, res, workerEnv = {}) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Vary", "Origin");
  const origin = String(req.headers.origin || "");
  let requestOrigin = "";
  try { requestOrigin = new URL(req.url).origin; } catch { /* The origin is checked below. */ }
  const allowedOrigin = origin && (
    origin === requestOrigin ||
    origin === process.env.NEXUS_APP_ORIGIN ||
    origin === "capacitor://localhost" ||
    origin === "http://localhost" ||
    origin === "https://localhost"
  );
  if (allowedOrigin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Max-Age", "86400");
  }
  if (req.method === "OPTIONS") {
    if (!allowedOrigin) return json(res, 403, { error: "This app origin is not allowed." });
    return res.status(204).end();
  }
  if (origin && !allowedOrigin) return json(res, 403, { error: "This app origin is not allowed." });
  const base = workerBase(process.env.NEXUS_WORKER_URL || "");
  const token = process.env.NEXUS_WORKER_TOKEN || "";
  if (req.method === "GET") {
    // Same-origin audio catalogue proxy: mobile WebViews and some networks block
    // direct Openverse requests, so fetch the open-licensed catalogue server-side.
    const requestUrl = new URL(req.url, "https://nexus.local");
    if (requestUrl.searchParams.get("catalog") === "audio") {
      const query = String(requestUrl.searchParams.get("q") || "instrumental background music").trim().slice(0, 120);
      const page = Math.max(1, Math.min(30, Number(requestUrl.searchParams.get("page") || 1)));
      const pageSize = 20;
      const cleanHtml = (value) => String(value || "").replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
      const normalizeOpenverse = (items, forcedProvider) => (Array.isArray(items) ? items : []).filter(x => x && x.url).map(x => ({
        id: "ov_" + x.id, title: x.title || "Untitled audio", creator: x.creator || "Unknown creator",
        category: (x.genres && x.genres[0]) || x.category || "Audio", duration: x.duration || 60000,
        url: x.url, thumbnail: x.thumbnail || "", foreign_landing_url: x.foreign_landing_url || "",
        license: x.license || "unknown", license_version: x.license_version || "", license_url: x.license_url || "",
        provider: forcedProvider || x.provider || x.source || "Openverse", attribution: x.attribution || ""
      }));
      const openverseSearch = async (source) => {
        const sourceLabel = source === "freesound" ? "Freesound" : source === "jamendo" ? "Jamendo" : "Openverse";
        const isFx = /sound|effect|whoosh|transition|impact|foley/i.test(query);
        const terms = isFx
          ? [query, "whoosh transition sound effect", "cinematic impact sound effect", "notification button sound"]
          : [query, "instrumental background music", "cinematic royalty free music", "afrobeat instrumental music"];
        const settled = await Promise.allSettled(terms.map(async term => {
          const params = new URLSearchParams({ q: term, license_type: "commercial", page: String(page), page_size: String(pageSize), mature: "false", filter_dead: "true" });
          if (source) params.set("source", source);
          const response = await fetch("https://api.openverse.org/v1/audio/?" + params.toString(), {
            headers: { Accept: "application/json" }, signal: AbortSignal.timeout(14000)
          });
          if (!response.ok) throw new Error("Openverse " + sourceLabel + " returned " + response.status);
          const data = await response.json();
          return { results: normalizeOpenverse(data.results, sourceLabel), hasMore: page < Number(data.page_count || 1) };
        }));
        const merged = [];
        const seenUrls = new Set();
        let hasMore = false;
        let succeeded = 0;
        let lastError = null;
        for (const entry of settled) {
          if (entry.status !== "fulfilled") { lastError = entry.reason; continue; }
          succeeded++;
          hasMore = hasMore || entry.value.hasMore;
          for (const item of entry.value.results) {
            const key = item.url || item.id;
            if (!key || seenUrls.has(key)) continue;
            seenUrls.add(key);
            merged.push(item);
          }
        }
        if (!succeeded) throw lastError || new Error(sourceLabel + " catalogue unavailable");
        return { results: merged.slice(0, pageSize * 3), hasMore: hasMore || merged.length > pageSize * 3 };
      };
      const commonsSearch = async () => {
        const params = new URLSearchParams({
          action: "query", format: "json", generator: "search",
          gsrsearch: "filetype:audio " + query, gsrnamespace: "6", gsrlimit: String(pageSize),
          gsroffset: String((page - 1) * pageSize),
          prop: "imageinfo", iiprop: "url|mime|size|extmetadata",
          iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|ImageDescription|ObjectName|AttributionRequired"
        });
        const response = await fetch("https://commons.wikimedia.org/w/api.php?" + params.toString(), {
          headers: { Accept: "application/json", "User-Agent": "NEXUS-Editor/1.0 (audio catalogue)" },
          signal: AbortSignal.timeout(12000)
        });
        if (!response.ok) throw new Error("Wikimedia Commons returned " + response.status);
        const data = await response.json();
        const results = Object.values(data?.query?.pages || {}).flatMap(pageData => {
          const info = pageData.imageinfo?.[0];
          if (!info?.url || !String(info.mime || "").startsWith("audio/")) return [];
          const meta = info.extmetadata || {};
          const license = cleanHtml(meta.LicenseShortName?.value || "");
          const normalized = license.toLowerCase();
          const allowed = /(^|\b)(cc0|public domain|cc by(?:-sa)?(?:\s|$)|cc-by(?:-sa)?)(\b|$)/i.test(normalized);
          if (!allowed || /non.?commercial|\bnd\b|no derivatives/i.test(normalized)) return [];
          const creator = cleanHtml(meta.Artist?.value || "Wikimedia Commons contributor");
          const title = cleanHtml(meta.ObjectName?.value || pageData.title.replace(/^File:/, "").replace(/\.[^.]+$/, "").replace(/[_]+/g, " "));
          const landing = "https://commons.wikimedia.org/wiki/" + encodeURIComponent(pageData.title.replace(/ /g, "_"));
          return [{ id: "commons_" + pageData.pageid, title, creator, category: "Audio", duration: 60000, url: info.url, foreign_landing_url: landing, license, license_url: cleanHtml(meta.LicenseUrl?.value || landing), provider: "Wikimedia Commons", attribution: creator + " — " + license }];
        });
        return { results, hasMore: Boolean(data?.continue?.gsroffset || data?.continue?.continue) };
      };
      const archiveSearch = async () => {
        const params = new URLSearchParams({
          q: "mediatype:audio AND (" + query.replace(/[():]/g, " ") + ")",
          fl: "identifier,title,creator", rows: String(pageSize), page: String(page), output: "json"
        });
        const response = await fetch("https://archive.org/advancedsearch.php?" + params.toString(), {
          headers: { Accept: "application/json" }, signal: AbortSignal.timeout(12000)
        });
        if (!response.ok) throw new Error("Internet Archive returned " + response.status);
        const data = await response.json();
        const docs = data?.response?.docs || [];
        const results = (await Promise.all(docs.slice(0, 8).map(async doc => {
          try {
            const mr = await fetch("https://archive.org/metadata/" + encodeURIComponent(doc.identifier), { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(8000) });
            if (!mr.ok) return null;
            const md = await mr.json();
            const licenseUrl = String(md?.metadata?.licenseurl || md?.metadata?.rights || "");
            const lic = licenseUrl.toLowerCase();
            const permitsReuse = lic.includes("creativecommons.org/licenses/by/") || lic.includes("creativecommons.org/publicdomain/") || lic.includes("public domain");
            if (!permitsReuse || lic.includes("by-nc") || lic.includes("by-nd") || lic.includes("non-commercial") || lic.includes("no derivatives")) return null;
            const files = (md.files || []).filter(file => !file.source && !file.private && /\.(mp3|ogg|wav|flac)$/i.test(file.name || ""));
            const audioFile = files.find(file => /\.mp3$/i.test(file.name)) || files[0];
            if (!audioFile) return null;
            const creator = Array.isArray(doc.creator) ? doc.creator.join(", ") : (doc.creator || "Internet Archive contributor");
            const title = doc.title || doc.identifier;
            const landing = "https://archive.org/details/" + encodeURIComponent(doc.identifier);
            return { id: "ia_" + doc.identifier, title, creator, category: "Music", duration: 60000, url: "https://archive.org/download/" + encodeURIComponent(doc.identifier) + "/" + audioFile.name.split("/").map(encodeURIComponent).join("/"), foreign_landing_url: landing, license: lic.includes("publicdomain") ? "Public Domain" : "CC BY / CC BY-SA", license_url: licenseUrl, provider: "Internet Archive", attribution: creator + " — " + licenseUrl };
          } catch (_) { return null; }
        }))).filter(Boolean);
        return { results, hasMore: Number(data?.response?.numFound || 0) > page * pageSize };
      };
      const jobs = [
        ["Openverse", () => openverseSearch("")],
        ["Freesound", () => openverseSearch("freesound")],
        ["Jamendo", () => openverseSearch("jamendo")],
        ["Wikimedia Commons", commonsSearch],
        ["Internet Archive", archiveSearch]
      ];
      const settled = await Promise.allSettled(jobs.map(([, run]) => run()));
      const results = [];
      const seen = new Set();
      const providers = [];
      const failures = [];
      let hasMore = false;
      settled.forEach((entry, index) => {
        if (entry.status !== "fulfilled") { failures.push(jobs[index][0] + ": " + String(entry.reason?.message || "unavailable")); return; }
        providers.push(jobs[index][0]);
        hasMore = hasMore || Boolean(entry.value.hasMore);
        for (const item of entry.value.results || []) {
          const key = item.url || item.id;
          if (!key || seen.has(key)) continue;
          seen.add(key);
          results.push(item);
        }
      });
      res.setHeader("Cache-Control", "public, max-age=120, stale-while-revalidate=300");
      if (!results.length && !providers.length) return json(res, 502, { error: "All five audio providers are temporarily unavailable.", providers: [], failures });
      return json(res, 200, { results, page, pageSize, hasMore, providers, failures, notice: failures.length ? "Some providers are unavailable. Results from working providers are shown." : "" });
    }
    if (workerEnv?.AI?.run) return json(res, 200, { ok: true, provider: "cloudflare-workers-ai", service: "nexus-studio-app", mode: "native-workers-ai-binding", capabilities: ["text", "image"] });
    if (!base || !token) return json(res, 503, { ok: false, error: "The NEXUS Cloudflare Workers AI binding is unavailable and no secured fallback worker is configured." });
    try {
      const health = await fetch(base + "/health", { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(10_000) });
      const data = await health.json().catch(() => ({}));
      return json(res, health.ok && data.ok ? 200 : 502, { ok: Boolean(health.ok && data.ok), provider: "cloudflare-workers-ai", service: data.service || "nexus-worker" });
    } catch { return json(res, 502, { ok: false, error: "The NEXUS Worker health check failed." }); }
  }
  if (req.method !== "POST") return json(res, 405, { error: "Use GET for health or POST for generation." });
  if (!workerEnv?.AI?.run && (!base || !token)) return json(res, 503, { error: "The NEXUS Cloudflare Workers AI binding is unavailable and no secured fallback worker is configured." });
  // Validate the task before applying task-specific rate limits.
  // The previous order referenced task before declaration and threw a ReferenceError.
  const { task = "text", prompt } = req.body || {};
  if (!["text", "image"].includes(task)) return json(res, 400, { error: "Task must be text or image." });
  if (!cleanPrompt(prompt)) return json(res, 400, { error: "Provide a prompt of up to 12,000 characters." });

  const forwarded = String(req.headers["cf-connecting-ip"] || req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  const clientKey = forwarded || String(req.headers["x-real-ip"] || "unknown");
  if (!allowRequest(clientKey, task)) return json(res, 429, { error: task === "image" ? "Image generation is limited to 3 requests per 10 minutes for this network." : "Text generation is limited to 12 requests per 10 minutes for this network." });

  try {
    let payload;
    if (workerEnv?.AI?.run) {
      const model = task === "image"
        ? (process.env.NEXUS_CF_IMAGE_MODEL || "@cf/black-forest-labs/flux-1-schnell")
        : (process.env.NEXUS_CF_TEXT_MODEL || "@cf/meta/llama-3.2-1b-instruct");
      const input = task === "image"
        ? { prompt: prompt.trim() }
        : { messages: [{ role: "user", content: prompt.trim() }] };
      const result = await workerEnv.AI.run(model, input);
      if (task === "image") {
        const image = typeof result?.image === "string" ? result.image : typeof result?.data?.[0] === "string" ? result.data[0] : "";
        if (!image || image.length > 12_000_000) return json(res, 502, { error: "Cloudflare Workers AI returned an invalid or oversized image. Nothing was imported." });
        payload = { task, provider: "cloudflare-workers-ai", model, mimeType: "image/png", image: image.startsWith("data:") ? image : "data:image/png;base64," + image };
      } else {
        const response = typeof result?.response === "string" ? result.response : typeof result?.output_text === "string" ? result.output_text : "";
        if (!response.trim()) return json(res, 502, { error: "Cloudflare Workers AI returned no usable text response." });
        payload = { task, provider: "cloudflare-workers-ai", model, response };
      }
    } else {
      const upstream = await fetch(base + "/v1/generate", {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ task, prompt: prompt.trim() }),
        signal: AbortSignal.timeout(task === "image" ? 90_000 : 60_000)
      });
      payload = await upstream.json().catch(() => null);
      if (!upstream.ok) return json(res, upstream.status >= 500 ? 502 : upstream.status, { error: String(payload?.error || "The Cloudflare Worker rejected this request.").slice(0, 500), provider: "cloudflare-workers-ai" });
    }
    if (task === "image") {
      const image = typeof payload?.image === "string" ? payload.image : "";
      if (!/^data:image\/(png|jpeg|webp);base64,/i.test(image) || image.length > 12_000_000) return json(res, 502, { error: "The Worker returned an invalid or oversized image. Nothing was imported." });
      return json(res, 200, { task, provider: payload.provider || "cloudflare-workers-ai", model: payload.model, mimeType: payload.mimeType || "image/png", image });
    }
    if (typeof payload?.response !== "string" || !payload.response.trim()) return json(res, 502, { error: "The Worker returned no usable text response." });
    return json(res, 200, { task, provider: payload.provider || "cloudflare-workers-ai", model: payload.model, response: payload.response });
  } catch (error) {
    return json(res, 502, { error: String(error?.message || "The Cloudflare Worker timed out or could not be reached.").slice(0, 500) + " No project changes were made." });
  }
}