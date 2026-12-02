import { useEffect, useState } from "react";
import { ArrowUpRight, ExternalLink, Link2, LoaderCircle, LogOut, RefreshCw, Sparkles, Video } from "lucide-react";
import { loadTikTokConnection, loadTikTokVideos, startTikTokConnect, tiktokApi, type TikTokConnection, type TikTokVideo } from "./tiktok-client";
import "./tiktok-hub.css";

type Props = { onOpenStudio: () => void; onRequireSignIn: () => void };
type TrendTrack={id:string;title:string;artist:string;rank:number;trendScore:number;sources:string[];url:string};
function videoIdFromUrl(value: string) {
  try {
    const url = new URL(value.trim());
    if (!/(^|\.)tiktok\.com$/i.test(url.hostname)) return "";
    const match = url.pathname.match(/\/video\/(\d+)/);
    return match?.[1] || "";
  } catch { return ""; }
}
export function TikTokHub({ onOpenStudio, onRequireSignIn }: Props) {
  const [connection,setConnection] = useState<TikTokConnection|null>(null);
  const [videos,setVideos] = useState<TikTokVideo[]>([]);
  const [trendTracks,setTrendTracks] = useState<TrendTrack[]>([]);
  const [trendProviders,setTrendProviders] = useState<string[]>([]);
  const [trendUpdatedAt,setTrendUpdatedAt] = useState<string|null>(null);
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const [inspirationUrl,setInspirationUrl] = useState("");
  const [inspirationId,setInspirationId] = useState("");
  const refresh = async () => {
    setLoading(true);setError("");
    try {
      const [account,trends]=await Promise.all([loadTikTokConnection(),fetch("/api/audio-trends?region=NG").then(async response=>{if(!response.ok)throw new Error("Trend signals unavailable");return response.json();}).catch(()=>null)]);
      setConnection(account);
      setTrendTracks(Array.isArray(trends?.tracks)?trends.tracks.slice(0,12):[]);setTrendProviders(Array.isArray(trends?.providers)?trends.providers:[]);setTrendUpdatedAt(typeof trends?.updatedAt==="string"?trends.updatedAt:null);
      if(account.connected && account.grantedScopes.includes("video.list")) {
        const result=await loadTikTokVideos();setVideos(result.videos||[]);
      } else setVideos([]);
    } catch(e) { setError(e instanceof Error?e.message:"TikTok details could not load."); }
    finally { setLoading(false); }
  };
  useEffect(()=>{const status=new URLSearchParams(window.location.search).get("tiktok");if(status==="connected")setNotice("TikTok account connected successfully.");else if(status==="denied")setError("TikTok authorisation was cancelled.");else if(status==="expired")setError("The TikTok connection request expired. Please try again.");if(status)window.history.replaceState({}, "", window.location.pathname);void refresh();},[]);
  const connect=async()=>{
    setBusy(true);setError("");
    try { await startTikTokConnect(); }
    catch(e){const message=e instanceof Error?e.message:"Could not start TikTok connection.";setError(message);if(message.toLowerCase().includes("sign in"))onRequireSignIn();setBusy(false);}
  };
  const disconnect=async()=>{
    if(!window.confirm("Disconnect TikTok from NEXUS? This removes the saved TikTok tokens from NEXUS."))return;
    setBusy(true);setError("");
    try { await tiktokApi("/api/tiktok/connection","DELETE");setConnection({connected:false,profile:null,grantedScopes:[]});setVideos([]);setNotice("TikTok has been disconnected."); }
    catch(e){setError(e instanceof Error?e.message:"Could not disconnect TikTok.");}
    finally{setBusy(false);}
  };
  const addInspiration=()=>{
    const id=videoIdFromUrl(inspirationUrl);
    if(!id){setError("Paste a full public TikTok video link, including its /video/ ID.");return;}
    setInspirationId(id);setError("");setInspirationUrl("");
  };
  return <section className="nexus-tiktok-hub">
    <div className="nexus-tiktok-intro"><span className="nexus-tiktok-kicker"><Sparkles size={13}/> CREATOR CONNECTION</span><h2>Your TikTok, alongside your NEXUS creations.</h2><p>Connect your account to see your own videos, use public TikTok references for inspiration, and send finished edits to TikTok from the Studio.</p></div>
    <div className="nexus-tiktok-account">
      <div className="nexus-tiktok-account-avatar">{connection?.profile?.avatarUrl?<img src={connection.profile.avatarUrl} alt="TikTok profile"/>:<span>♪</span>}</div>
      <div className="nexus-tiktok-account-copy"><b>{connection?.connected?connection.profile?.displayName||"TikTok connected":"Connect your TikTok account"}</b><small>{connection?.connected?"Account linked securely to this NEXUS profile.":"TikTok authorisation is optional. Your NEXUS editor works without it."}</small></div>
      {connection?.connected?<button className="nexus-tiktok-secondary" onClick={()=>void disconnect()} disabled={busy}><LogOut size={15}/> Disconnect</button>:<button className="nexus-tiktok-primary" onClick={()=>void connect()} disabled={busy||loading}>{busy?<LoaderCircle size={15} className="spin"/>:"Connect TikTok"}{!busy&&<ArrowUpRight size={15}/>}</button>}
    </div>
    {connection?.connected&&<div className="nexus-tiktok-scope-row"><span className={connection.grantedScopes.includes("video.list")?"granted":""}>My videos {connection.grantedScopes.includes("video.list")?"· enabled":"· permission needed"}</span><span className={connection.grantedScopes.includes("video.publish")?"granted":""}>Direct Post {connection.grantedScopes.includes("video.publish")?"· enabled":"· permission needed"}</span><span className={connection.grantedScopes.includes("video.upload")?"granted":""}>Draft upload {connection.grantedScopes.includes("video.upload")?"· enabled":"· permission needed"}</span></div>}
    {error&&<p className="nexus-tiktok-error" role="alert">{error}</p>}{notice&&<p className="nexus-tiktok-notice">{notice}</p>}
    <div className="nexus-tiktok-section-head nexus-tiktok-trends-head"><div><span>CREATOR SIGNALS · NIGERIA</span><h3>Trending audio signals</h3></div>{trendUpdatedAt&&<small>Updated {new Date(trendUpdatedAt).toLocaleString()}</small>}</div>
    {trendTracks.length?<><div className="nexus-tiktok-trend-providers">{trendProviders.map(provider=><span key={provider}>{provider}</span>)}</div><div className="nexus-tiktok-trend-grid">{trendTracks.slice(0,8).map((track,index)=><article key={track.id}><i>{index+1}</i><div><b>{track.title}</b><small>{track.artist}</small><span>{track.sources.join(" · ")}</span></div><a href={track.url} target="_blank" rel="noreferrer">Explore</a></article>)}</div><p className="nexus-tiktok-rights-note">Trend signals help with discovery; they are not downloadable audio licences. TikTok Commercial Music Library rights apply only to permitted TikTok use. Choose properly licensed audio for NEXUS exports.</p></>:<div className="nexus-tiktok-empty"><Sparkles size={20}/><b>Trend signals are not connected right now</b><small>When the audio trend service is available, this area can show chart-backed signals, including TikTok CML trends if its separate business access is configured.</small></div>}
    <div className="nexus-tiktok-section-head"><div><span>YOUR CONTENT</span><h3>My TikTok videos</h3></div><button onClick={()=>void refresh()} disabled={loading}><RefreshCw size={14}/> Refresh</button></div>
    {!connection?.connected?<div className="nexus-tiktok-empty"><Video size={22}/><b>Your TikTok videos will appear here</b><small>Connect your account and grant video.list access to show your own public videos.</small></div>:!connection.grantedScopes.includes("video.list")?<div className="nexus-tiktok-empty"><b>Video access wasn't granted</b><small>Reconnect after TikTok approves the video.list permission. No other account's videos will be shown.</small></div>:loading?<div className="nexus-tiktok-empty"><LoaderCircle className="spin"/><small>Loading your TikTok videos…</small></div>:videos.length?<div className="nexus-tiktok-video-grid">{videos.map(video=><article className="nexus-tiktok-video" key={video.id}>{video.coverImageUrl&&<img src={video.coverImageUrl} alt="" loading="lazy"/>}<div><b>{video.title}</b><small>{video.duration?video.duration+" sec · ":""}{video.createTime?new Date(video.createTime*1000).toLocaleDateString():""}</small><div className="nexus-tiktok-video-actions">{video.shareUrl&&<a href={video.shareUrl} target="_blank" rel="noreferrer">Open on TikTok <ExternalLink size={12}/></a>}{video.embedLink&&<button onClick={()=>setInspirationId(video.id)}>Preview here</button>}</div></div></article>)}</div>:<div className="nexus-tiktok-empty"><Video size={22}/><b>No public videos returned</b><small>TikTok may return only public videos available to this authorised account.</small></div>}
    <div className="nexus-tiktok-section-head nexus-tiktok-inspiration-head"><div><span>REFERENCE BOARD</span><h3>TikTok inspiration</h3></div></div>
    <div className="nexus-tiktok-inspiration-add"><Link2 size={16}/><input value={inspirationUrl} onChange={e=>setInspirationUrl(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")addInspiration();}} placeholder="Paste a public TikTok video link"/><button onClick={addInspiration} disabled={!inspirationUrl.trim()}>Add reference</button></div>
    {inspirationId?<div className="nexus-tiktok-embed-wrap"><div className="nexus-tiktok-embed-title"><b>Public TikTok reference</b><button onClick={()=>setInspirationId("")}>Remove</button></div><iframe title="TikTok inspiration video" src={"https://www.tiktok.com/player/v1/"+encodeURIComponent(inspirationId)+"?controls=1"} allow="fullscreen" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin"/></div>:<div className="nexus-tiktok-inspiration-empty"><Sparkles size={18}/><span><b>Build a visual reference board</b><small>Add public TikTok links to view them with the official embed player. References are not downloaded or imported as editable footage.</small></span></div>}
    <div className="nexus-tiktok-hub-footer"><span>Find a style you like?</span><button onClick={onOpenStudio}>Open NEXUS Studio <ArrowUpRight size={14}/></button></div>
  </section>;
}
