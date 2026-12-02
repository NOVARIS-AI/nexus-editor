import { afterEach, describe, expect, it, vi } from "vitest";
import audioWorker from "../workers/audio/src/index";

class MemoryKV {
  data = new Map<string,string>();
  async put(key:string,value:string){this.data.set(key,value);}
  async get(key:string,type:"json"){const value=this.data.get(key);return value&&type==="json"?JSON.parse(value):null;}
}
class MemoryStorage {
  uploads = new Map<string,{bytes:ArrayBuffer;mime:string}>();
  async fetch(input:RequestInfo|URL,init?:RequestInit){
    const url=String(input);
    if(url.endsWith("/storage/v1/bucket")) return new Response("{}",{status:200});
    if(url.includes("/storage/v1/object/")){
      const key=url.split("/storage/v1/object/")[1];
      if(init?.method==="POST"){
        const body=init.body as ArrayBuffer;
        this.uploads.set(key,{bytes:body,mime:new Headers(init.headers).get("Content-Type")||"application/octet-stream"});
        return new Response("{}",{status:200});
      }
      const item=this.uploads.get(key);
      return item?new Response(item.bytes,{status:200,headers:{"Content-Type":item.mime}}):new Response("not found",{status:404});
    }
    return null;
  }
}
function environment(overrides:Record<string,unknown>={}) {
  return {NEXUS_AUDIO_WORKER_TOKEN:"worker-secret",SUPABASE_URL:"https://project.supabase.co",SUPABASE_SERVICE_ROLE_KEY:"supabase-test-secret",AUDIO_JOBS:new MemoryKV(),...overrides} as any;
}
function context(){const tasks:Promise<unknown>[]=[];return {tasks,waitUntil(promise:Promise<unknown>){tasks.push(promise);}};}

describe("NEXUS Cloudflare audio router",()=>{
  afterEach(()=>vi.unstubAllGlobals());

  it("rejects requests without the server-side worker token",async()=>{
    const response=await audioWorker.fetch(new Request("https://audio.example/jobs",{method:"POST"}),environment(),context() as any);
    expect(response.status).toBe(401);
  });

  it("builds and caches regional trends from independent chart providers",async()=>{
    const calls:string[]=[];
    vi.stubGlobal("fetch",vi.fn(async(input:RequestInfo|URL)=>{
      const url=String(input);calls.push(url);
      if(url.includes("rss.applemarketingtools.com"))return new Response(JSON.stringify({feed:{results:[
        {name:"Rising Song",artistName:"New Artist",url:"https://music.apple.com/ng/song/rising-song"},
        {name:"Second Song",artistName:"Another Artist",url:"https://music.apple.com/ng/song/second-song"}
      ]}}),{status:200});
      if(url.includes("api.deezer.com/chart/0/tracks"))return new Response(JSON.stringify({data:[
        {title:"Rising Song",artist:{name:"New Artist"},link:"https://www.deezer.com/track/1"},
        {title:"Deezer Song",artist:{name:"Deezer Artist"},link:"https://www.deezer.com/track/2"}
      ]}),{status:200});
      return new Response("unexpected", {status:500});
    }));
    const env=environment();
    const first=await audioWorker.fetch(new Request("https://audio.example/trends?region=NG",{headers:{"Authorization":"Bearer worker-secret"}}),env,context() as any);
    expect(first.status).toBe(200);
    const payload=await first.json() as any;
    expect(payload.region).toBe("NG");
    expect(payload.providers).toContain("Apple Music Charts");
    expect(payload.providers).toContain("Deezer Charts");
    expect(payload.tracks.find((item:any)=>item.title==="Rising Song").sources).toHaveLength(2);
    expect(payload.tracks.length).toBe(3);
    const callsAfterFirst=calls.length;
    const second=await audioWorker.fetch(new Request("https://audio.example/trends?region=NG",{headers:{"Authorization":"Bearer worker-secret"}}),env,context() as any);
    expect(second.status).toBe(200);
    expect(calls).toHaveLength(callsAfterFirst);
  });

  it("includes TikTok CML chart leaders when an authorised account is configured",async()=>{
    const calls:string[]=[];
    vi.stubGlobal("fetch",vi.fn(async(input:RequestInfo|URL)=>{
      const url=String(input);calls.push(url);
      if(url.includes("rss.applemarketingtools.com"))return new Response(JSON.stringify({feed:{results:[]}}),{status:200});
      if(url.includes("api.deezer.com/chart/0/tracks"))return new Response(JSON.stringify({data:[]}),{status:200});
      if(url.includes("/discovery/cml/trending_list/"))return new Response(JSON.stringify({code:0,message:"OK",data:{list:[
        {commercial_music_id:"123",commercial_music_name:"TikTok Rising Track",artist:"TikTok Artist",rank_position:"4"},
        {commercial_music_id:"456",commercial_music_name:"Another TikTok Track",artist:"Another Artist",rank_position:"9"}
      ]}}),{status:200});
      return new Response("unexpected",{status:500});
    }));
    const env=environment() as any;
    env.TIKTOK_ACCESS_TOKEN="tiktok-access";
    env.TIKTOK_BUSINESS_ID="tiktok-open-id";
    const response=await audioWorker.fetch(new Request("https://audio.example/trends?region=NG",{headers:{"Authorization":"Bearer worker-secret"}}),env,context() as any);
    expect(response.status).toBe(200);
    const payload=await response.json() as any;
    expect(payload.providers).toContain("TikTok Commercial Music Library");
    expect(payload.tracks.some((item:any)=>item.title==="TikTok Rising Track"&&item.artist==="TikTok Artist"&&item.rank===4)).toBe(true);
    const tiktokCall=calls.find(url=>url.includes("/discovery/cml/trending_list/"));
    expect(tiktokCall).toContain("business_id=tiktok-open-id");
    expect(tiktokCall).toContain("country_code=NG");
    expect(tiktokCall).toContain("date_range=7DAY");
  });


  it("reports missing TikTok CML permission without hiding other chart providers",async()=>{
    vi.stubGlobal("fetch",vi.fn(async(input:RequestInfo|URL)=>{
      const url=String(input);
      if(url.includes("rss.applemarketingtools.com"))return new Response(JSON.stringify({feed:{results:[{name:"Apple Song",artistName:"Apple Artist"}]}}),{status:200});
      if(url.includes("api.deezer.com/chart/0/tracks"))return new Response(JSON.stringify({data:[]}),{status:200});
      if(url.includes("/discovery/cml/trending_list/"))return new Response(JSON.stringify({code:40001,message:"Permission denied: discovery.cml.read"}),{status:200});
      return new Response("unexpected",{status:500});
    }));
    const env=environment({TIKTOK_ACCESS_TOKEN:"tiktok-access",TIKTOK_BUSINESS_ID:"tiktok-open-id"});
    const response=await audioWorker.fetch(new Request("https://audio.example/trends?region=NG",{headers:{"Authorization":"Bearer worker-secret"}}),env,context() as any);
    expect(response.status).toBe(200);
    const payload=await response.json() as any;
    expect(payload.providers).toContain("Apple Music Charts");
    expect(payload.providers).not.toContain("TikTok Commercial Music Library");
    expect(payload.warnings.some((warning:string)=>warning.includes("discovery.cml.read"))).toBe(true);
  });

  it("shows whether the TikTok CML connection is configured without exposing credentials",async()=>{
    const env=environment({TIKTOK_ACCESS_TOKEN:"never-return-this-token",TIKTOK_BUSINESS_ID:"account-id"});
    const response=await audioWorker.fetch(new Request("https://audio.example/health"),env,context() as any);
    const payload=await response.json() as any;
    expect(payload.tiktokCml).toMatchObject({configured:true,requiredScope:"discovery.cml.read"});
    expect(JSON.stringify(payload)).not.toContain("never-return-this-token");
  });

  it("polls Stable Audio async jobs and stores private Supabase Storage output",async()=>{
    const storage=new MemoryStorage();
    const fakeFetch=vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
      const stored=await storage.fetch(input,init);if(stored)return stored;
      const url=String(input);
      if(url.includes("/text-to-audio")) return new Response(JSON.stringify({id:"stable-result-123"}),{status:202,headers:{"Content-Type":"application/json"}});
      if(url.includes("/results/stable-result-123")) return new Response(new Uint8Array([1,2,3,4]),{status:200,headers:{"Content-Type":"audio/mpeg"}});
      return new Response("unexpected request",{status:500});
    });
    vi.stubGlobal("fetch",fakeFetch);
    const env=environment({STABILITY_API_KEY:"stability-test-secret"}),ctx=context();
    const response=await audioWorker.fetch(new Request("https://audio.example/jobs",{method:"POST",headers:{"Authorization":"Bearer worker-secret","Content-Type":"application/json"},body:JSON.stringify({engine:"audio",prompt:"Warm cinematic background score",options:{provider:"stable-audio",task:"music",duration:12}})}),env,ctx as any);
    expect(response.status).toBe(202);
    const accepted=await response.json() as any;
    expect(accepted.state).toBe("queued");
    await Promise.all(ctx.tasks);
    const poll=await audioWorker.fetch(new Request("https://audio.example/jobs/"+accepted.id,{headers:{"Authorization":"Bearer worker-secret"}}),env,context() as any);
    const completed=await poll.json() as any;
    expect(completed).toMatchObject({state:"succeeded",metadata:{provider:"stable-audio"},output:{mimeType:"audio/mpeg",assetId:accepted.id}});
    expect(completed.output.url).toBe("https://audio.example/assets/"+accepted.id);
    expect([...storage.uploads.keys()].some(key=>key.includes("nexus-audio-outputs/audio/"))).toBe(true);
    expect(fakeFetch.mock.calls.filter(call=>String(call[0]).includes("api.stability.ai")).length).toBe(2);
  });

  it("returns a clear setup error when no generation provider is configured",async()=>{
    const env=environment({STABILITY_API_KEY:undefined,ELEVENLABS_API_KEY:undefined}),ctx=context();
    const response=await audioWorker.fetch(new Request("https://audio.example/jobs",{method:"POST",headers:{"Authorization":"Bearer worker-secret","Content-Type":"application/json"},body:JSON.stringify({engine:"audio",prompt:"A gentle ambient sound",options:{provider:"stable-audio"}})}),env,ctx as any);
    expect(response.status).toBe(503);
  });

  it("submits a source file to Disband and imports returned vocal and instrumental stems",async()=>{
    const storage=new MemoryStorage();
    const fakeFetch=vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
      const stored=await storage.fetch(input,init);if(stored)return stored;
      const url=String(input);
      if(url.includes("/v1/separations?")) return new Response(JSON.stringify({id:"sep_123",status:"queued"}),{status:202,headers:{"Content-Type":"application/json"}});
      if(url.endsWith("/v1/separations/sep_123")) return new Response(JSON.stringify({id:"sep_123",status:"ready",stems:{
        vocals:{mp3:{url:"https://api.disband.io/v1/separations/sep_123/stems/vocals/mp3"}},
        instrumental:{mp3:{url:"https://api.disband.io/v1/separations/sep_123/stems/instrumental/mp3"}}
      }}),{status:200,headers:{"Content-Type":"application/json"}});
      return new Response(new Uint8Array([4,5,6]),{status:200,headers:{"Content-Type":"audio/mpeg"}});
    });
    vi.stubGlobal("fetch",fakeFetch);
    const env=environment({DISBAND_KEY:"disband-secret"}),ctx=context();
    const form=new FormData();
    form.set("file",new File([new Uint8Array([1,2,3])],"song.mp3",{type:"audio/mpeg"}));
    form.set("stems","vocals,instrumental");
    const acceptedResponse=await audioWorker.fetch(new Request("https://audio.example/separations",{method:"POST",headers:{"Authorization":"Bearer worker-secret"},body:form}),env,ctx as any);
    expect(acceptedResponse.status).toBe(202);
    const accepted=await acceptedResponse.json() as any;
    const poll=await audioWorker.fetch(new Request("https://audio.example/jobs/"+accepted.id,{headers:{"Authorization":"Bearer worker-secret"}}),env,context() as any);
    const completed=await poll.json() as any;
    expect(completed).toMatchObject({state:"succeeded",metadata:{provider:"disband"}});
    expect(completed.metadata.stems).toHaveLength(2);
    expect(completed.output.url).toContain("/assets/"+accepted.id+"-vocals");
  });

  it("keeps generated audio assets private behind the worker token",async()=>{
    const env=environment({STABILITY_API_KEY:"stability-test-secret"}),ctx=context();
    const storage=new MemoryStorage();
    vi.stubGlobal("fetch",vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
      const stored=await storage.fetch(input,init);if(stored)return stored;
      return String(input).includes("/text-to-audio")
        ? new Response(JSON.stringify({id:"stable-private-1"}),{status:202,headers:{"Content-Type":"application/json"}})
        : new Response(new Uint8Array([7,8,9]),{status:200,headers:{"Content-Type":"audio/mpeg"}});
    }));
    const acceptedResponse=await audioWorker.fetch(new Request("https://audio.example/jobs",{method:"POST",headers:{"Authorization":"Bearer worker-secret","Content-Type":"application/json"},body:JSON.stringify({engine:"audio",prompt:"Soft ambient texture",options:{provider:"stable-audio"}})}),env,ctx as any);
    const accepted=await acceptedResponse.json() as any;
    await Promise.all(ctx.tasks);
    await audioWorker.fetch(new Request("https://audio.example/jobs/"+accepted.id,{headers:{"Authorization":"Bearer worker-secret"}}),env,context() as any);
    const unauthorized=await audioWorker.fetch(new Request("https://audio.example/assets/"+accepted.id),env,context() as any);
    expect(unauthorized.status).toBe(401);
    const asset=await audioWorker.fetch(new Request("https://audio.example/assets/"+accepted.id,{headers:{"Authorization":"Bearer worker-secret"}}),env,context() as any);
    expect(asset.status).toBe(200);
    expect(asset.headers.get("Content-Type")).toBe("audio/mpeg");
  });
});
