const BUCKET = "nexus-editor-media";
const uploadWindows = new Map();
const json = (body, status=200, headers={}) => Response.json(body,{status,headers:{"Cache-Control":"no-store",...headers}});
const allowedOrigin = (request) => {
  const origin=request.headers.get("origin");
  if(!origin) return true;
  const own=new URL(request.url).origin;
  return origin===own || origin==="capacitor://localhost" || origin==="http://localhost" || origin==="https://localhost";
};
const corsHeaders = (request) => {
  const origin=request.headers.get("origin");
  return origin ? {"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type,Authorization,X-File-Name","Access-Control-Max-Age":"86400","Vary":"Origin"} : {};
};
const config = (env) => ({
  url:String(env.SUPABASE_URL||"").replace(/\/$/,""),
  key:String(env.SUPABASE_SERVICE_ROLE_KEY||"")
});
const safeName = (value) => String(value||"media").normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g,"-").replace(/^-+|-+$/g,"").slice(-100)||"media";
function rateLimit(request,limit=8){
  const ip=request.headers.get("cf-connecting-ip")||"unknown", now=Date.now(), item=uploadWindows.get(ip);
  if(!item||now-item.start>600000){uploadWindows.set(ip,{start:now,count:1});return true;}
  if(item.count>=limit)return false;item.count++;return true;
}
async function ensureBucket(base,key){
  const r=await fetch(base+"/storage/v1/bucket",{method:"POST",headers:{"apikey":key,"Authorization":"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({id:BUCKET,name:BUCKET,public:false,file_size_limit:52428800,allowed_mime_types:["image/*","video/*","audio/*"]})});
  if(r.ok||r.status===409)return true;
  const body=await r.json().catch(()=>({}));
  if(/already exists/i.test(JSON.stringify(body)))return true;
  throw new Error(body.message||body.error||"Cloud media storage could not be initialized.");
}
async function signedUrl(base,key,path){
  const r=await fetch(base+"/storage/v1/object/sign/"+BUCKET+"/"+path.split("/").map(encodeURIComponent).join("/"),{method:"POST",headers:{"apikey":key,"Authorization":"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({expiresIn:86400})});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(data.message||"Could not create a secure media playback link.");
  const signed=data.signedURL||data.signedUrl;
  if(!signed)throw new Error("Storage did not return a signed media link.");
  return signed.startsWith("http")?signed:base+"/storage/v1"+(signed.startsWith("/")?signed:"/"+signed);
}
async function analyse(request,env){
  if(!env.AI?.run)return json({error:"Cloudflare Workers AI is not available for visual analysis."},503);
  if(String(env.NEXUS_CF_VISION_ACCEPTED||"").toLowerCase()!=="true")return json({error:"Video-frame analysis is ready in the app, but the Cloudflare vision model still needs its Meta licence and acceptable-use agreement accepted by the account owner. Once accepted, set NEXUS_CF_VISION_ACCEPTED=true in Worker variables."},428);
  let body;try{body=await request.json();}catch{return json({error:"Send valid frame analysis data."},400);}
  const frames=Array.isArray(body.frames)?body.frames.slice(0,6):[];
  if(!frames.length)return json({error:"Import a video and try the visual analysis again."},400);
  const model=String(env.NEXUS_CF_VISION_MODEL||"@cf/meta/llama-3.2-11b-vision-instruct");
  const observations=[];
  try{
    for(const frame of frames){
      if(typeof frame.dataUrl!=="string"||!/^data:image\\/(jpeg|png|webp);base64,/i.test(frame.dataUrl)||frame.dataUrl.length>1800000)continue;
      const timestamp=Math.max(0,Math.min(7200,Number(frame.timestamp)||0));
      const result=await env.AI.run(model,{prompt:"Describe only visible evidence in this video frame at "+timestamp.toFixed(2)+" seconds: scene setting, visible objects/actions, shot/framing, lighting, colour palette, and legible on-screen text. Do not identify real people or infer sensitive traits. Do not infer audio. Be concise and state uncertainty.",image:frame.dataUrl,temperature:0.2,max_tokens:260});
      const response=String(result?.response||result?.output_text||"").trim();
      if(response)observations.push({timestamp,description:response.slice(0,1600)});
    }
    if(!observations.length)return json({error:"The vision model returned no usable frame observations."},502);
    const analysis=JSON.stringify({summary:"Visual observations from sampled video frames. These are sampled moments, not continuous scene or audio analysis.",scenes:observations,editSuggestions:[],uncertainty:["Only up to six sampled frames were inspected; exact cuts, motion between samples and audio were not analysed."]});
    return json({analysis,model,framesAnalysed:observations.length});
  }catch(error){return json({error:"Video visual analysis failed: "+String(error?.message||"Vision model unavailable").slice(0,260)},502);}
}
async function upload(request,env){
  const {url,key}=config(env);
  if(!url||!key)return json({error:"Cloud media storage is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to the Worker secrets."},503);
  const type=(request.headers.get("content-type")||"").split(";")[0].toLowerCase();
  if(!/^(image|video|audio)\//.test(type))return json({error:"Only image, video and audio media can be backed up."},415);
  const length=Number(request.headers.get("content-length")||0);
  if(length>52428800)return json({error:"This upload exceeds the 50 MB cloud backup limit."},413);
  if(!request.body)return json({error:"No media file was received."},400);
  try{
    await ensureBucket(url,key);
    const path="editor/"+crypto.randomUUID()+"-"+safeName(request.headers.get("x-file-name"));
    const upstream=await fetch(url+"/storage/v1/object/"+BUCKET+"/"+path.split("/").map(encodeURIComponent).join("/"),{method:"POST",headers:{"apikey":key,"Authorization":"Bearer "+key,"Content-Type":type,"x-upsert":"false"},body:request.body});
    const result=await upstream.json().catch(()=>({}));
    if(!upstream.ok)return json({error:result.message||result.error||"Cloud media upload failed."},upstream.status>=500?502:upstream.status);
    const playbackUrl=await signedUrl(url,key,path);
    return json({ok:true,path,name:safeName(request.headers.get("x-file-name")),mimeType:type,url:playbackUrl});
  }catch(error){return json({error:String(error?.message||"Cloud media upload failed.").slice(0,400)},502);}
}
async function sign(request,env){
  const {url,key}=config(env);
  if(!url||!key)return json({error:"Cloud media storage is not configured."},503);
  const path=new URL(request.url).searchParams.get("path")||"";
  if(!/^editor\/[a-zA-Z0-9._-]{8,180}$/.test(path))return json({error:"Invalid media reference."},400);
  try{return json({ok:true,url:await signedUrl(url,key,path)});}catch(error){return json({error:String(error?.message||"Could not restore cloud media.")},502);}
}
export default async function editorMedia(request,env){
  const headers=corsHeaders(request);
  if(!allowedOrigin(request))return json({error:"This app origin is not allowed."},403,headers);
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
  const url=new URL(request.url),action=url.searchParams.get("action")||"";
  if(request.method==="GET"&&action==="status"){
    const storage=config(env);
    return json({visionAvailable:Boolean(env.AI)&&String(env.NEXUS_CF_VISION_ACCEPTED||"").toLowerCase()==="true",visionModel:String(env.NEXUS_CF_VISION_MODEL||"@cf/meta/llama-3.2-11b-vision-instruct"),storageAvailable:Boolean(storage.url&&storage.key),storageProvider:"Supabase Storage",maxUploadBytes:52428800},200,headers);
  }
  if(request.method==="GET"&&action==="sign")return sign(request,env).then(r=>{const h=new Headers(r.headers);Object.entries(headers).forEach(([k,v])=>h.set(k,v));return new Response(r.body,{status:r.status,headers:h});});
  if(request.method==="POST"&&action==="analyse"){
    if(!rateLimit(request,12))return json({error:"Visual analysis is temporarily rate-limited. Try again in a few minutes."},429,headers);
    const r=await analyse(request,env);const h=new Headers(r.headers);Object.entries(headers).forEach(([k,v])=>h.set(k,v));return new Response(r.body,{status:r.status,headers:h});
  }
  if(request.method==="POST"&&action==="upload"){
    if(!rateLimit(request,6))return json({error:"Cloud uploads are temporarily rate-limited. Try again in a few minutes."},429,headers);
    const r=await upload(request,env);const h=new Headers(r.headers);Object.entries(headers).forEach(([k,v])=>h.set(k,v));return new Response(r.body,{status:r.status,headers:h});
  }
  return json({error:"Unsupported media operation."},405,headers);
}
