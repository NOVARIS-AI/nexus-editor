import { afterEach, describe, expect, it, vi } from "vitest";
import { resetAudioDiscoverySourceCache, searchOpenverseAudio } from "./audio-discovery";

const sources = [
  { source_name: "freesound", display_name: "Freesound", media_count: 5000 },
  { source_name: "jamendo", display_name: "Jamendo", media_count: 4000 },
  { source_name: "wikimedia_audio", display_name: "Wikimedia Commons", media_count: 3000 },
  { source_name: "ccmixter", display_name: "ccMixter", media_count: 2000 },
  { source_name: "archive", display_name: "Internet Archive", media_count: 1000 },
  { source_name: "small", display_name: "Small source", media_count: 1 }
];

function result(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    title: "Track " + id,
    url: "https://cdn.example/" + id + ".mp3",
    foreign_landing_url: "https://source.example/" + id,
    creator: "Creator",
    license: "by",
    license_version: "4.0",
    license_url: "https://creativecommons.org/licenses/by/4.0/",
    attribution: "Creator",
    provider: "Openverse",
    source: "jamendo",
    filetype: "mp3",
    duration: 90000,
    ...overrides
  };
}

describe("live multi-source audio discovery", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetAudioDiscoverySourceCache();
  });

  it("reads the real bare-array stats response and merges five live catalogues", async () => {
    const calls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      calls.push(url.toString());
      if (url.pathname.endsWith("/audio/stats/")) {
        return new Response(JSON.stringify(sources), { status: 200 });
      }

      const source = url.searchParams.get("source") || "unknown";
      const id = source === "freesound" ? "same" : source;
      return new Response(JSON.stringify({
        page_count: 2,
        results: [
          result(id, { provider: "Openverse", source, url: "https://cdn.example/" + id + ".mp3" }),
          result("nc-" + source, { license: "by-nc" }),
          result("nd-" + source, { license: "by-nd", url: "https://cdn.example/nd-" + source + ".mp3" })
        ]
      }), { status: 200 });
    }));

    const response = await searchOpenverseAudio("afrobeats", "music", 1);
    expect(calls).toHaveLength(22);
    expect(response.sources).toHaveLength(7);
    expect(response.failedSources).toEqual([]);
    expect(response.results).toHaveLength(14);
    expect(response.hasMore).toBe(true);
    expect(response.results.some(item => item.license.startsWith("BY-ND"))).toBe(true);
    expect(response.results.every(item => !item.license.startsWith("BY-NC"))).toBe(true);
    expect(response.results[0].duration).toBe(90);
    expect(response.results[0].source).toBe("freesound");

    const searchUrls = calls.slice(1).map(value => new URL(value));
    expect(new Set(searchUrls.map(url => url.searchParams.get("q")))).toEqual(new Set(["afrobeats", "afrobeats instrumental", "afrobeats loop"]));
    expect(searchUrls.every(url => url.searchParams.get("license_type") === "commercial")).toBe(true);
    expect(searchUrls.every(url => url.searchParams.get("category") === "music")).toBe(true);
    expect(searchUrls.filter(url => url.searchParams.get("excluded_source") === "wikimedia_audio")).toHaveLength(3);
  });


  it("always searches non-Wikimedia catalogues even when Wikimedia returns plenty of tracks", async () => {
    const requested: URL[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      requested.push(url);
      if (url.pathname.endsWith("/audio/stats/")) {
        return new Response(JSON.stringify([sources[2]]), { status: 200 });
      }
      if (url.searchParams.has("excluded_source")) {
        return new Response(JSON.stringify({
          page_count: 1,
          results: [result("freesound-track", { source: "freesound", provider: "Freesound" })]
        }), { status: 200 });
      }
      return new Response(JSON.stringify({
        page_count: 1,
        results: Array.from({ length: 10 }, (_, index) =>
          result("wiki-" + index, { source: "wikimedia_audio", provider: "Wikimedia" })
        )
      }), { status: 200 });
    }));

    const response = await searchOpenverseAudio("ambient", "music", 1);
    expect(requested.some(url => url.searchParams.get("excluded_source") === "wikimedia_audio")).toBe(true);
    expect(response.results.some(item => item.source === "freesound")).toBe(true);
    expect(response.results.some(item => item.source === "wikimedia_audio")).toBe(true);
  });

  it("keeps successful results when one live catalogue fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/audio/stats/")) {
        return new Response(JSON.stringify(sources), { status: 200 });
      }
      if (url.searchParams.get("source") === "freesound") {
        return new Response("temporarily unavailable", { status: 503 });
      }
      const source = url.searchParams.get("source") || "x";
      return new Response(JSON.stringify({
        page_count: 1,
        results: [result(source, { provider: "Openverse", source })]
      }), { status: 200 });
    }));

    const response = await searchOpenverseAudio("rain", "sound_effect", 1);
    expect(response.results).toHaveLength(6);
    expect(response.failedSources).toContain("Freesound");
    expect(response.sources).toHaveLength(6);
  });

  it("uses Internet Archive when Openverse's source directory is unavailable", async () => {
    const urls: URL[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      urls.push(url);
      if (url.hostname === "api.openverse.org") {
        return new Response("service unavailable", { status: 503 });
      }
      if (url.pathname === "/advancedsearch.php") {
        return new Response(JSON.stringify({
          response: { docs: [{ identifier: "sample-audio", title: "Ambient Track", creator: "Creator", licenseurl: "https://creativecommons.org/licenses/by/4.0/" }] }
        }), { status: 200 });
      }
      return new Response(JSON.stringify({
        metadata: { title: "Ambient Track", creator: "Creator", licenseurl: "https://creativecommons.org/licenses/by/4.0/" },
        files: [{ name: "ambient-track.mp3", format: "MP3", length: "42" }]
      }), { status: 200 });
    }));

    const response = await searchOpenverseAudio("ambient", "music", 1);
    expect(response.sources).toEqual(["Internet Archive"]);
    expect(response.results).toHaveLength(1);
    expect(response.results[0].downloadUrl).toContain("archive.org/download/sample-audio/");
    expect(response.results[0].license).toBe("CC BY");
    expect(urls.some(url => url.hostname === "archive.org" && url.pathname === "/advancedsearch.php")).toBe(true);
  });

  it("falls back to Internet Archive when Openverse returns no usable tracks", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/audio/stats/")) {
        return new Response(JSON.stringify([{ source_name: "empty", display_name: "Empty catalogue" }]), { status: 200 });
      }
      if (url.hostname === "archive.org" && url.pathname === "/advancedsearch.php") {
        return new Response(JSON.stringify({
          response: { docs: [{ identifier: "backup-audio", title: "Backup Sound", licenseurl: "https://creativecommons.org/publicdomain/zero/1.0/" }] }
        }), { status: 200 });
      }
      if (url.hostname === "archive.org") {
        return new Response(JSON.stringify({
          metadata: { title: "Backup Sound", licenseurl: "https://creativecommons.org/publicdomain/zero/1.0/" },
          files: [{ name: "backup.mp3", format: "MP3" }]
        }), { status: 200 });
      }
      return new Response(JSON.stringify({ page_count: 0, results: [] }), { status: 200 });
    }));

    const response = await searchOpenverseAudio("backup sound", "sound_effect", 1);
    expect(response.sources).toEqual(["Internet Archive"]);
    expect(response.results[0].license).toBe("CC0 / Public Domain");
  });

  it("uses live chart leaders as quiet search seeds for the default music library", async () => {
    const requested: URL[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input), "https://editor.example");
      requested.push(url);
      if (url.pathname === "/api/audio-trends") {
        return new Response(JSON.stringify({ tracks: [{ title: "Rising Song", artist: "New Artist" }] }), { status: 200 });
      }
      if (url.pathname.endsWith("/audio/stats/")) {
        return new Response(JSON.stringify([{ source_name: "licensed", display_name: "Licensed catalogue" }]), { status: 200 });
      }
      if (url.searchParams.has("excluded_source")) {
        return new Response(JSON.stringify({ page_count: 0, results: [] }), { status: 200 });
      }
      return new Response(JSON.stringify({
        page_count: 1,
        results: [result("rising-song", { title: "Rising Song", source: "licensed" })]
      }), { status: 200 });
    }));

    const response = await searchOpenverseAudio("", "music", 1);
    expect(requested.some(url => url.pathname === "/api/audio-trends" && url.searchParams.get("region") === "NG")).toBe(true);
    expect(requested.some(url => url.searchParams.get("q") === "Rising Song New Artist")).toBe(true);
    expect(response.results.some(item => item.title === "Rising Song")).toBe(true);
  });

  it("rejects insecure media URLs and unknown licence identifiers", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/audio/stats/")) {
        return new Response(JSON.stringify(sources.slice(0, 5)), { status: 200 });
      }
      const source = url.searchParams.get("source") || "x";
      return new Response(JSON.stringify({
        page_count: 1,
        results: [
          result("http", { url: "http://cdn.example/audio.mp3" }),
          result("unknown", { license: "sampling+" }),
          result(source, { provider: source })
        ]
      }), { status: 200 });
    }));

    const response = await searchOpenverseAudio("piano", "music", 1);
    expect(response.results).toHaveLength(6);
    expect(response.results.every(item => item.downloadUrl.startsWith("https://"))).toBe(true);
  });

  it("uses separate music and sound-effect categories in provider requests", async () => {
    const urls: URL[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      urls.push(url);
      if (url.pathname.endsWith("/audio/stats/")) {
        return new Response(JSON.stringify(sources.slice(0, 5)), { status: 200 });
      }
      if (url.searchParams.get("unstable__collection") === "source") {
        const source = url.searchParams.get("source") || "x";
        return new Response(JSON.stringify({
          page_count: 2,
          results: [result("collection-" + source, { provider: "Openverse", source, category: "sound_effect" })]
        }), { status: 200 });
      }
      return new Response(JSON.stringify({ page_count: 1, results: [] }), { status: 200 });
    }));

    const response = await searchOpenverseAudio("thunder", "sound_effect", 1);
    expect(urls.slice(1).filter(url => url.searchParams.has("category")).every(url => url.searchParams.get("category") === "sound_effect")).toBe(true);
    expect(urls.filter(url => url.searchParams.get("unstable__collection") === "source")).toHaveLength(5);
    expect(response.results).toHaveLength(5);
    expect(response.failedSources).toEqual([]);
  });
});
