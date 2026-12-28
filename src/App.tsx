import { getTimelineShortcutAction } from "./editor/timeline-shortcuts";
import { planLiveEditInstruction } from "./editor/live-edit-planner";
import { getVoiceFxSettings } from "./editor/audio-processing";
import { resolveTextEffect } from "./editor/text-effect-engine";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { Maximize2 } from "lucide-react";

const TEXT_EFFECT_PRESETS = [
  {name:"Pearl",color:"#fffdf7",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 0 12px rgba(255,255,255,.75)"},
  {name:"Rose Gold",color:"#ffd0c2",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 2px 14px rgba(235,115,128,.8)"},
  {name:"Aurora",color:"#b7fff0",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 0 16px rgba(78,255,221,.85)"},
  {name:"Electric",color:"#a5c8ff",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 0 16px rgba(60,130,255,.95)"},
  {name:"Sunset",color:"#ffb17b",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 3px 15px rgba(255,93,65,.85)"},
  {name:"Lavender",color:"#e1c8ff",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 0 14px rgba(175,120,255,.85)"},
  {name:"Ice",color:"#d8f7ff",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 0 14px rgba(100,220,255,.9)"},
  {name:"Lime Pop",color:"#d8ff83",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 0 13px rgba(170,255,80,.85)"},
  {name:"Candy",color:"#ff9ed5",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 0 14px rgba(255,90,190,.85)"},
  {name:"Chrome",color:"#e6edf7",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 2px 5px rgba(255,255,255,.55)"},
  {name:"Midnight",color:"#c5c8ff",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 4px 16px rgba(30,35,120,.9)"},
  {name:"Firelight",color:"#ffc078",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 0 18px rgba(255,90,20,.9)"},
  {name:"Mint Glass",color:"#c7ffe8",shadow:true,backgroundColor:"rgba(40,180,140,.16)",padding:5,glow:"0 0 10px rgba(90,255,190,.55)"},
  {name:"Violet Beam",color:"#e1b5ff",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 0 18px rgba(170,70,255,.95)"},
  {name:"Soft Blush",color:"#ffe1e8",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 3px 10px rgba(255,120,160,.5)"},
  {name:"Ocean",color:"#9deaff",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 0 16px rgba(0,180,255,.8)"},
  {name:"Lemon",color:"#fff49a",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 0 14px rgba(255,225,60,.8)"},
  {name:"Hologram",color:"#d9c8ff",shadow:true,backgroundColor:"transparent",padding:0,glow:"2px 0 #65eaff,-2px 0 #ff73cb,0 0 12px #bca0ff"},
  {name:"Outline Pop",color:"#ffffff",shadow:true,backgroundColor:"rgba(15,18,32,.5)",padding:4,glow:"2px 2px 0 #7c3aed,-2px -2px 0 #22d3ee"},
  {name:"Golden Hour",color:"#ffe0a0",shadow:true,backgroundColor:"transparent",padding:0,glow:"0 3px 16px rgba(255,170,40,.85)"}
];
const TEXT_BUBBLE_PRESETS = [
  {name:"Frosted Glass",bg:"rgba(230,245,255,.22)",color:"#fff",padding:14,radius:18,border:"1px solid rgba(255,255,255,.45)"},
  {name:"Rose Glass",bg:"rgba(244,114,182,.28)",color:"#fff",padding:14,radius:18,border:"1px solid rgba(255,210,230,.5)"},
  {name:"Violet Glass",bg:"rgba(139,92,246,.34)",color:"#fff",padding:14,radius:18,border:"1px solid rgba(210,190,255,.5)"},
  {name:"Ocean Glass",bg:"rgba(14,165,233,.3)",color:"#fff",padding:14,radius:18,border:"1px solid rgba(170,230,255,.5)"},
  {name:"Neon Frame",bg:"rgba(10,15,30,.72)",color:"#b8fff4",padding:12,radius:12,border:"2px solid #5ef5dc"},
  {name:"Cloud",bg:"rgba(255,255,255,.94)",color:"#29334a",padding:14,radius:24,border:"1px solid #fff"},
  {name:"Comic",bg:"#fff2a8",color:"#28202a",padding:12,radius:8,border:"2px solid #28202a"},
  {name:"Caption Bar",bg:"rgba(0,0,0,.78)",color:"#fff",padding:9,radius:5,border:"1px solid rgba(255,255,255,.18)"},
  {name:"Pill",bg:"rgba(20,24,38,.82)",color:"#fff",padding:12,radius:999,border:"1px solid rgba(255,255,255,.2)"},
  {name:"Candy",bg:"linear-gradient(120deg,#fb7185,#c084fc)",color:"#fff",padding:13,radius:16,border:"1px solid rgba(255,255,255,.35)"},
  {name:"Sunset",bg:"linear-gradient(120deg,#fb923c,#ec4899)",color:"#fff",padding:13,radius:14,border:"none"},
  {name:"Mint",bg:"rgba(52,211,153,.86)",color:"#073b32",padding:12,radius:14,border:"1px solid #a7f3d0"},
  {name:"Midnight",bg:"rgba(15,23,42,.94)",color:"#e0e7ff",padding:13,radius:12,border:"1px solid #64748b"},
  {name:"Paper",bg:"#fffdf2",color:"#292524",padding:13,radius:4,border:"1px solid #d6d3d1"},
  {name:"Sticker",bg:"#fef08a",color:"#292524",padding:12,radius:10,border:"3px solid #fff"},
  {name:"Soft Shadow",bg:"rgba(255,255,255,.92)",color:"#25283a",padding:13,radius:15,border:"none"},
  {name:"Cyber",bg:"rgba(8,15,35,.9)",color:"#67e8f9",padding:12,radius:8,border:"1px solid #22d3ee"},
  {name:"Royal",bg:"linear-gradient(135deg,#312e81,#7c3aed)",color:"#fff",padding:13,radius:14,border:"1px solid #c4b5fd"},
  {name:"Peach",bg:"rgba(255,205,178,.94)",color:"#713f35",padding:12,radius:14,border:"1px solid #ffe4d6"},
  {name:"Outline",bg:"transparent",color:"#fff",padding:11,radius:12,border:"2px solid #fff"}
];
const TEXT_ANIMATION_PRESETS = [
  ["Fade","fade"],["Pop","pop"],["Rise","rise"],["Drop","drop"],["Slide Left","slide-left"],["Slide Right","slide-right"],
  ["Zoom In","zoom-in"],["Zoom Out","zoom-out"],["Rotate","rotate"],["Bounce","bounce"],["Flip","flip"],["Blur In","blur-in"],
  ["Type Reveal","type-reveal"],["Tracking","tracking"],["Glow Pulse","glow-pulse"],["Shake","shake"],["Swing","swing"],
  ["Elastic","elastic"],["Wipe","wipe"],["Drift","drift"],["Pulse","pulse"],["Flicker","flicker"],["Float","float"],["Spin Pop","spin-pop"]
] as const;

const SOUND_EFFECT_CATEGORIES = ["Whoosh","Reverse whoosh","Air sweep","Soft impact","Heavy impact","Cinematic hit","Bass hit","Riser","Downlifter","Transition sweep","Pop","Click","Tap","Button press","Keyboard typing","Mouse click","Notification ping","Success chime","Error beep","Digital glitch","Retro game blip","Laser zap","Sparkle","Magic shimmer","Bell","Clock tick","Camera shutter","Film projector","Vinyl crackle","Crowd cheer","Applause","Laughter","Footsteps","Door knock","Door open","Door close","Page turn","Paper rustle","Water splash","Rain ambience","Ocean waves","Wind ambience","Birds ambience","Fire crackle","Thunder rumble","Heartbeat","Mechanical hum","Engine start","Car pass-by","Dramatic boom","Anime impact","Cartoon boing","Record scratch","Swoosh hit","Glitch transition","Camera flash","Notification pop","Typing fast","Typing slow","Cash register","Coins drop","Magic spell","Fairy dust","Air sweep","Soft impact","Trailer braam","Orchestral hit","Tension pulse","Crowd gasp","Stadium chant","Clapping solo","Footsteps gravel","Footsteps wood","Car engine rev","Motorcycle pass","Police siren","Distant traffic","Rain on window","Forest birds","Wind gust","Ocean surf","Fireplace","Comedy sting","Suspense sting","Sci-fi ambience","Space whoosh","Robot servo","UI hover","UI confirm","UI error","Bubble pop","Water drip","Glass clink","Metal clang","Door creak","Zipper","Page flip","Paper tear","Whistle","Phone vibration","Alarm clock","Tape stop","Vinyl stop","Reverse cymbal","Cymbal crash","Snare roll","808 drop","Kick punch","Snare snap","Clap hit","Finger snap","Shaker loop","Tambourine hit","Crowd laugh","Dog bark","Cat meow","Train pass","Airplane flyby","Thunder crack","Deep rumble","Soft chime","Angel choir","Church bell","African percussion hit","Talking drum","Shekere shake","Afrobeat percussion fill"] as const;
const MUSIC_CATEGORIES = ["Afrobeats","Amapiano","Afropop","Afro-fusion","Gospel","Worship","Inspirational","Motivational","Cinematic","Epic trailer","Emotional piano","Sad piano","Romantic","Lo-fi hip hop","Chill beats","Study beats","Vlog background","Lifestyle vlog","Travel vlog","Fashion beat","Beauty tutorial","Product showcase","Corporate","Technology","Podcast intro","YouTube intro","TikTok edit","Instagram Reels","Shorts background","Trending dance","Dance pop","House","Deep house","Electronic","EDM","Phonk","Drill instrumental","Trap instrumental","Hip hop instrumental","R&B instrumental","Jazz lounge","Soul","Acoustic guitar","Piano instrumental","Orchestral","Ambient","Nature ambience","Comedy background","Suspense","Gaming","Retro 8-bit","Funky groove","Summer vibe","Feel-good pop","Minimal background","Luxury lifestyle","Sports hype","Workout energy","African highlife","Afro-soul","Talking drum groove","Percussion loop","Marimba groove"] as const;
const FILTER_PRESETS = ["Original","Cinematic","Vintage","Warm","Cool","B&W","Noir","Matte","Fade","Film Grain","Golden","Arctic","Dream","Vivid","Teal Orange","Soft Glow","Sepia","Retro 70s","Retro 90s","Kodachrome","Portra","Ektar","Fuji Film","Polaroid","Bleach Bypass","Cross Process","Moody","Dark Drama","Bright Day","Pastel","Rose","Lavender","Mint","Ocean Blue","Sunset","Autumn","Winter","Spring","Summer","Neon","Cyberpunk","Monochrome Blue","Monochrome Red","High Contrast","Low Contrast","Soft Portrait","Skin Warmth","Desaturated","Rich Color","Night", ...CREATIVE_FILTERS.map(item => item.name)];
function stickerPreviewSource(label: string, category: string) {
  const key = (label + " " + category).toLowerCase();
  const palette = /nature|flower|leaf|ocean|sun|moon|rainbow/.test(key) ? ["#8BE3C1","#1F8D83"] : /love|heart|romance/.test(key) ? ["#FF8BA7","#B52D67"] : /creator|camera|video|music|audio/.test(key) ? ["#9A8BFF","#5541B7"] : /celebration|party|gift|award|trophy/.test(key) ? ["#FFD36E","#E46B4E"] : ["#7ED8F5","#247FA5"];
  const shape = /heart|love/.test(key) ? '<path d="M64 111C54 102 19 75 19 48c0-17 12-28 27-28 9 0 15 5 18 13 4-8 10-13 19-13 15 0 27 11 27 28 0 27-35 54-46 63Z" fill="url(#g)"/>' : /star|spark|shine|magic|rating/.test(key) ? '<path d="m64 9 14 39 41 2-32 26 11 41-34-24-34 24 11-41L9 50l41-2Z" fill="url(#g)"/>' : /face|smile|laugh|happy|cool|thinking|sleep|grinning|touched/.test(key) ? '<circle cx="64" cy="64" r="48" fill="url(#g)"/><circle cx="47" cy="53" r="5" fill="#243047"/><circle cx="81" cy="53" r="5" fill="#243047"/><path d="M43 76Q64 100 85 76" fill="none" stroke="#243047" stroke-width="6" stroke-linecap="round"/>' : /camera|lens|record/.test(key) ? '<rect x="17" y="34" width="94" height="66" rx="14" fill="url(#g)"/><circle cx="64" cy="67" r="23" fill="#fff" opacity=".9"/><circle cx="64" cy="67" r="14" fill="#394568"/>' : /bubble|chat|comment|message/.test(key) ? '<path d="M13 20Q13 12 24 12h80q11 0 11 11v54q0 11-11 11H65l-28 23V88H24q-11 0-11-11Z" fill="url(#g)"/>' : '<circle cx="64" cy="64" r="48" fill="url(#g)"/><path d="M37 65h54M64 38v54" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".9"/>';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+palette[0]+'"/><stop offset="1" stop-color="'+palette[1]+'"/></linearGradient><filter id="s"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-opacity=".25"/></filter></defs><g filter="url(#s)">'+shape+'</g><circle cx="25" cy="22" r="5" fill="#fff" opacity=".8"/></svg>';
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

const STICKER_GROUPS = [
  { name: "Emoji", items: [
    {icon:"😀",label:"Grinning face",keywords:"smile happy face"},{icon:"😂",label:"Laughing face",keywords:"laugh tears funny"},{icon:"😍",label:"Heart eyes",keywords:"love heart crush"},{icon:"🥳",label:"Party face",keywords:"celebrate birthday"},{icon:"😎",label:"Cool face",keywords:"sunglasses"},{icon:"🤩",label:"Star struck",keywords:"stars excited"},{icon:"🥹",label:"Touched face",keywords:"tears emotional"},{icon:"😇",label:"Angel face",keywords:"halo innocent"},{icon:"🤔",label:"Thinking face",keywords:"think question"},{icon:"😴",label:"Sleeping face",keywords:"sleep tired"},{icon:"🔥",label:"Fire",keywords:"hot flame trending"},{icon:"❤️",label:"Red heart",keywords:"love heart romance"},{icon:"💜",label:"Purple heart",keywords:"love heart"},{icon:"💛",label:"Yellow heart",keywords:"love heart"},{icon:"💚",label:"Green heart",keywords:"love heart"},{icon:"💙",label:"Blue heart",keywords:"love heart"},{icon:"🖤",label:"Black heart",keywords:"love heart"},{icon:"🤍",label:"White heart",keywords:"love heart"}
  ]},
  { name: "Creator", items: [
    {icon:"🎬",label:"Clapperboard",keywords:"film movie video creator"},{icon:"🎥",label:"Video camera",keywords:"camera recording creator"},{icon:"📸",label:"Camera flash",keywords:"photo photography creator"},{icon:"🎙️",label:"Studio microphone",keywords:"mic podcast audio"},{icon:"🎧",label:"Headphones",keywords:"music audio creator"},{icon:"🎤",label:"Microphone",keywords:"sing voice audio"},{icon:"📱",label:"Phone",keywords:"mobile device creator"},{icon:"💻",label:"Laptop",keywords:"computer creator work"},{icon:"🔔",label:"Notification bell",keywords:"alert subscribe"},{icon:"💬",label:"Chat bubble",keywords:"comment message"},{icon:"▶️",label:"Play",keywords:"video playback"},{icon:"⏸️",label:"Pause",keywords:"video playback"},{icon:"⏯️",label:"Play pause",keywords:"video playback"},{icon:"⏺️",label:"Record",keywords:"recording video"},{icon:"⏭️",label:"Next",keywords:"skip forward"},{icon:"⏮️",label:"Previous",keywords:"skip back"}
  ]},
  { name: "Shapes", items: [
    {icon:"✦",label:"Sparkle",keywords:"star shine magic"},{icon:"✧",label:"Outline sparkle",keywords:"star shine"},{icon:"★",label:"Star",keywords:"rating favorite"},{icon:"☆",label:"Outline star",keywords:"rating favorite"},{icon:"●",label:"Circle",keywords:"shape dot"},{icon:"○",label:"Outline circle",keywords:"shape ring"},{icon:"◆",label:"Diamond",keywords:"shape gem"},{icon:"◇",label:"Outline diamond",keywords:"shape gem"},{icon:"■",label:"Square",keywords:"shape box"},{icon:"□",label:"Outline square",keywords:"shape box"},{icon:"▲",label:"Triangle",keywords:"shape arrow"},{icon:"△",label:"Outline triangle",keywords:"shape"},{icon:"⬟",label:"Pentagon",keywords:"shape polygon"},{icon:"⬡",label:"Hexagon",keywords:"shape polygon"},{icon:"♥",label:"Heart",keywords:"love romance"},{icon:"♡",label:"Outline heart",keywords:"love romance"}
  ]},
  { name: "Nature", items: [
    {icon:"🌈",label:"Rainbow",keywords:"colour weather"},{icon:"☀️",label:"Sun",keywords:"sunshine summer"},{icon:"🌙",label:"Moon",keywords:"night crescent"},{icon:"⭐",label:"Glowing star",keywords:"space night"},{icon:"🌊",label:"Wave",keywords:"ocean sea water"},{icon:"🌴",label:"Palm tree",keywords:"tropical beach"},{icon:"🌸",label:"Cherry blossom",keywords:"flower spring"},{icon:"🍀",label:"Four leaf clover",keywords:"luck plant"},{icon:"🦋",label:"Butterfly",keywords:"nature insect"},{icon:"🌻",label:"Sunflower",keywords:"flower summer"},{icon:"🌿",label:"Leaf",keywords:"plant green"},{icon:"☁️",label:"Cloud",keywords:"sky weather"}
  ]},
  { name: "Celebration", items: [
    {icon:"🎉",label:"Party popper",keywords:"party celebrate birthday"},{icon:"🎊",label:"Confetti ball",keywords:"party celebrate"},{icon:"🎈",label:"Balloon",keywords:"birthday party"},{icon:"🎁",label:"Gift",keywords:"present birthday"},{icon:"🏆",label:"Trophy",keywords:"winner award"},{icon:"👑",label:"Crown",keywords:"king queen royal"},{icon:"💎",label:"Gem",keywords:"diamond luxury"},{icon:"🪩",label:"Disco ball",keywords:"dance party"},{icon:"✨",label:"Sparkles",keywords:"shine magic"},{icon:"💫",label:"Dizzy star",keywords:"sparkle space"},{icon:"⚡",label:"Lightning",keywords:"electric energy"},{icon:"💥",label:"Collision",keywords:"boom impact comic"}
  ]},
  { name: "Social", items: [
    {icon:"➜",label:"Right arrow",keywords:"direction link"},{icon:"➤",label:"Bold arrow",keywords:"direction link"},{icon:"⬅️",label:"Left arrow",keywords:"direction"},{icon:"➡️",label:"Right arrow emoji",keywords:"direction"},{icon:"⬆️",label:"Up arrow",keywords:"direction"},{icon:"⬇️",label:"Down arrow",keywords:"direction"},{icon:"✓",label:"Check mark",keywords:"tick done verified"},{icon:"✕",label:"Cross",keywords:"close cancel"},{icon:"＋",label:"Plus",keywords:"add more"},{icon:"−",label:"Minus",keywords:"remove"},{icon:"！",label:"Exclamation",keywords:"alert attention"},{icon:"？",label:"Question mark",keywords:"help ask"}
  ]}
] as const;
const FILTER_CSS: Record<string, string> = { ...CREATIVE_FILTER_CSS, "Original":"none","Cinematic":"contrast(1.16) saturate(1.18)","Vintage":"sepia(.42) contrast(1.04)","Warm":"sepia(.18) saturate(1.28)","Cool":"hue-rotate(12deg) saturate(.9)","B&W":"grayscale(1)","Noir":"grayscale(1) contrast(1.35)","Matte":"contrast(.88) saturate(.82) brightness(1.08)","Fade":"contrast(.88) saturate(.82) brightness(1.08)","Film Grain":"contrast(1.08) saturate(.88)","Golden":"sepia(.18) saturate(1.28)","Arctic":"hue-rotate(12deg) saturate(.9)","Dream":"brightness(1.08) saturate(1.12)","Vivid":"saturate(1.45) contrast(1.08)","Teal Orange":"contrast(1.16) saturate(1.18)","Soft Glow":"brightness(1.08) saturate(1.12)","Sepia":"sepia(.65)","Retro 70s":"sepia(.3) saturate(1.2)","Retro 90s":"sepia(.18) contrast(1.12)","Kodachrome":"sepia(.25) saturate(1.25) contrast(1.08)","Portra":"saturate(1.35) contrast(1.05)","Ektar":"saturate(1.5) contrast(1.1)","Fuji Film":"hue-rotate(-8deg) saturate(1.1)","Polaroid":"sepia(.25) saturate(1.3) brightness(1.05)","Bleach Bypass":"grayscale(1) contrast(1.2)","Cross Process":"hue-rotate(25deg) saturate(1.25)","Moody":"contrast(1.18) saturate(.85)","Dark Drama":"brightness(.86) contrast(1.25)","Bright Day":"brightness(1.12) saturate(1.08)","Pastel":"saturate(.75) brightness(1.06)","Rose":"sepia(.12) hue-rotate(-12deg) saturate(1.15)","Lavender":"hue-rotate(18deg) saturate(.9)","Mint":"hue-rotate(70deg) saturate(.8)","Ocean Blue":"hue-rotate(165deg) saturate(1.15)","Sunset":"sepia(.22) saturate(1.45)","Autumn":"sepia(.32) saturate(1.1)","Winter":"hue-rotate(190deg) saturate(.85)","Spring":"hue-rotate(-25deg) saturate(1.15)","Summer":"sepia(.12) saturate(1.25) brightness(1.08)","Neon":"saturate(1.5) hue-rotate(-8deg)","Cyberpunk":"hue-rotate(145deg) saturate(1.5) contrast(1.12)","Monochrome Blue":"hue-rotate(185deg) saturate(1.4) contrast(1.1)","Monochrome Red":"grayscale(1) sepia(.25)","High Contrast":"grayscale(1) sepia(.25) hue-rotate(300deg)","Low Contrast":"contrast(1.35) saturate(1.08)","Soft Portrait":"contrast(.92) brightness(1.04)","Skin Warmth":"contrast(.96) saturate(.9)","Desaturated":"sepia(.12) saturate(1.25)","Rich Color":"saturate(.65)","Night":"saturate(1.6) contrast(1.12)"};
const filterCss = (name?: string) => FILTER_CSS[name || "Original"] || "none";
function creativeThumbnailSource(name: string, index = 0) {
  // Deterministic, original artwork: every preset gets its own local thumbnail,
  // so the library never depends on a remote stock-image request to look complete.
  let seed = 2166136261;
  for (const char of name) { seed ^= char.charCodeAt(0); seed = Math.imul(seed, 16777619); }
  seed = (seed ^ index) >>> 0;
  const hue = seed % 360;
  const hue2 = (hue + 72 + (seed % 83)) % 360;
  const mode = seed % 5;
  const circles = Array.from({length:5},(_,i)=>{
    const x=24+((seed >>> (i*3))%270), y=18+((seed >>> (i*4+2))%145);
    const radius=8+((seed >>> (i*2+1))%34);
    return '<circle cx="'+x+'" cy="'+y+'" r="'+radius+'" fill="hsl('+((hue+i*29)%360)+' 92% 72%)" opacity="'+(.18+(i%3)*.12)+'"/>';
  }).join("");
  const bars = Array.from({length:7},(_,i)=>{
    const x=i*48-10, height=26+((seed >>> (i%16))%125);
    return '<path d="M'+x+' 180V'+(180-height)+'" stroke="hsl('+((hue2+i*17)%360)+' 95% 76%)" stroke-width="'+(5+i%3*3)+'" stroke-linecap="round" opacity=".72"/>';
  }).join("");
  const streaks = Array.from({length:9},(_,i)=>{
    const y=12+i*20, shift=((seed >>> (i%20))%50)-25;
    return '<path d="M'+(shift-25)+' '+y+'L'+(180+shift)+' '+(y-12)+'L'+(340+shift)+' '+(y+5)+'" fill="none" stroke="hsl('+((hue+i*23)%360)+' 100% 82%)" stroke-width="'+(1+i%4)+'" opacity=".48"/>';
  }).join("");
  const motif = mode===0 ? circles+bars : mode===1 ? circles+streaks : mode===2 ? bars+streaks : mode===3 ? circles+'<path d="M0 145Q80 55 160 130T320 72V180H0Z" fill="hsl('+hue2+' 78% 58%)" opacity=".34"/>' : streaks+'<path d="M0 0L320 180M-40 0L280 180M40 0L360 180" stroke="hsl('+hue2+' 95% 78%)" stroke-width="13" opacity=".14"/>';
  const title = name.replace(/[&<>]/g," ").slice(0,24);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="hsl('+hue+' 52% 13%)"/><stop offset="1" stop-color="hsl('+hue2+' 58% 27%)"/></linearGradient><radialGradient id="shine"><stop stop-color="hsl('+hue2+' 100% 78%)" stop-opacity=".42"/><stop offset="1" stop-color="hsl('+hue2+' 100% 78%)" stop-opacity="0"/></radialGradient><filter id="blur"><feGaussianBlur stdDeviation="13"/></filter></defs><rect width="320" height="180" fill="url(#bg)"/><ellipse cx="'+(seed%320)+'" cy="'+((seed>>>8)%180)+'" rx="125" ry="74" fill="url(#shine)" filter="url(#blur)"/>'+motif+'<rect x="1" y="1" width="318" height="178" rx="13" fill="none" stroke="#fff" stroke-opacity=".18"/><text x="14" y="163" fill="#fff" fill-opacity=".72" font-family="Arial,sans-serif" font-size="9" letter-spacing="2">'+title.toUpperCase()+'</text></svg>';
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}



import {
  Activity, UserCircle, ArrowDownToLine, ArrowLeft, ArrowRight, Bell, Bookmark, Check, ChevronDown, Clapperboard,
  Cloud, Command, Compass, Film, Gamepad2, Folder, FolderOpen, Grid2X2, HelpCircle,
  Home, Image as ImageIcon, Layers, Music2, Play, Pause, Plus, Search, Settings,
  SlidersHorizontal, Sparkles, Star, Scissors, Trash2, Upload, WandSparkles, X, Copy, Magnet,
  Volume2, Crop, Type, Sticker, ImagePlus, Gauge, Share2, CheckCircle2, RotateCcw, Palette, AudioLines, GitBranch, ShieldCheck, Undo2, Redo2, Diamond, Camera, Lock, Unlock, Pencil
} from "lucide-react";
import type { ClipKeyframe, ClipKeyframeProperty, MediaAsset, TimelineClip, TimelineImageLayer, TimelineTextLayer, TimelineTrack } from "./types";
import { evaluateClipKeyframes, toggleClipPropertyKeyframe, upsertClipPropertyKeyframe, upsertGestureKeyframe } from "./editor/clip-keyframes";
import { AudioAssetBrowser } from "./editor/AudioAssetBrowser";
import TextLibraryPage from "./editor/TextLibraryPage";
import { LiveCameraStudio } from "./editor/LiveCameraStudio";
import { LiveFootageCleanupStudio } from "./editor/LiveFootageCleanupStudio";
import { detectSubjectKeyframes } from "./editor/subject-tracking";
import { searchWikimediaCommons, type SourcedMediaResult } from "./editor/media-sourcing";
import { searchWikimediaCommonsAudio } from "./editor/audio-sourcing";
import { submitAudioSeparation } from "./editor/audio-separation";
import { analyzeMediaAsset, buildTextCompositionLayers, getRenderCapabilities, interpretEditorCommand, makeEditingGuidance, verifyProject, type MediaAnalysis } from "./editor/engines";
import { clipDuration, clipSourceAtTimeline, clipTimelineAtSource, speedAtSourceProgress, defaultTracks, downloadProject, makeProject, parseProject, timelineDuration } from "./project";
import { trimClipAtPlayhead, moveClip, applyMediaElementGain, getGraphicsFallbackStyle } from "./editor/engine-runtime";
import { renderTimelineWithEngines as renderTimeline } from "./editor/engine-orchestrator";
import { getExportDimensions } from "./editor/browser-renderer";

import { askNexusDirector } from "./editor/ai-director";
import { getInternalEngineOutputKind, isRemoteInternalEngineTool } from "./editor/internal-engine-routing";
import { transcribeMediaInternally, type TranscriptSegment } from "./editor/transcription-engines";
import { createApostleQuotePosterLayers, getImageStylePreset, generateNexusWorkerImage } from "./editor/image-engine";
import { buildSceneVisualPrompt, createSceneAudioPreset, resolveSceneGenerationRoute, validateGeneratedImage } from "./editor/scene-creation-pipeline";
import { prepareExecutionPlan, splitTimelineClipAtTime } from "./editor/editing-execution-engine";
import { inspectProjectQuality, qualitySummary } from "./editor/quality-intelligence";
import { classifyExportFailure, inspectExportRequest, makeExportFilename, validateExportBlob } from "./editor/export-reliability";
import { getMobilePerformanceProfile } from "./editor/mobile-performance";
import { getChromaSvgMatrix } from "./editor/video-engine";
import { getMaskClipPath } from "./editor/mask-shapes";

import { createBackgroundFile, eraseImageColour, removeImageBackground } from "./editor/background-tools";
import { ObjectEraserStudio } from "./editor/ObjectEraserStudio";
import { VideoObjectEraserStudio } from "./editor/VideoObjectEraserStudio";
import { CREATIVE_FILTERS, CREATIVE_FILTER_CSS, CREATIVE_TEMPLATES, CREATIVE_EFFECTS, NEXUS_VIDEO_EFFECTS } from "./editor/creative-library";
import { getCreativeEffectCss, hasCreativeEffectProcessor } from "./editor/creative-effect-engine";
import { CreativeEffectOverlay } from "./editor/CreativeEffectOverlay";
import { NEXUS_EFFECT_CATALOG, NEXUS_OVERLAY_CATALOG, NEXUS_TRANSITION_CATALOG, NEXUS_CREATIVE_REFERENCE_QUERIES } from "./editor/creative-catalog";
import { NEXUS_AUDIO_PRESETS, generateNexusAudio, type AudioPreset } from "./editor/audio-sfx";
import { extractAudioTrackFromVideo } from "./editor/audio-extraction";
import { extractVideoFilmstripFrames, extractNativeVideoFilmstripFrames, extractAudioWaveformPeaks, getFilmstripFrameCount } from "./editor/media-engine";
import { interpretCreativeCommand } from "./editor/creative-brain";
import { detectReferenceWorkflow, buildReferenceContext, buildReferenceFusion } from "./editor/reference-workflow";
import { understandDirectorPrompt } from "./editor/prompt-understander";
import { rankSceneAssets } from "./editor/scene-matching";
import { captureVisualSamples } from "./editor/visual-sampling";
import { checkNexusWorker, getEngineJob, getEngineStatus, submitEngineJob, loadSavedGenerationJobs, saveGenerationJobs, type NexusEngineJob, type NexusWorkerHealth, type NexusEngineStatus } from "./editor/engine-jobs";
import { approveProductionPlan, createProductionRun, loadProductionRuns, saveProductionRuns, startProductionRun, pauseProductionRun, resumeProductionRun, beginProductionScene, updateProductionScene, retryProductionScene, reviewProductionScene, reviseProductionScene, reorderProductionScene, sendProductionToReview, completeProductionRun, type NexusProductionRun } from "./editor/production-jobs";
import { isNativeAndroid, pickNativeMediaFiles, saveExportOnAndroid, saveProjectOnAndroid, extractAudioNative, transcodeNativeVideo } from "./editor/native-android";
import type { FabricOperation } from "./editor/creative-fabric";
import { CreatorSeoPanel } from "./editor/CreatorSeoPanel";
const CreativeFabricPanel = lazy(() => import("./editor/creative-fabric").then(module => ({ default: module.CreativeFabricPanel })));
import { WorkspaceSetup } from "./editor/workspace-setup";
const ForYouPage = lazy(() => import("./social/ForYouPage").then(module => ({ default: module.ForYouPage })));
const CreatorProfilePage = lazy(() => import("./social/CreatorProfilePage").then(module => ({ default: module.CreatorProfilePage })));
const NotificationsPage = lazy(() => import("./social/NotificationsPage").then(module => ({ default: module.NotificationsPage })));
const SavedPage = lazy(() => import("./social/SavedPage").then(module => ({ default: module.SavedPage })));
const PublishFlow = lazy(() => import("./social/PublishFlow").then(module => ({ default: module.PublishFlow })));
const ModerationCentre = lazy(() => import("./social/ModerationCentre").then(module => ({ default: module.ModerationCentre })));
const CreatorAppealsPage = lazy(() => import("./social/CreatorAppealsPage").then(module => ({ default: module.CreatorAppealsPage })));

type AIAssetChecklistItem = { id:string; sceneIndex:number; kind:"visual"|"audio"; title:string; query:string; reason:string; action:"auto"|"generate"|"source"|"existing"|"skip"; assetId:string; };
function buildAIAssetChecklist(scenes:Array<{title:string;visual:string;searchTerms:string[];narration?:string;audioCueType?:string}>, media:MediaAsset[]):AIAssetChecklistItem[] {
  const visualMedia=media.filter(item=>item.kind==="video"||item.kind==="image");
  const audioMedia=media.filter(item=>item.kind==="audio");
  return scenes.flatMap((scene,index)=>{
    const words=[scene.title,scene.visual,...scene.searchTerms].join(" ").toLowerCase().split(/[^a-z0-9]+/).filter(word=>word.length>3);
    const matchedVisual=visualMedia.find(item=>words.some(word=>item.name.toLowerCase().includes(word)));
    const matchedAudio=audioMedia.find(item=>words.some(word=>item.name.toLowerCase().includes(word)));
    const needs:AIAssetChecklistItem[]=[];
    if(!matchedVisual) needs.push({id:"visual-"+index+"-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),sceneIndex:index,kind:"visual",title:scene.title,query:[scene.visual,...scene.searchTerms].filter(Boolean).join(", ").slice(0,700),reason:visualMedia.length===0?"No visual media has been added to this project yet.":"No supplied media clearly matches this scene.",action:"auto",assetId:""});
    needs.push({id:"audio-"+index+"-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),sceneIndex:index,kind:"audio",title:scene.title+" · Audio",query:[scene.audioCueType,scene.title,scene.narration].filter(Boolean).join(" · ").slice(0,700),reason:matchedAudio?"A project audio file looks relevant. Review it or choose a different source.":audioMedia.length===0?"No audio has been added to this project yet. NEXUS can search licensed audio or generate a scene-matched cue.":"No supplied audio clearly matches this scene.",action:matchedAudio?"existing":"auto",assetId:matchedAudio?.id||""});
    return needs;
  });
}
type Page = "home" | "for-you" | "profile" | "notifications" | "saved" | "moderation" | "appeals" | "editor" | "projects" | "templates" | "ai" | "settings" | "text-library";
const uid = () => crypto.randomUUID();
type EditorHistorySnapshot = { clips: TimelineClip[]; imageLayers: TimelineImageLayer[]; textLayers: TimelineTextLayer[]; tracks: TimelineTrack[] };
import { readRecoverableDraft, writeRecoverableDraft, discardRecoverableDraft, readSavedProjectDrafts, saveProjectDraftToLibrary, removeSavedProjectDraft, type LocalDraft } from "./editor/project-recovery";
import { restoreMediaAssets, saveMediaAsset } from "./editor/media-storage";
const readLocalDraft = readRecoverableDraft;
const themes = [
  { id: "royal-wine", name: "Royal Wine", colors: ["#28101D", "#70233E", "#B84B68", "#F0B7C4"] },
  { id: "golden-hour", name: "Golden Hour", colors: ["#342316", "#80512C", "#D39A4C", "#F7E5B8"] },
  { id: "lavender-mist", name: "Lavender Mist", colors: ["#292333", "#625276", "#A99AC7", "#EEE8F5"] },
  { id: "mint-crystal", name: "Mint Crystal", colors: ["#142B29", "#34766C", "#8DD4C0", "#E5F8F0"] },
  { id: "ruby-noir", name: "Ruby Noir", colors: ["#21141B", "#762A45", "#D44C70", "#E8C5D0"] },
  { id: "copper-flame", name: "Copper Flame", colors: ["#38201D", "#98513B", "#D98961", "#F4D0AD"] },
  { id: "jade-palace", name: "Jade Palace", colors: ["#102C24", "#26745B", "#79BDA0", "#E2F1D9"] },
  { id: "sakura", name: "Sakura", colors: ["#351A2B", "#A33D70", "#E58EB3", "#FFF0F5"] },
  { id: "champagne-blush", name: "Champagne Blush", colors: ["#39232B", "#986477", "#D9A99E", "#F6E6D5"] },
  { id: "aurora-orchid", name: "Aurora Orchid", colors: ["#24112D", "#713B79", "#C17CCB", "#F3D8F5"] }
] as const;
const escapeXml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/\'/g, "&apos;");
function aiSceneThumbnail(title:string,detail:string,index:number) {
  const safeTitle=escapeXml(title.slice(0,42));
  const safeDetail=escapeXml(detail.slice(0,92));
  const palettes=[["#321b35","#985d83"],["#172b35","#367d83"],["#3a271b","#a36b43"],["#20233e","#625d9a"]];
  const colors=palettes[index%palettes.length];
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+colors[0]+'"/><stop offset="1" stop-color="'+colors[1]+'"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><circle cx="520" cy="65" r="145" fill="#fff" opacity=".08"/><circle cx="85" cy="340" r="180" fill="#fff" opacity=".06"/><text x="42" y="64" fill="#fff" opacity=".65" font-family="Arial" font-size="17" letter-spacing="4">NEXUS · SCENE '+String(index+1).padStart(2,"0")+'</text><text x="42" y="210" fill="#fff" font-family="Arial" font-size="36" font-weight="700">'+safeTitle+'</text><foreignObject x="42" y="232" width="550" height="88"><div xmlns="http://www.w3.org/1999/xhtml" style="font:16px Arial;color:#f4eefa;line-height:1.4">'+safeDetail+'</div></foreignObject></svg>';
  return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
}
const clock = (n: number) => {
  const m = Math.floor(n / 60), s = Math.floor(n % 60);
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
};

const filmstripFrameCache = new WeakMap<File, Map<string, Promise<string[]>>>();
function getCachedVideoFilmstripFrames(file: File, duration: number, sourceIn: number, sourceOut: number | undefined, performanceTier: string) {
  let entries = filmstripFrameCache.get(file);
  if (!entries) { entries = new Map<string, Promise<string[]>>(); filmstripFrameCache.set(file, entries); }
  const key = [sourceIn.toFixed(3), Number.isFinite(sourceOut) ? Number(sourceOut).toFixed(3) : "end", duration.toFixed(3), performanceTier].join("|");
  let pending = entries.get(key);
  if (!pending) {
    pending = extractVideoFilmstripFrames(file, duration, sourceIn, sourceOut, undefined, performanceTier);
    entries.set(key, pending);
    pending.catch(() => { if (entries?.get(key) === pending) entries.delete(key); });
  }
  return pending;
}

function TimelineVideoFilmstrip({ src, file, duration, sourceIn = 0, sourceOut }: { src?: string | null; file?: File | null; duration: number; sourceIn?: number; sourceOut?: number }) {
  const [frames, setFrames] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let ownedUrl: string | null = null;
    const video = document.createElement("video");
    const deviceProfile = getMobilePerformanceProfile({hardwareConcurrency:navigator.hardwareConcurrency,deviceMemory:(navigator as Navigator & {deviceMemory?:number}).deviceMemory});
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    setFrames([]);
    setFailed(false);
    if (!context) { setFailed(true); return; }
    const source = file ? (ownedUrl = URL.createObjectURL(file)) : (src || "");
    if (!source) { setFailed(true); return; }
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.preload = "auto";
    const waitFor = (eventName: string, timeoutMs = 9000) => new Promise<void>((resolve, reject) => {
      let settled = false;
      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        video.removeEventListener(eventName, onReady);
        video.removeEventListener("error", onError);
        error ? reject(error) : resolve();
      };
      const onReady = () => finish();
      const onError = () => finish(new Error("Video decode failed"));
      const timer = window.setTimeout(() => finish(new Error("Video decode timed out")), timeoutMs);
      video.addEventListener(eventName, onReady, { once: true });
      video.addEventListener("error", onError, { once: true });
      if ((eventName === "loadedmetadata" && video.readyState >= HTMLMediaElement.HAVE_METADATA) ||
          (eventName === "loadeddata" && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA)) finish();
    });
    const seekToFrame = async (target: number) => {
      if (Math.abs(video.currentTime - target) <= 0.035 && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) return;
      const seekReady = waitFor("seeked", 4500);
      video.currentTime = target;
      try {
        await seekReady;
      } catch {
        if (cancelled || Math.abs(video.currentTime - target) > 0.12 || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) throw new Error("Video frame seek failed");
        // Some Android WebViews update currentTime and decode a frame without
        // dispatching seeked. Give the decoder a moment before sampling.
        await new Promise(resolve => window.setTimeout(resolve, 140));
      }
      if (cancelled) return;
      const frameVideo = video as HTMLVideoElement & { requestVideoFrameCallback?: (callback: (now: number, metadata: unknown) => void) => number };
      if (frameVideo.requestVideoFrameCallback) {
        await new Promise<void>(resolve => {
          let done = false;
          const finish = () => { if (done) return; done = true; window.clearTimeout(timer); resolve(); };
          const timer = window.setTimeout(finish, 700);
          try { frameVideo.requestVideoFrameCallback?.(() => finish()); } catch { finish(); }
        });
      }
    };
    const capture = async () => {
      try {
        // Prefer Mediabunny's timestamp-aware decoder for a real filmstrip.
        // Keep the HTMLVideoElement route as a compatibility fallback for older WebViews/codecs.
        if (file) {
          try {
            const extracted = await getCachedVideoFilmstripFrames(file, duration, sourceIn, sourceOut, deviceProfile.tier);
            if (!cancelled && extracted.length) { setFrames(extracted.slice(0, getFilmstripFrameCount(duration, deviceProfile.tier))); return; }
          } catch { /* Fall through to the browser video-element decoder. */ }
        }
        // Canvas extraction is optional. Skip remote URLs that cannot safely be sampled without CORS headers; the main preview uses its own media element and is never touched here.
        const localOrSafeSource = source.startsWith("blob:") || source.startsWith("data:") || (() => { try { return new URL(source, window.location.href).origin === window.location.origin; } catch { return false; } })();
        if (!localOrSafeSource) { if (!cancelled) setFailed(true); return; }
        const metadataReady = waitFor("loadedmetadata");
        video.src = source;
        video.load();
        if (video.readyState < HTMLMediaElement.HAVE_METADATA) await metadataReady;
        if (cancelled) return;
        const dataReady = waitFor("loadeddata");
        if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) await dataReady;
        if (cancelled || !video.videoWidth || !video.videoHeight) throw new Error("Video has no decoded frame");
        const width = 112;
        const height = Math.max(48, Math.round(width * video.videoHeight / Math.max(1, video.videoWidth)));
        canvas.width = width;
        canvas.height = Math.min(180, height);
        const mediaEnd = Number.isFinite(video.duration) ? video.duration : Math.max(0, duration);
        const clipStart = Math.max(0, Math.min(sourceIn, Math.max(0, mediaEnd - 0.05)));
        const requestedEnd = Number.isFinite(sourceOut) && (sourceOut as number) > clipStart ? sourceOut as number : clipStart + Math.max(0.5, duration);
        const clipEnd = Math.max(clipStart + 0.04, Math.min(requestedEnd, mediaEnd));
        // Five evenly spaced frames fill one visible filmstrip row.
        // Keep the fallback light on compact Android devices and long clips.
        const frameCount = getFilmstripFrameCount(duration, deviceProfile.tier);
        const output: string[] = [];
        for (let index = 0; index < frameCount; index++) {
          if (cancelled) return;
          const target = Math.max(0, Math.min(Math.max(0, mediaEnd - 0.04), clipStart + (clipEnd - clipStart) * ((index + 0.5) / frameCount)));
          await seekToFrame(target);
          if (cancelled) return;
          if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth > 0) {
            try {
              context.drawImage(video, 0, 0, canvas.width, canvas.height);
              output.push(canvas.toDataURL("image/jpeg", 0.76));
              if (output.length % 12 === 0) setFrames([...output]);
            } catch { /* Continue with the next decodable frame. */ }
          }
        }
        if (!cancelled) {
          setFrames(output);
          if (!output.length) setFailed(true);
        }
      } catch {
        if (!cancelled) setFailed(true);
      }
    };
    void capture();
    return () => {
      cancelled = true;
      video.pause();
      video.removeAttribute("src");
      video.load();
      if (ownedUrl) URL.revokeObjectURL(ownedUrl);
    };
  }, [src, file, duration, sourceIn, sourceOut]);
  const displayFrames = frames.slice(0, 64);
  const filmstripCount = displayFrames.length || getFilmstripFrameCount(duration, "compact");
  return <span className="editor-video-filmstrip" data-frame-count={displayFrames.length} data-extraction-state={failed ? "fallback" : displayFrames.length ? "ready" : "loading"} aria-label="Video timeline thumbnails">
    {displayFrames.length ? displayFrames.map((frame, index) => <img key={index} src={frame} alt="" />) : Array.from({length:filmstripCount},(_,index)=><span key={index} className="editor-filmstrip-placeholder" aria-hidden="true" style={{display:"block",flex:"1 1 0",height:"100%",minWidth:0,background:"rgba(190,150,180,.12)",borderRadius:0}} />)}
  </span>;
}
function TimelineAudioWaveform({ asset, fallback }: { asset: MediaAsset; fallback?: number[] }) {
  const [waveform, setWaveform] = useState<number[]>(fallback || []);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let context: AudioContext | null = null;
    const deviceProfile = getMobilePerformanceProfile({hardwareConcurrency:navigator.hardwareConcurrency,deviceMemory:(navigator as Navigator & {deviceMemory?:number}).deviceMemory});
    const waveformBars = deviceProfile.tier === "compact" ? 72 : deviceProfile.tier === "power" ? 192 : 144;
    if (fallback?.length) { setWaveform(fallback); return; }
    setWaveform([]);
    setFailed(false);
    if (!asset.file) return;
    const AudioContextCtor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    const build = async () => {
      try {
        // Mediabunny decodes short chunks incrementally, avoiding a full-file
        // AudioBuffer allocation for long recordings on memory-constrained phones.
        try {
          const peaks = await extractAudioWaveformPeaks(asset.file!, waveformBars);
          if (cancelled) return;
          if (peaks.length) { setWaveform(peaks); return; }
        } catch { /* Use Web Audio fallback for older or unsupported codecs. */ }
        const legacyDecodeLimit = deviceProfile.tier === "compact" ? 48 : 96;
        if (asset.file!.size > legacyDecodeLimit * 1024 * 1024) throw new Error("Audio is too large for the legacy decoder on this device profile");
        if (!AudioContextCtor) throw new Error("Web Audio is unavailable");
        context = new AudioContextCtor();
        const decoded = await context.decodeAudioData(await asset.file!.arrayBuffer());
        if (cancelled) return;
        const channel = decoded.getChannelData(0);
        const count = 120;
        const bars = Array.from({ length: count }, (_, index) => {
          const start = Math.floor(index * channel.length / count);
          const end = Math.max(start + 1, Math.floor((index + 1) * channel.length / count));
          const stride = Math.max(1, Math.floor((end - start) / 180));
          let peak = 0;
          for (let sample = start; sample < end; sample += stride) peak = Math.max(peak, Math.abs(channel[sample] || 0));
          return peak;
        });
        const maximum = Math.max(0.001, ...bars);
        if (!cancelled) setWaveform(bars.map(value => Math.max(0.06, value / maximum)));
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (context && context.state !== "closed") await context.close().catch(() => undefined);
      }
    };
    void build();
    return () => { cancelled = true; if (context && context.state !== "closed") void context.close().catch(() => undefined); };
  }, [asset.id, asset.file, fallback]);
  return <span className="editor-audio-waveform" aria-label={waveform.length ? "Audio waveform" : "Audio waveform loading"}>
    {waveform.length ? waveform.map((peak, index) => <i key={index} style={{ height: Math.max(3, Math.round(peak * 28)) + "px" }} />) : <span className="editor-waveform-loading">{failed ? "Waveform unavailable" : "Building waveform…"}</span>}
  </span>;
}

async function readImportedMediaDuration(file: File, kind: "video" | "audio"): Promise<number | null> {
  const source = URL.createObjectURL(file);
  const probe = document.createElement(kind);
  probe.preload = "metadata";
  probe.muted = true;
  return await new Promise<number | null>(resolve => {
    let settled = false;
    const finish = (duration: number) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      probe.onloadedmetadata = null;
      probe.onerror = null;
      probe.removeAttribute("src");
      probe.load();
      URL.revokeObjectURL(source);
      resolve(Number.isFinite(duration) && duration > 0 ? duration : null);
    };
    const timer = window.setTimeout(() => finish(Number.NaN), 12000);
    probe.onloadedmetadata = () => finish(probe.duration);
    probe.onerror = () => finish(Number.NaN);
    probe.src = source;
    probe.load();
  });
}

export default function App() {
  const [recoveryDraft, setRecoveryDraft] = useState<LocalDraft | null>(() => readLocalDraft());
  const [savedProjectDrafts, setSavedProjectDrafts] = useState<LocalDraft[]>(() => readSavedProjectDrafts());
  // A previous session is offered as a recoverable draft, never opened automatically.
  const [workspaceHasBeenOpened, setWorkspaceHasBeenOpened] = useState(false);
  const [page, setPage] = useState<Page>(() => new URLSearchParams(window.location.search).has("tiktok") ? "for-you" : "home");
  const [pendingLeaveAction, setPendingLeaveAction] = useState<{kind:"new"}|{kind:"navigate";page:Page}|null>(null);
  const [workspaceSetupVisible, setWorkspaceSetupVisible] = useState(() => !["complete","skipped"].includes(localStorage.getItem("nexus-workspace-setup") || ""));
  const finishWorkspaceSetup = () => { localStorage.setItem("nexus-workspace-setup", "complete"); setWorkspaceSetupVisible(false); };
  const skipWorkspaceSetup = () => { localStorage.setItem("nexus-workspace-setup", "skipped"); setWorkspaceSetupVisible(false); };

  const [draftSaveStatus, setDraftSaveStatus] = useState("Autosave ready");
  const [projectName, setProjectName] = useState("Untitled Project");
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [pendingProjectAssets, setPendingProjectAssets] = useState<MediaAsset[]>([]);
  const [clips, setClips] = useState<TimelineClip[]>([]);
  const [trackMix, setTrackMix] = useState<Record<string,{volume:number;pan:number;solo:boolean;muted:boolean}>>({});
  const [trackStates, setTrackStates] = useState<TimelineTrack[]>(defaultTracks.map(track => ({ ...track, locked: false })));
  const [voiceRecording, setVoiceRecording] = useState(false);
  const [aiVoiceoverText, setAiVoiceoverText] = useState("");
  const [extractingAudio, setExtractingAudio] = useState(false);
  const [voiceRecordingSeconds, setVoiceRecordingSeconds] = useState(0);
  const [textLayers, setTextLayers] = useState<TimelineTextLayer[]>([]);
  const [imageLayers, setImageLayers] = useState<TimelineImageLayer[]>([]);
  const [selectedImageLayer, setSelectedImageLayer] = useState<string | null>(null);
  const [selectedImageAssetId, setSelectedImageAssetId] = useState("");
  const activeTrackStates = useMemo(() => trackStates.filter(track => track.id === "video-1" || clips.some(clip => clip.trackId === track.id) || textLayers.some(layer => layer.trackId === track.id) || imageLayers.some(layer => layer.trackId === track.id)), [trackStates, clips, textLayers, imageLayers]);
  const [selectedTextLayer, setSelectedTextLayer] = useState<string | null>(null);
  const [selectedOverlayIds, setSelectedOverlayIds] = useState<string[]>([]);
  const [alignmentGuides, setAlignmentGuides] = useState({x:false,y:false});
  const [undoStack, setUndoStack] = useState<EditorHistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<EditorHistorySnapshot[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedKeyframeTime, setSelectedKeyframeTime] = useState<number | null>(null);
  const [touchDragPreview, setTouchDragPreview] = useState<{id:string;start:number}|null>(null);
  const touchClipDragMoved = useRef(false);
  const [playhead, setPlayhead] = useState(0);
  const [timelineZoom, setTimelineZoom] = useState(36);
  const [timelineViewportWidth, setTimelineViewportWidth] = useState(0);
  const [timelineSnapEnabled, setTimelineSnapEnabled] = useState(true);
  const [precisionTrim, setPrecisionTrim] = useState<{clipId:string;startOffset:number;endOffset:number}|null>(null);
  // Always reopen the editor with its timeline visible; collapsing is a temporary view choice.
  const [timelineCollapsed, setTimelineCollapsed] = useState(false);
  const [previewRatio, setPreviewRatio] = useState(64);
  const previewResizeDrag = useRef<{ startY: number; startRatio: number; pointerId: number } | null>(null);
  const [toolPanelOpen, setToolPanelOpen] = useState(false);
  const [status, setStatus] = useState("Your creative space is ready");
  const [editorTool, setEditorTool] = useState("Media");
  const [editorView, setEditorView] = useState("dashboard");
  const [activeTool, setActiveTool] = useState("closed");
  const [activeSubtool, setActiveSubtool] = useState("select");
  const [textStyleSubtab, setTextStyleSubtab] = useState("Text");
  const [textAnimationMode, setTextAnimationMode] = useState<"In"|"Out"|"Loop">("In");
  const [clipAnimationMode, setClipAnimationMode] = useState<"In"|"Out"|"Combo">("In");
  const [speedMode, setSpeedMode] = useState<"Normal"|"Curve">("Normal");
  const [toolSheetExpanded, setToolSheetExpanded] = useState(false);
  const toolSheetDrag = useRef<{ startY: number; pointerId: number } | null>(null);
  const filterBeforeRef = useRef<{clipId:string;filter?:string;saturation?:number}|null>(null);
  const creativePreviewBeforeRef = useRef<TimelineClip | null>(null);
  const [effectSearch, setEffectSearch] = useState("");
  const [creativePreviewFrame, setCreativePreviewFrame] = useState("");
  const [creativeLibraryTab, setCreativeLibraryTab] = useState<"Effects"|"Overlays"|"Transitions">("Effects");
  const [creativeReferenceImages, setCreativeReferenceImages] = useState<Record<string,string[]>>({});
  const [creativeReferenceVideos, setCreativeReferenceVideos] = useState<Record<string,string[]>>({});
  const [effectCategory, setEffectCategory] = useState("All");
  const [activeAdjustKey, setActiveAdjustKey] = useState<"brightness"|"contrast"|"saturation"|"exposure"|"temperature"|"highlights"|"shadows">("brightness");
  const [filterCategory, setFilterCategory] = useState("All");
  const [favoriteEffects, setFavoriteEffects] = useState<string[]>([]);
  const [favoriteFilters, setFavoriteFilters] = useState<string[]>([]);
  const [stickerCategory, setStickerCategory] = useState("Trending");
  const [stickerSearch, setStickerSearch] = useState("");
  const [backgroundBusy, setBackgroundBusy] = useState(false);
  const [backgroundProgress, setBackgroundProgress] = useState("");
  const [eraserColor, setEraserColor] = useState("#00ff00");
  const [eraserTolerance, setEraserTolerance] = useState(80);
  const [eraserSoftness, setEraserSoftness] = useState(24);
  const [audioPresetCategory, setAudioPresetCategory] = useState("All");
  const [audioPresetSearch, setAudioPresetSearch] = useState("");
  const [audioGenerating, setAudioGenerating] = useState<string | null>(null);
  const generatedAudioPreviewUrl = useRef<string | null>(null);
  const generatedAudioElement = useRef<HTMLAudioElement | null>(null);
  const [overlayText, setOverlayText] = useState("Your text");
  const [compositionHeading, setCompositionHeading] = useState("YOUR MESSAGE");
  const [compositionBody, setCompositionBody] = useState("");
  const [compositionFooter, setCompositionFooter] = useState("");
  const [compositionDuration, setCompositionDuration] = useState(8);
  const [textSize, setTextSize] = useState(32);
  const [textColor, setTextColor] = useState("#ffffff");
  const [textFont, setTextFont] = useState("Arial");
  const [showAttachmentPicker, setShowAttachmentPicker] = useState(false);
  const [mediaImportTarget, setMediaImportTarget] = useState<"timeline" | "overlay">("timeline");
  const [stagedImportFiles, setStagedImportFiles] = useState<File[]>([]);
  const [mediaImportQueue, setMediaImportQueue] = useState<Array<{id:string;file:File;status:"queued"|"importing"|"done"|"failed"|"cancelled";error?:string}>>([]);
  const [mediaImportQueueBusy, setMediaImportQueueBusy] = useState(false);
  const [mediaImportQueueFinished, setMediaImportQueueFinished] = useState(false);
  const mediaImportCancelRef = useRef(false);
  const [mediaLibraryQuery, setMediaLibraryQuery] = useState("");
  const [mediaLibraryFilter, setMediaLibraryFilter] = useState<"all" | "video" | "image" | "audio" | "favourites">("all");
  const [mediaLibrarySelection, setMediaLibrarySelection] = useState<string[]>([]);
  const [mediaPreviewAssetId, setMediaPreviewAssetId] = useState<string | null>(null);
  const [favouriteMediaIds, setFavouriteMediaIds] = useState<string[]>([]);
  const [muteClip, setMuteClip] = useState(false);
  const [clipGain, setClipGain] = useState(1);
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [exportQuality, setExportQuality] = useState("1080p");
  const [exportFps, setExportFps] = useState("30 FPS");
  const [exportPreset, setExportPreset] = useState("TikTok / Reels / Shorts");
  const [exportBusy, setExportBusy] = useState(false);
  const [publishFlowOpen, setPublishFlowOpen] = useState(false);
  const [masterOutputGain, setMasterOutputGain] = useState(0.9);
  const [exportProgress, setExportProgress] = useState(0);
  const exportAbortController = useRef<AbortController | null>(null);
  const [search, setSearch] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [templateCategory, setTemplateCategory] = useState("All");
  const [selectedTemplate, setSelectedTemplate] = useState<(typeof CREATIVE_TEMPLATES)[number] | null>(null);
  const [aiBrief, setAiBrief] = useState("");
  const [fabricDirectorContext, setFabricDirectorContext] = useState<Record<string, unknown> | null>(null);
  const [aiReply, setAiReply] = useState("I can guide the editor and run a few supported actions. Try “split this clip”, “mute clip”, “add text”, or “change ratio to 16:9”.");
  const [aiContextStatus, setAiContextStatus] = useState("Preparing editor context…");
  const [aiContextSummary, setAiContextSummary] = useState("");
  const [aiFiles, setAiFiles] = useState<File[]>([]);
  const [aiStyle, setAiStyle] = useState("Cinematic");
  const [aiFormat, setAiFormat] = useState("16:9");
  const [aiMode, setAiMode] = useState("create");
  const [aiWorkspaceOpen, setAiWorkspaceOpen] = useState(false);
  const [assistantToolsOpen, setAssistantToolsOpen] = useState(false);
  const [assistantInput, setAssistantInput] = useState("");
  const [assistantBusy, setAssistantBusy] = useState(false);
  const [assistantLauncherPosition, setAssistantLauncherPosition] = useState({ left: 12, top: 120 });
  const [assistantPanelPosition, setAssistantPanelPosition] = useState({ left: 12, top: 100 });
  const assistantDrag = useRef<{ kind: "launcher" | "panel"; pointerId: number; startX: number; startY: number; left: number; top: number; moved: boolean } | null>(null);
  const assistantWasDragged = useRef(false);
  const assistantMessagesRef = useRef<HTMLDivElement>(null);
  const [creativeFabricOpen, setCreativeFabricOpen] = useState(false);
  const [aiWorkflowStage, setAiWorkflowStage] = useState<"idea" | "planning" | "review" | "editing">("idea");
  const [aiChatMessages, setAiChatMessages] = useState<{ role: "user" | "assistant"; text: string }[]>([{ role: "assistant", text: "Hi, I’m your NEXUS creative assistant. Ask me a question, tell me what you’re trying to make, or ask me to improve the edit. I’ll use your current project as context and guide you step by step." }]);
  const [aiPlan, setAiPlan] = useState<null | { title: string; duration: number; scenes: { title: string; visual: string; narration: string; searchTerms: string[]; fallback: string; duration?: number; audioCueType?: string }[]; sourcingNote: string }>(null);
  const [aiAssetChecklist, setAiAssetChecklist] = useState<AIAssetChecklistItem[]>([]);
  const [productionRuns, setProductionRuns] = useState<NexusProductionRun[]>(() => loadProductionRuns());
  const productionPauseRequested = useRef(false);
  const productionExecutorActive = useRef(false);
  const [productionExecutorIdleTick, setProductionExecutorIdleTick] = useState(0);
  const activeProductionRun = productionRuns[0] || null;
  function syncAIProductionPlan(title: string, scenes: {title:string;visual:string;narration?:string;duration?:number}[]) {
    if (!scenes.length) return;
    const run = createProductionRun(title, scenes.map(scene => ({title:scene.title,visual:scene.visual,narration:scene.narration,duration:scene.duration})));
    setProductionRuns(old => [run, ...old.filter(item => item.state !== "awaiting-approval").slice(0, 7)]);
  }
  function importCompletedProductionScenes(run: NexusProductionRun) {
    const readyScenes = run.scenes.filter(scene => scene.state === "succeeded" && scene.outputUrl);
    if (!readyScenes.length) { setStatus("No validated scene outputs are ready to import yet."); return; }
    const alreadyPlaced = new Set(clips.filter(clip => clip.aiScene?.title).map(clip => clip.aiScene!.title));
    const additions: MediaAsset[] = [];
    const newClips: TimelineClip[] = [];
    let cursor = timelineDuration(clips);
    for (const scene of readyScenes) {
      if (alreadyPlaced.has(scene.title)) continue;
      const outputUrl = scene.outputUrl!;
      let parsed: URL;
      try { parsed = new URL(outputUrl); } catch { continue; }
      if (parsed.protocol !== "https:" || parsed.username || parsed.password) continue;
      const mimeType = scene.outputMimeType || (parsed.pathname.toLowerCase().endsWith(".webm") ? "video/webm" : parsed.pathname.toLowerCase().endsWith(".mp4") ? "video/mp4" : parsed.pathname.toLowerCase().endsWith(".mp3") ? "audio/mpeg" : parsed.pathname.toLowerCase().endsWith(".wav") ? "audio/wav" : parsed.pathname.toLowerCase().endsWith(".jpg") || parsed.pathname.toLowerCase().endsWith(".jpeg") ? "image/jpeg" : parsed.pathname.toLowerCase().endsWith(".webp") ? "image/webp" : "image/png");
      const kind: MediaAsset["kind"] = mimeType.startsWith("audio/") ? "audio" : mimeType.startsWith("video/") ? "video" : "image";
      const duration = kind === "image" ? scene.duration : Math.max(1, scene.duration);
      const asset: MediaAsset = { id: uid(), name: scene.title + " · AI generated", kind, duration, mimeType, objectUrl: outputUrl, source: { type: "generated", pageUrl: outputUrl, creator: "NEXUS AI Director", attribution: "Generated scene output" } };
      const clip: TimelineClip = {
        id: uid(), assetId: asset.id, trackId: kind === "audio" ? "audio-1" : "video-1",
        start: cursor, sourceIn: 0, sourceOut: duration, label: scene.title,
        ...(kind !== "audio" ? { aiScene: { productionSceneId: scene.id, title: scene.title, visual: scene.visual, narration: scene.narration || "", sourceType: "generated" as const } } : {})
      };
      additions.push(asset); newClips.push(clip); cursor += duration;
    }
    if (!newClips.length) { setStatus("All ready production scenes are already on the timeline, or their output links are invalid."); return; }
    recordProjectHistory();
    setAssets(old => [...old, ...additions]);
    for (const asset of additions) void saveMediaAsset(asset).catch(() => setDraftSaveStatus("Generated media is on the timeline but could not be backed up locally."));
    applyClipChange([...clips, ...newClips], "Validated AI production scenes imported into the media library and editable timeline.");
    setSelected(newClips[0].id); setPlayhead(newClips[0].start);
    setPage("editor"); setEditorView("workspace");
    setStatus(newClips.length + " completed scene(s) added to the timeline.");
  }
  function approveLatestProductionPlan() {
    const pending = productionRuns.find(run => run.state === "awaiting-approval" && run.title === aiPlan?.title) || productionRuns.find(run => run.state === "awaiting-approval");
    if (pending) {
      try {
        const running = startProductionRun(approveProductionPlan(pending));
        setProductionRuns(old => old.map(run => run.id === pending.id ? running : run));
        setStatus("Production approved. Scene checkpoints are running; outputs are only marked ready after validation or explicit fallback.");
        setAiWorkflowStage("editing");
        void buildAIProjectTimeline(running.id, undefined, running);
        return;
      } catch (error) { setStatus(error instanceof Error ? error.message : "Could not approve the production plan."); return; }
    }
    setAiWorkflowStage("editing");
    void buildAIProjectTimeline();
  }
  function checkpointProductionScene(runId: string | undefined, sceneId: string | undefined, patch: Parameters<typeof updateProductionScene>[2]) {
    if (!runId || !sceneId) return;
    setProductionRuns(old => old.map(run => {
      if (run.id !== runId || run.state !== "running") return run;
      try {
        const currentScene = run.scenes.find(scene => scene.id === sceneId);
        const claimed = (patch.state === "running" || patch.state === "succeeded") && currentScene && (currentScene.state === "pending" || currentScene.state === "queued")
          ? beginProductionScene(run, sceneId)
          : run;
        const updated = updateProductionScene(claimed, sceneId, patch);
        const allFinished = updated.scenes.every(scene => scene.state === "succeeded" || scene.state === "skipped");
        return allFinished ? sendProductionToReview(updated) : updated;
      } catch { return run; }
    }));
  }
  async function retryProductionSceneTask(runId: string, sceneId: string) {
    const run = productionRuns.find(item => item.id === runId);
    const scene = run?.scenes.find(item => item.id === sceneId);
    const plannedScene = scene ? {
      title: scene.title, visual: scene.visual, narration: scene.narration || "",
      searchTerms: scene.visual.toLowerCase().split(/[^a-z0-9]+/).filter(word => word.length > 3).slice(0, 8),
      duration: scene.duration
    } : undefined;
    if (!run || !scene || !plannedScene) { setStatus("This production scene is unavailable for retry."); return; }
    try {
      const retried = startProductionRun(retryProductionScene(run, sceneId));
      setProductionRuns(old => old.map(item => item.id === runId ? retried : item));
      const engine: "image" | "video" = engineAvailability?.engines?.video?.configured ? "video" : "image";
      await generateSceneMedia(plannedScene, engine, { runId, sceneId });
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "This scene could not be retried.");
    }
  }
  function decideProductionSceneReview(runId: string, sceneId: string, decision: "approved" | "changes-requested") {
    const run = productionRuns.find(item => item.id === runId);
    if (!run) return;
    const note = decision === "changes-requested"
      ? (run.scenes.find(scene => scene.id === sceneId)?.reviewNote || "Please improve this scene before final approval.")
      : "";
    try {
      setProductionRuns(old => old.map(item => item.id === runId
        ? reviewProductionScene(item, sceneId, decision, note)
        : item));
      setStatus(decision === "approved" ? "Scene approved in Creative Review." : "Scene sent back for changes. Regenerate it when ready.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not save the scene review.");
    }
  }
  function moveReviewedScene(runId: string, sceneId: string, direction: -1 | 1) {
    const run = productionRuns.find(item => item.id === runId);
    if (!run || run.state !== "review") return;
    const reordered = reorderProductionScene(run, sceneId, direction);
    if (reordered === run) return;
    const visualSceneClips = clips.filter(clip => clip.aiScene && reordered.scenes.some(scene => scene.id === clip.aiScene?.productionSceneId || (!clip.aiScene?.productionSceneId && scene.title === clip.aiScene?.title)) && assets.find(asset => asset.id === clip.assetId)?.kind !== "audio");
    if (visualSceneClips.length) {
      const firstStart = Math.min(...visualSceneClips.map(clip => clip.start));
      let cursor = firstStart;
      const sceneStarts = new Map<string, { oldStart: number; newStart: number }>();
      for (const scene of reordered.scenes) {
        const clip = visualSceneClips.find(item => item.aiScene?.productionSceneId === scene.id) || visualSceneClips.find(item => !item.aiScene?.productionSceneId && item.aiScene?.title === scene.title);
        if (!clip) continue;
        sceneStarts.set(scene.id, { oldStart: clip.start, newStart: cursor });
        cursor += clipDuration(clip);
      }
      const updates = new Map<string, TimelineClip>();
      for (const clip of clips) {
        const linkedScene = clip.aiScene?.productionSceneId
          ? reordered.scenes.find(scene => scene.id === clip.aiScene?.productionSceneId)
          : reordered.scenes.find(scene => scene.title === clip.aiScene?.title);
        const position = linkedScene ? sceneStarts.get(linkedScene.id) : undefined;
        if (position) updates.set(clip.id, { ...clip, start: position.newStart });
      }
      applyClipChange(clips.map(clip => updates.get(clip.id) || clip), "Creative Review reordered the storyboard and its linked visual/audio timeline scenes.");
      setTextLayers(old => old.map(layer => {
        const linkedScene = layer.productionSceneId
          ? reordered.scenes.find(scene => scene.id === layer.productionSceneId)
          : reordered.scenes.find(scene => scene.title === layer.text);
        const position = linkedScene ? sceneStarts.get(linkedScene.id) : undefined;
        return position && Math.abs(layer.start - position.oldStart) < 0.05 ? { ...layer, start: position.newStart } : layer;
      }));
    }
    setProductionRuns(old => old.map(item => item.id === runId ? reordered : item));
    setStatus("Storyboard order updated. Matching scene clips were repositioned on the timeline.");
  }
  function approveProductionDraft(runId: string) {
    try {
      setProductionRuns(old => old.map(run => run.id === runId ? completeProductionRun(run) : run));
      setStatus("Creative Review approved. Your draft is ready for the final export checks.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Approve every completed scene before finishing the draft.");
    }
  }
  function requestProductionPause(runId: string) {
    const run = productionRuns.find(item => item.id === runId);
    if (!run || run.state !== "running") return;
    const hasRemoteSceneInFlight = run.scenes.some(scene => scene.state === "running" && Boolean(scene.jobId));
    if (hasRemoteSceneInFlight) {
      setStatus("A remote scene job is still running. Let it finish before pausing so its result can be checkpointed safely.");
      return;
    }
    if (productionExecutorActive.current) {
      productionPauseRequested.current = true;
      setStatus("Pause requested. NEXUS will finish the current scene and pause at the next safe checkpoint.");
      return;
    }
    try {
      setProductionRuns(old => old.map(item => item.id === runId ? pauseProductionRun(item) : item));
      setStatus("Production paused. Completed scene outputs are preserved.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not pause this production.");
    }
  }
  function resumeProductionExecution(runId: string) {
    const run = productionRuns.find(item => item.id === runId);
    if (!run) return;
    try {
      const queued = resumeProductionRun(run);
      const running = startProductionRun(queued);
      const scenes = run.scenes.map(scene => ({
        title: scene.title,
        visual: scene.visual,
        narration: scene.narration || "",
        searchTerms: scene.visual.toLowerCase().split(/[^a-z0-9]+/).filter(word => word.length > 3).slice(0, 8),
        fallback: "Editable NEXUS scene card retained from the saved production checkpoint",
        duration: scene.duration,
        audioCueType: "cinematic background music"
      }));
      const restoredPlan: NonNullable<typeof aiPlan> = {
        title: run.title,
        duration: scenes.reduce((total, scene) => total + (scene.duration || 0), 0),
        scenes,
        sourcingNote: "Resumed from the saved production checkpoint. Completed scenes are preserved."
      };
      productionPauseRequested.current = false;
      setProductionRuns(old => old.map(item => item.id === runId ? running : item));
      setAiPlan(restoredPlan);
      setAiAssetChecklist(buildAIAssetChecklist(scenes, assets));
      setAiWorkflowStage("editing");
      setAiReply("Resuming from the saved checkpoint. Completed scenes will not be generated again.");
      void buildAIProjectTimeline(runId, restoredPlan, running);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not resume this production.");
    }
  }
  function continueProductionExecution(runId: string) {
    const run = productionRuns.find(item => item.id === runId);
    if (!run || run.state !== "running" || productionExecutorActive.current || productionPauseRequested.current) return;
    if (run.scenes.some(scene => scene.state === "failed" || (scene.state === "running" && scene.jobId))) return;
    if (!run.scenes.some(scene => scene.state === "pending" || scene.state === "queued")) return;
    const scenes = run.scenes.map(scene => ({
      title: scene.title,
      visual: scene.visual,
      narration: scene.narration || "",
      searchTerms: scene.visual.toLowerCase().split(/[^a-z0-9]+/).filter(word => word.length > 3).slice(0, 8),
      fallback: "Editable NEXUS scene card retained from the saved production checkpoint",
      duration: scene.duration,
      audioCueType: "cinematic background music"
    }));
    const restoredPlan: NonNullable<typeof aiPlan> = {
      title: run.title,
      duration: scenes.reduce((total, scene) => total + (scene.duration || 0), 0),
      scenes,
      sourcingNote: "Continuing automatically from the latest saved scene checkpoint."
    };
    void buildAIProjectTimeline(runId, restoredPlan, run);
  }
  useEffect(() => {
    const candidate = productionRuns.find(run =>
      run.state === "running" &&
      !run.scenes.some(scene => scene.state === "failed" || (scene.state === "running" && Boolean(scene.jobId))) &&
      run.scenes.some(scene => scene.state === "pending" || scene.state === "queued")
    );
    if (candidate && !productionExecutorActive.current && !productionPauseRequested.current) {
      continueProductionExecution(candidate.id);
    }
  }, [productionRuns, productionExecutorIdleTick]);
  const [aiLiveAction,setAiLiveAction]=useState<{id:string;tool:string;label:string;detail:string}|null>(null);
  const [aiLiveHistory,setAiLiveHistory]=useState<{id:string;tool:string;label:string;detail:string;state:"working"|"done"|"error"}[]>([]);
  async function beginAILiveAction(tool:string,label:string,detail:string) {
    const id=uid();
    setAiLiveAction({id,tool,label,detail});
    setAiLiveHistory(old=>[...old.slice(-5),{id,tool,label,detail,state:"working"}]);
    setActiveTool(tool);
    setActiveSubtool(tool==="edit"?"select":"");
    setToolPanelOpen(tool!=="edit");
    await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
    return id;
  }
  function finishAILiveAction(id:string,state:"done"|"error"="done",detail?:string) {
    setAiLiveHistory(old=>old.map(item=>item.id===id?{...item,state,detail:detail||item.detail}:item));
    setAiLiveAction(current=>current?.id===id?null:current);
  }

  const [mediaSearchQuery, setMediaSearchQuery] = useState("");
  const [mediaSearchResults, setMediaSearchResults] = useState<SourcedMediaResult[]>([]);
  const [mediaSearchStatus, setMediaSearchStatus] = useState("");
  const [mediaSearchBusy, setMediaSearchBusy] = useState(false);
  const [mediaAnalyses, setMediaAnalyses] = useState<MediaAnalysis[]>([]);
  const [internalTranscripts, setInternalTranscripts] = useState<Record<string, TranscriptSegment[]>>({});
  const [internalSpeechText, setInternalSpeechText] = useState("");
  const [beatMarkers, setBeatMarkers] = useState<{assetId:string;time:number}[]>([]);
  const [beatAnalysisBusy, setBeatAnalysisBusy] = useState(false);
  const [audioSeparationBusy, setAudioSeparationBusy] = useState(false);
  const [analysisBusy, setAnalysisBusy] = useState(false);
  const [engineReport, setEngineReport] = useState<string[]>([]);
  const [generationJobs, setGenerationJobs] = useState<(NexusEngineJob & { sceneTitle: string })[]>(() => loadSavedGenerationJobs());
  const [generationBusy, setGenerationBusy] = useState<string | null>(null);
  const [engineAvailability, setEngineAvailability] = useState<NexusEngineStatus | null>(null);
  const [workerHealth, setWorkerHealth] = useState<NexusWorkerHealth | null>(null);
  const [darkMode, setDarkMode] = useState(true);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("nexus-editor-theme");
    return themes.some(item => item.id === saved) ? saved as typeof themes[number]["id"] : "royal-wine";
  });
  function changeTheme(id: typeof themes[number]["id"]) {
    if (!themes.some(item => item.id === id)) return;
    setTheme(id);
    localStorage.setItem("nexus-editor-theme", id);
  }
  const mediaInput = useRef<HTMLInputElement>(null);
  const audioInput = useRef<HTMLInputElement>(null);
  const filesInput = useRef<HTMLInputElement>(null);
  const projectInput = useRef<HTMLInputElement>(null);
  const timelineScrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const viewport = timelineScrollRef.current;
    if (!viewport) return;
    const updateWidth = () => setTimelineViewportWidth(viewport.clientWidth);
    updateWidth();
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(viewport);
      return () => observer.disconnect();
    }
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, [page, editorView, timelineCollapsed]);
  const timelineScrubPointer = useRef<number | null>(null);
  const timelinePinch = useRef<{distance:number;zoom:number;scrollLeft:number;midpoint:number}|null>(null);
  const timelinePanDrag = useRef<{pointerId:number;startX:number;scrollLeft:number}|null>(null);
  const timelinePanMoved = useRef(false);
  const timelineAutoScrollTarget = useRef<number | null>(null);
  const playheadFromPlayback = useRef(false);
  const timelineZoomAnchor = useRef<{time:number;clientX:number}|null>(null);
  const touchClipDrag = useRef<{id:string;startX:number;startedAt:number;grabOffset:number} | null>(null);
  const trimClipDrag = useRef<{id:string;edge:"start"|"end";startX:number;clip:TimelineClip;allClips:TimelineClip[]} | null>(null);
  const timelineKeyframeDrag = useRef<{clipId:string;currentTime:number;pointerId:number;snapshot:any} | null>(null);
  const timelineKeyframeDragged = useRef(false);
  const timelineLayerDrag = useRef<{kind:"image"|"text";id:string;startX:number;originalStart:number;originalTrackId:string;originalImages:TimelineImageLayer[];originalTexts:TimelineTextLayer[]} | null>(null);
  const previewFrameRef = useRef<HTMLDivElement>(null);
  const previewTransformDrag = useRef<any>(null);
  const previewGesturePointers = useRef<Map<number,{x:number;y:number}>>(new Map());
  const previewMultiGesture = useRef<any>(null);
  const video = useRef<HTMLVideoElement>(null);
  const audioPreview = useRef<HTMLAudioElement>(null);
  const videoAudioPreview = useRef<HTMLAudioElement>(null);
  const precisionPreviewRef = useRef<HTMLVideoElement>(null);
  const previewAudioGraphs = useRef(new WeakMap<HTMLMediaElement, { context: AudioContext; highPass: BiquadFilterNode; lowPass: BiquadFilterNode; compressor: DynamicsCompressorNode; analyser: AnalyserNode; gateBuffer: Float32Array; gain: GainNode; panner: StereoPannerNode; delay: DelayNode; echoSend: GainNode; echoFeedback: GainNode }>());
  const aiWorker = useRef<Worker | null>(null);
  const voiceRecorder = useRef<MediaRecorder | null>(null);
  const voiceStream = useRef<MediaStream | null>(null);
  const voiceChunks = useRef<BlobPart[]>([]);
  const voiceElapsed = useRef(0);
  const voiceTimer = useRef<number | null>(null);
  useEffect(() => {
    const width = window.innerWidth, height = window.innerHeight;
    setAssistantLauncherPosition({ left: Math.max(8, width - 68), top: Math.max(90, height - 88) });
    setAssistantPanelPosition({ left: Math.max(8, width - 344), top: Math.max(64, height - 510) });
  }, []);
  useEffect(() => {
    if (aiWorkspaceOpen) {
      setAssistantLauncherPosition(position => ({ ...position, top: Math.max(8, assistantPanelPosition.top - 62) }));
    } else {
      setAssistantLauncherPosition(position => ({ ...position, top: Math.max(90, window.innerHeight - 88) }));
    }
  }, [aiWorkspaceOpen, assistantPanelPosition.top]);
  useEffect(() => { if (aiWorkspaceOpen && assistantMessagesRef.current) assistantMessagesRef.current.scrollTop = assistantMessagesRef.current.scrollHeight; }, [aiChatMessages, assistantBusy, aiWorkspaceOpen]);
  function beginAssistantDrag(event: ReactPointerEvent<HTMLElement>, kind: "launcher" | "panel") {
    if (kind === "panel" && (event.target as HTMLElement).closest("button,input,textarea")) return;
    const point = kind === "launcher" ? assistantLauncherPosition : assistantPanelPosition;
    assistantDrag.current = { kind, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, left: point.left, top: point.top, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function moveAssistantDrag(event: ReactPointerEvent<HTMLElement>) {
    const drag = assistantDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    if (!drag.moved) return;
    const width = drag.kind === "launcher" ? 56 : Math.min(336, window.innerWidth - 20);
    const height = drag.kind === "launcher" ? 56 : 440;
    const next = { left: Math.max(8, Math.min(window.innerWidth - width - 8, drag.left + dx)), top: Math.max(8, Math.min(window.innerHeight - height - 8, drag.top + dy)) };
    if (drag.kind === "launcher") setAssistantLauncherPosition(next); else setAssistantPanelPosition(next);
  }
  function endAssistantDrag(event: ReactPointerEvent<HTMLElement>) {
    const drag = assistantDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    assistantWasDragged.current = drag.kind === "launcher" && drag.moved;
    assistantDrag.current = null;
  }
  function toggleAssistantWindow() {
    if (assistantWasDragged.current) { assistantWasDragged.current = false; return; }
    setAiWorkspaceOpen(open => !open);
  }
  function sendAssistantMessage() {
    const message = assistantInput.trim();
    if (!message || assistantBusy) return;
    setAssistantInput("");
    setAiChatMessages(old => [...old, { role: "user" as const, text: message }].slice(-40));
    setAssistantBusy(true);
    void runAICommand(message).finally(() => setAssistantBusy(false));
  }
  useEffect(() => () => {
    if (voiceTimer.current !== null) window.clearInterval(voiceTimer.current);
    if (voiceRecorder.current && voiceRecorder.current.state !== "inactive") voiceRecorder.current.stop();
    voiceStream.current?.getTracks().forEach(track => track.stop());
  }, []);
  useEffect(() => {
    try {
      const worker = new Worker(new URL("./editor/ai.worker.ts", import.meta.url), { type: "module" });
      aiWorker.current = worker;
      worker.onmessage = (event: MessageEvent<{ summary: string; toolCount: number; actionCount: number; capabilityCounts: { working: number; guidance: number; planned: number } }>) => {
        const data = event.data;
        setAiContextSummary(data.summary);
        setAiContextStatus(`Background context ready · ${data.toolCount} tools · ${data.actionCount} actions indexed · ${data.capabilityCounts.working} active, ${data.capabilityCounts.guidance} guidance, ${data.capabilityCounts.planned} planned`);
      };
      worker.onerror = () => setAiContextStatus("Creative assistant is temporarily unavailable. You can keep editing.");
    } catch { setAiContextStatus("Background helper unavailable · editor remains usable"); }
    return () => { aiWorker.current?.terminate(); aiWorker.current = null; };
  }, []);
  useEffect(() => { const controller = new AbortController(); getEngineStatus(controller.signal).then(setEngineAvailability).catch(() => setEngineAvailability(null)); checkNexusWorker(controller.signal).then(setWorkerHealth).catch(error => setWorkerHealth({ ok:false, status:"unavailable", message:error instanceof Error ? error.message : "Worker health check failed.", checkedAt:Date.now() })); return () => controller.abort(); }, []);
  useEffect(() => { saveGenerationJobs(generationJobs); }, [generationJobs]);
  useEffect(() => { saveProductionRuns(productionRuns); }, [productionRuns]);
  useEffect(() => {
    if (aiPlan || !activeProductionRun) return;
    const scenes = activeProductionRun.scenes.map(scene => ({
      title: scene.title,
      visual: scene.visual,
      narration: scene.narration || "",
      searchTerms: scene.visual.toLowerCase().split(/[^a-z0-9]+/).filter(word => word.length > 3).slice(0, 8),
      fallback: "Editable NEXUS scene card restored from the saved production checkpoint",
      duration: scene.duration,
      audioCueType: "cinematic background music"
    }));
    setAiPlan({
      title: activeProductionRun.title,
      duration: scenes.reduce((total, scene) => total + (scene.duration || 0), 0),
      scenes,
      sourcingNote: "Restored from this device's saved production checkpoint."
    });
    setAiAssetChecklist(buildAIAssetChecklist(scenes, assets));
  }, [aiPlan, activeProductionRun?.id]);
  useEffect(() => {
    if (!workspaceHasBeenOpened) return;
    const persistSnapshot = () => {
      const snapshot: LocalDraft = {
        version: 4, projectName, clips, textLayers, imageLayers,
        tracks: trackStates.map(track => ({ ...track, ...(trackMix[track.id] || {}) })),
        aspectRatio, assetIds: assets.map(item => item.id), playhead, timelineZoom,
        previewRatio, timelineCollapsed: false, editorView, selectedClipId: selected,
        savedAt: Date.now()
      };
      return writeRecoverableDraft(snapshot);
    };
    const timer = window.setTimeout(() => {
      const saved = persistSnapshot();
      setDraftSaveStatus(saved
        ? "Autosaved · recovery backup kept on this device"
        : "Autosave storage is full · export a project backup");
    }, 250);
    const saveBeforeExit = () => { persistSnapshot(); };
    const saveWhenHidden = () => { if (document.visibilityState === "hidden") persistSnapshot(); };
    window.addEventListener("pagehide", saveBeforeExit);
    document.addEventListener("visibilitychange", saveWhenHidden);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pagehide", saveBeforeExit);
      document.removeEventListener("visibilitychange", saveWhenHidden);
    };
  }, [workspaceHasBeenOpened, projectName, clips, textLayers, imageLayers, trackStates, trackMix, aspectRatio, assets, playhead, timelineZoom, previewRatio, timelineCollapsed, editorView, selected]);
  useEffect(() => {
    const hasWork = clips.length > 0 || textLayers.length > 0 || imageLayers.length > 0 || assets.length > 0;
    if (page !== "editor" || !hasWork) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [page, clips.length, textLayers.length, imageLayers.length, assets.length]);
  useEffect(() => {
    const pending = generationJobs.filter(job => !job.id.startsWith("unavailable-") && (job.state === "queued" || job.state === "running"));
    if (!pending.length) return;
    let active = true;
    const timer = window.setInterval(() => {
      if (!active) return;
      pending.forEach(job => { void refreshGenerationJob(job); });
    }, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, [generationJobs]);
  const selectedClip = clips.find(c => c.id === selected);
  const selectedClipForTools = selectedClip;
  const asset = assets.find(a => a.id === selectedClip?.assetId);
  const visualFilter = (clip?: TimelineClip) => { if (!clip) return "none"; const exposure = clip.exposure ?? 0, temperature = clip.temperature ?? 0, tint = clip.tint ?? 0, highlights = clip.highlights ?? 0, shadows = clip.shadows ?? 0; const brightness = Math.max(.2, Math.min(2.5, (clip.brightness ?? 100) / 100 * Math.pow(2, exposure) * (1 + shadows / 650 - highlights / 900))); const contrast = Math.max(.4, Math.min(2, (clip.contrast ?? 100) / 100 * (1 + highlights / 450 - shadows / 700))); return [filterCss(clip.filter), getCreativeEffectCss(clip.visualEffect), `brightness(${brightness})`, `contrast(${contrast})`, `saturate(${(clip.saturation ?? 100)/100})`, temperature ? `sepia(${Math.abs(temperature)/260})` : "", temperature ? `hue-rotate(${-temperature*.28}deg)` : "", tint ? `hue-rotate(${tint*.32}deg)` : ""].filter(value => Boolean(value) && value !== "none").join(" "); };
  const visibleTextLayer = textLayers.filter(layer => playhead >= layer.start && playhead <= layer.start + layer.duration).sort((a,b)=>b.start-a.start)[0];
  const visibleTextLayers = textLayers.filter(layer => layer.visible !== false && playhead >= layer.start && playhead < layer.start + layer.duration && !trackStates.find(track=>track.id===layer.trackId)?.hidden);
  const duration = useMemo(() => Math.max(timelineDuration(clips), ...imageLayers.map(layer => layer.start + layer.duration), ...textLayers.map(layer => layer.start + layer.duration), 0), [clips, imageLayers, textLayers]);
  const hasExportableContent = clips.length > 0 || imageLayers.some(layer => layer.visible) || textLayers.some(layer => layer.visible !== false);
  const PIXELS_PER_SECOND = timelineZoom;
  const timelineWidth = Math.max(1, (duration + 2) * PIXELS_PER_SECOND);
  const timelineLabelWidth = timelineScrollRef.current?.querySelector<HTMLElement>(".editor-lane-labels")?.getBoundingClientRect().width || 56;
  const timelineLeftPadding = Math.max(0, timelineViewportWidth / 2 - timelineLabelWidth);
  const timelineRightPadding = timelineViewportWidth / 2;
  const timelineContentWidth = timelineLeftPadding + timelineWidth + timelineRightPadding;
  const changeTimelineZoom = (nextZoom:number, anchor?:{time:number;clientX:number}) => {
    const viewport=timelineScrollRef.current;
    if(viewport){
      if(anchor) timelineZoomAnchor.current=anchor;
      else { const rect=viewport.getBoundingClientRect(); const labels=viewport.querySelector<HTMLElement>(".editor-lane-labels"); const labelWidth=labels?.getBoundingClientRect().width||timelineLabelWidth; const clientX=rect.left+viewport.clientWidth/2; timelineZoomAnchor.current={time:(viewport.scrollLeft+viewport.clientWidth/2-labelWidth-timelineLeftPadding)/PIXELS_PER_SECOND,clientX}; }
    }
    setTimelineZoom(Math.max(18, Math.min(120, nextZoom)));
  };
  useEffect(()=>{
    const viewport=timelineScrollRef.current;
    if(!viewport)return;
    const anchor=timelineZoomAnchor.current;
    const rect=viewport.getBoundingClientRect();
    if(anchor){
      const labels=viewport.querySelector<HTMLElement>(".editor-lane-labels"); const labelWidth=labels?.getBoundingClientRect().width||timelineLabelWidth; const target=labelWidth+timelineLeftPadding+anchor.time*PIXELS_PER_SECOND-(anchor.clientX-rect.left);
      const maxScroll=Math.max(0,viewport.scrollWidth-viewport.clientWidth);
      viewport.scrollLeft=Math.max(0,Math.min(maxScroll,target));
    }
    timelineZoomAnchor.current=null;
  },[timelineZoom, timelineLabelWidth, timelineLeftPadding]);
  const activeTimelineClips = clips.filter(clip => playhead >= clip.start && playhead < clip.start + clipDuration(clip)).sort((x,y)=>trackStates.findIndex(track=>track.id===x.trackId)-trackStates.findIndex(track=>track.id===y.trackId)||x.start-y.start);
  const activeVisualClips = activeTimelineClips.filter(clip => assets.some(item => item.id === clip.assetId && item.kind !== "audio") && !trackStates.find(track => track.id === clip.trackId)?.hidden);
  const primaryVideoTrackId = trackStates.find(track => track.kind === "video" && !track.hidden)?.id;
  const selectedPreviewClip = selectedClip && assets.some(item => item.id === selectedClip.assetId && item.kind !== "audio") && !trackStates.find(track => track.id === selectedClip.trackId)?.hidden ? selectedClip : undefined;
  const previewClip = activeVisualClips.filter(clip => clip.trackId === primaryVideoTrackId).slice(-1)[0] || activeVisualClips[0] || selectedPreviewClip || activeTimelineClips.slice(-1)[0];
  const previewAsset = assets.find(item => item.id === previewClip?.assetId);
  const creativePreviewSource = previewAsset?.kind === "image" ? previewAsset.objectUrl : creativePreviewFrame;
  const creativeStableIndex = (name: string, count: number) => {
    if (!count) return 0;
    let hash = 2166136261;
    for (const char of name) { hash ^= char.charCodeAt(0); hash = Math.imul(hash, 16777619); }
    return (hash >>> 0) % count;
  };
  const creativeReferenceFor = (_kind: string, _category: string, index: number, name: string) =>
    creativeThumbnailSource(name, index);
  const creativeReferenceVideoFor = (kind: string, category: string, name: string) => {
    const videos = creativeReferenceVideos[kind + ":" + category] || [];
    return videos.length ? videos[creativeStableIndex(name, videos.length)] : "";
  };
  // CapCut-style filter browser: each filter card gets its own reference photo,
  // selected from the category's Wikimedia thumbnail set. The user's footage remains
  // in the main preview and is never reused as the card artwork.
  const creativeFilterReferenceFor = (category: string, index: number, name: string) =>
    creativeReferenceFor("filter", category, index, name);
  const creativeFilterVideoFor = (category: string, index: number) => {
    const videos = creativeReferenceVideos["filter:" + category] || [];
    return videos.length ? videos[index % videos.length] : "";
  };
  useEffect(() => {
    const kind = activeTool === "filters" ? "filter" : activeTool === "effects" ? "effect" : activeTool === "transitions" ? "transition" : "";
    if (!kind) return;
    const entries = Object.entries(NEXUS_CREATIVE_REFERENCE_QUERIES).filter(([key]) => key.startsWith(kind + ":"));
    if (!entries.length) return;
    const controller = new AbortController();
    Promise.all(entries.map(async ([key, query]) => {
      try {
        const variants = [...new Set([query, query + " photograph", query + " creative commons image"])];
        const batches = await Promise.all(variants.map(term => searchWikimediaCommons(term, controller.signal, 50).catch(() => [])));
        const uniqueImages = new Map<string, string>();
        const uniqueVideos = new Map<string, string>();
        for (const item of batches.flat()) {
          if (item.mediaKind === "image") uniqueImages.set(item.thumbnailUrl, item.thumbnailUrl);
          if (item.mediaKind === "video" && /video\/(webm|mp4)/i.test(item.mimeType)) uniqueVideos.set(item.downloadUrl, item.downloadUrl);
        }
        const images = [...uniqueImages.values()];
        const videos = [...uniqueVideos.values()];
        return [key, { images, videos }] as const;
      } catch { return [key, { images: [] as string[], videos: [] as string[] }] as const; }
    })).then(results => {
      if (controller.signal.aborted) return;
      setCreativeReferenceImages(current => ({ ...current, ...Object.fromEntries(results.map(([key, value]) => [key, value.images])) }));
      setCreativeReferenceVideos(current => ({ ...current, ...Object.fromEntries(results.map(([key, value]) => [key, value.videos])) }));
    });
    return () => controller.abort();
  }, [activeTool, creativeLibraryTab]);
  useEffect(() => {
    if (!previewAsset || previewAsset.kind !== "video" || !previewAsset.objectUrl) { setCreativePreviewFrame(""); return; }
    let cancelled = false;
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    const capture = () => {
      if (cancelled || !video.videoWidth || !video.videoHeight) return;
      try {
        const canvas = document.createElement("canvas");
        const ratio = Math.min(480 / video.videoWidth, 270 / video.videoHeight, 1);
        canvas.width = Math.max(1, Math.round(video.videoWidth * ratio));
        canvas.height = Math.max(1, Math.round(video.videoHeight * ratio));
        const context = canvas.getContext("2d");
        if (!context) return;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        setCreativePreviewFrame(canvas.toDataURL("image/jpeg", 0.82));
      } catch { setCreativePreviewFrame(""); }
    };
    video.onloadeddata = () => {
      if (video.duration > 0.6) {
        try { video.currentTime = Math.min(0.45, video.duration * 0.15); } catch { capture(); }
      } else capture();
    };
    video.onseeked = capture;
    video.onerror = () => { if (!cancelled) setCreativePreviewFrame(""); };
    video.src = previewAsset.objectUrl;
    video.load();
    return () => {
      cancelled = true;
      video.onloadeddata = null;
      video.onseeked = null;
      video.onerror = null;
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [previewAsset?.id, previewAsset?.kind, previewAsset?.objectUrl]);
  // Recreate object URLs when a restored/imported asset still has its File but its
  // temporary browser URL was lost. This keeps the preview and filmstrip usable.
  useEffect(() => {
    const missing = assets.filter(item => !item.objectUrl && item.file);
    if (!missing.length) return;
    const urls = new Map(missing.map(item => [item.id, URL.createObjectURL(item.file!)]));
    setAssets(current => current.map(item => urls.has(item.id) && !item.objectUrl ? { ...item, objectUrl: urls.get(item.id)! } : item));
  }, [assets]);
  const getPreviewLayerMotion = (clip: TimelineClip) => {
    const base={zoom:clip.zoom??100,rotation:clip.rotation??0,offsetX:clip.offsetX??0,offsetY:clip.offsetY??0,opacity:clip.opacity??1};
    const local=Math.max(0,playhead-clip.start);
    const values=evaluateClipKeyframes(base,clip.keyframes||[],local);
    const length=clipDuration(clip),tin=clip.transitionIn?Math.max(0,Math.min(1,local/clip.transitionIn)):1,tout=clip.transitionOut?Math.max(0,Math.min(1,(length-local)/clip.transitionOut)):1;
    const progress=Math.min(tin,tout),style=clip.transitionStyle||"fade";
    return {...values,alpha:style==="fade"?progress:1,blur:style==="blur"?(1-progress)*12:0,slide:style==="slide"?(1-tin)*16-(1-tout)*16:0,zoomBoost:style==="zoom"?(0.82+0.18*tin)*(0.82+0.18*tout):1,wipe:style==="wipe"?progress:1};
  };
  const previewAnimated = useMemo(() => {
    const base = { zoom: previewClip?.zoom ?? 100, rotation: previewClip?.rotation ?? 0, offsetX: previewClip?.offsetX ?? 0, offsetY: previewClip?.offsetY ?? 0, opacity: previewClip?.opacity ?? 1 };
    const localForMotion = previewClip ? Math.max(0,playhead-previewClip.start) : 0;
    const values = evaluateClipKeyframes(base,previewClip?.keyframes||[],localForMotion);
    const local = previewClip ? Math.max(0,playhead-previewClip.start) : 0;
    const length = previewClip ? clipDuration(previewClip) : 0;
    const tin = previewClip?.transitionIn ? Math.max(0,Math.min(1,local/previewClip.transitionIn)) : 1;
    const tout = previewClip?.transitionOut ? Math.max(0,Math.min(1,(length-local)/previewClip.transitionOut)) : 1;
    const transition = Math.min(tin,tout), style=previewClip?.transitionStyle||"fade";
    return { ...values, transitionAlpha:style==="fade"?transition:1, transitionBlur:style==="blur"?(1-transition)*12:0, wipe:style==="wipe"?transition:1, slide:style==="slide"?(1-tin)*16-(1-tout)*16:0, zoomBoost:style==="zoom"?(0.82+0.18*tin)*(0.82+0.18*tout):1 };
  }, [previewClip, playhead]);
  useEffect(() => {
    const viewport = timelineScrollRef.current;
    if (!viewport || timelinePanDrag.current || timelineScrubPointer.current !== null || trimClipDrag.current || touchClipDrag.current || timelineKeyframeDrag.current) return;
    const labels = viewport.querySelector<HTMLElement>(".editor-lane-labels");
    const labelWidth = labels?.getBoundingClientRect().width || timelineLabelWidth;
    // Edge spacers let both project boundaries sit beneath the centred playhead.
    // During playback, let the playhead travel across the viewport first.
    // Once it reaches the right-side follow zone, scroll the timeline underneath it.
    const absolutePlayheadX = labelWidth + timelineLeftPadding + playhead * PIXELS_PER_SECOND;
    const playbackDriven = playheadFromPlayback.current;
    const followX = Math.max(viewport.clientWidth * 0.78, viewport.clientWidth - 56);
    const screenPlayheadX = absolutePlayheadX - viewport.scrollLeft;
    if (playbackDriven && screenPlayheadX <= followX) return;
    const desired = playbackDriven
      ? Math.max(0, absolutePlayheadX - followX)
      : Math.max(0, absolutePlayheadX - viewport.clientWidth / 2);
    const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const nextScroll = Math.min(maxScroll, desired);
    if (Math.abs(nextScroll - viewport.scrollLeft) < 0.75) return;
    timelineAutoScrollTarget.current = nextScroll;
    viewport.scrollLeft = nextScroll;
  }, [playhead, PIXELS_PER_SECOND, timelineLabelWidth, timelineLeftPadding, timelineRightPadding, timelineViewportWidth]);
  useEffect(() => {
    const element = video.current;
    if (!element || previewAsset?.kind !== "video" || !previewClip) return;
    if (playheadFromPlayback.current) { playheadFromPlayback.current = false; return; }
    const seekToPlayhead = () => {
      if (!Number.isFinite(element.duration) || element.readyState < HTMLMediaElement.HAVE_METADATA) return;
      const local = Math.max(0, playhead - previewClip.start);
      const target = Math.min(clipSourceAtTimeline(previewClip, local), Math.max(0, element.duration - 0.04));
      const playbackRate = speedAtSourceProgress(previewClip, (target - previewClip.sourceIn) / Math.max(.001, previewClip.sourceOut - previewClip.sourceIn));
      if (Math.abs(element.playbackRate - playbackRate) > .01) element.playbackRate = playbackRate;
      if (Math.abs(element.currentTime - target) > .12) { try { element.currentTime = target; } catch {} }
    };
    if (element.readyState >= HTMLMediaElement.HAVE_METADATA) seekToPlayhead();
    else element.addEventListener("loadedmetadata", seekToPlayhead, { once: true });
    return () => element.removeEventListener("loadedmetadata", seekToPlayhead);
  }, [playhead, previewClip?.id, previewClip?.sourceIn, previewClip?.sourceOut, previewClip?.speed, previewAsset?.kind, previewAsset?.id, previewAsset?.objectUrl]);
  useEffect(() => {
    const element = videoAudioPreview.current;
    if (!element || previewAsset?.kind !== "video" || !previewClip) return;
    const syncToPlayhead = () => {
      if (!Number.isFinite(element.duration) || element.readyState < HTMLMediaElement.HAVE_METADATA) return;
      const local = Math.max(0, playhead - previewClip.start);
      const target = Math.min(clipSourceAtTimeline(previewClip, local), Math.max(0, element.duration - 0.04));
      const rate = video.current?.playbackRate || speedAtSourceProgress(previewClip, (target - previewClip.sourceIn) / Math.max(.001, previewClip.sourceOut - previewClip.sourceIn));
      if (Math.abs(element.playbackRate - rate) > .01) element.playbackRate = rate;
      if (Math.abs(element.currentTime - target) > .14) { try { element.currentTime = target; } catch {} }
    };
    if (element.readyState >= HTMLMediaElement.HAVE_METADATA) syncToPlayhead();
    else element.addEventListener("loadedmetadata", syncToPlayhead, { once: true });
    return () => element.removeEventListener("loadedmetadata", syncToPlayhead);
  }, [playhead, previewClip?.id, previewClip?.sourceIn, previewClip?.sourceOut, previewClip?.speed, previewAsset?.kind, previewAsset?.id, previewAsset?.objectUrl]);
  useEffect(() => {
    const element = audioPreview.current;
    if (!element || previewAsset?.kind !== "audio" || !previewClip) return;
    if (playheadFromPlayback.current) { playheadFromPlayback.current = false; return; }
    const seekToPlayhead = () => {
      if (!Number.isFinite(element.duration) || element.readyState < HTMLMediaElement.HAVE_METADATA) return;
      const local = Math.max(0, playhead - previewClip.start);
      const target = Math.min(clipSourceAtTimeline(previewClip, local), Math.max(0, element.duration - 0.04));
      const playbackRate = speedAtSourceProgress(previewClip, (target - previewClip.sourceIn) / Math.max(.001, previewClip.sourceOut - previewClip.sourceIn));
      if (Math.abs(element.playbackRate - playbackRate) > .01) element.playbackRate = playbackRate;
      if (Math.abs(element.currentTime - target) > .12) { try { element.currentTime = target; } catch {} }
    };
    if (element.readyState >= HTMLMediaElement.HAVE_METADATA) seekToPlayhead();
    else element.addEventListener("loadedmetadata", seekToPlayhead, { once: true });
    return () => element.removeEventListener("loadedmetadata", seekToPlayhead);
  }, [playhead, previewClip?.id, previewClip?.sourceIn, previewClip?.sourceOut, previewClip?.speed, previewAsset?.kind, previewAsset?.id, previewAsset?.objectUrl]);
  const project = { ...makeProject(projectName), clips, textLayers, imageLayers, tracks: activeTrackStates.map(track=>({...track,...(trackMix[track.id]||{})})), assets: assets.map(({ file, objectUrl, ...a }) => a) };
  useEffect(() => {
    const element = asset?.kind === "audio" ? audioPreview.current : asset?.kind === "video" ? videoAudioPreview.current : null;
    if (!element || !selectedClip) return;
    let graph = previewAudioGraphs.current.get(element);
    if (!graph) {
      try {
        const AudioContextCtor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioContextCtor && asset?.kind === "audio") {
          const context = new AudioContextCtor();
          const source = context.createMediaElementSource(element);
          const highPass = context.createBiquadFilter(); highPass.type = "highpass";
          const lowPass = context.createBiquadFilter(); lowPass.type = "lowpass";
          const compressor = context.createDynamicsCompressor(); compressor.knee.value = 30; compressor.attack.value = .003; compressor.release.value = .25;
          const analyser = context.createAnalyser(); analyser.fftSize = 256;
          const gain = context.createGain();
          const panner = context.createStereoPanner();
          const delay = context.createDelay(1); delay.delayTime.value = 0.28;
          const echoSend = context.createGain(); echoSend.gain.value = 0;
          const echoFeedback = context.createGain(); echoFeedback.gain.value = 0.22;
          const gateBuffer = new Float32Array(analyser.fftSize);
          source.connect(highPass); highPass.connect(lowPass); lowPass.connect(compressor); compressor.connect(analyser); analyser.connect(gain); gain.connect(panner); gain.connect(echoSend); echoSend.connect(delay); delay.connect(panner); delay.connect(echoFeedback); echoFeedback.connect(delay); panner.connect(context.destination);
          graph = { context, highPass, lowPass, compressor, analyser, gateBuffer, gain, panner, delay, echoSend, echoFeedback };
          previewAudioGraphs.current.set(element, graph);
        }
      } catch { graph = undefined; }
    }
    const updateGain = () => {
      const sourceProgress = (element.currentTime - selectedClip.sourceIn) / Math.max(.001, selectedClip.sourceOut - selectedClip.sourceIn);
      const playbackRate = speedAtSourceProgress(selectedClip, sourceProgress);
      if (Math.abs(element.playbackRate - playbackRate) > .01) element.playbackRate = playbackRate;
      const localTime = clipTimelineAtSource(selectedClip, element.currentTime);
      const remaining = Math.max(0, clipDuration(selectedClip) - localTime);
      const fadeIn = selectedClip.fadeIn ? Math.min(1, localTime / selectedClip.fadeIn) : 1;
      const fadeOut = selectedClip.fadeOut ? Math.min(1, remaining / selectedClip.fadeOut) : 1;
      const bus = trackMix[selectedClip.trackId];
      const track = trackStates.find(item => item.id === selectedClip.trackId);
      const anotherBusSoloed = Object.entries(trackMix).some(([id, mix]) => id !== selectedClip.trackId && mix.solo);
      const silenced = selectedClip.muted || muteClip || track?.muted || track?.hidden || bus?.muted || (anotherBusSoloed && !bus?.solo);
      const gateStrength = Math.max(0, Math.min(100, selectedClip.noiseGate ?? 0));
      let gateLevel = 1;
      if (graph) {
        const voiceFx = getVoiceFxSettings(selectedClip.voiceFx);
        graph.highPass.frequency.setTargetAtTime(Math.max(20, Math.min(1200, selectedClip.highPassHz ?? voiceFx.highPassHz)), graph.context.currentTime, .025);
        graph.lowPass.frequency.setTargetAtTime(Math.max(1500, Math.min(20000, selectedClip.lowPassHz ?? voiceFx.lowPassHz)), graph.context.currentTime, .025);
        graph.delay.delayTime.setTargetAtTime(voiceFx.delayTime, graph.context.currentTime, .04);
        graph.echoSend.gain.setTargetAtTime(voiceFx.delayMix, graph.context.currentTime, .04);
        graph.echoFeedback.gain.setTargetAtTime(voiceFx.delayFeedback, graph.context.currentTime, .04);
        const compression = Math.max(0, Math.min(100, selectedClip.compression ?? voiceFx.compression));
        graph.compressor.threshold.setTargetAtTime(compression ? -6 - compression * .24 : 0, graph.context.currentTime, .025);
        graph.compressor.ratio.setTargetAtTime(compression ? 1 + compression * .09 : 1, graph.context.currentTime, .025);
        graph.panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, (bus?.pan ?? 0) + (selectedClip.pan ?? 0))), graph.context.currentTime, .025);
        if (gateStrength > 0) {
          graph.analyser.getFloatTimeDomainData(graph.gateBuffer);
          let energy = 0;
          for (let sample = 0; sample < graph.gateBuffer.length; sample++) energy += graph.gateBuffer[sample] * graph.gateBuffer[sample];
          const rms = Math.sqrt(energy / graph.gateBuffer.length);
          const threshold = .00045 + gateStrength * .00032, floor = .16, knee = Math.max(.00025, threshold * .8);
          if (rms >= threshold + knee) gateLevel = 1;
          else if (rms <= Math.max(0, threshold - knee)) gateLevel = floor;
          else { const position = (rms - (threshold - knee)) / (2 * knee); const eased = position * position * (3 - 2 * position); gateLevel = floor + (1 - floor) * eased; }
        }
      }
      const gain = silenced ? 0 : Math.max(0, Math.min(2, selectedClip.gain ?? clipGain)) * Math.max(0, Math.min(2, bus?.volume ?? 1)) * Math.max(0, Math.min(fadeIn, fadeOut)) * gateLevel;
      if (graph) {
        if (graph.context.state === "suspended") void graph.context.resume().catch(() => undefined);
        graph.gain.gain.setTargetAtTime(gain, graph.context.currentTime, gateStrength > 0 ? .075 : .025);
        element.volume = 1;
      } else applyMediaElementGain(element, gain);
    };
    element.addEventListener("timeupdate", updateGain); updateGain();
    return () => element.removeEventListener("timeupdate", updateGain);
  }, [asset?.kind, selectedClip?.id, selectedClip?.trackId, selectedClip?.gain, selectedClip?.muted, selectedClip?.fadeIn, selectedClip?.fadeOut, selectedClip?.sourceIn, selectedClip?.sourceOut, selectedClip?.highPassHz, selectedClip?.lowPassHz, selectedClip?.compression, selectedClip?.noiseGate, selectedClip?.pan, selectedClip?.voiceFx, clipGain, muteClip, trackMix, trackStates]);
  useEffect(() => {
    aiWorker.current?.postMessage({ type: "context", payload: { projectName, clipCount: clips.length, assetCount: assets.length, selectedClip: selectedClip ? { id: selectedClip.id, label: selectedClip.label, trackId: selectedClip.trackId, start: selectedClip.start, sourceIn: selectedClip.sourceIn, sourceOut: selectedClip.sourceOut } : null, activeTool, activeSubtool, playhead, aspectRatio } });
  }, [projectName, clips, assets.length, selectedClip?.id, selectedClip?.label, selectedClip?.trackId, selectedClip?.start, selectedClip?.sourceIn, selectedClip?.sourceOut, activeTool, activeSubtool, playhead, aspectRatio]);

  function snapTimelineTime(value: number, excludeId?: string) {
    const fps = Math.max(1, Number.parseInt(exportFps, 10) || 30);
    const frameTime = Math.round(Math.max(0, value) * fps) / fps;
    if (!timelineSnapEnabled) return frameTime;
    // Snap consistently across every editable lane, not just neighbouring video clips.
    const clipEdges = clips.filter(item => item.id !== excludeId).flatMap(item => [item.start, item.start + clipDuration(item)]);
    const imageEdges = imageLayers.filter(item => !item.locked).flatMap(item => [item.start, item.start + item.duration]);
    const textEdges = textLayers.filter(item => !item.locked).flatMap(item => [item.start, item.start + item.duration]);
    const candidates = [0, playhead, ...clipEdges, ...imageEdges, ...textEdges];
    const nearest = candidates.reduce((best, point) => Math.abs(point - frameTime) < Math.abs(best - frameTime) ? point : best, frameTime);
    // A time-based threshold stays predictable at every timeline zoom level.
    return Math.max(0, Math.abs(nearest - frameTime) <= Math.max(0.08, 3 / fps) ? nearest : frameTime);
  }
  function alignSelectedOverlays(axis: "left"|"center-x"|"right"|"top"|"center-y"|"bottom") {
    const ids=selectedOverlayIds.length?selectedOverlayIds:[selectedImageLayer?"image:"+selectedImageLayer:selectedTextLayer?"text:"+selectedTextLayer:""];
    const images=imageLayers.filter(item=>ids.includes("image:"+item.id)&&!item.locked&&item.fit!=="cover");
    const texts=textLayers.filter(item=>ids.includes("text:"+item.id)&&!item.locked);
    const entries=[...images.map(item=>({x:item.x??50,y:item.y??50,w:50*(item.scale||1),h:0})),...texts.map(item=>({x:item.x??50,y:item.y??50,w:0,h:item.fontSize/Math.max(1,previewFrameRef.current?.clientHeight||400)*100}))];
    if(!entries.length)return;
    const minX=Math.min(...entries.map(v=>v.x-v.w/2)),maxX=Math.max(...entries.map(v=>v.x+v.w/2));
    const minY=Math.min(...entries.map(v=>v.y-v.h/2)),maxY=Math.max(...entries.map(v=>v.y+v.h/2));
    const targetX=axis==="left"?minX:axis==="right"?maxX:(minX+maxX)/2;
    const targetY=axis==="top"?minY:axis==="bottom"?maxY:(minY+maxY)/2;
    const nextImages=imageLayers.map(item=>{if(!ids.includes("image:"+item.id)||item.locked||item.fit==="cover")return item;const w=50*(item.scale||1);return {...item,x:axis==="left"||axis==="right"||axis==="center-x"?Math.max(0,Math.min(100,targetX+(axis==="left"?w/2:axis==="right"?-w/2:0))):item.x,y:axis==="top"||axis==="bottom"||axis==="center-y"?Math.max(0,Math.min(100,targetY)):item.y};});
    const nextTexts=textLayers.map(item=>{if(!ids.includes("text:"+item.id)||item.locked)return item;return {...item,x:axis==="left"||axis==="right"||axis==="center-x"?Math.max(0,Math.min(100,targetX)):item.x,y:axis==="top"||axis==="bottom"||axis==="center-y"?Math.max(0,Math.min(100,targetY)):item.y};});
    setUndoStack(old=>[...old.slice(-49),captureProjectSnapshot()]);setRedoStack([]);setImageLayers(nextImages);setTextLayers(nextTexts);setStatus("Selected layers aligned. Undo is available.");
  }
  function selectedOverlayEntries(): Array<{ kind: "image"; id: string; layer: TimelineImageLayer } | { kind: "text"; id: string; layer: TimelineTextLayer }> {
    return selectedOverlayIds.flatMap((key): Array<{ kind: "image"; id: string; layer: TimelineImageLayer } | { kind: "text"; id: string; layer: TimelineTextLayer }> => {
      const splitAt = key.indexOf(":");
      const kind = key.slice(0, splitAt);
      const id = key.slice(splitAt + 1);
      if (kind === "image") {
        const layer = imageLayers.find(item => item.id === id);
        return layer ? [{ kind: "image", id, layer }] : [];
      }
      if (kind === "text") {
        const layer = textLayers.find(item => item.id === id);
        return layer ? [{ kind: "text", id, layer }] : [];
      }
      return [];
    });
  }
  function updateSelectedOverlayVisibility() {
    const entries = selectedOverlayEntries();
    if (!entries.length) return;
    const show = entries.some(entry => entry.layer.visible === false);
    recordProjectHistory();
    const imageIds = new Set(entries.filter(entry => entry.kind === "image").map(entry => entry.id));
    const textIds = new Set(entries.filter(entry => entry.kind === "text").map(entry => entry.id));
    setImageLayers(old => old.map(layer => imageIds.has(layer.id) ? { ...layer, visible: show } : layer));
    setTextLayers(old => old.map(layer => textIds.has(layer.id) ? { ...layer, visible: show } : layer));
    setStatus(show ? "Selected overlays shown." : "Selected overlays hidden.");
  }
  function updateSelectedOverlayLock() {
    const entries = selectedOverlayEntries();
    if (!entries.length) return;
    const unlock = entries.some(entry => entry.layer.locked);
    recordProjectHistory();
    const imageIds = new Set(entries.filter(entry => entry.kind === "image").map(entry => entry.id));
    const textIds = new Set(entries.filter(entry => entry.kind === "text").map(entry => entry.id));
    setImageLayers(old => old.map(layer => imageIds.has(layer.id) ? { ...layer, locked: unlock } : layer));
    setTextLayers(old => old.map(layer => textIds.has(layer.id) ? { ...layer, locked: unlock } : layer));
    setStatus(unlock ? "Selected overlays unlocked." : "Selected overlays locked.");
  }
  function deleteSelectedOverlays() {
    const entries = selectedOverlayEntries();
    if (!entries.length) return;
    recordProjectHistory();
    const imageIds = new Set(entries.filter(entry => entry.kind === "image").map(entry => entry.id));
    const textIds = new Set(entries.filter(entry => entry.kind === "text").map(entry => entry.id));
    setImageLayers(old => old.filter(layer => !imageIds.has(layer.id)));
    setTextLayers(old => old.filter(layer => !textIds.has(layer.id)));
    if (selectedImageLayer && imageIds.has(selectedImageLayer)) setSelectedImageLayer(null);
    if (selectedTextLayer && textIds.has(selectedTextLayer)) setSelectedTextLayer(null);
    setSelectedOverlayIds([]);
    setStatus(`Deleted ${entries.length} selected overlay layer${entries.length === 1 ? "" : "s"}. Undo is available.`);
  }
  function captureProjectSnapshot(): EditorHistorySnapshot {
    return { clips: [...clips], imageLayers: [...imageLayers], textLayers: [...textLayers], tracks: [...trackStates] };
  }
  function recordProjectHistory() {
    setUndoStack(old => [...old.slice(-49), captureProjectSnapshot()]);
    setRedoStack([]);
  }
  function applyClipChange(next: TimelineClip[], message: string) {
    recordProjectHistory();
    setClips(next);
    setStatus(message);
  }
  function restoreProjectSnapshot(snapshot: EditorHistorySnapshot) {
    setClips(snapshot.clips);
    setImageLayers(snapshot.imageLayers);
    setTextLayers(snapshot.textLayers);
    setTrackStates(snapshot.tracks);
    setSelected(snapshot.clips.some(c => c.id === selected) ? selected : snapshot.clips[snapshot.clips.length - 1]?.id || null);
    setSelectedImageLayer(snapshot.imageLayers.some(layer => layer.id === selectedImageLayer) ? selectedImageLayer : null);
    setSelectedTextLayer(snapshot.textLayers.some(layer => layer.id === selectedTextLayer) ? selectedTextLayer : null);
  }
  function undoEdit() {
    if (!undoStack.length) { setStatus("Nothing to undo yet."); return; }
    const previous = undoStack[undoStack.length - 1];
    setRedoStack(old => [...old, captureProjectSnapshot()]);
    setUndoStack(old => old.slice(0, -1));
    restoreProjectSnapshot(previous);
    setStatus("Undo complete · project layers restored");
  }
  function redoEdit() {
    if (!redoStack.length) { setStatus("Nothing to redo yet."); return; }
    const next = redoStack[redoStack.length - 1];
    setUndoStack(old => [...old, captureProjectSnapshot()]);
    setRedoStack(old => old.slice(0, -1));
    restoreProjectSnapshot(next);
    setStatus("Redo complete · project layers restored");
  }
  useEffect(() => {
    const onEditorShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      const command = event.ctrlKey || event.metaKey;
      if (!command) {
        const action = getTimelineShortcutAction({
          key: event.key,
          altKey: event.altKey,
          page,
          editorView,
          previewPlaying,
        });
        if (action === "toggle-playback") {
          event.preventDefault();
          document.querySelector<HTMLButtonElement>(".nexus-transport-play")?.click();
          return;
        }
        if (action === "rewind") {
          event.preventDefault();
          document.querySelector<HTMLButtonElement>(".nexus-transport-rewind")?.click();
          return;
        }
        if (action === "split") {
          event.preventDefault();
          document.querySelector<HTMLButtonElement>(".nexus-timeline-split")?.click();
          return;
        }
        if (action === "step-backward" || action === "step-forward") {
          event.preventDefault();
          const frameRate = Math.max(1, Number.parseInt(exportFps, 10) || 30);
          const direction = action === "step-forward" ? 1 : -1;
          setPlayhead(value => Math.max(0, Math.min(duration, value + direction / frameRate)));
          return;
        }
      }
      if (command && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redoEdit(); else undoEdit();
        return;
      }
      if (command && event.key.toLowerCase() === "y") {
        event.preventDefault(); redoEdit(); return;
      }
      if ((event.key === "Delete" || event.key === "Backspace") && page === "editor") {
        if (selectedImageLayer) {
          const layer=imageLayers.find(item=>item.id===selectedImageLayer);
          const track=trackStates.find(item=>item.id===layer?.trackId);
          event.preventDefault();
          if(layer?.locked||track?.locked){setStatus("This overlay or its track is locked. Unlock it before deleting.");return;}
          recordProjectHistory();
          setImageLayers(old => old.filter(layer => layer.id !== selectedImageLayer));
          setSelectedImageLayer(null);
          setStatus("Selected image layer deleted. Use Undo to restore it.");
          return;
        }
        if (selectedTextLayer) {
          const layer=textLayers.find(item=>item.id===selectedTextLayer);
          const track=trackStates.find(item=>item.id===layer?.trackId);
          event.preventDefault();
          if(layer?.locked||track?.locked){setStatus("This text layer or its track is locked. Unlock it before deleting.");return;}
          recordProjectHistory();
          setTextLayers(old => old.filter(layer => layer.id !== selectedTextLayer));
          setSelectedTextLayer(null);
          setStatus("Selected text layer deleted. Use Undo to restore it.");
          return;
        }
        if (selected) {
          event.preventDefault();
          const clip=clips.find(item=>item.id===selected);
          const track=trackStates.find(item=>item.id===clip?.trackId);
          if(track?.locked){setStatus("This track is locked. Unlock it before deleting the selected clip.");return;}
          applyClipChange(clips.filter(clip => clip.id !== selected), "Selected clip deleted. Use Undo to restore it.");
          setSelected(null);
        }
      }
    };
    window.addEventListener("keydown", onEditorShortcut);
    return () => window.removeEventListener("keydown", onEditorShortcut);
  }, [page, editorView, selected, selectedImageLayer, selectedTextLayer, clips, imageLayers, textLayers, trackStates, undoStack, redoStack, previewPlaying, exportFps, duration]);
  async function openNativeMediaPicker(types: string[], fallback: { current: HTMLInputElement | null }) {
    if (!isNativeAndroid()) { fallback.current?.click(); return; }
    try {
      setStatus("Opening Android media picker…");
      const picked = await pickNativeMediaFiles(types);
      stageMediaFiles(picked);
      setEditorView("workspace"); setShowAttachmentPicker(false);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Android could not open the selected media.");
    }
  }
  function stageMediaFiles(files: FileList | File[] | null) {
    if (!files) return;
    const supported = Array.from(files).filter(file => file.type.startsWith("video/") || file.type.startsWith("audio/") || file.type.startsWith("image/") || ["mp4","m4v","mov","webm","mkv","mp3","m4a","wav","ogg","aac","jpg","jpeg","png","webp","gif","bmp","heic","heif"].includes(file.name.split(".").pop()?.toLowerCase() || ""));
    if (!supported.length) { setStatus("Choose a supported photo, video or audio file."); return; }
    setStagedImportFiles(old => {
      const next = [...old];
      for (const file of supported) {
        const duplicate = next.some(item => item.name === file.name && item.size === file.size && item.lastModified === file.lastModified);
        if (!duplicate) next.push(file);
      }
      return next;
    });
    setShowAttachmentPicker(false);
    setStatus(supported.length + " media file(s) ready for review before import.");
  }
  function confirmStagedMediaImport() {
    if (!stagedImportFiles.length || mediaImportQueueBusy) return;
    const selectedFiles = [...stagedImportFiles];
    setStagedImportFiles([]);
    void runMediaImportQueue(selectedFiles, mediaImportTarget);
  }
  async function runMediaImportQueue(files: File[], target: "timeline" | "overlay", retryOnly = false) {
    if (!files.length || mediaImportQueueBusy) return;
    mediaImportCancelRef.current = false;
    setMediaImportQueueBusy(true);
    setMediaImportQueueFinished(false);
    const initial = files.map((file,index) => ({ id: [file.name,file.size,file.lastModified,index].join("-"), file, status: "queued" as const }));
    setMediaImportQueue(initial);
    const failures: string[] = [];
    for (let index = 0; index < files.length; index++) {
      if (mediaImportCancelRef.current) {
        setMediaImportQueue(old => old.map(item => item.status === "queued" ? { ...item, status: "cancelled" } : item));
        break;
      }
      const file = files[index];
      const id = [file.name,file.size,file.lastModified,index].join("-");
      setMediaImportQueue(old => old.map(item => item.id === id ? { ...item, status: "importing", error: undefined } : item));
      try {
        await importMedia([file], target);
        setMediaImportQueue(old => old.map(item => item.id === id ? { ...item, status: "done", error: undefined } : item));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Import failed unexpectedly.";
        failures.push(file.name);
        setMediaImportQueue(old => old.map(item => item.id === id ? { ...item, status: "failed", error: message } : item));
      }
    }
    setMediaImportQueueBusy(false);
    setMediaImportQueueFinished(true);
    const doneCount = files.length - failures.length - (mediaImportCancelRef.current ? 1 : 0);
    setStatus(mediaImportCancelRef.current ? "Import queue paused. Completed files are kept; queued files can be retried." : failures.length ? "Imported " + doneCount + " file(s). " + failures.length + " failed and can be retried." : "All " + files.length + " media file(s) imported successfully.");
  }
  function cancelMediaImportQueue() {
    mediaImportCancelRef.current = true;
    setMediaImportQueue(old => old.map(item => item.status === "queued" ? { ...item, status: "cancelled" } : item));
  }
  function retryFailedMediaImports() {
    const failed = mediaImportQueue.filter(item => item.status === "failed" || item.status === "cancelled").map(item => item.file);
    if (failed.length) void runMediaImportQueue(failed, mediaImportTarget, true);
  }
  async function importMedia(files: FileList | File[] | null, targetOverride?: "timeline" | "overlay") {
    if (!files) return;
    const remaining = [...pendingProjectAssets];
    const picked = Array.from(files).filter(file => file.type.startsWith("video/") || file.type.startsWith("audio/") || file.type.startsWith("image/") || ["mp4","m4v","mov","webm","mkv","mp3","m4a","wav","ogg","aac","jpg","jpeg","png","webp","gif","bmp","heic","heif"].includes(file.name.split(".").pop()?.toLowerCase() || ""));
    if (!picked.length) { setStatus("Choose a supported photo, video or audio file."); return; }
    const unreadableDurationNames: string[] = [];
    const added: MediaAsset[] = await Promise.all(picked.map(async file => {
      const extension = file.name.split(".").pop()?.toLowerCase() || "";
      const kind = file.type.startsWith("video/") || ["mp4","m4v","mov","webm","mkv"].includes(extension) ? "video" : file.type.startsWith("audio/") || ["mp3","m4a","wav","ogg","aac"].includes(extension) ? "audio" : "image";
      const matchIndex = remaining.findIndex(item => item.name === file.name && item.kind === kind);
      const saved = matchIndex >= 0 ? remaining.splice(matchIndex, 1)[0] : undefined;
      const inferredMime: Record<string,string> = { mp4:"video/mp4", m4v:"video/mp4", mov:"video/quicktime", webm:"video/webm", mkv:"video/x-matroska", mp3:"audio/mpeg", m4a:"audio/mp4", wav:"audio/wav", ogg:"audio/ogg", aac:"audio/aac", jpg:"image/jpeg", jpeg:"image/jpeg", png:"image/png", webp:"image/webp", gif:"image/gif", bmp:"image/bmp", heic:"image/heic", heif:"image/heif" };
      const normalizedFile = (!file.type || file.type === "application/octet-stream") && inferredMime[extension]
        ? new File([file], file.name, { type: inferredMime[extension], lastModified: file.lastModified })
        : file;
      const probedDuration = saved?.duration || (kind === "image" ? 5 : await readImportedMediaDuration(normalizedFile, kind));
      if (probedDuration === null) unreadableDurationNames.push(file.name);
      const duration = probedDuration ?? 5;
      return { ...(saved || {}), id: saved?.id || uid(), name: normalizedFile.name, kind, duration, mimeType: normalizedFile.type, file: normalizedFile, objectUrl: URL.createObjectURL(normalizedFile) } as MediaAsset;
    }));
    setPendingProjectAssets(remaining);
    // Keep original media bytes in IndexedDB so a reload can restore the project.
    void Promise.all(added.map(item => saveMediaAsset(item))).then(() => {
      setDraftSaveStatus("Media saved on this device · project recovery ready");
    }).catch(() => {
      setDraftSaveStatus("Media imported for this session · device storage could not save a backup");
    });
    setAssets(old => [...old.filter(existing => !added.some(item => item.id === existing.id)), ...added]);
    const overlayMode = (targetOverride || mediaImportTarget) === "overlay";
    const freshAssets = added.filter(item => !pendingProjectAssets.some(saved => saved.id === item.id));
    const overlayImageLayers: TimelineImageLayer[] = overlayMode
      ? freshAssets.filter(item => item.kind === "image").map(item => ({
          id: uid(), assetId: item.id, trackId: "image-1", start: Math.max(0, playhead),
          duration: Math.max(0.5, item.duration || 5), x: 50, y: 50, scale: 1,
          rotation: 0, opacity: 1, visible: true, locked: false, fit: "contain"
        }))
      : [];
    let visualStart = timelineDuration(clips);
    const nextClips: TimelineClip[] = freshAssets
      .filter(item => !(overlayMode && item.kind === "image"))
      .map(item => {
        let trackId = item.kind === "audio" ? "audio-1" : overlayMode ? "overlay-1" : "video-1";
        let start = overlayMode && item.kind === "video" ? Math.max(0, playhead) : visualStart;
        if (item.kind === "audio") {
          trackId = "audio-1";
          start = Math.max(0, playhead);
        } else if (!overlayMode) {
          visualStart += Math.max(0.5, item.duration || 5);
        }
        return { id: uid(), assetId: item.id, trackId, start, sourceIn: 0, sourceOut: Math.max(0.5, item.duration || 5), label: item.name, gain: 1, muted: false, fadeIn: 0, fadeOut: 0, speed: 1 };
      });
    if (nextClips.length || overlayImageLayers.length) {
      setUndoStack(old => [...old.slice(-49), captureProjectSnapshot()]);
      setRedoStack([]);
      if (nextClips.length) setClips(old => [...old, ...nextClips]);
      if (overlayImageLayers.length) setImageLayers(old => [...old, ...overlayImageLayers]);
      const focus = [...nextClips].reverse().find(clip => freshAssets.find(item => item.id === clip.assetId)?.kind === "video") || nextClips[nextClips.length - 1];
      if (focus) { setSelected(focus.id); setPlayhead(focus.start); }
      if (overlayImageLayers.length) {
        const layer = overlayImageLayers[overlayImageLayers.length - 1];
        setSelectedImageLayer(layer.id);
        setSelectedTextLayer(null);
        setPlayhead(layer.start);
      } else if (overlayMode && focus) {
        setSelectedImageLayer(null);
        setSelectedTextLayer(null);
      }
      if (overlayMode) {
        setActiveTool("overlay");
        setActiveSubtool("Position");
        setTimelineCollapsed(false);
      }
    } else if (pendingProjectAssets.length) {
      const relinkedClip = clips.find(clip => added.some(item => item.id === clip.assetId));
      if (relinkedClip) { setSelected(relinkedClip.id); setPlayhead(relinkedClip.start); }
    }
    const lastImage = [...added].reverse().find(item => item.kind === "image");
    if (lastImage) setSelectedImageAssetId(lastImage.id);
    if (unreadableDurationNames.length) {
      setStatus("Imported with a 5-second placeholder for unreadable duration: " + unreadableDurationNames.join(", ") + ". If preview stays blank, try H.264 MP4, WebM, MP3 or WAV.");
    }
    setPage("editor"); setEditorView("workspace"); setShowAttachmentPicker(false); setMediaImportTarget("timeline");
    if (pendingProjectAssets.length) {
      const linked = added.filter(item => pendingProjectAssets.some(saved => saved.id === item.id)).length;
      setStatus(remaining.length ? linked + " project media file(s) relinked · " + remaining.length + " still needed" : "All project media relinked and placed on the timeline.");
    } else setStatus(overlayMode ? added.length + " media file(s) imported as editable overlay layer(s)." : added.length + " media file(s) imported and added to the timeline.");
  }
  function addSelectedLibraryAssets() {
    const chosen = assets.filter(item => mediaLibrarySelection.includes(item.id));
    if (!chosen.length) return;
    let visualStart = timelineDuration(clips);
    const additions: TimelineClip[] = chosen.map(item => {
      let trackId = item.kind === "audio" ? "audio-1" : "video-1";
      let start = visualStart;
      if (item.kind === "audio") {
        start = Math.max(0, playhead);
      } else {
        visualStart += Math.max(0.5, item.duration || 5);
      }
      return { id: uid(), assetId: item.id, trackId, start, sourceIn: 0, sourceOut: Math.max(0.5, item.duration || 5), label: item.name, gain: 1, muted: false, fadeIn: 0, fadeOut: 0, speed: 1 };
    });
    applyClipChange([...clips, ...additions], chosen.length + " selected media asset(s) added to the timeline.");
    const first = additions[0];
    if (first) { setSelected(first.id); setPlayhead(first.start); }
    setMediaLibrarySelection([]);
    setEditorView("workspace");
  }
  async function extractSelectedVideoAudio() {
    if (extractingAudio) return;
    if (!selectedClip || !asset || asset.kind !== "video" || !asset.file) {
      setStatus("Select an imported video clip with its original file available before extracting audio.");
      return;
    }
    const sourceStart = Math.max(0, selectedClip.sourceIn);
    const sourceEnd = Math.min(asset.duration || selectedClip.sourceOut, selectedClip.sourceOut);
    if (!(sourceEnd > sourceStart)) { setStatus("The selected video clip has no valid audio range to extract."); return; }
    setExtractingAudio(true);
    setStatus(isNativeAndroid() ? "Extracting audio with Android MediaExtractor…" : "Extracting audio with browser media capture…");
    try {
      const extracted = isNativeAndroid() ? await extractAudioNative(asset.file, sourceStart, sourceEnd) : await extractAudioTrackFromVideo(asset.file, sourceStart, sourceEnd);
      const objectUrl = URL.createObjectURL(extracted);
      const created: MediaAsset = { id: uid(), name: asset.name.replace(/\\.[^.]+$/, "") + (extracted.type === "audio/mp4" ? "-audio-extract.m4a" : "-audio-extract.webm"), kind: "audio", duration: sourceEnd - sourceStart, mimeType: extracted.type || "audio/webm", file: extracted, objectUrl, source: { type: "personal", attribution: "Audio extracted from " + asset.name } };
      setAssets(old => [...old, created]);
      void saveMediaAsset(created).catch(() => setDraftSaveStatus("Extracted audio is available in this session but could not be backed up on this device."));
      const trackId = "audio-1";
      const clip: TimelineClip = { id: uid(), assetId: created.id, trackId, start: selectedClip.start, sourceIn: 0, sourceOut: created.duration, label: created.name, gain: 1, muted: false, fadeIn: 0, fadeOut: 0, speed: 1 };
      applyClipChange([...clips, clip], "Audio extracted and added beneath the selected video clip.");
      setSelected(clip.id); setPlayhead(clip.start); setActiveTool("audio"); setActiveSubtool("mixer");
      setStatus("Audio extracted and added to the timeline. It starts with the selected video segment; adjust its speed if the video clip uses a speed ramp.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Audio extraction failed. The original video and project remain unchanged.");
    } finally { setExtractingAudio(false); }
  }
  async function addDownloadedAudio(file: File, source: { pageUrl: string; creator: string; license: string; licenseUrl: string; attribution: string }) {
    const objectUrl = URL.createObjectURL(file);
    const created: MediaAsset = { id: uid(), name: file.name, kind: "audio", duration: 0, mimeType: file.type || "audio/mpeg", file, objectUrl, source: { type: "commons", ...source } };
    setAssets(old => [...old, created]);
    const probe = document.createElement("audio");
    probe.preload = "metadata"; probe.src = objectUrl;
    const mediaDuration = await new Promise<number>(resolve => {
      const timer = window.setTimeout(() => resolve(0), 10000);
      probe.onloadedmetadata = () => { window.clearTimeout(timer); resolve(Number.isFinite(probe.duration) ? probe.duration : 0); };
      probe.onerror = () => { window.clearTimeout(timer); resolve(0); };
    });
    const finalAsset = { ...created, duration: mediaDuration || 5 };
    setAssets(old => old.map(item => item.id === created.id ? finalAsset : item));
    void saveMediaAsset(finalAsset).catch(() => setDraftSaveStatus("Downloaded audio is available in this session but could not be backed up on this device."));
    const trackId = "audio-1";
    const clip: TimelineClip = { id: uid(), assetId: created.id, trackId, start: Math.max(0, playhead), sourceIn: 0, sourceOut: finalAsset.duration, label: created.name, gain: 1, muted: false, fadeIn: 0, fadeOut: 0, speed: 1 };
    applyClipChange([...clips, clip], "Licensed audio downloaded and added to your timeline.");
    setSelected(clip.id); setPlayhead(clip.start); setPage("editor"); setEditorView("workspace"); setActiveTool("audio"); setActiveSubtool("sounds");
    if (audioPreview.current) audioPreview.current.src = objectUrl;
  }
  const NEXUS_COMMONS_AUDIO = [
    { name:"12 Mornings", file:"Audionautix-com-ccby-12mornings.mp3", category:"Chill", duration:"2:33" },
    { name:"2 Above Zero", file:"Audionautix-com-ccby-2abovezero.mp3", category:"Ambient", duration:"3:28" },
    { name:"90 Seconds of Funk", file:"Audionautix-com-ccby-90secondsoffunk.mp3", category:"Funk", duration:"1:32" },
    { name:"Acoustic Blues", file:"Audionautix-com-ccby-acousticblues.mp3", category:"Acoustic", duration:"2:33" },
    { name:"Acoustic Meditation", file:"Audionautix-com-ccby-acousticmeditation2.mp3", category:"Calm", duration:"3:15" },
    { name:"Acoustic Rock", file:"Audionautix-com-ccby-acousticrock.mp3", category:"Rock", duration:"2:47" },
    { name:"Act Three", file:"Audionautix-com-ccby-actthree.mp3", category:"Cinematic", duration:"3:26" },
    { name:"A Darker Heart", file:"Audionautix-com-ccby-adarkerheart.mp3", category:"Cinematic", duration:"4:32" },
    { name:"Algorithm", file:"Audionautix-com-ccby-algorithm.mp3", category:"Electronic", duration:"3:46" },
    { name:"Atlantis", file:"Audionautix-com-ccby-atlantis.mp3", category:"Ambient", duration:"1:54" }
  ] as const;
  async function previewCommonsLibraryAudio(track: typeof NEXUS_COMMONS_AUDIO[number]) {
    const player = new Audio("https://commons.wikimedia.org/wiki/Special:Redirect/file/" + track.file);
    player.preload = "none";
    try { await player.play(); setStatus("Previewing " + track.name + " · Jason Shaw / Audionautix · CC BY 3.0"); }
    catch { setStatus("Audio preview could not start. Try Add to timeline to load the track."); }
  }
  async function addCommonsLibraryAudio(track: typeof NEXUS_COMMONS_AUDIO[number]) {
    try {
      setStatus("Loading " + track.name + "…");
      const pageUrl = "https://commons.wikimedia.org/wiki/File:" + track.file;
      const url = "https://commons.wikimedia.org/wiki/Special:Redirect/file/" + track.file;
      const response = await fetch(url, { mode:"cors" });
      if (!response.ok) throw new Error("The audio source is temporarily unavailable.");
      const blob = await response.blob();
      if (!blob.size || !blob.type.startsWith("audio/")) throw new Error("The audio file could not be verified.");
      const file = new File([blob], track.file, { type: blob.type || "audio/mpeg" });
      await addDownloadedAudio(file, {
        pageUrl, creator:"Jason Shaw (Audionautix)",
        license:"Creative Commons Attribution 3.0 (CC BY 3.0)",
        licenseUrl:"https://creativecommons.org/licenses/by/3.0/",
        attribution:"Music: " + track.name + " by Jason Shaw / Audionautix, licensed under CC BY 3.0."
      });
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not add this library track.");
    }
  }
  async function previewGeneratedAudio(preset: AudioPreset) {
    try {
      setAudioGenerating("preview:" + preset.name);
      const blob = await generateNexusAudio(preset);
      if (generatedAudioPreviewUrl.current) URL.revokeObjectURL(generatedAudioPreviewUrl.current);
      const url = URL.createObjectURL(blob); generatedAudioPreviewUrl.current = url;
      const player = generatedAudioElement.current || new Audio();
      generatedAudioElement.current = player; player.pause(); player.src = url; player.currentTime = 0;
      await player.play();
      setStatus("Previewing original NEXUS sound: " + preset.name);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not generate this audio preview."); }
    finally { setAudioGenerating(null); }
  }
  async function addGeneratedAudio(preset: AudioPreset) {
    try {
      setAudioGenerating(preset.name);
      const blob = await generateNexusAudio(preset);
      const safeName = preset.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const file = new File([blob], "nexus-" + safeName + ".wav", { type: "audio/wav" });
      const objectUrl = URL.createObjectURL(file);
      const created: MediaAsset = { id: uid(), name: file.name, kind: "audio", duration: preset.duration, mimeType: "audio/wav", file, objectUrl, source: { type: "generated", attribution: "Original audio synthesised by NEXUS Studio" } };
      const trackId = "audio-1";
      const clip: TimelineClip = { id: uid(), assetId: created.id, trackId, start: Math.max(0, playhead), sourceIn: 0, sourceOut: preset.duration, label: preset.name, gain: 1, muted: false, fadeIn: .08, fadeOut: .2, speed: 1 };
      setAssets(old => [...old, created]); applyClipChange([...clips, clip], "Original NEXUS audio added to the timeline: " + preset.name);
      setSelected(clip.id); setPlayhead(clip.start); setPage("editor"); setEditorView("workspace"); setActiveTool("audio"); setActiveSubtool("mixer");
      setStatus(preset.kind === "music" ? "Original generated music bed added. Duplicate it to cover a longer edit." : "Original generated sound effect added to the audio timeline.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Audio generation failed. You can still import licensed audio files."); }
    finally { setAudioGenerating(null); }
  }
  function add(a: MediaAsset) {
    const audioTrackId = "audio-1";
    const c: TimelineClip = { id: uid(), assetId: a.id, trackId: a.kind === "audio" ? audioTrackId : "video-1", start: a.kind === "audio" ? playhead : timelineDuration(clips), sourceIn: 0, sourceOut: a.duration || 5, label: a.name, gain: 1, muted: false, fadeIn: 0, fadeOut: 0, speed: 1 };
    applyClipChange([...clips, c], "Added to timeline"); setSelected(c.id); setPlayhead(c.start);
    if (a.kind === "video" && video.current) video.current.src = a.objectUrl!;
    if (a.kind === "audio" && audioPreview.current) audioPreview.current.src = a.objectUrl!;
    setPage("editor"); setEditorView("workspace");
  }
  function trimSelectedAtPlayhead() {
    if (!selectedClip) return;
    const trimmed = trimClipAtPlayhead(selectedClip, playhead);
    if (!trimmed) { setStatus("Move the playhead inside the selected clip before trimming its end."); return; }
    applyClipChange(clips.map(c => c.id === selectedClip.id ? trimmed : c), "Trim applied to selected clip. Undo is available.");
  }
  function trimSelectedStartAtPlayhead() {
    if (!selectedClip) return;
    const fps = Math.max(1, Number.parseInt(exportFps, 10) || 30);
    const frame = 1 / fps;
    const offset = playhead - selectedClip.start;
    const length = clipDuration(selectedClip);
    if (offset < frame || offset >= length - frame) {
      setStatus("Place the playhead at least one frame inside the selected clip to trim its start.");
      return;
    }
    const sourcePoint = clipSourceAtTimeline(selectedClip, offset);
    if (sourcePoint <= selectedClip.sourceIn + 0.001 || sourcePoint >= selectedClip.sourceOut - 0.001) {
      setStatus("The start trim must leave at least one frame of media.");
      return;
    }
    const trimmed = selectedClip.reverse
      ? { ...selectedClip, start: playhead, sourceOut: sourcePoint }
      : { ...selectedClip, start: playhead, sourceIn: sourcePoint };
    applyClipChange(clips.map(item => item.id === selectedClip.id ? trimmed : item), "Clip start trimmed to the playhead. Undo is available.");
    setPlayhead(trimmed.start);
  }
  function applyPrecisionTrim() {
    if (!selectedClip || !precisionTrim || precisionTrim.clipId !== selectedClip.id) return;
    const fps = Math.max(1, Number.parseInt(exportFps, 10) || 30);
    const frame = 1 / fps;
    const length = clipDuration(selectedClip);
    const startOffset = Math.max(0, Math.min(precisionTrim.startOffset, length - frame));
    const endOffset = Math.max(startOffset + frame, Math.min(length, precisionTrim.endOffset));
    const sourceAtStart = clipSourceAtTimeline(selectedClip, startOffset);
    const sourceAtEnd = clipSourceAtTimeline(selectedClip, endOffset);
    const sourceIn = selectedClip.reverse ? sourceAtEnd : sourceAtStart;
    const sourceOut = selectedClip.reverse ? sourceAtStart : sourceAtEnd;
    if (sourceOut <= sourceIn + 0.001) { setStatus("Choose a valid range of at least one frame."); return; }
    const next = { ...selectedClip, start: selectedClip.start + startOffset, sourceIn, sourceOut };
    applyClipChange(clips.map(item => item.id === selectedClip.id ? next : item), "Precision trim applied at frame accuracy.");
    setPlayhead(next.start);
    setPrecisionTrim(null);
  }
  function nudgeSelectedClip(delta: number) {
    if (!selectedClip) return;
    const moved = moveClip(clips, selectedClip.id, delta);
    applyClipChange(moved, "Selected clip moved " + (delta < 0 ? "earlier" : "later") + " on the timeline.");
  }
  function addImageLayer() {
    const source = assets.find(item => item.id === selectedImageAssetId && item.kind === "image");
    if (!source) { setStatus("Choose an imported image first."); return; }
    recordProjectHistory();
    const layer: TimelineImageLayer = { id: uid(), assetId: source.id, trackId: "image-1", start: playhead, duration: 5, x: 50, y: 50, scale: 1, rotation: 0, opacity: 1, visible: true, locked: false, fit: "contain" };
    setImageLayers(old => [...old, layer]); setSelectedImageLayer(layer.id); setStatus(source.name + " added as an independent image/sticker layer.");
  }
  function overlayStackPosition(id: string) {
    const overlayImages = imageLayers.filter(layer => layer.fit !== "cover");
    const ordered = [
      ...overlayImages.map((layer, index) => ({ id: layer.id, order: layer.stackOrder ?? index })),
      ...textLayers.map((layer, index) => ({ id: layer.id, order: layer.stackOrder ?? overlayImages.length + index }))
    ].sort((a, b) => a.order - b.order);
    return { index: ordered.findIndex(layer => layer.id === id), count: ordered.length };
  }
  function reorderSelectedOverlayLayer(kind: "image" | "text", direction: -1 | 1) {
    const id = kind === "image" ? selectedImageLayer : selectedTextLayer;
    if (!id) return;
    const image = imageLayers.find(layer => layer.id === id);
    const text = textLayers.find(layer => layer.id === id);
    if ((kind === "image" && (!image || image.locked)) || (kind === "text" && (!text || text.locked))) return;
    // Cover-fit images are background plates, not ordinary overlays.
    // Keep them out of the shared image/text stack so controls match preview/export.
    const overlayImages = imageLayers.filter(layer => layer.fit !== "cover");
    const ordered = [
      ...overlayImages.map((layer, index) => ({ id: layer.id, order: layer.stackOrder ?? index })),
      ...textLayers.map((layer, index) => ({ id: layer.id, order: layer.stackOrder ?? overlayImages.length + index }))
    ].sort((a, b) => a.order - b.order);
    const current = ordered.findIndex(item => item.id === id);
    const target = current + direction;
    if (current < 0 || target < 0 || target >= ordered.length) return;
    [ordered[current], ordered[target]] = [ordered[target], ordered[current]];
    recordProjectHistory();
    const orders = new Map(ordered.map((entry, index) => [entry.id, index]));
    setImageLayers(old => old.map(layer => layer.fit === "cover" ? layer : ({ ...layer, stackOrder: orders.get(layer.id) ?? 0 })));
    setTextLayers(old => old.map(layer => ({ ...layer, stackOrder: orders.get(layer.id) ?? 0 })));
    setStatus(direction < 0 ? "Layer moved one level backward." : "Layer moved one level forward.");
  }
  function reorderOverlayLayerByDrop(kind: "image" | "text", id: string, targetId: string) {
    if (id === targetId) return;
    const overlayImages = imageLayers.filter(layer => layer.fit !== "cover");
    const ordered = [...overlayImages.map((layer, index) => ({ id: layer.id, kind: "image" as const, order: layer.stackOrder ?? index })), ...textLayers.map((layer, index) => ({ id: layer.id, kind: "text" as const, order: layer.stackOrder ?? overlayImages.length + index }))].sort((a, b) => a.order - b.order);
    const sourceKey = kind + ":" + id, targetKey = ordered.find(item => item.id === targetId)?.kind + ":" + targetId;
    const selectedKeys = selectedOverlayIds.length > 1 && selectedOverlayIds.includes(sourceKey) ? new Set(selectedOverlayIds) : new Set([sourceKey]);
    const moving = ordered.filter(item => selectedKeys.has(item.kind + ":" + item.id));
    if (!moving.length || moving.some(item => item.kind === "image" ? imageLayers.find(layer => layer.id === item.id)?.locked : textLayers.find(layer => layer.id === item.id)?.locked)) return;
    const remaining = ordered.filter(item => !selectedKeys.has(item.kind + ":" + item.id));
    const targetIndex = remaining.findIndex(item => item.kind + ":" + item.id === targetKey);
    if (targetIndex < 0) return;
    remaining.splice(targetIndex, 0, ...moving);
    recordProjectHistory();
    const orders = new Map(remaining.map((entry, index) => [entry.id, index]));
    setImageLayers(old => old.map(layer => layer.fit === "cover" ? layer : ({ ...layer, stackOrder: orders.get(layer.id) ?? 0 })));
    setTextLayers(old => old.map(layer => ({ ...layer, stackOrder: orders.get(layer.id) ?? 0 })));
    setStatus(moving.length > 1 ? "Selected layers moved together. Preview and export order updated." : "Layer order updated. Preview and export use this same stack.");
  }
  function moveOverlayLayersToFolder(kind: "image" | "text", id: string, groupId: string, groupName: string) {
    const sourceKey = kind + ":" + id;
    const selectedKeys = selectedOverlayIds.length > 1 && selectedOverlayIds.includes(sourceKey) ? new Set(selectedOverlayIds) : new Set([sourceKey]);
    const moving = selectedOverlayEntries().filter(entry => selectedKeys.has(entry.kind + ":" + entry.id));
    if (!moving.length) {
      const layer = kind === "image" ? imageLayers.find(item => item.id === id) : textLayers.find(item => item.id === id);
      if (layer) moving.push(kind === "image" ? { kind: "image", id, layer: layer as TimelineImageLayer } : { kind: "text", id, layer: layer as TimelineTextLayer });
    }
    if (!moving.length || moving.some(entry => entry.layer.locked)) { setStatus("Locked layers cannot be moved into a folder."); return; }
    const imageIds = new Set(moving.filter(entry => entry.kind === "image").map(entry => entry.id));
    const textIds = new Set(moving.filter(entry => entry.kind === "text").map(entry => entry.id));
    recordProjectHistory();
    setImageLayers(old => old.map(layer => imageIds.has(layer.id) ? { ...layer, groupId, groupName } : layer));
    setTextLayers(old => old.map(layer => textIds.has(layer.id) ? { ...layer, groupId, groupName } : layer));
    setStatus(moving.length + " layer" + (moving.length === 1 ? "" : "s") + " moved into " + groupName + ".");
  }
  function moveOverlayLayersOutOfFolders(kind: "image" | "text", id: string) {
    const sourceKey = kind + ":" + id;
    const selectedKeys = selectedOverlayIds.length > 1 && selectedOverlayIds.includes(sourceKey) ? new Set(selectedOverlayIds) : new Set([sourceKey]);
    const moving = selectedOverlayEntries().filter(entry => selectedKeys.has(entry.kind + ":" + entry.id) && (entry.layer as any).groupId);
    if (!moving.length) {
      const layer = kind === "image" ? imageLayers.find(item => item.id === id) : textLayers.find(item => item.id === id);
      if (layer && (layer as any).groupId) moving.push(kind === "image" ? { kind: "image", id, layer: layer as TimelineImageLayer } : { kind: "text", id, layer: layer as TimelineTextLayer });
    }
    if (!moving.length) return;
    if (moving.some(entry => entry.layer.locked)) { setStatus("Locked layers cannot be moved out of a folder."); return; }
    const imageIds = new Set(moving.filter(entry => entry.kind === "image").map(entry => entry.id));
    const textIds = new Set(moving.filter(entry => entry.kind === "text").map(entry => entry.id));
    recordProjectHistory();
    setImageLayers(old => old.map(layer => imageIds.has(layer.id) ? (({ groupId, groupName, ...rest }) => rest)(layer as any) : layer));
    setTextLayers(old => old.map(layer => textIds.has(layer.id) ? (({ groupId, groupName, ...rest }) => rest)(layer as any) : layer));
    setStatus(moving.length + " layer" + (moving.length === 1 ? "" : "s") + " moved out of its folder.");
  }
  function renameOverlayFolder(groupId: string, currentName: string) {
    const nextName = window.prompt("Rename folder", currentName)?.trim();
    if (!nextName || nextName === currentName) return;
    const imageHas = imageLayers.some(layer => layer.groupId === groupId);
    const textHas = textLayers.some(layer => layer.groupId === groupId);
    if (!imageHas && !textHas) return;
    recordProjectHistory();
    setImageLayers(old => old.map(layer => layer.groupId === groupId ? { ...layer, groupName: nextName } : layer));
    setTextLayers(old => old.map(layer => layer.groupId === groupId ? { ...layer, groupName: nextName } : layer));
    setStatus("Folder renamed to " + nextName + ". Undo is available.");
  }
  function groupSelectedOverlays() {
    const entries = selectedOverlayEntries();
    if (entries.length < 2) { setStatus("Select at least two overlay layers to create a folder."); return; }
    const groupId = uid(), groupName = "Folder " + (new Set([...imageLayers, ...textLayers].map(layer => (layer as any).groupId).filter(Boolean)).size + 1);
    const imageIds = new Set(entries.filter(entry => entry.kind === "image").map(entry => entry.id));
    const textIds = new Set(entries.filter(entry => entry.kind === "text").map(entry => entry.id));
    recordProjectHistory();
    setImageLayers(old => old.map(layer => imageIds.has(layer.id) ? { ...layer, groupId, groupName } : layer));
    setTextLayers(old => old.map(layer => textIds.has(layer.id) ? { ...layer, groupId, groupName } : layer));
    setStatus(groupName + " created with " + entries.length + " layers.");
  }
  function ungroupSelectedOverlays() {
    const entries = selectedOverlayEntries();
    const imageIds = new Set(entries.filter(entry => entry.kind === "image").map(entry => entry.id));
    const textIds = new Set(entries.filter(entry => entry.kind === "text").map(entry => entry.id));
    if (!entries.some(entry => (entry.layer as any).groupId)) return;
    recordProjectHistory();
    setImageLayers(old => old.map(layer => imageIds.has(layer.id) ? (({ groupId, groupName, ...rest }) => rest)(layer as any) : layer));
    setTextLayers(old => old.map(layer => textIds.has(layer.id) ? (({ groupId, groupName, ...rest }) => rest)(layer as any) : layer));
    setStatus("Selected layers removed from their folders.");
  }
  function reorderSelectedImageLayer(direction: -1 | 1) { reorderSelectedOverlayLayer("image", direction); }
  function moveSelectedOverlayStackPosition(kind: "image" | "text", position: "front" | "back") {
    const id = kind === "image" ? selectedImageLayer : selectedTextLayer;
    if (!id) return;
    const image = imageLayers.find(layer => layer.id === id);
    const text = textLayers.find(layer => layer.id === id);
    if ((kind === "image" && (!image || image.locked)) || (kind === "text" && (!text || text.locked))) return;
    // Cover-fit images are background plates, not ordinary overlays.
    // Keep them out of the shared image/text stack so controls match preview/export.
    const overlayImages = imageLayers.filter(layer => layer.fit !== "cover");
    const ordered = [
      ...overlayImages.map((layer, index) => ({ id: layer.id, order: layer.stackOrder ?? index })),
      ...textLayers.map((layer, index) => ({ id: layer.id, order: layer.stackOrder ?? overlayImages.length + index }))
    ].sort((a, b) => a.order - b.order);
    const current = ordered.findIndex(item => item.id === id);
    if (current < 0) return;
    const [item] = ordered.splice(current, 1);
    ordered.splice(position === "front" ? ordered.length : 0, 0, item);
    recordProjectHistory();
    const orders = new Map(ordered.map((entry, index) => [entry.id, index]));
    setImageLayers(old => old.map(layer => layer.fit === "cover" ? layer : ({ ...layer, stackOrder: orders.get(layer.id) ?? 0 })));
    setTextLayers(old => old.map(layer => ({ ...layer, stackOrder: orders.get(layer.id) ?? 0 })));
    setStatus(position === "front" ? "Layer brought above all overlays." : "Layer sent behind all overlays.");
  }
  function setSelectedImageLayerStackPosition(position: "front" | "back") { moveSelectedOverlayStackPosition("image", position); }
  function setSelectedTextLayerStackPosition(position: "front" | "back") { moveSelectedOverlayStackPosition("text", position); }
  function updateSelectedImageLayer(patch: Partial<TimelineImageLayer>) {
    if (!selectedImageLayer) return;
    // Position/scale/rotation/opacity sliders update continuously; discrete layer
    // operations must always create a history entry so Undo restores visibility,
    // lock state, fit mode, timing and track changes as well.
    if (Object.keys(patch).some(key => !["x","y","scale","rotation","opacity"].includes(key))) recordProjectHistory();
    setImageLayers(old => old.map(layer => layer.id === selectedImageLayer ? { ...layer, ...patch } : layer));
  }
  async function generateImageIntoProject(prompt: string, sceneTitle: string, targetLayerId?: string, targetClipId?: string, historyClips?: TimelineClip[]) {
    const targetLayer = targetLayerId ? imageLayers.find(layer => layer.id === targetLayerId) : undefined;
    if (targetLayerId && (!targetLayer || targetLayer.locked)) throw new Error("The selected image layer is missing or locked.");
    const generated = await generateNexusWorkerImage(prompt);
    const response = await fetch(generated.image);
    const blob = await response.blob();
    if (!blob.type.startsWith("image/") || blob.size > 10 * 1024 * 1024) throw new Error("The generated image is invalid or larger than the editor's 10 MB import limit.");
    const extension = blob.type.includes("webp") ? "webp" : blob.type.includes("jpeg") ? "jpg" : "png";
    const file = new File([blob], (sceneTitle || "NEXUS generated image").replace(/[^a-z0-9-_ ]/gi, "").slice(0, 70) + "." + extension, { type: blob.type });
    const objectUrl = URL.createObjectURL(file);
    const created: MediaAsset = {
      id: uid(), name: file.name, kind: "image", duration: 5, mimeType: file.type, file, objectUrl,
      source: { type: "generated", pageUrl: "nexus-generated:" + Date.now(), creator: "NEXUS AI" }
    };
    if (targetLayer) {
      recordProjectHistory();
      setAssets(old => [...old, created]);
      void saveMediaAsset(created).catch(() => setDraftSaveStatus("Generated image is available in this session but could not be backed up on this device."));
      setImageLayers(old => old.map(layer => layer.id === targetLayer.id ? { ...layer, assetId: created.id, generationPrompt: prompt, generationJobId: "cloudflare-sync" } : layer));
      setSelectedImageLayer(targetLayer.id);
      setAiReply("Generated image imported and replaced the selected layer. Its timing, position, scale, opacity and stacking settings were preserved.");
      return created;
    }
    if (targetClipId) {
      setUndoStack(old => [...old.slice(-49), { ...captureProjectSnapshot(), clips: historyClips || clips }]);
      setRedoStack([]);
      setAssets(old => [...old, created]);
      void saveMediaAsset(created).catch(() => setDraftSaveStatus("Generated image is available in this session but could not be backed up on this device."));
      setClips(old => old.map(clip => clip.id === targetClipId ? { ...clip, assetId: created.id, sourceIn: 0, sourceOut: Math.max(0.5, clip.sourceOut), label: sceneTitle + " · AI generated", aiScene: clip.aiScene ? { ...clip.aiScene, sourceType: "generated" } : undefined } : clip));
      setSelected(targetClipId);
      setAiReply("Generated image imported and automatically replaced its matching storyboard placeholder.");
      return created;
    }
    setAssets(old => [...old, created]);
    void saveMediaAsset(created).catch(() => setDraftSaveStatus("Generated image is available in this session but could not be backed up on this device."));
    const isBackground = /background|backdrop|wallpaper/i.test(sceneTitle + " " + prompt);
    if (isBackground) {
      recordProjectHistory();
      const background: TimelineImageLayer = {
        id: uid(), assetId: created.id, trackId: "image-1", start: Math.max(0, playhead),
        duration: Math.max(5, selectedClip ? selectedClip.start + clipDuration(selectedClip) - playhead : duration - playhead),
        x: 50, y: 50, scale: 1, rotation: 0, opacity: 1, visible: true, locked: false, fit: "cover",
        generationPrompt: prompt, generationJobId: "cloudflare-sync"
      };
      setImageLayers(old => [...old, background]);
      setSelectedImageLayer(background.id);
      setAiReply("Generated background imported into the media library and added as a full-frame image layer. You can adjust it on the Images & Stickers track.");
    } else {
      const clip: TimelineClip = { id: uid(), assetId: created.id, trackId: "video-1", start: Math.max(0, playhead), sourceIn: 0, sourceOut: 5, label: created.name, gain: 1, muted: false };
      applyClipChange([...clips, clip], "Generated image imported and added to the timeline.");
      setSelected(clip.id); setPlayhead(clip.start);
      setAiReply("Generated image imported into your media library and added to the timeline.");
    }
    return created;
  }
  async function regenerateSelectedImageLayer() {
    const layer = imageLayers.find(item => item.id === selectedImageLayer);
    if (!layer) { setAiReply("Select an image or background layer first."); return; }
    if (layer.locked) { setAiReply("Unlock this image layer before replacing it."); return; }
    const source = assets.find(item => item.id === layer.assetId);
    const prompt = aiBrief.trim() || ("Create a fresh visual replacement for the project image layer " + (source?.name || "selected image") + ". Preserve its role and composition in " + projectName + ". No text, captions, logos or watermarks.");
    setGenerationBusy("image:replace:" + layer.id);
    setAiReply("Generating a replacement image with the connected NEXUS image model…");
    try {
      await generateImageIntoProject(prompt, "Project background · Replace " + layer.id, layer.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Image generation worker unavailable.";
      setAiReply(message + " The selected image layer was not changed.");
    } finally { setGenerationBusy(null); }
  }
  function addGraphicLayer(value: string, color = "#ffffff", backgroundColor = "transparent") { const layer: TimelineTextLayer = { id: uid(), trackId: "text-1", start: playhead, duration: 5, text: value, color, fontSize: 64, fontFamily: "Arial", x: 50, y: 50, backgroundColor, padding: 12, align: "center", shadow: true }; recordProjectHistory(); setTextLayers(old => [...old, layer]); setSelectedTextLayer(layer.id); setOverlayText(value); setTextColor(color); setTextSize(64); setActiveTool("text"); setStatus("Graphic or sticker layer added to the timeline."); }

  function addVectorSticker(label: string, category: string, keywords = "", icon = "✨") {
    const safe = (value: string) => value.replace(/[&<>"]/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[char] || char));
    const safeIcon = safe(icon);
    const lower = (label + " " + keywords + " " + category).toLowerCase();
    const palette = /nature|flower|leaf|ocean|sun|moon|rainbow/.test(lower) ? ["#8BE3C1","#1F8D83"] :
      /love|heart|romance/.test(lower) ? ["#FF8BA7","#B52D67"] :
      /creator|camera|video|music|audio/.test(lower) ? ["#9A8BFF","#5541B7"] :
      /celebration|party|gift|award|trophy/.test(lower) ? ["#FFD36E","#E46B4E"] :
      /social|arrow|check|plus|minus/.test(lower) ? ["#7ED8F5","#247FA5"] :
      ["#F6B66C","#B94E75"];
    const [a,b] = palette;
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs><radialGradient id="g"><stop stop-color="'+a+'" stop-opacity=".36"/><stop offset="1" stop-color="'+b+'" stop-opacity="0"/></radialGradient><filter id="s" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="12" stdDeviation="12" flood-color="#111827" flood-opacity=".3"/></filter></defs><circle cx="256" cy="256" r="220" fill="url(#g)"/><text x="256" y="330" text-anchor="middle" font-family="Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif" font-size="270" filter="url(#s)">'+safeIcon+'</text></svg>';
    const file = new File([svg], "nexus-sticker-" + label.toLowerCase().replace(/[^a-z0-9]+/g,"-") + ".svg", { type: "image/svg+xml" });
    const objectUrl = URL.createObjectURL(file);
    const asset: MediaAsset = { id: uid(), name: file.name, kind: "image", duration: 5, mimeType: "image/svg+xml", file, objectUrl, source: { type: "generated", creator: "Original NEXUS vector sticker", attribution: "Created in NEXUS Editor" } };
    const layer: TimelineImageLayer = { id: uid(), assetId: asset.id, trackId: "image-1", start: playhead, duration: 5, x: 50, y: 50, scale: 0.42, rotation: 0, opacity: 1, visible: true, locked: false, fit: "contain" };
    recordProjectHistory();
    setAssets(old => [...old, asset]);
    setImageLayers(old => [...old, layer]);
    setSelectedImageLayer(layer.id);
    setSelectedTextLayer(null);
    setActiveTool("stickers");
    setStatus("Original vector sticker added as an editable image layer: " + label + ".");
  }
  async function processSelectedStill(mode: "remove-background" | "colour-erase") {
    const layer = selectedImageLayer ? imageLayers.find(item => item.id === selectedImageLayer) : undefined;
    const clip = selectedClip;
    const source = assets.find(item => item.id === (layer?.assetId || clip?.assetId));
    if (!source || source.kind !== "image" || !source.file) {
      setStatus("Select an imported still image layer or image clip first. AI removal and Colour Eraser work on still images; use Chroma Key for video.");
      return;
    }
    setBackgroundBusy(true);
    setBackgroundProgress(mode === "remove-background" ? "Loading local subject-removal model…" : "Processing colour mask…");
    try {
      const output = mode === "remove-background"
        ? await removeImageBackground(source.file, progress => setBackgroundProgress(progress.status + (progress.progress ? " · " + Math.round(progress.progress) + "%" : "")))
        : await eraseImageColour(source.file, eraserColor, eraserTolerance, eraserSoftness);
      const objectUrl = URL.createObjectURL(output);
      const processed: MediaAsset = { id: uid(), name: output.name, kind: "image", duration: source.duration || 5, mimeType: output.type, file: output, objectUrl, source: { type: "generated", pageUrl: "nexus-local-image-processing:", creator: "NEXUS local image tools" } };
      recordProjectHistory();
      setAssets(old => [...old, processed]);
      if (layer) {
        setImageLayers(old => old.map(item => item.id === layer.id ? { ...item, assetId: processed.id } : item));
        setSelectedImageLayer(layer.id);
      } else if (clip) {
        setClips(old => old.map(item => item.id === clip.id ? { ...item, assetId: processed.id, label: output.name, sourceIn: 0, sourceOut: Math.max(.5, source.duration || 5) } : item));
        setSelected(clip.id);
      }
      setStatus(mode === "remove-background" ? "AI background removed locally. The transparent PNG replaced the selected image and is ready for a new background." : "Colour Eraser applied. Matching pixels are transparent in the new PNG.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Image processing could not finish.");
    } finally {
      setBackgroundBusy(false);
      setBackgroundProgress("");
    }
  }
  function applyObjectEraserResult(output: File) {
    const layer = selectedImageLayer ? imageLayers.find(item => item.id === selectedImageLayer) : undefined;
    const clip = selectedClip;
    const source = assets.find(item => item.id === (layer?.assetId || clip?.assetId));
    if (!source || source.kind !== "image") { setStatus("Select a still image before using Object Eraser."); return; }
    const processed: MediaAsset = { id: uid(), name: output.name, kind: "image", duration: source.duration || 5, mimeType: output.type, file: output, objectUrl: URL.createObjectURL(output), source: { type: "generated", pageUrl: "nexus-local-object-eraser:", creator: "NEXUS Object Eraser" } };
    recordProjectHistory();
    setAssets(old => [...old, processed]);
    if (layer) {
      setImageLayers(old => old.map(item => item.id === layer.id ? { ...item, assetId: processed.id } : item));
      setSelectedImageLayer(layer.id);
    } else if (clip) {
      setClips(old => old.map(item => item.id === clip.id ? { ...item, assetId: processed.id, label: output.name, sourceIn: 0, sourceOut: Math.max(.5, source.duration || 5) } : item));
      setSelected(clip.id);
    }
    setStatus("Object Eraser applied. The reconstructed still replaced the selected image.");
  }
  function applyLiveCleanupResult(output: File) {
    const clip = selectedClip;
    const source = assets.find(item => item.id === clip?.assetId);
    if (!clip || !source || source.kind !== "video") { setStatus("Select the recorded video clip before applying cleanup."); return; }
    const processed: MediaAsset = { id: uid(), name: output.name, kind: "video", duration: source.duration || clipDuration(clip), mimeType: output.type, file: output, objectUrl: URL.createObjectURL(output), source: { type: "generated", pageUrl: "nexus-post-live-cleanup:", creator: "NEXUS Live Footage Cleanup" } };
    recordProjectHistory();
    setAssets(old => [...old, processed]);
    setClips(old => old.map(item => item.id === clip.id ? { ...item, assetId: processed.id, label: output.name, sourceIn: 0, sourceOut: processed.duration } : item));
    setSelected(clip.id);
    setStatus("Cleaned recording replaced the selected clip. Original footage remains in the media library.");
  }
  function applyVideoObjectEraserResult(output: File) {
    const clip = selectedClip;
    const source = assets.find(item => item.id === clip?.assetId);
    if (!clip || !source || source.kind !== "video") { setStatus("Select a video clip on the timeline before applying Video Object Removal."); return; }
    const processed: MediaAsset = { id: uid(), name: output.name, kind: "video", duration: source.duration || clipDuration(clip), mimeType: output.type, file: output, objectUrl: URL.createObjectURL(output), source: { type: "generated", pageUrl: "nexus-ai-video-object-removal:", creator: "NEXUS Video Object Eraser" } };
    recordProjectHistory();
    setAssets(old => [...old, processed]);
    setClips(old => old.map(item => item.id === clip.id ? { ...item, assetId: processed.id, label: output.name, sourceIn: 0, sourceOut: processed.duration } : item));
    setSelected(clip.id);
    setStatus("AI-repaired video added to the selected timeline clip. Review the result before exporting.");
  }
  async function addBackgroundPreset(name: string, css: string) {
    try {
      const file = await createBackgroundFile(name, css);
      const objectUrl = URL.createObjectURL(file);
      const created: MediaAsset = { id: uid(), name: file.name, kind: "image", duration: Math.max(5, duration), mimeType: file.type, file, objectUrl, source: { type: "generated", pageUrl: "nexus-background-preset:", creator: "NEXUS background studio" } };
      const layer: TimelineImageLayer = { id: uid(), assetId: created.id, trackId: "image-1", start: 0, duration: Math.max(5, duration), x: 50, y: 50, scale: 1, rotation: 0, opacity: 1, visible: true, locked: false, fit: "cover" };
      recordProjectHistory();
      setAssets(old => [...old, created]);
      setImageLayers(old => [...old, layer]);
      setSelectedImageLayer(layer.id);
      setStatus(name + " background added beneath the timeline footage as an editable full-frame layer.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not create the background."); }
  }

  function addApostleQuotePoster() {
    const quote = compositionBody.trim();
    if (!quote) { setStatus("Enter the quote text before creating the poster."); return; }
    const layers = createApostleQuotePosterLayers({ quote, attribution: compositionFooter.trim() || "Apostle Richman Daniel", start: playhead, duration: compositionDuration, makeId: uid });
    recordProjectHistory();
    setTextLayers(old => [...old, ...layers]);
    const main = layers.find(layer => layer.text === quote.slice(0, 700)) || layers[0];
    setSelectedTextLayer(main.id); setActiveTool("text"); setActiveSubtool("quote-poster");
    setStatus("Apostle Richman Daniel quote poster added as editable text layers. Add a photo or background to finish the design.");
  }
  function addTextCompositionLayout() {
    const bodyText = compositionBody.trim();
    if (!bodyText) { setStatus("Enter the main text before creating a composition."); return; }
    const layers = buildTextCompositionLayers({ heading: compositionHeading, body: bodyText, footer: compositionFooter, start: playhead, duration: compositionDuration, makeId: uid });
    const body = layers.find(layer => layer.text === bodyText.slice(0, 700)) || layers[0];
    recordProjectHistory();
    setTextLayers(old => [...old, ...layers]);
    setSelectedTextLayer(body.id);
    setActiveTool("text");
    setActiveSubtool("composition");
    setStatus("Text composition added as editable timeline layers. Add a background image or shape to complete the design.");
  }
  function addTextLayer(preset: "standard" | "title" | "lower-third" | "subtitle" = "standard", initialText?: string) {
    const styles = { standard: {fontSize:textSize,color:textColor,fontFamily:textFont,x:50,y:50,align:"center" as const,backgroundColor:"transparent",padding:8,shadow:true,animation:"fade" as const}, title:{fontSize:76,color:"#ffffff",fontFamily:"Arial",x:50,y:38,align:"center" as const,backgroundColor:"transparent",padding:12,shadow:true,animation:"pop" as const}, "lower-third":{fontSize:38,color:"#ffffff",fontFamily:"Arial",x:50,y:78,align:"left" as const,backgroundColor:"#111827",padding:18,shadow:true,animation:"fade" as const}, subtitle:{fontSize:34,color:"#ffffff",fontFamily:"Arial",x:50,y:84,align:"center" as const,backgroundColor:"#111827",padding:10,shadow:true,animation:"fade" as const} };
    const style=styles[preset]; const layer: TimelineTextLayer = { id: uid(), trackId: "text-1", start: playhead, duration: 5, text: initialText ?? (overlayText || "Enter text"), ...style };
    recordProjectHistory();
    setTextLayers(old => [...old, layer]); setSelectedTextLayer(layer.id); setActiveTool("text"); setActiveSubtool("EditText"); setStatus(preset+" text layer added to the timeline.");
  }
  function addCaptionsFromInternalSpeech() {
    const available = Object.entries(internalTranscripts).filter(([, segments]) => segments.some(segment => segment.text.trim()));
    if (!available.length) { setStatus("Run project media analysis first. Speech insights are generated quietly by the internal media engines."); return; }
    const chosenClip = selectedClip && available.find(([assetId]) => selectedClip.assetId === assetId) ? selectedClip : null;
    const sourceEntries = chosenClip ? available.filter(([assetId]) => assetId === chosenClip.assetId) : available;
    const overlayTrack = trackStates.find(track => track.kind === "overlay" && !track.locked)?.id || "text-1";
    const additions: TimelineTextLayer[] = [];
    for (const [assetId, segments] of sourceEntries) {
      const matchingClips = clips.filter(clip => clip.assetId === assetId);
      const targets = chosenClip ? [chosenClip] : matchingClips;
      for (const clip of targets) {
        for (const segment of segments.slice(0, 160)) {
          const sourceStart = Math.max(segment.start, clip.sourceIn || 0);
          const sourceEnd = Math.min(segment.end > segment.start ? segment.end : segment.start + 2.2, clip.sourceOut ?? Infinity);
          if (!segment.text.trim() || sourceEnd <= sourceStart) continue;
          const start = clip.start + (sourceStart - (clip.sourceIn || 0)) / (clip.speed || 1);
          const end = clip.start + (sourceEnd - (clip.sourceIn || 0)) / (clip.speed || 1);
          additions.push({ id: uid(), trackId: overlayTrack, start: Math.max(0, start), duration: Math.max(0.8, Math.min(8, end - start)), text: segment.text.trim(), fontSize: 32, color: "#ffffff", fontFamily: "Arial", x: 50, y: 84, align: "center", backgroundColor: "rgba(0,0,0,0.68)", padding: 10, shadow: true, animation: "fade" });
        }
      }
    }
    if (!additions.length) { setStatus("No timestamped speech segments overlap the selected timeline media. Try analysing the source again."); return; }
    recordProjectHistory();
    setTextLayers(old => [...old, ...additions]);
    setSelectedTextLayer(additions[0].id);
    setActiveTool("text");
    setStatus("Created " + additions.length + " editable caption layers from internal speech insights. Review their timing and wording before export.");
  }
  function duplicateSelectedText() { const source=textLayers.find(layer=>layer.id===selectedTextLayer); if(!source)return; const copy={...source,id:uid(),start:source.start+source.duration}; recordProjectHistory(); setTextLayers(old=>[...old,copy]);setSelectedTextLayer(copy.id);setStatus("Text layer duplicated."); }
  function reorderSelectedText(direction: -1 | 1) { reorderSelectedOverlayLayer("text", direction); }
  function toggleSelectedTextVisibility() {
    const layer = textLayers.find(item => item.id === selectedTextLayer);
    if (!layer) return;
    updateSelectedText({ visible: layer.visible === false });
    setStatus(layer.visible === false ? "Text layer shown." : "Text layer hidden.");
  }
  function duplicateSelectedTextLayer() {
    const source = textLayers.find(layer => layer.id === selectedTextLayer);
    if (!source) return;
    const copy = { ...source, id: uid(), start: source.start + .25, locked: false };
    recordProjectHistory();
    setTextLayers(old => [...old, copy]); setSelectedTextLayer(copy.id);
    setStatus("Text layer duplicated.");
  }
  function updateSelectedText(patch: Partial<TimelineTextLayer>) {
    if (!selectedTextLayer) return;
    if (Object.keys(patch).some(key => !["x","y","fontSize","opacity","rotation"].includes(key))) recordProjectHistory();
    setTextLayers(old => old.map(layer => layer.id === selectedTextLayer ? { ...layer, ...patch } : layer));
  }
  function updateSelectedClip(patch: Partial<TimelineClip>) {
    const targetClip = selectedClip || previewClip;
    if (!targetClip) { setStatus("Add a video or image clip to the timeline before applying this control."); return; }
    if (!selectedClip) setSelected(targetClip.id);
    applyClipChange(clips.map(clip => clip.id === targetClip.id ? { ...clip, ...patch } : clip), "Clip settings updated.");
  }
  function setClipMotionProperty(property: ClipKeyframeProperty, value: number) {
    const target = selectedClip || previewClip;
    if (!target) return;
    const localTime = Math.max(0,Math.min(clipDuration(target),playhead-target.start));
    const current = getPreviewLayerMotion(target);
    const values = { ...current, [property]: value };
    const frames = upsertClipPropertyKeyframe(target.keyframes||[],values,localTime,[property]);
    applyClipChange(clips.map(clip=>clip.id===target.id?{...clip,[property]:value,keyframes:frames}:clip),property+" keyframe updated.");
  }
  function toggleMotionPropertyKeyframe(property: ClipKeyframeProperty) {
    const target = selectedClip || previewClip;
    if (!target) return;
    const localTime = Math.max(0,Math.min(clipDuration(target),playhead-target.start));
    const current = getPreviewLayerMotion(target);
    const frames = toggleClipPropertyKeyframe(target.keyframes||[],current,localTime,property);
    applyClipChange(clips.map(clip=>clip.id===target.id?{...clip,keyframes:frames}:clip),frames.some(frame=>Math.abs(frame.time-localTime)<=.04&&frame.properties?.includes(property)?true:false)?property+" keyframe toggled.":"Keyframe updated.");
  }
  function hasMotionPropertyKeyframe(clip: TimelineClip, property: ClipKeyframeProperty) {
    const localTime = Math.max(0,playhead-clip.start);
    return (clip.keyframes||[]).some(frame=>Math.abs(frame.time-localTime)<=.04&&(!frame.properties?.length||frame.properties.includes(property)));
  }
  function applyPreviewClipTransform(patch: Partial<TimelineClip>, clipId: string, localTime: number) {
    setClips(old => old.map(clip => {
      if (clip.id !== clipId) return clip;
      const next = { ...clip, ...patch };
      const time = Math.max(0, Math.min(clipDuration(clip), localTime));
      const motion = getPreviewLayerMotion(clip);
      const base = { zoom: clip.zoom ?? 100, rotation: clip.rotation ?? 0, offsetX: clip.offsetX ?? 0, offsetY: clip.offsetY ?? 0, opacity: clip.opacity ?? 1 };
      const current = {
        zoom: patch.zoom ?? motion.zoom,
        rotation: patch.rotation ?? motion.rotation,
        offsetX: patch.offsetX ?? motion.offsetX,
        offsetY: patch.offsetY ?? motion.offsetY,
        opacity: patch.opacity ?? motion.opacity
      };
      const properties = (Object.keys(patch) as (keyof TimelineClip)[]).filter((key): key is ClipKeyframeProperty => ["zoom","rotation","offsetX","offsetY","opacity"].includes(key));
      next.keyframes = upsertGestureKeyframe(clip.keyframes || [], base, current, time, properties.length ? properties : ["offsetX","offsetY"]);
      return next;
    }));
  }
  async function runSubjectAssist(mode: "reframe" | "track") {
    if (!selectedClip || !asset || asset.kind !== "video" || !asset.objectUrl) { setStatus("Select an imported video clip first."); return; }
    setStatus(mode === "reframe" ? "Scanning frames to reframe the subject…" : "Tracking the subject across the clip…");
    try {
      const frames = await detectSubjectKeyframes(asset, selectedClip, mode);
      updateSelectedClip({ keyframes: frames });
      setStatus(mode === "reframe" ? "Auto-reframe applied. Review the subject framing across the clip." : "Subject motion tracking applied as editable keyframes.");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Subject analysis could not run on this browser."); }
  }
  function applyMotionPreset(preset: "push-in" | "pan" | "fade-zoom") {
    if (!selectedClip) return;
    const length = Math.max(.25, clipDuration(selectedClip));
    const base: ClipKeyframe = { time: 0, zoom: selectedClip.zoom ?? 100, rotation: selectedClip.rotation ?? 0, offsetX: selectedClip.offsetX ?? 0, offsetY: selectedClip.offsetY ?? 0, opacity: selectedClip.opacity ?? 1, easing: "ease-in-out" };
    const end: ClipKeyframe = { ...base, time: length };
    if (preset === "push-in") { base.zoom = 100; end.zoom = 118; }
    if (preset === "pan") { base.offsetX = -12; end.offsetX = 12; }
    if (preset === "fade-zoom") { base.zoom = 92; base.opacity = 0; end.zoom = 100; end.opacity = 1; }
    applyClipChange(clips.map(clip => clip.id === selectedClip.id ? { ...clip, keyframes: [base, end] } : clip), preset === "push-in" ? "Smooth push-in motion added." : preset === "pan" ? "Horizontal pan animation added." : "Fade and zoom animation added.");
  }
  function addKeyframeAtPlayhead() {
    if (!selectedClip) return;
    const time = Math.max(0, Math.min(clipDuration(selectedClip), playhead - selectedClip.start));
    const current = getPreviewLayerMotion(selectedClip);
    const frame: ClipKeyframe = {
      time,
      zoom: current.zoom,
      rotation: current.rotation,
      offsetX: current.offsetX,
      offsetY: current.offsetY,
      opacity: current.opacity,
      easing: "ease-in-out"
    };
    const keyframes = [...(selectedClip.keyframes || []).filter(item => Math.abs(item.time - time) > 0.04), frame].sort((a, b) => a.time - b.time);
    setSelectedKeyframeTime(time);
    applyClipChange(clips.map(clip => clip.id === selectedClip.id ? { ...clip, keyframes } : clip), "Motion keyframe saved at " + clock(time) + ".");
  }
  function removeNearestKeyframe() {
    if (!selectedClip) return;
    const time = selectedKeyframeTime ?? Math.max(0, playhead - selectedClip.start);
    const frames = selectedClip.keyframes || [];
    if (!frames.length) { setStatus("This clip has no motion keyframes yet."); return; }
    const nearest = frames.reduce((best, frame) => Math.abs(frame.time - time) < Math.abs(best.time - time) ? frame : best, frames[0]);
    if (Math.abs(nearest.time - time) > 0.35) { setStatus("Move the playhead closer to a keyframe before removing it."); return; }
    applyClipChange(clips.map(clip => clip.id === selectedClip.id ? { ...clip, keyframes: frames.filter(frame => frame !== nearest) } : clip), "Motion keyframe removed.");
    setSelectedKeyframeTime(null);
  }
  function getSelectedKeyframe(clip: TimelineClip) {
    const frames = clip.keyframes || [];
    if (!frames.length) return null;
    const target = selectedKeyframeTime ?? Math.max(0, playhead - clip.start);
    return frames.reduce((best, frame) => Math.abs(frame.time - target) < Math.abs(best.time - target) ? frame : best, frames[0]);
  }
  function updateSelectedKeyframe(patch: Partial<ClipKeyframe>) {
    if (!selectedClip) return;
    const frame = getSelectedKeyframe(selectedClip);
    if (!frame) return;
    const nextTime = patch.time === undefined ? frame.time : Math.max(0, Math.min(clipDuration(selectedClip), patch.time));
    const keyframes = (selectedClip.keyframes || []).map(item => Math.abs(item.time - frame.time) <= .001 ? { ...item, ...patch, time: nextTime } : item).sort((a,b)=>a.time-b.time);
    setSelectedKeyframeTime(nextTime);
    setPlayhead(selectedClip.start + nextTime);
    applyClipChange(clips.map(clip => clip.id === selectedClip.id ? { ...clip, keyframes } : clip), "Selected keyframe updated.");
  }
  function moveToAdjacentKeyframe(direction: -1 | 1) {
    if (!selectedClip) return;
    const local = Math.max(0, playhead - selectedClip.start);
    const frames = [...(selectedClip.keyframes || [])].sort((a,b)=>a.time-b.time);
    const target = direction < 0
      ? [...frames].reverse().find(frame => frame.time < local - 0.04)
      : frames.find(frame => frame.time > local + 0.04);
    if (!target) { setStatus(direction < 0 ? "No previous keyframe." : "No next keyframe."); return; }
    setSelectedKeyframeTime(target.time);
    setPlayhead(selectedClip.start + target.time);
  }
  function applyClipAnimation(mode: "In"|"Out"|"Combo", style: "Fade"|"Zoom"|"Slide") {
    if (!selectedClip) return;
    const length = Math.max(.25, clipDuration(selectedClip));
    const base: ClipKeyframe = { time: 0, zoom: selectedClip.zoom ?? 100, rotation: selectedClip.rotation ?? 0, offsetX: selectedClip.offsetX ?? 0, offsetY: selectedClip.offsetY ?? 0, opacity: selectedClip.opacity ?? 1, easing: "ease-in-out" };
    const start = { ...base };
    const end = { ...base, time: length };
    const amount = Math.min(.8, length * .22);
    const hidden = { ...base, zoom: style === "Zoom" ? 78 : base.zoom, opacity: style === "Fade" ? 0 : base.opacity, offsetX: style === "Slide" ? -22 : base.offsetX };
    const visible = { ...base, zoom: 100, opacity: 1, offsetX: 0 };
    let frames: ClipKeyframe[];
    if (mode === "In") frames = [{ ...hidden, time: 0 }, { ...visible, time: amount }, ...((selectedClip.keyframes || []).filter(frame => frame.time > amount))];
    else if (mode === "Out") frames = [...((selectedClip.keyframes || []).filter(frame => frame.time < length - amount)), { ...visible, time: length - amount }, { ...hidden, time: length }];
    else frames = [{ ...hidden, time: 0 }, { ...visible, time: amount }, { ...visible, time: length - amount }, { ...hidden, time: length }];
    applyClipChange(clips.map(clip => clip.id === selectedClip.id ? { ...clip, keyframes: frames.sort((a,b)=>a.time-b.time) } : clip), mode + " " + style.toLowerCase() + " animation applied.");
  }
  function applySpeedCurvePreset(preset: "montage"|"bullet"|"hero") {
    if (!selectedClip) return;
    const curves = {
      montage: [{position:0,speed:1},{position:.22,speed:2.5},{position:.5,speed:.65},{position:.78,speed:2.2},{position:1,speed:1}],
      bullet: [{position:0,speed:1},{position:.35,speed:1},{position:.5,speed:.25},{position:.68,speed:.25},{position:1,speed:1}],
      hero: [{position:0,speed:1},{position:.2,speed:.55},{position:.8,speed:.55},{position:1,speed:1}]
    };
    updateSelectedClip({ speed: 1, speedCurve: curves[preset] });
    setStatus(preset.charAt(0).toUpperCase()+preset.slice(1)+" speed curve applied.");
  }
  function split() {
    const splitTime = playhead;
    const epsilon = 0.0001;
    const intersects = (clip: TimelineClip) => splitTime > clip.start + epsilon && splitTime < clip.start + clipDuration(clip) - epsilon;
    const textIntersects = (layer: TimelineTextLayer) => splitTime > layer.start + epsilon && splitTime < layer.start + layer.duration - epsilon;
    const textTarget = selectedTextLayer ? textLayers.find(layer => layer.id === selectedTextLayer) : undefined;

    // An explicit selection stays targeted: never split neighbouring clips by surprise.
    if (textTarget) {
      const textTrack = trackStates.find(track => track.id === textTarget.trackId);
      if (textTarget.locked || textTrack?.locked) { setStatus("Unlock the selected text layer and its track before splitting it."); return; }
      if (!textIntersects(textTarget)) { setStatus("Move the playhead inside the selected text layer before splitting."); return; }
      const left: TimelineTextLayer = { ...textTarget, duration: splitTime - textTarget.start };
      const right: TimelineTextLayer = { ...textTarget, id: uid(), start: splitTime, duration: textTarget.start + textTarget.duration - splitTime };
      recordProjectHistory();
      setTextLayers(old => old.flatMap(layer => layer.id === textTarget.id ? [left, right] : [layer]));
      setSelectedTextLayer(right.id); setSelected(null);
      setStatus("Text layer split into two independent editable segments. Undo is available.");
      return;
    }

    if (selectedClip) {
      if (!intersects(selectedClip)) { setStatus("Move the playhead inside the selected clip before splitting. No other clip was changed."); return; }
      if (trackStates.find(track => track.id === selectedClip.trackId)?.locked) { setStatus("This track is locked. Unlock it before splitting the selected clip."); return; }
      try {
        const [left, right] = splitTimelineClipAtTime(selectedClip, splitTime, uid());
        applyClipChange(clips.flatMap(item => item.id === selectedClip.id ? [left, right] : [item]), "Clip split exactly at the playhead. Both segments remain independently editable. Undo is available.");
        setSelected(right.id); setSelectedTextLayer(null); setPlayhead(splitTime);
      } catch (error) { setStatus(error instanceof Error ? error.message : "Move the playhead strictly inside the selected clip before splitting."); }
      return;
    }

    // With no clip selected, split every intersecting video/audio clip and text layer
    // on unlocked tracks at the playhead. Locked tracks/layers are deliberately untouched.
    const clipTargets = clips.filter(clip => {
      const track = trackStates.find(item => item.id === clip.trackId);
      return (track?.kind === "video" || track?.kind === "audio") && !track.locked && intersects(clip);
    });
    const textTargets = textLayers.filter(layer => !layer.locked && !trackStates.find(track => track.id === layer.trackId)?.locked && textIntersects(layer));
    if (!clipTargets.length && !textTargets.length) {
      const lockedAtPlayhead = clips.some(clip => intersects(clip) && trackStates.find(track => track.id === clip.trackId)?.locked) || textLayers.some(layer => textIntersects(layer) && (layer.locked || trackStates.find(track => track.id === layer.trackId)?.locked));
      setStatus(lockedAtPlayhead ? "Nothing was split on locked tracks. Unlock the tracks or layers you want to edit." : "Move the playhead inside an unlocked video, audio or text layer before splitting.");
      return;
    }

    const splitIds = new Set(clipTargets.map(clip => clip.id));
    const nextClips = clips.flatMap(clip => {
      if (!splitIds.has(clip.id)) return [clip];
      const [left, right] = splitTimelineClipAtTime(clip, splitTime, uid());
      return [left, right];
    });
    const textIds = new Set(textTargets.map(layer => layer.id));
    const nextTexts = textLayers.flatMap(layer => {
      if (!textIds.has(layer.id)) return [layer];
      const left: TimelineTextLayer = { ...layer, duration: splitTime - layer.start };
      const right: TimelineTextLayer = { ...layer, id: uid(), start: splitTime, duration: layer.start + layer.duration - splitTime };
      return [left, right];
    });
    recordProjectHistory();
    if (clipTargets.length) setClips(nextClips);
    if (textTargets.length) setTextLayers(nextTexts);
    setSelected(null);
    setSelectedTextLayer(null);
    setPlayhead(splitTime);
    setStatus("Split " + clipTargets.length + " video/audio clip(s) and " + textTargets.length + " text layer(s) at the playhead. Locked tracks and layers were left unchanged. Undo is available.");
  }
  async function findOnlineMedia(query = mediaSearchQuery) {
    const term = query.trim();
    if (!term) { setMediaSearchStatus("Enter a subject or scene to search for."); return; }
    setMediaSearchBusy(true); setMediaSearchStatus("Searching Wikimedia Commons for reusable media…");
    try {
      const results = await searchWikimediaCommons(term);
      setMediaSearchResults(results);
      setMediaSearchStatus(results.length ? results.length + " candidate(s) found. Check each licence and attribution before use." : "No suitable reusable results found. Try another search phrase or use the storyboard fallback.");
    } catch (error) {
      setMediaSearchStatus(error instanceof Error ? error.message : "Online search failed. You can still use editor-native scenes.");
    } finally { setMediaSearchBusy(false); }
  }
  async function addSourcedImage(item: SourcedMediaResult) {
    try {
      const response = await fetch(item.downloadUrl);
      if (!response.ok) throw new Error("The source image could not be downloaded.");
      const blob = await response.blob();
      const file = new File([blob], item.fileName || (item.mediaKind === "video" ? "commons-video.webm" : "commons-image.jpg"), { type: blob.type || item.mimeType });
      const objectUrl = URL.createObjectURL(file);
      const sourced: MediaAsset = { id: uid(), name: item.title, kind: item.mediaKind, duration: item.mediaKind === "image" ? 5 : 0, mimeType: file.type, file, objectUrl, source: { type: "commons", pageUrl: item.pageUrl, creator: item.creator, license: item.license, licenseUrl: item.licenseUrl, attribution: item.attribution } };
      setAssets(old => [...old, sourced]);
      if (sourced.kind === "video") { const probe = document.createElement("video"); probe.preload = "metadata"; probe.src = objectUrl; probe.onloadedmetadata = () => setAssets(old => old.map(asset => asset.id === sourced.id ? { ...asset, duration: Number.isFinite(probe.duration) ? probe.duration : 5 } : asset)); }
      setStatus("Added licensed-source " + item.mediaKind + ": " + item.title);
    } catch (error) {
      setMediaSearchStatus(error instanceof Error ? error.message : "Could not import this source image.");
    }
  }
  async function analyzeAllMedia() {
    if (!assets.length) { setAiReply("Import media or search for reusable media first. There is nothing to analyse yet."); return; }
    setAnalysisBusy(true);
    setAiReply("Analysing project media. Internal speech analysis will use the safest available engine for this device.");
    setEngineReport([]);
    const results: MediaAnalysis[] = [];
    const speechNotes: string[] = [];
    try {
      for (const item of assets) {
        setStatus("Analysing " + item.name + "…");
        try {
          results.push(await analyzeMediaAsset(item));
          if ((item.kind === "audio" || item.kind === "video") && item.file && !internalTranscripts[item.id]) {
            try {
              setStatus("Checking internal speech engines for " + item.name + "…");
              const speechFile = item.kind === "video"
                ? await extractAudioTrackFromVideo(item.file, 0, Math.min(item.duration || 480, 480))
                : item.file;
              const speech = await transcribeMediaInternally(speechFile, message => setStatus(item.name + " · " + message));
              if (speech.text.trim() || speech.segments.length) {
                setInternalTranscripts(old => ({ ...old, [item.id]: speech.segments }));
                setInternalSpeechText(old => [old, speech.text].filter(Boolean).join("\n"));
                speechNotes.push(item.name + ": internal speech insights ready (" + speech.engine + ").");
              } else speechNotes.push(item.name + ": no speech was detected.");
            } catch (error) {
              const reason = error instanceof Error ? error.message : "Internal speech analysis unavailable.";
              speechNotes.push(item.name + ": speech analysis skipped — " + reason);
            }
          }
        } catch (error) {
          results.push({ assetId:item.id,name:item.name,kind:item.kind,duration:item.duration,fileSize:item.file?.size||0,notes:[error instanceof Error?error.message:"Analysis failed"] });
        }
        setMediaAnalyses([...results]);
        if (speechNotes.length) setEngineReport([...speechNotes]);
      }
      setMediaAnalyses(results);
      setEngineReport(speechNotes);
      const ready = speechNotes.filter(note => note.includes("insights ready")).length;
      setStatus("Project analysis complete · " + results.length + " media item(s) checked · " + ready + " speech insight result(s).");
      setAiReply("Media analysis finished for " + results.length + " asset(s). Speech intelligence ran internally where supported. " + (ready ? ready + " media item(s) produced speech insights that can be used for editable captions and AI guidance." : "No speech insights were produced; the rest of the media analysis remains available."));
    } finally {
      setAnalysisBusy(false);
    }
  }
  async function startVoiceoverRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setStatus("Voice recording is not supported in this browser. Open NEXUS Studio in an updated Chrome browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      voiceStream.current = stream;
      const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find(type => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      voiceChunks.current = [];
      recorder.ondataavailable = event => { if (event.data.size) voiceChunks.current.push(event.data); };
      recorder.onstop = () => {
        if (voiceTimer.current !== null) window.clearInterval(voiceTimer.current);
        voiceTimer.current = null;
        stream.getTracks().forEach(track => track.stop());
        voiceStream.current = null;
        setVoiceRecording(false);
        const blob = new Blob(voiceChunks.current, { type: recorder.mimeType || "audio/webm" });
        if (!blob.size) { setStatus("No audio was captured. Check microphone permission and try again."); return; }
        const extension = blob.type.includes("mp4") ? "m4a" : "webm";
        const file = new File([blob], "NEXUS-Voiceover-" + new Date().toISOString().replace(/[:.]/g,"-") + "." + extension, { type: blob.type || "audio/webm" });
        const objectUrl = URL.createObjectURL(file);
        const probe = document.createElement("audio");
        probe.preload = "metadata";
        probe.src = objectUrl;
        const finish = (length: number) => {
          const finalDuration = Number.isFinite(length) && length > 0 ? length : Math.max(1, voiceElapsed.current);
          const created: MediaAsset = { id: uid(), name: file.name, kind: "audio", duration: finalDuration, mimeType: file.type, file, objectUrl, source: { type: "personal" } };
          const clip: TimelineClip = { id: uid(), assetId: created.id, trackId: "audio-4", start: Math.max(0, playhead), sourceIn: 0, sourceOut: finalDuration, label: "Voiceover · " + clock(finalDuration), gain: 1, muted: false, fadeIn: 0, fadeOut: 0, speed: 1 };
          setAssets(old => [...old, created]);
          applyClipChange([...clips, clip], "Voiceover recorded and added to the Voice track.");
          setSelected(clip.id);
          setPlayhead(clip.start);
          setPage("editor"); setEditorView("workspace");
          setActiveTool("audio");
          setActiveSubtool("voiceover");
          setStatus("Voiceover added to the timeline. You can trim, process and mix it like any other audio clip.");
        };
        probe.onloadedmetadata = () => finish(probe.duration);
        probe.onerror = () => finish(0);
      };
      recorder.start(250);
      voiceRecorder.current = recorder;
      setVoiceRecordingSeconds(0);
      voiceElapsed.current = 0;
      setVoiceRecording(true);
      voiceTimer.current = window.setInterval(() => { voiceElapsed.current += 1; setVoiceRecordingSeconds(voiceElapsed.current); }, 1000);
      setStatus("Recording voiceover. Speak clearly; tap Stop recording when finished.");
    } catch (error) {
      voiceStream.current?.getTracks().forEach(track => track.stop());
      voiceStream.current = null;
      setStatus(error instanceof Error ? "Microphone unavailable: " + error.message : "Microphone permission was not granted.");
    }
  }
  async function generateAIVoiceover() {
    const text = aiVoiceoverText.trim();
    if (!text) { setStatus("Write the narration text before generating a voiceover."); return; }
    if (!engineAvailability?.engines?.audio?.configured) { setStatus("Connect the NEXUS Audio Router before generating an AI voiceover."); return; }
    setGenerationBusy("audio:ai-voiceover");
    try {
      const job = await submitEngineJob("audio", text, { provider:"elevenlabs", task:"voice", text, sceneTitle:"AI Voiceover", target:"add-ai-voiceover", source:"nexus-voiceover-studio" });
      const label = "AI Voiceover · " + text.slice(0, 42);
      setGenerationJobs(old => [{ ...job, sceneTitle:label }, ...old.filter(item => item.id !== job.id)]);
      setStatus("ElevenLabs accepted your narration. NEXUS will import the generated voice track when it is ready.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "AI voiceover could not be started.");
    } finally { setGenerationBusy(null); }
  }
  function stopVoiceoverRecording() {
    if (voiceRecorder.current && voiceRecorder.current.state !== "inactive") {
      voiceRecorder.current.stop();
      voiceRecorder.current = null;
    }
  }
  async function separateSelectedAudioStems() {
    const audioAsset = (selectedClip && assets.find(item => item.id === selectedClip.assetId && item.kind === "audio")) || assets.find(item => item.kind === "audio");
    if (!audioAsset?.file) { setStatus("Select an imported audio file before separating stems."); return; }
    if (!engineAvailability?.engines?.audio?.configured) { setStatus("Connect the NEXUS Audio Router before using Disband stem separation."); return; }
    setAudioSeparationBusy(true);
    setStatus("Uploading the selected audio to Disband for vocal and instrumental separation…");
    try {
      const job = await submitAudioSeparation(audioAsset.file, ["vocals", "instrumental.drums", "instrumental.bass", "instrumental.guitar", "instrumental.piano", "instrumental.other"]);
      setGenerationJobs(old => [{ ...job, sceneTitle: "Stems · " + audioAsset.name }, ...old.filter(item => item.id !== job.id)]);
      setStatus("Disband accepted the separation job. NEXUS will import the returned stems into your media library when processing finishes.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Audio stem separation could not be started.");
    } finally { setAudioSeparationBusy(false); }
  }
  async function detectSelectedAudioBeats() {
    const audioAsset = (selectedClip && assets.find(item => item.id === selectedClip.assetId && item.kind === "audio")) || assets.find(item => item.kind === "audio");
    if (!audioAsset) { setStatus("Import an audio file and select it, or add one to the project, before detecting beats."); return; }
    setBeatAnalysisBusy(true); setStatus("Analysing audio energy and locating beat candidates…");
    try {
      const result = await analyzeMediaAsset(audioAsset);
      const candidates = result.audio?.beatCandidates || [];
      const markers = candidates.filter(time => Number.isFinite(time) && time >= 0 && time <= (result.duration || audioAsset.duration)).map(time => ({assetId:audioAsset.id,time}));
      setBeatMarkers(old => [...old.filter(marker => marker.assetId !== audioAsset.id), ...markers]);
      setMediaAnalyses(old => [...old.filter(item => item.assetId !== audioAsset.id), result]);
      setStatus(markers.length ? "Detected " + markers.length + " audio beat/transient candidates. Tap a marker to move the playhead and edit to the rhythm." : "No strong beat candidates found. Try a clearer or more rhythmic audio file.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Audio beat analysis failed.");
    } finally { setBeatAnalysisBusy(false); }
  }
  function clearBeatMarkers() { setBeatMarkers([]); setStatus("Beat markers cleared."); }
  function applyExportPreset(preset: string) {
    const profiles: Record<string, { ratio: string; quality: string; fps: string }> = {
      "TikTok / Reels / Shorts": { ratio: "9:16", quality: "1080p", fps: "30 FPS" },
      "YouTube": { ratio: "16:9", quality: "1080p", fps: "30 FPS" },
      "YouTube 4K": { ratio: "16:9", quality: "4K Ultra HD", fps: "30 FPS" },
      "Instagram square": { ratio: "1:1", quality: "1080p", fps: "30 FPS" },
      "Instagram portrait": { ratio: "4:5", quality: "1080p", fps: "30 FPS" },
      "Facebook landscape": { ratio: "16:9", quality: "1080p", fps: "30 FPS" },
      "WhatsApp status": { ratio: "9:16", quality: "720p", fps: "30 FPS" }
    };
    const profile = profiles[preset];
    if (!profile) return;
    setExportPreset(preset);
    setAspectRatio(profile.ratio);
    setExportQuality(profile.quality);
    setExportFps(profile.fps);
    setStatus("Export preset applied: " + preset + ". You can still customise quality and frame rate.");
  }
  async function saveCurrentProject(): Promise<boolean> {
    try {
      if (isNativeAndroid()) {
        const blob = new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
        const filename = (projectName || "nexus-project").replace(/[^a-z0-9-_]+/gi, "-") + ".nexusproj";
        await saveProjectOnAndroid(blob, filename);
        setStatus("Project backup saved in Documents/NEXUS Projects. Re-import the original media files when reopening it.");
      } else {
        downloadProject(project, assets);
        setStatus("Project backup downloaded. Keep the original media files so you can relink them when reopening.");
      }
      return true;
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not save the project backup.");
      return false;
    }
  }
  async function startVideoExport(options: { returnBlob?: boolean } = {}): Promise<Blob | null> {
    if (exportBusy) return null;
    const pendingReviewRun = productionRuns.find(run =>
      run.scenes.some(scene => clips.some(clip => clip.aiScene?.title === scene.title)) &&
      ["queued", "running", "paused", "failed", "review"].includes(run.state)
    );
    if (pendingReviewRun) {
      setStatus("Finish the AI Director production and approve every scene in Creative Review before exporting this draft.");
      return null;
    }
    if (!hasExportableContent || duration <= 0) { setStatus("Add a video, photo, image layer or text layer before exporting."); return null; }
    const fps = Number.parseInt(exportFps, 10) || 30;
    const mobileProfile=getMobilePerformanceProfile({hardwareConcurrency:navigator.hardwareConcurrency,deviceMemory:(navigator as Navigator & {deviceMemory?:number}).deviceMemory});
    const requestedSize = getExportDimensions(aspectRatio, exportQuality);
    const safeQuality = mobileProfile.tier === "compact" && requestedSize.width * requestedSize.height > 3_700_000 ? mobileProfile.recommendedExport : exportQuality;
    const size = getExportDimensions(aspectRatio, safeQuality);
    const safeQualityNote = safeQuality !== exportQuality ? "Export quality was adjusted to " + safeQuality + " for this device's available memory. " : "";
    if (safeQuality !== exportQuality) setExportQuality(safeQuality);
    const qualityFindings=inspectProjectQuality({assets,clips,imageLayers,textLayers,tracks:trackStates,duration,exportWidth:size.width,exportHeight:size.height});
    const qualityState=qualitySummary(qualityFindings);
    if(!qualityState.ready){const blockers=qualityFindings.filter(item=>item.severity==="error").map(item=>item.title+": "+item.detail);setStatus("Export blocked by project quality checks: "+blockers.join(" "));setEngineReport(blockers);return null;}
    const preflight=inspectExportRequest({width:size.width,height:size.height,fps,duration,clipCount:clips.length,hasVisual:hasExportableContent,hasAudio:clips.some(clip=>{const kind=assets.find(item=>item.id===clip.assetId)?.kind;return kind==="audio"||kind==="video";})});
    if(!preflight.ok){setStatus("Export preflight blocked: "+preflight.errors.join(" "));setEngineReport(preflight.errors);return null;}
    const advisory=[...qualityFindings.filter(item=>item.severity==="warning").map(item=>item.title),...preflight.warnings];
    if(advisory.length)setStatus("Export review: "+advisory.join(" · "));
    const controller = new AbortController();
    exportAbortController.current = controller;
    setExportBusy(true); setExportProgress(0);
    setStatus(safeQualityNote + "Preparing media, audio mix and graphics layers for export…");
    try {
      const blob = await renderTimeline({
        assets, clips, textLayers, imageLayers, tracks: trackStates.map(track=>({...track,...(trackMix[track.id]||{})})), width: size.width, height: size.height, fps, masterGain: masterOutputGain,
        duration: Math.max(0.1, duration), signal: controller.signal,
        onProgress: value => { setExportProgress(value); setStatus("Rendering video · " + value + "%"); }
      });
      const verified=validateExportBlob(blob);
      const extension=verified.extension;
      const filename=makeExportFilename(projectName,extension);
      if (options.returnBlob) { setStatus("Studio render is ready for secure publishing."); return blob; }
      if (isNativeAndroid()) {
        await saveExportOnAndroid(blob, filename);
        setStatus("Export complete · " + filename + " saved in Documents/NEXUS Exports. The Android share sheet is ready.");
      } else {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url; anchor.download = filename;
        document.body.appendChild(anchor); anchor.click(); anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
        setStatus("Export complete · " + extension.toUpperCase() + " video saved to your device.");
      }
      return null;
    } catch (error) {
      const failure=classifyExportFailure(error);
      setStatus(failure.message);
      return null;
    } finally { if (exportAbortController.current === controller) exportAbortController.current = null; setExportBusy(false); }
  }
  async function startNativeClipTranscode() {
    if (exportBusy) return;
    if (!isNativeAndroid() || !selectedClip || !asset || asset.kind !== "video" || !asset.file) {
      setStatus("Select a video imported through the Android APK picker to use native Media3 clip transcoding.");
      return;
    }
    setExportBusy(true); setStatus("Android Media3 is transcoding the selected source video…");
    try {
      const output = await transcodeNativeVideo(asset.file);
      const filename = (projectName || "nexus-native-clip").replace(/[^a-z0-9-_]+/gi, "-") + "-native.mp4";
      await saveExportOnAndroid(output, filename);
      setStatus("Native Media3 source-clip transcode saved. This output contains the source clip only, not the complete edited timeline.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Native Media3 transcode failed. Your project remains unchanged.");
    } finally { setExportBusy(false); }
  }
  function cancelVideoExport() {
    if (!exportAbortController.current) return;
    exportAbortController.current.abort();
    setStatus("Cancelling export safely… your project is unchanged.");
  }
  function runProjectVerification() {
    const result=verifyProject(assets,clips);
    const quality=inspectProjectQuality({assets,clips,imageLayers,textLayers,tracks:trackStates,duration});
    const qualityState=qualitySummary(quality);
    const imageIssues=imageLayers.flatMap(layer=>[
      !assets.some(item=>item.id===layer.assetId&&item.kind==="image")?"Image layer "+layer.id+" has no imported image asset.":null,
      !Number.isFinite(layer.start)||!Number.isFinite(layer.duration)||layer.duration<=0?"Image layer "+layer.id+" has invalid timing.":null,
      !Number.isFinite(layer.opacity)||layer.opacity<0||layer.opacity>1?"Image layer "+layer.id+" has invalid opacity.":null
    ].filter(Boolean) as string[]);
    const textIssues=textLayers.flatMap(layer=>[
      !Number.isFinite(layer.start)||!Number.isFinite(layer.duration)||layer.duration<=0?"Text layer "+layer.id+" has invalid timing.":null,
      !layer.text.trim()?"Text layer "+layer.id+" is empty.":null
    ].filter(Boolean) as string[]);
    const layerIssues=[...imageIssues,...textIssues];
    const lines=[result.ok&&!layerIssues.length?"Project and layer structure check passed.":"Project structure check found issues.","QUALITY SCORECARD · "+qualityState.errors+" errors · "+qualityState.warnings+" warnings · "+qualityState.info+" notes",...quality.map(item=>item.severity.toUpperCase()+" · "+item.title+": "+item.detail+(item.fix?" Fix: "+item.fix:"")),...result.issues,...layerIssues,"Timeline layers: "+clips.length+" clips · "+imageLayers.length+" image layers · "+textLayers.length+" text layers",hasExportableContent?"Renderable content is present.":"No exportable visual content is present."];
    setEngineReport(lines);setAiReply(lines.join(" "));
  }
  async function generateAnimatedSceneFromStill(scene: {title:string;visual:string;narration:string;searchTerms:string[];duration?:number}, prompt:string): Promise<{assetId:string;mimeType:string}> {
    const generated = await generateNexusWorkerImage(prompt);
    const response = await fetch(generated.image);
    if (!response.ok) throw new Error("The generated scene image could not be downloaded.");
    const imageBlob = await response.blob();
    if (!imageBlob.type.startsWith("image/") || imageBlob.size > 10 * 1024 * 1024) throw new Error("The generated scene image is invalid or larger than 10 MB.");
    const safeName = scene.title.replace(/[^a-z0-9-_]+/gi, "-").slice(0, 64) || "nexus-scene";
    const imageFile = new File([imageBlob], safeName + "-source." + (imageBlob.type.split("/")[1] || "png"), { type: imageBlob.type });
    const imageAsset: MediaAsset = {
      id: uid(), name: scene.title + " · Generated source image", kind: "image", duration: Math.max(3, Math.min(8, scene.duration || 5)),
      mimeType: imageFile.type, file: imageFile, objectUrl: URL.createObjectURL(imageFile),
      source: { type: "generated", creator: "NEXUS AI" }
    };
    const sceneDuration = imageAsset.duration;
    const stillClip: TimelineClip = {
      id: uid(), assetId: imageAsset.id, trackId: "video-1", start: 0, sourceIn: 0, sourceOut: sceneDuration,
      label: scene.title + " · AI image motion", zoom: 100, opacity: 1,
      keyframes: [
        { time: 0, zoom: 100, rotation: 0, offsetX: -2.5, offsetY: 1, opacity: 1, easing: "ease-in-out" },
        { time: sceneDuration, zoom: 114, rotation: 0, offsetX: 2.5, offsetY: -1, opacity: 1, easing: "ease-in-out" }
      ],
      aiScene: { title: scene.title, visual: scene.visual, narration: scene.narration, sourceType: "generated" }
    };
    let generatedVideo: MediaAsset | null = null;
    try {
      const dimensions = getExportDimensions(aiFormat, "720p");
      const videoBlob = await renderTimeline({
        assets: [imageAsset], clips: [stillClip], textLayers: [], tracks: defaultTracks,
        width: dimensions.width, height: dimensions.height, fps: 24, duration: sceneDuration
      });
      const videoType = videoBlob.type || "video/webm";
      if (!videoType.startsWith("video/") || !videoBlob.size) throw new Error("The browser did not produce a valid video file.");
      const videoFile = new File([videoBlob], safeName + "-animated." + (videoType.includes("mp4") ? "mp4" : "webm"), { type: videoType });
      generatedVideo = {
        id: uid(), name: scene.title + " · Animated AI scene", kind: "video", duration: sceneDuration,
        mimeType: videoFile.type, file: videoFile, objectUrl: URL.createObjectURL(videoFile),
        source: { type: "generated", creator: "NEXUS AI image + local motion renderer" }
      };
    } catch (error) {
      // Keep the generated image useful even on browsers without MediaRecorder.
      const target = clips.find(item => item.aiScene?.title === scene.title);
      const fallbackClip: TimelineClip = { ...stillClip, id: target?.id || uid(), start: target?.start ?? timelineDuration(clips), label: scene.title + " · Animated still", aiScene: { ...stillClip.aiScene!, sourceType: "generated" } };
      setAssets(old => [...old, imageAsset]);
      if (target) applyClipChange(clips.map(item => item.id === target.id ? { ...fallbackClip, sourceOut: sceneDuration } : item), "Generated image replaced the storyboard placeholder with an editable motion scene.");
      else applyClipChange([...clips, fallbackClip], "Generated image added as an editable motion scene.");
      setSelected(fallbackClip.id); setPlayhead(fallbackClip.start); setPage("editor"); setEditorView("workspace");
      setAiReply("Your visual is ready as an editable animated scene and has been added to the timeline.");
      return { assetId: imageAsset.id, mimeType: imageAsset.mimeType };
    }
    if (!generatedVideo) throw new Error("The browser did not create an animated scene video.");
    const target = clips.find(item => item.aiScene?.title === scene.title);
    setAssets(old => [...old, imageAsset, generatedVideo]);
    const generatedClip: TimelineClip = {
      id: target?.id || uid(), assetId: generatedVideo.id, trackId: target?.trackId || "video-1",
      start: target?.start ?? timelineDuration(clips), sourceIn: 0, sourceOut: generatedVideo.duration,
      label: scene.title + " · AI animated scene",
      aiScene: { title: scene.title, visual: scene.visual, narration: scene.narration, sourceType: "generated" }
    };
    if (target) applyClipChange(clips.map(item => item.id === target.id ? generatedClip : item), "Generated animated scene replaced its storyboard placeholder.");
    else applyClipChange([...clips, generatedClip], "Generated animated scene added to the timeline.");
    setSelected(generatedClip.id); setPlayhead(generatedClip.start); setPage("editor"); setEditorView("workspace");
    setAiReply("Your visual is ready with editable motion and has been added to the timeline.");
    return { assetId: generatedVideo.id, mimeType: generatedVideo.mimeType };
  }
  async function generateSceneMedia(scene: {title:string;visual:string;narration:string;searchTerms:string[];duration?:number}, engine:"image"|"video", production?: {runId:string;sceneId:string}) {
    const key=engine+":"+scene.title;
    setGenerationBusy(key); setAiReply("Preparing "+engine+" generation for "+scene.title+"…");
    try {
      const route=resolveSceneGenerationRoute(engine,{
        imageConfigured:engineAvailability?.engines?.image?.configured===true||workerHealth?.ok===true,
        videoConfigured:engineAvailability?.engines?.video?.configured===true
      });
      if(route.route==="unavailable")throw new Error(route.explanation);
      const prompt=buildSceneVisualPrompt(scene,{style:aiStyle,aspectRatio:aiFormat,projectBrief:aiBrief});
      if(engine==="image") {
        const generated=await generateNexusWorkerImage(prompt);
        const response=await fetch(generated.image);
        if(!response.ok)throw new Error("The generated image could not be retrieved.");
        const blob=await response.blob();
        const verified=validateGeneratedImage(blob,generated.mimeType);
        const file=new File([blob],scene.title.replace(/[^a-z0-9-_]+/gi,"-")+"-generated."+verified.extension,{type:verified.mimeType});
        const created:MediaAsset={id:uid(),name:scene.title+" · AI generated",kind:"image",duration:Math.max(1,scene.duration||5),mimeType:file.type,file,objectUrl:URL.createObjectURL(file),source:{type:"generated",creator:"NEXUS AI"}};
        setAssets(old=>[...old,created]);
        const target=clips.find(item=>item.aiScene?.title===scene.title);
        if(target) {
          const replacement:TimelineClip={...target,assetId:created.id,sourceIn:0,sourceOut:Math.max(.5,clipDuration(target)),label:scene.title+" · AI generated",aiScene:{...target.aiScene!,sourceType:"generated"}};
          applyClipChange(clips.map(item=>item.id===target.id?replacement:item),"Generated image replaced the storyboard placeholder.");
          setSelected(target.id);setPlayhead(target.start);
          setAiReply("Image generated, validated, imported and placed over the matching storyboard placeholder. Its timeline position is preserved.");
        } else {
          const clip:TimelineClip={id:uid(),assetId:created.id,trackId:"video-1",start:timelineDuration(clips),sourceIn:0,sourceOut:created.duration,label:created.name};
          applyClipChange([...clips,clip],"Generated image added to the editable timeline.");
          setSelected(clip.id);setPlayhead(clip.start);
          setAiReply("Image generated, validated, imported and added to the editable timeline.");
        }
        setPage("editor"); setEditorView("workspace");
        checkpointProductionScene(production?.runId, production?.sceneId, { state: "succeeded", progress: 100, engine: "image", assetId: created.id, sourceType: "generated", outputMimeType: verified.mimeType });
      } else if(route.route==="image-motion-fallback") {
        const generatedAsset = await generateAnimatedSceneFromStill(scene,prompt);
        checkpointProductionScene(production?.runId, production?.sceneId, { state: "succeeded", progress: 100, engine: "image", assetId: generatedAsset.assetId, sourceType: "generated", outputMimeType: generatedAsset.mimeType });
      } else {
        const job=await submitEngineJob("video",prompt,{sceneTitle:scene.title,duration:scene.duration||5,aspectRatio:aiFormat,style:aiStyle,productionRunId:production?.runId,productionSceneId:production?.sceneId,negativePrompt:"watermarks, captions, logos, distorted anatomy"});
        setGenerationJobs(old=>[{...job,metadata:{...(job.metadata||{}),productionRunId:production?.runId,productionSceneId:production?.sceneId},sceneTitle:"Scene · "+scene.title},...old.filter(item=>item.id!==job.id)]);
        checkpointProductionScene(production?.runId, production?.sceneId, { state: "running", engine: "video", jobId: job.id, progress: job.progress });
        setAiReply("Video generation job queued for "+scene.title+". The worker must return a verified video before it is imported.");
      }
    } catch(error) {
      const message=error instanceof Error?error.message:"Generation worker unavailable.";
      checkpointProductionScene(production?.runId, production?.sceneId, { state: "failed", progress: 0, error: message });
      setAiReply(message+" Your storyboard and timeline have not been changed.");
      setGenerationJobs(old=>[{id:"unavailable-"+Date.now(),engine,state:"failed",progress:0,message,sceneTitle:scene.title,error:message},...old]);
    } finally { setGenerationBusy(null); }
  }
  async function generateSceneAudio(scene: {title:string;visual:string;narration:string;searchTerms:string[];duration?:number;audioCueType?:string}) {
    const key="audio:"+scene.title;
    setGenerationBusy(key);
    try {
      if(engineAvailability?.engines?.audio?.configured) {
        const job=await submitEngineJob("audio","Create original, scene-matched audio for: "+scene.title+". Visual direction: "+scene.visual+". Narration context: "+scene.narration+". Audio direction: "+(scene.audioCueType||"cinematic background music")+". Make a clean, editable music or sound-effect asset with no speech or copyrighted melody.",{
          provider:"stable-audio",task:/music|score|song|background|ambience|ambient|theme/i.test(scene.audioCueType||"")?"music":"sfx",instrumental:true,sceneTitle:scene.title,projectName,duration:Math.min(30,Math.max(3,Number(scene.duration)||8)),target:"add-audio-under-scene",source:"nexus-manual-scene-audio"
        });
        setGenerationJobs(old=>[{...job,sceneTitle:"Audio · "+scene.title},...old.filter(item=>item.id!==job.id)]);
        setAiReply("NEXUS Audio Router queued "+scene.title+" audio. The completed file will be imported into the media library and placed beneath the matching scene.");
        return;
      }
      setAiReply("NEXUS Audio Router is not connected. Creating an original local audio fallback for "+scene.title+"…");
      const preset=createSceneAudioPreset(scene);
      const blob=await generateNexusAudio(preset);
      const safeName=preset.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70)||"nexus-scene-audio";
      const file=new File([blob],"nexus-"+safeName+".wav",{type:"audio/wav"});
      const objectUrl=URL.createObjectURL(file);
      const created:MediaAsset={id:uid(),name:file.name,kind:"audio",duration:preset.duration,mimeType:file.type,file,objectUrl,source:{type:"generated",creator:"NEXUS local procedural audio synthesizer",attribution:"Original locally synthesised audio; not a licensed commercial music recording."}};
      const target=clips.find(item=>item.aiScene?.title===scene.title);
      const start=target?.start??timelineDuration(clips);
      const audioTrackIds=["audio-1","audio-2","audio-3","audio-4"];
      const used=new Set(clips.filter(item=>assets.find(media=>media.id===item.assetId)?.kind==="audio").map(item=>item.trackId));
      const trackId=audioTrackIds.find(value=>!used.has(value))||"audio-1";
      const clip:TimelineClip={id:uid(),assetId:created.id,trackId,start,sourceIn:0,sourceOut:preset.duration,label:preset.name,gain:1,muted:false,fadeIn:.12,fadeOut:.35,speed:1};
      setAssets(old=>[...old,created]);applyClipChange([...clips,clip],"Original locally generated audio added under "+scene.title+".");
      setSelected(clip.id);setPlayhead(start);setPage("editor");setEditorView("workspace");setActiveTool("audio");setActiveSubtool("mixer");
      setAiReply("Original local audio added beneath "+scene.title+". "+(preset.duration>=12?"The generated bed is capped at 12 seconds; duplicate or extend it for longer scenes.":"Preview it and adjust its level against the dialogue.")+" This is procedural audio, not a cloud AI generation.");
    } catch(error) {
      setAiReply((error instanceof Error?error.message:"Audio generation failed.")+" The existing project remains unchanged.");
    } finally {setGenerationBusy(null);}
  }
  function registerDirectorEngineJobs(jobs: unknown) {
    const accepted = (Array.isArray(jobs) ? jobs : [])
      .filter((job: any) => job && typeof job.id === "string" && isRemoteInternalEngineTool(job.engine) && ["queued", "running", "succeeded", "failed", "cancelled"].includes(job.state))
      .slice(0, 8)
      .map((job: any) => ({
        id: job.id,
        engine: job.engine,
        state: job.state as NexusEngineJob["state"],
        progress: Math.max(0, Math.min(100, Number(job.progress) || 0)),
        message: String(job.message || "Background creative task accepted.").slice(0, 500),
        sceneTitle: String(job.sceneTitle || "AI Director background task").slice(0,160)
      }));
    if (!accepted.length) return;
    setGenerationJobs(old => [...accepted.filter(job => !old.some(item => item.id === job.id)), ...old].slice(0, 30));
  }
  const importedGenerationOutputs = useRef<Set<string>>(new Set());
  const generationRefreshInFlight = useRef<Set<string>>(new Set());
  async function refreshGenerationJob(job:NexusEngineJob & {sceneTitle:string}) {
    if (generationRefreshInFlight.current.has(job.id)) return;
    generationRefreshInFlight.current.add(job.id);
    let reservedUrl = "";
    let reservedObjectUrl = "";
    try {
      const latest=await getEngineJob(job.engine,job.id);
      setGenerationJobs(old=>old.map(item=>item.id===job.id?{...item,...latest,metadata:{...(item.metadata||{}),...(latest.metadata||{})},sceneTitle:job.sceneTitle}:item));
      if (latest.state === "failed" && job.metadata?.productionRunId && job.metadata?.productionSceneId) {
        checkpointProductionScene(String(job.metadata.productionRunId), String(job.metadata.productionSceneId), { state: "failed", progress: latest.progress, error: latest.error || latest.message });
      }
      if (latest.state === "succeeded" && !latest.output?.url && job.metadata?.productionRunId && job.metadata?.productionSceneId && job.engine === "video") {
        checkpointProductionScene(String(job.metadata.productionRunId), String(job.metadata.productionSceneId), { state: "failed", progress: 100, error: "The worker reported success but did not return a downloadable video output." });
      }
      if(latest.state==="failed" && job.engine==="audio" && job.sceneTitle.startsWith("Audio · ")){
        const title=job.sceneTitle.slice(8);
        const preset=createSceneAudioPreset({title,visual:"Original local fallback audio for the approved scene",narration:"",searchTerms:[],duration:12});
        const blob=await generateNexusAudio(preset);
        const safeName=("nexus-"+title).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70)||"audio-fallback";
        const file=new File([blob],safeName+"-local-fallback.wav",{type:"audio/wav"});
        const objectUrl=URL.createObjectURL(file);
        const created:MediaAsset={id:uid(),name:title+" · Local audio fallback",kind:"audio",duration:preset.duration,mimeType:"audio/wav",file,objectUrl,source:{type:"generated",creator:"NEXUS local procedural audio synthesizer",attribution:"Original audio generated locally after the remote provider was unavailable."}};
        const target=clips.find(item=>item.aiScene?.title===title);
        const start=target?.start??timelineDuration(clips);
        const clip:TimelineClip={id:uid(),assetId:created.id,trackId:"audio-1",start,sourceIn:0,sourceOut:preset.duration,label:created.name,gain:1,muted:false,fadeIn:.12,fadeOut:.25,speed:1};
        setAssets(old=>[...old,created]);
        applyClipChange([...clips,clip],"Remote audio provider failed; original local fallback added to the timeline.");
        setSelected(clip.id);setPlayhead(start);
        setAiReply("The connected audio provider could not complete this request. NEXUS created an original local audio fallback instead; no generated provider audio was claimed.");
        return;
      }
      if(latest.state==="succeeded" && latest.metadata && job.engine==="ytdlp") {
        const title=String(latest.metadata.title||"Reference media");
        const duration=Number(latest.metadata.duration);
        setAiReply("Reference source metadata retrieved: "+title+(Number.isFinite(duration)&&duration>0?" · "+Math.round(duration)+" seconds":"")+".");
        setEngineReport(old=>[...old,"Reference metadata retrieved: "+title]);
        return;
      }
      if(latest.state!=="succeeded" || !latest.output?.url || job.engine==="render") return;
      const assetProxyUrl=job.engine==="audio"&&latest.output.assetId?"/api/audio-assets?id="+encodeURIComponent(latest.output.assetId):"";
      const url=assetProxyUrl||latest.output.url;
      if(!assetProxyUrl&&!/^https:\/\//i.test(url)) throw new Error("Worker output must use a secure HTTPS URL.");
      if(importedGenerationOutputs.current.has(url) || assets.some(item=>item.source?.type==="generated"&&item.source.pageUrl===url)) return;
      importedGenerationOutputs.current.add(url); reservedUrl=url;
      const response=await fetch(url,{headers:{Accept:"image/*,video/*,audio/*"}});
      if(!response.ok) throw new Error("Generated output could not be downloaded (HTTP "+response.status+").");
      const blob=await response.blob();
      const declared=(latest.output.mimeType||"").split(";")[0].trim().toLowerCase();
      const actual=(blob.type||"").split(";")[0].trim().toLowerCase();
      const mimeType=!actual || actual==="application/octet-stream" ? declared : actual;
      if(!mimeType || mimeType==="application/octet-stream") throw new Error("The worker did not provide a verifiable media MIME type. The output was not imported.");
      const expectedKind=getInternalEngineOutputKind(job.engine,mimeType);
      if(!expectedKind) throw new Error("The completed background task returned an unsupported media type ("+mimeType+"). Nothing was added to the project.");
      const extension=mimeType.split("/")[1]?.replace(/[^a-z0-9.+-]/gi,"")||"bin";
      const safeName=job.sceneTitle.replace(/[^a-z0-9-_]+/gi,"-").slice(0,70)||"nexus";
      const file=new File([blob],safeName+"-generated."+extension,{type:mimeType});
      const objectUrl=URL.createObjectURL(file);
      reservedObjectUrl=objectUrl;
      let mediaDuration=5;
      if(expectedKind!=="image") {
        const probe=document.createElement(expectedKind);
        probe.preload="metadata"; probe.src=objectUrl;
        try {
          mediaDuration=await new Promise<number>((resolve,reject)=>{
            const timer=window.setTimeout(()=>reject(new Error("Generated media metadata could not be read. The output was downloaded but not imported.")),12000);
            probe.onloadedmetadata=()=>{window.clearTimeout(timer);resolve(Number.isFinite(probe.duration)&&probe.duration>0?probe.duration:0);};
            probe.onerror=()=>{window.clearTimeout(timer);reject(new Error("Generated media could not be decoded by this browser. It was not added to the timeline."));};
          });
        } finally { probe.removeAttribute("src");probe.load(); }
      }
      if(expectedKind!=="image"&&mediaDuration<=0) throw new Error("Generated media has no usable duration.");
      const created:MediaAsset={id:uid(),name:job.sceneTitle+" · NEXUS generated",kind:expectedKind,duration:expectedKind==="image"?5:mediaDuration,mimeType:file.type,file,objectUrl,source:{type:"generated",pageUrl:url,creator:"NEXUS AI"}};
      const extraStemAssets:MediaAsset[]=[];
      const stemOutputs=job.engine==="audio"&&latest.metadata?.provider==="disband"&&Array.isArray(latest.metadata.stems)?latest.metadata.stems as Array<{name?:string;url?:string;mimeType?:string;assetId?:string}>:[];
      for(const stem of stemOutputs){
        const stemUrl=stem.assetId?"/api/audio-assets?id="+encodeURIComponent(stem.assetId):stem.url;
        if(!stemUrl||stemUrl===url||(!stem.assetId&&!/^https:\/\//i.test(stemUrl))) continue;
        const stemResponse=await fetch(stemUrl,{headers:{Accept:"audio/*"}});
        if(!stemResponse.ok) continue;
        const stemBlob=await stemResponse.blob();
        const stemMime=(stemBlob.type||stem.mimeType||"").split(";")[0].trim().toLowerCase();
        if(!stemMime.startsWith("audio/")) continue;
        const stemLabel=String(stem.name||"stem").replace(/[^a-z0-9_-]/gi,"-").slice(0,40);
        const stemFile=new File([stemBlob],safeName+"-"+stemLabel+".mp3",{type:stemMime});
        const stemObjectUrl=URL.createObjectURL(stemFile);
        const stemProbe=document.createElement("audio");stemProbe.preload="metadata";stemProbe.src=stemObjectUrl;
        const stemDuration=await new Promise<number>(resolve=>{const timer=window.setTimeout(()=>resolve(mediaDuration),8000);stemProbe.onloadedmetadata=()=>{window.clearTimeout(timer);resolve(Number.isFinite(stemProbe.duration)&&stemProbe.duration>0?stemProbe.duration:mediaDuration);};stemProbe.onerror=()=>{window.clearTimeout(timer);resolve(mediaDuration);};});
        stemProbe.removeAttribute("src");stemProbe.load();
        extraStemAssets.push({id:uid(),name:job.sceneTitle+" · "+String(stem.name||"Audio stem"),kind:"audio",duration:stemDuration,mimeType:stemMime,file:stemFile,objectUrl:stemObjectUrl,source:{type:"generated",pageUrl:stem.url,creator:"Disband audio stem separation",attribution:"Separated from the user's selected source audio."}});
      }
      setAssets(old=>[...old,created,...extraStemAssets]);
      const sceneTitle=job.sceneTitle.startsWith("Scene · ")?job.sceneTitle.slice(8):"";
      const audioSceneTitle=job.sceneTitle.startsWith("Audio · ")?job.sceneTitle.slice(8):"";
      const isAIVoiceover=job.sceneTitle.startsWith("AI Voiceover · ");
      const stemSourceName=job.sceneTitle.startsWith("Stems · ")?job.sceneTitle.slice(8):"";
      const stemSourceAsset=stemSourceName?assets.find(item=>item.name===stemSourceName):undefined;
      const stemSourceClip=stemSourceAsset?clips.find(item=>item.assetId===stemSourceAsset.id):undefined;
      const sceneFallback=sceneTitle?clips.find(item=>item.aiScene?.title===sceneTitle):undefined;
      const audioSceneFallback=audioSceneTitle?clips.find(item=>item.aiScene?.title===audioSceneTitle):undefined;
      if(sceneFallback){
        const replacement:TimelineClip={...sceneFallback,assetId:created.id,sourceIn:0,sourceOut:expectedKind==="image"?Math.max(.5,clipDuration(sceneFallback)):created.duration,label:sceneTitle+" · AI generated",aiScene:{...sceneFallback.aiScene!,sourceType:"generated"}};
        applyClipChange(clips.map(item=>item.id===sceneFallback.id?replacement:item),"Generated scene media replaced its editable placeholder.");
        setSelected(sceneFallback.id);setPlayhead(sceneFallback.start);
        setAiReply("Generated "+expectedKind+" imported and automatically replaced the placeholder for “"+sceneTitle+"”. The scene stays in its planned timeline position.");
      } else {
        const isBackground=job.sceneTitle.startsWith("Project background · ");
        const replaceMatch=job.sceneTitle.match(/^Project background · Replace ([a-zA-Z0-9-]+) · /);
        const replaceLayerId=replaceMatch?.[1];
        const existingTarget=replaceLayerId?imageLayers.find(layer=>layer.id===replaceLayerId):undefined;
        if(replaceLayerId && existingTarget && expectedKind==="image") {
          recordProjectHistory();
          setImageLayers(old=>old.map(layer=>layer.id===replaceLayerId?{...layer,assetId:created.id,generationPrompt:job.sceneTitle,generationJobId:job.id}:layer));
          setSelectedImageLayer(replaceLayerId);
          setAiReply("Replacement image imported and swapped into the selected layer. Its timing, position, scale, opacity and stacking role were preserved.");
        } else if(isBackground && expectedKind==="image") {
          recordProjectHistory();
          const background:TimelineImageLayer={id:uid(),assetId:created.id,trackId:"image-1",start:Math.max(0,playhead),duration:Math.max(5,selectedClip?selectedClip.start+clipDuration(selectedClip)-playhead:duration-playhead),x:50,y:50,scale:1,rotation:0,opacity:1,visible:true,locked:false,fit:"cover",generationPrompt:job.sceneTitle,generationJobId:job.id};
          setImageLayers(old=>[...old,background]);
          setSelectedImageLayer(background.id);
          setAiReply("Generated background imported as a full-frame image layer beneath your footage. It is editable on the Images & Stickers track.");
        } else {
          const clip:TimelineClip={id:uid(),assetId:created.id,trackId:expectedKind==="audio"?(isAIVoiceover?"audio-4":"audio-1"):"video-1",start:audioSceneFallback?audioSceneFallback.start:stemSourceClip?stemSourceClip.start:isBackground||isAIVoiceover?Math.max(0,playhead):timelineDuration(clips),sourceIn:0,sourceOut:created.duration,label:isAIVoiceover?"AI Voiceover":created.name,gain:1,muted:false};
          applyClipChange([...clips,clip],isBackground?"Generated background clip imported at the playhead.":"Generated "+expectedKind+" added to the editable timeline.");
          setSelected(clip.id);setPlayhead(clip.start);
          setAiReply("Generated "+expectedKind+" imported into the project and added to the timeline. You can now edit it.");
        }
      }
      setPage("editor"); setEditorView("workspace");
      if (job.metadata?.productionRunId && job.metadata?.productionSceneId && job.engine === "video") {
        checkpointProductionScene(String(job.metadata.productionRunId), String(job.metadata.productionSceneId), { state: "succeeded", progress: 100, outputUrl: url, outputMimeType: mimeType });
      }
      if(extraStemAssets.length) setAiReply("Disband separated the source into "+(extraStemAssets.length+1)+" audio stems. The primary stem is on the timeline; the other stems are available in your media library.");
    } catch(error) {
      if(reservedObjectUrl) URL.revokeObjectURL(reservedObjectUrl);
      if(reservedUrl) importedGenerationOutputs.current.delete(reservedUrl);
      const message = error instanceof Error ? error.message : "Could not refresh this generation job.";
      setGenerationJobs(old => old.map(item => item.id === job.id ? { ...item, state: "failed", error: message, message } : item));
      if (job.metadata?.productionRunId && job.metadata?.productionSceneId) {
        checkpointProductionScene(String(job.metadata.productionRunId), String(job.metadata.productionSceneId), { state: "failed", progress: job.progress, error: message });
      }
      setAiReply(message);
    } finally {
      generationRefreshInFlight.current.delete(job.id);
    }
  }
  async function importAIMediaFiles(fileList:FileList|null) {
    const incoming=Array.from(fileList||[]).slice(0,20);
    const created:MediaAsset[]=[];
    for(const file of incoming) {
      const kind:MediaAsset["kind"]=file.type.startsWith("video/")?"video":file.type.startsWith("audio/")?"audio":file.type.startsWith("image/")?"image":"image";
      if(!file.type.startsWith("video/")&&!file.type.startsWith("audio/")&&!file.type.startsWith("image/"))continue;
      const objectUrl=URL.createObjectURL(file);
      const duration=kind==="image"?5:await new Promise<number>(resolve=>{
        const media=document.createElement(kind==="video"?"video":"audio");
        let settled=false;
        const finish=(value:number)=>{if(settled)return;settled=true;media.removeAttribute("src");media.load();resolve(Number.isFinite(value)&&value>0?value:5);};
        media.preload="metadata";media.onloadedmetadata=()=>finish(media.duration);media.onerror=()=>finish(5);
        media.src=objectUrl;window.setTimeout(()=>finish(5),8000);
      });
      created.push({id:uid(),name:file.name,kind,duration,mimeType:file.type,file,objectUrl,source:{type:"personal"}});
    }
    if(!created.length){setAiChatMessages(old=>[...old,{role:"assistant",text:"I couldn't find supported image, video or audio files in that selection."}]);return;}
    setAssets(old=>[...old,...created]);
    void Promise.all(created.map(item=>saveMediaAsset(item))).catch(()=>setDraftSaveStatus("Some newly imported AI Studio media could not be backed up on this device."));
    setAiChatMessages(old=>[...old,{role:"assistant",text:"Added "+created.length+" media item(s) to this project. I'm using them to refresh the asset checklist; choose which ones should be used, generated or sourced."}]);
    if(aiPlan)setAiAssetChecklist(buildAIAssetChecklist(aiPlan.scenes,[...assets,...created]));
  }
  function updateAIAssetNeed(id:string,patch:Partial<AIAssetChecklistItem>) {
    setAiAssetChecklist(old=>old.map(item=>item.id===id?{...item,...patch}:item));
  }
  async function buildAIProjectTimeline(productionRunId?: string, restoredPlan?: NonNullable<typeof aiPlan>, productionRunOverride?: NexusProductionRun) {
    const plan = restoredPlan || aiPlan;
    if (!plan || productionExecutorActive.current) return;
    productionExecutorActive.current = true;
    const checklist = restoredPlan ? buildAIAssetChecklist(plan.scenes, assets) : aiAssetChecklist.length ? aiAssetChecklist : buildAIAssetChecklist(plan.scenes, assets);
    const productionRun = productionRunOverride || productionRuns.find(run => run.id === productionRunId);
    recordProjectHistory();
    setPage("editor"); setEditorView("workspace"); setAiWorkspaceOpen(true);
    setAiWorkflowStage("editing"); setActiveTool("media"); setToolPanelOpen(true);
    setAiReply("NEXUS is opening the workspace and preparing the first media operation. Watch the tools, media library and timeline as each real project change is applied.");
    const kickoff=await beginAILiveAction("media","Opening the media workspace","Preparing your selected media and scene requirements.");
    finishAILiveAction(kickoff);
    const visualAssets = assets.filter(item => item.kind === "video" || item.kind === "image");
    const defaultSceneLength = plan.duration / plan.scenes.length;
    const additions: MediaAsset[] = [];
    const newClips: TimelineClip[] = [];
    const newTextLayers: TimelineTextLayer[] = [];
    let cursor = timelineDuration(clips);
    let queuedGenerationCount = 0;
    let generatedImageCount = 0;
    const pendingWorkerImages: { scene: any; sceneId?: string; sceneIndex: number; clipId: string; duration: number }[] = [];
    let yieldAfterScene = false;
    for (const [index, scene] of plan.scenes.entries()) {
      if (productionPauseRequested.current) break;
      const productionScene = productionRun?.scenes[index];
      if (productionScene && (productionScene.state === "succeeded" || productionScene.state === "skipped" || productionScene.state === "failed" || productionScene.state === "running")) continue;
      const sceneLength = scene.duration || defaultSceneLength;
      const terms = scene.searchTerms.join(" ").toLowerCase().split(/[^a-z0-9]+/).filter(word => word.length > 3);
      const mediaActionId=await beginAILiveAction("media","Finding media · "+scene.title,"Checking your supplied files and the media choice you approved.");
      const checklistItem = checklist.find(item => item.sceneIndex === index && item.kind === "visual");
      const audioChecklistItem = checklist.find(item => item.sceneIndex === index && item.kind === "audio");
      let chosen = checklistItem?.action === "existing"
        ? visualAssets.find(item => item.id === checklistItem.assetId)
        : checklistItem?.action === "generate" || checklistItem?.action === "skip" || checklistItem?.action === "source" ? undefined
        : visualAssets.find(item => terms.some(word => item.name.toLowerCase().includes(word)));
      if (!chosen && checklistItem?.action !== "generate" && checklistItem?.action !== "skip" && checklistItem?.action !== "existing") {
        try {
          const online = await searchWikimediaCommons(checklistItem?.query || scene.searchTerms[0] || scene.visual);
          const candidate = online.find(item => item.mediaKind === "video" || item.mediaKind === "image");
          if (candidate) {
            const response = await fetch(candidate.downloadUrl);
            if (response.ok) {
              const blob = await response.blob();
              const file = new File([blob], candidate.fileName || "nexus-sourced-media", { type: blob.type || candidate.mimeType });
              chosen = { id: uid(), name: candidate.title, kind: candidate.mediaKind, duration: candidate.mediaKind === "image" ? sceneLength : 5, mimeType: file.type, file, objectUrl: URL.createObjectURL(file), source: { type: "commons", pageUrl: candidate.pageUrl, creator: candidate.creator, license: candidate.license, licenseUrl: candidate.licenseUrl, attribution: candidate.attribution } };
              additions.push(chosen);
            }
          }
        } catch { /* use the honest native scene fallback below */ }
      }
      if (!chosen) {
        const safeTitle = escapeXml(scene.title.slice(0, 90));
        const safeTopic = escapeXml(plan.title.slice(0, 120));
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#17143c"/><stop offset="1" stop-color="#07566b"/></linearGradient></defs><rect width="1080" height="1920" fill="url(#g)"/><circle cx="850" cy="320" r="300" fill="#8c70ff" opacity=".18"/><circle cx="120" cy="1600" r="380" fill="#20d7dc" opacity=".13"/><text x="90" y="820" fill="#9eeaf1" font-family="Arial" font-size="38" letter-spacing="9">NEXUS EDITOR</text><text x="90" y="980" fill="white" font-family="Arial" font-size="76" font-weight="700">' + safeTitle + '</text><foreignObject x="90" y="1060" width="900" height="360"><div xmlns="http://www.w3.org/1999/xhtml" style="font:32px Arial;color:#e5e7ff;line-height:1.4">' + safeTopic + '</div></foreignObject><text x="90" y="1770" fill="#b5b6d9" font-family="Arial" font-size="26">EDITABLE PROJECT STARTER · SCENE ' + (index + 1) + '</text></svg>';
        const file = new File([svg], 'nexus-scene-' + (index + 1) + '.svg', { type: "image/svg+xml" });
        const objectUrl = URL.createObjectURL(file);
        chosen = { id: uid(), name: scene.title + " · Native scene", kind: "image", duration: sceneLength, mimeType: "image/svg+xml", file, objectUrl, source: { type: "generated", attribution: "Created inside NEXUS Editor from editable project brief" } };
        additions.push(chosen);
      }
      finishAILiveAction(mediaActionId,"done",chosen.name+" is ready for the scene.");
      if (chosen.source?.type === "personal" || chosen.source?.type === "commons" || checklistItem?.action === "existing") checkpointProductionScene(productionRun?.id, productionScene?.id, {
        state: "succeeded", progress: 100, outputMimeType: chosen.mimeType, assetId: chosen.id,
        sourceType: chosen.source?.type === "commons" ? "commons" : "personal",
        ...(chosen.source?.type === "commons" ? { sourcePageUrl: chosen.source.pageUrl, sourceLicense: chosen.source.license, sourceAttribution: chosen.source.attribution, sourceCreator: chosen.source.creator } : {})
      });
      if(additions.some(item=>item.id===chosen!.id)){
        setAssets(old=>old.some(item=>item.id===chosen!.id)?old:[...old,chosen!]);
        void saveMediaAsset(chosen!).catch(()=>setDraftSaveStatus("Some AI-created media could not be backed up on this device."));
      }
      const sourceDuration = chosen.kind === "image" ? sceneLength : Math.min(sceneLength, Math.max(0.5, chosen.duration || sceneLength));
      const clipActionId=await beginAILiveAction("edit","Placing scene · "+scene.title,"Adding "+chosen.name+" to the video track at "+clock(cursor)+".");
      const createdClip:TimelineClip={ id: uid(), assetId: chosen.id, trackId: "video-1", start: cursor, sourceIn: 0, sourceOut: sourceDuration, label: scene.title, aiScene: { ...(productionScene ? { productionSceneId: productionScene.id } : {}), title: scene.title, visual: scene.visual, narration: scene.narration, sourceType: chosen.source?.type === "commons" ? "commons" : chosen.source?.type === "personal" ? "personal" : "native-fallback" } };
      const createdTitle:TimelineTextLayer={ id: uid(), productionSceneId: productionScene?.id, trackId: "text-1", start: cursor, duration: Math.min(sourceDuration, 4), text: scene.title, color: "#ffffff", fontSize: 44, fontFamily: "Arial", x: 50, y: 78 };
      newClips.push(createdClip);
      newTextLayers.push(createdTitle);
      setClips(old=>[...old,createdClip]);
      setTextLayers(old=>[...old,createdTitle]);
      setSelected(createdClip.id);
      setPlayhead(cursor);
      finishAILiveAction(clipActionId,"done","Scene clip and title are now visible on the real timeline.");
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
      if (checklistItem?.action !== "skip" && checklistItem?.action !== "source" && checklistItem?.action !== "existing" && chosen.source?.attribution?.includes("Created inside NEXUS Editor")) {
        const engine: "image" | "video" | null = engineAvailability?.engines?.video?.configured ? "video" : engineAvailability?.engines?.image?.configured ? "image" : null;
        if (engine === "image") {
          pendingWorkerImages.push({ scene, sceneId: productionScene?.id, sceneIndex: index, clipId: newClips[newClips.length - 1].id, duration: sourceDuration });
          checkpointProductionScene(productionRun?.id, productionScene?.id, { state: "running", engine: "image", progress: 0 });
          yieldAfterScene = true;
        } else if (engine === "video") {
          try {
            const job = await submitEngineJob("video", scene.visual + ". Create a clean, usable visual asset for this exact storyboard scene; no text, captions, logos or watermarks.", {
              sceneTitle: scene.title, projectName: plan.title, duration: sourceDuration, aspectRatio, style: aiStyle,
              target: "replace-ai-scene-placeholder", sceneIndex: index, source: "nexus-project-aware-brain",
              productionRunId: productionRun?.id, productionSceneId: productionScene?.id,
              negativePrompt: "watermarks, captions, logos, unreadable text, distorted anatomy"
            });
            setGenerationJobs(old => [{ ...job, metadata: { ...(job.metadata || {}), productionRunId: productionRun?.id, productionSceneId: productionScene?.id }, sceneTitle: "Scene · " + scene.title }, ...old.filter(item => item.id !== job.id)]);
            checkpointProductionScene(productionRun?.id, productionScene?.id, { state: "running", engine: "video", jobId: job.id, progress: job.progress });
            queuedGenerationCount += 1;
            yieldAfterScene = true;
          } catch (error) {
            checkpointProductionScene(productionRun?.id, productionScene?.id, { state: "failed", progress: 0, error: error instanceof Error ? error.message : "Video worker unavailable; retry this scene when the provider is ready." });
            setEngineReport(old => [...old, "Video generation not queued for " + scene.title + ": " + (error instanceof Error ? error.message : "worker unavailable")]);
            yieldAfterScene = true;
          }
        } else {
          checkpointProductionScene(productionRun?.id, productionScene?.id, { state: "skipped", progress: 100, error: "No compatible image or video worker is configured; an editable native scene placeholder was kept." });
        }
      }
      if (checklistItem?.action === "skip" || (checklistItem?.action === "source" && chosen.source?.type !== "commons")) {
        if (productionScene && productionScene.state === "pending") checkpointProductionScene(productionRun?.id, productionScene.id, { state: "skipped", progress: 100, error: checklistItem?.action === "skip" ? "The asset was skipped by the approved plan." : "No reusable licensed source was found; the editable native fallback was kept." });
      }
      if (audioChecklistItem?.action !== "skip") {
        const audioActionId = await beginAILiveAction("audio", "Finding audio · " + scene.title, "Checking approved project audio, searching licensed sources, then using the connected NEXUS audio providers.");
        let audioAsset: MediaAsset | undefined = audioChecklistItem?.action === "existing"
          ? assets.find(item => item.id === audioChecklistItem.assetId && item.kind === "audio")
          : undefined;
        if (!audioAsset && audioChecklistItem?.action !== "generate" && audioChecklistItem?.action !== "existing") {
          try {
            const query = audioChecklistItem?.query || scene.audioCueType || (scene.title + " background music");
            const onlineAudio = await searchWikimediaCommonsAudio(query);
            const candidate = onlineAudio[0];
            if (candidate) {
              const response = await fetch(candidate.downloadUrl);
              if (!response.ok) throw new Error("Online audio download failed.");
              const blob = await response.blob();
              const mimeType = (blob.type || candidate.mimeType).split(";")[0].trim().toLowerCase();
              if (!mimeType.startsWith("audio/")) throw new Error("Online source did not return a valid audio file.");
              const file = new File([blob], candidate.fileName || "nexus-licensed-audio", { type: mimeType });
              const objectUrl = URL.createObjectURL(file);
              const probe = document.createElement("audio");
              probe.preload = "metadata"; probe.src = objectUrl;
              let audioDuration = await new Promise<number>(resolve => {
                const timer = window.setTimeout(() => resolve(0), 9000);
                probe.onloadedmetadata = () => { window.clearTimeout(timer); resolve(Number.isFinite(probe.duration) && probe.duration > 0 ? probe.duration : 0); };
                probe.onerror = () => { window.clearTimeout(timer); resolve(0); };
              });
              probe.removeAttribute("src"); probe.load();
              if (audioDuration <= 0) audioDuration = Math.max(1, sceneLength);
              audioAsset = { id: uid(), name: candidate.title, kind: "audio", duration: audioDuration, mimeType, file, objectUrl, source: { type: "commons", pageUrl: candidate.pageUrl, creator: candidate.creator, license: candidate.license, licenseUrl: candidate.licenseUrl, attribution: candidate.attribution } };
              setAssets(old => [...old, audioAsset!]);
              void saveMediaAsset(audioAsset).catch(() => setDraftSaveStatus("Sourced audio is available in this session but could not be backed up on this device."));
            }
          } catch (error) {
            setEngineReport(old => [...old, "Online audio search did not complete for " + scene.title + ": " + (error instanceof Error ? error.message : "source unavailable")]);
          }
        }
        if (!audioAsset && (audioChecklistItem?.action === "auto" || audioChecklistItem?.action === "generate" || !audioChecklistItem)) {
          if (engineAvailability?.engines?.audio?.configured) {
            try {
              const job = await submitEngineJob("audio", "Create original, scene-matched audio for: " + scene.title + ". Visual direction: " + scene.visual + ". Narration context: " + scene.narration + ". Audio direction: " + (scene.audioCueType || "cinematic background music") + ". Make a clean, editable music or sound-effect asset with no speech or copyrighted melody.", {
                provider: "stable-audio", task: /music|score|song|background|ambience|ambient|theme/i.test(scene.audioCueType || "") ? "music" : "sfx", instrumental: true, sceneTitle: scene.title, projectName: plan.title, duration: Math.min(30, Math.max(3, sceneLength)),
                target: "add-audio-under-scene", sceneIndex: index, timelineStart: cursor, source: "nexus-ai-director"
              });
              setGenerationJobs(old => [{ ...job, sceneTitle: "Audio · " + scene.title }, ...old.filter(item => item.id !== job.id)]);
              queuedGenerationCount += 1;
              audioAsset = undefined;
            } catch (error) {
              setEngineReport(old => [...old, "NEXUS audio generation could not be queued for " + scene.title + ": " + (error instanceof Error ? error.message : "engine unavailable") + ". Switching to the local original-audio fallback."]);
              try {
                const preset = createSceneAudioPreset({ ...scene, duration: Math.min(12, sceneLength) });
                const blob = await generateNexusAudio(preset);
                const safeName = ("nexus-" + scene.title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
                const file = new File([blob], safeName + ".wav", { type: "audio/wav" });
                const objectUrl = URL.createObjectURL(file);
                audioAsset = { id: uid(), name: scene.title + " · Original audio", kind: "audio", duration: preset.duration, mimeType: "audio/wav", file, objectUrl, source: { type: "generated", creator: "NEXUS local procedural audio synthesizer", attribution: "Original procedural audio generated locally by NEXUS Editor" } };
                setAssets(old => [...old, audioAsset!]);
                void saveMediaAsset(audioAsset).catch(() => setDraftSaveStatus("Generated audio is available in this session but could not be backed up on this device."));
              } catch (fallbackError) {
                setEngineReport(old => [...old, "Local audio fallback also failed for " + scene.title + ": " + (fallbackError instanceof Error ? fallbackError.message : "audio unavailable")]);
              }
            }
          } else {
            if (audioChecklistItem?.action === "generate" || audioChecklistItem?.action === "auto" || !audioChecklistItem) {
              if (audioChecklistItem?.action === "generate" || audioChecklistItem?.action === "auto") {
                setEngineReport(old => [...old, "NEXUS Audio Router is not connected; used the local NEXUS audio fallback for " + scene.title + "."]);
              }
              try {
                const preset = createSceneAudioPreset({ ...scene, duration: Math.min(12, sceneLength) });
                const blob = await generateNexusAudio(preset);
                const safeName = ("nexus-" + scene.title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
                const file = new File([blob], safeName + ".wav", { type: "audio/wav" });
                const objectUrl = URL.createObjectURL(file);
                audioAsset = { id: uid(), name: scene.title + " · Original audio", kind: "audio", duration: preset.duration, mimeType: "audio/wav", file, objectUrl, source: { type: "generated", attribution: "Original procedural audio generated locally by NEXUS Editor" } };
                setAssets(old => [...old, audioAsset!]);
                void saveMediaAsset(audioAsset).catch(() => setDraftSaveStatus("Generated audio is available in this session but could not be backed up on this device."));
              } catch (error) {
                setEngineReport(old => [...old, "Audio fallback could not be generated for " + scene.title + ": " + (error instanceof Error ? error.message : "audio generation unavailable")]);
              }
            }
          }
        }
        if (audioAsset) {
          const audioClip: TimelineClip = { id: uid(), assetId: audioAsset.id, trackId: "audio-1", start: cursor, sourceIn: 0, sourceOut: Math.max(0.1, Math.min(audioAsset.duration || sceneLength, sceneLength)), label: audioAsset.name, gain: 1, muted: false, fadeIn: 0.12, fadeOut: 0.2, speed: 1, aiScene: { ...(productionScene ? { productionSceneId: productionScene.id } : {}), title: scene.title, visual: scene.visual, narration: scene.narration || "", sourceType: audioAsset.source?.type === "commons" ? "commons" : audioAsset.source?.type === "personal" ? "personal" : "generated" } };
          setClips(old => [...old, audioClip]);
          await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
          finishAILiveAction(audioActionId, "done", audioAsset.name + " was added to the audio track at " + clock(cursor) + ".");
        } else {
          finishAILiveAction(audioActionId, "done", "Audio generation/search was queued or no suitable licensed source was available.");
        }
      }
      cursor += sourceDuration;
      if (productionPauseRequested.current || yieldAfterScene) break;
    }
    setStatus(productionPauseRequested.current
      ? "Finishing the current scene's queued media work before saving the pause checkpoint."
      : "NEXUS added "+newClips.length+" scene(s) live to the timeline with editable title layers. Use Undo to reverse the complete AI build.");
    setSelected(newClips[0]?.id || null);
    setPlayhead(newClips[0]?.start || 0);
    setActiveTool("edit"); setActiveSubtool("select"); setAiWorkflowStage("editing"); setPage("editor"); setEditorView("workspace");
    for (const pending of pendingWorkerImages) {
      setGenerationBusy("image:storyboard:" + pending.scene.title);
      setAiReply("Generating scene image " + (generatedImageCount + 1) + " of " + pendingWorkerImages.length + " and importing it into your storyboard…");
      const generationActionId=await beginAILiveAction("media","Generating scene · "+pending.scene.title,"The image worker is creating the approved visual and will replace the timeline placeholder when ready.");
      try {
        const generatedAsset = await generateImageIntoProject(pending.scene.visual + ". Create a clean, usable visual asset for this exact storyboard scene; no text, captions, logos or watermarks.", "Scene · " + pending.scene.title, undefined, pending.clipId, [...clips, ...newClips]);
        const sceneIndex = pending.sceneIndex;
        checkpointProductionScene(productionRun?.id, pending.sceneId || productionRun?.scenes[sceneIndex]?.id, { state: "succeeded", progress: 100, engine: "image", assetId: generatedAsset.id, sourceType: "generated", outputMimeType: generatedAsset.mimeType });
        queuedGenerationCount += 1;
        generatedImageCount += 1;
      } catch (error) {
        const sceneIndex = pending.sceneIndex;
        checkpointProductionScene(productionRun?.id, pending.sceneId || productionRun?.scenes[sceneIndex]?.id, { state: "failed", progress: 0, error: error instanceof Error ? error.message : "Image generation unavailable; retry this scene when the provider is ready." });
        setEngineReport(old => [...old, "Image generation not completed for " + pending.scene.title + ": " + (error instanceof Error ? error.message : "worker unavailable")]);
      } finally { finishAILiveAction(generationActionId,"done","Scene generation request finished; the project keeps its editable fallback if generation was unavailable."); setGenerationBusy(null); }
    }
    setAiLiveAction(null); setActiveTool("edit"); setActiveSubtool("select"); setToolPanelOpen(false);
    const pausedAfterScene = productionPauseRequested.current;
    if (pausedAfterScene && productionRunId) {
      setProductionRuns(old => old.map(run => {
        if (run.id !== productionRunId || run.state !== "running") return run;
        try { return pauseProductionRun(run); } catch { return run; }
      }));
      setStatus("Production paused safely after the current scene. Completed scenes and checkpoints are preserved.");
    }
    productionExecutorActive.current = false;
    productionPauseRequested.current = false;
    setProductionExecutorIdleTick(value => value + 1);
    setAiReply(pausedAfterScene
      ? "The current scene has finished. NEXUS saved the pause checkpoint if more scenes remain; otherwise the draft is ready for review."
      : "Your storyboard is now on the timeline as editable clips. Existing media was matched where possible; " + generatedImageCount + " missing scene image(s) were generated and imported" + (pendingWorkerImages.length > generatedImageCount ? "; some image requests could not complete and their editable placeholders remain." : "") + (queuedGenerationCount > generatedImageCount ? " " + (queuedGenerationCount - generatedImageCount) + " additional video job(s) were queued." : "") + (pendingWorkerImages.length === 0 ? " Missing visuals remain as editable native placeholders because no image worker was configured." : "") + " You can select, reorder, split or replace the clips. No finished video has been rendered.");
  }
  async function createAIProjectPlan(briefOverride?: string) {
    const brief = (briefOverride ?? aiBrief).trim();
    if (!brief) { setAiReply("Describe the video you want to make first."); return; }
    const directorFabricContext = fabricDirectorContext;
    setFabricDirectorContext(null);
    setAiWorkflowStage("planning");
    setAiReply("NEXUS AI Director is planning your scenes…");
    try {
      const visualSamples = assets.length ? await captureVisualSamples(assets, 8) : [];
      const referenceWorkflow = buildReferenceContext(assets, mediaAnalyses, brief);
      const referenceFusion = buildReferenceFusion(referenceWorkflow, brief);
      const promptUnderstanding = understandDirectorPrompt(brief);
      const referenceDocuments = await Promise.all(aiFiles.slice(0,5).map(async file => ({ name:file.name.slice(0,180), mimeType:file.type || "text/plain", text:(await file.text()).slice(0,12000) })));
      const result = await askNexusDirector(brief, { mode: "create-storyboard", aspectRatio: aiFormat, style: aiStyle, assets: assets.map(item => ({name:item.name,kind:item.kind,source:item.source?.type})), referenceWorkflow, referenceFusion, referenceDocuments, visualSamples, promptUnderstanding, existingClips: clips.length, hasPersonalReference: assets.some(item => item.source?.type === "personal"), fabricIntelligence: directorFabricContext, audioTranscript: internalSpeechText.slice(0, 12000) });
      registerDirectorEngineJobs(result.engineJobs);
      const rawScenes = Array.isArray(result.plan.scenes) ? result.plan.scenes.slice(0, 8) : [];
      if (rawScenes.length < 3) throw new Error("The AI Director returned too few scenes. Please try the brief again.");
      const match = /\b(\d+)\s*(seconds?|secs?|s)\b/i.exec(brief);
      const target = match ? Math.min(180,Math.max(10,Number(match[1]))) : 30;
      const plannedScenes = rawScenes.map((scene,index) => ({ title: String(scene.title || "Scene " + (index+1)).slice(0, 64), visual: String(scene.visual || "Supporting visual").slice(0, 600), narration: String(scene.narration || "").slice(0, 900), searchTerms: Array.isArray(scene.searchTerms) && scene.searchTerms.length ? scene.searchTerms.slice(0,4).map((term:string)=>String(term).slice(0,100)) : [String(scene.visual || brief).slice(0,120)], fallback: "Editable NEXUS scene card until a generation worker is configured", duration: target / rawScenes.length, audioCueType: String(scene.audioCueType || "").slice(0,48) }));
      syncAIProductionPlan(brief.slice(0,72), plannedScenes);
      setAiPlan({title:brief.slice(0,72),duration:target,scenes:plannedScenes,sourcingNote:result.plan.userReferenceNeeded ? "A personal reference photo or video is needed to depict you accurately." : "NEXUS will search licensed media first; unavailable visuals remain editable placeholders."});
      setAiAssetChecklist(buildAIAssetChecklist(plannedScenes,assets));
      setAiWorkflowStage("review");
      setAiReply(result.plan.summary + " Review the scenes and approve before timeline changes are made.");
      setEngineReport(["AI Director ready",...result.plan.editPlan.map(step => step.action + " · " + step.target + ": " + step.details)]);
      setProjectName(brief.slice(0,48)); setAspectRatio(aiFormat); setActiveTool("media");
      return;
    } catch (error) {
      setEngineReport(["AI Director is using the available editing guidance",error instanceof Error ? error.message : "Please try again in a moment."]);
    }
    const words = brief.toLowerCase();
    const duration = /\b(\d+)\s*(seconds?|secs?|s)\b/.exec(words);
    const totalSeconds = Math.min(180, Math.max(15, duration ? Number(duration[1]) : 30));
    const topic = brief.replace(/\b(create|make|build|a|an|video|about|for|me|please|of)\b/gi, " ").replace(/\s+/g, " ").trim() || brief;
    const sceneIdeas = [
      { title: "Opening hook", visual: "A strong establishing shot that introduces the subject", narration: "Start with a short hook that makes the viewer curious.", searchTerms: [topic + " cinematic establishing shot", topic + " wide shot"], fallback: "Animated title, gradient background and subtle motion graphics" },
      { title: "The story", visual: "A close-up or action shot that shows the main idea", narration: "Explain the central idea with one clear, memorable point.", searchTerms: [topic + " close up footage", topic + " action b roll"], fallback: "Layered shapes, icons and kinetic typography" },
      { title: "The detail", visual: "A supporting scene that adds context or emotion", narration: "Add a useful detail, example or emotional beat.", searchTerms: [topic + " people lifestyle footage", topic + " detail b roll"], fallback: "A simple illustrated scene with editable text callouts" },
      { title: "The payoff", visual: "A powerful final shot that resolves the story", narration: "End with the key message and a clear final thought.", searchTerms: [topic + " cinematic final shot", topic + " inspirational footage"], fallback: "Bold closing title card with animated shapes" }
    ];
    const scenes = sceneIdeas.map((scene, index) => ({ ...scene, title: scene.title, narration: scene.narration, visual: scene.visual, searchTerms: scene.searchTerms, duration: totalSeconds / sceneIdeas.length }));
    syncAIProductionPlan(topic.charAt(0).toUpperCase() + topic.slice(1), scenes);
    setAiPlan({ title: topic.charAt(0).toUpperCase() + topic.slice(1), duration: totalSeconds, scenes, sourcingNote: assets.length ? "Your imported media can be analysed and matched to these scenes in the next creation step." : "No personal media detected. Search approved stock/public-domain sources first; if suitable reusable media is unavailable, use the listed editor-native fallback scenes. Wikimedia Commons search is available in the editor media panel." });
    setAiAssetChecklist(buildAIAssetChecklist(scenes,assets));
    setAiWorkflowStage("review");
    setAiReply("The AI Brain is not configured yet, so NEXUS prepared a local storyboard fallback. Approved scenes will search reusable online media before using native title-card fallbacks.");
    setProjectName(topic.charAt(0).toUpperCase() + topic.slice(1));
    setAspectRatio(aiFormat);
    setActiveTool("media");
  }
  function applyReferencePlanToTimeline(plan: { scenes: { title: string; visual: string; narration: string; duration: number; searchTerms: string[]; assetMatches?: string[]; matchReason?: string; overlayText?: string; referenceStart?: number; referenceEnd?: number; transitionStyle?: "fade"|"zoom"|"wipe"|"slide"|"blur"|"none"; transitionDuration?: number; textX?: number; textY?: number; audioCueTime?: number; audioCueType?: string }[] }, context: ReturnType<typeof buildReferenceContext>) {
    const replacementAssets = assets.filter(item => {
      const role = context.find(entry => entry.id === item.id)?.role;
      return item.kind !== "audio" && role !== "reference video";
    });
    if (!replacementAssets.length) {
      setAiReply("I have prepared the reference edit plan, but I need replacement pictures or clips before I can build the new timeline. The reference video is kept as a style guide, not reused as replacement footage.");
      return false;
    }
    const audioSources = assets.filter(item => item.kind === "audio");
    const base = timelineDuration(clips);
    let cursor = base;
    const additions: TimelineClip[] = [];
    const textAdditions: TimelineTextLayer[] = [];
    const audioTrackIds = ["audio-1"];
    const usedAudioTracks = new Set(clips.filter(clip => clip.trackId === "audio-1").map(clip => clip.trackId));
    let sceneCount = 0;
    const sceneAssetUse = new Map<string, number>();
    const matchNotes: string[] = [];
    const sceneStarts: number[] = [];
    const plannedAudioCues: { time: number; type: string }[] = [];
    for (const [index, scene] of plan.scenes.slice(0, 8).entries()) {
      const ranked = rankSceneAssets(scene, replacementAssets, context, sceneAssetUse);
      const bestMatch = ranked[0];
      const chosen = bestMatch?.asset;
      if (chosen) {
        sceneAssetUse.set(chosen.id, (sceneAssetUse.get(chosen.id) || 0) + 1);
        matchNotes.push("Scene " + (index + 1) + " → " + chosen.name + " (" + (bestMatch?.confidence || "low") + " confidence)");
      }
      if (!chosen) continue;
      const referenceSpan = Number.isFinite(scene.referenceStart) && Number.isFinite(scene.referenceEnd) && (scene.referenceEnd as number) > (scene.referenceStart as number)
        ? Math.min(60, (scene.referenceEnd as number) - (scene.referenceStart as number)) : 0;
      const requestedLength = Math.max(1, Math.min(60, referenceSpan || Number(scene.duration) || 5));
      const availableLength = Math.max(0.5, Number(chosen.duration) || requestedLength);
      const sourceLength = chosen.kind === "image" ? requestedLength : Math.min(requestedLength, availableLength);
      const transitionStyle = scene.transitionStyle === "none" ? undefined : scene.transitionStyle || "fade";
      const transitionDuration = Math.min(1.5, Math.max(0, Number(scene.transitionDuration) || 0.35), sourceLength * 0.25);
      sceneStarts.push(cursor);
      const clip: TimelineClip = {
        id: uid(), assetId: chosen.id, trackId: "video-1", start: cursor,
        sourceIn: 0, sourceOut: sourceLength, label: scene.title || chosen.name,
        transitionIn: index === 0 || !transitionStyle ? 0 : transitionDuration,
        transitionOut: transitionStyle ? transitionDuration : 0, ...(transitionStyle ? { transitionStyle } : {}),
        fit: "cover", speed: 1,
        aiScene: { title: scene.title, visual: scene.visual, narration: scene.narration, sourceType: chosen.source?.type === "commons" ? "commons" : chosen.source?.type === "personal" ? "personal" : "native-fallback" }
      };
      additions.push(clip);
      const title = (scene.overlayText || scene.title || "").trim();
      if (title) textAdditions.push({
        id: uid(), trackId: "text-1", start: cursor, duration: Math.min(sourceLength, 4),
        text: title.slice(0, 180), color: "#ffffff", fontSize: 42, fontFamily: "Arial",
        x: Math.max(5, Math.min(95, Number(scene.textX) || 50)), y: Math.max(5, Math.min(95, Number(scene.textY) || 78)),
        align: "center", shadow: true, animation: "fade"
      });
      if (Number.isFinite(scene.audioCueTime)) plannedAudioCues.push({ time: Math.max(0, Number(scene.audioCueTime)), type: String(scene.audioCueType || "reference cue").slice(0, 48) });
      cursor += sourceLength;
      sceneCount++;
    }
    if (!additions.length) return false;
    const audioAdditions: TimelineClip[] = [];
    for (const [index, source] of audioSources.slice(0, 3).entries()) {
      const trackId = audioTrackIds.find(id => !usedAudioTracks.has(id)) || audioTrackIds[audioAdditions.length % audioTrackIds.length];
      usedAudioTracks.add(trackId);
      const length = Math.max(0.5, Number(source.duration) || 5);
      const cue = plannedAudioCues[index];
      const cueOffset = cue ? Math.min(Math.max(0, cursor - base - 0.5), cue.time) : 0;
      audioAdditions.push({
        id: uid(), assetId: source.id, trackId, start: base + cueOffset, sourceIn: 0,
        sourceOut: length, label: source.name + (cue ? " · " + cue.type : ""), gain: 0.75, muted: false,
        fadeIn: 0.4, fadeOut: 0.8, speed: 1
      });
    }
    applyClipChange([...clips, ...additions, ...audioAdditions], "AI reference edit assembled on the timeline.");
    setTextLayers(old => [...old, ...textAdditions]);
    setSelected(additions[0].id);
    setPlayhead(base);
    setProjectName(projectName || "NEXUS Reference Edit");
    setPage("editor"); setEditorView("workspace");
    setActiveTool("edit"); setActiveSubtool("select");
    setAiWorkflowStage("editing");
    setEngineReport(old => [...old, ...matchNotes, ...plannedAudioCues.map(cue => "Suggested audio cue at " + cue.time.toFixed(2) + "s · " + cue.type), "Reference timing is approximate; sparse frame samples cannot confirm exact cuts."]);
    setAiReply("I built an editable reference-inspired sequence with " + sceneCount + " visual scenes, " + textAdditions.length + " timed title layers and " + audioAdditions.length + " imported audio track(s). Scene durations, transition styles and title positions use the AI's approximate reference observations where available. Audio cue offsets are suggestions, not verified beat detection. Review the draft; it is not a finished export.");
    return true;
  }
  async function requestCoachAdvice(brief: string) {
    const visualSamples = assets.length ? await captureVisualSamples(assets, 8) : [];
    const result = await askNexusDirector(brief, {
      projectName,
      assetCount: assets.length,
      assets: assets.map(item => ({ name: item.name, kind: item.kind, source: item.source?.type })),
      referenceWorkflow: buildReferenceContext(assets, mediaAnalyses),
      visualSamples,
      clipCount: clips.length,
      selectedClip: selectedClip ? { id: selectedClip.id, label: selectedClip.label, trackId: selectedClip.trackId, start: selectedClip.start, duration: clipDuration(selectedClip), filter: selectedClip.filter, fit: selectedClip.fit, aiScene: selectedClip.aiScene?.title || null } : null,
      timelineSummary: { imageLayers: imageLayers.length, textLayers: textLayers.length, duration, playhead },
      conversation: aiChatMessages.slice(-8).map(message => ({ role: message.role, content: message.text })),
      editorCapabilities: aiContextSummary, currentStatus: status,
      activeTool, activeSubtool, aspectRatio,
      internalSpeechInsights: internalSpeechText.slice(0, 12000),
      speechSegmentCount: Object.values(internalTranscripts).reduce((sum, segments) => sum + segments.length, 0)
    });
    registerDirectorEngineJobs(result.engineJobs);
    const plan = result.plan;
    setEngineReport(["Creative coach reviewed your current project", ...plan.assetNeeds.map(item => "Suggested asset: " + item.kind + " — " + item.query + " (" + item.reason + ")")]);
    return plan.summary + (plan.editPlan.length ? "\n\nYour next steps:\n" + plan.editPlan.map((step,index) => (index+1) + ". " + step.action + " · " + step.target + ": " + step.details).join("\n") : "") + (plan.userReferenceNeeded ? "\n\nA reference photo or video would help represent your subject accurately." : "");
  }
  async function runAICommand(message?: string) {
    const rawRequest = (message ?? aiBrief).trim();
    const request = rawRequest.toLowerCase();
    if (!request) return;
    const respond = (text: string) => {
      setAiReply(text);
      setAiChatMessages(old => [...old, { role: "assistant" as const, text }].slice(-40));
    };
    if (aiMode === "teach") {
      if (!selectedClip) { respond("Teaching mode: import or add media, then select a timeline clip. I can then walk you through the controls that are currently available."); return; }
      if (/split|cut/.test(request)) { setActiveTool("edit"); setActiveSubtool("split"); respond("Teaching: move the playhead to the exact point inside the selected clip, then tap Split in the Edit ribbon. The two resulting pieces should appear on the timeline. I have highlighted the Split control; I have not changed the clip."); return; }
      if (/text|title/.test(request)) { setActiveTool("text"); setActiveSubtool("add"); respond("Teaching: open Text, choose Add text, then edit the wording, font, size and colour in the controls. The current text is still a preview overlay, not a saved timed text layer."); return; }
      respond("Teaching mode uses your current selection and tool. Try asking how to split a clip, add a title, or change the canvas ratio. I'll guide the steps instead of silently making the edit.");
      return;
    }
    if (aiMode === "ask") {
      respond("NEXUS AI Director is reviewing your brief and current project…");
      try {
        const visualSamples = assets.length ? await captureVisualSamples(assets, 8) : [];
        const result = await askNexusDirector(rawRequest, {
          projectName, assetCount: assets.length, assets: assets.map(item => ({ name: item.name, kind: item.kind, source: item.source?.type })),
          referenceWorkflow: buildReferenceContext(assets, mediaAnalyses), visualSamples,
          clipCount: clips.length, selectedClip: selectedClip ? { id: selectedClip.id, label: selectedClip.label, trackId: selectedClip.trackId, start: selectedClip.start, duration: clipDuration(selectedClip), filter: selectedClip.filter, fit: selectedClip.fit, aiScene: selectedClip.aiScene?.title || null } : null,
          selectedImageLayer: (() => { const layer=imageLayers.find(item=>item.id===selectedImageLayer); const media=layer?assets.find(item=>item.id===layer.assetId):undefined; return layer?{id:layer.id,assetName:media?.name||"Missing image asset",role:layer.fit==="cover"?"background":"overlay or sticker",start:layer.start,duration:layer.duration,x:layer.x,y:layer.y,scale:layer.scale,opacity:layer.opacity,visible:layer.visible,locked:layer.locked}:null; })(),
          selectedTextLayer: (() => { const layer=textLayers.find(item=>item.id===selectedTextLayer); return layer?{id:layer.id,text:layer.text.slice(0,180),start:layer.start,duration:layer.duration,x:layer.x,y:layer.y,visible:layer.visible,locked:layer.locked}:null; })(),
          timelineSummary: { imageLayers:imageLayers.length, textLayers:textLayers.length, duration, playhead },
          conversation: aiChatMessages.slice(-8).map(message => ({ role: message.role, content: message.text })),
          editorCapabilities: aiContextSummary, currentStatus: status,
          internalSpeechInsights: internalSpeechText.slice(0, 12000), speechSegmentCount: Object.values(internalTranscripts).reduce((sum, segments) => sum + segments.length, 0),
          activeTool, aspectRatio, hasPersonalReference: assets.some(item => item.source?.type === "personal")
        });
        registerDirectorEngineJobs(result.engineJobs);
        const plan = result.plan;
        respond(plan.summary + "\n\n" + plan.editPlan.map(step => step.action + " · " + step.target + ": " + step.details).join("\n") + (plan.userReferenceNeeded ? "\n\nA reference photo/video is needed to represent you accurately." : ""));
        setEngineReport(["AI Director ready", ...plan.assetNeeds.map(item => "Asset needed: " + item.kind + " — " + item.query + " (" + item.reason + ")")]);
      } catch (error) {
        respond(error instanceof Error ? error.message : "NEXUS AI Director is unavailable. Local editor commands remain available.");
      }
      return;
    }
    // NEXUS AI tool bridge: translate natural-language requests into real editor operations.
    // Local tools edit the current project immediately; model-worker jobs are only submitted when configured.
    const selectedKind = asset?.kind;
    const visualSelected = Boolean(selectedClip && selectedKind && selectedKind !== "audio");
    const normalized = request.replace(/[’']/g, "'").replace(/\s+/g, " ").trim();

    const multiStepPlan = planLiveEditInstruction(rawRequest);
    if (multiStepPlan) {
      if (multiStepPlan.unsupported.length) {
        respond("I understood part of that sequence, but I won't guess the unsupported step(s): " + multiStepPlan.unsupported.join(" · ") + ". Please rephrase those steps using supported editing actions; nothing has been changed.");
        return;
      }
      let plannedTarget: TimelineClip | null = selectedClip || null;
      for (const step of multiStepPlan.steps) {
        if (step.type === "select") {
          const query = step.target.toLowerCase();
          plannedTarget = clips.find(clip => clip.label.toLowerCase() === query) || clips.find(clip => clip.label.toLowerCase().includes(query)) || null;
          if (!plannedTarget) { respond("I couldn't find a timeline clip matching “" + step.target + "”. Nothing has been changed."); return; }
        } else if (["speed", "volume", "mute", "fade", "duplicate", "move"].includes(step.type) && !plannedTarget) {
          respond("That sequence needs a selected timeline clip before “" + step.label + "”. Select a clip first; nothing has been changed.");
          return;
        } else if (step.type === "duplicate" && plannedTarget) {
          plannedTarget = { ...plannedTarget, id: "planned-duplicate" };
        }
      }
      recordProjectHistory();
      setPage("editor"); setEditorView("workspace");
      let workingClips = [...clips];
      let workingTextLayers = [...textLayers];
      let currentTarget: TimelineClip | null = selectedClip || null;
      let workingPlayhead = playhead;
      let workingAspectRatio = aspectRatio;
      const applyBatchClipPatch = (patch: Partial<TimelineClip>) => {
        if (!currentTarget) throw new Error("Select a clip before applying this change.");
        const updated = { ...currentTarget, ...patch };
        workingClips = workingClips.map(clip => clip.id === currentTarget!.id ? updated : clip);
        currentTarget = updated;
        setClips(workingClips);
      };
      let completed = 0;
      let failedStep = "";
      for (const step of multiStepPlan.steps) {
        let createdTextId = "";
        const actionId = await beginAILiveAction(
          step.type === "title" ? "text" : step.type === "volume" || step.type === "mute" || step.type === "fade" ? "audio" : step.type === "ratio" ? "ratio" : "edit",
          step.label,
          "Step " + (completed + 1) + " of " + multiStepPlan.steps.length + " · applying to the current project."
        );
        try {
          switch (step.type) {
            case "select": {
              const query = step.target.toLowerCase();
              const match = workingClips.find(clip => clip.label.toLowerCase() === query) || workingClips.find(clip => clip.label.toLowerCase().includes(query));
              if (!match) throw new Error("Clip “" + step.target + "” was not found.");
              currentTarget = match;
              workingPlayhead = match.start;
              setSelected(match.id); setSelectedTextLayer(null); setPlayhead(match.start);
              setActiveTool("edit"); setActiveSubtool("select");
              break;
            }
            case "speed": applyBatchClipPatch({ speed: step.value }); setActiveTool("edit"); setActiveSubtool("speed"); break;
            case "volume": applyBatchClipPatch({ gain: step.value / 100 }); setActiveTool("audio"); setActiveSubtool("volume"); break;
            case "mute": applyBatchClipPatch({ muted: step.value }); setMuteClip(step.value); setActiveTool("audio"); setActiveSubtool("volume"); break;
            case "fade":
              applyBatchClipPatch(step.direction === "in" ? { fadeIn: step.seconds } : { fadeOut: step.seconds });
              setActiveTool("audio"); setActiveSubtool("fade");
              break;
            case "title": {
              const layer: TimelineTextLayer = {
                id: uid(), trackId: "text-1", start: workingPlayhead, duration: 5, text: step.text,
                color: "#ffffff", fontSize: 64, fontFamily: "Arial", x: 50, y: 50,
                backgroundColor: "transparent", padding: 12, align: "center", shadow: true
              };
              createdTextId = layer.id;
              workingTextLayers = [...workingTextLayers, layer];
              setTextLayers(workingTextLayers); setSelectedTextLayer(layer.id);
              setOverlayText(step.text); setTextColor("#ffffff"); setTextSize(64);
              setActiveTool("text"); setActiveSubtool("add");
              break;
            }
            case "ratio": workingAspectRatio = step.value; setAspectRatio(step.value); setActiveTool("ratio"); setActiveSubtool(step.value); break;
            case "duplicate": {
              if (!currentTarget) throw new Error("Select a clip before duplicating it.");
              const copy: TimelineClip = { ...currentTarget, id: uid(), start: currentTarget.start + clipDuration(currentTarget), label: currentTarget.label + " copy" };
              workingClips = [...workingClips, copy]; setClips(workingClips);
              currentTarget = copy; workingPlayhead = copy.start; setSelected(copy.id); setPlayhead(copy.start);
              setActiveTool("edit"); setActiveSubtool("select");
              break;
            }
            case "move": workingPlayhead = step.seconds; applyBatchClipPatch({ start: step.seconds }); setPlayhead(step.seconds); setActiveTool("edit"); break;
          }
          let verified = false;
          switch (step.type) {
            case "select": verified = Boolean(currentTarget && workingClips.some(clip => clip.id === currentTarget!.id)); break;
            case "speed": verified = currentTarget?.speed === step.value; break;
            case "volume": verified = currentTarget?.gain === step.value / 100; break;
            case "mute": verified = currentTarget?.muted === step.value; break;
            case "fade": verified = step.direction === "in" ? currentTarget?.fadeIn === step.seconds : currentTarget?.fadeOut === step.seconds; break;
            case "title": verified = Boolean(createdTextId && workingTextLayers.some(layer => layer.id === createdTextId && layer.text === step.text)); break;
            case "ratio": verified = workingAspectRatio === step.value; break;
            case "duplicate": verified = Boolean(currentTarget && workingClips.some(clip => clip.id === currentTarget!.id)); break;
            case "move": verified = currentTarget?.start === step.seconds; break;
          }
          if (!verified) throw new Error("The editor did not confirm that this change was applied.");
          completed += 1;
          finishAILiveAction(actionId, "done", "Applied and verified in the current project state.");
        } catch (error) {
          failedStep = step.label;
          finishAILiveAction(actionId, "error", error instanceof Error ? error.message : "This step could not be completed.");
          break;
        }
      }
      if (failedStep) {
        respond("I completed " + completed + " of " + multiStepPlan.steps.length + " steps before “" + failedStep + "” failed. The completed changes remain in the project; use Undo to reverse the batch.");
      } else {
        setActiveTool("edit"); setActiveSubtool("select");
        respond("Completed all " + completed + " editing steps in order. The timeline/project has been updated, and one Undo reverses the whole batch.");
      }
      return;
    }
    // Direct live-edit router: clear instructions become real, undo-aware timeline changes.
    const runLiveOperation = async (tool: string, label: string, detail: string, execute: () => void | Promise<void>, success: string) => {
      const actionId = await beginAILiveAction(tool, label, detail);
      try {
        await execute();
        finishAILiveAction(actionId, "done", "Applied to the current project.");
        respond(success);
      } catch (error) {
        finishAILiveAction(actionId, "error", error instanceof Error ? error.message : "The operation could not be completed.");
        respond(error instanceof Error ? error.message : "The edit could not be completed.");
      }
    };

    if (/^(undo|undo last edit|undo that|go back)$/i.test(normalized)) {
      await runLiveOperation("edit", "Undoing last edit", "Restoring the previous saved editor state.", () => undoEdit(), "Undid the last project edit. You can redo it if needed.");
      return;
    }
    if (/^(redo|redo last edit|redo that)$/i.test(normalized)) {
      await runLiveOperation("edit", "Redoing last edit", "Restoring the most recently undone editor state.", () => redoEdit(), "Redid the last project edit.");
      return;
    }

    if (/\b(split|cut)\b/.test(normalized) && /\b(clip|at the playhead|here|selected)\b/.test(normalized)) {
      if (!selectedClip && !selectedTextLayer) { respond("Select a clip or text layer first, then place the playhead where you want the split."); return; }
      await runLiveOperation("edit", "Splitting at playhead", "Creating two independently editable timeline segments at " + clock(playhead) + ".", () => {
        setPage("editor"); setEditorView("workspace"); split();
      }, "Split the selected timeline item at " + clock(playhead) + ". Both segments remain editable; undo is available.");
      return;
    }

    const selectClipMatch = normalized.match(/^(?:select|choose|focus)\s+(?:the\s+)?(?:clip\s+)?["“]?(.+?)["”]?$/i);
    if (selectClipMatch) {
      const query = selectClipMatch[1].trim().toLowerCase();
      const match = clips.find(clip => clip.label.toLowerCase() === query) ||
        clips.find(clip => clip.label.toLowerCase().includes(query));
      if (match) {
        await runLiveOperation("edit", "Selecting timeline clip", "Focusing “" + match.label + "” for the next edit.", () => {
          setPage("editor"); setEditorView("workspace"); setSelected(match.id); setSelectedTextLayer(null);
          setPlayhead(match.start); setActiveTool("edit");
        }, "Selected “" + match.label + "”. You can now ask me to trim it, change its speed or volume, apply effects, and more.");
      } else {
        respond("I couldn't find a clip matching “" + selectClipMatch[1] + "”. Check the clip names in the timeline.");
      }
      return;
    }

    const liveTitleMatch = rawRequest.match(/(?:add|insert|create)\s+(?:a\s+)?(?:text|title|caption)(?:\s+(?:saying|that says|:)?\s*["“]?(.+?)["”]?)?$/i);
    if (liveTitleMatch) {
      const titleText = (liveTitleMatch[1] || "Your title").trim().replace(/^["“]|["”]$/g, "").slice(0, 180);
      await runLiveOperation("text", "Adding a timeline title", "Creating an editable text layer at the current playhead.", () => {
        setPage("editor"); setEditorView("workspace"); addGraphicLayer(titleText);
      }, "Added “" + titleText + "” as an editable, timed text layer on the timeline.");
      return;
    }

    const liveRatioMatch = normalized.match(/\b(?:ratio|aspect ratio|canvas|format)\s*(?:to|=|of)?\s*(9:16|16:9|1:1|4:5|3:4)\b|\b(9:16|16:9|1:1|4:5|3:4)\s*(?:ratio|canvas|format)\b/);
    if (liveRatioMatch) {
      const ratio = liveRatioMatch[1] || liveRatioMatch[2];
      await runLiveOperation("ratio", "Changing canvas format", "Updating the project canvas and export aspect ratio.", () => {
        setPage("editor"); setEditorView("workspace"); setAspectRatio(ratio); setActiveSubtool(ratio);
      }, "Changed the project canvas to " + ratio + ". Export will use the same aspect ratio.");
      return;
    }

    const liveSpeedMatch = normalized.match(/\b(?:speed|playback)\s*(?:to|at|=)?\s*(0?\.\d+|[1-4](?:\.\d+)?)\s*x?\b/);
    if (liveSpeedMatch && /\b(speed|playback)\b/.test(normalized)) {
      if (!selectedClip) { respond("Select a timeline clip first so I know which clip to change."); return; }
      const speed = Math.max(0.1, Math.min(4, Number(liveSpeedMatch[1])));
      await runLiveOperation("edit", "Adjusting clip speed", "Updating playback speed for “" + selectedClip.label + "”.", () => {
        updateSelectedClip({ speed }); setActiveSubtool("speed");
      }, "Set “" + selectedClip.label + "” to " + speed + "× speed. Timeline duration and export timing use this setting.");
      return;
    }

    const liveVolumeMatch = normalized.match(/\b(?:volume|gain)\s*(?:to|at|=)?\s*(\d{1,3})\s*%/);
    if (liveVolumeMatch) {
      if (!selectedClip) { respond("Select a timeline clip first so I know which audio to adjust."); return; }
      const gain = Math.max(0, Math.min(200, Number(liveVolumeMatch[1]))) / 100;
      await runLiveOperation("audio", "Adjusting clip volume", "Setting “" + selectedClip.label + "” to " + Math.round(gain * 100) + "% gain.", () => {
        updateSelectedClip({ gain }); setActiveSubtool("volume");
      }, "Set “" + selectedClip.label + "” volume to " + Math.round(gain * 100) + "%.");
      return;
    }

    if (/\b(unmute)\b/.test(normalized) || /\b(mute|silence)\b/.test(normalized)) {
      if (!selectedClip) { respond("Select a timeline clip first so I know which clip to mute or unmute."); return; }
      const muted = !/\bunmute\b/.test(normalized);
      await runLiveOperation("audio", muted ? "Muting clip audio" : "Unmuting clip audio", "Changing the audio state of “" + selectedClip.label + "”.", () => {
        updateSelectedClip({ muted }); setMuteClip(muted); setActiveSubtool("volume");
      }, (muted ? "Muted " : "Unmuted ") + "“" + selectedClip.label + "”.");
      return;
    }

    const liveFadeMatch = normalized.match(/\b(fade\s*in|fade\s*out)\s*(?:for|over)?\s*(\d+(?:\.\d+)?)?\s*(?:seconds?|secs?|s)?\b/);
    if (liveFadeMatch) {
      if (!selectedClip) { respond("Select a timeline clip first so I know where to apply the fade."); return; }
      const seconds = Math.max(0, Math.min(10, Number(liveFadeMatch[2] || 1)));
      const fadeIn = liveFadeMatch[1].toLowerCase().includes("in");
      await runLiveOperation("audio", fadeIn ? "Applying fade-in" : "Applying fade-out", "Applying a " + seconds + " second fade to “" + selectedClip.label + "”.", () => {
        updateSelectedClip(fadeIn ? { fadeIn: seconds } : { fadeOut: seconds }); setActiveSubtool("fade");
      }, "Applied a " + seconds + " second " + (fadeIn ? "fade-in" : "fade-out") + " to “" + selectedClip.label + "”.");
      return;
    }

    const liveFilterName = [...CREATIVE_FILTERS.map(item => item.name), ...FILTER_PRESETS].find(name => normalized.includes(name.toLowerCase()));
    if (liveFilterName && /\b(filter|colour|color|look|apply|make|give)\b/.test(normalized)) {
      if (!selectedClip || !asset || asset.kind === "audio") { respond("Select a photo or video clip first so I can apply that visual filter."); return; }
      await runLiveOperation("filters", "Applying " + liveFilterName + " filter", "Updating the selected visual clip and its preview.", () => {
        updateSelectedClip({ filter: liveFilterName }); setActiveSubtool(liveFilterName);
      }, "Applied the " + liveFilterName + " filter to “" + selectedClip.label + "”. It remains editable and can be undone.");
      return;
    }

    const liveEffect = NEXUS_VIDEO_EFFECTS.find(item => normalized.includes(item.name.toLowerCase()));
    if (liveEffect && /\b(effect|look|apply|make|give|style)\b/.test(normalized)) {
      if (!selectedClip || !asset || asset.kind === "audio") { respond("Select a photo or video clip first so I can apply that effect."); return; }
      await runLiveOperation("effects", "Applying " + liveEffect.name, "Applying the selected creative effect to “" + selectedClip.label + "”.", () => {
        applyCreativeEffect(liveEffect);
      }, "Applied " + liveEffect.name + " to “" + selectedClip.label + "”. The effect can be adjusted or undone.");
      return;
    }

    if (/\bduplicate\b/.test(normalized) && /\b(clip|selected|this)\b/.test(normalized)) {
      if (!selectedClip) { respond("Select a timeline clip first so I know which clip to duplicate."); return; }
      const source = selectedClip;
      const copy = { ...source, id: uid(), start: source.start + clipDuration(source), label: source.label + " copy" };
      await runLiveOperation("edit", "Duplicating timeline clip", "Creating an independent copy after “" + source.label + "”.", () => {
        applyClipChange([...clips, copy], "Selected clip duplicated after the original."); setSelected(copy.id); setPlayhead(copy.start);
      }, "Duplicated “" + source.label + "” and placed the copy immediately after it.");
      return;
    }

    if (/\b(flip|mirror)\b/.test(normalized) && /\b(horizontal|horizontally|left.?right|vertical|vertically|up.?down)\b/.test(normalized)) {
      if (!selectedClip || !asset || asset.kind === "audio") { respond("Select a photo or video clip first so I know what to flip."); return; }
      const horizontal = /\b(horizontal|horizontally|left.?right)\b/.test(normalized);
      const patch = horizontal ? { flipHorizontal: !selectedClip.flipHorizontal } : { flipVertical: !selectedClip.flipVertical };
      await runLiveOperation("adjust", horizontal ? "Flipping horizontally" : "Flipping vertically", "Updating the selected clip orientation.", () => {
        updateSelectedClip(patch); setActiveSubtool("transform");
      }, "Updated the selected clip’s " + (horizontal ? "horizontal" : "vertical") + " flip.");
      return;
    }

    const liveTransitionMatch = normalized.match(/\b(?:transition|transitions)\s*(?:to|=)?\s*(fade|zoom|wipe|slide|blur)\b/);
    if (liveTransitionMatch) {
      if (!selectedClip || !asset || asset.kind === "audio") { respond("Select a photo or video clip first so I know where to apply the transition."); return; }
      const transition = liveTransitionMatch[1] as "fade" | "zoom" | "wipe" | "slide" | "blur";
      await runLiveOperation("effects", "Applying " + transition + " transition", "Adding an editable transition to the selected clip.", () => {
        updateSelectedClip({ transitionStyle: transition, transitionIn: selectedClip.transitionIn ?? 0.45, transitionOut: selectedClip.transitionOut ?? 0.45 });
        setActiveSubtool(transition);
      }, "Applied the " + transition + " transition to “" + selectedClip.label + "”.");
      return;
    }

    const liveMoveMatch = normalized.match(/\b(?:move|place|position)\s+(?:the\s+)?(?:selected\s+)?clip\s+(?:to|at)\s*(\d+(?:\.\d+)?)\s*(?:s|sec|seconds?)\b/);
    if (liveMoveMatch) {
      if (!selectedClip) { respond("Select a timeline clip first so I know which clip to move."); return; }
      const nextStart = Math.max(0, Math.min(600, Number(liveMoveMatch[1])));
      const source = selectedClip;
      await runLiveOperation("edit", "Moving timeline clip", "Moving “" + source.label + "” to " + nextStart + " seconds.", () => {
        applyClipChange(clips.map(clip => clip.id === source.id ? { ...clip, start: nextStart } : clip), "Selected clip moved on the timeline."); setPlayhead(nextStart);
      }, "Moved “" + source.label + "” to " + nextStart + " seconds. Other clips were left in place.");
      return;
    }

    const liveAudioPreset = NEXUS_AUDIO_PRESETS.find(item => normalized.includes(item.name.toLowerCase()));
    if (liveAudioPreset && /\b(add|create|generate|make|music|sound|audio|sfx)\b/.test(normalized)) {
      await runLiveOperation("audio", "Creating original audio", "Generating the requested NEXUS audio asset and adding it to the project.", async () => {
        await addGeneratedAudio(liveAudioPreset);
      }, "Created the original NEXUS " + liveAudioPreset.name + " audio and added it to the audio timeline.");
      return;
    }

    const activeImageLayer=imageLayers.find(layer=>layer.id===selectedImageLayer);
    if(activeImageLayer) {
      if(/\b(regenerate|replace|make another|new version)\b/.test(normalized)) { await regenerateSelectedImageLayer(); return; }
      if(/\b(hide|turn off)\b/.test(normalized)) { updateSelectedImageLayer({visible:false}); respond("Selected image layer hidden. Undo can restore the previous project state."); return; }
      if(/\b(show|turn on)\b/.test(normalized)) { updateSelectedImageLayer({visible:true}); respond("Selected image layer is visible again."); return; }
      if(/\block\b/.test(normalized)) { updateSelectedImageLayer({locked:true}); respond("Selected image layer locked."); return; }
      if(/\bunlock\b/.test(normalized)) { updateSelectedImageLayer({locked:false}); respond("Selected image layer unlocked."); return; }
      if(/\b(background|full frame|fill the canvas)\b/.test(normalized)) { updateSelectedImageLayer({fit:"cover",x:50,y:50,scale:1,rotation:0}); respond("Selected image layer set as a full-frame background. Background layers render below footage; sticker layers stay above it."); return; }
      if(/\b(send back|backward|behind)\b/.test(normalized)) { reorderSelectedImageLayer(-1); respond("Selected image layer moved backward in the image-layer stack."); return; }
      if(/\b(bring forward|forward|front)\b/.test(normalized)) { reorderSelectedImageLayer(1); respond("Selected image layer moved forward in the image-layer stack."); return; }
      const moveLayerMatch = normalized.match(/\b(?:move|start|place)\s+(?:this\s+)?(?:image\s+)?layer\s+(?:to\s+)?(\d+(?:\.\d+)?)\s*(?:s|sec|seconds?)\b/i);
      if(moveLayerMatch) { const nextStart=Math.max(0,Math.min(600,Number(moveLayerMatch[1]))); updateSelectedImageLayer({start:nextStart}); respond("Selected image layer moved to "+nextStart+" seconds. Undo is available."); return; }
      const durationLayerMatch = normalized.match(/\b(?:set\s+)?(?:this\s+)?(?:image\s+)?layer\s+duration\s+(?:to\s+)?(\d+(?:\.\d+)?)\s*(?:s|sec|seconds?)\b/i);
      if(durationLayerMatch) { const nextDuration=Math.max(.1,Math.min(600,Number(durationLayerMatch[1]))); updateSelectedImageLayer({duration:nextDuration}); respond("Selected image layer duration set to "+nextDuration+" seconds. Undo is available."); return; }
      if(/\b(delete|remove)\b/.test(normalized)) { recordProjectHistory(); setImageLayers(old=>old.filter(layer=>layer.id!==activeImageLayer.id)); setSelectedImageLayer(null); respond("Selected image layer removed. Undo can restore it."); return; }
    }

    const referenceIntent = detectReferenceWorkflow(normalized);
    if (referenceIntent.extractAudio) {
      if (!selectedClip || !asset || asset.kind !== "video") {
        const videoClip = clips.find(item => assets.find(media => media.id === item.assetId)?.kind === "video");
        if (videoClip) {
          setSelected(videoClip.id);
          respond("I found a video in your project. Select that video clip, then send “extract the audio” again so I can extract the correct segment.");
        } else respond("Import a video, add it to the timeline, select it, then ask me to extract its audio.");
        return;
      }
      respond("Extracting the selected video's audio and adding it to the timeline…");
      await extractSelectedVideoAudio();
      return;
    }
    if (referenceIntent.useReference && assets.length) {
      respond("Checking the uploaded reference and replacement media…");
      try {
        const referenceContext = buildReferenceContext(assets, mediaAnalyses);
        respond("Sampling your pictures and video frames for visual understanding…");
        const visualSamples = await captureVisualSamples(assets, 8);
        const result = await askNexusDirector(normalized, {
          mode: "reference-to-edit", projectName, aspectRatio, style: aiStyle,
          selectedAsset: asset ? { name: asset.name, kind: asset.kind } : null,
          referenceWorkflow: referenceContext, visualSamples, clipCount: clips.length,
          hasPersonalReference: assets.some(item => item.source?.type === "personal")
        });
        registerDirectorEngineJobs(result.engineJobs);
        const applied = applyReferencePlanToTimeline(result.plan, referenceContext);
        if (!applied) respond(result.plan.summary + "\n\n" +
          result.plan.editPlan.map(step => step.action + " · " + step.target + ": " + step.details).join("\n") +
          "\n\nThe reference plan is ready. Add replacement media to build the editable timeline.");
        setEngineReport(["AI Director ready", ...referenceContext.map(item => item.role + ": " + item.name), ...result.plan.assetNeeds.map(item => "Needed: " + item.kind + " — " + item.query), "Timeline draft: " + (applied ? "created from available replacement media" : "waiting for replacement media")]);
      } catch (error) {
        respond(error instanceof Error ? error.message : "I could not prepare the reference-based editing plan. Your media remains unchanged.");
      }
      return;
    }

    const requestedTemplate = CREATIVE_TEMPLATES.find(item => normalized.includes(item.name.toLowerCase()));
    if (requestedTemplate && /template|apply|use|make|create|start/.test(normalized)) {
      applyCreativeTemplate(requestedTemplate);
      respond("Applied the " + requestedTemplate.name + " template to the project. Its title, subtitle and footer are editable timeline layers; visual clips received the template colour and transition defaults. Add or replace footage to finish the design.");
      return;
    }

    const requestedEffect = NEXUS_VIDEO_EFFECTS.find(item => normalized.includes(item.name.toLowerCase()));
    if (requestedEffect && /effect|look|apply|make|give|style/.test(normalized)) {
      if (!visualSelected) { respond("Select a photo or video clip first. Then I can apply " + requestedEffect.name + " directly to it."); return; }
      applyCreativeEffect(requestedEffect);
      respond("Applied " + requestedEffect.name + " to the selected visual clip. The effect is saved in the project settings and can be adjusted or undone.");
      return;
    }

    const styleAliases: Record<string, "portrait"|"product"|"editorial"|"mono"|"food"|"landscape"|"night"|"pastel"|"dramatic"|"warm-film"|"clean-studio"|"cool-editorial"|"soft-glow"> = {
      "portrait":"portrait","product":"product","editorial":"editorial","black and white":"mono","monochrome":"mono",
      "food":"food","landscape":"landscape","night":"night","pastel":"pastel","dramatic":"dramatic",
      "warm film":"warm-film","film":"warm-film","clean studio":"clean-studio","studio":"clean-studio",
      "cool editorial":"cool-editorial","soft glow":"soft-glow"
    };
    const requestedStyle = Object.entries(styleAliases).find(([label]) => normalized.includes(label));
    if (requestedStyle && /image|photo|picture|portrait|product|poster|style|look|edit/.test(normalized)) {
      if (!visualSelected) { respond("Select an image or video clip first so I can apply the " + requestedStyle[0] + " finishing preset."); return; }
      updateSelectedClip(getImageStylePreset(requestedStyle[1]));
      setActiveTool("adjust"); setActiveSubtool("image-style");
      respond("Applied the " + requestedStyle[0] + " image-finishing preset to the selected visual clip. All settings remain editable.");
      return;
    }

    const requestedFilterName = [...CREATIVE_FILTERS.map(item => item.name), ...FILTER_PRESETS].find(name => normalized.includes(name.toLowerCase()));
    if (requestedFilterName && /filter|colour|color|look|apply|make/.test(normalized)) {
      if (!visualSelected) { respond("Select a photo or video clip first to apply a colour filter."); return; }
      updateSelectedClip({ filter: requestedFilterName });
      setActiveTool("filters"); setActiveSubtool(requestedFilterName);
      respond("Applied the " + requestedFilterName + " filter to the selected visual clip. You can switch filters or fine-tune the image controls.");
      return;
    }

    let generatedAudioForCommand = false;
    const namedAudio = NEXUS_AUDIO_PRESETS.find(item => normalized.includes(item.name.toLowerCase()));
    const audioIntent = /music|sound effect|sfx|whoosh|impact|riser|chime|audio bed|background audio|background sound/.test(normalized) && !/full song|voiceover|narration|speech/.test(normalized);
    if (namedAudio || audioIntent) {
      const preset = namedAudio || (/(afro|afrobeats|afrobeat)/.test(normalized) ? NEXUS_AUDIO_PRESETS.find(item => item.name === "Afro Groove Bed") :
        /(cinematic|trailer|epic)/.test(normalized) ? NEXUS_AUDIO_PRESETS.find(item => item.name === "Cinematic Build Bed") :
        /(piano|emotional|warm)/.test(normalized) ? NEXUS_AUDIO_PRESETS.find(item => item.name === "Warm Piano Bed") :
        /(lo.?fi|study|chill)/.test(normalized) ? NEXUS_AUDIO_PRESETS.find(item => item.name === "Lo-fi Study Bed") :
        /(impact|hit|boom)/.test(normalized) ? NEXUS_AUDIO_PRESETS.find(item => item.name === "Cinematic Impact") :
        /(riser|build)/.test(normalized) ? NEXUS_AUDIO_PRESETS.find(item => item.name === "Trailer Riser") :
        /(chime|notification|ping)/.test(normalized) ? NEXUS_AUDIO_PRESETS.find(item => item.name === "Notification Chime") :
        /(whoosh|transition|swoosh)/.test(normalized) ? NEXUS_AUDIO_PRESETS.find(item => item.name === "Soft Whoosh") :
        NEXUS_AUDIO_PRESETS.find(item => item.name === "Ambient Pulse"));
      if (preset) {
        await addGeneratedAudio(preset);
        generatedAudioForCommand = true;
        respond("Generated the original NEXUS " + preset.name + " audio locally and added the WAV asset to the audio timeline. Preview it, adjust its volume, and extend music beds by duplicating them.");
      }
    }

    const missingVisualRequest = /\b(background|backdrop|texture|overlay|footage|b.?roll|clip|scene|picture|photo|image)\b/.test(normalized) && /\b(need|needs|needed|missing|add|create|make|generate|put|place|find|use|requires?)\b/.test(normalized);
    const remoteKind = missingVisualRequest ? (/\b(video|clip|footage|b.?roll|scene)\b/.test(normalized) ? "video" : "image") :
      /\b(video|clip|footage)\b/.test(normalized) && /\b(generate|create|make)\b/.test(normalized) ? "video" :
      /\b(image|picture|photo|poster|artwork)\b/.test(normalized) && /\b(generate|create|make)\b/.test(normalized) ? "image" :
      /\b(generate|create|make)\b/.test(normalized) && /\b(narration|voiceover|speech|music track|full song)\b/.test(normalized) ? "audio" : null;
    if (!remoteKind && generatedAudioForCommand) return;
    if (remoteKind) {
      if (remoteKind === "image") {
        setGenerationBusy("image:prompt");
        const sceneTitle = /background|backdrop/i.test(normalized) ? "Project background · " + normalized.slice(0, 52) : normalized.slice(0, 64) || "NEXUS generated image";
        respond("Sending your image request through the secure NEXUS server connection…");
        try {
          await generateImageIntoProject(normalized, sceneTitle);
        } catch (error) {
          respond((error instanceof Error ? error.message : "NEXUS image generation is unavailable.") + " Your project has not been changed.");
        } finally { setGenerationBusy(null); }
        return;
      }
      const available = engineAvailability?.engines?.[remoteKind];
      if (!available?.configured) {
        respond("The " + remoteKind + " generation worker is not connected yet. I have not pretended to generate a file. " +
          (remoteKind === "video" ? "I can build an editable storyboard from your brief, use imported or licensed media, and render the current timeline with the browser renderer." :
          "I can generate original short sound effects and music beds with the local NEXUS audio synthesiser; full narration or long-form music needs a connected audio worker."));
        return;
      }
      setGenerationBusy(remoteKind + ":prompt");
      respond("Submitting your " + remoteKind + " generation request to the configured NEXUS worker…");
      try {
        const job = await submitEngineJob(remoteKind, normalized, { aspectRatio: aiFormat, style: aiStyle, projectName, source: "nexus-ai-project-brain", projectContext: { assetCount: assets.length, clipCount: clips.length, playhead, selectedClip: selectedClip ? { id: selectedClip.id, label: selectedClip.label, start: selectedClip.start, duration: clipDuration(selectedClip) } : null, assetNames: assets.slice(0, 30).map(item => item.name) } });
        const sceneTitle = missingVisualRequest && /background|backdrop/i.test(normalized) ? "Project background · " + normalized.slice(0, 52) : normalized.slice(0, 64) || "AI generated " + remoteKind;
        setGenerationJobs(old => [{ ...job, sceneTitle }, ...old.filter(item => item.id !== job.id)]);
        respond("The " + remoteKind + " job was accepted with your current project context. Its verified output will be downloaded, imported into the media library and added at the playhead or project timeline automatically when the worker finishes.");
      } catch (error) {
        respond(error instanceof Error ? error.message : "The generation worker rejected this request. Your project is unchanged.");
      } finally { setGenerationBusy(null); }
      return;
    }

    const creativeCommand = interpretCreativeCommand(request);
    if (creativeCommand === "duplicate-clip") {
      if (!selectedClip) { respond("Select a clip first, then ask me to duplicate it."); return; }
      const copy = { ...selectedClip, id: uid(), start: selectedClip.start + clipDuration(selectedClip), label: selectedClip.label + " copy" };
      applyClipChange([...clips, copy], "Selected clip duplicated after the original."); setSelected(copy.id); setPlayhead(copy.start); setActiveTool("edit");
      respond("Duplicated “" + selectedClip.label + "” and placed the copy immediately after it. Both clips remain independently editable."); return;
    }
    if (creativeCommand === "flip-horizontal" || creativeCommand === "flip-vertical") {
      if (!selectedClip) { respond("Select a visual clip first, then ask me to flip it."); return; }
      const patch = creativeCommand === "flip-horizontal" ? { flipHorizontal: !selectedClip.flipHorizontal } : { flipVertical: !selectedClip.flipVertical };
      updateSelectedClip(patch); setActiveTool("adjust");
      respond("Updated the selected clip’s " + (creativeCommand === "flip-horizontal" ? "horizontal" : "vertical") + " flip. Preview and export use the same saved setting."); return;
    }
    if (creativeCommand === "chroma-key") {
      if (!selectedClip || !asset || asset.kind === "audio") { respond("Select a photo or video clip first to use chroma key."); return; }
      updateSelectedClip({ chromaKeyEnabled: !selectedClip.chromaKeyEnabled, chromaKeyColor: selectedClip.chromaKeyColor || "#00ff00" });
      setActiveTool("adjust"); setActiveSubtool("chroma");
      respond(selectedClip.chromaKeyEnabled ? "Chroma key turned off for the selected visual clip." : "Chroma key enabled. Adjust key colour, tolerance and softness. Preview and export now use the same colour-projection key and feathering settings."); return;
    }
    const engineCommand = interpretEditorCommand(request);
    if (engineCommand.type === "analyze") { void analyzeAllMedia(); return; }
    if (engineCommand.type === "guide") { respond(makeEditingGuidance(selectedClip, mediaAnalyses.find(item=>item.assetId===selectedClip?.assetId), playhead)); return; }
    const toolNames: Record<string, string> = { edit: "edit", audio: "audio", text: "text", overlay: "overlay", effects: "effects", filters: "filters", adjust: "adjust", media: "media", stickers: "stickers", background: "background", ratio: "ratio", export: "export" };
    const requestedTool = Object.keys(toolNames).find(name => new RegExp("\b" + name + "\b").test(request));
    if (/\b(guide me|what next|help|how do i|how to)\b/.test(request)) {
      if (!assets.length) { respond("Let's start by importing a photo or video. Once it appears on your timeline, I can inspect the project and coach the next steps."); return; }
      respond("I’m checking your media, timeline and current editing step so I can give you project-specific guidance…");
      try { respond(await requestCoachAdvice(rawRequest)); }
      catch (error) { respond(error instanceof Error ? error.message + " I can still guide you through the controls available in this editor." : "The creative coach could not connect just now. I can still help with supported editing actions."); }
      return;
    }
    if (/\b(split|cut)\b/.test(request)) {
      if (!selectedClip) { respond("Select the clip you want to split first."); return; }
      setActiveTool("edit"); setActiveSubtool("split"); split();
      respond("I sent the split command for “" + selectedClip.label + "”. If the playhead is too close to either end, move it inside the clip and try again. Check the timeline to confirm the cut.");
      return;
    }
    if (/\b(unmute)\b/.test(request)) {
      if (!selectedClip) { respond("Select a clip first so I can unmute it."); return; }
      updateSelectedClip({ muted: false }); setMuteClip(false); setActiveTool("edit"); setActiveSubtool("volume"); respond("Clip audio unmuted. This change is saved on the selected clip and will be respected by export."); return;
    }
    if (/\b(mute|silence)\b/.test(request)) {
      if (!selectedClip) { respond("Select a clip first so I can mute it."); return; }
      updateSelectedClip({ muted: true }); setMuteClip(true); setActiveTool("edit"); setActiveSubtool("volume"); respond("Clip audio muted on the selected clip. The mute is saved and will also apply during export."); return;
    }
    const speedMatch = request.match(/\b(?:speed|playback)\s*(?:to|at|=)?\s*(0?\.\d+|[1-4](?:\.\d+)?)\s*x?\b/);
    if (speedMatch) {
      if (!selectedClip) { respond("Select a clip first so I can change its speed."); return; }
      const speed = Math.max(0.1, Math.min(4, Number(speedMatch[1])));
      updateSelectedClip({ speed }); setActiveTool("edit"); setActiveSubtool("speed");
      respond("Set “" + selectedClip.label + "” to " + speed + "× speed. The clip duration and export timing will use this speed."); return;
    }
    const volumeMatch = request.match(/\b(?:volume|gain)\s*(?:to|at|=)?\s*(\d{1,3})\s*%/);
    if (volumeMatch) {
      if (!selectedClip) { respond("Select a clip first so I can change its volume."); return; }
      const gain = Math.max(0, Math.min(200, Number(volumeMatch[1]))) / 100;
      updateSelectedClip({ gain }); setActiveTool("audio"); setActiveSubtool("volume");
      respond("Set “" + selectedClip.label + "” volume to " + Math.round(gain * 100) + "%. This clip gain is included in export."); return;
    }
    const fadeMatch = request.match(/\b(fade\s*in|fade\s*out)\s*(?:for|over)?\s*(\d+(?:\.\d+)?)?\s*(?:seconds?|secs?|s)?\b/);
    if (fadeMatch) {
      if (!selectedClip) { respond("Select a clip first so I can apply a fade."); return; }
      const seconds = Math.max(0, Math.min(10, Number(fadeMatch[2] || 1)));
      updateSelectedClip(fadeMatch[1].toLowerCase().includes("in") ? { fadeIn: seconds } : { fadeOut: seconds });
      setActiveTool("audio"); setActiveSubtool("fade");
      respond("Applied a " + seconds + " second " + (fadeMatch[1].toLowerCase().includes("in") ? "fade-in" : "fade-out") + " to “" + selectedClip.label + "”. The export renderer will use it."); return;
    }
    if (/\b(delete|remove)\b/.test(request) && /\b(clip|selected)\b/.test(request)) {
      if (!selectedClip) { respond("Select the clip you want to remove first."); return; }
      applyClipChange(clips.filter(c => c.id !== selectedClip.id), "Clip removed from timeline. You can undo this."); setSelected(null);
      respond("Removed “" + selectedClip.label + "” from the timeline."); return;
    }
    if (/\b(add|insert|create)\b.*\b(text|title)\b|\b(text|title)\b.*\b(add|insert|create)\b/.test(request)) {
      const textMatch = rawRequest.match(/(?:add|insert|create)\s+(?:a\s+)?(?:text|title)(?:\s+(?:saying|that says|:)?\s*["“]?(.+?)["”]?)?$/i);
      const content = textMatch?.[1]?.trim().replace(/^["“]|["”]$/g, "") || "Your text";
      addGraphicLayer(content.slice(0, 180));
      setActiveTool("text"); setActiveSubtool("add");
      respond("Added “" + content.slice(0, 180) + "” as a real timed text layer on the timeline. Select the layer to customise its style and duration."); return;
    }
    const ratioMatch = request.match(/\b(9:16|16:9|1:1|4:5|3:4)\b/);
    if (ratioMatch && /\b(ratio|format|canvas|aspect)\b/.test(request)) {
      setAspectRatio(ratioMatch[1]); setActiveTool("ratio"); setActiveSubtool(ratioMatch[1]);
      respond("Canvas ratio changed to " + ratioMatch[1] + ". The export uses this ratio too; choose an export preset or quality before rendering."); return;
    }
    if (requestedTool) {
      setActiveTool(requestedTool); setActiveSubtool(requestedTool === "edit" ? "select" : "");
      respond("Opened the " + requestedTool + " tools in the editor. Its available controls are shown above the bottom dock. Some advanced operations are still under development.");
      return;
    }
    if (/\b(improve|better|suggest|review|critique|feedback)\b/.test(request)) {
      if (!assets.length) { respond("Import a photo or video first, then I can review the actual project rather than guessing."); return; }
      respond("I’m reviewing the edit and looking for the most useful improvements…");
      try { respond(await requestCoachAdvice(rawRequest)); }
      catch (error) { respond(error instanceof Error ? error.message : "I could not reach the creative coach. Try again when the connection is available."); }
      return;
    }
    if (/\bundo\b/.test(request)) { undoEdit(); respond("Undo command sent. Check the timeline to confirm the restored edit."); return; }
    if (/\bredo\b/.test(request)) { redoEdit(); respond("Redo command sent. Check the timeline to confirm the edit."); return; }
    respond("Let me think through that with your current project in mind…");
    try { respond(await requestCoachAdvice(rawRequest)); }
    catch (error) {
      respond((error instanceof Error ? error.message + " " : "") + "I can still apply supported edits such as splitting or deleting a selected clip, changing speed or volume, adding timed text, changing the canvas ratio, and creating original sound effects. Tell me what you want to achieve and I’ll suggest the best available route.");
    }
  }
  async function restoreRecoveredDraft(draft: LocalDraft | null = recoveryDraft) {
    if (!draft) return;
    assets.forEach(item => { if (item.objectUrl) URL.revokeObjectURL(item.objectUrl); });
    setAssets([]);
    const referencedIds = Array.from(new Set([
      ...(draft.assetIds || []),
      ...draft.clips.map(clip => clip.assetId),
      ...draft.imageLayers.map(layer => layer.assetId)
    ]));
    try {
      const restored = referencedIds.length ? await restoreMediaAssets(referencedIds) : [];
      setAssets(restored);
      setProjectName(draft.projectName);
      setClips(draft.clips);
      setTextLayers(draft.textLayers);
      setImageLayers(draft.imageLayers);
      setTrackStates(draft.tracks.length ? draft.tracks : defaultTracks.map(track => ({ ...track, locked: false })));
      setTrackMix(Object.fromEntries(draft.tracks.filter(track=>track.kind==="audio").map(track=>[track.id,{volume:track.volume??1,pan:track.pan??0,solo:track.solo??false,muted:track.muted??false}])));
      setPlayhead(draft.playhead || 0);
      setTimelineZoom(Math.max(18, Math.min(42, draft.timelineZoom || 36)));
      setPreviewRatio(draft.previewRatio || 64);
      setAspectRatio(draft.aspectRatio || "16:9");
      setSelected(draft.selectedClipId || null);
      setSelectedTextLayer(null);
      setSelectedImageLayer(null);
      setPage("editor");
      setEditorView("workspace");
      setWorkspaceHasBeenOpened(true);
      setDraftSaveStatus(restored.length === referencedIds.length
        ? "Recovered draft opened · all available media relinked"
        : "Recovered draft opened · re-import any missing media");
      setStatus("Recovered draft opened. Check the timeline and relink any missing media.");
      setRecoveryDraft(null);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not restore this draft.");
    }
  }
  function discardRecoveryDraft() {
    discardRecoverableDraft();
    setRecoveryDraft(null);
    setDraftSaveStatus("Recovery draft discarded");
  }
  function discardSavedProjectDraft(draft: LocalDraft) {
    removeSavedProjectDraft(draft);
    setSavedProjectDrafts(readSavedProjectDrafts());
  }
  async function openProject(file?: File) {
    if (!file) return;
    try {
      const p = parseProject(await file.text());
      assets.forEach(item => { if (item.objectUrl) URL.revokeObjectURL(item.objectUrl); });
      setAssets([]);
      setPendingProjectAssets(p.assets as MediaAsset[]);
      setProjectName(p.name); setClips(p.clips); setTextLayers(p.textLayers || []); setImageLayers(p.imageLayers || []); setSelectedImageLayer(null);
      setSelected(null); setSelectedTextLayer(null); setBeatMarkers([]);
      setTrackStates(p.tracks?.length ? p.tracks : defaultTracks);
      setTrackMix(Object.fromEntries((p.tracks||[]).filter(track=>track.kind==="audio").map(track=>[track.id,{volume:track.volume??1,pan:track.pan??0,solo:track.solo??false,muted:track.muted??false}])));
      setStatus(p.assets.length ? "Project opened · re-import the original media files to relink them automatically by filename and media type" : "Project opened · no external media files are required");
      setWorkspaceHasBeenOpened(true);
      setPage("editor"); setEditorView("workspace");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not open this project file");
    }
  }
  function beginNewProject() {
    setWorkspaceHasBeenOpened(true);
    discardRecoverableDraft();
    setRecoveryDraft(null);
    assets.forEach(item => { if (item.objectUrl) URL.revokeObjectURL(item.objectUrl); });
    setProjectName("Untitled Project"); setAssets([]); setPendingProjectAssets([]);
    setClips([]); setTextLayers([]); setImageLayers([]); setSelected(null);
    setSelectedTextLayer(null); setSelectedImageLayer(null); setSelectedImageAssetId("");
    setUndoStack([]); setRedoStack([]); setTrackStates(defaultTracks.map(track => ({ ...track, locked: false })));
    setTrackMix({}); setBeatMarkers([]); setPlayhead(0); setAspectRatio("16:9");
    setPage("editor"); setEditorView("workspace"); setActiveTool("edit"); setActiveSubtool("select");
    setStatus("New project ready · import your media to begin.");
  }
  function startNewProject() {
    const hasWork = clips.length > 0 || textLayers.length > 0 || imageLayers.length > 0 || assets.length > 0;
    if (page === "editor" && hasWork) { setPendingLeaveAction({kind:"new"}); return; }
    beginNewProject();
  }
  function requestPageChange(next: Page) {
    const hasWork = clips.length > 0 || textLayers.length > 0 || imageLayers.length > 0 || assets.length > 0;
    if (page === "editor" && next !== "editor" && hasWork) { setPendingLeaveAction({kind:"navigate",page:next}); return; }
    setPage(next);
    setAiWorkspaceOpen(false);
    if (next === "editor") setEditorView("dashboard");
  }
  async function finishPendingLeave(save: boolean) {
    const action = pendingLeaveAction;
    if (!action) return;
    if (save) {
      const checkpoint: LocalDraft = {
        version: 4, projectName, clips, textLayers, imageLayers,
        tracks: trackStates.map(track => ({ ...track, ...(trackMix[track.id] || {}) })),
        aspectRatio, assetIds: assets.map(item => item.id), playhead, timelineZoom,
        previewRatio, timelineCollapsed: false, editorView, selectedClipId: selected,
        savedAt: Date.now()
      };
      if (!saveProjectDraftToLibrary(checkpoint)) {
        setStatus("Could not save a local project copy. Free device storage and try again.");
        return;
      }
      setSavedProjectDrafts(readSavedProjectDrafts());
      const saved = await saveCurrentProject();
      if (!saved) return;
      discardRecoverableDraft();
      setRecoveryDraft(null);
    } else if (action.kind === "navigate") {
      // Keep a checkpoint when leaving the editor without exporting a project file.
      // Home offers it for manual recovery; it is never opened automatically.
      const checkpoint: LocalDraft = {
        version: 4, projectName, clips, textLayers, imageLayers,
        tracks: trackStates.map(track => ({ ...track, ...(trackMix[track.id] || {}) })),
        aspectRatio, assetIds: assets.map(item => item.id), playhead, timelineZoom,
        previewRatio, timelineCollapsed: false, editorView, selectedClipId: selected,
        savedAt: Date.now()
      };
      if (writeRecoverableDraft(checkpoint)) {
        setRecoveryDraft(checkpoint);
        setDraftSaveStatus("Recovery draft saved on this device");
      } else {
        setStatus("Could not keep a recovery draft. Export a project backup before leaving.");
        return;
      }
    }
    setPendingLeaveAction(null);
    if (action.kind === "new") beginNewProject();
    else {
      setPage(action.page);
      setAiWorkspaceOpen(false);
      if (action.page === "editor") setEditorView("dashboard");
    }
  }
  function applyCreativeTemplate(template: typeof CREATIVE_TEMPLATES[number]) {
    const duration = template.seconds;
    const layers: TimelineTextLayer[] = [
      { id: uid(), trackId: "text-1", start: 0, duration, text: template.title, color: "#ffffff", fontSize: 58, fontFamily: "Arial", x: 50, y: 34, align: "center", shadow: true, animation: "pop", backgroundColor: "transparent", padding: 8 },
      { id: uid(), trackId: "text-1", start: 0.35, duration: Math.max(1, duration - 0.35), text: template.subtitle, color: "#ffffff", fontSize: 29, fontFamily: "Arial", x: 50, y: 52, align: "center", shadow: true, animation: "fade", backgroundColor: "transparent", padding: 8 },
      { id: uid(), trackId: "text-1", start: 0.7, duration: Math.max(1, duration - 0.7), text: template.footer, color: template.accent, fontSize: 19, fontFamily: "Arial", x: 50, y: 84, align: "center", shadow: true, animation: "fade", backgroundColor: "transparent", padding: 6 }
    ];
    setProjectName(template.name); setAspectRatio(template.ratio);
    setTextLayers(old => [...old, ...layers]);
    if (clips.length) applyClipChange(clips.map(clip => assets.find(item => item.id === clip.assetId)?.kind === "audio" ? clip : ({ ...clip, filter: template.filter, transitionIn: clip.transitionIn ?? 0.45, transitionOut: clip.transitionOut ?? 0.45, transitionStyle: clip.transitionStyle || "fade" })), "Creative template applied to the current visual timeline.");
    setSelectedTextLayer(layers[0].id); setOverlayText(template.title); setTextColor("#ffffff"); setTextSize(58); setTextFont("Arial");
    setPlayhead(0); setPage("editor"); setEditorView("workspace"); setActiveTool("text"); setActiveSubtool("template");
    setStatus("“" + template.name + "” applied: editable title, subtitle and footer layers added. Import your footage or photos, then replace the placeholder text.");
  }
  function startTemplateProject(template: typeof CREATIVE_TEMPLATES[number]) {
    setWorkspaceHasBeenOpened(true);
    setRecoveryDraft(null);
    const duration = template.seconds;
    const layers: TimelineTextLayer[] = [
      { id: uid(), trackId: "text-1", start: 0, duration, text: template.title, color: "#ffffff", fontSize: 58, fontFamily: "Arial", x: 50, y: 34, align: "center", shadow: true, animation: "pop", backgroundColor: "transparent", padding: 8 },
      { id: uid(), trackId: "text-1", start: 0.35, duration: Math.max(1, duration - 0.35), text: template.subtitle, color: "#ffffff", fontSize: 29, fontFamily: "Arial", x: 50, y: 52, align: "center", shadow: true, animation: "fade", backgroundColor: "transparent", padding: 8 },
      { id: uid(), trackId: "text-1", start: 0.7, duration: Math.max(1, duration - 0.7), text: template.footer, color: template.accent, fontSize: 19, fontFamily: "Arial", x: 50, y: 84, align: "center", shadow: true, animation: "fade", backgroundColor: "transparent", padding: 6 }
    ];
    setProjectName(template.name); setAspectRatio(template.ratio);
    setClips([]); setTextLayers(layers); setImageLayers([]); setSelected(null);
    setSelectedTextLayer(layers[0].id); setSelectedImageLayer(null); setSelectedImageAssetId(""); setSelectedOverlayIds([]);
    setUndoStack([]); setRedoStack([]); setTrackStates(defaultTracks.map(track => ({ ...track, locked: false })));
    setTrackMix({}); setBeatMarkers([]); setPlayhead(0); setTimelineZoom(36);
    setOverlayText(template.title); setTextColor("#ffffff"); setTextSize(58); setTextFont("Arial");
    setPage("editor"); setEditorView("workspace"); setActiveTool("text"); setActiveSubtool("template");
    setStatus("New “" + template.name + "” project created. Your imported media remains available in the media library; add it to the new timeline when ready.");
  }
  function applyCreativeEffect(effect: typeof NEXUS_VIDEO_EFFECTS[number]) {
    const targetClip = selectedClip || previewClip;
    if (!targetClip) { setStatus("Add a video or image clip to the timeline before applying an effect."); return; }
    if (!selectedClip) setSelected(targetClip.id);
    updateSelectedClip({ ...effect.patch, visualEffect: effect.name as TimelineClip["visualEffect"], visualEffectIntensity: 100 });
    setActiveSubtool(effect.name);
    setStatus(effect.name + " visual effect applied to “" + targetClip.label + "”. Its look is rendered in preview and export.");
  }

  function applyCreativeLook(effect: typeof CREATIVE_EFFECTS[number]) {
    const targetClip = selectedClip || previewClip;
    if (!targetClip) { setStatus("Add a video or image clip to the timeline before applying an effect."); return; }
    if (!selectedClip) setSelected(targetClip.id);
    updateSelectedClip({ ...effect.patch, visualEffect: "none", visualEffectIntensity: 0 });
    setActiveSubtool(effect.name);
    setStatus(effect.name + " creative look applied to “" + targetClip.label + "”. The colour grade is visible in preview and carried into export.");
  }

  function applyCatalogEffectLook(name: string) {
    const targetClip = selectedClip || previewClip;
    if (!targetClip) { setStatus("Add a video or image clip to the timeline before applying an effect."); return; }
    if (!selectedClip) setSelected(targetClip.id);
    const preset = CREATIVE_EFFECTS.find(item => item.name === name);
    if (preset) { applyCreativeLook(preset); return; }
    if (hasCreativeEffectProcessor(name)) {
      updateSelectedClip({ visualEffect: name, visualEffectIntensity: 100 });
      setActiveSubtool(name);
      setStatus(name + " effect applied to “" + targetClip.label + "”. Its live processor is active in preview and export.");
      return;
    }
    let css = filterCss(name);
    if (css === "none") {
      const catalogItem = NEXUS_EFFECT_CATALOG.find(item => item.name === name);
      const category = (catalogItem?.category || "").toLowerCase();
      css = category.includes("film") || category.includes("retro")
        ? "sepia(.28) contrast(1.1) saturate(1.16)"
        : category.includes("glitch") || category.includes("digital")
        ? "contrast(1.28) saturate(1.24) hue-rotate(14deg)"
        : category.includes("light") || category.includes("glow")
        ? "brightness(1.14) saturate(1.22)"
        : category.includes("blur") || category.includes("focus")
        ? "contrast(1.08) saturate(.86)"
        : category.includes("color") || category.includes("colour")
        ? "saturate(1.38) contrast(1.1)"
        : "contrast(1.14) saturate(1.16)";
      FILTER_CSS[name] = css;
    }
    updateSelectedClip({ filter: name, visualEffect: "none", visualEffectIntensity: 0 });
    setActiveSubtool(name);
    setStatus(name + " effect preview applied to “" + targetClip.label + "”. The visual grade is active on the main preview and included in export.");
  }

  function addCreativeOverlay(item: typeof NEXUS_OVERLAY_CATALOG[number]) {
    const name = item.name;
    const key = (name + " " + item.category).toLowerCase();
    const rain = /rain|water|drip/.test(key);
    const snow = /snow|star|sparkle|particle|dust|ember|firefl|confetti|bubble|glitter|petal|leaf/.test(key);
    const light = /light|flare|burn|prism|bokeh|sun|glow|rainbow|streak/.test(key);
    const film = /film|grain|scratch|vhs|tape|projector|texture|frame|letterbox/.test(key);
    const graphic = /hud|viewfinder|record|timecode|stamp|reticle|grid|focus|border|frame/.test(key);
    const colorA = /blue|silver|snow|rain|ocean/.test(key) ? "#74cfff" : /gold|sun|warm|ember|fire/.test(key) ? "#ffd27a" : "#d8b7ff";
    let artwork = "";
    if (graphic) {
      artwork = '<rect x="24" y="24" width="464" height="464" rx="18" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="3"/><path d="M24 90V24h66M422 24h66v66M24 422v66h66M422 488h66v-66" fill="none" stroke="#fff" stroke-width="7"/><circle cx="256" cy="256" r="78" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><circle cx="256" cy="256" r="5" fill="#fff"/><text x="48" y="64" fill="#ff6262" font-size="22" font-family="Arial" font-weight="700">REC ●</text><text x="464" y="464" text-anchor="end" fill="#fff" font-size="17" font-family="monospace">00:00:00</text>';
    } else if (rain) {
      artwork = Array.from({length:42},(_,i)=>'<path d="M'+(18+(i*83)%480)+' '+(i*47%480)+' l-10 30" stroke="'+colorA+'" stroke-opacity=".62" stroke-width="'+(i%4===0?4:2)+'" stroke-linecap="round"/>').join("");
    } else if (snow) {
      artwork = Array.from({length:54},(_,i)=>'<circle cx="'+(14+(i*67)%484)+'" cy="'+(12+(i*91)%488)+'" r="'+(i%5===0?4:2)+'" fill="'+colorA+'" fill-opacity="'+(.28+(i%6)*.1)+'"/>').join("");
    } else if (light) {
      artwork = '<defs><radialGradient id="flare"><stop stop-color="'+colorA+'" stop-opacity=".85"/><stop offset=".35" stop-color="'+colorA+'" stop-opacity=".28"/><stop offset="1" stop-color="'+colorA+'" stop-opacity="0"/></radialGradient><linearGradient id="leak" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+colorA+'" stop-opacity=".62"/><stop offset=".5" stop-color="#ff7b9c" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><ellipse cx="130" cy="100" rx="230" ry="140" fill="url(#flare)"/><ellipse cx="420" cy="430" rx="210" ry="170" fill="url(#flare)"/><path d="M0 0h512v150Q260 80 0 220Z" fill="url(#leak)"/>';
    } else if (film) {
      artwork = '<defs><pattern id="lines" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 1H7" stroke="#fff" stroke-opacity=".3"/></pattern></defs><rect width="512" height="512" fill="url(#lines)"/><rect x="16" y="16" width="480" height="480" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3"/>';
    } else {
      artwork = Array.from({length:46},(_,i)=>'<path d="M'+(16+(i*71)%480)+' '+(20+(i*97)%470)+' l0 -'+(i%3===0?10:5)+'" stroke="'+colorA+'" stroke-opacity=".75" stroke-width="'+(i%4===0?5:2)+'" stroke-linecap="round"/>').join("");
    }
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">'+artwork+'</svg>';
    const file = new File([svg], "nexus-overlay-" + name.toLowerCase().replace(/[^a-z0-9]+/g,"-") + ".svg", {type:"image/svg+xml"});
    const asset: MediaAsset = {id:uid(),name:file.name,kind:"image",duration:Math.max(5,duration),mimeType:file.type,file,objectUrl:URL.createObjectURL(file),source:{type:"generated",creator:"Original NEXUS overlay artwork",attribution:"Created in NEXUS Editor"}};
    const layer: TimelineImageLayer = {id:uid(),assetId:asset.id,trackId:"image-1",start:Math.max(0,playhead),duration:Math.max(5,duration),x:50,y:50,scale:1,rotation:0,opacity:light ? .72 : film ? .48 : .68,visible:true,locked:false,fit:"contain",blendMode:light||snow?"screen":"normal"};
    recordProjectHistory();
    setAssets(old=>[...old,asset]);
    setImageLayers(old=>[...old,layer]);
    setSelectedImageLayer(layer.id);
    setSelectedTextLayer(null);
    setSelectedOverlayIds(["image:"+layer.id]);
    setActiveSubtool(name);
    setStatus(name+" added as an editable overlay layer. Adjust its size, opacity, position and timing on the preview/timeline.");
  }

  function applyCreativeTransition(name: string) {
    if (!selectedClip) { setStatus("Select a photo or video clip first to apply a transition."); return; }
    const lower = name.toLowerCase();
    const style: NonNullable<TimelineClip["transitionStyle"]> =
      /wipe|iris|diamond|star|brush|ink|circle|reveal|shutter|curtain|page turn/.test(lower) ? "wipe" :
      /zoom|spin|swirl|push|pull|camera/.test(lower) ? "zoom" :
      /slide|whip/.test(lower) ? "slide" :
      /blur|focus/.test(lower) ? "blur" : "fade";
    const isExit = /out|close|dip to black|dip to white/.test(lower);
    updateSelectedClip({transitionStyle:style,transitionIn:isExit?0:.55,transitionOut:isExit?.55:.55});
    setActiveSubtool(name);
    setStatus(name+" mapped to the editable "+style+" transition on "+selectedClip.label+". Fine-tune its entrance and exit durations below.");
  }
  // Public primary navigation stays focused on the five core destinations.
  // Saved videos, notifications and settings live inside My Profile; staff moderation
  // and private appeals are intentionally excluded from public navigation.
  const nav = [
    { id: "home" as Page, label: "Home", icon: Home },
    { id: "editor" as Page, label: "Editor", icon: Clapperboard },
    { id: "text-library" as Page, label: "Text Library", icon: Type },
    { id: "for-you" as Page, label: "For You", icon: Compass },
    { id: "templates" as Page, label: "Templates", icon: Grid2X2 },
    { id: "profile" as Page, label: "My Profile", icon: UserCircle }
  ];
  const pageTitle = nav.find(n => n.id === page)?.label || ({ editor: "Editor Studio", notifications: "Notifications", saved: "Saved videos", moderation: "Moderation Centre", appeals: "My Appeals", settings: "Settings", projects: "Projects", ai: "AI Studio", "text-library": "Text Library" } as Partial<Record<Page,string>>)[page] || "Home";
  const recent = ["My Vlog Edit", "Tech Review", "Birthday Bash"];
  const templates = CREATIVE_TEMPLATES;
  const effectItems = creativeLibraryTab === "Effects" ? NEXUS_EFFECT_CATALOG : creativeLibraryTab === "Overlays" ? NEXUS_OVERLAY_CATALOG : NEXUS_TRANSITION_CATALOG;
  const filterItems = CREATIVE_FILTERS;
  const filteredTemplates = templates.filter(t => (templateCategory === "All" || t.type === templateCategory) && t.name.toLowerCase().includes(search.toLowerCase()));

  useEffect(() => {
    const handleExportedEditorMessage = async (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === "nexus-editor:exit") {
        setPage("home");
        return;
      }
      if (event.data?.type !== "nexus-editor:extract-filmstrip") return;
      const source = event.source as WindowProxy | null;
      const requestId = String(event.data.requestId || "");
      const send = (payload: Record<string, unknown>) => source?.postMessage(payload, event.origin);
      try {
        const incoming = event.data.file;
        // Blob/File values crossing an iframe boundary are not guaranteed to
        // pass the parent's instanceof Blob check. Validate the Blob interface.
        if (!requestId || !incoming || typeof incoming.arrayBuffer !== "function" || !Number.isFinite(Number(incoming.size))) {
          throw new Error("The editor did not provide a readable video file.");
        }
        const file = new File([incoming], String(event.data.name || "nexus-video.mp4"), {
          type: String(event.data.mimeType || incoming.type || "video/mp4")
        });
        const duration = Math.max(0.1, Math.min(7200, Number(event.data.duration) || 5));
        let frames: string[] = [];
        try {
          frames = await extractVideoFilmstripFrames(file, duration, 0, duration, undefined, "compact");
        } catch (engineError) {
          console.warn("NEXUS Mediabunny extraction failed; switching to native decoder:", engineError);
          const count = getFilmstripFrameCount(duration, "compact");
          frames = await extractNativeVideoFilmstripFrames(file, 0, duration, count);
        }
        if (!frames.some(frame => typeof frame === "string" && frame.startsWith("data:image/"))) {
          throw new Error("Both video thumbnail decoders failed. The video may use an unsupported codec.");
        }
        send({ type: "nexus-editor:filmstrip-result", requestId, frames });
      } catch (error) {
        send({ type: "nexus-editor:filmstrip-error", requestId, error: error instanceof Error ? error.message : "Video thumbnail extraction failed." });
      }
    };
    window.addEventListener("message", handleExportedEditorMessage);
    return () => window.removeEventListener("message", handleExportedEditorMessage);
  }, []);

  if (page === "editor") {
    return <div style={{ position: "fixed", inset: 0, width: "100%", height: "100dvh", background: "#0B0D10", zIndex: 9999 }}>
      <iframe
        title="NEXUS Editor"
        src="/nexus-editor.html"
        allow="microphone; autoplay; clipboard-read; clipboard-write"
        style={{ display: "block", width: "100%", height: "100%", border: 0, background: "#0B0D10" }}
      />
    </div>;
  }

  return <div className={darkMode ? "nexus-shell" : "nexus-shell light"} data-theme={theme}>
    {workspaceSetupVisible && <WorkspaceSetup onComplete={finishWorkspaceSetup} onSkip={skipWorkspaceSetup}/> }
    <aside className="sidebar">
      <button className="brand-lockup" onClick={() => requestPageChange("home")}><span className="brand-mark">N</span><span className="brand-words">NEXUS<strong>EDITOR</strong></span></button>
      <div className="side-caption">WORKSPACE</div>
      <nav>{nav.map(item => { const Icon = item.icon; return <button key={item.id} className={page === item.id ? "nav-item active" : "nav-item"} onClick={() => requestPageChange(item.id)}><Icon size={18}/><span>{item.label}</span>{item.id === "ai" && <i>NEW</i>}</button>; })}</nav>
      <div className="sidebar-bottom">
        <div className="cloud-card"><Cloud size={19}/><b>Your workspace</b><span>Projects saved on this device</span><div className="cloud-meter"><i/></div><small>Local storage · Ready</small></div>
        <button className="profile-row" onClick={() => requestPageChange("settings")}><span className="avatar">N</span><span><b>Creator workspace</b><small>Personal account</small></span><ChevronDown size={15}/></button>
      </div>
    </aside>

    <main className="main-area">
      <header className="top-header">
        <div className="mobile-brand"><span className="brand-mark">N</span><b>NEXUS EDITOR</b></div>
        <div className="crumb"><span>Workspace</span><b>/</b><strong>{pageTitle}</strong></div>
        <button className="mobile-search-toggle" type="button" aria-label={mobileSearchOpen ? "Close search" : "Open search"} aria-expanded={mobileSearchOpen} onClick={() => setMobileSearchOpen(value => !value)}>{mobileSearchOpen ? <X size={18}/> : <Search size={18}/>}</button>
        <label className={"global-search" + (mobileSearchOpen ? " mobile-search-open" : "")}><Search size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search projects, templates..."/><kbd>⌘ K</kbd></label>
        <button className="icon-button" aria-label="Notifications" onClick={() => setPage("notifications")}><Bell size={18}/></button>
        <button className="avatar top-avatar" onClick={() => setPage("profile")} aria-label="Open creator profile">N</button>
      </header>

      <Suspense fallback={<section className="page-content" aria-live="polite"><div className="nexus-ai-inline">Loading your NEXUS workspace…</div></section>}>
      {page === "profile" && <CreatorProfilePage onBack={() => setPage("for-you")} onOpenFeed={() => setPage("for-you")} onOpenSaved={() => setPage("saved")} onOpenNotifications={() => setPage("notifications")} onOpenSettings={() => setPage("settings")} onOpenAppeals={() => setPage("appeals")} onOpenAIStudio={() => setPage("ai")} onOpenModeration={() => setPage("moderation")} onRequireSignIn={() => window.dispatchEvent(new CustomEvent("nexus:require-auth"))} />}
      {page === "notifications" && <NotificationsPage onBack={() => setPage("for-you")} onOpenProfile={() => setPage("profile")} onRequireSignIn={() => window.dispatchEvent(new CustomEvent("nexus:require-auth"))} />}
      {page === "saved" && <SavedPage onBack={() => setPage("for-you")} onRequireSignIn={() => window.dispatchEvent(new CustomEvent("nexus:require-auth"))} />}
      {page === "moderation" && <ModerationCentre onBack={() => setPage("home")} onRequireSignIn={() => window.dispatchEvent(new CustomEvent("nexus:require-auth"))} />}
      {page === "appeals" && <CreatorAppealsPage onBack={() => setPage("profile")} onRequireSignIn={() => window.dispatchEvent(new CustomEvent("nexus:require-auth"))} />}
      {page === "for-you" && <ForYouPage onOpenStudio={() => setPage("ai")} onOpenTemplates={() => setPage("templates")} onOpenSaved={() => setPage("saved")} onRequireSignIn={() => window.dispatchEvent(new CustomEvent("nexus:require-auth"))} />}

      </Suspense>

      {page === "home" && <section className="page-content">
        <div className="welcome-line"><div><div className="eyebrow">YOUR CREATIVE WORKSPACE</div><h1>Welcome back, Creator <span>✦</span></h1><p>Ready to turn your next idea into something incredible?</p></div><button className="outline-button" onClick={() => projectInput.current?.click()}><FolderOpen size={16}/> Open project</button></div>
        <div className="hero-banner"><div className="hero-copy"><span className="hero-tag"><Sparkles size={13}/> THE CREATIVE PLAYGROUND</span><h2>Edit smarter.<br/>Create <em>bigger.</em></h2><p>Everything you need to bring your vision to life, in one place.</p><button className="gradient-button" onClick={() => setPage("ai")}>Open AI Studio <ArrowDownToLine size={16}/></button></div><div className="hero-art"><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><div className="hero-clapper"><div/><span>▶</span></div><div className="hero-glow"/></div></div>
        {recoveryDraft && <div className="nexus-recovery-card"><div><span className="eyebrow">UNFINISHED WORK · RECOVERY</span><h2>{recoveryDraft.projectName || "Recovered draft"}</h2><p>Your previous editing session is available. It will only open when you choose to continue.</p></div><div className="nexus-recovery-actions"><button className="gradient-button" onClick={() => void restoreRecoveredDraft()}>Continue draft</button><button className="outline-button" onClick={discardRecoveryDraft}>Discard draft</button></div></div>}
        {savedProjectDrafts.map((draft, index) => <div className="nexus-recovery-card" key={draft.savedAt + draft.projectName}><div><span className="eyebrow">SAVED PROJECT · STORED ON THIS DEVICE</span><h2>{draft.projectName || "Untitled Project"}</h2><p>Saved {new Date(draft.savedAt).toLocaleString()} · Won’t open unless you choose it</p></div><div className="nexus-recovery-actions"><button className="gradient-button" onClick={() => void restoreRecoveredDraft(draft)}>Open project</button><button className="outline-button" onClick={() => discardSavedProjectDraft(draft)}>Delete copy</button></div></div>)}
        <div className="quick-grid">
          <button className="quick-card" onClick={startNewProject}><span className="quick-icon purple"><Plus/></span><b>New project</b><small>Start from scratch</small></button>
          <button className="quick-card" onClick={() => setPage("templates")}><span className="quick-icon cyan"><Grid2X2/></span><b>Explore templates</b><small>Find your style</small></button>
          <button className="quick-card" onClick={() => {setPage("ai");setAiWorkspaceOpen(false);}}><span className="quick-icon violet"><WandSparkles/></span><b>AI Studio</b><small>Plan your creation with AI</small></button>
          <button className="quick-card" onClick={() => setPage("projects")}><span className="quick-icon amber"><Folder/></span><b>My projects</b><small>Your creations</small></button>
        </div>
        <div className="section-heading"><div><h2>Recent projects</h2><p>Pick up where you left off</p></div><button className="text-link" onClick={() => setPage("projects")}>View all <span>→</span></button></div>
        <div className="recent-grid">{recent.map((name, i) => <button className="recent-card" key={name} onClick={() => { setProjectName(name); setPage("projects"); }}><div className={"recent-art art-" + i}><span>{i === 0 ? "VLOG / 01" : i === 1 ? "TECH / 02" : "MOMENTS / 03"}</span><b>{i === 0 ? "Make it a story." : i === 1 ? "Ideas in motion." : "Keep the moment."}</b></div><div className="recent-info"><span><b>{name}</b><small>{i === 0 ? "Edited recently" : i === 1 ? "Yesterday" : "2 days ago"}</small></span><span className="more-dots">•••</span></div></button>)}</div>
      </section>}

      {page === "ai" && <section className="page-content ai-studio-page">
        <div className="page-title-row"><div><div className="eyebrow">STAGE 1 · IDEA & CREATIVE DIRECTION</div><h1>NEXUS AI Studio <span>✦</span></h1><p>Develop the idea, review every scene, and approve the plan before editing begins.</p></div><button className="outline-button" onClick={()=>{setAiPlan(null);setAiAssetChecklist([]);setProductionRuns(old=>old.filter(run=>run.state!=="awaiting-approval"));setAiWorkflowStage("idea");setAiChatMessages([{role:"assistant",text:"New idea ready. What would you like to create?"}]);setAiBrief("");}}>＋ New idea</button></div>
        <div className="ai-live-steps"><div className={aiWorkflowStage==="editing"?"complete":"current"}><b>01</b><span>AI planning & approval</span><small>{aiWorkflowStage==="idea"?"Waiting for your idea":aiWorkflowStage==="planning"?"Building the first scene plan…":aiWorkflowStage==="review"?"Blueprint ready · changes welcome":"Approved · moving to editor"}</small></div><div className={aiWorkflowStage==="editing"?"current":"pending"}><b>02</b><span>Editing workspace</span><small>{aiWorkflowStage==="editing"?"Timeline created · edit your scenes":"Starts after plan approval"}</small></div><div className="pending"><b>03</b><span>Rendering & export</span><small>Next engine milestone · not yet enabled</small></div></div>
        <div className="ai-studio-layout">
          <div className="ai-studio-chat">
            <div className="ai-studio-chat-head"><span className="ai-studio-orb"><Sparkles size={19}/></span><div><b>NEXUS CREATIVE PARTNER</b><small>IDEA DEVELOPMENT · LIVE WORKFLOW GUIDANCE</small></div><span className="ai-studio-stage">STAGE 1 / 3</span></div>
            <div className="ai-studio-messages">{aiChatMessages.map((m,i)=><article key={i} className={"ai-studio-message "+m.role}><b>{m.role==="assistant"?"NEXUS AI":"YOU"}</b><p>{m.text}</p></article>)}</div>
            <div className="ai-studio-compose"><textarea value={aiBrief} onChange={e=>setAiBrief(e.target.value)} placeholder="Describe your video idea, audience, message or visual style..." rows={3}/><label className="ai-studio-reference-upload">Attach text reference <input type="file" multiple accept=".txt,.md,.csv,.json,.yaml,.yml,.xml,.html" onChange={e=>setAiFiles(Array.from(e.target.files||[]).slice(0,5))}/></label><label className="ai-studio-reference-upload ai-studio-media-upload">Add project media <input type="file" multiple accept="image/*,video/*,audio/*" onChange={e=>{void importAIMediaFiles(e.target.files);e.currentTarget.value="";}}/></label>{aiFiles.length>0&&<small>{aiFiles.map(file=>file.name).join(" · ")}</small>}<button onClick={()=>{
              const message=aiBrief.trim(); if(!message)return;
              setAiChatMessages(old=>[...old,{role:"user",text:message}]);
              if(!aiPlan){void (async()=>{await createAIProjectPlan(message);setAiChatMessages(old=>[...old,{role:"assistant",text:"Your storyboard is ready. Review the scenes and make any changes before approval."}]);})();}
              else {const lower=message.toLowerCase();let response="I’ve recorded your change request. The current planning engine supports simple structural revisions; deeper creative rewrites need the connected AI model.";let next=aiPlan;
                if(/add (a )?scene|another scene/.test(lower)){const label=message.replace(/add (a )?scene( about| for| showing)?/i,"").trim()||"Additional scene";next={...next,scenes:[...next.scenes,{title:label.slice(0,48),visual:"A focused visual sequence showing "+label,narration:"Connect this moment to the main story and reinforce its message.",searchTerms:[label,next.title],fallback:"An editable NEXUS title card with supporting shapes and text"}]};response="Added a scene to the blueprint. Check its visuals and narration, then tell me if you want anything else changed.";}
                else if(/remove (the )?(last )?scene|delete (the )?(last )?scene/.test(lower)&&next.scenes.length>1){next={...next,scenes:next.scenes.slice(0,-1)};response="Removed the last scene from the blueprint.";}
                else if(/shorter|shorten/.test(lower)){next={...next,duration:Math.max(10,Math.round(next.duration*.75))};response="Shortened the target duration. Review the updated blueprint.";}
                else if(/longer|extend/.test(lower)){next={...next,duration:Math.min(180,Math.round(next.duration*1.25))};response="Extended the target duration. Review the updated blueprint.";}
                else {const match=lower.match(/(\d+)\s*(seconds?|secs?)\b/);if(match){next={...next,duration:Math.min(180,Math.max(10,Number(match[1])))};response="Updated the target duration to "+next.duration+" seconds.";}}
                syncAIProductionPlan(next.title, next.scenes);
                setAiPlan(next);setAiAssetChecklist(buildAIAssetChecklist(next.scenes,assets));setAiChatMessages(old=>[...old,{role:"assistant",text:response}]);
              }
              setAiBrief("");
            }}><Sparkles size={15}/> Send</button></div>
            <small className="ai-studio-hint">Each step is shown above as the project moves forward. Enter a change request any time before approval.</small>
          </div>
          <aside className="ai-studio-plan"><div className="ai-studio-plan-head"><div><div className="eyebrow">CREATIVE BLUEPRINT</div><h2>{aiPlan?.title||"Your idea, mapped out"}</h2></div><span className="ai-studio-stage">LIVE PLAN</span></div>
            {!aiPlan?<div className="ai-studio-empty"><Sparkles size={28}/><b>Your visual plan will appear here</b><p>First, share the idea. The plan will show the story structure, scene-by-scene visuals, narration and suggested media.</p><div><span>✓ Understand the brief</span><span>✓ Map the story</span><span>✓ Plan visuals and narration</span><span>✓ Review before editing</span></div></div>:<>
              <div className="ai-studio-plan-meta"><span>{aiPlan.duration}s target</span><span>{aiPlan.scenes.length} scenes</span><span>{aiFormat}</span><span>{aiStyle}</span></div>
              <div className="ai-studio-scenes">{aiPlan.scenes.map((scene,i)=>{const matched=assets.find(item=>(item.kind==="video"||item.kind==="image")&&scene.searchTerms.some(term=>term.length>2&&item.name.toLowerCase().includes(term.toLowerCase())));return <article key={i}><div className="ai-studio-scene-visual"><img src={matched?.objectUrl||aiSceneThumbnail(scene.title,scene.visual,i)} alt={matched?matched.name:"Visual concept for "+scene.title}/><span>{matched?"PROJECT MEDIA":"SCENE CONCEPT"}</span></div><div className="ai-studio-scene-title"><b>{String(i+1).padStart(2,"0")} · {scene.title}</b><span>{Math.round(aiPlan.duration/aiPlan.scenes.length)}s</span></div><p><strong>Visuals</strong>{scene.visual}</p><p><strong>Voice / script</strong>{scene.narration}</p><small>Search: {scene.searchTerms.join(" · ")}</small><small>Alternative idea: {scene.fallback}</small></article>})}</div>
              {aiAssetChecklist.length>0&&<section className="ai-asset-checklist"><div className="ai-asset-checklist-head"><div><div className="eyebrow">MEDIA GAP ANALYSIS</div><h3>Assets NEXUS needs</h3><p>Generated from this prompt and the media already in this project. Review, change, add or remove any requirement before building.</p></div><span>{aiAssetChecklist.length} needed</span></div>
                <div className="ai-asset-checklist-list">{aiAssetChecklist.map((item,index)=>{const selected=assets.find(asset=>asset.id===item.assetId);return <article className={"ai-asset-need"+(item.action==="skip"?" is-skipped":"")} key={item.id}>
                  {item.kind==="audio"?<div className="ai-asset-need-thumb ai-audio-need-thumb"><AudioLines size={24}/><small>AUDIO</small></div>:<img className="ai-asset-need-thumb" src={selected?.objectUrl||aiSceneThumbnail(item.title,item.query,index)} alt={selected?.name||"Planned media for "+item.title}/>}
                  <div className="ai-asset-need-body"><div className="ai-asset-need-title"><b>{item.kind==="audio"?"AUDIO · ":"VISUAL · "}{item.title}</b><button type="button" className="ai-asset-remove" onClick={()=>setAiAssetChecklist(old=>old.filter(entry=>entry.id!==item.id))} title="Remove this requirement"><X size={14}/></button></div>
                    <textarea aria-label={"Media description for "+item.title} value={item.query} onChange={event=>updateAIAssetNeed(item.id,{query:event.target.value})} rows={2}/>
                    <div className="ai-asset-need-controls"><select aria-label={"Media action for "+item.title} value={item.action} onChange={event=>updateAIAssetNeed(item.id,{action:event.target.value as AIAssetChecklistItem["action"]})}><option value="auto">Find or generate automatically</option><option value="generate">Generate new media</option><option value="source">Find licensed media</option><option value="existing">Use my media</option><option value="skip">Skip this asset</option></select>
                    {item.action==="existing"&&<select aria-label={"Choose existing media for "+item.title} value={item.assetId} onChange={event=>updateAIAssetNeed(item.id,{assetId:event.target.value})}><option value="">Choose media…</option>{assets.filter(asset=>item.kind==="audio"?asset.kind==="audio":asset.kind==="video"||asset.kind==="image").map(asset=><option key={asset.id} value={asset.id}>{asset.name}</option>)}</select>}</div>
                    {selected&&selected.kind==="audio"?<audio className="ai-asset-mini-player" src={selected.objectUrl} controls/>:selected&&selected.kind==="video"?<video className="ai-asset-mini-player" src={selected.objectUrl} controls playsInline/>:null}
                    <small>{item.reason} · {item.action==="skip"?"Will skip this asset":item.action==="generate"?(item.kind==="audio"?"NEXUS will request AI audio generation when connected":"NEXUS will request generated visual media"):item.action==="existing"?"Uses the selected project media":item.action==="source"?"NEXUS will search licensed online media":"NEXUS will search licensed media, then generate a fallback if needed"}</small>
                  </div>
                </article>})}</div>
                <div className="ai-asset-checklist-footer"><button className="outline-button" type="button" onClick={()=>{if(!aiPlan)return;const sceneIndex=aiPlan.scenes.length;const scene={title:"Additional scene",visual:"Describe the extra visual needed for this scene",narration:"",searchTerms:["additional scene"],fallback:"Editable NEXUS scene card",audioCueType:"cinematic background music"};syncAIProductionPlan(aiPlan.title,[...aiPlan.scenes,scene]);setAiPlan({...aiPlan,scenes:[...aiPlan.scenes,scene]});setAiAssetChecklist(old=>[...old,{id:"manual-visual-"+Date.now(),sceneIndex,kind:"visual",title:scene.title,query:scene.visual,reason:"Added by you",action:"auto",assetId:""},{id:"manual-audio-"+Date.now(),sceneIndex,kind:"audio",title:scene.title+" · Audio",query:scene.audioCueType||scene.title+" background music",reason:"Audio requirement added with this scene",action:"auto",assetId:""}]);}}><Plus size={14}/> Add scene & requirement</button><label className="outline-button ai-add-media">＋ Add media<input type="file" accept="image/*,video/*,audio/*" multiple onChange={event=>{void importAIMediaFiles(event.target.files);event.currentTarget.value="";}}/></label></div>
              </section>}
              {aiAssetChecklist.length===0&&<div className="ai-asset-checklist-ready"><CheckCircle2 size={16}/> Your current project media covers the planned scenes. You can still add extra media before building.</div>}
              <p className="ai-studio-source-note">{aiPlan.sourcingNote}</p>{activeProductionRun&&<section className="ai-production-run"><div className="eyebrow">PRODUCTION CHECKPOINT</div><div className="ai-production-run-head"><b>{activeProductionRun.title}</b><span>{activeProductionRun.state.replace(/-/g," ").toUpperCase()}</span></div><p>{activeProductionRun.state==="awaiting-approval"?"This plan is saved locally and waiting for your approval.":activeProductionRun.state==="queued"?"Approved. Scene jobs are checkpointed and waiting for a compatible generation worker.":activeProductionRun.state==="review"?"All scene outputs are ready for your review.":activeProductionRun.state==="completed"?"This production has been approved as complete.":"Production progress is saved on this device."}</p><div className="ai-production-run-scenes">{activeProductionRun.scenes.map((scene,index)=><div key={scene.id}><span>{String(index+1).padStart(2,"0")} · {scene.title}</span><small>{scene.state==="pending"?"Waiting":scene.state==="succeeded"?"Ready":scene.state==="failed"?"Needs retry":scene.state.toUpperCase()}</small>{scene.state==="failed"&&<button type="button" className="outline-button" onClick={()=>void retryProductionSceneTask(activeProductionRun.id,scene.id)}>Retry scene</button>}{activeProductionRun.state==="review"&&<><button type="button" className="outline-button" onClick={()=>moveReviewedScene(activeProductionRun.id,scene.id,-1)} disabled={index===0}>↑</button><button type="button" className="outline-button" onClick={()=>moveReviewedScene(activeProductionRun.id,scene.id,1)} disabled={index===activeProductionRun.scenes.length-1}>↓</button></>}</div>)}</div>{activeProductionRun.state==="review"&&<section className="ai-creative-review"><div className="ai-creative-review-head"><b>CREATIVE REVIEW STUDIO</b><small>Inspect every completed scene before final approval.</small></div>{activeProductionRun.scenes.map(scene=>{const timelineClip=clips.find(clip=>clip.aiScene?.productionSceneId===scene.id)||clips.find(clip=>!clip.aiScene?.productionSceneId&&clip.aiScene?.title===scene.title);const reviewAsset=assets.find(asset=>asset.id===scene.assetId)||assets.find(asset=>asset.id===timelineClip?.assetId);return <article className="ai-creative-review-card" key={scene.id}><div className="ai-creative-review-media">{reviewAsset?.kind==="image"&&<img src={reviewAsset.objectUrl} alt={scene.title}/>}{reviewAsset?.kind==="video"&&<video src={reviewAsset.objectUrl} controls playsInline preload="metadata"/>}{reviewAsset?.kind==="audio"&&<audio src={reviewAsset.objectUrl} controls/>}{!reviewAsset&&<span>Scene preview unavailable · use the timeline to inspect this scene</span>}</div><div className="ai-creative-review-copy"><div><b>{scene.title}</b><small>{scene.reviewStatus==="approved"?"APPROVED":scene.reviewStatus==="changes-requested"?"CHANGES REQUESTED":"AWAITING REVIEW"}</small></div><label className="ai-review-edit-field">Visual direction<textarea key={scene.id+"-visual-"+scene.updatedAt} defaultValue={scene.visual} maxLength={4000} rows={3} onBlur={event=>{const value=event.currentTarget.value;if(value.trim()&&value!==scene.visual){setProductionRuns(old=>old.map(run=>run.id===activeProductionRun.id?reviseProductionScene(run,scene.id,{visual:value}):run));setStatus("Scene direction updated. Regenerate this scene to apply the new visual.");}}}/></label><label className="ai-review-edit-field">Narration<textarea key={scene.id+"-narration-"+scene.updatedAt} defaultValue={scene.narration||""} maxLength={4000} rows={2} onBlur={event=>{const value=event.currentTarget.value;if(value!==(scene.narration||"")){setProductionRuns(old=>old.map(run=>run.id===activeProductionRun.id?reviseProductionScene(run,scene.id,{narration:value}):run));setStatus("Narration updated. Regenerate or approve after reviewing the changes.");}}}/></label><label className="ai-review-edit-field">Change request note<textarea key={scene.id+"-note-"+scene.updatedAt} defaultValue={scene.reviewNote||""} maxLength={1000} rows={2} placeholder="Describe what should improve before approving this scene." onBlur={event=>{const value=event.currentTarget.value;if(value!==(scene.reviewNote||"")){setProductionRuns(old=>old.map(run=>run.id===activeProductionRun.id?reviseProductionScene(run,scene.id,{reviewNote:value}):run));setStatus("Creative Review note saved. This scene now needs regeneration or another review.");}}}/></label>{scene.sourceLicense&&<small>Source: {scene.sourceLicense} · {scene.sourceAttribution}</small>}<div className="ai-creative-review-actions"><button type="button" className="outline-button" onClick={()=>decideProductionSceneReview(activeProductionRun.id,scene.id,"approved")}>Approve scene</button><button type="button" className="outline-button" onClick={()=>decideProductionSceneReview(activeProductionRun.id,scene.id,"changes-requested")}>Request changes</button>{scene.reviewStatus==="changes-requested"&&<button type="button" className="gradient-button" onClick={()=>void retryProductionSceneTask(activeProductionRun.id,scene.id)}>Regenerate scene</button>}</div></div></article>})}<small>{activeProductionRun.scenes.filter(scene=>scene.reviewStatus==="approved").length} of {activeProductionRun.scenes.filter(scene=>scene.state==="succeeded").length} completed scenes approved.</small></section>}{activeProductionRun.state==="running"&&!activeProductionRun.scenes.some(scene=>scene.state==="running"&&scene.jobId)&&<button type="button" className="outline-button" onClick={()=>requestProductionPause(activeProductionRun.id)}>Pause after current scene</button>}{activeProductionRun.state==="paused"&&<button type="button" className="gradient-button" onClick={()=>resumeProductionExecution(activeProductionRun.id)}>Resume production</button>}<small>Checkpoints preserve completed scenes; retries can target a single failed scene. Pause waits for the current scene to finish, then resume continues from the next unfinished scene. No scene is marked generated until a worker returns a validated output.</small>{activeProductionRun.scenes.some(scene=>scene.state==="succeeded"&&scene.outputUrl)&&<button type="button" className="outline-button" onClick={()=>importCompletedProductionScenes(activeProductionRun)}>Add completed scenes to timeline</button>}{activeProductionRun.state==="review"&&<button type="button" className="gradient-button" onClick={()=>approveProductionDraft(activeProductionRun.id)} disabled={activeProductionRun.scenes.some(scene=>scene.state==="succeeded"&&scene.reviewStatus!=="approved")}>Approve reviewed draft</button>}</section>}<div className="ai-studio-plan-actions"><button className="outline-button" onClick={()=>setAiChatMessages(old=>[...old,{role:"assistant",text:"Tell me the exact change you want. You can add/remove a scene, change the duration, or request a different direction."}])}>Request changes</button><button className="gradient-button" onClick={approveLatestProductionPlan}>Approve plan & build timeline <ArrowRight size={15}/></button></div>
            </>}
          </aside>
        </div>
        <p className="ai-studio-disclaimer"><CheckCircle2 size={15}/> The asset checklist is rebuilt for each prompt from the current project media. Nothing is generated, sourced or placed on the timeline until you approve the plan.</p>
      </section>}

      {String(page) === "editor" && <section className="editor-fullscreen nexus-studio-page">
        <header className="editor-topbar">
          <button className="editor-back" onClick={()=>{if(editorView==="dashboard"){setPage("home");}else if(editorView==="workspace"){setEditorView("dashboard");}else{setEditorView("workspace");}}}><ArrowLeft size={18}/><span>{editorView==="dashboard"?"HOME":editorView==="workspace"?"STUDIO":"BACK"}</span></button>
          <div className="editor-project-title"><img className="nexus-editor-brand-mark" src="/nexus-mark.svg" alt="NEXUS logo"/><span><b>{projectName}</b><small>{editorView==="dashboard"?"Project dashboard":editorView==="workspace"?"Editing workspace":editorView==="import"?"Media library":"Export project"} · {draftSaveStatus}</small></span></div>
          <button className={"editor-top-icon nexus-fabric-trigger"+(creativeFabricOpen?" active":"")} onClick={()=>setCreativeFabricOpen(v=>!v)} title="Open creative tools"><GitBranch size={17}/><span>Creative</span></button><button className={"editor-top-icon"+(aiWorkspaceOpen?" active":"")} onClick={()=>setAiWorkspaceOpen(v=>!v)} title="Open NEXUS AI Studio"><Sparkles size={17}/><span>AI Studio</span></button><button className="editor-top-icon" onClick={()=>void saveCurrentProject()} title="Save project"><Check size={18}/></button>
          <button className="editor-top-icon" onClick={()=>setPublishFlowOpen(true)} title="Prepare a community post"><Share2 size={16}/><span>Publish</span></button>
          <button className="editor-export-entry" onClick={()=>setEditorView("export")}><ArrowDownToLine size={16}/><span>Export</span></button>
        </header>
        {aiLiveHistory.length>0&&<aside className={"nexus-live-action-console"+(aiLiveAction?" is-running":"")} aria-live="polite" aria-label="NEXUS live editing activity">
          <div className="nexus-live-action-top"><span className="nexus-live-action-orb"><Sparkles size={15}/></span><div><b>{aiLiveAction?"NEXUS IS WORKING":"NEXUS ACTIVITY"}</b><small>{aiLiveAction?aiLiveAction.detail:"Recent operations in this project"}</small></div><span className={"nexus-live-action-state"+(aiLiveAction?" active":"")}>{aiLiveAction?"LIVE":"RECENT"}</span></div>
          <div className="nexus-live-action-list">{aiLiveHistory.slice(-4).map(item=><div className={"nexus-live-action-item "+(item.state==="working"?"working":item.state==="error"?"error":"done")} key={item.id}><span className="nexus-live-action-tool">{item.tool==="media"?<Film size={13}/>:item.tool==="text"?<Type size={13}/>:item.tool==="audio"?<Music2 size={13}/>:<Scissors size={13}/>}</span><span><b>{item.label}</b><small>{item.detail}</small></span><span className="nexus-live-action-check">{item.state==="working"?<i/>:item.state==="error"?<X size={13}/>:<Check size={13}/>}</span></div>)}</div>
        </aside>}
         {creativeFabricOpen && <Suspense fallback={<div className="nexus-ai-inline">Loading Creative Fabric…</div>}><CreativeFabricPanel projectName={projectName} aspectRatio={aspectRatio} assets={assets} clips={clips} textLayers={textLayers} imageLayers={imageLayers} transcriptSegments={Object.values(internalTranscripts).flat()} beatMarkers={beatMarkers} selectedClipId={selectedClip?.id} onSeekTo={(time:number)=>setPlayhead(time)} onSendToDirector={(brief:string,context?:Record<string,unknown>)=>{setAiBrief(brief);setFabricDirectorContext(context||null);setAiWorkspaceOpen(true);setStatus("Creative Fabric scene intelligence and structured project evidence sent to NEXUS AI Director.");}} onApplyPlan={(operations: FabricOperation[])=>{if(!operations.length)return;const execution=prepareExecutionPlan(operations,{assets,clips,textLayers,selectedClipId:selectedClip?.id,playhead});if(!execution.accepted.length){setStatus("AI execution review: "+execution.rejected.map(item=>item.reason).join(" "));return;}recordProjectHistory();for(const op of execution.accepted){if(op.kind==="move-text"){setTextLayers(old=>old.map(layer=>layer.id===op.textId?{...layer,x:op.x,y:op.y}:layer));setSelectedTextLayer(op.textId);setActiveTool("text");}else if(op.kind==="split-clip"){const target=clips.find(item=>item.id===op.clipId);if(target){const [left,right]=splitTimelineClipAtTime(target,op.time);setClips(old=>old.flatMap(item=>item.id===target.id?[left,right]:[item]));setSelected(right.id);setPlayhead(right.start);}}else if(op.kind==="add-title"){const layer:TimelineTextLayer={id:uid(),trackId:trackStates.find(track=>track.kind==="overlay"&&!track.locked)?.id||"text-1",start:op.start??playhead,duration:op.duration||5,text:op.text,color:op.color||"#ffffff",fontSize:op.fontSize||64,fontFamily:op.fontFamily||"Arial",x:op.x??50,y:op.y??42,align:op.align||"center",backgroundColor:op.backgroundColor||"transparent",padding:12,shadow:op.shadow??true,animation:op.animation||"fade"};setTextLayers(old=>[...old,layer]);setSelectedTextLayer(layer.id);setActiveTool("text");}else if(op.kind==="apply-look"){setClips(old=>old.map(clip=>((assets.find(item=>item.id===clip.assetId)?.kind==="video"||assets.find(item=>item.id===clip.assetId)?.kind==="image")&&(op.clipId?clip.id===op.clipId:(!selectedClip||clip.id===selectedClip.id)))?{...clip,filter:op.filter}:clip));}else if(op.kind==="apply-transition"){setClips(old=>old.map(clip=>((assets.find(item=>item.id===clip.assetId)?.kind==="video"||assets.find(item=>item.id===clip.assetId)?.kind==="image")&&(op.clipId?clip.id===op.clipId:(!selectedClip||clip.id===selectedClip.id)))?{...clip,transitionIn:Math.max(clip.transitionIn||0,0.45),transitionOut:Math.max(clip.transitionOut||0,0.45),transitionStyle:op.transition}:clip));}}setStatus("AI execution engine applied "+execution.accepted.length+" approved operation(s). "+(execution.rejected.length?execution.rejected.length+" invalid operation(s) were skipped. ":"")+"Use Undo to reverse the changes.");}} onClose={()=>setCreativeFabricOpen(false)}/></Suspense>}
        <input ref={mediaInput} hidden type="file" accept="image/*,video/*" multiple onChange={e=>{stageMediaFiles(e.target.files);setEditorView("workspace");setShowAttachmentPicker(false);e.currentTarget.value="";}}/>
        <input ref={audioInput} hidden type="file" accept="audio/*" multiple onChange={e=>{stageMediaFiles(e.target.files);setEditorView("workspace");setShowAttachmentPicker(false);e.currentTarget.value="";}}/>
        <input ref={filesInput} hidden type="file" multiple onChange={e=>{stageMediaFiles(e.target.files);setEditorView("workspace");setShowAttachmentPicker(false);e.currentTarget.value="";}}/>
        {stagedImportFiles.length>0 && <div className="attachment-backdrop media-import-backdrop" onClick={()=>setStagedImportFiles([])}>
          <section className="attachment-sheet media-import-review" role="dialog" aria-modal="true" aria-label="Review media import" onClick={event=>event.stopPropagation()}>
            <div className="attachment-sheet-handle"/>
            <header className="media-import-review-top">
              <div className="media-import-review-title">
                <span className="media-import-review-kicker"><Upload size={12}/> MEDIA INTAKE</span>
                <div><b>Review your media</b><small>Check the files before adding them to your project</small></div>
              </div>
              <button className="media-import-review-close" onClick={()=>setStagedImportFiles([])} aria-label="Close"><X size={19}/></button>
            </header>
            <div className="media-import-review-stats">
              <div><span>SELECTED FILES</span><b>{stagedImportFiles.length}</b></div>
              <div><span>TOTAL SIZE</span><b>{(stagedImportFiles.reduce((sum,file)=>sum+file.size,0)/1024/1024).toFixed(1)} <small>MB</small></b></div>
              <div><span>DESTINATION</span><b>{mediaImportTarget==="overlay"?"Overlay":"Timeline"}</b></div>
            </div>
            <div className="media-import-review-list" aria-label="Selected files">
              {stagedImportFiles.map((file,index)=>{const extension=file.name.split(".").pop()?.toLowerCase()||"FILE";const kind=file.type.startsWith("video/")||["mp4","m4v","mov","webm","mkv"].includes(extension)?"Video":file.type.startsWith("audio/")||["mp3","m4a","wav","ogg","aac"].includes(extension)?"Audio":"Image";const size=file.size>=1024*1024?(file.size/1024/1024).toFixed(1)+" MB":(file.size/1024).toFixed(0)+" KB";return <article className="media-import-review-item" key={file.name+"-"+file.size+"-"+file.lastModified}>
                <span className={"media-import-review-icon "+kind.toLowerCase()}>{kind==="Video"?<Film size={21}/>:kind==="Audio"?<Music2 size={21}/>:<ImageIcon size={21}/>}<i>{extension.slice(0,5)}</i></span>
                <div className="media-import-review-file-copy"><b title={file.name}>{file.name}</b><small><span>{kind}</span><i/> <span>{size}</span></small></div>
                <button className="media-import-review-remove" onClick={()=>setStagedImportFiles(old=>old.filter((_,i)=>i!==index))} aria-label={"Remove "+file.name}><X size={16}/></button>
              </article>;})}
            </div>
            <div className="media-import-review-footnote"><CheckCircle2 size={15}/><span>Nothing has been imported yet. Your selected files are ready to add to this project.</span></div>
            <footer className="media-import-review-actions"><button className="media-import-review-cancel" onClick={()=>setStagedImportFiles([])}>Cancel</button><button className="media-import-review-confirm" disabled={!stagedImportFiles.length} onClick={confirmStagedMediaImport}><Plus size={17}/> Add {stagedImportFiles.length} {stagedImportFiles.length===1?"file":"files"} to project</button></footer>
          </section>
        </div>}
        {mediaImportQueue.length > 0 && <div className="media-import-queue-backdrop">
          <section className="media-import-queue-panel" role="dialog" aria-modal="false" aria-label="Media import queue">
            <header><div><span>MEDIA IMPORT QUEUE</span><b>{mediaImportQueueBusy ? "Importing your media…" : mediaImportQueueFinished ? "Import session finished" : "Import queue"}</b></div>{!mediaImportQueueBusy && <button onClick={()=>{setMediaImportQueue([]);setMediaImportQueueFinished(false);}} aria-label="Close import queue"><X size={18}/></button>}</header>
            <div className="media-import-queue-summary"><b>{mediaImportQueue.filter(item=>item.status==="done").length}</b> completed <i/> <b>{mediaImportQueue.filter(item=>item.status==="importing").length}</b> active <i/> <b>{mediaImportQueue.filter(item=>item.status==="failed").length}</b> failed</div>
            <div className="media-import-queue-progress"><i style={{width:(mediaImportQueue.length ? mediaImportQueue.filter(item=>item.status==="done"||item.status==="failed"||item.status==="cancelled").length/mediaImportQueue.length*100 : 0)+"%"}}/></div>
            <div className="media-import-queue-list">{mediaImportQueue.map(item=><div className={"media-import-queue-item is-"+item.status} key={item.id}><span className="media-import-queue-file"><b>{item.file.name}</b>{item.error && <small>{item.error}</small>}</span><span className="media-import-queue-state">{item.status==="done"?"Added":item.status==="importing"?"Importing…":item.status==="failed"?"Failed":item.status==="cancelled"?"Paused":"Waiting"}</span></div>)}</div>
            <footer>{mediaImportQueueBusy ? <button className="media-import-queue-secondary" onClick={cancelMediaImportQueue}>Cancel remaining files</button> : <><span>{mediaImportQueue.some(item=>item.status==="failed"||item.status==="cancelled") ? "Completed files are kept. Failed or paused files can be retried." : "Your imported files are available in the Media Library."}</span>{mediaImportQueue.some(item=>item.status==="failed"||item.status==="cancelled") && <button className="media-import-queue-primary" onClick={retryFailedMediaImports}>Retry remaining</button>}</>}</footer>
          </section>
        </div>}
        {showAttachmentPicker && <div className="attachment-backdrop" onClick={()=>{setShowAttachmentPicker(false);setMediaImportTarget("timeline");}}>
          <section className="attachment-sheet" role="dialog" aria-modal="true" aria-label="Add media" onClick={e=>e.stopPropagation()}>
            <div className="attachment-sheet-handle"/>
            <div className="attachment-sheet-heading"><div><b>Add to your project</b><small>Choose media from your device</small></div><button onClick={()=>{setShowAttachmentPicker(false);setMediaImportTarget("timeline");}} aria-label="Close"><X size={19}/></button></div>
            <div className="attachment-options">
              <button onClick={()=>void openNativeMediaPicker(["image/*","video/*"],mediaInput)}><span className="attachment-option-icon photos"><ImageIcon size={23}/></span><b>Photos & Videos</b><small>Open your gallery</small></button>
              <button onClick={()=>void openNativeMediaPicker(["audio/*"],audioInput)}><span className="attachment-option-icon audio"><Music2 size={23}/></span><b>Audio</b><small>Choose music or sound</small></button>
              <button onClick={()=>void openNativeMediaPicker(["image/*","video/*","audio/*"],filesInput)}><span className="attachment-option-icon files"><FolderOpen size={23}/></span><b>Browse files</b><small>Choose from device storage</small></button>
            </div>
            <button className="attachment-open-library" onClick={()=>{setShowAttachmentPicker(false);setEditorView("import");setMediaLibrarySelection([]);}}><FolderOpen size={17}/> Open full Media Library <ArrowRight size={15}/></button>
          </section>
        </div>}
        {editorView==="dashboard" && <div className="editor-dashboard">
          <div className="editor-dashboard-heading"><div><span className="editor-kicker">NEXUS CREATIVE WORKSPACE</span><h1>Editor Studio</h1><p>Bring video, images, graphics and sound together in one place.</p></div><button className="editor-dashboard-primary" onClick={startNewProject}><Plus size={17}/> New project</button></div>
          <div className="editor-dashboard-actions">
            <button className="editor-dashboard-action editor-dashboard-action-main" onClick={startNewProject}><span><Plus size={20}/></span><b>Create a project</b><small>Start with a blank creative workspace</small></button>
            <button className="editor-dashboard-action" onClick={()=>setEditorView("import")}><span><Upload size={20}/></span><b>Import media</b><small>Bring in videos, photos and audio</small></button>
            <button className="editor-dashboard-action" onClick={()=>{setEditorView("workspace");setActiveTool("closed");setToolPanelOpen(false);}}><span><Clapperboard size={20}/></span><b>Open workspace</b><small>Continue with the current project</small></button>
          </div>
          <div className="editor-dashboard-section"><div className="editor-dashboard-section-head"><div><h2>Current project</h2><p>Your active editing session</p></div><span className="editor-save-state"><i/>{draftSaveStatus}</span></div>
            <button className="editor-current-project" onClick={()=>setEditorView("workspace")}><span className="editor-current-art"><Clapperboard size={34}/></span><span className="editor-current-info"><b>{projectName || "Untitled Project"}</b><small>{assets.length} media assets · {clips.length} timeline clips · {textLayers.length + imageLayers.length} overlays</small><small>{clips.length || assets.length ? "Continue editing your work" : "Your workspace is ready when you are"}</small></span><span className="editor-current-open"><ArrowRight size={18}/></span></button>
          </div>
          <div className="editor-dashboard-section"><div className="editor-dashboard-section-head"><div><h2>Choose your creative starting point</h2><p>The workspace adapts to the kind of project you create.</p></div></div>
            <div className="editor-project-types">
              <button onClick={()=>{startNewProject();setAspectRatio("16:9");}}><span className="editor-type-icon video"><Film size={21}/></span><b>Video</b><small>Multi-track editing</small></button>
              <button onClick={()=>{startNewProject();setAspectRatio("1:1");}}><span className="editor-type-icon image"><ImageIcon size={21}/></span><b>Image</b><small>Layers and visual edits</small></button>
              <button onClick={()=>{startNewProject();setAspectRatio("4:5");}}><span className="editor-type-icon design"><Palette size={21}/></span><b>Graphic design</b><small>Layouts and typography</small></button>
              <button onClick={()=>{startNewProject();setAspectRatio("16:9");}}><span className="editor-type-icon audio"><AudioLines size={21}/></span><b>Audio</b><small>Sound and voice tracks</small></button>
            </div>
          </div>
          <div className="editor-dashboard-footer"><span><ShieldCheck size={15}/> Existing NEXUS engines and creative tools are ready in the workspace.</span><button onClick={()=>setCreativeFabricOpen(true)}><Sparkles size={15}/> Open Creative Fabric</button></div>
        </div>}
        {editorView==="workspace" && <div className="editor-screen" data-timeline-collapsed={timelineCollapsed} data-tool-panel-open={toolPanelOpen} data-workspace-mode={timelineCollapsed ? "preview" : "timeline"} data-immersive-tool={["effects","filters","motion","transitions","text","adjust","background"].includes(activeTool) ? "true" : "false"} style={{gridTemplateRows:timelineCollapsed ? "minmax(0,1fr) 0 138px 16px" : `minmax(260px, 38dvh) minmax(190px,24dvh) 112px 24px`}} >
          <div className="editor-preview-zone">
            
            <div ref={previewFrameRef} className={"editor-preview-frame ratio-frame ratio-"+aspectRatio.replace(":","-")} onPointerDownCapture={e=>{if(e.pointerType!=="touch")return;previewGesturePointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(previewGesturePointers.current.size===2&&previewTransformDrag.current?.kind==="clip"&&previewClip){const points=[...previewGesturePointers.current.values()];const dx=points[1].x-points[0].x,dy=points[1].y-points[0].y;const motion=getPreviewLayerMotion(previewClip);previewMultiGesture.current={clipId:previewClip.id,localTime:Math.max(0,playhead-previewClip.start),startDistance:Math.max(8,Math.hypot(dx,dy)),startAngle:Math.atan2(dy,dx)*180/Math.PI,startZoom:motion.zoom,startRotation:motion.rotation,snapshot:captureProjectSnapshot()};previewTransformDrag.current=null;try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}}}} onPointerUpCapture={e=>{if(!previewMultiGesture.current)return;e.stopPropagation();previewGesturePointers.current.delete(e.pointerId);if(previewGesturePointers.current.size<2){const multi=previewMultiGesture.current;previewMultiGesture.current=null;previewGesturePointers.current.clear();setUndoStack(old=>[...old.slice(-49),multi.snapshot]);setRedoStack([]);setStatus("Clip scale and rotation adjusted. Motion keyframes saved automatically.");previewTransformDrag.current=null;}}} onPointerCancelCapture={e=>{if(!previewMultiGesture.current)return;const multi=previewMultiGesture.current;previewMultiGesture.current=null;previewGesturePointers.current.clear();previewTransformDrag.current=null;setClips(multi.snapshot.clips);}} onPointerMove={e=>{const multi=previewMultiGesture.current;if(multi){previewGesturePointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});const points=[...previewGesturePointers.current.values()];if(points.length>=2){const dx=points[1].x-points[0].x,dy=points[1].y-points[0].y;const distance=Math.max(8,Math.hypot(dx,dy));const angle=Math.atan2(dy,dx)*180/Math.PI;let delta=angle-multi.startAngle;if(delta>180)delta-=360;if(delta< -180)delta+=360;applyPreviewClipTransform({zoom:Math.max(25,Math.min(400,multi.startZoom*distance/multi.startDistance)),rotation:multi.startRotation+delta},multi.clipId,multi.localTime);}return;}const drag=previewTransformDrag.current;if(!drag||drag.pointerId!==e.pointerId)return;const rect=e.currentTarget.getBoundingClientRect();if(drag.kind==="clip"){if(drag.mode==="rotate"){const angle=Math.atan2(e.clientY-drag.centerY,e.clientX-drag.centerX)*180/Math.PI;const rotation=drag.originalRotation+angle-drag.startAngle;applyPreviewClipTransform({rotation},drag.id,drag.localTime);}else if(drag.mode==="resize"){const distance=Math.hypot(e.clientX-drag.centerX,e.clientY-drag.centerY);const zoom=Math.max(25,Math.min(400,drag.originalZoom*distance/Math.max(12,drag.initialDistance)));applyPreviewClipTransform({zoom},drag.id,drag.localTime);}else{const dx=(e.clientX-drag.startX)/Math.max(1,rect.width)*100,dy=(e.clientY-drag.startY)/Math.max(1,rect.height)*100;applyPreviewClipTransform({offsetX:Math.max(-100,Math.min(100,drag.originalOffsetX+dx)),offsetY:Math.max(-100,Math.min(100,drag.originalOffsetY+dy))},drag.id,drag.localTime);}}else if(drag.kind==="group"){const dx=(e.clientX-drag.startX)/Math.max(1,rect.width)*100,dy=(e.clientY-drag.startY)/Math.max(1,rect.height)*100;setImageLayers(drag.originalImages.map((item: TimelineImageLayer)=>drag.selectedIds.includes("image:"+item.id)&&!item.locked&&item.fit!=="cover"?{...item,x:Math.max(0,Math.min(100,(item.x??50)+dx)),y:Math.max(0,Math.min(100,(item.y??50)+dy))}:item));setTextLayers(drag.originalTexts.map((item: TimelineTextLayer)=>drag.selectedIds.includes("text:"+item.id)&&!item.locked?{...item,x:Math.max(0,Math.min(100,(item.x??50)+dx)),y:Math.max(0,Math.min(100,(item.y??50)+dy))}:item));setAlignmentGuides({x:false,y:false});}else if(drag.kind==="image"){if(drag.mode==="rotate"){const angle=Math.atan2(e.clientY-drag.centerY,e.clientX-drag.centerX)*180/Math.PI;const rotation=drag.originalRotation+angle-drag.startAngle;setImageLayers(old=>old.map(item=>item.id===drag.id?{...item,rotation}:item));}else if(drag.mode==="resize"){const distance=Math.hypot(e.clientX-drag.centerX,e.clientY-drag.centerY);const scale=Math.max(.1,Math.min(2.5,drag.originalScale*distance/Math.max(12,drag.initialDistance)));setImageLayers(old=>old.map(item=>item.id===drag.id?{...item,scale}:item));}else{let x=Math.max(0,Math.min(100,drag.originalX+(e.clientX-drag.startX)/Math.max(1,rect.width)*100));let y=Math.max(0,Math.min(100,drag.originalY+(e.clientY-drag.startY)/Math.max(1,rect.height)*100));const sx=[0,25,50,75,100].sort((a,b)=>Math.abs(a-x)-Math.abs(b-x))[0];const sy=[0,25,50,75,100].sort((a,b)=>Math.abs(a-y)-Math.abs(b-y))[0];const snapX=Math.abs(sx-x)<=1.4,snapY=Math.abs(sy-y)<=1.4;if(snapX)x=sx;if(snapY)y=sy;setAlignmentGuides({x:snapX,y:snapY});setImageLayers(old=>old.map(item=>item.id===drag.id?{...item,x,y}:item));}}else{if(drag.mode==="rotate"){const angle=Math.atan2(e.clientY-drag.centerY,e.clientX-drag.centerX)*180/Math.PI;const rotation=drag.originalRotation+angle-drag.startAngle;setTextLayers(old=>old.map(item=>item.id===drag.id?{...item,rotation}:item));}else if(drag.mode==="resize"){const distance=Math.hypot(e.clientX-drag.centerX,e.clientY-drag.centerY);const fontSize=Math.max(10,Math.min(240,drag.originalFontSize*distance/Math.max(12,drag.initialDistance)));setTextLayers(old=>old.map(item=>item.id===drag.id?{...item,fontSize}:item));}else{let x=Math.max(0,Math.min(100,drag.originalX+(e.clientX-drag.startX)/Math.max(1,rect.width)*100));let y=Math.max(0,Math.min(100,drag.originalY+(e.clientY-drag.startY)/Math.max(1,rect.height)*100));const sx=[0,25,50,75,100].sort((a,b)=>Math.abs(a-x)-Math.abs(b-x))[0];const sy=[0,25,50,75,100].sort((a,b)=>Math.abs(a-y)-Math.abs(b-y))[0];const snapX=Math.abs(sx-x)<=1.4,snapY=Math.abs(sy-y)<=1.4;if(snapX)x=sx;if(snapY)y=sy;setAlignmentGuides({x:snapX,y:snapY});setTextLayers(old=>old.map(item=>item.id===drag.id?{...item,x,y}:item));}}}} onPointerUp={e=>{const drag=previewTransformDrag.current;if(!drag||drag.pointerId!==e.pointerId)return;previewTransformDrag.current=null;setAlignmentGuides({x:false,y:false});try{e.currentTarget.releasePointerCapture(e.pointerId);}catch{}if(Math.abs(e.clientX-drag.startX)>2||Math.abs(e.clientY-drag.startY)>2){setUndoStack(old=>[...old.slice(-49),drag.snapshot]);setRedoStack([]);setStatus(drag.kind==="clip"?"Clip repositioned in preview. Motion keyframe saved automatically.":(drag.kind==="image"?"Image":"Text")+" layer adjusted in preview. Undo is available.");}}} onPointerCancel={e=>{const drag=previewTransformDrag.current;if(!drag||drag.pointerId!==e.pointerId)return;previewTransformDrag.current=null;setAlignmentGuides({x:false,y:false});setImageLayers(drag.snapshot.imageLayers);setTextLayers(drag.snapshot.textLayers);if(drag.kind==="clip")setClips(drag.snapshot.clips);}}>
              <svg aria-hidden="true" width="0" height="0" style={{position:"absolute"}}><defs>{activeTimelineClips.filter(item=>item.chromaKeyEnabled).map(item=><filter key={item.id} id={"nexus-chroma-"+item.id} colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values={getChromaSvgMatrix(item.chromaKeyColor||"#00ff00",item.chromaKeyTolerance??70,item.chromaKeySoftness??28)}/></filter>)}</defs></svg>
              {previewAsset?.kind==="video"&&!previewAsset.objectUrl?<div className="editor-preview-empty"><b>{previewAsset.file ? "Restoring video preview…" : "Video file needs to be re-imported"}</b><small>{previewAsset.file ? "Preparing a fresh local media link" : "The project has its edit data, but the original video file is not attached on this device."}</small><button onClick={()=>setShowAttachmentPicker(true)}><Plus size={16}/> Re-import video</button></div>:previewAsset?.kind==="video"&&previewAsset.objectUrl?<video key={previewClip?.id+"-"+previewAsset.id} ref={video} src={previewAsset.objectUrl} playsInline preload="auto" muted={true} onPlay={()=>setPreviewPlaying(true)} onPause={()=>setPreviewPlaying(false)} onEnded={()=>{setPreviewPlaying(false);setPlayhead(duration);}} onLoadedMetadata={e=>{if(previewClip){const target=clipSourceAtTimeline(previewClip,Math.max(0,playhead-previewClip.start));try{e.currentTarget.currentTime=Math.min(target,Math.max(0,e.currentTarget.duration-.04));}catch{}}}} onLoadedData={e=>{if(previewClip){const target=clipSourceAtTimeline(previewClip,Math.max(0,playhead-previewClip.start));if(Math.abs(e.currentTarget.currentTime-target)>.08){try{e.currentTarget.currentTime=Math.min(target,Math.max(0,e.currentTarget.duration-.04));}catch{}}}}} onError={e=>{const code=e.currentTarget.error?.code;const detail=e.currentTarget.error?.message;setStatus("Video preview could not decode "+previewAsset.name+" (media error "+(code||"unknown")+(detail?": "+detail:"")+"). Try an H.264 MP4 or WebM version.");}} onTimeUpdate={e=>{if(previewClip){const el=e.currentTarget;const paired=videoAudioPreview.current;if(paired&&Math.abs(paired.currentTime-el.currentTime)>.18){try{paired.currentTime=el.currentTime;}catch{}}playheadFromPlayback.current=true;setPlayhead(previewClip.start+clipTimelineAtSource(previewClip,el.currentTime));}}} onPointerDown={e=>{if(previewMultiGesture.current)return;if(!previewClip||e.button!==0||trackStates.find(track=>track.id===previewClip.trackId)?.locked)return;e.stopPropagation();setSelected(previewClip.id);const motion=getPreviewLayerMotion(previewClip);previewTransformDrag.current={kind:"clip",id:previewClip.id,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,originalOffsetX:motion.offsetX,originalOffsetY:motion.offsetY,localTime:Math.max(0,playhead-previewClip.start),snapshot:captureProjectSnapshot()};previewFrameRef.current?.setPointerCapture(e.pointerId);}} style={{width:"100%",height:"100%",maxWidth:"100%",maxHeight:"100%",minWidth:0,minHeight:0,display:"block",background:"#050508",visibility:"visible",touchAction:"none",cursor:previewClip?"move":"default",animation:previewClip?.visualEffect==="Shake"?"nexus-preview-shake .12s infinite":undefined,filter: visualFilter(previewClip) + (previewAnimated.transitionBlur ? ` blur(${previewAnimated.transitionBlur}px)` : "") + (previewClip?.visualEffect === "Blur" ? ` blur(${5 * (previewClip.visualEffectIntensity ?? 100) / 100}px)` : "") + (previewClip?.visualEffect === "Glitch" ? " contrast(1.12) saturate(1.16)" : "") + (previewClip?.visualEffect === "Retro DV" ? " saturate(.82) contrast(1.08)" : "") + (previewClip?.visualEffect === "Chromatic Aberration" ? " saturate(1.14) contrast(1.06)" : "") + (previewClip?.visualEffect === "Sparkle" ? " brightness(1.08) saturate(1.14)" : "") + (previewClip?.chromaKeyEnabled ? ` url(#nexus-chroma-${previewClip.id})` : ""), opacity: previewAnimated.opacity * previewAnimated.transitionAlpha * (trackStates.find(item=>item.id===previewClip?.trackId)?.opacity??1), mixBlendMode: (trackStates.find(item=>item.id===previewClip?.trackId)?.blendMode??"normal") as CSSProperties["mixBlendMode"], transform: `translate(${previewAnimated.offsetX + previewAnimated.slide}%, ${previewAnimated.offsetY}%) rotate(${previewAnimated.rotation}deg) scale(${previewAnimated.zoom * previewAnimated.zoomBoost}%) scaleX(${previewClip?.flipHorizontal ? -1 : 1}) scaleY(${previewClip?.flipVertical ? -1 : 1})`, transformOrigin: "center", objectFit: previewClip?.fit === "cover" ? "cover" : "contain", clipPath:getMaskClipPath(previewClip?.maskShape,previewClip?.maskRadius)!=="none"?getMaskClipPath(previewClip?.maskShape,previewClip?.maskRadius):previewAnimated.wipe<1?`inset(0 ${(1-previewAnimated.wipe)*100}% 0 0)`:"none"}}/>:previewAsset?.kind==="image"&&!previewAsset.objectUrl?<div className="editor-preview-empty"><b>{previewAsset.file?"Restoring photo preview…":"Photo file needs to be re-imported"}</b><small>{previewAsset.file?"Preparing a fresh local media link":"The project has its edit data, but the original photo is not attached on this device."}</small><button onClick={()=>setShowAttachmentPicker(true)}><Plus size={16}/> Re-import photo</button></div>:previewAsset?.kind==="image"&&previewAsset.objectUrl?<img src={previewAsset.objectUrl} alt="Selected media preview" onError={()=>setStatus("This photo could not be decoded for preview. Try a JPG or PNG image.")} onPointerDown={e=>{if(previewMultiGesture.current)return;if(!previewClip||e.button!==0||trackStates.find(track=>track.id===previewClip.trackId)?.locked)return;e.stopPropagation();setSelected(previewClip.id);const motion=getPreviewLayerMotion(previewClip);previewTransformDrag.current={kind:"clip",id:previewClip.id,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,originalOffsetX:motion.offsetX,originalOffsetY:motion.offsetY,localTime:Math.max(0,playhead-previewClip.start),snapshot:captureProjectSnapshot()};previewFrameRef.current?.setPointerCapture(e.pointerId);}} style={{width:"100%",height:"100%",maxWidth:"100%",maxHeight:"100%",display:"block",touchAction:"none",cursor:previewClip?"move":"default",objectFit:previewClip?.fit==="cover"?"cover":"contain",background:"#050508",visibility:"visible",filter: visualFilter(previewClip) + (previewAnimated.transitionBlur ? ` blur(${previewAnimated.transitionBlur}px)` : "") + (previewClip?.visualEffect === "Blur" ? ` blur(${5 * (previewClip.visualEffectIntensity ?? 100) / 100}px)` : "") + (previewClip?.visualEffect === "Glitch" ? " contrast(1.12) saturate(1.16)" : "") + (previewClip?.visualEffect === "Retro DV" ? " saturate(.82) contrast(1.08)" : "") + (previewClip?.visualEffect === "Chromatic Aberration" ? " saturate(1.14) contrast(1.06)" : "") + (previewClip?.visualEffect === "Sparkle" ? " brightness(1.08) saturate(1.14)" : ""), opacity: previewAnimated.opacity * previewAnimated.transitionAlpha * (trackStates.find(item=>item.id===previewClip?.trackId)?.opacity??1), mixBlendMode: (trackStates.find(item=>item.id===previewClip?.trackId)?.blendMode??"normal") as CSSProperties["mixBlendMode"], transform: `translate(${previewAnimated.offsetX + previewAnimated.slide}%, ${previewAnimated.offsetY}%) rotate(${previewAnimated.rotation}deg) scale(${previewAnimated.zoom * previewAnimated.zoomBoost}%) scaleX(${previewClip?.flipHorizontal ? -1 : 1}) scaleY(${previewClip?.flipVertical ? -1 : 1})`, transformOrigin: "center", clipPath:getMaskClipPath(previewClip?.maskShape,previewClip?.maskRadius)!=="none"?getMaskClipPath(previewClip?.maskShape,previewClip?.maskRadius):previewAnimated.wipe<1?`inset(0 ${(1-previewAnimated.wipe)*100}% 0 0)`:"none"}}/>:(!activeTimelineClips.some(clip=>assets.some(asset=>asset.id===clip.assetId&&asset.kind!=="audio"))&&!visibleTextLayers.length&&!imageLayers.some(layer=>layer.visible&&playhead>=layer.start&&playhead<layer.start+layer.duration))?<div className="editor-preview-empty"><div className="preview-n">N</div><b>Your story starts here</b><small>Import media to begin editing</small><button onClick={()=>setShowAttachmentPicker(true)}><Plus size={16}/> Import media</button></div>:null}
              {previewClip&&selected===previewClip.id&&!trackStates.find(track=>track.id===previewClip.trackId)?.locked&&<span role="button" tabIndex={0} aria-label="Resize selected video or image" title="Drag to resize selected clip" onPointerDown={e=>{e.stopPropagation();e.preventDefault();const rect=previewFrameRef.current?.getBoundingClientRect();if(!rect)return;const motion=getPreviewLayerMotion(previewClip);const centerX=rect.left+rect.width/2,centerY=rect.top+rect.height/2;previewTransformDrag.current={kind:"clip",mode:"resize",id:previewClip.id,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,centerX,centerY,initialDistance:Math.hypot(e.clientX-centerX,e.clientY-centerY),originalZoom:motion.zoom,localTime:Math.max(0,playhead-previewClip.start),snapshot:captureProjectSnapshot()};previewFrameRef.current?.setPointerCapture(e.pointerId);}} style={{position:"absolute",right:8,bottom:8,width:24,height:24,zIndex:35,borderRadius:7,background:"#38bdf8",border:"2px solid white",boxShadow:"0 2px 10px #0009",touchAction:"none",cursor:"nwse-resize"}}/>}{previewClip&&selected===previewClip.id&&!trackStates.find(track=>track.id===previewClip.trackId)?.locked&&<span role="button" tabIndex={0} aria-label="Rotate selected video or image" title="Drag to rotate selected clip" onPointerDown={e=>{e.stopPropagation();e.preventDefault();const rect=previewFrameRef.current?.getBoundingClientRect();if(!rect)return;const motion=getPreviewLayerMotion(previewClip);const centerX=rect.left+rect.width/2,centerY=rect.top+rect.height/2;previewTransformDrag.current={kind:"clip",mode:"rotate",id:previewClip.id,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,centerX,centerY,startAngle:Math.atan2(e.clientY-centerY,e.clientX-centerX)*180/Math.PI,originalRotation:motion.rotation,localTime:Math.max(0,playhead-previewClip.start),snapshot:captureProjectSnapshot()};previewFrameRef.current?.setPointerCapture(e.pointerId);}} style={{position:"absolute",left:"50%",top:8,transform:"translateX(-50%)",width:22,height:22,zIndex:35,borderRadius:"50%",background:"#a78bfa",border:"2px solid white",boxShadow:"0 2px 10px #0009",touchAction:"none",cursor:"grab"}}/>}<CreativeEffectOverlay name={previewClip?.visualEffect} intensity={previewClip?.visualEffectIntensity ?? 100} />
              {activeTimelineClips.filter(clip=>clip.id!==previewClip?.id && assets.some(item=>item.id===clip.assetId && item.kind!=="audio") && !trackStates.find(track=>track.id===clip.trackId)?.hidden).map(layerClip=>{
                const layerAsset=assets.find(item=>item.id===layerClip.assetId); if(!layerAsset?.objectUrl)return null;
                const motion=getPreviewLayerMotion(layerClip);
                const blendModes:Record<string,CSSProperties["mixBlendMode"]>={normal:"normal",multiply:"multiply",screen:"screen",overlay:"overlay",darken:"darken",lighten:"lighten","soft-light":"soft-light","hard-light":"hard-light"};
                const mask=getMaskClipPath(layerClip.maskShape,layerClip.maskRadius);
                const wipe=motion.wipe<1?`inset(0 ${(1-motion.wipe)*100}% 0 0)`:mask;
                const layerStyle:CSSProperties={position:"absolute",inset:0,width:"100%",height:"100%",objectFit:layerClip.fit==="contain"?"contain":"cover",opacity:motion.opacity*motion.alpha*(trackStates.find(item=>item.id===layerClip.trackId)?.opacity??1),filter:visualFilter(layerClip)+(motion.blur?` blur(${motion.blur}px)`:"")+(layerClip.chromaKeyEnabled?` url(#nexus-chroma-${layerClip.id})`:""),transform:`translate(${motion.offsetX+motion.slide}%, ${motion.offsetY}%) rotate(${motion.rotation}deg) scale(${motion.zoom*motion.zoomBoost}%) scaleX(${layerClip.flipHorizontal?-1:1}) scaleY(${layerClip.flipVertical?-1:1})`,transformOrigin:"center",mixBlendMode:blendModes[trackStates.find(item=>item.id===layerClip.trackId)?.blendMode||layerClip.blendMode||"normal"],pointerEvents:"none",clipPath:wipe};
                return layerAsset.kind==="image"?<img key={layerClip.id} src={layerAsset.objectUrl} alt="" aria-hidden="true" style={layerStyle}/>:<video key={layerClip.id} src={layerAsset.objectUrl} muted playsInline autoPlay onLoadedMetadata={event=>{try{event.currentTarget.currentTime=clipSourceAtTimeline(layerClip,Math.max(0,playhead-layerClip.start));}catch{}}} style={layerStyle}/>;
              })}
              {!!previewClip?.vignette && <div aria-hidden="true" style={{position:"absolute",inset:0,pointerEvents:"none",zIndex:1,background:`radial-gradient(ellipse at center, transparent 42%, rgba(0,0,0,${Math.max(0,Math.min(100,previewClip.vignette))/100*.82}) 100%)`}}/>}
              {imageLayers.filter(layer=>layer.visible && playhead>=layer.start && playhead<layer.start+layer.duration && !trackStates.find(track=>track.id===layer.trackId)?.hidden).map(layer=>{const image=assets.find(item=>item.id===layer.assetId);if(!image?.objectUrl)return null;const selected=selectedImageLayer===layer.id||selectedOverlayIds.includes("image:"+layer.id);return <div key={layer.id} onClick={e=>{setSelectedImageLayer(layer.id);setSelectedTextLayer(null);setSelectedOverlayIds(old=>e.shiftKey?(old.includes("image:"+layer.id)?old.filter(id=>id!=="image:"+layer.id):[...old,"image:"+layer.id]):["image:"+layer.id]);}} onPointerDown={e=>{if(layer.locked||layer.fit==="cover"||e.button!==0)return;e.stopPropagation();setSelectedImageLayer(layer.id);const rect=e.currentTarget.parentElement?.getBoundingClientRect();if(!rect)return;const resize=(e.target as HTMLElement).dataset.previewResize==="true";const rotate=(e.target as HTMLElement).dataset.previewRotate==="true";const centerX=rect.left+layer.x/100*rect.width,centerY=rect.top+layer.y/100*rect.height;const group=selectedOverlayIds.length>1&&selectedOverlayIds.includes("image:"+layer.id);previewTransformDrag.current=group?{kind:"group",mode:"move",id:layer.id,selectedIds:[...selectedOverlayIds],pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,originalImages:[...imageLayers],originalTexts:[...textLayers],snapshot:captureProjectSnapshot()}:{kind:"image",mode:rotate?"rotate":resize?"resize":"move",id:layer.id,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,originalX:layer.x,originalY:layer.y,originalScale:layer.scale,originalRotation:layer.rotation,startAngle:Math.atan2(e.clientY-centerY,e.clientX-centerX)*180/Math.PI,centerX,centerY,initialDistance:Math.hypot(e.clientX-centerX,e.clientY-centerY),snapshot:captureProjectSnapshot()};previewFrameRef.current?.setPointerCapture(e.pointerId);}} style={{position:"absolute",left:layer.fit==="cover"?"0":layer.x+"%",top:layer.fit==="cover"?"0":layer.y+"%",width:layer.fit==="cover"?"100%":(50*layer.scale)+"%",height:layer.fit==="cover"?"100%":"auto",maxHeight:layer.fit==="cover"?"none":"90%",transform:layer.fit==="cover"?"none":`translate(-50%,-50%) rotate(${layer.rotation}deg)`,zIndex:layer.fit==="cover"?-1:20+(layer.stackOrder??imageLayers.filter(item=>item.fit!=="cover").findIndex(item=>item.id===layer.id)),outline:selected?"1px solid #38bdf8":"none",touchAction:"none",cursor:layer.locked?"default":"move"}}><img src={image.objectUrl} alt="" aria-hidden="true" draggable={false} style={{display:"block",width:"100%",height:"100%",maxHeight:"90%",objectFit:layer.fit||"contain",clipPath:layer.fit==="cover"?"none":layer.maskShape==="circle"?"circle(50% at 50% 50%)":layer.maskShape==="rounded"?`inset(0 round ${Math.max(0,Math.min(50,layer.maskRadius??12))}%)`:layer.maskShape==="horizontal"?"inset(25% 0)":layer.maskShape==="vertical"?"inset(0 25%)":layer.maskShape==="diamond"?"polygon(50% 0,100% 50%,50% 100%,0 50%)":layer.maskShape==="hexagon"?"polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)":layer.maskShape==="star"?"polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 93%,50% 72%,21% 93%,32% 57%,2% 35%,39% 35%)":"none",opacity:layer.opacity*(trackStates.find(track=>track.id===layer.trackId)?.opacity??1),mixBlendMode:(({normal:"normal",multiply:"multiply",screen:"screen",overlay:"overlay",darken:"darken",lighten:"lighten","soft-light":"soft-light","hard-light":"hard-light"} as Record<string,CSSProperties["mixBlendMode"]>)[layer.blendMode||trackStates.find(track=>track.id===layer.trackId)?.blendMode||"normal"]||"normal"),pointerEvents:"none"}}/>{selected&&!layer.locked&&layer.fit!=="cover"&&<span data-preview-resize="true" aria-label="Resize image layer" style={{position:"absolute",right:-9,bottom:-9,width:20,height:20,borderRadius:6,background:"#38bdf8",border:"2px solid white",boxShadow:"0 1px 6px #0008",touchAction:"none"}}/>}{selected&&!layer.locked&&<span data-preview-rotate="true" aria-label="Rotate image layer" title="Drag to rotate" style={{position:"absolute",left:"50%",top:-19,transform:"translateX(-50%)",width:17,height:17,borderRadius:"50%",background:"#a78bfa",border:"2px solid white",boxShadow:"0 1px 6px #0008",touchAction:"none",cursor:"grab"}}/>}</div>;})}{visibleTextLayers.map((layer,index)=>{const local=Math.max(0,playhead-layer.start);const enterProgress=Math.max(0,Math.min(1,local/.55));const exitProgress=Math.max(0,Math.min(1,(local-(layer.duration-.55))/.55));const loopProgress=(local%1.1)/1.1;const animationMode=layer.animationMode||"In";const p=animationMode==="Out"?1-exitProgress:animationMode==="Loop"?loopProgress:enterProgress;const eased=1-Math.pow(1-p,3);const exit=1;const anim=layer.animation||"fade";const fade=anim==="fade"?Math.min(p/.65,exit):anim==="flicker"?(Math.sin(local*28)>-.25?1:.35)*exit:anim==="blur-in"?p*exit:anim==="wipe"?p*exit:Math.min(1,p*1.8)*exit;const popScale=anim==="pop"?.82+eased*.18:anim==="zoom-in"?.55+eased*.45:anim==="zoom-out"?1.45-.45*eased:anim==="bounce"?1+Math.sin(p*Math.PI*3)*.12*(1-p):anim==="elastic"?1+Math.sin(p*Math.PI*4)*.2*(1-p):anim==="pulse"?1+Math.sin(local*7)*.06:anim==="spin-pop"?.5+eased*.5:1;const tx=anim==="slide-left"?-34*(1-p):anim==="slide-right"?34*(1-p):anim==="drift"?Math.sin(local*1.6)*10:0;const ty=anim==="rise"?28*(1-p):anim==="drop"?-28*(1-p):anim==="float"?Math.sin(local*2.4)*9:0;const rotation=anim==="rotate"?360*(1-p):anim==="swing"?Math.sin(local*5)*12:anim==="shake"?Math.sin(local*35)*5:anim==="spin-pop"?-180*(1-p):0;const rotateX=anim==="flip"?180*(1-p):0;const reveal=anim==="type-reveal"||anim==="wipe"?`inset(0 ${(1-p)*100}% 0 0)`:"none";const tracking=anim==="tracking"?(1-p)*12:0;const glow=anim==="glow-pulse"?`0 0 ${8+Math.sin(local*6)*7}px rgba(155,125,255,.95)`:undefined;const blur=anim==="blur-in"?(1-p)*9:0;const effectStyle=layer.effectPreset?resolveTextEffect(layer.effectPreset,{intensity:layer.effectIntensity,color:layer.effectColor,secondaryColor:layer.effectSecondaryColor}):undefined;return <div key={layer.id} className="nexus-text-overlay" contentEditable={selectedTextLayer===layer.id&&!layer.locked&&activeTool==="text"&&activeSubtool==="EditText"} suppressContentEditableWarning onInput={e=>{if(selectedTextLayer===layer.id)updateSelectedText({text:e.currentTarget.innerText});}} onClick={e=>{const target=e.currentTarget;setSelectedTextLayer(layer.id);setSelectedImageLayer(null);setSelectedOverlayIds(old=>e.shiftKey?(old.includes("text:"+layer.id)?old.filter(id=>id!=="text:"+layer.id):[...old,"text:"+layer.id]):["text:"+layer.id]);setActiveTool("text");setActiveSubtool("EditText");requestAnimationFrame(()=>target.focus());}} onDoubleClick={e=>{e.stopPropagation();const target=e.currentTarget;setSelectedTextLayer(layer.id);setSelectedImageLayer(null);setActiveTool("text");setActiveSubtool("EditText");requestAnimationFrame(()=>{target.focus();const selection=window.getSelection();const range=document.createRange();range.selectNodeContents(target);range.collapse(false);selection?.removeAllRanges();selection?.addRange(range);});}} onPointerDown={e=>{if(layer.locked||e.button!==0)return;if(activeTool==="text"&&activeSubtool==="EditText"&&(e.target as HTMLElement).dataset.previewResize!=="true"&&(e.target as HTMLElement).dataset.previewRotate!=="true"&&(e.target as HTMLElement).dataset.previewMove!=="true"){setSelectedTextLayer(layer.id);setSelectedImageLayer(null);setActiveTool("text");setActiveSubtool("EditText");return;}e.stopPropagation();setSelectedTextLayer(layer.id);const rect=e.currentTarget.parentElement?.getBoundingClientRect();if(!rect)return;const resize=(e.target as HTMLElement).dataset.previewResize==="true";const rotate=(e.target as HTMLElement).dataset.previewRotate==="true";const centerX=rect.left+(layer.x??50)/100*rect.width,centerY=rect.top+(layer.y??50)/100*rect.height;const group=selectedOverlayIds.length>1&&selectedOverlayIds.includes("text:"+layer.id);previewTransformDrag.current=group?{kind:"group",mode:"move",id:layer.id,selectedIds:[...selectedOverlayIds],pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,originalImages:[...imageLayers],originalTexts:[...textLayers],snapshot:captureProjectSnapshot()}:{kind:"text",mode:rotate?"rotate":resize?"resize":"move",id:layer.id,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,originalX:layer.x??50,originalY:layer.y??50,originalFontSize:layer.fontSize,originalRotation:layer.rotation||0,startAngle:Math.atan2(e.clientY-centerY,e.clientX-centerX)*180/Math.PI,centerX,centerY,initialDistance:Math.hypot(e.clientX-centerX,e.clientY-centerY),snapshot:captureProjectSnapshot()};previewFrameRef.current?.setPointerCapture(e.pointerId);}} style={{...getGraphicsFallbackStyle(layer.text,layer.color,layer.fontSize,layer.fontFamily),...(effectStyle||{}),opacity:(layer.opacity??1)*fade,left:(layer.x??50)+"%",top:(layer.y??50)+"%",transform:`translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) rotate(${(layer.rotation||0)+rotation}deg) rotateX(${rotateX}deg) scale(${popScale})`,clipPath:reveal,filter:blur?`blur(${blur}px)`:"none",letterSpacing:tracking+"px",textAlign:layer.align||"center",background:layer.backgroundColor||"transparent",padding:(layer.padding||0)+"px",borderRadius:layer.bubbleRadius!==undefined?layer.bubbleRadius+"px":undefined,border:layer.bubbleBorder||undefined,mixBlendMode:(layer.blendMode||"normal") as CSSProperties["mixBlendMode"],textShadow:glow||effectStyle?.textShadow||layer.textShadow||(layer.shadow===false?"none":undefined),zIndex:20+(layer.stackOrder??(imageLayers.filter(item=>item.fit!=="cover").length+textLayers.indexOf(layer))),outline:(selectedTextLayer===layer.id||selectedOverlayIds.includes("text:"+layer.id))?"1px solid #38bdf8":"none",touchAction:"none",cursor:layer.locked?"default":"move",position:"absolute"}}>{layer.text}{selectedTextLayer===layer.id&&!layer.locked&&<span data-preview-resize="true" aria-label="Resize text layer" style={{position:"absolute",right:-9,bottom:-9,width:20,height:20,borderRadius:6,background:"#38bdf8",border:"2px solid white",boxShadow:"0 1px 6px #0008",touchAction:"none"}}/>}{selectedTextLayer===layer.id&&!layer.locked&&<span data-preview-move="true" aria-label="Move text layer" title="Drag to move text" style={{position:"absolute",left:-19,top:-19,width:17,height:17,borderRadius:5,background:"#22c1a6",border:"2px solid white",boxShadow:"0 1px 6px #0008",touchAction:"none",cursor:"move"}}/>}{selectedTextLayer===layer.id&&!layer.locked&&<span data-preview-rotate="true" aria-label="Rotate text layer" title="Drag to rotate" style={{position:"absolute",left:"50%",top:-19,transform:"translateX(-50%)",width:17,height:17,borderRadius:"50%",background:"#a78bfa",border:"2px solid white",boxShadow:"0 1px 6px #0008",touchAction:"none",cursor:"grab"}}/>}</div>;})}
              {alignmentGuides.x&&<div aria-hidden="true" style={{position:"absolute",top:0,bottom:0,left:"50%",width:1,background:"#38bdf8",zIndex:30,pointerEvents:"none",boxShadow:"0 0 5px #38bdf8"}}/>}{alignmentGuides.y&&<div aria-hidden="true" style={{position:"absolute",left:0,right:0,top:"50%",height:1,background:"#38bdf8",zIndex:30,pointerEvents:"none",boxShadow:"0 0 5px #38bdf8"}}/>}
              {previewAsset?.kind==="video" && previewAsset.objectUrl && <audio key={"video-audio-"+(previewClip?.id||"none")+"-"+previewAsset.id} ref={videoAudioPreview} src={previewAsset.objectUrl} preload="auto" style={{display:"none"}} onLoadedMetadata={e=>{if(previewClip){try{e.currentTarget.currentTime=clipSourceAtTimeline(previewClip,Math.max(0,playhead-previewClip.start));}catch{}}}} onEnded={()=>{setPreviewPlaying(false);}}/>}
              {previewAsset?.kind==="audio" && previewAsset.objectUrl && <audio ref={audioPreview} src={previewAsset.objectUrl} preload="auto" muted={false} style={{display:"none"}} onPlay={()=>setPreviewPlaying(true)} onPause={()=>setPreviewPlaying(false)} onEnded={()=>{setPreviewPlaying(false);setPlayhead(previewClip?Math.min(duration,previewClip.start+clipDuration(previewClip)):duration);}} onTimeUpdate={e=>{if(previewClip){playheadFromPlayback.current=true;setPlayhead(previewClip.start+clipTimelineAtSource(previewClip,e.currentTarget.currentTime));}}}/>} 
            </div>
            
            {selectedOverlayIds.length>1&&<div className="editor-transport" style={{display:"flex",flexWrap:"wrap",gap:6,alignItems:"center"}}><b style={{fontSize:11,marginRight:6}}>SELECTED {selectedOverlayEntries().length} LAYERS</b><button onClick={updateSelectedOverlayVisibility}>{selectedOverlayEntries().some(entry=>entry.layer.visible===false)?"Show selected":"Hide selected"}</button><button onClick={updateSelectedOverlayLock}>{selectedOverlayEntries().some(entry=>entry.layer.locked)?"Unlock selected":"Lock selected"}</button><button onClick={deleteSelectedOverlays}>Delete selected</button><span style={{fontSize:10,opacity:.7}}>Align</span>{[{id:"left",label:"Left"},{id:"center-x",label:"Centre X"},{id:"right",label:"Right"},{id:"top",label:"Top"},{id:"center-y",label:"Middle"},{id:"bottom",label:"Bottom"}].map(item=><button key={item.id} onClick={()=>alignSelectedOverlays(item.id as "left"|"center-x"|"right"|"top"|"center-y"|"bottom")}>{item.label}</button>)}<button onClick={()=>setSelectedOverlayIds([])}>Clear selection</button></div>}
            
            {selectedImageLayer && (()=>{const layer=imageLayers.find(item=>item.id===selectedImageLayer);return layer?<div className="editor-transport image-layer-controls"><span>IMAGE LAYER</span><label>Start (s) <input type="number" min="0" max={Math.max(0,duration)} step="0.1" value={layer.start} disabled={layer.locked} onChange={e=>updateSelectedImageLayer({start:Math.max(0,Math.min(duration,Number(e.target.value)||0))})}/></label><label>Duration (s) <input type="number" min="0.1" max="600" step="0.1" value={layer.duration} disabled={layer.locked} onChange={e=>updateSelectedImageLayer({duration:Math.max(0.1,Math.min(600,Number(e.target.value)||0.1))})}/></label><label>X <input type="range" min="0" max="100" value={layer.x} disabled={layer.locked} onChange={e=>updateSelectedImageLayer({x:Number(e.target.value)})}/></label><label>Y <input type="range" min="0" max="100" value={layer.y} disabled={layer.locked} onChange={e=>updateSelectedImageLayer({y:Number(e.target.value)})}/></label><label>Scale <input type="range" min="0.1" max="2.5" step="0.05" value={layer.scale} disabled={layer.locked} onChange={e=>updateSelectedImageLayer({scale:Number(e.target.value)})}/></label><label>Rotation <input type="range" min="-180" max="180" value={layer.rotation} disabled={layer.locked} onChange={e=>updateSelectedImageLayer({rotation:Number(e.target.value)})}/></label><label>Opacity <input type="range" min="0" max="1" step="0.05" value={layer.opacity} disabled={layer.locked} onChange={e=>updateSelectedImageLayer({opacity:Number(e.target.value)})}/></label><label>Blend <select value={layer.blendMode||"normal"} disabled={layer.locked} onChange={e=>updateSelectedImageLayer({blendMode:e.target.value as TimelineImageLayer["blendMode"]})}><option value="normal">Normal</option><option value="multiply">Multiply</option><option value="screen">Screen</option><option value="overlay">Overlay</option><option value="darken">Darken</option><option value="lighten">Lighten</option><option value="soft-light">Soft light</option><option value="hard-light">Hard light</option></select></label><button disabled={layer.locked||overlayStackPosition(layer.id).index<=0} onClick={()=>reorderSelectedImageLayer(-1)} title="Move one step behind">Send backward</button><button disabled={layer.locked||overlayStackPosition(layer.id).index<0||overlayStackPosition(layer.id).index>=overlayStackPosition(layer.id).count-1} onClick={()=>reorderSelectedImageLayer(1)} title="Move one step ahead">Bring forward</button><button disabled={layer.locked||overlayStackPosition(layer.id).index<=0} onClick={()=>setSelectedImageLayerStackPosition("back")} title="Place behind every overlay">Send to back</button><button disabled={layer.locked||overlayStackPosition(layer.id).index>=overlayStackPosition(layer.id).count-1} onClick={()=>setSelectedImageLayerStackPosition("front")} title="Place above every overlay">Bring to front</button><button onClick={()=>updateSelectedImageLayer({visible:!layer.visible})}>{layer.visible?"Hide":"Show"}</button><button onClick={()=>updateSelectedImageLayer({locked:!layer.locked})}>{layer.locked?"Unlock":"Lock"}</button><button disabled={layer.locked||generationBusy!==null} onClick={regenerateSelectedImageLayer}>Regenerate / replace</button><button disabled={layer.locked} onClick={()=>{recordProjectHistory();setImageLayers(old=>old.filter(item=>item.id!==layer.id));setSelectedImageLayer(null);}}>Delete</button></div>:null;})()}{selectedClip&&assets.find(item=>item.id===selectedClip.assetId)?.kind==="video"&&<div className="nexus-video-audio-controls" aria-label="Selected video's original audio">
  <b>VIDEO SOUND</b><label>Original audio · {selectedClip.muted?"Muted":Math.round((selectedClip.gain??1)*100)+"%" }<input aria-label="Original video audio volume" type="range" min="0" max="2" step=".01" value={selectedClip.gain??1} onChange={e=>updateSelectedClip({gain:Number(e.target.value),muted:false})}/></label>
  <button type="button" onClick={()=>updateSelectedClip({muted:!selectedClip.muted})}>{selectedClip.muted?"Unmute video":"Mute video"}</button>
</div>}<div className="nexus-keyframe-toolbar" aria-label="Selected clip keyframe controls">
  <div className="nexus-keyframe-toolbar-label"><span aria-hidden="true">◇</span><div><b>KEYFRAMES</b><small>{selectedClip ? (selectedClip.keyframes||[]).length+" motion points · "+clock(Math.max(0,playhead-selectedClip.start))+" · drag diamonds on the clip" : "Select a video or image clip"}</small></div></div>
  <div className="nexus-keyframe-toolbar-actions">
    <button type="button" disabled={!selectedClip} onClick={()=>moveToAdjacentKeyframe(-1)} title="Previous keyframe" aria-label="Previous keyframe">‹</button>
    <button type="button" className="nexus-keyframe-add" disabled={!selectedClip} onClick={addKeyframeAtPlayhead} title="Add a keyframe at the playhead" aria-label="Add keyframe at playhead"><span aria-hidden="true">◇</span> Add keyframe</button>
    <button type="button" disabled={!selectedClip} onClick={()=>moveToAdjacentKeyframe(1)} title="Next keyframe" aria-label="Next keyframe">›</button>
    <button type="button" disabled={!selectedClip||!(selectedClip.keyframes||[]).length} onClick={removeNearestKeyframe} title="Remove nearest keyframe" aria-label="Remove nearest keyframe">−</button>
  </div>
  {selectedClip && selectedClip.keyframes?.length ? (()=>{const frame=getSelectedKeyframe(selectedClip);return frame?<div className="nexus-keyframe-properties" aria-label="Selected keyframe properties">
    <label>Time <input aria-label="Keyframe time" type="number" min="0" max={clipDuration(selectedClip)} step=".01" value={Number(frame.time.toFixed(2))} onChange={e=>updateSelectedKeyframe({time:Number(e.target.value)||0})}/></label>
    <label>Scale <input aria-label="Keyframe scale" type="number" min="10" max="400" step="1" value={Math.round(frame.zoom)} onChange={e=>updateSelectedKeyframe({zoom:Number(e.target.value)})}/></label>
    <label>Rotate <input aria-label="Keyframe rotation" type="number" min="-360" max="360" step="1" value={Math.round(frame.rotation)} onChange={e=>updateSelectedKeyframe({rotation:Number(e.target.value)})}/></label>
    <label>X <input aria-label="Keyframe horizontal position" type="number" min="-100" max="100" step="1" value={Math.round(frame.offsetX)} onChange={e=>updateSelectedKeyframe({offsetX:Number(e.target.value)})}/></label>
    <label>Y <input aria-label="Keyframe vertical position" type="number" min="-100" max="100" step="1" value={Math.round(frame.offsetY)} onChange={e=>updateSelectedKeyframe({offsetY:Number(e.target.value)})}/></label>
    <label>Opacity <input aria-label="Keyframe opacity" type="number" min="0" max="1" step=".05" value={Number(frame.opacity.toFixed(2))} onChange={e=>updateSelectedKeyframe({opacity:Number(e.target.value)})}/></label>
    <label>Easing <select aria-label="Keyframe easing" value={frame.easing||"linear"} onChange={e=>updateSelectedKeyframe({easing:e.target.value as ClipKeyframe["easing"]})}><option value="linear">Linear</option><option value="ease-in">Ease in</option><option value="ease-out">Ease out</option><option value="ease-in-out">Ease in/out</option></select></label>
  </div>:null;})():null}
</div>
<div className="nexus-preview-gesture-hint" aria-live="polite">Touch the preview to reposition · drag overlays to arrange · keyframes save automatically</div>
<div className="editor-preview-resize-handle" role="separator" aria-label="Resize preview and timeline" aria-orientation="horizontal" title="Drag to resize preview and timeline" onPointerDown={e=>{previewResizeDrag.current={startY:e.clientY,startRatio:previewRatio,pointerId:e.pointerId};e.currentTarget.setPointerCapture(e.pointerId);e.preventDefault();}} onPointerMove={e=>{const drag=previewResizeDrag.current;if(!drag||drag.pointerId!==e.pointerId)return;const bounds=e.currentTarget.closest(".editor-screen")?.getBoundingClientRect();if(!bounds)return;const next=drag.startRatio+(e.clientY-drag.startY)/Math.max(1,bounds.height)*100;setPreviewRatio(Math.max(42,Math.min(82,next)));}} onPointerUp={e=>{if(previewResizeDrag.current?.pointerId===e.pointerId)previewResizeDrag.current=null;try{e.currentTarget.releasePointerCapture(e.pointerId);}catch{}}} onPointerCancel={()=>{previewResizeDrag.current=null;}} onDoubleClick={()=>setPreviewRatio(64)}><span/></div><section className="nexus-timeline-controlbar" aria-label="Timeline editing controls">
            <div className="nexus-timeline-controlbar">
            <div className="nexus-timeline-transport">
              <div className="nexus-transport-pills"><i/><i/></div>
              <div className="nexus-transport-main">
                <span className="nexus-transport-time">{clock(playhead)} / {clock(duration)}</span>
                <button type="button" className="nexus-transport-rewind" aria-label="Rewind to timeline start" title="Rewind to timeline start" onClick={()=>{const element=previewAsset?.kind==="audio"?audioPreview.current:video.current;element?.pause();videoAudioPreview.current?.pause();setPreviewPlaying(false);playheadFromPlayback.current=false;timelineAutoScrollTarget.current=null;setPlayhead(0);const viewport=timelineScrollRef.current;if(viewport){viewport.scrollTo({left:0,behavior:"auto"});}if(element){try{element.currentTime=0;}catch{}}if(videoAudioPreview.current){try{videoAudioPreview.current.currentTime=0;}catch{}}setStatus("Playhead rewound to the beginning of the project.");}}><span aria-hidden="true">↶</span></button>
                <button type="button" className="nexus-transport-play" aria-label={previewPlaying?"Pause preview":"Play preview"} title={previewPlaying?"Pause preview":"Play preview"} onClick={()=>{const element=previewAsset?.kind==="audio"?audioPreview.current:video.current;if(!element)return;const paired=previewAsset?.kind==="video"?videoAudioPreview.current:null;if(element.paused){const ended=element.ended||(Number.isFinite(element.duration)&&element.duration>0&&element.currentTime>=element.duration-0.08);if(ended&&previewClip){const restartAt=clipSourceAtTimeline(previewClip,0);setPlayhead(previewClip.start);try{element.currentTime=restartAt;}catch{}window.requestAnimationFrame(()=>{const restarted=previewAsset?.kind==="audio"?audioPreview.current:video.current;if(restarted){try{restarted.currentTime=restartAt;}catch{}void restarted.play().catch(()=>setStatus("Tap play again to resume this media."));if(paired){try{paired.currentTime=restarted.currentTime;}catch{}void paired.play().catch(()=>setStatus("Video sound could not start. Tap play once more to allow audio playback."));}}});return;}if(playhead>=duration-0.1&&previewClip){const restartAt=clipSourceAtTimeline(previewClip,0);setPlayhead(previewClip.start);try{element.currentTime=restartAt;}catch{}window.requestAnimationFrame(()=>{const restarted=previewAsset?.kind==="audio"?audioPreview.current:video.current;if(restarted){try{restarted.currentTime=restartAt;}catch{}void restarted.play().catch(()=>setStatus("Tap play again to resume this media."));if(paired){try{paired.currentTime=restarted.currentTime;}catch{}void paired.play().catch(()=>setStatus("Video sound could not start. Tap play once more to allow audio playback."));}}});return;}void element.play().catch(()=>setStatus("Media could not start. Check that the source file is still available."));if(paired){try{paired.currentTime=element.currentTime;}catch{}void paired.play().catch(()=>setStatus("Video sound could not start. Tap play once more to allow audio playback."));}}else{element.pause();paired?.pause();}}}>{previewPlaying?<Pause size={18} fill="currentColor"/>:<Play size={19} fill="currentColor"/>}</button>
                <div className="nexus-transport-right">
                  <button type="button" onClick={undoEdit} disabled={!undoStack.length} title="Undo" aria-label="Undo"><Undo2 size={17}/></button>
                  <button type="button" onClick={redoEdit} disabled={!redoStack.length} title="Redo" aria-label="Redo"><Redo2 size={17}/></button>
                  <button type="button" onClick={()=>{const target=previewFrameRef.current;if(!target)return;if(!document.fullscreenElement)void target.requestFullscreen?.();else void document.exitFullscreen?.();}} title="Fullscreen preview" aria-label="Fullscreen preview"><Maximize2 size={17}/></button><small className="nexus-transport-summary">{clips.length} clips · {activeTrackStates.length} tracks</small><button type="button" className={timelineSnapEnabled?"active":""} title="Toggle magnetic snapping" aria-label="Toggle magnetic snapping" aria-pressed={timelineSnapEnabled} onClick={()=>setTimelineSnapEnabled(value=>!value)}><Magnet size={14}/></button><div className="nexus-timeline-zoom"><button type="button" title="Zoom out" aria-label="Zoom out timeline" onClick={()=>changeTimelineZoom(Math.max(18,timelineZoom-8))}>−</button><button type="button" title="Zoom in" aria-label="Zoom in timeline" onClick={()=>changeTimelineZoom(Math.min(120,timelineZoom+8))}>＋</button></div>
                </div>
              </div>
            </div>
            <div className="nexus-timeline-header">
              <div className="nexus-timeline-heading"><b>TIMELINE</b><small>{clips.length} clips · {activeTrackStates.length} tracks</small></div>
              <div className="nexus-timeline-header-actions">
                <span className="nexus-timeline-timecode">{clock(playhead)}</span>
                <button type="button" className={timelineSnapEnabled?"active":""} title={timelineSnapEnabled?"Magnetic snapping on":"Magnetic snapping off"} aria-label="Toggle magnetic snapping" aria-pressed={timelineSnapEnabled} onClick={()=>setTimelineSnapEnabled(value=>!value)}><Magnet size={14}/></button>
                <button type="button" className="nexus-timeline-split" disabled={!clips.length&&!textLayers.length} title="Split intersecting clips at playhead" aria-label="Split clips at playhead" onClick={split}><Scissors size={14}/></button>
                <div className="nexus-timeline-zoom"><button type="button" title="Zoom out" aria-label="Zoom out timeline" onClick={()=>changeTimelineZoom(Math.max(18,timelineZoom-8))}>−</button><button type="button" title="Zoom in" aria-label="Zoom in timeline" onClick={()=>changeTimelineZoom(Math.min(120,timelineZoom+8))}>＋</button></div>
              </div>
            </div>
            <div className="nexus-clip-action-strip" aria-label="Selected clip actions">
              <button type="button" disabled={!selectedClip} onClick={trimSelectedStartAtPlayhead}><ArrowLeft size={13}/>Start here</button>
              <button type="button" disabled={!selectedClip} onClick={trimSelectedAtPlayhead}><ArrowRight size={13}/>End here</button>
              <button type="button" disabled={!selectedClip} onClick={split}><Scissors size={13}/>Split</button>
              <button type="button" disabled={!selectedClip} onClick={()=>{if(!selectedClip)return;const copy={...selectedClip,id:uid(),start:selectedClip.start+clipDuration(selectedClip),label:selectedClip.label+" copy"};applyClipChange([...clips,copy],"Selected clip duplicated after the original.");setSelected(copy.id);setPlayhead(copy.start);}}><Copy size={13}/>Duplicate</button>
              <button type="button" disabled={!selectedClip} onClick={()=>{if(!selectedClip)return;const length=clipDuration(selectedClip);setPrecisionTrim({clipId:selectedClip.id,startOffset:0,endOffset:length});setStatus("Precision trim opened with frame-based in/out controls.");}}><SlidersHorizontal size={13}/>Precision trim</button>
            </div>
            </div>
          </section>
          </div>
          {!timelineCollapsed && <div className="editor-timeline-zone">
            <div className="editor-timeline-scroll" ref={timelineScrollRef} onPointerDown={e=>{const target=e.target as HTMLElement;if(target.closest(".editor-clip,.editor-playhead-marker,.editor-trim-handle,button"))return;if(e.button!==0)return;timelinePanMoved.current=false;timelinePanDrag.current={pointerId:e.pointerId,startX:e.clientX,scrollLeft:e.currentTarget.scrollLeft};e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.classList.add("nexus-timeline-panning");}} onScroll={e=>{const viewport=e.currentTarget;const expected=timelineAutoScrollTarget.current;if(expected!==null){timelineAutoScrollTarget.current=null;if(Math.abs(viewport.scrollLeft-expected)<3)return;}const labels=viewport.querySelector<HTMLElement>(".editor-lane-labels");const labelWidth=labels?.getBoundingClientRect().width||116;const next=Math.max(0,Math.min(duration,(viewport.scrollLeft+viewport.clientWidth/2-labelWidth-timelineLeftPadding)/Math.max(1,PIXELS_PER_SECOND)));setPlayhead(current=>Math.abs(current-next)>0.01?next:current);}} onTouchStart={e=>{if(e.touches.length===2){const a=e.touches[0],b=e.touches[1];timelinePinch.current={distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),zoom:timelineZoom,scrollLeft:e.currentTarget.scrollLeft,midpoint:(a.clientX+b.clientX)/2};}}} onTouchMove={e=>{const pinch=timelinePinch.current;if(!pinch||e.touches.length!==2)return;const a=e.touches[0],b=e.touches[1];const distance=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);const nextZoom=Math.max(24,Math.min(180,pinch.zoom*distance/Math.max(1,pinch.distance)));const viewport=e.currentTarget;const rect=viewport.getBoundingClientRect();const labels=viewport.querySelector<HTMLElement>(".editor-lane-labels");const labelWidth=labels?.getBoundingClientRect().width||116;changeTimelineZoom(nextZoom,{time:(pinch.scrollLeft+pinch.midpoint-rect.left-labelWidth-timelineLeftPadding)/PIXELS_PER_SECOND,clientX:pinch.midpoint});}} onTouchEnd={e=>{if(e.touches.length<2)timelinePinch.current=null;}} onPointerMove={e=>{const pan=timelinePanDrag.current;if(pan&&pan.pointerId===e.pointerId){if(Math.abs(e.clientX-pan.startX)>4)timelinePanMoved.current=true;e.currentTarget.scrollLeft=pan.scrollLeft-(e.clientX-pan.startX);return;}const touchDrag=touchClipDrag.current;if(touchDrag&&e.pointerType==="touch"&&Date.now()-touchDrag.startedAt>=250&&Math.abs(e.clientX-touchDrag.startX)>=8){const base=clips.find(item=>item.id===touchDrag.id)?.start??0;const next=snapTimelineTime(Math.max(0,base+(e.clientX-touchDrag.startX)/timelineZoom),touchDrag.id);touchClipDragMoved.current=true;setTouchDragPreview({id:touchDrag.id,start:next});return;}const layerDrag=timelineLayerDrag.current;if(layerDrag){const nextStart=Math.max(0,layerDrag.originalStart+(e.clientX-layerDrag.startX)/timelineZoom);if(layerDrag.kind==="image")setImageLayers(old=>old.map(item=>item.id===layerDrag.id?{...item,start:nextStart}:item));else setTextLayers(old=>old.map(item=>item.id===layerDrag.id?{...item,start:nextStart}:item));return;}const drag=trimClipDrag.current;if(!drag)return;const delta=(e.clientX-drag.startX)/timelineZoom;const updated=clips.map(item=>{if(item.id!==drag.id)return item;if(drag.edge==="start"){const rawStart=drag.clip.start+delta;const nextStart=Math.max(0,Math.min(drag.clip.start+clipDuration(drag.clip)-0.15,snapTimelineTime(rawStart,drag.id)));const appliedDelta=nextStart-drag.clip.start;const sourceDelta=appliedDelta>=0?clipSourceAtTimeline(drag.clip,appliedDelta)-drag.clip.sourceIn:appliedDelta*Math.max(.1,drag.clip.speed||1);return {...item,start:nextStart,sourceIn:Math.max(0,Math.min(drag.clip.sourceOut-0.05,drag.clip.sourceIn+sourceDelta))};}const sourceDuration=assets.find(media=>media.id===drag.clip.assetId)?.duration||drag.clip.sourceOut;const rawEnd=drag.clip.start+clipDuration(drag.clip)+delta;const snappedEnd=snapTimelineTime(rawEnd,drag.id);const snappedDelta=snappedEnd-(drag.clip.start+clipDuration(drag.clip));const nextSource=snappedDelta>=0?drag.clip.sourceOut+snappedDelta*Math.max(.1,drag.clip.speed||1):clipSourceAtTimeline(drag.clip,Math.max(0,clipDuration(drag.clip)+snappedDelta));const nextOut=Math.max(drag.clip.sourceIn+0.05,Math.min(sourceDuration,nextSource));return {...item,sourceOut:nextOut};});setClips(updated);}} onPointerUp={e=>{const pan=timelinePanDrag.current;if(pan&&pan.pointerId===e.pointerId){timelinePanDrag.current=null;e.currentTarget.classList.remove("nexus-timeline-panning");try{e.currentTarget.releasePointerCapture(e.pointerId);}catch{}return;}const layerDrag=timelineLayerDrag.current;if(layerDrag){timelineLayerDrag.current=null;const moved=Math.abs(e.clientX-layerDrag.startX)>4;const target=document.elementFromPoint(e.clientX,e.clientY)?.closest(".editor-lane") as HTMLElement|null;const targetTrack=trackStates.find(item=>item.id===target?.dataset.trackId);const nextTrackId=targetTrack?.kind==="overlay"&&!targetTrack.locked?targetTrack.id:layerDrag.originalTrackId;const finalStart=Math.max(0,layerDrag.originalStart+(e.clientX-layerDrag.startX)/timelineZoom);if(moved){setUndoStack(old=>[...old.slice(-49),{...captureProjectSnapshot(),imageLayers:layerDrag.originalImages,textLayers:layerDrag.originalTexts}]);setRedoStack([]);if(layerDrag.kind==="image")setImageLayers(old=>old.map(item=>item.id===layerDrag.id?{...item,start:finalStart,trackId:nextTrackId}:item));else setTextLayers(old=>old.map(item=>item.id===layerDrag.id?{...item,start:finalStart,trackId:nextTrackId}:item));const finalTrack=trackStates.find(item=>item.id===nextTrackId);setStatus((layerDrag.kind==="image"?"Image":"Text")+" layer moved to "+clock(finalStart)+" on "+(finalTrack?.name||"its track")+".");}return;}const trim=trimClipDrag.current;if(trim){trimClipDrag.current=null;const current=clips.find(item=>item.id===trim.id);if(current){setUndoStack(old=>[...old.slice(-49),{...captureProjectSnapshot(),clips:trim.allClips}]);setRedoStack([]);setStatus("Clip edge trimmed.");}return;}const drag=touchClipDrag.current;if(!drag)return;touchClipDrag.current=null;setTouchDragPreview(null);if(Date.now()-drag.startedAt<250||Math.abs(e.clientX-drag.startX)<8)return;const target=document.elementFromPoint(e.clientX,e.clientY)?.closest(".editor-lane") as HTMLElement|null;const current=clips.find(item=>item.id===drag.id);if(!current)return;const rect=target?.getBoundingClientRect();const rawStart=rect?Math.max(0,(e.clientX-rect.left-timelineLeftPadding)/PIXELS_PER_SECOND-drag.grabOffset):Math.max(0,current.start+(e.clientX-drag.startX)/timelineZoom);const nextStart=snapTimelineTime(rawStart,drag.id);const nextTrack=target?.dataset.trackId||current.trackId;const targetTrack=trackStates.find(item=>item.id===nextTrack);if(targetTrack?.locked){setStatus("That track is locked. Unlock it before moving clips there.");return;}applyClipChange(clips.map(item=>item.id===drag.id?{...item,trackId:nextTrack,start:nextStart}:item),"Clip moved on the timeline.");}} onPointerCancel={e=>{if(timelinePanDrag.current?.pointerId===e.pointerId){timelinePanDrag.current=null;e.currentTarget.classList.remove("nexus-timeline-panning");}trimClipDrag.current=null;touchClipDrag.current=null;setTouchDragPreview(null);touchClipDragMoved.current=false;timelineLayerDrag.current=null;}}><div className="editor-timeline-ruler" style={{width:`${timelineContentWidth}px`,minWidth:`${timelineContentWidth}px`,marginLeft:`${timelineLabelWidth}px`,padding:0,justifyContent:"flex-start"}}><span aria-hidden="true" style={{flex:`0 0 ${timelineLeftPadding}px`,width:timelineLeftPadding}}/>{Array.from({length:Math.floor(duration/(PIXELS_PER_SECOND<36?5:PIXELS_PER_SECOND>120?1:2))+1},(_,i)=>i*(PIXELS_PER_SECOND<36?5:PIXELS_PER_SECOND>120?1:2)).map(t=><span key={t} style={{boxSizing:"border-box",flex:`0 0 ${PIXELS_PER_SECOND*(PIXELS_PER_SECOND<36?5:PIXELS_PER_SECOND>120?1:2)}px`,width:PIXELS_PER_SECOND*(PIXELS_PER_SECOND<36?5:PIXELS_PER_SECOND>120?1:2),paddingLeft:3,whiteSpace:"nowrap"}}>{clock(t)}</span>)}</div>
              <div className="editor-timeline-rows" style={{width:`${timelineLabelWidth+timelineContentWidth}px`,minWidth:`${timelineLabelWidth+timelineContentWidth}px`,gridTemplateColumns:`${timelineLabelWidth}px minmax(0,1fr)`}}><div className="editor-lane-labels">{activeTrackStates.map(track=><span key={track.id} className="editor-track-mute"><span className="editor-track-cover" aria-hidden="true">{track.kind==="video"?<>{(()=>{const coverClip=clips.filter(item=>item.trackId===track.id).sort((a,b)=>a.start-b.start)[0];const coverAsset=coverClip?assets.find(item=>item.id===coverClip.assetId):undefined;return coverAsset?.kind==="video"?<TimelineVideoFilmstrip src={coverAsset.objectUrl} file={coverAsset.file} duration={coverClip?clipDuration(coverClip):0.4} sourceIn={coverClip?.sourceIn||0} sourceOut={coverClip?.sourceOut}/>:<Film size={14}/>})()}<span className="editor-track-cover-edit"><Pencil size={10}/></span></>:track.kind==="audio"?<Music2 size={14}/>:<Layers size={14}/>}</span><span className="editor-track-name">{track.name}</span>{track.id==="video-1"&&<><button type="button" className="editor-track-lock" title={track.locked?"Unlock track":"Lock track"} aria-label={track.locked?"Unlock "+track.name:"Lock "+track.name} aria-pressed={!!track.locked} onClick={()=>setTrackStates(old=>old.map(item=>item.id===track.id?{...item,locked:!item.locked}:item))}>{track.locked?<Lock size={16}/>:<Unlock size={16}/>}</button><button type="button" className="editor-track-mute-button" title={track.muted?"Unmute track":"Mute track"} aria-label={track.muted?"Unmute "+track.name:"Mute "+track.name} aria-pressed={!!track.muted} onClick={()=>setTrackStates(old=>old.map(item=>item.id===track.id?{...item,muted:!item.muted}:item))}><Volume2 size={14}/><small>{track.muted?"Unmute":"Mute"}</small></button></>}</span>)}<button type="button" className="nexus-subtrack-icon" aria-label="Audio track" title="Audio track"><Music2 size={15}/></button><button type="button" className="nexus-subtrack-icon" aria-label="Text track" title="Text track"><Type size={15}/></button></div><div className="editor-lanes" onClick={e=>{if(timelinePanMoved.current){timelinePanMoved.current=false;return;}if((e.target as HTMLElement).closest("button"))return;const rect=e.currentTarget.getBoundingClientRect();const viewport=timelineScrollRef.current;setPlayhead(Math.max(0,Math.min(duration,(e.clientX-rect.left-timelineLeftPadding)/PIXELS_PER_SECOND)));}}><div className="editor-lanes-inner" style={{width:`${timelineContentWidth}px`}}><div className="editor-playhead-marker" role="slider" aria-label="Timeline playhead" aria-valuemin={0} aria-valuemax={duration} aria-valuenow={playhead} tabIndex={0} style={{left:timelineLeftPadding+playhead*PIXELS_PER_SECOND}} onPointerDown={e=>{e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);const rect=e.currentTarget.parentElement!.getBoundingClientRect();setPlayhead(Math.max(0,Math.min(duration,(e.clientX-rect.left-timelineLeftPadding)/PIXELS_PER_SECOND)));}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)){const rect=e.currentTarget.parentElement!.getBoundingClientRect();setPlayhead(Math.max(0,Math.min(duration,(e.clientX-rect.left-timelineLeftPadding)/PIXELS_PER_SECOND)));}}} onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}} onPointerCancel={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}} onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();const fps=Math.max(1,Number.parseInt(exportFps,10)||30);setPlayhead(value=>Math.max(0,Math.min(duration,value+(e.key==="ArrowRight"?1:-1)/fps)));}}}><i/></div>
                {activeTrackStates.map((track,i)=>{const id=track.id;return <div className={"editor-lane"+(track.hidden?" editor-lane-hidden":"")} key={id} data-track-id={id} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(track.locked)return;const payload=e.dataTransfer.getData("text/nexus-clip");let clipId=payload,grabOffset=0;try{const parsed=JSON.parse(payload);clipId=parsed.id;grabOffset=Number(parsed.grabOffset)||0;}catch{}const rect=e.currentTarget.getBoundingClientRect();const rawStart=Math.max(0,(e.clientX-rect.left-timelineLeftPadding)/PIXELS_PER_SECOND-grabOffset);const nextStart=snapTimelineTime(rawStart,clipId);if(clipId)applyClipChange(clips.map(item=>item.id===clipId?{...item,trackId:id,start:nextStart}:item),"Clip moved to "+id+" at "+clock(nextStart));}}>{clips.filter(c=>c.trackId===id).map(c=><button key={c.id} draggable={!track.locked} className={selected===c.id?"editor-clip active":"editor-clip"} style={{left:timelineLeftPadding+(touchDragPreview?.id===c.id?touchDragPreview.start:c.start)*PIXELS_PER_SECOND,width:Math.max(18,clipDuration(c)*PIXELS_PER_SECOND),zIndex:touchDragPreview?.id===c.id?8:undefined,opacity:(touchDragPreview?.id===c.id)?0.82:1}} onPointerDown={e=>{if(track.locked)return;if(e.pointerType==="touch"){const rect=e.currentTarget.getBoundingClientRect();touchClipDrag.current={id:c.id,startX:e.clientX,startedAt:Date.now(),grabOffset:(e.clientX-rect.left)/timelineZoom};}}} onContextMenu={e=>e.preventDefault()} onDragStart={e=>{if((e.target as HTMLElement).closest(".editor-keyframe-dot")){e.preventDefault();return;}if(track.locked){e.preventDefault();return;}const rect=e.currentTarget.getBoundingClientRect();e.dataTransfer.setData("text/nexus-clip",JSON.stringify({id:c.id,grabOffset:(e.clientX-rect.left)/timelineZoom}));e.dataTransfer.effectAllowed="move";}} onClick={e=>{if(touchClipDragMoved.current){touchClipDragMoved.current=false;return;}const wasSelected=selected===c.id;setSelected(c.id);setSelectedImageLayer(null);setSelectedTextLayer(null);setSelectedOverlayIds([]);setActiveTool("edit");setActiveSubtool("select");setToolSheetExpanded(false);if(wasSelected){const rect=e.currentTarget.getBoundingClientRect();const offset=(e.clientX-rect.left)/timelineZoom;setPlayhead(Math.max(c.start,Math.min(c.start+clipDuration(c),c.start+offset)));}const item=assets.find(x=>x.id===c.assetId);if(item?.kind==="video"&&video.current)video.current.src=item.objectUrl||"";if(item?.kind==="audio"&&audioPreview.current)audioPreview.current.src=item.objectUrl||"";setClipGain(c.gain ?? 1);setActiveTool("edit");setActiveSubtool("select");setToolSheetExpanded(false);setTimelineCollapsed(false);}}><span className="editor-trim-handle editor-trim-start" role="button" aria-label={"Trim start of "+c.label} onClick={e=>e.stopPropagation()} onPointerDown={e=>{e.stopPropagation();e.preventDefault();if(track.locked)return;e.currentTarget.setPointerCapture(e.pointerId);trimClipDrag.current={id:c.id,edge:"start",startX:e.clientX,clip:c,allClips:clips};setSelected(c.id);}}/><span className="editor-clip-visual">{(()=>{const media=assets.find(item=>item.id===c.assetId);return media?.kind==="image"&&media.objectUrl?<span className="editor-image-filmstrip"><img src={media.objectUrl} alt=""/><img src={media.objectUrl} alt=""/><img src={media.objectUrl} alt=""/></span>:media?.kind==="video"?<TimelineVideoFilmstrip src={media.objectUrl} file={media.file} duration={clipDuration(c)} sourceIn={c.sourceIn} sourceOut={c.sourceOut}/>:<span className="editor-clip-audio-icon"><Music2 size={14}/></span>})()}</span><span className="editor-clip-title">{c.label}</span>{(c.keyframes||[]).map((frame,index)=><span key={"kf-"+c.id+"-"+index} className={"editor-keyframe-dot"+(Math.abs(playhead-(c.start+frame.time))<=.06?" current":"")+(selected===c.id&&selectedKeyframeTime!==null&&Math.abs(selectedKeyframeTime-frame.time)<=.04?" selected":"")} role="button" tabIndex={0} title={"Drag to move keyframe · "+clock(frame.time)} aria-label={"Drag to move keyframe · "+clock(frame.time)} style={{left:`${Math.max(0,Math.min(100,frame.time/Math.max(.001,clipDuration(c))*100))}%`}} onPointerDown={e=>{e.stopPropagation();e.preventDefault();timelineKeyframeDragged.current=false;setSelected(c.id);setSelectedKeyframeTime(frame.time);timelineKeyframeDrag.current={clipId:c.id,currentTime:frame.time,pointerId:e.pointerId,snapshot:captureProjectSnapshot()};try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}setPlayhead(Math.max(0,Math.min(duration,c.start+frame.time)));}} onPointerMove={e=>{const drag=timelineKeyframeDrag.current;if(!drag||drag.clipId!==c.id||drag.pointerId!==e.pointerId)return;e.stopPropagation();const parent=e.currentTarget.parentElement;if(!parent)return;const rect=parent.getBoundingClientRect();timelineKeyframeDragged.current=true;const nextTime=Math.max(0,Math.min(clipDuration(c),(e.clientX-rect.left)/Math.max(1,rect.width)*clipDuration(c)));const previousTime=drag.currentTime;drag.currentTime=nextTime;setClips(old=>old.map(item=>item.id!==c.id?item:{...item,keyframes:(item.keyframes||[]).map(point=>Math.abs(point.time-previousTime)<.001?{...point,time:nextTime}:point)}));setSelectedKeyframeTime(nextTime);setPlayhead(c.start+nextTime);}} onPointerUp={e=>{const drag=timelineKeyframeDrag.current;if(!drag||drag.clipId!==c.id||drag.pointerId!==e.pointerId)return;e.stopPropagation();timelineKeyframeDrag.current=null;setClips(old=>old.map(item=>item.id===c.id?{...item,keyframes:[...(item.keyframes||[])].sort((left,right)=>left.time-right.time)}:item));setUndoStack(old=>[...old.slice(-49),drag.snapshot]);setRedoStack([]);setStatus("Keyframe moved to "+clock(Math.max(0,playhead-c.start))+".");try{e.currentTarget.releasePointerCapture(e.pointerId);}catch{}}} onPointerCancel={e=>{const drag=timelineKeyframeDrag.current;if(!drag||drag.clipId!==c.id||drag.pointerId!==e.pointerId)return;timelineKeyframeDrag.current=null;setClips(drag.snapshot.clips);setSelectedKeyframeTime(null);try{e.currentTarget.releasePointerCapture(e.pointerId);}catch{}}} onClick={e=>{e.stopPropagation();if(timelineKeyframeDragged.current){timelineKeyframeDragged.current=false;return;}setSelected(c.id);setSelectedKeyframeTime(frame.time);setPlayhead(Math.max(0,Math.min(duration,c.start+frame.time)));}} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();setSelected(c.id);setSelectedKeyframeTime(frame.time);setPlayhead(Math.max(0,Math.min(duration,c.start+frame.time)));}}}><i/></span>)}{(()=>{const audioAsset=assets.find(item=>item.id===c.assetId);if(audioAsset?.kind!=="audio")return null;const fallback=mediaAnalyses.find(item=>item.assetId===c.assetId)?.audio?.waveform;return <TimelineAudioWaveform asset={audioAsset} fallback={fallback}/>;})()}<span className="editor-trim-handle editor-trim-end" role="button" aria-label={"Trim end of "+c.label} onClick={e=>e.stopPropagation()} onPointerDown={e=>{e.stopPropagation();e.preventDefault();if(track.locked)return;e.currentTarget.setPointerCapture(e.pointerId);trimClipDrag.current={id:c.id,edge:"end",startX:e.clientX,clip:c,allClips:clips};setSelected(c.id);}}/></button>)}{track.kind==="video"&&clips.filter(c=>c.trackId===id&&clips.some(other=>other.trackId===id&&other.id!==c.id&&Math.abs(other.start-(c.start+clipDuration(c)))<0.75)).map(c=><button key={"transition-"+c.id} className="editor-transition-add" style={{left:timelineLeftPadding+(c.start+clipDuration(c))*PIXELS_PER_SECOND-9}} title="Add transition" aria-label={"Add transition after "+c.label} onClick={e=>{e.stopPropagation();setSelected(c.id);setActiveTool("effects");setToolPanelOpen(true);setStatus("Choose a transition style for this cut.");}}>＋</button>)}{track.kind==="video"&&(()=>{const videoClips=clips.filter(item=>item.trackId===id).sort((a,b)=>a.start-b.start);const lastVideoClip=videoClips[videoClips.length-1];const clipEnd=lastVideoClip?lastVideoClip.start+clipDuration(lastVideoClip):0;return <button type="button" className="editor-add-clip" style={{left:timelineLeftPadding+Math.max(0,clipEnd*PIXELS_PER_SECOND+4)}} title="Add media after the last video clip" aria-label="Add media to video track" onClick={event=>{event.stopPropagation();setMediaImportTarget("timeline");setShowAttachmentPicker(true);setStatus("Choose media to add to the timeline.");}}>＋</button>})()}{imageLayers.filter(layer=>layer.trackId===id).map(layer=><button key={layer.id} className={selectedImageLayer===layer.id?"editor-clip active":"editor-clip"} style={{left:timelineLeftPadding+layer.start*PIXELS_PER_SECOND,width:Math.max(18,layer.duration*PIXELS_PER_SECOND),background:layer.visible?"linear-gradient(90deg,#28a7b8,#17677e)":"#52525b"}} onPointerDown={e=>{if(layer.locked)return;e.currentTarget.setPointerCapture(e.pointerId);timelineLayerDrag.current={kind:"image",id:layer.id,startX:e.clientX,originalStart:layer.start,originalTrackId:layer.trackId,originalImages:imageLayers,originalTexts:textLayers};setSelectedImageLayer(layer.id);setSelectedTextLayer(null);}} onClick={()=>{setSelectedImageLayer(layer.id);setSelectedTextLayer(null);setPlayhead(layer.start);}}>{layer.visible?"▧ ":"◌ "}{assets.find(item=>item.id===layer.assetId)?.name||"Image layer"}</button>)}{textLayers.filter(layer=>layer.trackId===id).map(layer=><button key={layer.id} className={selectedTextLayer===layer.id?"editor-clip active":"editor-clip"} style={{left:timelineLeftPadding+layer.start*PIXELS_PER_SECOND,width:Math.max(70,layer.duration*PIXELS_PER_SECOND),background:layer.visible===false?"#52525b":"linear-gradient(90deg,#9b73ff,#6449b8)",opacity:layer.visible===false?.55:1}} onPointerDown={e=>{if(layer.locked)return;e.currentTarget.setPointerCapture(e.pointerId);timelineLayerDrag.current={kind:"text",id:layer.id,startX:e.clientX,originalStart:layer.start,originalTrackId:layer.trackId,originalImages:imageLayers,originalTexts:textLayers};setSelectedTextLayer(layer.id);setSelectedImageLayer(null);}} onClick={()=>{setSelectedTextLayer(layer.id);setSelectedImageLayer(null);setPlayhead(layer.start);setOverlayText(layer.text);setTextColor(layer.color);setTextSize(layer.fontSize);setTextFont(layer.fontFamily);setActiveTool("text");}}>{layer.visible===false?"◌ ":""}{layer.text}</button>)}{track.kind==="audio"&&!clips.some(item=>item.trackId===id)&&<button className="editor-add-track-asset" onClick={e=>{e.stopPropagation();setActiveTool("audio");setActiveSubtool("sounds");setShowAttachmentPicker(true);}}>＋ Add audio</button>}</div>;})}<div className="nexus-add-subtrack-row"><button type="button" onClick={()=>{setActiveTool("audio");setActiveSubtool("sounds");setMediaImportTarget("timeline");setShowAttachmentPicker(true);}}>＋ Add audio</button></div><div className="nexus-add-subtrack-row"><button type="button" onClick={()=>{setActiveTool("text");setActiveSubtool("");setToolPanelOpen(true);setStatus("Text tools opened. Choose a text style to add a title.");}}>＋ Add text</button></div>
                
              </div></div></div>
            </div>
            
          </div>}
          {precisionTrim && selectedClip && precisionTrim.clipId===selectedClip.id && (()=>{const fps=Math.max(1,Number.parseInt(exportFps,10)||30);const frame=1/fps;const length=clipDuration(selectedClip);const startOffset=Math.max(0,Math.min(precisionTrim.startOffset,length-frame));const endOffset=Math.max(startOffset+frame,Math.min(length,precisionTrim.endOffset));const sourceIn=clipSourceAtTimeline(selectedClip,startOffset);const sourceOut=clipSourceAtTimeline(selectedClip,endOffset);const updateStart=(value:number)=>setPrecisionTrim(old=>old?{...old,startOffset:Math.max(0,Math.min(value,old.endOffset-frame))}:old);const updateEnd=(value:number)=>setPrecisionTrim(old=>old?{...old,endOffset:Math.max(old.startOffset+frame,Math.min(length,value))}:old);return <div className="nexus-precision-trim-backdrop" role="presentation" onClick={()=>setPrecisionTrim(null)}><section className="nexus-precision-trim" role="dialog" aria-modal="true" aria-label="Precision trim workspace" onClick={e=>e.stopPropagation()}><header><div><b>PRECISION TRIM</b><small>{selectedClip.label} · {fps} fps frame steps</small></div><button type="button" onClick={()=>setPrecisionTrim(null)} aria-label="Close precision trim">×</button></header><div className="nexus-precision-preview">{asset?.kind==="video"&&asset.objectUrl?<video ref={precisionPreviewRef} key={asset.id} src={asset.objectUrl} controls playsInline preload="metadata" onLoadedMetadata={e=>{e.currentTarget.currentTime=sourceIn;}}/>:asset?.kind==="image"&&asset.objectUrl?<img src={asset.objectUrl} alt={selectedClip.label}/>:asset?.kind==="audio"&&asset.objectUrl?<audio src={asset.objectUrl} preload="metadata" style={{display:"none"}}/>:<div>Preview unavailable · relink the original media to preview it here</div>}</div><div className="nexus-precision-readouts"><span><small>IN · TIMELINE</small><b>{(selectedClip.start+startOffset).toFixed(3)}s</b><small>Source {sourceIn.toFixed(3)}s</small></span><span><small>OUT · TIMELINE</small><b>{(selectedClip.start+endOffset).toFixed(3)}s</b><small>Source {sourceOut.toFixed(3)}s</small></span><span><small>NEW DURATION</small><b>{(endOffset-startOffset).toFixed(3)}s</b><small>{Math.max(1,Math.round((endOffset-startOffset)*fps))} frames approx.</small></span></div><label className="nexus-precision-range">In point<input type="range" min="0" max={Math.max(0,endOffset-frame)} step={frame} value={startOffset} onChange={e=>{const value=Number(e.target.value);updateStart(value);if(precisionPreviewRef.current)precisionPreviewRef.current.currentTime=clipSourceAtTimeline(selectedClip,value);}}/><div><button type="button" onClick={()=>updateStart(startOffset-frame)}>− 1 frame</button><button type="button" onClick={()=>updateStart(startOffset+frame)}>+ 1 frame</button></div></label><label className="nexus-precision-range">Out point<input type="range" min={Math.min(length,startOffset+frame)} max={length} step={frame} value={endOffset} onChange={e=>{const value=Number(e.target.value);updateEnd(value);if(precisionPreviewRef.current)precisionPreviewRef.current.currentTime=clipSourceAtTimeline(selectedClip,value);}}/><div><button type="button" onClick={()=>updateEnd(endOffset-frame)}>− 1 frame</button><button type="button" onClick={()=>updateEnd(endOffset+frame)}>+ 1 frame</button></div></label><footer><button type="button" onClick={()=>setPrecisionTrim(null)}>Cancel</button><button type="button" className="primary" onClick={applyPrecisionTrim}>Apply precision trim</button></footer></section></div>;})()}
          {aiWorkspaceOpen && <section className="nexus-assistant-window" style={{ left: assistantPanelPosition.left, top: assistantPanelPosition.top }} onPointerMove={moveAssistantDrag} onPointerUp={endAssistantDrag} onPointerCancel={endAssistantDrag} role="dialog" aria-label="NEXUS AI assistant">
            <header className="nexus-assistant-head" onPointerDown={event=>beginAssistantDrag(event,"panel")}>
              <span className="nexus-assistant-mark"><Sparkles size={16}/></span>
              <span className="nexus-assistant-title"><b>NEXUS AI</b><small>{assistantBusy ? "Thinking through your project…" : selectedClip ? "Your selected clip is in context" : "Your creative coach"}</small></span>
              <button type="button" className="nexus-assistant-tools-toggle" onPointerDown={event=>event.stopPropagation()} onClick={()=>setAssistantToolsOpen(open=>!open)} aria-expanded={assistantToolsOpen} aria-label="Show AI tools"><SlidersHorizontal size={15}/><span>Tools</span></button>
              <button type="button" onPointerDown={event=>event.stopPropagation()} onClick={()=>{setAiWorkspaceOpen(false);setAssistantToolsOpen(false);}} aria-label="Close assistant"><X size={16}/></button>
            </header>
            <div className="nexus-assistant-context" aria-live="polite">
              <span className="nexus-assistant-context-dot"/>
              <span className="nexus-assistant-context-copy"><b>{selectedClip ? selectedClip.label : projectName}</b><small>{selectedClip ? "Selected clip" : "Project context"} · {clips.length} clips · {clock(playhead)} playhead</small></span>
              <button type="button" onPointerDown={event=>event.stopPropagation()} onClick={()=>{setPage("ai");setAiWorkspaceOpen(false);setAssistantToolsOpen(false);}} title="Open full AI Studio"><WandSparkles size={14}/><span>Studio</span></button>
            </div>
            {assistantToolsOpen && <div className="nexus-assistant-tools-grid">
              <button onClick={()=>{setAssistantInput("Help me plan and improve this edit with AI Director.");setAssistantToolsOpen(false);}}><Sparkles size={17}/><b>AI Director</b><small>Plan and improve the edit</small></button>
              <button onClick={()=>{setPage("ai");setAiWorkspaceOpen(false);setAssistantToolsOpen(false);}}><WandSparkles size={17}/><b>Full AI Studio</b><small>Open the complete creation workspace</small></button>
              <button onClick={()=>{setCreativeFabricOpen(true);setAssistantToolsOpen(false);}}><GitBranch size={17}/><b>Creative Fabric</b><small>Explore scene intelligence</small></button>
              <button onClick={()=>{setActiveTool("text");setToolPanelOpen(true);setAssistantInput("Help me create a strong title and captions for this project.");setAssistantToolsOpen(false);}}><Type size={17}/><b>Text & captions</b><small>Titles and subtitles</small></button>
              <button onClick={()=>{setActiveTool("audio");setToolPanelOpen(true);setAssistantInput("Help me improve the sound and audio mix in this project.");setAssistantToolsOpen(false);}}><Music2 size={17}/><b>Audio assistant</b><small>Sound and voice guidance</small></button>
              <button onClick={()=>{setActiveTool("effects");setToolPanelOpen(true);setAssistantInput("Recommend visual effects for the selected clip.");setAssistantToolsOpen(false);}}><WandSparkles size={17}/><b>Visual effects</b><small>Effects and transitions</small></button>
              <button onClick={()=>{setActiveTool("media");setShowAttachmentPicker(true);setAssistantToolsOpen(false);}}><Film size={17}/><b>Media library</b><small>Import project assets</small></button>
            </div>}
            <div className="nexus-assistant-messages" ref={assistantMessagesRef}>
              {aiChatMessages.map((message,index)=><article key={index} className={"nexus-assistant-message "+message.role}><b>{message.role==="assistant"?"NEXUS":"YOU"}</b><p>{message.text}</p></article>)}
              {assistantBusy && <div className="nexus-assistant-thinking"><i/><i/><i/> Thinking</div>}
            </div>
            <div className="nexus-assistant-compose">
              <textarea value={assistantInput} onChange={event=>setAssistantInput(event.target.value)} onKeyDown={event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();sendAssistantMessage();}}} placeholder="Ask anything about your edit…" rows={2}/>
              <button type="button" onClick={sendAssistantMessage} disabled={!assistantInput.trim()||assistantBusy} aria-label="Send message"><ArrowRight size={17}/></button>
            </div>
            <small className="nexus-assistant-foot">NEXUS can answer questions, coach your next step and apply supported edits.</small>
          </section>}
          <button type="button" className="nexus-assistant-orb" style={{ left: assistantLauncherPosition.left, top: assistantLauncherPosition.top }} onPointerDown={event=>beginAssistantDrag(event,"launcher")} onPointerMove={moveAssistantDrag} onPointerUp={endAssistantDrag} onPointerCancel={endAssistantDrag} onClick={toggleAssistantWindow} aria-label="Open NEXUS AI assistant" title="NEXUS AI"><Sparkles size={21}/></button>
          <div className="editor-bottom-tools nexus-tool-stack" data-tool={activeTool} data-subtool={activeSubtool} data-ai-active={aiLiveAction?"true":"false"}>
            {createPortal(<div data-tool={activeTool} data-subtool={activeSubtool} data-expanded={toolSheetExpanded ? "true" : "false"} data-immersive={["effects","filters","motion","transitions","text","adjust","background"].includes(activeTool) ? "true" : "false"} data-tool-size={activeTool==="background"||activeTool==="live-camera"?"large":activeTool==="audio"||activeTool==="effects"||activeTool==="transitions"||activeTool==="motion"||activeTool==="stickers"?"medium":activeTool==="edit"||activeTool==="ratio"?"compact":"standard"} className={"nexus-subtool-ribbon nexus-mobile-tool-sheet" + (activeTool==="closed"||activeTool==="media"||activeTool==="ratio" ? " is-closed" : "")}>
              <div className="nexus-sheet-drag-handle" role="button" tabIndex={0} aria-label={toolSheetExpanded ? "Collapse tool panel" : "Expand tool panel"} onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);toolSheetDrag.current={startY:event.clientY,pointerId:event.pointerId};}} onPointerUp={event=>{const drag=toolSheetDrag.current;if(!drag||drag.pointerId!==event.pointerId)return;const delta=event.clientY-drag.startY;if(delta < -28)setToolSheetExpanded(true);else if(delta > 28)setToolSheetExpanded(false);else setToolSheetExpanded(value=>!value);toolSheetDrag.current=null;}} onPointerCancel={()=>{toolSheetDrag.current=null;}}><span/></div>
              <div className="nexus-mobile-sheet-head">{activeTool==="edit" && <button type="button" className="nexus-edit-back" aria-label="Back to main toolbar" onClick={()=>{setActiveTool("closed");setActiveSubtool("select");setToolSheetExpanded(false);setTimelineCollapsed(false);}}><ArrowLeft size={18}/></button>}<div><b>{({edit:"Edit",audio:"Audio",text:"Text",overlay:"Overlay",effects:"Effects",transitions:"Transitions",motion:"Motion",filters:"Filters",adjust:"Adjust",media:"Media",stickers:"Stickers",background:"Background Studio","live-camera":"Live Camera",ratio:"Canvas Ratio"} as Record<string,string>)[activeTool] || "Tool"}</b></div>{(activeTool==="effects"||activeTool==="filters")&&<button type="button" className="nexus-creative-cancel" aria-label="Cancel preview changes" onClick={()=>{const original=creativePreviewBeforeRef.current;if(original)applyClipChange(clips.map(clip=>clip.id===original.id?original:clip),"Preview changes discarded.");creativePreviewBeforeRef.current=null;setActiveTool("closed");setActiveSubtool("");setToolSheetExpanded(false);setTimelineCollapsed(false);}}>Cancel</button>}<button type="button" aria-label="Apply and close" onClick={()=>{creativePreviewBeforeRef.current=null;setActiveTool("closed");setActiveSubtool("");setToolSheetExpanded(false);setTimelineCollapsed(false);}}>{activeTool==="stickers"?<Check size={18}/>:<>Done <X size={15}/></>}</button></div>
              <div className="nexus-mobile-sheet-body">
              {activeTool==="edit" && <><div className="nexus-edit-action-row nexus-edit-capcut-actions"><button type="button" className="nexus-subtoolbar-back" aria-label="Back to main toolbar" onClick={()=>{setActiveTool("closed");setActiveSubtool("");setToolSheetExpanded(false);setTimelineCollapsed(false);}}>←</button>{[
{id:"split",label:"Split",glyph:"✂"},{id:"speed",label:"Speed",glyph:"↗"},{id:"animation",label:"Animation",glyph:"✧"},{id:"delete",label:"Delete",glyph:"⌫"},
{id:"remove-bg",label:"Remove BG",glyph:"◌"},{id:"transform",label:"Edit / Crop",glyph:"▣"},
{id:"retouch",label:"Retouch",glyph:"✦"},{id:"mask",label:"Mask",glyph:"◐"},{id:"replace",label:"Replace",glyph:"↻"},{id:"stabilize",label:"Stabilize",glyph:"⌁"},
{id:"opacity",label:"Opacity",glyph:"◍"},{id:"duplicate",label:"Duplicate",glyph:"▢"},{id:"reverse",label:"Reverse",glyph:"⇄"},{id:"freeze",label:"Freeze",glyph:"❄"},
{id:"blend",label:"Blend",glyph:"◈"},{id:"fit",label:"Fit",glyph:"⛶"},{id:"chroma",label:"Chroma",glyph:"🟩"},{id:"pan",label:"Pan",glyph:"↔"},{id:"reset",label:"Reset",glyph:"↺"}
].map(item=><button type="button" key={item.id} className={activeSubtool===item.id?"active":""} disabled={!selectedClipForTools && item.id!=="split"} onClick={()=>{
if(item.id==="split"){setActiveSubtool("split");split();return;}
if(item.id==="delete"){if(selectedClipForTools){const track=trackStates.find(item=>item.id===selectedClipForTools.trackId);if(track?.locked){setStatus("This track is locked. Unlock it before deleting the selected clip.");return;}applyClipChange(clips.filter(c=>c.id!==selectedClipForTools.id),"Clip deleted. Undo is available.");setSelected(null);setActiveTool("closed");}return;}
if(item.id==="duplicate"){if(!selectedClipForTools)return;const copy={...selectedClipForTools,id:uid(),start:selectedClipForTools.start+clipDuration(selectedClipForTools)};applyClipChange([...clips,copy],"Clip duplicated after the selected clip.");setSelected(copy.id);return;}
if(item.id==="speed"||item.id==="volume"||item.id==="opacity"){setActiveSubtool(item.id);return;}
if(item.id==="animation"){setActiveTool("motion");setActiveSubtool("");return;}
if(item.id==="remove-bg"){if(asset?.kind==="image"){void processSelectedStill("remove-background");}else{setActiveTool("adjust");setActiveSubtool("chroma");setStatus("Chroma Key controls opened for the selected video. Automatic video subject removal is not connected yet.");}return;}
if(item.id==="extract-audio"){setActiveTool("audio");setActiveSubtool("extract");return;}
if(item.id==="transform"){setActiveSubtool("transform");return;}
if(item.id==="filters"){setActiveTool("filters");setActiveSubtool("");return;}
if(item.id==="adjust"){setActiveTool("adjust");setActiveSubtool("");return;}
if(item.id==="voice-effects"){setActiveTool("audio");setActiveSubtool("effects");return;}
if(item.id==="overlay"){setActiveTool("overlay");setActiveSubtool("");setStatus("Overlay tools opened. Add an overlay layer from the overlay panel.");return;}
if(item.id==="replace"){setMediaImportTarget("timeline");setShowAttachmentPicker(true);setStatus("Choose replacement media. The current clip remains unchanged until you replace it from the media workflow.");return;}
if(item.id==="retouch"){updateSelectedClip({brightness:108,contrast:106,saturation:112,shadows:8,highlights:-4});setActiveSubtool("retouch");setStatus("Quick retouch applied non-destructively. Fine-tune it in Adjust.");return;}
if(item.id==="reverse"){if(!selectedClipForTools)return;if(asset?.kind!=="video"){setStatus("Reverse playback is available for video clips. Audio and still-image reversal need a separate source-processing pass.");return;}updateSelectedClip({reverse:!selectedClipForTools.reverse});setActiveSubtool("reverse");setStatus(selectedClipForTools.reverse?"Reverse playback disabled.":"Reverse playback enabled for this clip. Export will render the video frames in reverse and mute its original audio; add a separate audio clip if you want a soundtrack.");return;}
if(item.id==="audio-cleanup"){setActiveSubtool("audio-cleanup");return;}
if(item.id==="speed-ramp"){setActiveTool("motion");setActiveSubtool("");setStatus("Speed ramp controls opened in Motion.");return;}
if(item.id==="mask"||item.id==="stabilize"||item.id==="freeze"||item.id==="fade"||item.id==="blend"||item.id==="keyframes"||item.id==="fit"||item.id==="chroma"||item.id==="pan"||item.id==="reset"){setActiveSubtool(item.id);if(item.id==="stabilize")setStatus("Digital stabilisation uses subject tracking and inverse motion keyframes.");if(item.id==="freeze")setStatus("Create a still frame from the selected video at the current playhead.");return;}
}}><span className="nexus-edit-action-glyph">{item.glyph}</span><span>{item.label}</span></button>)}</div>
{activeSubtool==="speed"&&selectedClipForTools&&<div className="nexus-edit-adjustment nexus-speed-editor">
  <div className="nexus-speed-mode-tabs"><button type="button" className={speedMode==="Normal"?"active":""} onClick={()=>setSpeedMode("Normal")}>Normal</button><button type="button" className={speedMode==="Curve"?"active":""} onClick={()=>setSpeedMode("Curve")}>Curve</button></div>
  {speedMode==="Normal" ? <><label>Speed <b>{(selectedClipForTools.speed||1).toFixed(2)}×</b></label><input aria-label="Clip speed" type="range" min="0.25" max="4" step="0.05" value={selectedClipForTools.speed||1} onChange={event=>updateSelectedClip({speed:Number(event.target.value),speedCurve:[]})}/><div className="nexus-capcut-pills">{[0.5,1,1.5,2,3,4].map(value=><button type="button" key={value} className={(selectedClipForTools.speed||1)===value?"active":""} onClick={()=>updateSelectedClip({speed:value,speedCurve:[]})}>{value}×</button>)}</div></> :
  <><b>Speed curve</b><small>Shape the timing of this clip with editable speed points.</small><div className="nexus-capcut-pills"><button type="button" onClick={()=>applySpeedCurvePreset("montage")}>Montage</button><button type="button" onClick={()=>applySpeedCurvePreset("bullet")}>Bullet</button><button type="button" onClick={()=>applySpeedCurvePreset("hero")}>Hero</button><button type="button" onClick={()=>updateSelectedClip({speedCurve:[]})}>Reset curve</button></div>{[0,25,50,75,100].map((position,index)=>{const curve=selectedClipForTools.speedCurve?.length?selectedClipForTools.speedCurve:[{position:0,speed:1},{position:1,speed:1}];const point=curve.find(item=>Math.abs(item.position-position/100)<.001)||{position:position/100,speed:1};return <label key={position}> {position}% <b>{point.speed.toFixed(2)}×</b><input aria-label={"Speed at "+position+" percent"} type="range" min=".1" max="8" step=".05" value={point.speed} onChange={event=>{const next=[...curve.filter(item=>Math.abs(item.position-position/100)>.001),{position:position/100,speed:Number(event.target.value)}].sort((a,b)=>a.position-b.position);updateSelectedClip({speedCurve:next});}}/></label>;})}</>}
</div>}
{activeSubtool==="volume"&&selectedClipForTools&&<div className="nexus-edit-adjustment"><label>Volume <b>{Math.round((selectedClipForTools.gain??1)*100)}%</b></label><input aria-label="Clip volume" type="range" min="0" max="2" step="0.01" value={selectedClipForTools.gain??1} onChange={event=>updateSelectedClip({gain:Number(event.target.value),muted:false})}/><button type="button" onClick={()=>updateSelectedClip({muted:!selectedClipForTools.muted})}>{selectedClipForTools.muted?"Unmute clip":"Mute clip"}</button></div>}
{activeSubtool==="opacity"&&selectedClipForTools&&<div className="nexus-edit-adjustment"><label>Opacity <b>{Math.round((selectedClipForTools.opacity??1)*100)}%</b></label><input aria-label="Clip opacity" type="range" min="0" max="1" step=".01" value={selectedClipForTools.opacity??1} onChange={event=>updateSelectedClip({opacity:Number(event.target.value)})}/></div>}
{activeSubtool==="transform"&&selectedClipForTools&&<div className="nexus-edit-adjustment nexus-edit-transform"><b>Transform clip · keyframe each property</b><small>Move the playhead, change a value or drag the preview. Only the changed property gets a keyframe.</small>{([{property:"offsetX" as const,label:"Position X",value:getPreviewLayerMotion(selectedClipForTools).offsetX,min:-100,max:100,step:1},{property:"offsetY" as const,label:"Position Y",value:getPreviewLayerMotion(selectedClipForTools).offsetY,min:-100,max:100,step:1},{property:"zoom" as const,label:"Scale",value:getPreviewLayerMotion(selectedClipForTools).zoom,min:10,max:300,step:1},{property:"rotation" as const,label:"Rotation",value:getPreviewLayerMotion(selectedClipForTools).rotation,min:-180,max:180,step:1},{property:"opacity" as const,label:"Opacity",value:getPreviewLayerMotion(selectedClipForTools).opacity,min:0,max:1,step:.01}]).map(item=><div className="nexus-keyframe-property-row" key={item.property}><label>{item.label}<input aria-label={item.label} type="range" min={item.min} max={item.max} step={item.step} value={item.value} onChange={e=>setClipMotionProperty(item.property,Number(e.target.value))}/><small>{item.property==="opacity"?(item.value*100).toFixed(0)+"%":item.property==="zoom"?item.value.toFixed(0)+"%":item.value.toFixed(0)}</small></label><button type="button" className={hasMotionPropertyKeyframe(selectedClipForTools,item.property)?"active":""} aria-label={"Toggle "+item.label+" keyframe"} title={"Toggle "+item.label+" keyframe at playhead"} onClick={()=>toggleMotionPropertyKeyframe(item.property)}>◇</button></div>)}<div className="nexus-capcut-pills"><button type="button" onClick={()=>updateSelectedClip({flipHorizontal:!selectedClipForTools.flipHorizontal})}>Mirror H</button><button type="button" onClick={()=>updateSelectedClip({flipVertical:!selectedClipForTools.flipVertical})}>Mirror V</button><button type="button" onClick={()=>setStatus("Use the preview gestures to reposition, scale and rotate the selected clip.")}>Preview gestures</button></div></div>}
{activeSubtool==="retouch"&&selectedClipForTools&&<div className="nexus-edit-adjustment"><b>Quick retouch</b><small>Non-destructive starting point. Use Adjust for precise colour correction.</small><div className="nexus-capcut-pills"><button type="button" onClick={()=>updateSelectedClip({brightness:100,contrast:100,saturation:100,shadows:0,highlights:0})}>Reset retouch</button><button type="button" onClick={()=>{setActiveTool("adjust");setActiveSubtool("");}}>Fine tune</button></div></div>}
{activeSubtool==="mask"&&selectedClipForTools&&<div className="nexus-edit-adjustment"><b>Clip mask</b><div className="nexus-capcut-pills">{[{label:"None",value:"none"},{label:"Circle",value:"circle"},{label:"Rounded",value:"rounded"},{label:"Horizontal",value:"horizontal"},{label:"Vertical",value:"vertical"},{label:"Diamond",value:"diamond"},{label:"Hexagon",value:"hexagon"},{label:"Star",value:"star"}].map(item=><button type="button" key={item.value} className={(selectedClipForTools.maskShape??"none")===item.value?"active":""} onClick={()=>updateSelectedClip({maskShape:item.value as TimelineClip["maskShape"]})}>{item.label}</button>)}</div><label>Corner radius <input type="range" min="0" max="50" value={selectedClipForTools.maskRadius??12} onChange={event=>updateSelectedClip({maskRadius:Number(event.target.value)})}/></label></div>}
{activeSubtool==="stabilize"&&selectedClipForTools&&<div className="nexus-edit-adjustment"><b>Digital stabilisation</b><small>Analyses subject motion and adds compensating transform keyframes. Best with a clear, consistently visible subject.</small><button type="button" disabled={asset?.kind!=="video"||!asset?.objectUrl} onClick={async()=>{if(!selectedClipForTools||!asset)return;setStatus("Analysing camera movement for stabilisation…");try{const detected=await detectSubjectKeyframes(asset,selectedClipForTools,"track");if(!detected.length){setStatus("Not enough trackable motion was found. The clip was not changed.");return;}const meanX=detected.reduce((sum,frame)=>sum+frame.offsetX,0)/detected.length;const meanY=detected.reduce((sum,frame)=>sum+frame.offsetY,0)/detected.length;const stabilised=detected.map(frame=>({...frame,offsetX:Math.max(-18,Math.min(18,meanX-frame.offsetX)),offsetY:Math.max(-18,Math.min(18,meanY-frame.offsetY)),zoom:Math.max(frame.zoom,106),easing:"ease-in-out" as const}));updateSelectedClip({keyframes:stabilised});setStatus("Digital stabilisation keyframes applied. Review the result in preview.");}catch(error){setStatus(error instanceof Error?error.message:"Stabilisation analysis could not run.");}}}>Analyse & stabilise</button></div>}
{activeSubtool==="freeze"&&selectedClipForTools&&<div className="nexus-edit-adjustment"><b>Freeze frame</b><small>Capture the selected video’s current preview frame and insert it as an editable still clip.</small><button type="button" disabled={asset?.kind!=="video"||!video.current||!asset?.objectUrl} onClick={()=>{const source=video.current;if(!source||!selectedClipForTools||!asset)return;const canvas=document.createElement("canvas");canvas.width=source.videoWidth||asset.width||1280;canvas.height=source.videoHeight||asset.height||720;const context=canvas.getContext("2d");if(!context){setStatus("Frame capture is unavailable on this device.");return;}try{context.drawImage(source,0,0,canvas.width,canvas.height);}catch{setStatus("Wait until the video preview has loaded, then try Freeze again.");return;}canvas.toBlob(blob=>{if(!blob){setStatus("Could not capture this frame.");return;}const file=new File([blob],"freeze-frame-"+Math.round(playhead*1000)+".png",{type:"image/png"});const id=uid();const objectUrl=URL.createObjectURL(file);const still:MediaAsset={id,name:file.name,kind:"image",duration:2,mimeType:"image/png",width:canvas.width,height:canvas.height,file,objectUrl};const clip:TimelineClip={id:uid(),assetId:id,trackId:selectedClipForTools.trackId,start:playhead,sourceIn:0,sourceOut:2,label:"Freeze frame",fit:selectedClipForTools.fit||"contain"};setAssets(old=>[...old,still]);applyClipChange([...clips,clip],"Freeze frame inserted as a separate editable still clip.");setSelected(clip.id);}, "image/png");}}>Capture frame at playhead</button></div>}
{activeSubtool==="reverse"&&selectedClipForTools&&<div className="nexus-edit-adjustment"><b>Reverse playback</b><small>{selectedClipForTools.reverse?"On · video frames play from the out-point back to the in-point. Original clip audio is muted for reverse playback.":"Off · video plays in its normal direction."}</small><button type="button" onClick={()=>updateSelectedClip({reverse:!selectedClipForTools.reverse})}>{selectedClipForTools.reverse?"Turn reverse off":"Reverse this clip"}</button></div>}
{activeSubtool==="fade"&&selectedClipForTools&&<div className="nexus-edit-adjustment"><b>Fade in / out</b><label>Fade in <input type="range" min="0" max="5" step=".05" value={selectedClipForTools.fadeIn??0} onChange={event=>updateSelectedClip({fadeIn:Number(event.target.value)})}/></label><label>Fade out <input type="range" min="0" max="5" step=".05" value={selectedClipForTools.fadeOut??0} onChange={event=>updateSelectedClip({fadeOut:Number(event.target.value)})}/></label></div>}
{activeSubtool==="blend"&&selectedClipForTools&&<div className="nexus-edit-adjustment"><b>Blend mode</b><div className="nexus-capcut-pills">{["normal","multiply","screen","overlay","darken","lighten","soft-light","hard-light"].map(mode=><button type="button" key={mode} className={(selectedClipForTools.blendMode??"normal")===mode?"active":""} onClick={()=>{updateSelectedClip({blendMode:mode as TimelineClip["blendMode"]});setTrackStates(old=>old.map(track=>track.id===selectedClipForTools.trackId?{...track,blendMode:mode as TimelineTrack["blendMode"]}:track));}}>{mode}</button>)}</div></div>}
{activeSubtool==="keyframes"&&selectedClipForTools&&<div className="nexus-edit-adjustment"><b>Motion keyframes</b><small>{selectedClipForTools.keyframes?.length??0} keyframes · current time {clock(Math.max(0,playhead-selectedClipForTools.start))}</small><div className="nexus-capcut-pills"><button type="button" onClick={addKeyframeAtPlayhead}>＋ Add at playhead</button><button type="button" onClick={removeNearestKeyframe}>Remove nearest</button><button type="button" onClick={()=>applyMotionPreset("push-in")}>Push in</button><button type="button" onClick={()=>applyMotionPreset("pan")}>Pan</button><button type="button" onClick={()=>applyMotionPreset("fade-zoom")}>Fade zoom</button></div></div>}
{activeSubtool==="fit"&&selectedClipForTools&&<div className="nexus-edit-adjustment"><b>Fit & fill</b><div className="nexus-capcut-pills"><button type="button" className={selectedClipForTools.fit==="cover"?"active":""} onClick={()=>updateSelectedClip({fit:"cover"})}>Fill</button><button type="button" className={selectedClipForTools.fit==="contain"?"active":""} onClick={()=>updateSelectedClip({fit:"contain"})}>Fit</button><button type="button" onClick={()=>updateSelectedClip({zoom:100,offsetX:0,offsetY:0,rotation:0})}>Reset framing</button></div></div>}
{activeSubtool==="chroma"&&selectedClipForTools&&<div className="nexus-edit-adjustment"><b>Chroma key</b><label>Key colour <input type="color" value={selectedClipForTools.chromaKeyColor??"#00ff00"} onChange={event=>updateSelectedClip({chromaKeyColor:event.target.value,chromaKeyEnabled:true})}/></label><label>Tolerance <input type="range" min="0" max="100" value={selectedClipForTools.chromaKeyTolerance??70} onChange={event=>updateSelectedClip({chromaKeyTolerance:Number(event.target.value),chromaKeyEnabled:true})}/></label><label>Softness <input type="range" min="0" max="100" value={selectedClipForTools.chromaKeySoftness??28} onChange={event=>updateSelectedClip({chromaKeySoftness:Number(event.target.value),chromaKeyEnabled:true})}/></label><button type="button" onClick={()=>updateSelectedClip({chromaKeyEnabled:false})}>Disable key</button></div>}
{activeSubtool==="pan"&&selectedClipForTools&&<div className="nexus-edit-adjustment"><b>Audio pan</b><label>Left ↔ Right <input type="range" min="-1" max="1" step=".01" value={selectedClipForTools.pan??0} onChange={event=>updateSelectedClip({pan:Number(event.target.value)})}/></label></div>}
{activeSubtool==="audio-cleanup"&&selectedClipForTools&&<div className="nexus-edit-adjustment"><b>Audio EQ & cleanup</b><small>These controls affect the selected clip's audio during preview/export. Reverse video clips keep their source audio muted.</small><label>Noise gate <b>{selectedClipForTools.noiseGate??0}%</b><input type="range" min="0" max="100" value={selectedClipForTools.noiseGate??0} onChange={event=>updateSelectedClip({noiseGate:Number(event.target.value)})}/></label><label>Compression <b>{selectedClipForTools.compression??0}%</b><input type="range" min="0" max="100" value={selectedClipForTools.compression??0} onChange={event=>updateSelectedClip({compression:Number(event.target.value)})}/></label><label>High-pass filter <b>{selectedClipForTools.highPassHz??20} Hz</b><input type="range" min="20" max="1200" step="10" value={selectedClipForTools.highPassHz??20} onChange={event=>updateSelectedClip({highPassHz:Number(event.target.value)})}/></label><label>Low-pass filter <b>{selectedClipForTools.lowPassHz??20000} Hz</b><input type="range" min="1500" max="20000" step="100" value={selectedClipForTools.lowPassHz??20000} onChange={event=>updateSelectedClip({lowPassHz:Number(event.target.value)})}/></label><div className="nexus-capcut-pills"><button type="button" onClick={()=>updateSelectedClip({noiseGate:0,compression:0,highPassHz:20,lowPassHz:20000,voiceFx:"none"})}>Reset audio cleanup</button></div></div>}
{activeSubtool==="reset"&&selectedClipForTools&&<div className="nexus-edit-adjustment"><b>Reset clip settings</b><small>Restores visual, motion and sound adjustments without deleting or replacing the clip.</small><button type="button" onClick={()=>updateSelectedClip({exposure:0,temperature:0,tint:0,highlights:0,shadows:0,vignette:0,gain:1,pan:0,muted:false,fadeIn:0,fadeOut:0,speed:1,speedCurve:[],chromaKeyEnabled:false,rotation:0,brightness:100,contrast:100,saturation:100,zoom:100,offsetX:0,offsetY:0,filter:"Original",visualEffect:undefined,visualEffectIntensity:100,opacity:1,blendMode:"normal",maskShape:"none",maskRadius:12,flipHorizontal:false,flipVertical:false,keyframes:[]})}>Reset all clip adjustments</button></div>}</>}
              {activeTool==="audio" && <div className="nexus-audio-capcut-tabs"><button type="button" className="nexus-subtoolbar-back" aria-label="Back to main toolbar" onClick={()=>{setActiveTool("closed");setActiveSubtool("");setToolSheetExpanded(false);setTimelineCollapsed(false);}}>←</button>{[["sounds","Sounds"],["copyright","Copyright"],["effects","Sound FX"],["volume","Volume"],["fade","Fade"],["extract","Extracted"],["voice-effects","Voice FX"],["audio-cleanup","EQ & Clean"],["voiceover","Voiceover"]].map(([id,label])=><button type="button" key={id} className={activeSubtool===id?"active":""} onClick={()=>{setActiveSubtool(id);if(id==="sounds"||id==="effects")setAudioPresetCategory("All");if(id==="extract")setStatus("Extract audio from a selected video clip.");if(id==="voiceover")setStatus("Voiceover recorder ready.");}}><span>{id==="sounds"?"♫":id==="copyright"?"©":id==="effects"?"✧":id==="extract"?"⇢":"🎙"}</span>{label}</button>)}</div>}
              {activeTool==="text" && null}
              {createPortal(activeTool==="ratio" ? <div className="nexus-inline-tool-controls" role="group" aria-label="Canvas aspect ratio"><span>Canvas</span>{["9:16","16:9","1:1","4:5","3:4"].map(x=><button key={x} className={aspectRatio===x?"active":""} onClick={()=>setAspectRatio(x)}>{x}</button>)}<button className="nexus-inline-done" onClick={()=>setActiveTool("closed")}>Done</button></div> : null, document.body)}
            {activeTool==="text" && <div className="nexus-context-controls nexus-capcut-text-panel">
  {!selectedTextLayer ? <div className="nexus-capcut-action-row">
    <button type="button" onClick={()=>{setOverlayText("Enter text");addTextLayer("standard","Enter text");setActiveSubtool("EditText");requestAnimationFrame(()=>document.querySelector<HTMLElement>('.nexus-text-overlay[contenteditable="true"]')?.focus());}}>＋ <span>Add text</span></button>
    <button type="button" onClick={()=>{setActiveTool("stickers");setActiveSubtool("stickers");}}>✦ <span>Stickers</span></button>
    <button type="button" disabled={!Object.values(internalTranscripts).some(segments=>segments.length)} onClick={addCaptionsFromInternalSpeech}>▤ <span>Auto captions</span></button>
    <button type="button" onClick={()=>setActiveSubtool("Templates")}>▧ <span>Text template</span></button><button type="button" onClick={()=>setStatus("Auto lyrics needs a connected speech-to-lyrics transcription source. Use Auto captions for the currently available speech transcription.")}>♫ <span>Auto lyrics</span></button><button type="button" onClick={()=>setStatus("Draw mode is not connected yet. You can add editable text, stickers and image overlays from the current tools.")}>✎ <span>Draw</span></button>
  </div> : <div className="nexus-capcut-editor">
    <label className="nexus-text-content-field"><span>Text content</span><textarea rows={3} value={textLayers.find(layer=>layer.id===selectedTextLayer)?.text??""} onChange={e=>updateSelectedText({text:e.target.value})} placeholder="Type your text here…"/></label>
    <div className="nexus-capcut-tabs">{["Fonts","Styles","Effects","Bubble","Animations"].map(tab=><button type="button" key={tab} className={activeSubtool===tab?"active":""} onClick={()=>{setActiveSubtool(tab);(document.activeElement as HTMLElement|null)?.blur?.();}}>{tab}</button>)}</div>
    {activeSubtool==="Fonts" && <div className="nexus-capcut-fonts">{["System","Freehand","Luxury","Arial","Georgia","Impact","Verdana","Rubik","Nunito","Courier New"].map(font=><button type="button" key={font} className={(textLayers.find(layer=>layer.id===selectedTextLayer)?.fontFamily??"Arial")===font?"active":""} style={{fontFamily:font==="System"?"system-ui":font}} onClick={()=>updateSelectedText({fontFamily:font==="System"?"Arial":font})}><b>Aa</b><small>{font}</small></button>)}</div>}
    {activeSubtool==="Styles" && <div className="nexus-capcut-style-content">
      <div className="nexus-capcut-style-categories">{["Text","Brand colors","Stroke","Glow","Background","Shadow"].map(tab=><button type="button" key={tab} className={textStyleSubtab===tab?"active":""} onClick={()=>setTextStyleSubtab(tab)}>{tab}</button>)}</div>
      {textStyleSubtab==="Text" && <div className="nexus-capcut-style-presets" aria-label="Quick text styles">
        <button type="button" onClick={()=>updateSelectedText({color:"#ffffff",shadow:true,textShadow:"0 2px 8px rgba(0,0,0,.72)",backgroundColor:"transparent",padding:0})}><span className="style-sample style-clean">Aa</span><small>Clean</small></button>
        <button type="button" onClick={()=>updateSelectedText({color:"#fff4dc",shadow:true,textShadow:"2px 3px 0 #171321,-1px -1px 0 #171321",backgroundColor:"transparent",padding:0})}><span className="style-sample style-bold">Aa</span><small>Bold</small></button>
        <button type="button" onClick={()=>updateSelectedText({color:"#9ffaff",shadow:true,textShadow:"0 0 5px #fff,0 0 14px #21d9ff,0 0 24px #21d9ff",backgroundColor:"transparent",padding:0})}><span className="style-sample style-neon">Aa</span><small>Neon</small></button>
        <button type="button" onClick={()=>updateSelectedText({color:"#ffe0a0",shadow:true,textShadow:"0 2px 12px rgba(255,177,57,.72)",backgroundColor:"rgba(24,18,30,.78)",padding:8})}><span className="style-sample style-gold">Aa</span><small>Gold title</small></button>
      </div>}
      {textStyleSubtab==="Text" && <><div className="nexus-capcut-colours">{["#ffffff","#111111","#e8e8e8","#999999","#555555","#f5c76b","#ffcf35","#ff4d6d","#8b5cf6","#22d3ee"].map(color=><button type="button" key={color} aria-label={"Text colour "+color} style={{background:color}} onClick={()=>updateSelectedText({color})}/>)}</div><div className="nexus-capcut-style-tools"><button type="button" onClick={()=>updateSelectedText({align:"left"})}>≡ Left</button><button type="button" onClick={()=>updateSelectedText({align:"center"})}>☰ Center</button><button type="button" onClick={()=>updateSelectedText({align:"right"})}>≡ Right</button></div></>}
      {textStyleSubtab==="Brand colors" && <div className="nexus-capcut-colours">{["#ffffff","#111827","#f5c76b","#ff5d8f","#8b5cf6","#22d3ee","#34d399","#ff7849"].map(color=><button type="button" key={color} aria-label={"Brand colour "+color} style={{background:color}} onClick={()=>updateSelectedText({color})}/>)}</div>}
      {textStyleSubtab==="Stroke" && <><div className="nexus-capcut-colours">{["#ffffff","#111111","#ff4d4d","#ffd43b","#3b82f6","#a855f7"].map(color=><button type="button" key={color} aria-label={"Stroke colour "+color} style={{backgroundColor:color,background:color}} onClick={()=>updateSelectedText({shadow:true,color})}/>)}</div><div className="nexus-capcut-style-tools"><button type="button" onClick={()=>updateSelectedText({shadow:true})}>Outline on</button><button type="button" onClick={()=>updateSelectedText({shadow:false})}>Outline off</button></div></>}
      {textStyleSubtab==="Glow" && <div className="nexus-capcut-style-tools"><button type="button" onClick={()=>updateSelectedText({shadow:true,color:"#ffffff"})}>White glow</button><button type="button" onClick={()=>updateSelectedText({shadow:true,color:"#f5c76b"})}>Gold glow</button><button type="button" onClick={()=>updateSelectedText({shadow:true,color:"#8be9fd"})}>Blue glow</button></div>}
      {textStyleSubtab==="Background" && <div className="nexus-capcut-style-tools"><button type="button" onClick={()=>updateSelectedText({backgroundColor:"transparent",padding:0})}>None</button><button type="button" onClick={()=>updateSelectedText({backgroundColor:"#111111",padding:12})}>Black</button><button type="button" onClick={()=>updateSelectedText({backgroundColor:"#6d28d9",padding:12})}>Purple</button></div>}
      {textStyleSubtab==="Shadow" && <div className="nexus-capcut-style-tools"><button type="button" onClick={()=>updateSelectedText({shadow:true})}>Shadow on</button><button type="button" onClick={()=>updateSelectedText({shadow:false})}>Shadow off</button></div>}
      <label className="nexus-capcut-slider"><span>Size</span><input type="range" min="12" max="120" value={textLayers.find(layer=>layer.id===selectedTextLayer)?.fontSize??42} onChange={e=>updateSelectedText({fontSize:Number(e.target.value)})}/></label>
      <label className="nexus-capcut-slider"><span>Opacity</span><input type="range" min="0" max="1" step=".01" value={textLayers.find(layer=>layer.id===selectedTextLayer)?.opacity??1} onChange={e=>updateSelectedText({opacity:Number(e.target.value)})}/></label>
    </div>}
    {activeSubtool==="Effects" && <><div className="nexus-text-preset-grid nexus-text-effect-presets">{[{name:"None",color:"#ffffff",shadow:false,backgroundColor:"transparent",padding:0,glow:"none"},...TEXT_EFFECT_PRESETS].map(effect=><button type="button" key={effect.name} className="nexus-text-preset-tile" onClick={()=>updateSelectedText({color:effect.color,shadow:effect.shadow,backgroundColor:effect.backgroundColor,padding:effect.padding,textShadow:effect.glow,effectPreset:effect.name==="None"?undefined:effect.name,effectIntensity:75,effectColor:effect.color,effectSecondaryColor:"#22d3ee"})}><span className="nexus-text-preset-thumb" style={{color:effect.color,textShadow:effect.glow,background:effect.backgroundColor,padding:effect.padding,borderRadius:8}}>Aa</span><small>{effect.name}</small></button>)}</div>{selectedTextLayer&&(()=>{const layer=textLayers.find(item=>item.id===selectedTextLayer);if(!layer?.effectPreset)return null;return <div style={{display:"grid",gap:10,marginTop:14}}><label style={{display:"grid",gridTemplateColumns:"90px 1fr 38px",alignItems:"center",gap:8,fontSize:12}}>Intensity<input type="range" min="0" max="100" value={layer.effectIntensity??75} onChange={e=>updateSelectedText({effectIntensity:Number(e.target.value)})}/><span>{layer.effectIntensity??75}%</span></label><label style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,fontSize:12}}>Primary color<input type="color" value={layer.effectColor||layer.color} onChange={e=>updateSelectedText({effectColor:e.target.value})}/></label><label style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,fontSize:12}}>Secondary color<input type="color" value={layer.effectSecondaryColor||"#22d3ee"} onChange={e=>updateSelectedText({effectSecondaryColor:e.target.value})}/></label></div>;})()}</>}
    {activeSubtool==="Animations" && <div className="nexus-capcut-animation-content"><div className="nexus-capcut-animation-modes">{(["In","Out","Loop"] as const).map(mode=><button type="button" key={mode} className={textAnimationMode===mode?"active":""} onClick={()=>setTextAnimationMode(mode)}>{mode}</button>)}</div><div className="nexus-text-preset-grid nexus-text-animation-presets">{TEXT_ANIMATION_PRESETS.map(([name,value],index)=><button type="button" key={value} className={"nexus-text-preset-tile"+((textLayers.find(layer=>layer.id===selectedTextLayer)?.animation??"fade")===value?" active":"")} onClick={()=>updateSelectedText({animation:value as TimelineTextLayer["animation"],animationMode:textAnimationMode})}><span className={"nexus-animation-thumb nexus-animation-thumb-"+value}><b>Aa</b></span><small>{name}</small></button>)}</div></div>}
    {activeSubtool==="Bubble" && <div className="nexus-text-preset-grid nexus-text-bubble-presets">{[{name:"None",bg:"transparent",color:"#fff",padding:0,radius:0,border:"none"},...TEXT_BUBBLE_PRESETS].map(item=><button type="button" key={item.name} className="nexus-text-preset-tile" onClick={()=>updateSelectedText({backgroundColor:item.bg,padding:item.padding,color:item.color,bubbleRadius:item.radius,bubbleBorder:item.border})}><span className="nexus-text-preset-thumb" style={{background:item.bg,color:item.color,padding:item.padding,borderRadius:item.radius,border:item.border}}>Aa</span><small>{item.name}</small></button>)}</div>}
  </div>}
  {activeSubtool==="Templates" && <div className="nexus-capcut-template-row"><button type="button" onClick={()=>{addTextLayer("title");setActiveSubtool("EditText");}}>Editorial</button><button type="button" onClick={()=>{addTextLayer("lower-third");setActiveSubtool("EditText");}}>Gold accent</button><button type="button" onClick={()=>{addTextLayer("subtitle");setActiveSubtool("EditText");}}>Minimal</button></div>}
</div>}
{activeTool==="overlay" && <div className="nexus-context-controls nexus-capcut-overlay-panel">
  <div className="nexus-overlay-stack-list" role="group" aria-label="Overlay layers">
    <div className="nexus-overlay-stack-heading"><b>Overlay layers</b><small>{imageLayers.filter(layer=>layer.fit!=="cover").length + clips.filter(clip=>clip.trackId.startsWith("overlay-")).length} layers</small></div>
    {clips.filter(clip=>clip.trackId.startsWith("overlay-")).map((clip,index)=><button type="button" key={clip.id} className={"nexus-overlay-stack-item"+(selected===clip.id?" active":"")} onClick={()=>{setSelected(clip.id);setSelectedImageLayer(null);setPlayhead(clip.start);}}><Film size={15}/><span>{clip.label||"Video overlay "+(index+1)}</span><small>{clip.start.toFixed(1)}s</small></button>)}
    {imageLayers.filter(layer=>layer.fit!=="cover").map((layer,index)=><button type="button" key={layer.id} className={"nexus-overlay-stack-item"+(selectedImageLayer===layer.id?" active":"")} onClick={()=>{setSelectedImageLayer(layer.id);setSelected(null);setPlayhead(layer.start);}}><ImageIcon size={15}/><span>{assets.find(item=>item.id===layer.assetId)?.name||"Image overlay "+(index+1)}</span><small>{layer.start.toFixed(1)}s</small></button>)}
    {!clips.some(clip=>clip.trackId.startsWith("overlay-"))&&!imageLayers.some(layer=>layer.fit!=="cover")&&<small className="nexus-overlay-stack-empty">Add an image or video to create your first overlay layer.</small>}
  </div>
  {!selectedImageLayer && !(selectedClip?.trackId.startsWith("overlay-")) ? <button type="button" className="nexus-capcut-add-overlay" onClick={()=>{setMediaImportTarget("overlay");setShowAttachmentPicker(true);}}>＋ Add overlay</button> : (()=>{const layer=imageLayers.find(item=>item.id===selectedImageLayer);if(!layer && selectedClip?.trackId.startsWith("overlay-")) {const clip=selectedClip;const locked=!!trackStates.find(track=>track.id===clip.trackId)?.locked;return <div className="nexus-capcut-editor nexus-video-overlay-editor">
    <div className="nexus-capcut-overlay-actions">
      <button type="button" disabled={locked} onClick={()=>split()}>✂ <span>Split</span></button>
      <button type="button" disabled={locked} onClick={()=>{const copy={...clip,id:uid(),start:clip.start+clipDuration(clip)};applyClipChange([...clips,copy],"Video overlay duplicated.");setSelected(copy.id);}}>▢ <span>Duplicate</span></button>
      <button type="button" onClick={()=>updateSelectedClip({muted:!clip.muted})}>♫ <span>{clip.muted?"Unmute":"Mute"}</span></button>
      <button type="button" disabled={locked} onClick={addKeyframeAtPlayhead}>◇ <span>Keyframe</span></button>
      <button type="button" disabled={locked} onClick={()=>{if(!window.confirm("Delete this video overlay?"))return;applyClipChange(clips.filter(item=>item.id!==clip.id),"Video overlay deleted. Undo is available.");setSelected(null);}}>⌫ <span>Delete</span></button>
    </div>
    <div className="nexus-capcut-layer-order">Video overlay · {locked?"Locked":"Editable"} · {clipDuration(clip).toFixed(2)}s</div>
    <label className="nexus-capcut-slider"><span>Opacity · {Math.round((clip.opacity??1)*100)}%</span><input type="range" min="0" max="1" step=".01" value={clip.opacity??1} disabled={locked} onChange={e=>updateSelectedClip({opacity:Number(e.target.value)})}/></label>
    <label className="nexus-capcut-slider"><span>Scale · {Math.round(clip.zoom??100)}%</span><input type="range" min="10" max="300" step="1" value={clip.zoom??100} disabled={locked} onChange={e=>updateSelectedClip({zoom:Number(e.target.value)})}/></label>
    <label className="nexus-capcut-slider"><span>Rotation · {Math.round(clip.rotation??0)}°</span><input type="range" min="-180" max="180" step="1" value={clip.rotation??0} disabled={locked} onChange={e=>updateSelectedClip({rotation:Number(e.target.value)})}/></label>
    <div className="nexus-capcut-pills">{[{value:"normal",label:"Normal"},{value:"overlay",label:"Overlay"},{value:"screen",label:"Screen"},{value:"darken",label:"Darken"},{value:"lighten",label:"Lighten"}].map(item=><button type="button" key={item.value} className={(clip.blendMode??"normal")===item.value?"active":""} disabled={locked} onClick={()=>updateSelectedClip({blendMode:item.value as TimelineClip["blendMode"]})}>{item.label}</button>)}</div>
  </div>;}if(!layer)return <button type="button" className="nexus-capcut-add-overlay" onClick={()=>{setMediaImportTarget("overlay");setShowAttachmentPicker(true);}}>＋ Add overlay</button>;return <div className="nexus-capcut-editor">
    <div className="nexus-capcut-overlay-actions">
      <button type="button" disabled={layer.locked} onClick={()=>{if(playhead<=layer.start||playhead>=layer.start+layer.duration){setStatus("Move the playhead inside the selected overlay before splitting it.");return;}const left={...layer,duration:playhead-layer.start};const right={...layer,id:uid(),start:playhead,duration:layer.start+layer.duration-playhead};recordProjectHistory();setImageLayers(old=>old.flatMap(item=>item.id===layer.id?[left,right]:[item]));setSelectedImageLayer(right.id);setStatus("Overlay split at the playhead.");}}>✂ <span>Split</span></button>
      <button type="button" onClick={()=>setActiveSubtool("Animation")}>✧ <span>Animation</span></button>
      <button type="button" disabled={layer.locked} onClick={()=>{void processSelectedStill("remove-background");}}>◌ <span>Remove BG</span></button>
      <button type="button" onClick={()=>setActiveSubtool("Blend")}>◈ <span>Blend</span></button>
      <button type="button" onClick={()=>setActiveSubtool("Mask")}>◐ <span>Mask</span></button>
      <button type="button" onClick={()=>setActiveSubtool("Opacity")}>◍ <span>Opacity</span></button>
      <button type="button" onClick={()=>setActiveSubtool("Layer")}>▤ <span>Layer</span></button>
      <button type="button" disabled={layer.locked} onClick={()=>{const copy={...layer,id:uid(),start:layer.start+.25,locked:false};recordProjectHistory();setImageLayers(old=>[...old,copy]);setSelectedImageLayer(copy.id);setStatus("Overlay duplicated.");}}>▢ <span>Duplicate</span></button>
      <button type="button" onClick={()=>{setMediaImportTarget("overlay");setShowAttachmentPicker(true);}}>↻ <span>Replace</span></button>
      <button type="button" disabled={layer.locked} onClick={()=>{recordProjectHistory();setImageLayers(old=>old.filter(item=>item.id!==layer.id));setSelectedImageLayer(null);setStatus("Overlay deleted.");}}>⌫ <span>Delete</span></button>
    </div>
    <div className="nexus-capcut-layer-order">Layer {Math.max(0,overlayStackPosition(layer.id).index)+1} of {overlayStackPosition(layer.id).count} · {layer.locked?"Locked":"Editable"}</div>
    {(!activeSubtool||activeSubtool==="Blend") && <><label className="nexus-capcut-slider"><span>Opacity</span><input type="range" min="0" max="1" step=".01" value={layer.opacity} disabled={layer.locked} onChange={e=>updateSelectedImageLayer({opacity:Number(e.target.value)})}/></label><div className="nexus-capcut-pills">{[{value:"normal",label:"Normal"},{value:"overlay",label:"Overlay"},{value:"screen",label:"Screen"},{value:"darken",label:"Darken"},{value:"lighten",label:"Lighten"}].map(item=><button type="button" key={item.value} className={(layer.blendMode??"normal")===item.value?"active":""} onClick={()=>updateSelectedImageLayer({blendMode:item.value as TimelineImageLayer["blendMode"]})}>{item.label}</button>)}</div></>}
    {activeSubtool==="Mask" && <><div className="nexus-capcut-pills">{[{label:"None",value:"none"},{label:"Circle",value:"circle"},{label:"Rectangle",value:"rounded"},{label:"Split",value:"horizontal"},{label:"Filmstrip",value:"vertical"},{label:"Star",value:"star"},{label:"Heart",value:"diamond"}].map(item=><button type="button" key={item.value} className={(layer.maskShape??"none")===item.value?"active":""} onClick={()=>updateSelectedImageLayer({maskShape:item.value as TimelineImageLayer["maskShape"]})}>{item.label}</button>)}</div><label className="nexus-capcut-slider"><span>Roundness</span><input type="range" min="0" max="50" value={layer.maskRadius??12} disabled={layer.locked} onChange={e=>updateSelectedImageLayer({maskRadius:Number(e.target.value)})}/></label></>}
    {activeSubtool==="Opacity" && <label className="nexus-capcut-slider"><span>{Math.round(layer.opacity*100)}%</span><input type="range" min="0" max="1" step=".01" value={layer.opacity} disabled={layer.locked} onChange={e=>updateSelectedImageLayer({opacity:Number(e.target.value)})}/></label>}
    {activeSubtool==="Layer" && <div className="nexus-capcut-pills"><button type="button" disabled={layer.locked} onClick={()=>moveSelectedOverlayStackPosition("image","back")}>Send backward</button><button type="button" disabled={layer.locked} onClick={()=>moveSelectedOverlayStackPosition("image","front")}>Bring forward</button><button type="button" onClick={()=>updateSelectedImageLayer({locked:!layer.locked})}>{layer.locked?"Unlock layer":"Lock layer"}</button></div>}
    {activeSubtool==="Animation" && <div className="nexus-capcut-pills"><button type="button" onClick={()=>setStatus("Overlay entrance presets are not yet connected to the still-layer animation renderer.")}>In</button><button type="button" onClick={()=>setStatus("Overlay exit presets are not yet connected to the still-layer animation renderer.")}>Out</button><button type="button" onClick={()=>setStatus("Overlay combo presets are not yet connected to the still-layer animation renderer.")}>Combo</button></div>}
  </div>;})()}
</div>}
{activeTool==="effects" && <><div className="nexus-effect-group nexus-creative-browser nexus-capcut-effects-browser"><div className="nexus-creative-section-head"><div><b>Effects</b><small>Choose an effect to preview it on your clip</small></div><button type="button" className="nexus-creative-done" onClick={()=>{setActiveTool("closed");setActiveSubtool("");setTimelineCollapsed(false);}}>Done ×</button></div><span className="nexus-capcut-browser-search-label">Search effects</span><div className="nexus-creative-reference-note"><span>VISUAL REFERENCES</span><small>Browse visual effects. Select one to preview it, then tap Done.</small></div><label className="nexus-creative-search"><Search size={16}/><input aria-label="Search effects" value={effectSearch} onChange={e=>setEffectSearch(e.target.value)} placeholder="Search effects, looks and styles…"/>{effectSearch&&<button type="button" onClick={()=>setEffectSearch("")}><X size={14}/></button>}</label><div className="nexus-effect-categories nexus-creative-category-strip">{["All","Favorites",...Array.from(new Set(effectItems.map(x=>x.category)))].map(x=><button key={x} className={effectCategory===x?"active":""} onClick={()=>setEffectCategory(x)}>{x}</button>)}</div><label className="nexus-creative-intensity"><span>Effect intensity</span><b>{Math.round((selectedClip||previewClip)?.visualEffectIntensity??100)}%</b><input aria-label="Effect intensity" type="range" min="0" max="100" value={(selectedClip||previewClip)?.visualEffectIntensity??100} disabled={!selectedClip&&!previewClip} onChange={e=>(selectedClip||previewClip)&&updateSelectedClip({visualEffectIntensity:Number(e.target.value)})}/></label><div className="nexus-effect-grid nexus-creative-asset-grid">{effectItems.filter(x=>x.kind!=="overlay"&&x.kind!=="transition"&&(effectCategory==="All"||effectCategory==="Favorites"&&favoriteEffects.includes(x.name)||x.category===effectCategory)&&x.name.toLowerCase().includes(effectSearch.toLowerCase())).map((effect,index)=><button type="button" key={effect.name} className={activeSubtool===effect.name?"active":""} onClick={()=>{setActiveSubtool(effect.name);if(effect.kind==="overlay")addCreativeOverlay(effect as typeof NEXUS_OVERLAY_CATALOG[number]);else if(effect.kind==="transition")applyCreativeTransition(effect.name);else {const ready=NEXUS_VIDEO_EFFECTS.find(item=>item.name===effect.name);if(ready)applyCreativeEffect(ready);else applyCatalogEffectLook(effect.name);}}}><b>{effect.name}</b><small>{effect.category} · {effect.kind==="overlay"?"ADD LAYER":effect.kind==="transition"?"APPLY":(NEXUS_VIDEO_EFFECTS.some(item=>item.name===effect.name)||CREATIVE_EFFECTS.some(item=>item.name===effect.name)||hasCreativeEffectProcessor(effect.name)||filterCss(effect.name)!=="none")?"READY":"REFERENCE"}</small><span className="nexus-effect-thumb nexus-creative-art" data-visual-effect={effect.name} data-visual-category={effect.category}><i aria-hidden="true">{effect.kind==="transition"?"⇢":effect.kind==="overlay"?"✦":"✧"}</i><img src={creativeReferenceFor(effect.kind,effect.category,index,effect.name)} alt={effect.name+" visual reference"} loading="lazy" onError={event=>{event.currentTarget.style.display="none";}}/>{creativeReferenceVideoFor(effect.kind,effect.category,effect.name)&&<video src={creativeReferenceVideoFor(effect.kind,effect.category,effect.name)} muted loop autoPlay playsInline preload="metadata" aria-label={effect.name+" looping reference preview"}/>}<span className="nexus-creative-selected"><Check size={13}/></span></span><span className="nexus-asset-favourite" role="button" tabIndex={0} aria-label={"Save "+effect.name+" to favourites"} onClick={e=>{e.stopPropagation();setFavoriteEffects(old=>old.includes(effect.name)?old.filter(x=>x!==effect.name):[...old,effect.name]);}}><Star size={13} fill={favoriteEffects.includes(effect.name)?"currentColor":"none"}/></span></button>)}</div></div></>}
              {activeTool==="transitions" && <><div className="nexus-effect-group nexus-creative-browser"><div className="nexus-creative-section-head"><div><b>Transitions</b><small>Tap a style to apply it to the selected clip.</small></div><span>{NEXUS_TRANSITION_CATALOG.length} styles</span></div><label className="nexus-creative-search"><Search size={16}/><input aria-label="Search transitions" value={effectSearch} onChange={e=>setEffectSearch(e.target.value)} placeholder="Search transitions…"/>{effectSearch&&<button type="button" onClick={()=>setEffectSearch("")}><X size={14}/></button>}</label><div className="nexus-effect-categories nexus-creative-category-strip">{["All","Favorites",...Array.from(new Set(effectItems.map(x=>x.category)))].map(x=><button key={x} className={effectCategory===x?"active":""} onClick={()=>setEffectCategory(x)}>{x}</button>)}</div><div className="nexus-effect-grid nexus-creative-asset-grid">{effectItems.filter(x=>x.kind==="transition"&&(effectCategory==="All"||effectCategory==="Favorites"&&favoriteEffects.includes(x.name)||x.category===effectCategory)&&x.name.toLowerCase().includes(effectSearch.toLowerCase())).map((effect,index)=><button type="button" key={effect.name} className={activeSubtool===effect.name?"active":""} onClick={()=>{setActiveSubtool(effect.name);applyCreativeTransition(effect.name);}}><b>{effect.name}</b><small>{effect.category} · {effect.kind==="overlay"?"ADD LAYER":effect.kind==="transition"?"APPLY":NEXUS_VIDEO_EFFECTS.some(item=>item.name===effect.name)?"READY":"REFERENCE"}</small><span className="nexus-effect-thumb nexus-creative-art" data-visual-effect={effect.name} data-visual-category={effect.category}><i aria-hidden="true">{effect.kind==="transition"?"⇢":effect.kind==="overlay"?"✦":"✧"}</i><img src={creativeReferenceFor(effect.kind,effect.category,index,effect.name)} alt={effect.name+" visual reference"} loading="lazy" onError={event=>{event.currentTarget.style.display="none";}}/>{creativeReferenceVideoFor(effect.kind,effect.category,effect.name)&&<video src={creativeReferenceVideoFor(effect.kind,effect.category,effect.name)} muted loop autoPlay playsInline preload="metadata" aria-label={effect.name+" looping reference preview"}/>}<span className="nexus-creative-selected"><Check size={13}/></span></span><span className="nexus-asset-favourite" role="button" tabIndex={0} aria-label={"Save "+effect.name+" to favourites"} onClick={e=>{e.stopPropagation();setFavoriteEffects(old=>old.includes(effect.name)?old.filter(x=>x!==effect.name):[...old,effect.name]);}}><Star size={13} fill={favoriteEffects.includes(effect.name)?"currentColor":"none"}/></span></button>)}</div></div><div className={"nexus-effect-group nexus-creative-transition-group"}><div className="nexus-creative-section-head"><div><b>Transitions & motion</b><small>Shape how clips enter, leave and move</small></div></div><label>Entrance duration <input type="range" min="0" max="3" step=".05" disabled={!selectedClip} value={selectedClip?.transitionIn ?? 0} onChange={e=>updateSelectedClip({transitionIn:Number(e.target.value)})}/><small>{(selectedClip?.transitionIn ?? 0).toFixed(2)}s</small></label><label>Exit duration <input type="range" min="0" max="3" step=".05" disabled={!selectedClip} value={selectedClip?.transitionOut ?? 0} onChange={e=>updateSelectedClip({transitionOut:Number(e.target.value)})}/><small>{(selectedClip?.transitionOut ?? 0).toFixed(2)}s</small></label><div className="nexus-effect-categories">{[{label:"Fade",value:"fade"},{label:"Zoom",value:"zoom"},{label:"Wipe",value:"wipe"},{label:"Slide",value:"slide"},{label:"Blur",value:"blur"}].map(item=><button key={item.value} disabled={!selectedClip} className={(selectedClip?.transitionStyle||"fade")===item.value?"active":""} onClick={()=>updateSelectedClip({transitionStyle:item.value as "fade"|"zoom"|"wipe"|"slide"|"blur"})}>{item.label}</button>)}</div><div className="nexus-speed-presets"><button disabled={!selectedClip} onClick={()=>updateSelectedClip({transitionIn:.5,transitionOut:.5,transitionStyle:"fade"})}>Soft crossfade</button><button disabled={!selectedClip} onClick={()=>updateSelectedClip({transitionIn:.7,transitionOut:0,transitionStyle:"zoom"})}>Zoom entrance</button><button disabled={!selectedClip} onClick={()=>updateSelectedClip({transitionIn:0,transitionOut:.7,transitionStyle:"slide"})}>Slide exit</button><button disabled={!selectedClip} onClick={()=>updateSelectedClip({transitionIn:0,transitionOut:0})}>Clear transitions</button></div><div className="nexus-speed-presets"><button disabled={!selectedClip} onClick={()=>applyMotionPreset("push-in")}>Smooth push-in</button><button disabled={!selectedClip} onClick={()=>applyMotionPreset("pan")}>Pan left to right</button><button disabled={!selectedClip} onClick={()=>applyMotionPreset("fade-zoom")}>Fade + zoom</button><button disabled={!selectedClip} onClick={addKeyframeAtPlayhead}>＋ Set keyframe here</button></div></div></>}
              {activeTool==="motion" && <><div className="nexus-effect-group nexus-animation-workspace"><div className="nexus-creative-section-head"><div><b>Animation</b><small>Choose how the selected clip enters, exits or moves throughout</small></div><span>{selectedClip?.keyframes?.length??0} keyframes</span></div><div className="nexus-animation-mode-tabs">{(["In","Out","Combo"] as const).map(mode=><button type="button" key={mode} className={clipAnimationMode===mode?"active":""} onClick={()=>setClipAnimationMode(mode)}>{mode}</button>)}</div><div className="nexus-animation-preset-grid">{(["Fade","Zoom","Slide"] as const).map(style=><button type="button" key={style} disabled={!selectedClip} onClick={()=>applyClipAnimation(clipAnimationMode,style)}><span>{style==="Fade"?"◒":style==="Zoom"?"⤢":"⇢"}</span><b>{style}</b><small>Apply {clipAnimationMode.toLowerCase()}</small></button>)}</div><div className="nexus-speed-presets"><button disabled={!selectedClip} onClick={()=>applyMotionPreset("push-in")}>Smooth push-in</button><button disabled={!selectedClip} onClick={()=>applyMotionPreset("pan")}>Pan left to right</button><button disabled={!selectedClip} onClick={()=>applyMotionPreset("fade-zoom")}>Fade + zoom</button></div><small>Animations are stored as editable motion keyframes on the selected clip.</small></div></>}
              {activeTool==="filters" && <><div className="nexus-effect-group nexus-creative-browser nexus-capcut-filters-browser"><div className="nexus-creative-section-head"><div><b>Filters</b><small>Choose a filter to preview it on your clip</small></div><button type="button" className="nexus-creative-done" onClick={()=>{setActiveTool("closed");setActiveSubtool("");setTimelineCollapsed(false);}}>Done ×</button></div><div className="nexus-creative-reference-note"><span>FILTER PREVIEWS</span><small>Each filter has its own reference image; supported short clips loop silently in the card. Your footage stays in the main preview.</small></div><label className="nexus-creative-search"><Search size={16}/><input aria-label="Search filters" value={effectSearch} onChange={e=>setEffectSearch(e.target.value)} placeholder="Search cinematic, film, portrait…"/>{effectSearch&&<button type="button" onClick={()=>setEffectSearch("")}><X size={14}/></button>}</label><div className="nexus-effect-categories nexus-creative-category-strip">{["All","Favorites",...Array.from(new Set(filterItems.map(item=>item.category)))].map(category=><button key={category} className={filterCategory===category?"active":""} onClick={()=>setFilterCategory(category)}>{category}</button>)}</div><label className="nexus-creative-intensity"><span>Intensity</span><b>{Math.round((selectedClip||previewClip)?.saturation??100)}%</b><input aria-label="Filter intensity" type="range" min="0" max="100" value={(selectedClip||previewClip)?.saturation??100} disabled={!selectedClip&&!previewClip} onChange={e=>(selectedClip||previewClip)&&updateSelectedClip({saturation:Number(e.target.value)})}/></label><div className="nexus-filter-carousel nexus-creative-asset-grid">{filterItems.filter(item=>(filterCategory==="All"||filterCategory==="Favorites"&&favoriteFilters.includes(item.name)||item.category===filterCategory)&&item.name.toLowerCase().includes(effectSearch.toLowerCase())).map((item,index)=><button type="button" key={item.name} className={"nexus-filter-card"+((selectedClip||previewClip)?.filter===item.name||activeSubtool===item.name?" active":"")} onClick={()=>{setActiveSubtool(item.name);if(selectedClip||previewClip)updateSelectedClip({filter:item.name});else setStatus("Add a video or image clip to the timeline to apply "+item.name+".");}}><b>{item.name}</b><small>{item.category}</small><span className="nexus-effect-thumb nexus-creative-art" style={{filter:item.css}}><img src={creativeFilterReferenceFor(item.category,creativeStableIndex(item.name,Math.max(1,(creativeReferenceImages["filter:"+item.category]||[]).length)),item.name)} alt={item.name+" filter preview"} loading="lazy"/>{creativeReferenceVideoFor("filter",item.category,item.name)&&<video src={creativeReferenceVideoFor("filter",item.category,item.name)} muted loop autoPlay playsInline preload="metadata" aria-label={item.name+" looping preview"}/>}<span className="nexus-creative-selected"><Check size={13}/></span></span><span className="nexus-asset-favourite" role="button" tabIndex={0} aria-label={"Save "+item.name+" to favourites"} onClick={e=>{e.stopPropagation();setFavoriteFilters(old=>old.includes(item.name)?old.filter(x=>x!==item.name):[...old,item.name]);}}><Star size={13} fill={favoriteFilters.includes(item.name)?"currentColor":"none"}/></span></button>)}</div><small>{selectedClip?"Filter preview updates immediately. Tap Done to finish.":"Select a video or image clip on the timeline to browse filters."}</small></div></>}
              {activeTool==="adjust" && <><div className="nexus-adjust-active-control"><div className="nexus-adjust-value-head"><div><small>ADJUSTMENT</small><b>{({brightness:"Brightness",contrast:"Contrast",saturation:"Saturation",exposure:"Exposure",temperature:"Temperature",highlights:"Highlights",shadows:"Shadows"} as Record<string,string>)[activeAdjustKey]}</b></div><strong>{selectedClip?.[activeAdjustKey]??(activeAdjustKey==="brightness"||activeAdjustKey==="contrast"||activeAdjustKey==="saturation"?100:0)}</strong></div><input aria-label={"Adjust "+activeAdjustKey} type="range" min={activeAdjustKey==="exposure"?-2:activeAdjustKey==="brightness"||activeAdjustKey==="contrast"||activeAdjustKey==="saturation"?0:-100} max={activeAdjustKey==="exposure"?2:activeAdjustKey==="brightness"||activeAdjustKey==="contrast"||activeAdjustKey==="saturation"?200:100} step={activeAdjustKey==="exposure"?.1:1} value={selectedClip?.[activeAdjustKey]??(activeAdjustKey==="brightness"||activeAdjustKey==="contrast"||activeAdjustKey==="saturation"?100:0)} disabled={!selectedClip} onChange={e=>updateSelectedClip({[activeAdjustKey]:Number(e.target.value)} as Partial<TimelineClip>)}/><div className="nexus-adjust-quick-actions"><button type="button" disabled={!selectedClip} onClick={()=>updateSelectedClip({[activeAdjustKey]:activeAdjustKey==="brightness"||activeAdjustKey==="contrast"||activeAdjustKey==="saturation"?100:0} as Partial<TimelineClip>)}>Reset</button><button type="button" disabled={!selectedClip} onClick={()=>{if(!selectedClip)return;const value=selectedClip[activeAdjustKey]??(activeAdjustKey==="brightness"||activeAdjustKey==="contrast"||activeAdjustKey==="saturation"?100:0);applyClipChange(clips.map(clip=>({...clip,[activeAdjustKey]:value})), "Applied "+activeAdjustKey+" to all clips");}}>Apply to all</button></div></div><div className="nexus-adjust-icon-strip">{[{key:"brightness",label:"Brightness",icon:"☼"},{key:"contrast",label:"Contrast",icon:"◐"},{key:"saturation",label:"Saturation",icon:"◉"},{key:"exposure",label:"Exposure",icon:"☀"},{key:"temperature",label:"Temp",icon:"♨"},{key:"highlights",label:"Highlights",icon:"✧"},{key:"shadows",label:"Shadows",icon:"◒"}].map(item=><button type="button" key={item.key} className={activeAdjustKey===item.key?"active":""} onClick={()=>setActiveAdjustKey(item.key as typeof activeAdjustKey)}><span>{item.icon}</span><small>{item.label}</small></button>)}</div></>}
              {activeTool==="media" && <><button onClick={()=>setShowAttachmentPicker(true)}>＋ Add media</button><button onClick={()=>setEditorView("import")}>Media library</button></>}
              {activeTool==="stickers" && <><div className="nexus-sticker-tabs">{["Search","Trending","All","Emoji","Creator","Shapes","Nature","Celebration","Social"].map(tab=><button type="button" key={tab} className={stickerCategory===tab?"active":""} onClick={()=>setStickerCategory(tab)}>{tab}</button>)}</div>{stickerCategory==="Search" && <input className="nexus-sticker-search" aria-label="Search stickers" placeholder="Search stickers and graphics…" value={stickerSearch} onChange={e=>setStickerSearch(e.target.value)}/>}<div className="nexus-sticker-library">{STICKER_GROUPS.filter(group=>stickerCategory==="Search"?group.items.some(item=>`${item.label} ${item.keywords} ${group.name}`.toLowerCase().includes(stickerSearch.trim().toLowerCase()))||!stickerSearch.trim():stickerCategory==="Trending"?["Celebration","Nature"].includes(group.name):stickerCategory==="All"?true:group.name===stickerCategory).map(group=><section className="nexus-sticker-group" key={group.name}><b>{group.name}</b><div className="nexus-sticker-row">{group.items.filter(item=>stickerCategory!=="Search"||!stickerSearch.trim()||`${item.label} ${item.keywords} ${group.name}`.toLowerCase().includes(stickerSearch.trim().toLowerCase())).map(item=><button type="button" key={item.label} aria-label={"Add sticker "+item.label} title={item.label} onClick={()=>addVectorSticker(item.label,group.name,item.keywords,item.icon)}><span className="nexus-sticker-glyph" aria-hidden="true">{item.icon}</span><small>{item.label}</small></button>)}</div></section>)}</div><button className="nexus-sticker-import" type="button" onClick={()=>setShowAttachmentPicker(true)}>＋ Import sticker</button></>}
              {activeTool==="background" && <><div className="nexus-effect-library-head"><div><b>Background studio</b><small>Remove, erase, replace or create a new backdrop</small></div><span>LOCAL TOOLS</span></div><section className="nexus-effect-group nexus-live-studio-section"><LiveCameraStudio onRecorded={(file, duration)=>{const item:MediaAsset={id:uid(),name:file.name,kind:"video",duration,mimeType:file.type,file,objectUrl:URL.createObjectURL(file)};setAssets(old=>[...old,item]);add(item);setStatus("Live camera recording added to the timeline.");}}/></section><section className="nexus-effect-group nexus-post-live-cleanup"><LiveFootageCleanupStudio file={assets.find(item => item.id === selectedClip?.assetId && item.kind === "video")?.file} onApply={applyLiveCleanupResult} disabled={!selectedClip || !assets.some(item => item.id === selectedClip.assetId && item.kind === "video")}/></section><section className="nexus-effect-group"><b>AI Background Remover</b><p>Automatically separates the main subject from a still photo. Runs on this device after the model downloads once; the first run may take time and use extra memory.</p><button disabled={backgroundBusy} onClick={()=>void processSelectedStill("remove-background")}>{backgroundBusy?"Processing…":"✦ Remove photo background"}</button>{backgroundProgress&&<small>{backgroundProgress}</small>}</section><section className="nexus-effect-group"><b>Colour Eraser</b><p>Make a selected colour transparent in an image. For green-screen or blue-screen video, use Chroma Key in the Overlay tool.</p><label>Colour to erase <input type="color" value={eraserColor} onChange={e=>setEraserColor(e.target.value)}/></label><label>Colour tolerance <input type="range" min="0" max="220" value={eraserTolerance} onChange={e=>setEraserTolerance(Number(e.target.value))}/><small>{eraserTolerance}</small></label><label>Edge softness <input type="range" min="1" max="100" value={eraserSoftness} onChange={e=>setEraserSoftness(Number(e.target.value))}/><small>{eraserSoftness}</small></label><button disabled={backgroundBusy} onClick={()=>void processSelectedStill("colour-erase")}>Erase selected colour</button></section><section className="nexus-effect-group"><ObjectEraserStudio file={assets.find(item => item.id === (selectedImageLayer ? imageLayers.find(layer => layer.id === selectedImageLayer)?.assetId : selectedClip?.assetId))?.file} onApply={applyObjectEraserResult} disabled={backgroundBusy}/></section><section className="nexus-effect-group"><VideoObjectEraserStudio file={assets.find(item=>item.id===selectedClip?.assetId && item.kind==="video")?.file} onApply={applyVideoObjectEraserResult} disabled={backgroundBusy}/></section><section className="nexus-effect-group"><b>Background changer · 12 editable presets</b><div className="nexus-background-grid">{[{name:"Aurora Orchid",css:"linear-gradient(135deg,#24112d,#713b79,#c17ccb)"},{name:"Golden Hour",css:"linear-gradient(135deg,#3b2415,#b66b32,#f2c879)"},{name:"Sakura",css:"linear-gradient(135deg,#4b1837,#c85c91,#f5c4dc)"},{name:"Ocean Glass",css:"linear-gradient(135deg,#092f46,#147b89,#8bd5d0)"},{name:"Jade Garden",css:"linear-gradient(135deg,#103b2e,#28765b,#b5d9a7)"},{name:"Lavender Mist",css:"linear-gradient(135deg,#28223e,#75638f,#d2c6e7)"},{name:"Ruby Noir",css:"linear-gradient(135deg,#240f1c,#7b2549,#d45c7d)"},{name:"Copper Flame",css:"linear-gradient(135deg,#321b18,#a14d35,#e9a16b)"},{name:"Midnight",css:"linear-gradient(135deg,#090d20,#273b68,#6a76a7)"},{name:"Mint Crystal",css:"linear-gradient(135deg,#123b3a,#3d9c8a,#b5e6d5)"},{name:"Sunset",css:"linear-gradient(135deg,#53223e,#c44d54,#f6b45f)"},{name:"Pearl",css:"linear-gradient(135deg,#a6a2a0,#eee5dc,#fffaf0)"}].map(item=><button key={item.name} onClick={()=>void addBackgroundPreset(item.name,item.css)}><span style={{background:item.css}}/><b>{item.name}</b></button>)}</div><button onClick={()=>setShowAttachmentPicker(true)}>＋ Use my own background photo</button><small>Background presets are created as full-frame image layers beneath timeline footage. Place a transparent PNG subject above them.</small></section><button onClick={()=>{if(selectedTextLayer)updateSelectedText({backgroundColor:"transparent"});setStatus("Selected text panel background cleared.");}}>Clear selected text panel</button></>}
              {activeTool==="live-camera" && <LiveCameraStudio onRecorded={(file, seconds)=>{const objectUrl=URL.createObjectURL(file);const created:MediaAsset={id:uid(),name:file.name,kind:"video",duration:seconds,mimeType:file.type,file,objectUrl,source:{type:"generated",pageUrl:"nexus-live-camera:",creator:"NEXUS Live Camera Studio"}};setAssets(old=>[...old,created]);add(created);setStatus("Processed live-camera recording added to the timeline.");}}/>}
              {activeTool==="ratio" && <>{["9:16","16:9","1:1","4:5","3:4"].map(x=><button key={x} className={aspectRatio===x?"active":""} onClick={()=>setAspectRatio(x)}>{x}</button>)}</>}
              </div>
            </div>, document.body)}
            {activeTool==="text" && <div className="nexus-context-controls"><input aria-label="Edit text" value={overlayText} onChange={e=>{setOverlayText(e.target.value);updateSelectedText({text:e.target.value});}} placeholder="Type text"/><select aria-label="Font" value={textFont} onChange={e=>{setTextFont(e.target.value);updateSelectedText({fontFamily:e.target.value});}}><option>Arial</option><option>Georgia</option><option>Impact</option><option>Courier New</option></select><label>Size <input type="range" min="12" max="72" value={textSize} onChange={e=>{setTextSize(Number(e.target.value));updateSelectedText({fontSize:Number(e.target.value)});}}/></label><input aria-label="Text colour" type="color" value={textColor} onChange={e=>{setTextColor(e.target.value);updateSelectedText({color:e.target.value});}}/><label>Animation <select value={textLayers.find(l=>l.id===selectedTextLayer)?.animation || "none"} disabled={!selectedTextLayer} onChange={e=>updateSelectedText({animation:e.target.value as "none"|"fade"|"pop"})}><option value="none">None</option><option value="fade">Fade</option><option value="pop">Pop</option></select></label><label>Alignment <select value={textLayers.find(l=>l.id===selectedTextLayer)?.align || "center"} disabled={!selectedTextLayer} onChange={e=>updateSelectedText({align:e.target.value as "left"|"center"|"right"})}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label><label>Text blend <select disabled={!selectedTextLayer} value={textLayers.find(l=>l.id===selectedTextLayer)?.blendMode||"normal"} onChange={e=>updateSelectedText({blendMode:e.target.value as TimelineTextLayer["blendMode"]})}><option value="normal">Normal</option><option value="multiply">Multiply</option><option value="screen">Screen</option><option value="overlay">Overlay</option><option value="darken">Darken</option><option value="lighten">Lighten</option><option value="soft-light">Soft light</option><option value="hard-light">Hard light</option></select></label><button onClick={()=>addTextLayer()}><Plus size={14}/> Add timed text</button>{selectedTextLayer && <><label>Opacity <input type="range" min="0" max="1" step=".05" value={textLayers.find(l=>l.id===selectedTextLayer)?.opacity ?? 1} onChange={e=>updateSelectedText({opacity:Number(e.target.value)})}/></label><label>Rotation <input type="range" min="-180" max="180" value={textLayers.find(l=>l.id===selectedTextLayer)?.rotation ?? 0} onChange={e=>updateSelectedText({rotation:Number(e.target.value)})}/></label><label>Background <input type="color" value={textLayers.find(l=>l.id===selectedTextLayer)?.backgroundColor==="transparent"?"#000000":textLayers.find(l=>l.id===selectedTextLayer)?.backgroundColor || "#000000"} onChange={e=>updateSelectedText({backgroundColor:e.target.value})}/></label><label>Horizontal position <input type="range" min="0" max="100" value={textLayers.find(l=>l.id===selectedTextLayer)?.x ?? 50} onChange={e=>updateSelectedText({x:Number(e.target.value)})}/></label><label>Vertical position <input type="range" min="0" max="100" value={textLayers.find(l=>l.id===selectedTextLayer)?.y ?? 50} onChange={e=>updateSelectedText({y:Number(e.target.value)})}/></label><button disabled={!!textLayers.find(l=>l.id===selectedTextLayer)?.locked} onClick={()=>setSelectedTextLayerStackPosition("back")}>Send behind all overlays</button><button disabled={!!textLayers.find(l=>l.id===selectedTextLayer)?.locked} onClick={()=>setSelectedTextLayerStackPosition("front")}>Bring above all overlays</button></>}{selectedTextLayer&&<><label>Start time <input type="number" min="0" max="600" step=".1" value={textLayers.find(layer=>layer.id===selectedTextLayer)?.start??0} onChange={e=>updateSelectedText({start:Math.max(0,Math.min(600,Number(e.target.value)||0))})}/></label><label>Duration <input type="number" min=".1" max="600" step=".1" value={textLayers.find(layer=>layer.id===selectedTextLayer)?.duration||5} onChange={e=>updateSelectedText({duration:Math.max(.1,Math.min(600,Number(e.target.value)||.1))})}/></label><div className="nexus-effect-categories"><button disabled={textLayers.find(layer=>layer.id===selectedTextLayer)?.locked||overlayStackPosition(selectedTextLayer).index<=0} onClick={()=>reorderSelectedText(-1)} title="Move one step behind">Send backward</button><button disabled={textLayers.find(layer=>layer.id===selectedTextLayer)?.locked||overlayStackPosition(selectedTextLayer).index<0||overlayStackPosition(selectedTextLayer).index>=overlayStackPosition(selectedTextLayer).count-1} onClick={()=>reorderSelectedText(1)} title="Move one step ahead">Bring forward</button><button disabled={textLayers.find(layer=>layer.id===selectedTextLayer)?.locked||overlayStackPosition(selectedTextLayer).index<=0} onClick={()=>setSelectedTextLayerStackPosition("back")} title="Place behind every text layer">Send to back</button><button disabled={textLayers.find(layer=>layer.id===selectedTextLayer)?.locked||overlayStackPosition(selectedTextLayer).index>=overlayStackPosition(selectedTextLayer).count-1} onClick={()=>setSelectedTextLayerStackPosition("front")} title="Place above every text layer">Bring to front</button><button onClick={toggleSelectedTextVisibility}>{textLayers.find(layer=>layer.id===selectedTextLayer)?.visible===false?"Show layer":"Hide layer"}</button><button onClick={duplicateSelectedTextLayer}>Duplicate</button><button onClick={()=>{recordProjectHistory();setTextLayers(old=>old.filter(layer=>layer.id!==selectedTextLayer));setSelectedTextLayer(null);setStatus("Text layer deleted. Use Undo to restore it.");}}>Delete layer</button></div></>}</div>}
            {activeTool==="overlay" && <div className="nexus-context-controls">
              {selectedImageLayer ? <div className="nexus-effect-group">
                <b>Image overlay · {imageLayers.find(layer=>layer.id===selectedImageLayer)?.locked?"Locked":"Editable"}</b>
                <p>Adjust the selected image, graphic or sticker layer directly on the preview and timeline.</p>
                <label>Blend mode <select value={imageLayers.find(layer=>layer.id===selectedImageLayer)?.blendMode||"normal"} onChange={e=>updateSelectedImageLayer({blendMode:e.target.value as TimelineImageLayer["blendMode"]})}><option value="normal">Normal</option><option value="multiply">Multiply</option><option value="screen">Screen</option><option value="overlay">Overlay</option><option value="darken">Darken</option><option value="lighten">Lighten</option><option value="soft-light">Soft light</option><option value="hard-light">Hard light</option></select></label>
                <label>Opacity · {Math.round((imageLayers.find(layer=>layer.id===selectedImageLayer)?.opacity??1)*100)}% <input type="range" min="0" max="1" step=".01" value={imageLayers.find(layer=>layer.id===selectedImageLayer)?.opacity??1} onChange={e=>updateSelectedImageLayer({opacity:Number(e.target.value)})}/></label>
                <label>Scale · {Math.round((imageLayers.find(layer=>layer.id===selectedImageLayer)?.scale??1)*100)}% <input type="range" min=".2" max="3" step=".01" value={imageLayers.find(layer=>layer.id===selectedImageLayer)?.scale??1} onChange={e=>updateSelectedImageLayer({scale:Number(e.target.value)})}/></label>
                <label>Horizontal position <input type="range" min="0" max="100" value={imageLayers.find(layer=>layer.id===selectedImageLayer)?.x??50} onChange={e=>updateSelectedImageLayer({x:Number(e.target.value)})}/></label>
                <label>Vertical position <input type="range" min="0" max="100" value={imageLayers.find(layer=>layer.id===selectedImageLayer)?.y??50} onChange={e=>updateSelectedImageLayer({y:Number(e.target.value)})}/></label>
                <label>Rotation <input type="range" min="-180" max="180" value={imageLayers.find(layer=>layer.id===selectedImageLayer)?.rotation??0} onChange={e=>updateSelectedImageLayer({rotation:Number(e.target.value)})}/></label>
                <label>Blend / fit <select value={imageLayers.find(layer=>layer.id===selectedImageLayer)?.fit||"contain"} onChange={e=>updateSelectedImageLayer({fit:e.target.value as "contain"|"cover"})}><option value="contain">Contained overlay</option><option value="cover">Full-frame background</option></select></label>
                <label>Mask shape <select disabled={imageLayers.find(layer=>layer.id===selectedImageLayer)?.fit==="cover"} value={imageLayers.find(layer=>layer.id===selectedImageLayer)?.maskShape||"none"} onChange={e=>updateSelectedImageLayer({maskShape:e.target.value as TimelineImageLayer["maskShape"]})}><option value="none">No mask</option><option value="circle">Circle</option><option value="rounded">Rounded rectangle</option><option value="horizontal">Horizontal band</option><option value="vertical">Vertical band</option><option value="diamond">Diamond</option><option value="hexagon">Hexagon</option><option value="star">Star</option></select></label>
                {imageLayers.find(layer=>layer.id===selectedImageLayer)?.maskShape==="rounded" && <label>Corner roundness · {imageLayers.find(layer=>layer.id===selectedImageLayer)?.maskRadius??12}% <input type="range" min="0" max="50" value={imageLayers.find(layer=>layer.id===selectedImageLayer)?.maskRadius??12} onChange={e=>updateSelectedImageLayer({maskRadius:Number(e.target.value)})}/></label>}
                <label>Start time <input type="number" min="0" max="600" step=".1" value={imageLayers.find(layer=>layer.id===selectedImageLayer)?.start??0} onChange={e=>updateSelectedImageLayer({start:Math.max(0,Math.min(600,Number(e.target.value)||0))})}/></label>
                <label>Duration <input type="number" min=".5" max="600" step=".5" value={imageLayers.find(layer=>layer.id===selectedImageLayer)?.duration??5} onChange={e=>updateSelectedImageLayer({duration:Math.max(.5,Math.min(600,Number(e.target.value)||.5))})}/></label>
                <div className="nexus-effect-categories">
                  <button onClick={()=>setSelectedImageLayerStackPosition("back")}>Send backward</button>
                  <button onClick={()=>setSelectedImageLayerStackPosition("front")}>Bring forward</button>
                  <button onClick={()=>updateSelectedImageLayer({visible:!(imageLayers.find(layer=>layer.id===selectedImageLayer)?.visible??true)})}>{imageLayers.find(layer=>layer.id===selectedImageLayer)?.visible===false?"Show layer":"Hide layer"}</button>
                  <button onClick={()=>updateSelectedImageLayer({locked:!imageLayers.find(layer=>layer.id===selectedImageLayer)?.locked})}>{imageLayers.find(layer=>layer.id===selectedImageLayer)?.locked?"Unlock":"Lock"} layer</button>
                </div>
                <button onClick={()=>{recordProjectHistory();setImageLayers(old=>old.filter(layer=>layer.id!==selectedImageLayer));setSelectedImageLayer(null);setStatus("Overlay image removed. Undo is available.");}}>Remove overlay</button>
                <small>Changes update the preview and are included in the project export.</small>
              </div> : selectedTextLayer ? <div className="nexus-effect-group">
                <b>Text overlay controls</b>
                <p>Adjust the selected text layer without leaving the overlay workspace.</p>
                <label>Opacity <input type="range" min="0" max="1" step=".01" value={textLayers.find(layer=>layer.id===selectedTextLayer)?.opacity??1} onChange={e=>updateSelectedText({opacity:Number(e.target.value)})}/></label>
                <label>Horizontal position <input type="range" min="0" max="100" value={textLayers.find(layer=>layer.id===selectedTextLayer)?.x??50} onChange={e=>updateSelectedText({x:Number(e.target.value)})}/></label>
                <label>Vertical position <input type="range" min="0" max="100" value={textLayers.find(layer=>layer.id===selectedTextLayer)?.y??50} onChange={e=>updateSelectedText({y:Number(e.target.value)})}/></label>
                <label>Rotation <input type="range" min="-180" max="180" value={textLayers.find(layer=>layer.id===selectedTextLayer)?.rotation??0} onChange={e=>updateSelectedText({rotation:Number(e.target.value)})}/></label>
                <label>Blend mode <select value={textLayers.find(layer=>layer.id===selectedTextLayer)?.blendMode||"normal"} onChange={e=>updateSelectedText({blendMode:e.target.value as TimelineTextLayer["blendMode"]})}><option value="normal">Normal</option><option value="multiply">Multiply</option><option value="screen">Screen</option><option value="overlay">Overlay</option><option value="darken">Darken</option><option value="lighten">Lighten</option><option value="soft-light">Soft light</option><option value="hard-light">Hard light</option></select></label>
                <label>Start time <input type="number" min="0" max="600" step=".1" value={textLayers.find(layer=>layer.id===selectedTextLayer)?.start??0} onChange={e=>updateSelectedText({start:Math.max(0,Math.min(600,Number(e.target.value)||0))})}/></label>
                <label>Duration <input type="number" min=".1" max="600" step=".1" value={textLayers.find(layer=>layer.id===selectedTextLayer)?.duration??5} onChange={e=>updateSelectedText({duration:Math.max(.1,Math.min(600,Number(e.target.value)||.1))})}/></label>
                <div className="nexus-effect-categories">
                  <button onClick={()=>setSelectedTextLayerStackPosition("back")}>Send backward</button>
                  <button onClick={()=>setSelectedTextLayerStackPosition("front")}>Bring forward</button>
                  <button onClick={toggleSelectedTextVisibility}>{textLayers.find(layer=>layer.id===selectedTextLayer)?.visible===false?"Show layer":"Hide layer"}</button>
                  <button onClick={duplicateSelectedTextLayer}>Duplicate</button>
                  <button onClick={()=>{recordProjectHistory();setTextLayers(old=>old.filter(layer=>layer.id!==selectedTextLayer));setSelectedTextLayer(null);setStatus("Text overlay removed. Undo is available.");}}>Remove</button>
                </div>
              </div> : selectedClip ? <><div className="nexus-effect-group"><b>Chroma Key · Green / blue screen</b><p>Remove a chosen screen colour from the selected video or image clip. The keyed area becomes transparent so the background layer beneath it shows through.</p><button disabled={!selectedClip || !asset || asset.kind==="audio"} className={selectedClip?.chromaKeyEnabled?"active":""} onClick={()=>{if(selectedClip)updateSelectedClip({chromaKeyEnabled:!selectedClip.chromaKeyEnabled,chromaKeyColor:selectedClip.chromaKeyColor||"#00ff00",chromaKeyTolerance:selectedClip.chromaKeyTolerance??70,chromaKeySoftness:selectedClip.chromaKeySoftness??28,chromaKeySpill:selectedClip.chromaKeySpill??45});}}>{selectedClip?.chromaKeyEnabled?"Turn Chroma Key off":"Enable Chroma Key"}</button><label>Key colour <input type="color" disabled={!selectedClip} value={selectedClip?.chromaKeyColor||"#00ff00"} onChange={e=>selectedClip&&updateSelectedClip({chromaKeyColor:e.target.value})}/></label><label>Tolerance <input type="range" min="8" max="180" value={selectedClip?.chromaKeyTolerance??70} disabled={!selectedClip} onChange={e=>selectedClip&&updateSelectedClip({chromaKeyTolerance:Number(e.target.value)})}/><small>{selectedClip?.chromaKeyTolerance??70}</small></label><label>Edge softness <input type="range" min="0" max="100" value={selectedClip?.chromaKeySoftness??28} disabled={!selectedClip} onChange={e=>selectedClip&&updateSelectedClip({chromaKeySoftness:Number(e.target.value)})}/><small>{selectedClip?.chromaKeySoftness??28}</small></label><label>Spill suppression <input type="range" min="0" max="100" value={selectedClip?.chromaKeySpill??45} disabled={!selectedClip} onChange={e=>selectedClip&&updateSelectedClip({chromaKeySpill:Number(e.target.value)})}/><small>{selectedClip?.chromaKeySpill??45}</small></label><small>Chroma Key is applied to the preview and export compositor. For ordinary photos without a solid screen colour, use AI Background Remover.</small></div><div className="nexus-effect-group"><b>Layer compositing</b><p>Blend the selected visual clip with the layers underneath it in the exported composition.</p><label>Blend mode <select disabled={!selectedClip} value={selectedClip?.blendMode || "normal"} onChange={e=>updateSelectedClip({blendMode:e.target.value as "normal"|"multiply"|"screen"|"overlay"|"darken"|"lighten"|"soft-light"|"hard-light"})}><option value="normal">Normal</option><option value="multiply">Multiply · darken</option><option value="screen">Screen · lighten</option><option value="overlay">Overlay · contrast</option><option value="darken">Darken</option><option value="lighten">Lighten</option><option value="soft-light">Soft light</option><option value="hard-light">Hard light</option></select></label><label>Mask shape <select disabled={!selectedClip} value={selectedClip?.maskShape || "none"} onChange={e=>updateSelectedClip({maskShape:e.target.value as "none"|"circle"|"rounded"|"horizontal"|"vertical"})}><option value="none">No mask</option><option value="circle">Circle</option><option value="rounded">Rounded rectangle</option><option value="horizontal">Horizontal band</option><option value="vertical">Vertical band</option><option value="diamond">Diamond</option><option value="hexagon">Hexagon</option><option value="star">Star</option></select></label>{selectedClip?.maskShape==="rounded" && <label>Corner roundness <input type="range" min="0" max="50" value={selectedClip?.maskRadius ?? 12} onChange={e=>updateSelectedClip({maskRadius:Number(e.target.value)})}/><small>{selectedClip?.maskRadius ?? 12}% radius</small></label>}<div className="nexus-effect-group"><b>Transform tools</b><div className="nexus-effect-categories"><button disabled={!selectedClip} className={selectedClip?.flipHorizontal?"active":""} onClick={()=>updateSelectedClip({flipHorizontal:!selectedClip?.flipHorizontal})}>Flip horizontal</button><button disabled={!selectedClip} className={selectedClip?.flipVertical?"active":""} onClick={()=>updateSelectedClip({flipVertical:!selectedClip?.flipVertical})}>Flip vertical</button><button disabled={!selectedClip} onClick={()=>updateSelectedClip({rotation:(selectedClip?.rotation??0)-90})}>Rotate −90°</button><button disabled={!selectedClip} onClick={()=>updateSelectedClip({rotation:(selectedClip?.rotation??0)+90})}>Rotate +90°</button></div><small>Mirroring and rotation are applied in preview and export.</small></div><label>Layer opacity <input type="range" min="0" max="1" step=".05" disabled={!selectedClip} value={selectedClip?.opacity ?? 1} onChange={e=>updateSelectedClip({opacity:Number(e.target.value)})}/><small>{Math.round((selectedClip?.opacity ?? 1)*100)}%</small></label><label>Layer scale <input type="range" min="25" max="250" disabled={!selectedClip} value={selectedClip?.zoom ?? 100} onChange={e=>updateSelectedClip({zoom:Number(e.target.value)})}/></label><label>Horizontal position <input type="range" min="-50" max="50" disabled={!selectedClip} value={selectedClip?.offsetX ?? 0} onChange={e=>updateSelectedClip({offsetX:Number(e.target.value)})}/></label><label>Vertical position <input type="range" min="-50" max="50" disabled={!selectedClip} value={selectedClip?.offsetY ?? 0} onChange={e=>updateSelectedClip({offsetY:Number(e.target.value)})}/></label><label>Rotation <input type="range" min="-180" max="180" disabled={!selectedClip} value={selectedClip?.rotation ?? 0} onChange={e=>updateSelectedClip({rotation:Number(e.target.value)})}/></label><button disabled={!selectedClip} onClick={()=>updateSelectedClip({blendMode:"normal",maskShape:"none",opacity:1,zoom:100,offsetX:0,offsetY:0,rotation:0})}>Reset layer</button><small>Blend modes are applied by the export compositor. The single-clip preview does not yet show the full multi-layer blend result.</small></div></> : <div className="nexus-effect-group"><b>Overlay controls</b><p>Select an overlay, text layer or video clip on the timeline to edit it here.</p><button onClick={()=>{setMediaImportTarget("overlay");setShowAttachmentPicker(true);}}>＋ Add overlay media</button></div>}
            </div>}{activeTool==="adjust" && <div className="nexus-context-controls"><div className="nexus-effect-group"><b>Professional colour grading</b><label>Exposure <input type="range" min="-2" max="2" step=".05" value={selectedClip?.exposure ?? 0} disabled={!selectedClip} onChange={e=>updateSelectedClip({exposure:Number(e.target.value)})}/><small>{(selectedClip?.exposure ?? 0).toFixed(2)} EV</small></label><label>Temperature <input type="range" min="-100" max="100" value={selectedClip?.temperature ?? 0} disabled={!selectedClip} onChange={e=>updateSelectedClip({temperature:Number(e.target.value)})}/><small>{(selectedClip?.temperature ?? 0)<0?"Cooler":(selectedClip?.temperature ?? 0)>0?"Warmer":"Neutral"}</small></label><label>Tint <input type="range" min="-100" max="100" value={selectedClip?.tint ?? 0} disabled={!selectedClip} onChange={e=>updateSelectedClip({tint:Number(e.target.value)})}/><small>{(selectedClip?.tint ?? 0)<0?"Green shift":(selectedClip?.tint ?? 0)>0?"Magenta shift":"Neutral"}</small></label><label>Highlights <input type="range" min="-100" max="100" value={selectedClip?.highlights ?? 0} disabled={!selectedClip} onChange={e=>updateSelectedClip({highlights:Number(e.target.value)})}/></label><label>Shadows <input type="range" min="-100" max="100" value={selectedClip?.shadows ?? 0} disabled={!selectedClip} onChange={e=>updateSelectedClip({shadows:Number(e.target.value)})}/></label><label>Vignette <input type="range" min="0" max="100" value={selectedClip?.vignette ?? 0} disabled={!selectedClip} onChange={e=>updateSelectedClip({vignette:Number(e.target.value)})}/><small>{selectedClip?.vignette ?? 0}% edge darkening</small></label><div className="nexus-speed-presets"><button disabled={!selectedClip} onClick={()=>updateSelectedClip({exposure:0,temperature:0,tint:0,highlights:0,shadows:0,vignette:0})}>Neutral</button><button disabled={!selectedClip} onClick={()=>updateSelectedClip({exposure:.25,temperature:28,tint:5,highlights:-15,shadows:18,vignette:18})}>Warm cinematic</button><button disabled={!selectedClip} onClick={()=>updateSelectedClip({exposure:.15,temperature:-28,tint:-5,highlights:-10,shadows:12,vignette:8})}>Cool clean</button><button disabled={!selectedClip} onClick={()=>updateSelectedClip({exposure:-.25,temperature:8,tint:8,highlights:-30,shadows:-12,vignette:42})}>Moody</button></div><small>Colour adjustments are applied to the live preview and browser export. Highlights and shadows use a lightweight tonal approximation, not a full colour-curve editor.</small></div><label>Brightness <input type="range" min="0" max="200" value={selectedClip?.brightness ?? 100} disabled={!selectedClip} onChange={e=>updateSelectedClip({brightness:Number(e.target.value)})}/></label><label>Contrast <input type="range" min="0" max="200" value={selectedClip?.contrast ?? 100} disabled={!selectedClip} onChange={e=>updateSelectedClip({contrast:Number(e.target.value)})}/></label><label>Saturation <input type="range" min="0" max="200" value={selectedClip?.saturation ?? 100} disabled={!selectedClip} onChange={e=>updateSelectedClip({saturation:Number(e.target.value)})}/></label><label>Rotate <input type="range" min="-180" max="180" value={selectedClip?.rotation ?? 0} disabled={!selectedClip} onChange={e=>updateSelectedClip({rotation:Number(e.target.value)})}/></label><label>Scale <input type="range" min="50" max="200" value={selectedClip?.zoom ?? 100} disabled={!selectedClip} onChange={e=>updateSelectedClip({zoom:Number(e.target.value)})}/></label><label>Horizontal <input type="range" min="-50" max="50" value={selectedClip?.offsetX ?? 0} disabled={!selectedClip} onChange={e=>updateSelectedClip({offsetX:Number(e.target.value)})}/></label><label>Vertical <input type="range" min="-50" max="50" value={selectedClip?.offsetY ?? 0} disabled={!selectedClip} onChange={e=>updateSelectedClip({offsetY:Number(e.target.value)})}/></label><section className="nexus-effect-group"><b>Image finishing presets</b><small>Non-destructive clip settings. These apply to the selected still image and are reflected in preview and export.</small><div className="nexus-speed-presets"><button disabled={!selectedClip || asset?.kind!=="image"} onClick={()=>updateSelectedClip(getImageStylePreset("food"))}>Food fresh</button><button disabled={!selectedClip || asset?.kind!=="image"} onClick={()=>updateSelectedClip(getImageStylePreset("landscape"))}>Landscape pop</button><button disabled={!selectedClip || asset?.kind!=="image"} onClick={()=>updateSelectedClip(getImageStylePreset("night"))}>Night mood</button><button disabled={!selectedClip || asset?.kind!=="image"} onClick={()=>updateSelectedClip(getImageStylePreset("pastel"))}>Pastel</button><button disabled={!selectedClip || asset?.kind!=="image"} onClick={()=>updateSelectedClip(getImageStylePreset("dramatic"))}>Dramatic</button><button disabled={!selectedClip || asset?.kind!=="image"} onClick={()=>updateSelectedClip(getImageStylePreset("warm-film"))}>Warm film</button><button disabled={!selectedClip || asset?.kind!=="image"} onClick={()=>updateSelectedClip(getImageStylePreset("clean-studio"))}>Clean studio</button><button disabled={!selectedClip || asset?.kind!=="image"} onClick={()=>updateSelectedClip(getImageStylePreset("cool-editorial"))}>Cool editorial</button><button disabled={!selectedClip || asset?.kind!=="image"} onClick={()=>updateSelectedClip(getImageStylePreset("soft-glow"))}>Soft glow</button><button disabled={!selectedClip || asset?.kind!=="image"} onClick={()=>updateSelectedClip(getImageStylePreset("portrait"))}>Portrait soft</button><button disabled={!selectedClip || asset?.kind!=="image"} onClick={()=>updateSelectedClip(getImageStylePreset("product"))}>Product pop</button><button disabled={!selectedClip || asset?.kind!=="image"} onClick={()=>updateSelectedClip(getImageStylePreset("editorial"))}>Editorial</button><button disabled={!selectedClip || asset?.kind!=="image"} onClick={()=>updateSelectedClip(getImageStylePreset("mono"))}>Monochrome</button><button disabled={!selectedClip || asset?.kind!=="image"} onClick={()=>updateSelectedClip(getImageStylePreset("reset"))}>Reset image look</button></div></section><section className="nexus-effect-group"><b>Video transitions</b><small>Transition presets update the selected clip and are used by the live layered preview and export renderer.</small><div className="nexus-speed-presets"><button disabled={!selectedClip || asset?.kind!=="video"} onClick={()=>updateSelectedClip({transitionIn:.45,transitionOut:.45,transitionStyle:"fade"})}>Soft crossfade</button><button disabled={!selectedClip || asset?.kind!=="video"} onClick={()=>updateSelectedClip({transitionIn:.65,transitionOut:0,transitionStyle:"zoom"})}>Punch zoom</button><button disabled={!selectedClip || asset?.kind!=="video"} onClick={()=>updateSelectedClip({transitionIn:.7,transitionOut:.7,transitionStyle:"wipe"})}>Directional wipe</button><button disabled={!selectedClip || asset?.kind!=="video"} onClick={()=>updateSelectedClip({transitionIn:.55,transitionOut:.55,transitionStyle:"blur"})}>Dream blur</button><button disabled={!selectedClip || asset?.kind!=="video"} onClick={()=>updateSelectedClip({transitionIn:0,transitionOut:.65,transitionStyle:"slide"})}>Slide exit</button></div><label>Transition style <select disabled={!selectedClip || asset?.kind!=="video"} value={selectedClip?.transitionStyle||"fade"} onChange={e=>updateSelectedClip({transitionStyle:e.target.value as TimelineClip["transitionStyle"]})}><option value="fade">Fade</option><option value="zoom">Zoom</option><option value="wipe">Wipe</option><option value="slide">Slide</option><option value="blur">Blur</option></select></label><label>Fade / transition in <input type="range" min="0" max="3" step=".1" disabled={!selectedClip || asset?.kind!=="video"} value={selectedClip?.transitionIn??0} onChange={e=>updateSelectedClip({transitionIn:Number(e.target.value)})}/><small>{(selectedClip?.transitionIn??0).toFixed(1)}s</small></label><label>Fade / transition out <input type="range" min="0" max="3" step=".1" disabled={!selectedClip || asset?.kind!=="video"} value={selectedClip?.transitionOut??0} onChange={e=>updateSelectedClip({transitionOut:Number(e.target.value)})}/><small>{(selectedClip?.transitionOut??0).toFixed(1)}s</small></label></section><section className="nexus-effect-group"><b>Chroma key · Green screen</b><small>Removes the selected colour during export. Put your background on a lower video track.</small><label><input type="checkbox" checked={!!selectedClip?.chromaKeyEnabled} onChange={e=>updateSelectedClip({chromaKeyEnabled:e.target.checked})}/> Enable chroma key</label><label>Key colour <input type="color" value={selectedClip?.chromaKeyColor||"#00ff00"} onChange={e=>updateSelectedClip({chromaKeyColor:e.target.value})}/></label><label>Colour tolerance <input type="range" min="8" max="180" value={selectedClip?.chromaKeyTolerance??70} onChange={e=>updateSelectedClip({chromaKeyTolerance:Number(e.target.value)})}/><small>{selectedClip?.chromaKeyTolerance??70}/180</small></label><label>Edge softness <input type="range" min="0" max="100" value={selectedClip?.chromaKeySoftness??28} onChange={e=>updateSelectedClip({chromaKeySoftness:Number(e.target.value)})}/></label><label>Spill suppression <input type="range" min="0" max="100" value={selectedClip?.chromaKeySpill??45} onChange={e=>updateSelectedClip({chromaKeySpill:Number(e.target.value)})}/></label></section><section className="nexus-effect-group"><b>Subject-aware tools</b><small>Scans eight video frames using browser face detection. Results are editable motion keyframes.</small><button onClick={()=>void runSubjectAssist("reframe")}>Auto-reframe subject</button><button onClick={()=>void runSubjectAssist("track")}>Track subject motion</button><small>Face Detection support varies by browser. If unavailable, use the existing manual keyframe controls.</small></section><label>Clip opacity <input type="range" min="0" max="1" step=".05" value={selectedClip?.opacity ?? 1} disabled={!selectedClip} onChange={e=>updateSelectedClip({opacity:Number(e.target.value)})}/></label><label>Crop / fit <select disabled={!selectedClip} value={selectedClip?.fit || "cover"} onChange={e=>updateSelectedClip({fit:e.target.value as "cover"|"contain"})}><option value="cover">Fill frame (crop)</option><option value="contain">Fit entire image</option></select></label><div className="nexus-effect-group"><b>Quick framing</b><div className="nexus-effect-categories"><button disabled={!selectedClip} onClick={()=>{updateSelectedClip({fit:"cover",zoom:100,offsetX:0,offsetY:0});setStatus("Frame reset to centred fill.");}}>Centre fill</button><button disabled={!selectedClip} onClick={()=>{updateSelectedClip({fit:"cover",zoom:125,offsetX:0,offsetY:0});setStatus("Applied close-up framing.");}}>Close-up</button><button disabled={!selectedClip} onClick={()=>{updateSelectedClip({fit:"cover",zoom:115,offsetX:-18,offsetY:0});setStatus("Subject framing shifted left.");}}>Focus left</button><button disabled={!selectedClip} onClick={()=>{updateSelectedClip({fit:"cover",zoom:115,offsetX:18,offsetY:0});setStatus("Subject framing shifted right.");}}>Focus right</button><button disabled={!selectedClip} onClick={()=>{updateSelectedClip({fit:"cover",zoom:115,offsetX:0,offsetY:-18});setStatus("Subject framing shifted upward.");}}>Focus top</button><button disabled={!selectedClip} onClick={()=>{updateSelectedClip({fit:"cover",zoom:115,offsetX:0,offsetY:18});setStatus("Subject framing shifted downward.");}}>Focus bottom</button></div><small>Presets adjust fill, scale and position. Fine-tune with the scale and position sliders; the same transform is used by preview and export.</small></div><button disabled={!selectedClip} onClick={()=>updateSelectedClip({brightness:100,contrast:100,saturation:100,exposure:0,temperature:0,tint:0,highlights:0,shadows:0,vignette:0,rotation:0,zoom:100,offsetX:0,offsetY:0,flipHorizontal:false,flipVertical:false,filter:"Original"})}>Reset adjustments</button><div className="nexus-effect-group"><span>Animation · Keyframes ({selectedClip?.keyframes?.length || 0})</span><button disabled={!selectedClip} onClick={()=>{if(!selectedClip)return;const time=Math.max(0,Math.min(clipDuration(selectedClip),(playhead-selectedClip?.start)));const frame: ClipKeyframe={time,zoom:selectedClip?.zoom??100,rotation:selectedClip?.rotation??0,offsetX:selectedClip?.offsetX??0,offsetY:selectedClip?.offsetY??0,opacity:selectedClip?.opacity??1,easing:"ease-in-out"};const keyframes=[...(selectedClip?.keyframes||[])];const at=keyframes.findIndex(item=>Math.abs(item.time-time)<.04);if(at>=0)keyframes[at]=frame;else keyframes.push(frame);keyframes.sort((a,b)=>a.time-b.time);updateSelectedClip({keyframes});setStatus("Keyframe saved at "+time.toFixed(2)+"s.");}}>◇ Add keyframe at playhead</button><button disabled={!selectedClip?.keyframes?.length} onClick={()=>{if(!selectedClip)return;const time=Math.max(0,playhead-selectedClip?.start);const keyframes=[...(selectedClip?.keyframes||[])];let nearest=0;for(let i=1;i<keyframes.length;i++)if(Math.abs(keyframes[i].time-time)<Math.abs(keyframes[nearest].time-time))nearest=i;keyframes.splice(nearest,1);updateSelectedClip({keyframes});setStatus("Nearest keyframe removed.");}}>Remove nearest keyframe</button><div className="nexus-speed-presets"><button disabled={!selectedClip} onClick={()=>applyMotionPreset("push-in")}>Slow push-in</button><button disabled={!selectedClip} onClick={()=>applyMotionPreset("pan")}>Smooth pan</button><button disabled={!selectedClip} onClick={()=>applyMotionPreset("fade-zoom")}>Fade + zoom</button><button disabled={!selectedClip} onClick={()=>updateSelectedClip({keyframes:[]})}>Clear motion</button></div><div className="nexus-effect-categories">{[{label:"Linear",value:"linear"},{label:"Ease in",value:"ease-in"},{label:"Ease out",value:"ease-out"},{label:"Ease in/out",value:"ease-in-out"}].map(item=><button key={item.value} disabled={!selectedClip?.keyframes?.length} onClick={()=>{if(!selectedClip?.keyframes?.length)return;const keyframes=[...selectedClip?.keyframes];const time=Math.max(0,playhead-selectedClip?.start);let nearest=0;for(let i=1;i<keyframes.length;i++)if(Math.abs(keyframes[i].time-time)<Math.abs(keyframes[nearest].time-time))nearest=i;keyframes[nearest]={...keyframes[nearest],easing:item.value as ClipKeyframe["easing"]};updateSelectedClip({keyframes});setStatus(item.label+" interpolation set on nearest keyframe.");}}>{item.label}</button>)}</div><small>Move the playhead, adjust position / scale / rotation / opacity, then add keyframes. Each keyframe controls the easing into the next point. Motion presets create editable start and end keyframes.</small></div></div>}
            {activeTool==="audio" && <div className="nexus-context-controls">
{(activeSubtool==="sounds"||activeSubtool==="effects") && <>
<section className="nexus-effect-group nexus-audio-library"><div className="nexus-audio-heading"><div><b>Music library</b><small>10 real instrumental tracks · preview or add to timeline</small></div><span>♫</span></div><div className="nexus-audio-track-carousel">{NEXUS_COMMONS_AUDIO.map(track=><article className="nexus-audio-track-card" key={track.file}><div className="nexus-audio-track-art">♫</div><div className="nexus-audio-track-meta"><b>{track.name}</b><small>{track.category} · {track.duration}</small><small>Jason Shaw · CC BY 3.0</small></div><div className="nexus-audio-track-actions"><button type="button" onClick={()=>void previewCommonsLibraryAudio(track)}>▶ Preview</button><button type="button" onClick={()=>void addCommonsLibraryAudio(track)}>＋ Add</button></div></article>)}</div><small>Attribution: Jason Shaw / Audionautix. CC BY 3.0. Attribution is included in each imported asset’s source metadata.</small></section><section className="nexus-effect-group"><b>Original NEXUS audio lab</b><p>Generate royalty-free sound effects and short music beds directly on this device. These are procedural sounds created inside the editor, not copies of commercial tracks.</p><input aria-label="Search generated audio" value={audioPresetSearch} onChange={e=>setAudioPresetSearch(e.target.value)} placeholder="Search whoosh, chime, drum, ambient…"/><div className="nexus-effect-categories">{["All","Transitions","Cinematic","UI","Nature","African Percussion","Percussion","Music beds"].map(category=><button key={category} className={audioPresetCategory===category?"active":""} onClick={()=>setAudioPresetCategory(category)}>{category}</button>)}</div><div className="nexus-audio-generated-grid">{NEXUS_AUDIO_PRESETS.filter(preset=>(activeSubtool==="sounds"?preset.kind==="music":activeSubtool==="effects"?preset.kind!=="music":true)&&(audioPresetCategory==="All"||preset.category===audioPresetCategory)&&preset.name.toLowerCase().includes(audioPresetSearch.toLowerCase())).map(preset=><article className="nexus-audio-generated-item" key={preset.name}><div><b>{preset.name}</b><small>{preset.kind==="music"?"Original music bed":"Sound effect"} · {preset.duration.toFixed(1)}s · {preset.category}</small></div><div className="nexus-speed-presets"><button disabled={!!audioGenerating} onClick={()=>void previewGeneratedAudio(preset)}>{audioGenerating==="preview:"+preset.name?"Preparing…":"Preview"}</button><button disabled={!!audioGenerating} onClick={()=>void addGeneratedAudio(preset)}>{audioGenerating===preset.name?"Generating…":"＋ Add"}</button></div></article>)}</div><small>Generated audio is saved as WAV in the project and placed on an audio timeline track. Music beds are short original loops; duplicate or extend them for longer edits.</small></section>
<AudioAssetBrowser onImport={()=>{setShowAttachmentPicker(true);setStatus("Choose a downloaded or personally licensed audio file to add it to your timeline.");}} onAddAudio={addDownloadedAudio}/>
</>}

{activeSubtool==="copyright" && <section className="nexus-effect-group"><b>Audio copyright check</b><p>Review the source, license and permission for each imported track before publishing. NEXUS does not currently have a connected platform fingerprinting service, so this is a manual rights checklist rather than an automated copyright clearance.</p><label><input type="checkbox"/> I own this audio or have permission to use it</label><label><input type="checkbox"/> The license allows my intended publishing platform</label><small>Checking these boxes is a reminder only; it does not certify ownership or guarantee that a platform will accept the audio.</small></section>}
{activeSubtool==="extract" && <section className="nexus-effect-group"><b>Extract audio from video</b><p>Choose a video clip on the timeline. NEXUS extracts only the currently selected clip range (its In/Out trim), places the audio beneath the original at the same start time, and leaves the video untouched.</p><button disabled={extractingAudio || !selectedClip || asset?.kind!=="video"} onClick={()=>void extractSelectedVideoAudio()}>{extractingAudio?"Extracting audio…":"Extract selected video audio"}</button><small>Web builds use browser media capture. The Android APK uses its native MediaExtractor path when the selected file URI is available, with browser fallback where supported.</small></section>}
{activeSubtool==="volume" && <section className="nexus-effect-group nexus-audio-adjustment"><div className="nexus-audio-value-head"><b>Clip volume</b><strong>{Math.round((selectedClip?.gain??1)*100)}%</strong></div><input aria-label="Audio clip volume" className="nexus-glass-slider" type="range" min="0" max="2" step=".01" value={selectedClip?.gain??1} disabled={!selectedClip} onChange={e=>selectedClip&&updateSelectedClip({gain:Number(e.target.value),muted:false})}/><div className="nexus-capcut-pills">{[0,.5,1,1.5,2].map(value=><button type="button" key={value} disabled={!selectedClip} onClick={()=>selectedClip&&updateSelectedClip({gain:value,muted:value===0})}>{Math.round(value*100)}%</button>)}</div><button type="button" disabled={!selectedClip} onClick={()=>selectedClip&&updateSelectedClip({muted:!selectedClip.muted})}>{selectedClip?.muted?"Unmute clip":"Mute clip"}</button><small>Volume is applied to the selected clip. Audio automation keyframes will be added with the audio-envelope engine in a later verified pass.</small></section>}
{activeSubtool==="fade" && <section className="nexus-effect-group nexus-audio-adjustment"><b>Audio fade</b><label>Fade in <b>{(selectedClip?.fadeIn??0).toFixed(2)}s</b><input aria-label="Audio fade in" type="range" min="0" max="5" step=".05" value={selectedClip?.fadeIn??0} disabled={!selectedClip} onChange={e=>selectedClip&&updateSelectedClip({fadeIn:Number(e.target.value)})}/></label><label>Fade out <b>{(selectedClip?.fadeOut??0).toFixed(2)}s</b><input aria-label="Audio fade out" type="range" min="0" max="5" step=".05" value={selectedClip?.fadeOut??0} disabled={!selectedClip} onChange={e=>selectedClip&&updateSelectedClip({fadeOut:Number(e.target.value)})}/></label></section>}
{activeSubtool==="audio-cleanup" && selectedClip && <section className="nexus-effect-group nexus-audio-adjustment"><b>EQ & Clean</b><label>Noise gate <b>{selectedClip.noiseGate??0}%</b><input type="range" min="0" max="100" value={selectedClip.noiseGate??0} onChange={e=>updateSelectedClip({noiseGate:Number(e.target.value)})}/></label><label>Compression <b>{selectedClip.compression??0}%</b><input type="range" min="0" max="100" value={selectedClip.compression??0} onChange={e=>updateSelectedClip({compression:Number(e.target.value)})}/></label><label>High-pass <b>{selectedClip.highPassHz??20} Hz</b><input type="range" min="20" max="1200" step="10" value={selectedClip.highPassHz??20} onChange={e=>updateSelectedClip({highPassHz:Number(e.target.value)})}/></label><label>Low-pass <b>{selectedClip.lowPassHz??20000} Hz</b><input type="range" min="1500" max="20000" step="100" value={selectedClip.lowPassHz??20000} onChange={e=>updateSelectedClip({lowPassHz:Number(e.target.value)})}/></label></section>}
{activeSubtool==="voice-effects" && <section className="nexus-effect-group nexus-voice-fx-panel"><b>Voice FX</b><p>Choose a real-time voice treatment. The same processing is included in the exported mix.</p>{!selectedClip ? <small>Select an audio or video clip first.</small> : <><div className="nexus-speed-presets">{[{id:"none",label:"Original",detail:"No voice processing"},{id:"telephone",label:"Telephone",detail:"Narrow-band call sound"},{id:"radio",label:"Radio",detail:"Broadcast EQ + compression"},{id:"warm",label:"Warm voice",detail:"Gentle low-end warmth"},{id:"echo",label:"Echo",detail:"Short repeating vocal delay"}].map(item=><button type="button" key={item.id} className={(selectedClip.voiceFx??"none")===item.id?"active":""} onClick={()=>{updateSelectedClip({voiceFx:item.id as TimelineClip["voiceFx"]});setStatus(item.label+" voice effect applied to the selected clip.");}}><b>{item.label}</b><small>{item.detail}</small></button>)}</div><small>Voice FX is non-destructive: switch back to Original at any time. EQ sliders can still be used to fine-tune the preset.</small></>}</section>}
{activeSubtool==="voiceover" && <div className="nexus-context-controls"><p>Record narration directly into the project, or generate a spoken voiceover with the connected ElevenLabs voice engine.</p><section className="nexus-effect-group"><b>AI voiceover</b><textarea value={aiVoiceoverText} onChange={event=>setAiVoiceoverText(event.target.value)} placeholder="Write the narration you want spoken…" rows={4}/><button disabled={!aiVoiceoverText.trim() || generationBusy==="audio:ai-voiceover" || !engineAvailability?.engines?.audio?.configured} onClick={()=>void generateAIVoiceover()}>{generationBusy==="audio:ai-voiceover"?"Sending to ElevenLabs…":"Generate AI voiceover"}</button><small>Uses the default ElevenLabs voice configured on the secure audio worker. Your text is sent to the provider for speech generation.</small></section><section className="nexus-effect-group"><b>{voiceRecording ? "Recording in progress" : "Voiceover recorder"}</b><strong>{clock(voiceRecordingSeconds)}</strong>{voiceRecording ? <button className="active" onClick={stopVoiceoverRecording}>Stop recording and add to timeline</button> : <button onClick={()=>void startVoiceoverRecording()}>Start voice recording</button>}<small>Uses your device microphone with browser echo cancellation, noise suppression and automatic gain control where supported.</small></section></div>}
{activeSubtool==="mixer" && <div className="nexus-context-controls"><p>Balance the four audio buses. Bus volume, mute and solo affect the selected clip preview and the complete export mix; stereo pan is applied during export.</p><div className="nexus-effect-group"><b>Master output</b><label>Final output level <input type="range" min="0" max="1" step=".01" value={masterOutputGain} onChange={e=>setMasterOutputGain(Number(e.target.value))}/><small>{Math.round(masterOutputGain*100)}% · applies after the master limiter during export</small></label></div><div className="nexus-effect-group"><b>Mix starting points</b><div className="nexus-effect-categories"><button onClick={()=>setTrackMix({"audio-1":{volume:1,pan:0,solo:false,muted:false},"audio-2":{volume:.38,pan:0,solo:false,muted:false},"audio-3":{volume:.72,pan:0,solo:false,muted:false},"audio-4":{volume:1.25,pan:0,solo:false,muted:false}})}>Voice forward</button><button onClick={()=>setTrackMix({"audio-1":{volume:1,pan:0,solo:false,muted:false},"audio-2":{volume:.85,pan:0,solo:false,muted:false},"audio-3":{volume:.8,pan:0,solo:false,muted:false},"audio-4":{volume:1,pan:0,solo:false,muted:false}})}>Balanced</button><button onClick={()=>setTrackMix({"audio-1":{volume:1,pan:0,solo:false,muted:false},"audio-2":{volume:.95,pan:0,solo:false,muted:false},"audio-3":{volume:1.2,pan:0,solo:false,muted:false},"audio-4":{volume:1.1,pan:0,solo:false,muted:false}})}>Cinematic</button><button onClick={()=>setTrackMix({})}>Reset all buses</button></div></div>{defaultTracks.filter(track=>track.kind==="audio").map(track=>{const mix=trackMix[track.id]||{volume:1,pan:0,solo:false,muted:false};return <section key={track.id} className="nexus-effect-group"><b>{track.name}</b><label>Volume <input type="range" min="0" max="2" step=".05" value={mix.volume} onChange={e=>setTrackMix(old=>({...old,[track.id]:{...mix,volume:Number(e.target.value)}}))}/><small>{Math.round(mix.volume*100)}%</small></label><label>Stereo pan <input type="range" min="-1" max="1" step=".05" value={mix.pan} onChange={e=>setTrackMix(old=>({...old,[track.id]:{...mix,pan:Number(e.target.value)}}))}/><small>{mix.pan<-.05?"Left":mix.pan>.05?"Right":"Centre"}</small></label><button className={mix.solo?"active":""} onClick={()=>setTrackMix(old=>({...old,[track.id]:{...mix,solo:!mix.solo}}))}>{mix.solo?"Unsolo":"Solo"}</button><button className={mix.muted?"active":""} onClick={()=>setTrackMix(old=>({...old,[track.id]:{...mix,muted:!mix.muted}}))}>{mix.muted?"Unmute track":"Mute track"}</button><button onClick={()=>setTrackMix(old=>({...old,[track.id]:{volume:1,pan:0,solo:false,muted:false}}))}>Reset bus</button></section>;})}</div>}{activeSubtool==="beats" && <div className="nexus-context-controls"><p>Analyse an imported music or audio track locally. Markers are estimated from energy/transient peaks, so use them as editing guides rather than guaranteed musical downbeats.</p><button disabled={beatAnalysisBusy || !assets.some(item=>item.kind==="audio")} onClick={()=>void detectSelectedAudioBeats()}>{beatAnalysisBusy?"Analysing audio…":"Detect beat markers"}</button><button disabled={!beatMarkers.length} onClick={clearBeatMarkers}>Clear markers</button><button disabled={audioSeparationBusy || !assets.some(item=>item.kind==="audio") || !engineAvailability?.engines?.audio?.configured} onClick={()=>void separateSelectedAudioStems()}>{audioSeparationBusy?"Uploading audio…":"Separate vocals & music stems"}</button><small>Uses Disband to process the selected audio file. The source audio is sent to the connected provider.</small><div className="nexus-effect-group"><span>{beatMarkers.length} detected markers</span>{beatMarkers.map((marker,index)=><button key={marker.assetId+"-"+marker.time+"-"+index} onClick={()=>{const clip=clips.find(item=>item.assetId===marker.assetId);setPlayhead((clip?.start||0)+marker.time);if(clip)setSelected(clip.id);setStatus("Playhead moved to estimated beat at "+marker.time.toFixed(2)+"s.");}}>{clock(marker.time)} · {marker.time.toFixed(2)}s</button>)}</div></div>}
{selectedClip && <><label>Audio track <select value={selectedClip.trackId} onChange={e=>updateSelectedClip({trackId:e.target.value})}>{defaultTracks.filter(track=>track.kind==="audio").map(track=><option key={track.id} value={track.id}>{track.name}</option>)}</select></label><label>Clip volume <input type="range" min="0" max="2" step="0.05" value={selectedClip.gain??1} onChange={e=>updateSelectedClip({gain:Number(e.target.value)})}/><small>{Math.round((selectedClip.gain??1)*100)}% gain</small></label><label>Clip stereo position <input type="range" min="-1" max="1" step="0.05" value={selectedClip.pan??0} onChange={e=>updateSelectedClip({pan:Number(e.target.value)})}/><small>{(selectedClip.pan??0)<-.05?"Left":(selectedClip.pan??0)>.05?"Right":"Centre"} · clip pan combines with the track bus</small></label><label>Low-cut filter <input type="range" min="20" max="1200" step="10" value={selectedClip.highPassHz??20} onChange={e=>updateSelectedClip({highPassHz:Number(e.target.value)})}/><small>{selectedClip.highPassHz??20} Hz · reduce rumble and handling noise</small></label><label>High-cut filter <input type="range" min="1500" max="20000" step="100" value={selectedClip.lowPassHz??20000} onChange={e=>updateSelectedClip({lowPassHz:Number(e.target.value)})}/><small>{(selectedClip.lowPassHz??20000)>=20000?"Open / neutral":(selectedClip.lowPassHz??20000)+" Hz · soften high frequencies"}</small></label><label>Voice / audio compression <input type="range" min="0" max="100" step="5" value={selectedClip.compression??0} onChange={e=>updateSelectedClip({compression:Number(e.target.value)})}/><small>{selectedClip.compression??0}% · even out loud and quiet sections during export</small></label><div className="nexus-effect-group"><b>Vocal processing presets</b><button onClick={()=>updateSelectedClip({highPassHz:80,lowPassHz:16000,compression:45})}>Clean voice</button><button onClick={()=>updateSelectedClip({highPassHz:60,lowPassHz:12000,compression:30})}>Warm voice</button><button onClick={()=>updateSelectedClip({highPassHz:250,lowPassHz:4000,compression:65})}>Radio voice</button><small>These presets use EQ and dynamics processing during export. They are not AI vocal isolation and cannot fully remove background speech or music.</small></div><label>Noise gate <input type="range" min="0" max="100" step="5" value={selectedClip.noiseGate??0} onChange={e=>updateSelectedClip({noiseGate:Number(e.target.value)})}/><small>{selectedClip.noiseGate??0}% · reduces quiet background noise between phrases</small></label><div className="nexus-speed-presets"><button onClick={()=>updateSelectedClip({highPassHz:90,lowPassHz:16000,compression:45,noiseGate:25})}>Voice cleanup</button><button onClick={()=>updateSelectedClip({highPassHz:70,lowPassHz:18000,compression:30,noiseGate:10})}>Podcast cleanup</button><button onClick={()=>updateSelectedClip({highPassHz:20,lowPassHz:20000,compression:0,noiseGate:0})}>Original audio</button></div><small>Noise gate is applied during export. It reduces quieter background sound but is not AI vocal isolation and may also cut off very quiet speech.</small><button onClick={()=>updateSelectedClip({highPassHz:20,lowPassHz:20000,compression:0,noiseGate:0})}>Reset audio processing</button><label>Trim start <input type="range" min="0" max={Math.max(0,(assets.find(item=>item.id===selectedClip.assetId)?.duration||selectedClip.sourceOut)-0.1)} step="0.05" value={selectedClip.sourceIn} onChange={e=>{const value=Number(e.target.value);if(value<selectedClip.sourceOut-0.1)updateSelectedClip({sourceIn:value});}}/></label><label>Trim end <input type="range" min={selectedClip.sourceIn+0.1} max={assets.find(item=>item.id===selectedClip.assetId)?.duration||selectedClip.sourceOut} step="0.05" value={selectedClip.sourceOut} onChange={e=>updateSelectedClip({sourceOut:Number(e.target.value)})}/></label><label>Fade in <input type="range" min="0" max={Math.min(10,(selectedClip.sourceOut-selectedClip.sourceIn)/2)} step="0.1" value={selectedClip.fadeIn||0} onChange={e=>updateSelectedClip({fadeIn:Number(e.target.value)})}/></label><div className="nexus-speed-presets"><button onClick={()=>updateSelectedClip({fadeIn:1.2,fadeOut:1.2})}>Smooth fades</button><button onClick={()=>updateSelectedClip({fadeIn:0.25,fadeOut:0.25})}>Quick fades</button><button onClick={()=>updateSelectedClip({fadeIn:0,fadeOut:0})}>Clear fades</button></div><label>Fade out <input type="range" min="0" max={Math.min(10,(selectedClip.sourceOut-selectedClip.sourceIn)/2)} step="0.1" value={selectedClip.fadeOut||0} onChange={e=>updateSelectedClip({fadeOut:Number(e.target.value)})}/></label><button className={selectedClip.muted?"active":""} onClick={()=>updateSelectedClip({muted:!selectedClip.muted})}>{selectedClip.muted?"Unmute audio":"Mute audio"}</button><small>Multiple audio tracks can play together. Track placement, trim, gain and fades are included in the export mix.</small></>}
</div>}{activeTool==="edit" && selectedClip && <div className="nexus-context-controls"><button onClick={split}><Scissors size={15}/> Split at playhead</button><button onClick={()=>{const copy={...selectedClip,id:uid(),start:selectedClip.start+clipDuration(selectedClip),label:selectedClip.label+" copy"};applyClipChange([...clips,copy],"Selected clip duplicated after the original.");setSelected(copy.id);setPlayhead(copy.start);}}>Duplicate clip</button><button className={muteClip?"active":""} onClick={()=>{setMuteClip(v=>!v);updateSelectedClip({muted:!muteClip});}}><Volume2 size={15}/> {muteClip?"Unmute":"Mute clip"}</button><button onClick={trimSelectedAtPlayhead}>Trim end here</button><button onClick={()=>nudgeSelectedClip(-1)}>← 1s</button><button onClick={()=>nudgeSelectedClip(1)}>1s →</button><div className="nexus-speed-controls"><label>Playback speed <input type="range" min=".25" max="4" step=".05" value={selectedClip.speed ?? 1} onChange={e=>{const value=Number(e.target.value);updateSelectedClip({speed:value,speedCurve:[]});setStatus(`Clip speed set to ${value.toFixed(2)}×`);}}/></label><div className="nexus-speed-presets">{[{label:"0.25×",value:.25},{label:"0.5×",value:.5},{label:"0.75×",value:.75},{label:"1×",value:1},{label:"1.5×",value:1.5},{label:"2×",value:2},{label:"3×",value:3},{label:"4×",value:4}].map(p=><button key={p.value} className={(selectedClip.speed??1)===p.value?"active":""} onClick={()=>{updateSelectedClip({speed:p.value,speedCurve:[]});setStatus(`Clip speed set to ${p.label}`);}}>{p.label}</button>)}</div><section className="nexus-effect-group"><b>Speed ramp curve</b><small>Gradually change speed across the clip. The curve is applied to preview and export.</small><div className="nexus-speed-presets"><button className={selectedClip.speedCurve?.[1]?.speed===2?"active":""} onClick={()=>{updateSelectedClip({speed:1,speedCurve:[{position:0,speed:.5},{position:.5,speed:1},{position:1,speed:2}]});setStatus("Smooth speed ramp applied.");}}>Slow → fast</button><button onClick={()=>{updateSelectedClip({speed:1,speedCurve:[{position:0,speed:2},{position:.5,speed:.5},{position:1,speed:2}]});setStatus("Speed pulse applied.");}}>Speed pulse</button><button onClick={()=>{updateSelectedClip({speed:1,speedCurve:[{position:0,speed:.5},{position:1,speed:.5}]});setStatus("Slow motion curve applied.");}}>Slow motion</button><button onClick={()=>{updateSelectedClip({speed:1,speedCurve:[]});setStatus("Speed ramp cleared.");}}>Clear curve</button></div><label>Start speed <input type="range" min=".25" max="4" step=".05" value={selectedClip.speedCurve?.[0]?.speed??selectedClip.speed??1} onChange={e=>{const value=Number(e.target.value);const old=selectedClip.speedCurve||[{position:0,speed:selectedClip.speed??1},{position:1,speed:selectedClip.speed??1}];updateSelectedClip({speed:1,speedCurve:[{position:0,speed:value},...old.slice(1,-1),{position:1,speed:old[old.length-1]?.speed??1}]});}}/></label><label>End speed <input type="range" min=".25" max="4" step=".05" value={selectedClip.speedCurve?.[selectedClip.speedCurve.length-1]?.speed??selectedClip.speed??1} onChange={e=>{const value=Number(e.target.value);const old=selectedClip.speedCurve||[{position:0,speed:selectedClip.speed??1},{position:1,speed:selectedClip.speed??1}];updateSelectedClip({speed:1,speedCurve:[{position:0,speed:old[0]?.speed??1},...old.slice(1,-1),{position:1,speed:value}]});}}/></label><small>{selectedClip.speedCurve?.length?"Custom ramp active":"Fixed speed active"} · timeline duration {clock(clipDuration(selectedClip))}</small></section><small>Timeline duration at this speed: {clock(clipDuration(selectedClip))} · Original source: {clock(selectedClip.sourceOut-selectedClip.sourceIn)}</small><button onClick={()=>{updateSelectedClip({speed:1,speedCurve:[]});setStatus("Clip speed reset to normal.");}}>Reset to 1×</button></div><label>Clip opacity <input type="range" min="0" max="1" step=".05" value={selectedClip.opacity ?? 1} onChange={e=>updateSelectedClip({opacity:Number(e.target.value)})}/></label><label>Fit <select value={selectedClip.fit || "cover"} onChange={e=>updateSelectedClip({fit:e.target.value as "cover"|"contain"})}><option value="cover">Fill / crop</option><option value="contain">Fit inside</option></select></label><label>Gain <input type="range" min="0" max="1" step=".05" value={clipGain} onChange={e=>{const value=Number(e.target.value);setClipGain(value);updateSelectedClip({gain:value});if(video.current)applyMediaElementGain(video.current,value);if(audioPreview.current)applyMediaElementGain(audioPreview.current,value);}}/></label><label>Fade in <input type="range" min="0" max="5" step=".1" value={selectedClip.fadeIn||0} onChange={e=>updateSelectedClip({fadeIn:Number(e.target.value)})}/></label><label>Fade out <input type="range" min="0" max="5" step=".1" value={selectedClip.fadeOut||0} onChange={e=>updateSelectedClip({fadeOut:Number(e.target.value)})}/></label></div>}
          </div>
          {createPortal(<nav className={"editor-tool-dock nexus-mobile-tool-dock"+(activeTool==="edit"?" is-edit-open":activeTool==="audio"?" is-audio-open":"")} aria-label="Editing tools">{[{id:"edit",label:"Edit",icon:Scissors},{id:"audio",label:"Audio",icon:Music2},{id:"text",label:"Text",icon:Type},{id:"overlay",label:"Overlay",icon:Layers},{id:"effects",label:"Effects",icon:WandSparkles},{id:"filters",label:"Filters",icon:Diamond},{id:"adjust",label:"Adjust",icon:SlidersHorizontal},{id:"ratio",label:"Ratio",icon:Crop},{id:"background",label:"Canvas",icon:ImageIcon},{id:"stickers",label:"Stickers",icon:Sticker}].map(item=>{const Icon=item.icon;return <button key={item.id} className={activeTool===item.id?"active":""} onClick={()=>{if(item.id==="filters"||item.id==="effects")creativePreviewBeforeRef.current=selectedClip||previewClip||null;if(item.id==="filters")filterBeforeRef.current=selectedClip?{clipId:selectedClip.id,filter:selectedClip.filter,saturation:selectedClip.saturation}:null;if(item.id==="effects")setCreativeLibraryTab("Effects");if(item.id==="transitions")setCreativeLibraryTab("Transitions");setActiveTool(item.id);setToolSheetExpanded(false);setActiveSubtool(item.id==="edit"?"select":"");setTimelineCollapsed(false);setToolPanelOpen(item.id!=="media"&&item.id!=="ratio");if(item.id==="media"){setMediaImportTarget("timeline");setShowAttachmentPicker(true);}}}><Icon size={19}/><span>{item.label}</span></button>;})}</nav>, document.body)}
          <div className="editor-status-line" role="status" aria-live="polite"><i/>{status}</div>
        </div>}
        {editorView==="import" && <div className="editor-subpage media-library-page">
          <div className="editor-subpage-title"><button onClick={()=>setEditorView("workspace")}><ArrowLeft size={18}/></button><div><h2>Media Library</h2><p>Organise, preview and reuse every asset in this project.</p></div><button className="media-library-import" onClick={()=>setShowAttachmentPicker(true)}><Plus size={16}/> Import</button></div>
          <div className="media-library-toolbar">
            <label className="media-library-search"><Search size={17}/><input value={mediaLibraryQuery} onChange={event=>setMediaLibraryQuery(event.target.value)} placeholder="Search your project media"/></label>
            <div className="media-library-filters">
              {(["all","video","image","audio"] as const).map(kind=><button key={kind} className={mediaLibraryFilter===kind?"active":""} onClick={()=>setMediaLibraryFilter(kind)}>{kind==="all"?"All":kind==="image"?"Images":kind==="video"?"Videos":"Audio"} <small>{kind==="all"?assets.length:assets.filter(item=>item.kind===kind).length}</small></button>)}
              <button className={mediaLibraryFilter==="favourites"?"active":""} onClick={()=>{setMediaLibraryFilter("favourites");setMediaLibrarySelection([]);}}>Favourites <small>{favouriteMediaIds.length}</small></button>
            </div>
          </div>
          <div className="media-library-layout">
            <section className="media-library-preview">
              <div className="media-library-preview-head"><b>Preview</b><small>{assets.find(item=>item.id===mediaPreviewAssetId)?.name || "Select an asset"}</small></div>
              {(() => { const item=assets.find(asset=>asset.id===mediaPreviewAssetId); return item ? <div className="media-library-preview-stage">{item.kind==="video"&&item.objectUrl?<video key={item.id} src={item.objectUrl} controls playsInline preload="metadata"/>:item.kind==="audio"&&item.objectUrl?<audio key={item.id} src={item.objectUrl} preload="metadata" style={{display:"none"}}/>:item.objectUrl?<img src={item.objectUrl} alt={item.name}/>:<div className="media-library-empty-preview">Preview unavailable</div>}<div className="media-library-preview-meta"><b>{item.name}</b><span>{item.kind.toUpperCase()} · {item.duration?clock(item.duration):"Duration pending"} · {(item.file?.size ? (item.file.size/1024/1024).toFixed(1)+" MB" : "Project asset")}</span></div></div> : <div className="media-library-empty-preview"><Film size={28}/><b>Choose media to preview</b><span>Your selected asset will appear here.</span></div>; })()}
              <div className="media-library-selection-bar"><span>{mediaLibrarySelection.length} selected</span><button disabled={!mediaLibrarySelection.length} onClick={addSelectedLibraryAssets}><Plus size={15}/> Add selected to timeline</button></div>
            </section>
            <section className="media-library-assets">
              <div className="media-library-assets-head"><b>Project assets</b><small>{assets.length} total · Select multiple to reuse</small></div>
              {assets.filter(item=>(mediaLibraryFilter==="all"||(mediaLibraryFilter==="favourites"?favouriteMediaIds.includes(item.id):item.kind===mediaLibraryFilter))&&(!mediaLibraryQuery.trim()||item.name.toLowerCase().includes(mediaLibraryQuery.trim().toLowerCase()))).length===0?<div className="media-library-empty"><FolderOpen size={26}/><b>No matching media</b><span>Import files or change your search/filter.</span></div>:<div className="media-library-grid">
                {assets.filter(item=>(mediaLibraryFilter==="all"||(mediaLibraryFilter==="favourites"?favouriteMediaIds.includes(item.id):item.kind===mediaLibraryFilter))&&(!mediaLibraryQuery.trim()||item.name.toLowerCase().includes(mediaLibraryQuery.trim().toLowerCase()))).map(item=><article key={item.id} className={"media-library-card"+(mediaPreviewAssetId===item.id?" previewing":"")+(mediaLibrarySelection.includes(item.id)?" chosen":"")}>
                  <button className="media-library-thumb" onClick={()=>setMediaPreviewAssetId(item.id)} aria-label={"Preview "+item.name}>{item.kind==="image"&&item.objectUrl?<img src={item.objectUrl} alt=""/>:item.kind==="video"&&item.objectUrl?<video src={item.objectUrl} muted playsInline preload="metadata"/>:<span>{item.kind==="audio"?<Music2 size={25}/>:<Film size={25}/>}</span>}<i>{item.kind==="audio"?"AUDIO":item.kind.toUpperCase()}</i></button>
                  <div className="media-library-card-info"><b title={item.name}>{item.name}</b><small>{item.duration?clock(item.duration):"Reading duration…"}</small></div>
                  <div className="media-library-card-actions"><button className={mediaLibrarySelection.includes(item.id)?"selected":""} onClick={()=>setMediaLibrarySelection(old=>old.includes(item.id)?old.filter(id=>id!==item.id):[...old,item.id])}>{mediaLibrarySelection.includes(item.id)?"Selected":"Select"}</button><button className={favouriteMediaIds.includes(item.id)?"favourite":""} onClick={()=>setFavouriteMediaIds(old=>old.includes(item.id)?old.filter(id=>id!==item.id):[...old,item.id])} aria-label="Toggle favourite">{favouriteMediaIds.includes(item.id)?"★":"☆"}</button><button onClick={()=>add(item)} title="Add to timeline"><Plus size={15}/></button></div>
                </article>)}
              </div>}
            </section>
          </div>
        </div>}
        {editorView==="export" && <div className="editor-subpage export-subpage"><div className="editor-subpage-title"><button onClick={()=>setEditorView("workspace")}><ArrowLeft size={18}/></button><div><h2>Export video</h2><p>Choose the quality and format for your finished video.</p></div></div><div className="export-center-layout"><div className="export-completion-card"><div className="export-big-icon"><Film size={32}/></div><h3>Ready to export</h3><p>{projectName} · {clock(duration)} · {clips.length} clips · {imageLayers.length + textLayers.length} overlay layers</p><div className="export-summary-row"><span>Resolution</span><b>{exportQuality}</b></div><div className="export-summary-row"><span>Frame rate</span><b>{exportFps}</b></div><div className="export-summary-row"><span>Aspect ratio</span><b>{aspectRatio}</b></div><button className="export-render-button" disabled={exportBusy || !hasExportableContent} onClick={()=>void startVideoExport()}><ArrowDownToLine size={18}/> {exportBusy ? "Rendering " + exportProgress + "%" : "Export video"}</button>{exportBusy && <><div className="nexus-export-progress"><i style={{width:exportProgress+"%"}}/></div><button className="outline-button" onClick={cancelVideoExport}>Cancel export</button></>}<small>Browser renderer · MP4 when supported, otherwise WebM · includes timeline video, images, timed text and audio clips. Keep this tab open while rendering.</small>{isNativeAndroid() && <><button className="outline-button" disabled={exportBusy || !selectedClip || !asset || asset.kind !== "video"} onClick={()=>void startNativeClipTranscode()}><Film size={16}/> Native Android clip transcode</button><small>Media3 transcodes one selected source video to MP4. It does not include timeline overlays, transitions or other clips.</small></>}</div><div className="export-options-panel"><h3>Social export preset</h3><label>Platform preset<select value={exportPreset} onChange={e=>applyExportPreset(e.target.value)}><option>TikTok / Reels / Shorts</option><option>YouTube</option><option>YouTube 4K</option><option>Instagram square</option><option>Instagram portrait</option><option>Facebook landscape</option><option>WhatsApp status</option></select></label><small>Presets set a starting aspect ratio, resolution and frame rate. You can customise the settings below.</small><h3>Export options</h3><label>Video quality<select value={exportQuality} onChange={e=>setExportQuality(e.target.value)}><option>720p</option><option>1080p</option><option>2K</option><option>4K Ultra HD</option></select></label><label>Frame rate<select value={exportFps} onChange={e=>setExportFps(e.target.value)}><option>24 FPS</option><option>30 FPS</option><option>60 FPS</option></select></label><button className="export-quick-action" disabled={!selectedClip} onClick={()=>{setPage("editor");setEditorView("workspace");setActiveTool("edit");setActiveSubtool("speed");setStatus("Select a clip to adjust its playback speed.");}}><Gauge size={18}/> Adjust selected clip speed</button><h3>Share destinations</h3><div className="export-share-grid">{["TikTok","YouTube","WhatsApp","Instagram","Facebook","Other"].map((name,i)=><button key={name} disabled><Share2 size={17}/><span>{name}</span></button>)}</div><small>Share options appear after a video has been rendered and saved to your device.</small></div></div></div>}

      </section>}

      {page === "projects" && <section className="page-content"><div className="page-title-row"><div><div className="eyebrow">YOUR CREATIONS</div><h1>My projects</h1><p>Saved work and recoverable drafts stay here until you open them.</p></div><button className="gradient-button" onClick={startNewProject}><Plus size={16}/> New project</button></div>{recoveryDraft && <div className="nexus-recovery-card"><div><span className="eyebrow">RECOVERABLE DRAFT</span><h2>{recoveryDraft.projectName || "Untitled Project"}</h2><p>Last edited {new Date(recoveryDraft.savedAt).toLocaleString()} · Not opened automatically</p></div><div className="nexus-recovery-actions"><button className="gradient-button" onClick={() => void restoreRecoveredDraft()}>Open draft</button><button className="outline-button" onClick={discardRecoveryDraft}>Discard</button></div></div>}{savedProjectDrafts.map(draft => <div className="nexus-recovery-card" key={draft.savedAt + draft.projectName}><div><span className="eyebrow">SAVED PROJECT</span><h2>{draft.projectName}</h2><p>Saved {new Date(draft.savedAt).toLocaleString()} · Manual open only</p></div><div className="nexus-recovery-actions"><button className="gradient-button" onClick={() => void restoreRecoveredDraft(draft)}>Open project</button><button className="outline-button" onClick={() => discardSavedProjectDraft(draft)}>Delete</button></div></div>)}<div className="project-filter"><button className="filter-active">All projects</button><button>Videos</button><button>Drafts</button><span>{recent.length} projects</span></div><div className="project-grid">{recent.filter(n => n.toLowerCase().includes(search.toLowerCase())).map((name, i) => <button className="project-tile" key={name} onClick={() => { projectInput.current?.click(); }}><div className={"recent-art art-" + i}><span>PROJECT / 0{i + 1}</span></div><div><b>{name}</b><small>Local project · {i === 0 ? "Today" : i === 1 ? "Yesterday" : "2 days ago"}</small></div></button>)}</div></section>}

      {page === "text-library" && <TextLibraryPage />}

      {page === "templates" && <section className="page-content"><div className="page-title-row"><div><div className="eyebrow">A LITTLE CREATIVE INSPIRATION</div><h1>Explore templates</h1><p>Choose a starting point for your next story.</p></div></div><div className="category-tabs">{["All", "Lifestyle", "Gaming", "Business", "Product", "Education", "Creator", "Events", "Sports"].map(c => <button key={c} className={templateCategory === c ? "tab-active" : ""} onClick={() => setTemplateCategory(c)}>{c}</button>)}</div><div className="template-grid">{filteredTemplates.map(t => <button className="template-card" key={t.name} onClick={() => setSelectedTemplate(t)}><div className={"template-art " + t.color} style={{background:t.gradient}}><span className="template-play"><Play size={18} fill="currentColor"/></span><small>{t.length}</small></div><div><b>{t.name}</b><small>{t.type} · {t.ratio} · {t.filter}</small></div></button>)}</div></section>}



      {page === "settings" && <section className="page-content"><div className="page-title-row"><div><div className="eyebrow">MAKE IT YOURS</div><h1>Settings</h1><p>Manage your workspace preferences.</p></div></div><div className="settings-layout"><div className="settings-nav"><b>Preferences</b><span>Appearance</span><span>Workspace</span><span>About</span></div><div className="settings-content"><h2>Feature availability</h2><p>See which creative features are ready in your current workspace.</p>
          <div className="engine-status-grid">
            <div className="setting-row"><span><b>AI Director</b><small>Creative planning and editing guidance.</small></span><span className="setting-value">{engineAvailability ? (engineAvailability.brain.configured ? "Enhanced" : "Basic mode") : "Checking…"}</span></div>
            <div className="setting-row"><span><b>Image creation</b><small>Create visuals for your scenes and overlays.</small></span><span className="setting-value">{engineAvailability ? (engineAvailability.engines?.image?.verified ? "Verified" : engineAvailability.engines?.image?.configured || workerHealth?.ok ? "Configured · unverified" : "Fallback mode") : "Checking…"}</span></div>
            <div className="setting-row"><span><b>Video creation</b><small>Create or prepare editable scene visuals.</small></span><span className="setting-value">{engineAvailability ? (engineAvailability.engines?.video?.verified ? "Verified" : engineAvailability.engines?.video?.configured ? "Configured · unverified" : "Fallback mode") : "Checking…"}</span></div>
            {(["audio","render","remotion","hyperframes","ffmpeg","whisper","ytdlp"] as const).map(key=>{const engine=engineAvailability?.engines?.[key];return <div className="setting-row" key={key}><span><b>{key==="ytdlp"?"Authorised media tools":key==="ffmpeg"?"Media processing":key==="remotion"?"Remotion composition":key==="hyperframes"?"Motion graphics":key==="whisper"?"Speech transcription":key==="audio"?"Audio generation":"Final rendering"}</b><small>{engine?.note||engine?.fallback||"Checking provider capability."}</small></span><span className="setting-value">{!engineAvailability?"Checking…":engine?.verified?"Verified":engine?.configured?"Configured · unverified":"Fallback mode"}</span></div>;})}
            <div className="setting-row"><span><b>Audio tools</b><small>Music beds, sound effects and voice recording.</small></span><span className="setting-value">Available</span></div>
            <div className="setting-row"><span><b>Online features</b><small>Check the availability of connected creative features.</small></span><button className="outline-button" onClick={() => { setWorkerHealth(null); checkNexusWorker().then(setWorkerHealth).catch(() => setWorkerHealth({ ok:false, status:"unavailable", message:"Online features are unavailable right now.", checkedAt:Date.now() })); }}>{workerHealth===null?"Refresh availability":workerHealth.ok?"Available":"Check again"}</button></div>
          </div>
          <h2>Appearance</h2><p>Choose how NEXUS EDITOR looks on your device.</p><div className="setting-row"><span><b>Dark appearance</b><small>Use the dark creative workspace theme.</small></span><button className={darkMode ? "toggle on" : "toggle"} onClick={() => setDarkMode(!darkMode)}><i/></button></div><div className="theme-picker-block">
            <div className="theme-picker-heading"><b>Colour theme</b><small>Pick the colour style for your entire workspace.</small></div>
            <div className="theme-options">{themes.map(t => <button key={t.id} className={theme === t.id ? "theme-option selected" : "theme-option"} onClick={() => changeTheme(t.id)} aria-pressed={theme === t.id}><span className="theme-swatches">{t.colors.map((color, i) => <i key={i} style={{ background: color }} />)}</span><span className="theme-option-name">{t.name}</span>{theme === t.id && <Check size={15} className="theme-check" />}</button>)}</div>
          </div>
          <div className="setting-row"><span><b>Workspace storage</b><small>Projects and media remain on this device.</small></span><span className="setting-value">Local</span></div><div className="setting-row"><span><b>Project format</b><small>Portable NEXUS project metadata.</small></span><span className="setting-value">.nexusproj</span></div><div className="about-card"><span className="brand-mark">N</span><div><b>NEXUS EDITOR</b><small>VELTRONIX NEXUS · Creative workspace</small></div></div></div></div></section>}
      {pendingLeaveAction && <div className="nexus-leave-project-overlay" role="presentation"><section className="nexus-leave-project-dialog" role="dialog" aria-modal="true" aria-labelledby="nexus-leave-title"><div className="nexus-leave-project-icon"><FolderOpen size={22}/></div><span className="eyebrow">PROJECT CHECKPOINT</span><h2 id="nexus-leave-title">{pendingLeaveAction.kind === "new" ? "Start a fresh project?" : "Leave this project?"}</h2><p>{pendingLeaveAction.kind === "new" ? "Save a portable project backup before clearing this workspace, or deliberately discard this edit and start fresh." : "Your latest edit can stay as a recovery draft on this device. It will appear on Home for you to open manually, or you can export a portable project backup."}</p><div className="nexus-leave-project-actions"><button className="outline-button" onClick={()=>setPendingLeaveAction(null)}>Stay here</button><button className="leave-without-save" onClick={()=>void finishPendingLeave(false)}>{pendingLeaveAction.kind === "new" ? "Discard & start fresh" : "Leave & keep recovery draft"}</button><button className="gradient-button" onClick={()=>void finishPendingLeave(true)}>Save project &amp; {pendingLeaveAction.kind === "new" ? "start new" : "leave"}</button></div></section></div>}
      {selectedTemplate && <div className="nexus-template-preview-overlay" onClick={() => setSelectedTemplate(null)}><section className="nexus-template-preview" role="dialog" aria-modal="true" aria-label={selectedTemplate.name + " template preview"} onClick={event => event.stopPropagation()}>
        <button className="nexus-template-preview-close" onClick={() => setSelectedTemplate(null)} aria-label="Close template preview"><X size={19}/></button>
        <div className={"nexus-template-preview-art " + selectedTemplate.color} style={{background:selectedTemplate.gradient}}><span>{selectedTemplate.type.toUpperCase()} TEMPLATE</span><b>{selectedTemplate.title}</b><small>{selectedTemplate.subtitle}</small></div>
        <div className="nexus-template-preview-copy"><div className="eyebrow">TEMPLATE PREVIEW</div><h2>{selectedTemplate.name}</h2><p>{selectedTemplate.type} · {selectedTemplate.length} · {selectedTemplate.ratio} · {selectedTemplate.filter}</p><div className="nexus-template-preview-slots"><span>01 · Opening title</span><span>02 · Main story</span><span>03 · Closing message</span></div><p className="nexus-template-preview-note">All text layers stay editable. You can add your own footage, photos, audio and effects in Studio.</p>
          <div className="nexus-template-preview-actions"><button className="outline-button" onClick={() => { applyCreativeTemplate(selectedTemplate); setSelectedTemplate(null); }}>Use in current project</button><button className="gradient-button" onClick={() => { if ((clips.length || textLayers.length || imageLayers.length) && !window.confirm("Start a new template project? Your current timeline will be cleared, but imported media stays in the media library.")) return; startTemplateProject(selectedTemplate); setSelectedTemplate(null); }}>Start new project <ArrowRight size={15}/></button></div>
        </div>
      </section></div>}
      {publishFlowOpen && <Suspense fallback={<div className="nexus-ai-inline">Opening publish workspace…</div>}><PublishFlow projectName={projectName} onClose={()=>setPublishFlowOpen(false)} onRenderVideo={async()=>{const blob=await startVideoExport({returnBlob:true});if(!blob)return null;const extension=blob.type.toLowerCase().includes("mp4")?"mp4":"webm";return new File([blob],makeExportFilename(projectName,extension),{type:blob.type||(extension==="mp4"?"video/mp4":"video/webm")});}} /></Suspense>}
      {<nav className="nexus-mobile-nav" aria-label="Main navigation">{[{id:"home",label:"Home",icon:Home},{id:"editor",label:"Editor",icon:Clapperboard},{id:"text-library",label:"Text Library",icon:Type},{id:"for-you",label:"For You",icon:Compass},{id:"templates",label:"Templates",icon:Grid2X2},{id:"profile",label:"My Profile",icon:UserCircle}].map(item=>{const Icon=item.icon;return <button key={item.id} className={page===item.id?"active":""} onClick={()=>requestPageChange(item.id as Page)}><Icon size={19}/><span>{item.label}</span></button>;})}</nav>}
      <footer className="app-footer"><span>© VELTRONIX NEXUS</span><span>CREATE · EDIT · INSPIRE</span></footer>
    </main>
  </div>;
}
