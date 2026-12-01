export type AudioDiscoveryResult = {
  id: string;
  title: string;
  pageUrl: string;
  downloadUrl: string;
  creator: string;
  license: string;
  licenseUrl: string;
  attribution: string;
  mimeType: string;
  source: string;
  duration?: number;
};

export type AudioDiscoveryPage = {
  results: AudioDiscoveryResult[];
  hasMore: boolean;
  sources: string[];
  failedSources: string[];
};

type OpenverseSource = { source_name: string; display_name?: string; media_count?: number };
type OpenverseAudio = {
  id?: string;
  title?: string;
  foreign_landing_url?: string;
  url?: string;
  creator?: string;
  license?: string;
  license_version?: string;
  license_url?: string;
  attribution?: string;
  provider?: string;
  source?: string;
  filetype?: string;
  duration?: number;
  category?: string;
};
type OpenverseResponse = { page_count?: number; results?: OpenverseAudio[] };
const API = "https://api.openverse.org/v1";
// Commercially usable Creative Commons/public-domain licences. NC licences are excluded.
const ALLOWED_LICENSES = new Set(["cc0", "pdm", "by", "by-sa", "by-nd"]);
let sourceCache: OpenverseSource[] | null = null;
let sourceCacheAt = 0;

const safeHttps = (value?: string) => {
  try {
    const url = new URL(value || "");
    return url.protocol === "https:" && !url.username && !url.password ? url.toString() : "";
  } catch {
    return "";
  }
};

const clean = (value?: string) =>
  String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#039;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

export async function getAudioDiscoverySources(signal?: AbortSignal): Promise<OpenverseSource[]> {
  if (sourceCache && Date.now() - sourceCacheAt < 30 * 60 * 1000) return sourceCache;

  const response = await fetch(API + "/audio/stats/", {
    signal,
    headers: { Accept: "application/json" }
  });
  if (!response.ok) throw new Error("Audio source directory is temporarily unavailable.");

  // Openverse /audio/stats/ returns a bare array of source records.
  const payload = await response.json() as OpenverseSource[] | { results?: OpenverseSource[] };
  const sourceList = Array.isArray(payload) ? payload : (payload.results || []);
  const sources = sourceList
    .filter(item => item && typeof item.source_name === "string" && /^[a-z0-9._-]+$/i.test(item.source_name))
    .sort((a, b) => Number(b.media_count || 0) - Number(a.media_count || 0));

  if (!sources.length) throw new Error("No live audio sources are available right now.");
  sourceCache = sources;
  sourceCacheAt = Date.now();
  return sources;
}

function mapResult(item: OpenverseAudio): AudioDiscoveryResult | null {
  const downloadUrl = safeHttps(item.url);
  const pageUrl = safeHttps(item.foreign_landing_url);
  const license = clean(item.license).toLowerCase();
  const filetype = clean(item.filetype).toLowerCase();

  if (!downloadUrl || !pageUrl || !item.id || !ALLOWED_LICENSES.has(license)) return null;

  const mimeType = filetype.includes("/")
    ? filetype
    : filetype === "mp3"
      ? "audio/mpeg"
      : filetype === "ogg"
        ? "audio/ogg"
        : filetype === "wav"
          ? "audio/wav"
          : "audio/" + (filetype || "mpeg");
  if (!mimeType.startsWith("audio/")) return null;

  const creator = clean(item.creator);
  return {
    id: String(item.id),
    title: clean(item.title) || "Untitled audio",
    pageUrl,
    downloadUrl,
    creator,
    license: license.toUpperCase() + (item.license_version ? " " + clean(item.license_version) : ""),
    licenseUrl: safeHttps(item.license_url),
    attribution: clean(item.attribution) || creator || "Creator not listed",
    mimeType,
    source: clean(item.source || item.provider) || "Openverse",
    // Openverse reports duration in milliseconds.
    duration: Number.isFinite(item.duration) ? Number(item.duration) / 1000 : undefined
  };
}

type ArchiveSearchResponse = { response?: { docs?: Array<{ identifier?: string; title?: string; creator?: string | string[]; licenseurl?: string | string[] }> } };
type ArchiveMetadata = { metadata?: { title?: string; creator?: string; licenseurl?: string; mediatype?: string; date?: string }; files?: Array<{ name?: string; format?: string; source?: string; length?: string }> };

const archiveLicense = (value: string) => {
  const license = value.toLowerCase();
  if (license.includes("publicdomain") || license.includes("zero/1.0")) return { id: "cc0", label: "CC0 / Public Domain" };
  if (license.includes("/by-sa/")) return { id: "by-sa", label: "CC BY-SA" };
  if (license.includes("/by-nd/")) return { id: "by-nd", label: "CC BY-ND" };
  if (license.includes("/by/")) return { id: "by", label: "CC BY" };
  return null;
};

/** Independent backup catalogue: Internet Archive's public metadata/search APIs. */
export async function searchInternetArchiveAudio(
  query: string,
  category: "music" | "sound_effect",
  page = 1,
  signal?: AbortSignal
): Promise<AudioDiscoveryPage> {
  const terms = query.trim().slice(0, 120) || (category === "music" ? "instrumental music" : "sound effect");
  const searchParams = new URLSearchParams({
    q: `(${terms}) AND mediatype:audio`,
    fl: "identifier,title,creator,licenseurl",
    rows: "12",
    page: String(page),
    output: "json"
  });
  const searchResponse = await fetch("https://archive.org/advancedsearch.php?" + searchParams.toString(), {
    signal,
    headers: { Accept: "application/json" }
  });
  if (!searchResponse.ok) throw new Error("Internet Archive audio search is unavailable.");
  const searchData = await searchResponse.json() as ArchiveSearchResponse;
  const docs = searchData.response?.docs || [];

  const settled = await Promise.allSettled(docs.map(async doc => {
    if (!doc.identifier) return null;
    const metadataResponse = await fetch("https://archive.org/metadata/" + encodeURIComponent(doc.identifier), {
      signal,
      headers: { Accept: "application/json" }
    });
    if (!metadataResponse.ok) return null;
    const metadata = await metadataResponse.json() as ArchiveMetadata;
    const licenseUrl = String(metadata.metadata?.licenseurl || (Array.isArray(doc.licenseurl) ? doc.licenseurl[0] : doc.licenseurl) || "");
    const accepted = archiveLicense(licenseUrl);
    if (!accepted) return null;

    const files = (metadata.files || []).filter(file => {
      const name = String(file.name || "").toLowerCase();
      return /\\.(mp3|ogg|oga|wav|m4a)$/i.test(name) && !name.includes("_64kb") && !name.includes("sample");
    });
    const file = files.find(item => /\\.mp3$/i.test(item.name || "")) || files[0];
    if (!file?.name) return null;
    const downloadUrl = safeHttps("https://archive.org/download/" + encodeURIComponent(doc.identifier) + "/" + file.name.split("/").map(encodeURIComponent).join("/"));
    const pageUrl = safeHttps("https://archive.org/details/" + encodeURIComponent(doc.identifier));
    if (!downloadUrl || !pageUrl) return null;
    const creator = clean(metadata.metadata?.creator || (Array.isArray(doc.creator) ? doc.creator.join(", ") : doc.creator));
    const title = clean(metadata.metadata?.title || doc.title) || "Untitled audio";
    const extension = file.name.split(".").pop()?.toLowerCase();
    const mimeType = extension === "mp3" ? "audio/mpeg" : extension === "wav" ? "audio/wav" : extension === "m4a" ? "audio/mp4" : "audio/ogg";
    const duration = Number(file.length);
    return {
      id: "ia:" + doc.identifier + ":" + file.name,
      title,
      pageUrl,
      downloadUrl,
      creator,
      license: accepted.label,
      licenseUrl: safeHttps(licenseUrl),
      attribution: creator || "Creator not listed",
      mimeType,
      source: "Internet Archive",
      duration: Number.isFinite(duration) && duration > 0 ? duration : undefined
    } satisfies AudioDiscoveryResult;
  }));
  const results = settled.flatMap(item => item.status === "fulfilled" && item.value ? [item.value] : []);
  return {
    results,
    hasMore: docs.length === 12,
    sources: results.length ? ["Internet Archive"] : [],
    failedSources: settled.some(item => item.status === "rejected") ? ["Some Internet Archive records"] : []
  };
}

export async function searchOpenverseAudio(
  query: string,
  category: "music" | "sound_effect",
  page = 1,
  signal?: AbortSignal
): Promise<AudioDiscoveryPage> {
  const baseQuery = query.trim().slice(0, 180);
  const trendMode = category === "music" && !baseQuery;
  let trendQueries: string[] = [];
  if (trendMode) {
    try {
      const response = await fetch("/api/audio-trends?region=NG", { signal, headers: { Accept: "application/json" } });
      if (response.ok) {
        const data = await response.json() as { tracks?: Array<{ title?: string; artist?: string }> };
        trendQueries = (data.tracks || []).filter(item => item?.title && item?.artist).slice(0, 3)
          .map(item => (clean(item.title) + " " + clean(item.artist)).slice(0, 180));
      }
    } catch {
      // Trend discovery is opportunistic; normal catalogue search remains available.
    }
  }
  let sources: OpenverseSource[];
  try {
    sources = await getAudioDiscoverySources(signal);
  } catch {
    // Preserve the live chart seed when Openverse itself is unavailable.
    return searchInternetArchiveAudio(trendMode ? (trendQueries[0] || "trending music") : query, category, page, signal);
  }
  // Live chart leaders seed the default music discovery quietly in the background.
  const queryVariants = [...new Set(baseQuery
    ? [baseQuery, `${baseQuery} ${category === "music" ? "instrumental" : "sound effect"}`, `${baseQuery} ${category === "music" ? "loop" : "ambience"}`]
    : trendQueries.length
      ? trendQueries
      : category === "music" ? ["background music", "instrumental loop", "music bed"] : ["sound effect", "foley sound effect", "ambience"])];

  const searchProvider = async (source: OpenverseSource) => {
    const queryResponses = await Promise.allSettled(queryVariants.map(async searchTerm => {
      const params = new URLSearchParams({
        q: searchTerm,
        source: source.source_name,
        category,
        license_type: "commercial",
        page: String(page),
        page_size: "20",
        mature: "false"
      });
      const response = await fetch(API + "/audio/?" + params.toString(), {
        signal,
        headers: { Accept: "application/json" }
      });
      if (!response.ok) throw new Error(source.display_name || source.source_name);

      const data = await response.json() as OpenverseResponse;
      return {
        pageCount: Number(data.page_count || 0),
        results: (data.results || [])
          .map(mapResult)
          .filter((item): item is AudioDiscoveryResult => Boolean(item))
      };
    }));
    const successful = queryResponses.flatMap(item => item.status === "fulfilled" ? [item.value] : []);
    const providerResults = successful.flatMap(item => item.results);
    if (providerResults.length) {
      return {
        source: source.display_name || source.source_name,
        pageCount: Math.max(0, ...successful.map(item => item.pageCount)),
        results: providerResults
      };
    }

    // Trend discovery should only return a real chart-track match, not unrelated filler.
    if (trendMode) return { source: source.display_name || source.source_name, pageCount: 0, results: [] };

    // A provider may have indexed audio without matching the typed phrase.
    // Try its source collection, still applying the selected category and
    // the same commercial-use licence filter in mapResult.
    const collectionParams = new URLSearchParams({
      unstable__collection: "source",
      source: source.source_name,
      category,
      license_type: "commercial",
      page: String(page),
      page_size: "30",
      mature: "false"
    });
    const collectionResponse = await fetch(API + "/audio/?" + collectionParams.toString(), {
      signal,
      headers: { Accept: "application/json" }
    });
    if (!collectionResponse.ok) throw new Error(source.display_name || source.source_name);
    const collection = await collectionResponse.json() as OpenverseResponse;
    const collectionResults = (collection.results || [])
      .map(mapResult)
      .filter((item): item is AudioDiscoveryResult => Boolean(item));
    if (!collectionResults.length) throw new Error(source.display_name || source.source_name);
    return {
      source: source.display_name || source.source_name,
      pageCount: Number(collection.page_count || 0),
      results: collectionResults
    };
  };

  // Do not fire every catalogue request at once: Openverse can throttle a
  // burst of parallel provider searches, which previously made one source
  // dominate the visible results. Small batches keep discovery broad and
  // predictable on mobile networks.
  const settled: Array<{
    catalogue: OpenverseSource;
    outcome: PromiseSettledResult<{
      source: string;
      pageCount: number;
      results: AudioDiscoveryResult[];
    }>;
  }> = [];
  const PROVIDER_BATCH_SIZE = 4;
  for (let offset = 0; offset < sources.length; offset += PROVIDER_BATCH_SIZE) {
    const batch = sources.slice(offset, offset + PROVIDER_BATCH_SIZE);
    const outcomes = await Promise.allSettled(batch.map(searchProvider));
    outcomes.forEach((outcome, index) => settled.push({ catalogue: batch[index], outcome }));
  }

  let good = settled.flatMap(item => item.outcome.status === "fulfilled" ? [item.outcome.value] : []);
  const failedSources = settled.flatMap(item =>
    item.outcome.status === "rejected"
      ? [item.catalogue.display_name || item.catalogue.source_name]
      : []
  );

  // Always run one global search excluding Wikimedia. Some Openverse source
  // directories are incomplete or a source-specific query can return no usable
  // commercial licences; this keeps other catalogues discoverable even when
  // Wikimedia alone already produced a large page.
  const fallback = await Promise.allSettled(queryVariants.map(async searchTerm => {
    const params = new URLSearchParams({
      q: searchTerm,
      excluded_source: "wikimedia_audio",
      category,
      license_type: "commercial",
      page: String(page),
      page_size: "30",
      mature: "false"
    });
    const response = await fetch(API + "/audio/?" + params.toString(), {
      signal,
      headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error("Non-Wikimedia audio search failed");
    const data = await response.json() as OpenverseResponse;
    const results = (data.results || [])
      .map(mapResult)
      .filter((item): item is AudioDiscoveryResult => Boolean(item))
      .filter(item => !/^(wikimedia_audio|wikimedia)$/i.test(item.source));
    return {
      source: "Other catalogues (excluding Wikimedia)",
      pageCount: Number(data.page_count || 0),
      results
    };
  }));
  const recovered = fallback.flatMap(item => item.status === "fulfilled" ? [item.value] : []);
  if (recovered.some(group => group.results.length > 0)) good = [...good, ...recovered];
  else if (fallback.every(item => item.status === "rejected")) failedSources.push("Other catalogues (excluding Wikimedia)");

  const unique = new Map<string, AudioDiscoveryResult>();
  for (const group of good) {
    for (const item of group.results) {
      const key = item.downloadUrl.toLowerCase();
      if (!unique.has(key)) unique.set(key, item);
    }
  }

  // If Openverse itself is down or returns no usable tracks, switch to a
  // genuinely independent catalogue instead of leaving the library empty.
  if (unique.size === 0) {
    try {
      const backup = await searchInternetArchiveAudio(trendMode ? (queryVariants[0] || "trending music") : query, category, page, signal);
      return {
        ...backup,
        failedSources: [...new Set([...failedSources, ...(backup.failedSources || [])])]
      };
    } catch {
      failedSources.push("Internet Archive");
    }
  }

  return {
    results: [...unique.values()],
    hasMore: good.some(item => page < item.pageCount),
    sources: [...new Set(good.filter(group => group.results.length > 0).map(item => item.source))],
    failedSources
  };
}

export function resetAudioDiscoverySourceCache() {
  sourceCache = null;
  sourceCacheAt = 0;
}
