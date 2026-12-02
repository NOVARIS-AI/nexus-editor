import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, ExternalLink, FileVideo, LoaderCircle, Lock, RefreshCw, ShieldCheck, UploadCloud, Video, X } from "lucide-react";
import { loadTikTokConnection, startTikTokConnect, tiktokApi, type TikTokConnection } from "./tiktok-client";
import "./tiktok-publish.css";

type Props={projectName:string;onClose:()=>void;onBack:()=>void;onRenderVideo:()=>Promise<File|null>};
type CreatorInfo={username:string;nickname:string;avatarUrl:string;privacyOptions:string[];commentDisabled:boolean;duetDisabled:boolean;stitchDisabled:boolean;maxVideoDurationSeconds:number};
type InitResult={publishId:string;uploadUrl:string;chunkSize:number;totalChunkCount:number;mode:"direct"|"draft"};
type StatusResult={publishId:string;mode:"direct"|"draft";status:string;publicPostIds:string[];failReason:string;uploadedBytes:number};
const MAX_BYTES=500*1024*1024;
const statusLabel=(status:string,mode:string)=>{
  if(status==="PUBLISH_COMPLETE")return mode==="draft"?"Sent to TikTok inbox":"Published to TikTok";
  if(status==="SEND_TO_USER_INBOX"||status==="PUBLISH_TO_TIKTOK_INBOX")return "Sent to TikTok inbox — finish in TikTok";
  if(status==="FAILED")return "TikTok could not complete this upload";
  if(status==="PROCESSING_UPLOAD"||status==="PROCESSING_DOWNLOAD"||status==="PROCESSING")return "TikTok is processing your video";
  return status.replaceAll("_"," ").toLowerCase();
};
export function TikTokPublishPanel({projectName,onClose,onBack,onRenderVideo}:Props){
  const [connection,setConnection]=useState<TikTokConnection|null>(null);
  const [mode,setMode]=useState<"direct"|"draft">("draft");
  const [creator,setCreator]=useState<CreatorInfo|null>(null);
  const [privacy,setPrivacy]=useState("");
  const [caption,setCaption]=useState("");
  const [allowComments,setAllowComments]=useState(true);
  const [allowDuet,setAllowDuet]=useState(true);
  const [allowStitch,setAllowStitch]=useState(true);
  const [confirmed,setConfirmed]=useState(false);
  const [file,setFile]=useState<File|null>(null);
  const [busy,setBusy]=useState(false);
  const [rendering,setRendering]=useState(false);
  const [progress,setProgress]=useState(0);
  const [stage,setStage]=useState("");
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [job,setJob]=useState<StatusResult|null>(null);
  const [publishId,setPublishId]=useState("");
  const picker=useRef<HTMLInputElement>(null);
  useEffect(()=>{void loadTikTokConnection().then(setConnection).catch(e=>setError(e instanceof Error?e.message:"TikTok connection status unavailable."));},[]);
  const hasScope=(scope:string)=>Boolean(connection?.grantedScopes.includes(scope));
  const chooseFile=(next:File|null)=>{
    setFile(null);setJob(null);setPublishId("");setProgress(0);setError("");setNotice("");
    if(!next)return;
    if(!["video/mp4","video/webm","video/quicktime"].includes(next.type.toLowerCase())&&!/\.(mp4|webm|mov)$/i.test(next.name)){setError("Choose an MP4, WebM or MOV video. MP4 with H.264 is recommended.");return;}
    if(next.size<=0||next.size>MAX_BYTES){setError("Choose a supported video up to 500 MB.");return;}
    setFile(next);
  };
  const render=async()=>{
    setRendering(true);setError("");setNotice("");
    try{const rendered=await onRenderVideo();if(!rendered){setError("NEXUS could not render this timeline.");return;}chooseFile(rendered);if(!["video/mp4","video/webm","video/quicktime"].includes(rendered.type.toLowerCase()))setError("This render format is not supported by TikTok. Export as MP4, WebM or MOV.");else setNotice("Studio render is ready. Review the caption and TikTok settings before sending.");}
    catch(e){setError(e instanceof Error?e.message:"Could not render this project.");}
    finally{setRendering(false);}
  };
  const fetchCreator=async()=>{
    setBusy(true);setError("");setNotice("");
    try{const result=await tiktokApi<{creator:CreatorInfo}>("/api/tiktok/creator-info","POST",{});setCreator(result.creator);setPrivacy(old=>result.creator.privacyOptions.includes(old)?old:(result.creator.privacyOptions[0]||""));setNotice("TikTok creator settings refreshed.");}
    catch(e){setError(e instanceof Error?e.message:"Could not load TikTok creator settings.");}
    finally{setBusy(false);}
  };
  const checkStatus=async(id=publishId)=>{
    if(!id)return;
    setBusy(true);setError("");
    try{const result=await tiktokApi<StatusResult>("/api/tiktok/publish/status","POST",{publishId:id});setJob(result);setNotice(statusLabel(result.status,result.mode));}
    catch(e){setError(e instanceof Error?e.message:"Could not check TikTok upload status.");}
    finally{setBusy(false);}
  };
  const upload=async()=>{
    if(!file||busy)return;
    if(!connection?.connected){setError("Connect your TikTok account first.");return;}
    if(mode==="direct"&&!hasScope("video.publish")){setError("This account connection does not have the approved video.publish permission.");return;}
    if(mode==="draft"&&!hasScope("video.upload")){setError("This account connection does not have the approved video.upload permission.");return;}
    if(mode==="direct"&&(!creator||!privacy)){setError("Refresh TikTok creator settings and choose a valid privacy option first.");return;}
    if(mode==="direct"&&!confirmed){setError("Confirm the destination and post settings before publishing.");return;}
    setBusy(true);setProgress(0);setError("");setNotice("");setStage("Preparing TikTok upload…");
    try{
      const endpoint=mode==="direct"?"/api/tiktok/publish/direct/init":"/api/tiktok/publish/draft/init";
      const init=await tiktokApi<InitResult>(endpoint,"POST",{videoSize:file.size,caption,privacyLevel:privacy,allowComments,allowDuet,allowStitch});
      setPublishId(init.publishId);
      const chunks=init.totalChunkCount;
      for(let index=0;index<chunks;index++){
        const start=index*init.chunkSize;const end=index===chunks-1?file.size:Math.min(file.size,start+init.chunkSize);
        setStage("Uploading video · part "+(index+1)+" of "+chunks);
        const response=await fetch(init.uploadUrl,{method:"PUT",headers:{"Content-Type":file.type||"video/mp4","Content-Range":`bytes ${start}-${end-1}/${file.size}`},body:file.slice(start,end)});
        if(!response.ok)throw new Error("TikTok video transfer failed on part "+(index+1)+" ("+response.status+"). You can check the upload status before retrying.");
        setProgress(Math.round(end/file.size*100));
      }
      setStage("Checking TikTok processing status…");
      const result=await tiktokApi<StatusResult>("/api/tiktok/publish/status","POST",{publishId:init.publishId});
      setJob(result);setNotice(statusLabel(result.status,result.mode));
    }catch(e){setError(e instanceof Error?e.message:"TikTok upload failed. Your NEXUS project remains unchanged.");}
    finally{setBusy(false);setStage("");}
  };
  const canUpload=Boolean(file&&connection?.connected&&!busy&&!rendering&&!job&&!publishId);
  return <div className="nexus-tiktok-publish-overlay" role="dialog" aria-modal="true" aria-label="Publish to TikTok">
    <section className="nexus-tiktok-publish-modal">
      <header className="nexus-tiktok-publish-head"><button onClick={onBack} disabled={busy||rendering} aria-label="Back to destinations"><ArrowLeft size={17}/></button><div><span>STUDIO → TIKTOK</span><h2>Send your creation to TikTok</h2><small>{projectName}</small></div><button onClick={onClose} disabled={busy||rendering} aria-label="Close"><X size={18}/></button></header>
      <div className="nexus-tiktok-publish-body">
        <div className="nexus-tiktok-destination"><span className="nexus-tiktok-note-icon">♪</span><div><b>{connection?.connected?connection.profile?.displayName||"TikTok account connected":"TikTok account"}</b><small>{connection?.connected?"Connected to this NEXUS profile":"Connect TikTok from the For You → TikTok tab first."}</small></div>{connection?.connected?<CheckCircle2 size={17}/>:null}</div>
        {!connection?.connected&&<button className="nexus-tiktok-action" onClick={()=>void startTikTokConnect().catch(e=>setError(e instanceof Error?e.message:"Could not connect TikTok."))}>Connect TikTok account</button>}
        <div className="nexus-tiktok-mode"><button className={mode==="draft"?"selected":""} onClick={()=>{setMode("draft");setJob(null);setConfirmed(false);}}><b>Send as draft</b><small>Continue editing and publish inside TikTok.</small></button><button className={mode==="direct"?"selected":""} onClick={()=>{setMode("direct");setJob(null);setConfirmed(false);}}><b>Direct Post</b><small>Publish from NEXUS after final confirmation.</small></button></div>
        {mode==="direct"&&<div className="nexus-tiktok-creator-settings"><div><b>Creator posting settings</b><small>We must fetch your latest TikTok privacy options and limits before Direct Post.</small></div><button onClick={()=>void fetchCreator()} disabled={busy}><RefreshCw size={14}/> Refresh</button></div>}
        {mode==="direct"&&creator&&<div className="nexus-tiktok-creator-controls"><label>Who can watch?<select value={privacy} onChange={e=>{setPrivacy(e.target.value);setConfirmed(false);}}>{creator.privacyOptions.map(option=><option value={option} key={option}>{option==="PUBLIC_TO_EVERYONE"?"Everyone":option==="MUTUAL_FOLLOW_FRIENDS"?"Friends":option==="FOLLOWER_OF_CREATOR"?"Followers":"Only you"}</option>)}</select></label><div className="nexus-tiktok-checks">{!creator.commentDisabled&&<label><input type="checkbox" checked={allowComments} onChange={e=>{setAllowComments(e.target.checked);setConfirmed(false);}}/> Allow comments</label>}{!creator.duetDisabled&&<label><input type="checkbox" checked={allowDuet} onChange={e=>{setAllowDuet(e.target.checked);setConfirmed(false);}}/> Allow Duet</label>}{!creator.stitchDisabled&&<label><input type="checkbox" checked={allowStitch} onChange={e=>{setAllowStitch(e.target.checked);setConfirmed(false);}}/> Allow Stitch</label>}</div><small>Maximum video duration reported by TikTok: {creator.maxVideoDurationSeconds||"Not supplied"} seconds.</small></div>}
        <div className="nexus-tiktok-file-area"><input ref={picker} hidden type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" onChange={e=>chooseFile(e.target.files?.[0]||null)}/><button className="nexus-tiktok-action" onClick={()=>void render()} disabled={busy||rendering}><Video size={16}/>{rendering?"Rendering timeline…":"Render current Studio timeline"}</button><button className="nexus-tiktok-action secondary" onClick={()=>picker.current?.click()} disabled={busy||rendering}><FileVideo size={16}/>{file?"Choose another MP4":"Choose an MP4 video"}</button>{file&&<div className="nexus-tiktok-selected-file"><FileVideo size={17}/><span><b>{file.name}</b><small>{(file.size/1024/1024).toFixed(1)} MB · {file.type||"video"}</small></span><button onClick={()=>chooseFile(null)} disabled={busy}><X size={14}/></button></div>}</div>
        <label className="nexus-tiktok-caption">Caption<textarea maxLength={2200} value={caption} onChange={e=>{setCaption(e.target.value);setConfirmed(false);}} placeholder="Write a caption for your TikTok…"/><small>{caption.length}/2200</small></label>
        {mode==="direct"?<div className="nexus-tiktok-warning"><Lock size={16}/><span>Unaudited TikTok apps are restricted to private-only posts. Public posting stays unavailable until TikTok completes the required audit.</span></div>:<div className="nexus-tiktok-warning"><ShieldCheck size={16}/><span>Draft upload sends your video to TikTok Inbox. Open TikTok to finish editing and publish it there.</span></div>}
        {mode==="direct"&&<label className="nexus-tiktok-confirm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I reviewed the TikTok account, caption, visibility and interaction settings, and I confirm this post.</label>}
        {busy&&<div className="nexus-tiktok-upload-progress"><div><LoaderCircle size={15}/><span>{stage||"Working…"}</span><b>{progress}%</b></div><progress max="100" value={progress}/></div>}
        {job&&<div className="nexus-tiktok-job-status"><CheckCircle2 size={18}/><div><b>{statusLabel(job.status,job.mode)}</b><small>Reference: {job.publishId}</small>{job.failReason&&<small>{job.failReason}</small>}{job.mode==="draft"&&(job.status==="SEND_TO_USER_INBOX"||job.status==="PUBLISH_TO_TIKTOK_INBOX")&&<a href="https://www.tiktok.com/inbox" target="_blank" rel="noreferrer">Open TikTok Inbox <ExternalLink size={12}/></a>}{job.mode==="direct"&&job.status==="PUBLISH_COMPLETE"&&<small>{job.publicPostIds.length?"TikTok post ID: "+job.publicPostIds.join(", "):"TikTok confirmed publication."}</small>}</div></div>}
        {error&&<p className="nexus-tiktok-publish-error" role="alert">{error}</p>}{notice&&<p className="nexus-tiktok-publish-notice" role="status">{notice}</p>}
      </div>
      <footer className="nexus-tiktok-publish-foot"><button onClick={onBack} disabled={busy||rendering}>Back</button>{job||publishId?<button className="primary" onClick={()=>void checkStatus()} disabled={busy}><RefreshCw size={14}/> Check status</button>:<button className="primary" onClick={()=>void upload()} disabled={!canUpload||(mode==="direct"&&(!creator||!confirmed))}>{busy?<><LoaderCircle size={14}/> Sending…</>:<><UploadCloud size={15}/>{mode==="direct"?"Publish to TikTok":"Send to TikTok drafts"}</>}</button>}</footer>
    </section>
  </div>;
}
