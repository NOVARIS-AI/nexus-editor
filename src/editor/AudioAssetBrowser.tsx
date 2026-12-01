import { useCallback, useEffect, useRef, useState } from "react";
import { AudioLines, Download, ExternalLink, Music2, Search, Upload, Sparkles, LoaderCircle, RefreshCw } from "lucide-react";
import { searchOpenverseAudio, type AudioDiscoveryResult } from "./audio-discovery";
import "./audio-library.css";

type Props = {
  onImport: () => void;
  onAddAudio: (file: File, source: { pageUrl: string; creator: string; license: string; licenseUrl: string; attribution: string }) => Promise<void> | void;
};
const QUICK_PRESETS = {
  effects: ["Whoosh","Cinematic hit","Riser","Pop","Click","Notification ping","Keyboard typing","Applause","Rain ambience","Ocean waves","Thunder rumble","Record scratch","808 drop","African percussion hit","Talking drum","Shekere shake"],
  music: ["Afrobeats","Amapiano","Gospel","Worship","Cinematic","Emotional piano","Lo-fi hip hop","Vlog background","TikTok edit","Phonk","R&B instrumental","Afro-soul","African highlife","Percussion loop"]
} as const;
const OFFICIAL_SOURCES = [
  { name: "TikTok Creative Center", note: "Official trend discovery; use sounds according to TikTok's licence.", url: "https://ads.tiktok.com/business/creativecenter/inspiration/popular/music/pc/en" },
  { name: "Meta Sound Collection", note: "Official music and effects for eligible Meta content.", url: "https://www.facebook.com/sound/collection/" },
  { name: "Mixkit", note: "Browse Mixkit's free music and sound effects.", url: "https://mixkit.co/" }
];
const plain = (value?: string) => (value || "").replace(/[^a-z0-9-_]+/gi, "-").slice(0, 65) || "nexus-audio";
const durationLabel = (seconds?: number) => {
  if (!seconds || !Number.isFinite(seconds)) return "";
  const total = Math.round(seconds);
  return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
};

export function AudioAssetBrowser({ onImport, onAddAudio }: Props) {
  const [tab, setTab] = useState<"effects" | "music">("effects");
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [results, setResults] = useState<AudioDiscoveryResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(0);
  const [message, setMessage] = useState("Loading live, openly licensed audio sources…");
  const [downloaded, setDownloaded] = useState<string[]>([]);
  const [loadedSources, setLoadedSources] = useState<string[]>([]);
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const inFlightRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const category = tab === "effects" ? "sound_effect" : "music";
  const sourceCount = loadedSources.length + failedSources.length;

  const loadPage = useCallback(async (nextPage: number, replace = false) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    if (replace) setBusy(true); else setLoadingMore(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const data = await searchOpenverseAudio(activeQuery, category, nextPage, controller.signal);
      if (controller.signal.aborted) return;
      setResults(current => {
        const merged = replace ? [] : [...current];
        const seen = new Set(merged.map(item => item.downloadUrl));
        for (const item of data.results) if (!seen.has(item.downloadUrl)) merged.push(item);
        return merged;
      });
      setPage(nextPage);
      setHasMore(data.hasMore);
      setLoadedSources(data.sources);
      setFailedSources(data.failedSources);
      const total = data.results.length;
      setMessage(total
        ? (replace ? "Found " : "Loaded ") + total + " new licensed " + (tab === "effects" ? "sound effects" : "music tracks") + " from " + data.sources.length + " live sources."
        : data.failedSources.length > 0 && data.sources.length === 0
          ? "The live audio catalogues could not be reached. Try again in a moment."
          : "No matches returned yet. We also checked the wider catalogue; try a shorter or broader search, or refresh to retry.");
    } catch (error) {
      if (!controller.signal.aborted) setMessage(error instanceof Error ? error.message : "Audio discovery is temporarily unavailable.");
    } finally {
      if (abortRef.current === controller) {
        inFlightRef.current = false;
        setBusy(false);
        setLoadingMore(false);
      }
    }
  }, [activeQuery, category, tab]);

  useEffect(() => {
    setResults([]);
    setPage(0);
    setHasMore(false);
    setLoadedSources([]);
    setFailedSources([]);
    void loadPage(1, true);
    return () => { abortRef.current?.abort(); inFlightRef.current = false; };
  }, [loadPage]);

  useEffect(() => {
    const target = sentinelRef.current;
    if (!target || !hasMore || busy || loadingMore) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) void loadPage(page + 1);
    }, { rootMargin: "500px 0px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, busy, loadingMore, page, loadPage]);

  async function downloadAndAdd(item: AudioDiscoveryResult) {
    setMessage("Downloading " + item.title + "…");
    try {
      const response = await fetch(item.downloadUrl);
      if (!response.ok) throw new Error("The audio download failed.");
      const blob = await response.blob();
      const mime = blob.type || item.mimeType;
      if (!mime.toLowerCase().startsWith("audio/")) throw new Error("The source did not return a verified audio file.");
      const extension = mime.split("/")[1]?.split(";")[0].replace(/[^a-z0-9]/gi, "") || "audio";
      const filename = plain(item.title) + "." + extension;
      const file = new File([blob], filename, { type: mime });
      await onAddAudio(file, { pageUrl: item.pageUrl, creator: item.creator, license: item.license, licenseUrl: item.licenseUrl, attribution: item.attribution });
      setDownloaded(old => [item.id, ...old.filter(id => id !== item.id)]);
      setMessage("Added " + item.title + " to your project timeline.");
    } catch (error) {
      setMessage((error instanceof Error ? error.message : "Download failed.") + " Open the source page to review its download options.");
    }
  }

  function submitSearch(value = query) {
    const nextQuery = value.trim();
    setQuery(value);
    if (nextQuery === activeQuery) {
      void loadPage(1, true);
    } else {
      setActiveQuery(nextQuery);
    }
  }

  return <section className="nexus-audio-library">
    <div className="nexus-audio-heading"><div><b>Creator audio library</b><small>Live discovery · preview · add directly to timeline</small></div><span><AudioLines size={18}/></span></div>
    <div className="nexus-audio-tabs">
      <button className={tab === "effects" ? "active" : ""} onClick={() => setTab("effects")}>Sound effects</button>
      <button className={tab === "music" ? "active" : ""} onClick={() => setTab("music")}>Music & beats</button>
    </div>
    <label className="nexus-audio-search"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === "Enter") submitSearch(); }} placeholder={tab === "effects" ? "Search whoosh, rain, applause, drums…" : "Search Afrobeats, piano, ambient, guitar…"}/></label>
    <div className="nexus-audio-presets" aria-label="Popular audio searches">{QUICK_PRESETS[tab].map(preset => <button key={preset} type="button" onClick={() => submitSearch(preset)}>{preset}</button>)}</div>
    <div className="nexus-audio-source">
      <div><b>Live source network</b><small>Searching every available catalogue (up to five) concurrently. Commercial-use licences only.</small></div>
      <span>{sourceCount ? loadedSources.length + "/" + sourceCount + " online" : "Discovering sources…"}</span>
    </div>
    <div className="nexus-audio-actions">
      <button disabled={busy || loadingMore} onClick={() => submitSearch()}><Search size={15}/>{busy ? "Searching…" : "Search all sources"}</button>
      <button onClick={onImport}><Upload size={15}/> Import from device</button>
      <button aria-label="Refresh audio results" disabled={busy} onClick={() => void loadPage(1, true)}><RefreshCw size={15}/></button>
    </div>
    <div className="nexus-audio-count" aria-live="polite">{busy && results.length === 0 && <LoaderCircle size={15} className="nexus-audio-spinner"/>}{message}</div>
    {(loadedSources.length > 0 || failedSources.length > 0) && <div className="nexus-audio-source-status">
      {loadedSources.map(source => <span key={source} className="online">{source}</span>)}
      {failedSources.map(source => <span key={source} className="offline">{source} unavailable</span>)}
    </div>}
    {results.map(item => <article className="nexus-audio-result" key={item.id}>
      <div className="nexus-audio-result-main">
        <span className="nexus-audio-result-icon"><Music2 size={17}/></span>
        <div><b>{item.title}</b><small>{item.source} · {item.license} · {item.creator || "Creator not listed"}{item.duration ? " · " + durationLabel(item.duration) : ""}</small><small>{item.attribution}</small><a href={item.pageUrl} target="_blank" rel="noreferrer">Source & licence details <ExternalLink size={11}/></a></div>
      </div>
      <audio controls preload="none" src={item.downloadUrl}/>
      <button className="nexus-audio-download" onClick={() => void downloadAndAdd(item)}><Download size={15}/>{downloaded.includes(item.id) ? "Add again to timeline" : "Download & add to timeline"}</button>
    </article>)}
    {loadingMore && <p className="nexus-audio-count"><LoaderCircle size={15} className="nexus-audio-spinner"/> Loading more sounds from all sources…</p>}
    <div ref={sentinelRef} aria-hidden="true" style={{height: 2}}/>
    {!busy && !loadingMore && hasMore && <button type="button" className="nexus-audio-load-more" onClick={() => void loadPage(page + 1)}>Load more sounds</button>}
    {!busy && !loadingMore && results.length === 0 && hasMore && <p className="nexus-audio-count">More catalogue pages are available. Load the next page to keep searching.</p>}
    {!busy && !loadingMore && results.length > 0 && !hasMore && <p className="nexus-audio-count">You've reached the end of the available results for this search.</p>}
    {downloaded.length > 0 && <div className="nexus-audio-downloaded"><b>Added in this session</b><small>{downloaded.length} audio item(s) added to your project</small></div>}
    <div className="nexus-audio-platform-note"><Sparkles size={15}/><span>For current TikTok trends, use the official Creative Center. Platform sounds are not copied or scraped; availability and rights can differ between platforms and exported projects.</span></div>
    <div className="nexus-audio-official-links">{OFFICIAL_SOURCES.map(source => <a key={source.name} href={source.url} target="_blank" rel="noreferrer"><b>{source.name}</b><small>{source.note}</small><ExternalLink size={13}/></a>)}</div>
  </section>;
}
