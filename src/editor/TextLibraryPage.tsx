import { useEffect, useMemo, useState } from "react";
import { Search, Star, SlidersHorizontal, Sparkles, Type, Layers3, Captions, WandSparkles, Zap, Shapes, Image, ChevronRight, X, Check } from "lucide-react";
import "./text-library.css";

type LibraryItem = { name: string; category: string; description: string; sample?: string };
const fontGroups: Record<string, string[]> = {
  Trending: ["Inter","Poppins","Montserrat","Outfit","Manrope","DM Sans","Urbanist","Plus Jakarta Sans","Figtree","General Sans","Sora","Instrument Sans"],
  "Sans Serif": ["Roboto","Open Sans","Lato","Nunito","Raleway","Work Sans","Mulish","Cabin","Assistant","Source Sans Pro","Noto Sans","Hind","Karla","Maven Pro","Rubik","M PLUS Rounded","Arimo","Catamaran","Heebo","Questrial"],
  Serif: ["Georgia","Times New Roman","Merriweather","Lora","Playfair Display","Libre Baskerville","Arvo","Domine","Spectral","Cardo","EB Garamond","Crimson Text","Cormorant Garamond","Gentium Book Plus","Alegreya"],
  Handwriting: ["Pacifico","Dancing Script","Great Vibes","Caveat","Satisfy","Sacramento","Allura","Alex Brush","Yellowtail","Kaushan Script","Cookie","Marck Script","Parisienne","Indie Flower","Shadows Into Light"],
  Display: ["Bebas Neue","Anton","Oswald","Barlow Condensed","Archivo Black","Alfa Slab One","Changa One","Passion One","Bungee","Staatliches","Russo One","Black Han Sans"],
  Cinematic: ["Cinzel","Cinzel Decorative","Trajan Pro","DM Serif Display","Bellefair","Forum","Prata","Vidaloka","Bodoni Moda","Cormorant SC"],
  Gaming: ["Orbitron","Audiowide","Teko","Exo","Oxanium","Rajdhani","Quantico","Aldrich","Chakra Petch","Black Ops One"],
  Futuristic: ["Space Grotesk","Space Mono","Electrolize","Michroma","Syncopate","Tomorrow","Major Mono Display","Jura","Zen Dots","Exo 2"],
  Luxury: ["Didot","Bodoni","Marcellus","Rosarivo","Belleza","Tenor Sans","Cormorant","Abril Fatface"],
  "Cartoon & Fun": ["Baloo","Fredoka","Luckiest Guy","Bangers","Sniglet","Chewy","Bubblegum Sans","Jua"]
};

const googleFontAliases: Record<string, string> = {
  "Source Sans Pro": "Source Sans 3", "M PLUS Rounded": "M PLUS Rounded 1c",
  "Gentium Book Plus": "Gentium Plus", "Baloo": "Baloo 2",
  "Cormorant": "Cormorant Garamond", "Bodoni": "Bodoni Moda",
  "Didot": "Bodoni Moda", "Trajan Pro": "Cinzel"
};
const googleFontFamilies = new Set([
  "Inter","Poppins","Montserrat","Outfit","Manrope","DM Sans","Urbanist","Plus Jakarta Sans","Figtree","Sora","Instrument Sans",
  "Roboto","Open Sans","Lato","Nunito","Raleway","Work Sans","Mulish","Cabin","Assistant","Source Sans 3","Noto Sans","Hind","Karla","Maven Pro","Rubik","M PLUS Rounded 1c","Arimo","Catamaran","Heebo","Questrial",
  "Merriweather","Lora","Playfair Display","Libre Baskerville","Arvo","Domine","Spectral","Cardo","EB Garamond","Crimson Text","Cormorant Garamond","Gentium Plus","Alegreya",
  "Pacifico","Dancing Script","Great Vibes","Caveat","Satisfy","Sacramento","Allura","Alex Brush","Yellowtail","Kaushan Script","Cookie","Marck Script","Parisienne","Indie Flower","Shadows Into Light",
  "Bebas Neue","Anton","Oswald","Barlow Condensed","Archivo Black","Alfa Slab One","Changa One","Passion One","Bungee","Staatliches","Russo One","Black Han Sans",
  "Cinzel","Cinzel Decorative","DM Serif Display","Bellefair","Forum","Prata","Vidaloka","Bodoni Moda","Cormorant SC",
  "Orbitron","Audiowide","Teko","Exo","Oxanium","Rajdhani","Quantico","Aldrich","Chakra Petch","Black Ops One",
  "Space Grotesk","Space Mono","Electrolize","Michroma","Syncopate","Tomorrow","Major Mono Display","Jura","Zen Dots","Exo 2",
  "Marcellus","Rosarivo","Belleza","Tenor Sans","Abril Fatface","Fredoka","Luckiest Guy","Bangers","Sniglet","Chewy","Bubblegum Sans","Jua"
]);
const fontFamilyFor = (name: string) => googleFontAliases[name] || (googleFontFamilies.has(name) ? name : name);
const fontStackFor = (name: string) => {
  const category = Object.entries(fontGroups).find(([, names]) => names.includes(name))?.[0];
  const fallback = category === "Serif" || category === "Cinematic" || category === "Luxury"
    ? "serif" : category === "Handwriting" ? "cursive" : "sans-serif";
  return '"' + fontFamilyFor(name) + '", ' + fallback;
};
const fontSourceFor = (name: string) => googleFontAliases[name]
  ? "Google Fonts alternative"
  : googleFontFamilies.has(name) ? "Google Fonts" : "Device font / fallback";

const templateGroups: Record<string, string[]> = {
  "Social Media": ["Viral Hook","Story Announcement","Reels Cover","TikTok Title","Instagram Quote","New Post Alert","Follow Reminder","Comment Prompt","Swipe Up","Trending Now","Daily Vlog","Creator Intro","Challenge Accepted","Before & After","Get Ready With Me","Photo Dump","Weekend Recap","Mini Tutorial","Reaction Clip","Link In Bio","New Episode","Q&A Time","Behind The Scenes","Community Update","Save This Post"],
  YouTube: ["Subscribe Banner","New Video","Channel Intro","Video Chapters","Thumbnail Impact","Like & Comment","Coming Up Next","New Series","Creator Milestone","Live Now","Stream Starting","Episode Title","Review Card","Top 5 List","Tutorial Cover","Reaction Title","Channel Update","End Screen","Watch Next","Premiere Tonight","Big Reveal","YouTube Shorts","Podcast Episode","Unboxing","Thank You"],
  Business: ["Sale Banner","Product Launch","Limited Offer","New Collection","Brand Story","Customer Review","Service Spotlight","Company Update","Business Promo","Price Drop","Special Offer","Now Available","Book A Call","Our Mission","Team Introduction","Case Study","Client Feedback","Grand Opening","Event Invitation","Feature Highlight","Store Announcement","Weekly Deals","New Location","Professional Quote","Contact Us"],
  Gaming: ["Game Start","Victory Screen","Player Intro","Match Highlights","Level Up","Boss Battle","New Season","Rank Up","Live Stream","Squad Goals","MVP Moment","Game Over","Achievement","Tournament Day","Clutch Play","Final Round","Loading Screen","Player Stats","Team Reveal","Epic Win","New Update","Patch Notes","Esports Intro","Versus Screen","GG Moment"],
  Cinematic: ["Movie Intro","Main Title","Chapter One","Opening Credits","Coming Soon","The Final Scene","Epic Reveal","Dark Title","Film Festival","Story Begins","End Credits","Character Intro","Scene Transition","Dramatic Quote","Mystery Title","Documentary Cover","Trailer Moment","The Journey","A New Era","Final Chapter","Cinematic Quote","Series Premiere","Feature Presentation","Title Sequence","Legacy"],
  Vlog: ["Travel Vlog","Day In My Life","Morning Routine","Weekend Diary","City Guide","Food Adventure","Get Ready","Daily Recap","My Journey","Vlog Episode","Road Trip","Study Day","Behind The Camera","Life Update","Packing List","Travel Diary","Cafe Hopping","A Day Out","Home Tour","Monthly Reset","Night Routine","Vlogmas","Mini Moments","Our Weekend","Memories"],
  Sports: ["Goal Alert","Match Day","Game Highlights","Player Spotlight","Final Score","Team Lineup","Match Recap","Road To Victory","Training Day","Champions","Transfer News","Player Of The Match","Derby Day","Kick Off","Half Time","Full Time","Top Scorer","Season Review","Next Match","Victory Moment","Sports News","Team Announcement","Game Stats","Big Win","Countdown"],
  Music: ["New Single","Album Release","Now Playing","Tracklist","Music Video","Tour Announcement","Live Session","Artist Spotlight","Lyrics Card","New Beat","Studio Session","Out Now","Premiere","Behind The Music","Playlist Cover","Concert Night","Release Date","Mixtape Cover","Sound Check","New Project","Listen Now","Featured Artist","Track Preview","Music Quote","Encore"],
  Education: ["Lesson One","Study Notes","Quick Tip","Key Concept","Explainer","Did You Know","Revision Time","Step By Step","Class Notes","Learning Goal","Science Fact","Math Trick","History Moment","Word Of The Day","Exam Prep","Study With Me","Topic Overview","Important Point","Quick Recap","Knowledge Check","Tutorial","Chapter Summary","Learning Journey","Practice Time","Homework Help"],
  Events: ["Birthday Party","Wedding Day","Save The Date","Graduation","Baby Shower","Anniversary","Party Invitation","Special Guest","Event Countdown","You're Invited","Celebration","Thank You Card","Meet The Couple","Big Day","Party Tonight","Venue Reveal","Date Announcement","Festival Day","Award Night","Family Reunion","Engagement","Welcome Sign","Milestone","Ceremony","After Party"],
  "Tech & Startup": ["Startup Launch","Product Update","App Feature","Tech News","Innovation","Coming Soon","Build In Public","Roadmap","Version Update","New Feature","AI Explained","Product Demo","Launch Day","Founder Story","Beta Access","Tech Talk","Digital Future","Our Platform","How It Works","Release Notes","Team Vision","Product Tour","What's New","Future Ready","Behind The Build"],
  "Memes & Fun": ["Bruh Moment","Plot Twist","Wait For It","No Way","Expectation vs Reality","POV","That Feeling","Big Mood","Me Every Time","Relatable","Certified Classic","Unexpected","Main Character","It's Giving","One More Time","The Audacity","Say Less","Hold Up","Instant Regret","We Move","Mood Today","Tell Me Why","Not Again","Absolutely Not","Mic Drop"]
};
const presetNames = ["Viral Hook","TikTok Classic","MrBeast Inspired","Reels Premium","Startup Launch","Movie Title","Victory Royale","Cyberpunk","Album Cover","Gold Luxury","Clean Creator","Bold Impact","Neon Pop","Soft Editorial","Minimal Quote","Sports Hype","Podcast Cover","Wedding Elegance","Retro Wave","Glitch Title","Pastel Dream","Breaking News","Karaoke Highlight","Documentary","Luxury Serif","Comic Burst","Tech Grid","Horror Title","Anime Intro","Motivation Reel"];
const captionNames = ["TikTok Classic","TikTok Bold","TikTok Pop","TikTok Neon","Instagram Minimal","Vlogger Clean","Podcast Clean","Esports Pro","Netflix Style","Corporate Clean","Karaoke Modern","Educational Basic","Kinetic Captions","Luxury Gold","Word Highlight","Speaker Color","Minimal Lower Third","Bold Center","Soft Subtitle","Creator Pop","Cinematic Subtle","Music Bounce","Gaming Impact","Clean Transcript","High Contrast"];
const animationNames = ["Fade In","Soft Fade In","Fast Fade In","Blur Fade In","Bright Fade","Zoom In","Zoom Center","Zoom Burst","Smooth Zoom","Elastic Zoom","Slide Left","Slide Right","Slide Up","Slide Down","Bounce In","Pop In","Typewriter","Word Reveal","Character Reveal","Rotate In","Flip In","Rise In","Drop In","Wipe In","Glow In","Fade Out","Zoom Out","Slide Out Left","Slide Out Right","Bounce Exit","Pop Exit","Rotate Exit","Dissolve Out","Blur Out","Shrink Out","Float Loop","Pulse Loop","Glow Pulse","Flicker Loop","Wave Loop","Heartbeat","Neon Blink","Color Shift","Drift","Shake","Swing","Social Pop","Caption Karaoke","Word Stagger","Gaming Glitch","Cinematic Sweep","Combo Reveal"];
const effectNames = ["Soft Glow","Neon Glow","Outer Glow","Inner Glow","Double Outline","Bold Stroke","Drop Shadow","Long Shadow","Soft Shadow","Sunrise Gradient","Ocean Gradient","Metallic Gold","Chrome","Rose Gold","Frosted Glass","Liquid Glass","Extrude","3D Depth","RGB Split","Digital Glitch","Fire Text","Frozen Text","Electric Arc","Sparkles","Hologram","Matrix Code","Smoke Text","Ink Splash","Liquid Morph","Prism Shine","Bevel","Emboss","Color Fill","Gradient Stroke","Retro Print"];
const backgroundNames = ["Solid","Linear Gradient","Radial Gradient","Sunset Blend","Aurora Blend","Frosted Glass","Neon Panel","Dark Card","Light Card","Rounded Label","Speech Bubble","Glow Box","Tag Label","Highlight Marker","Metallic Plate","Soft Blur","Grid Tech","Gaming HUD","Luxury Marble","Paper Texture"];
const aiFontNames = ["Luxury Fashion","Football Highlight","Horror Movie","Wedding Invitation","Cartoon Kids","Cyberpunk","Anime Intro","Gaming Stream","Motivation Reel","Podcast Cover","Business Promotion","Travel Vlog","Technology Startup","Rap Music Video","Cinematic Trailer"];
const sections = [
  { id:"fonts", label:"Fonts", icon:Type, description:"Type families for every visual style." },
  { id:"templates", label:"Templates", icon:Layers3, description:"Ready-made editable text compositions." },
  { id:"presets", label:"Presets", icon:Sparkles, description:"One-tap typography treatments." },
  { id:"captions", label:"Captions", icon:Captions, description:"Caption looks for creators and storytellers." },
  { id:"animations", label:"Animations", icon:Zap, description:"Motion styles for text layers." },
  { id:"effects", label:"Effects", icon:WandSparkles, description:"Glow, depth, gradients and creative finishes." },
  { id:"backgrounds", label:"Backgrounds", icon:Shapes, description:"Panels, labels and text backplates." },
  { id:"stickers", label:"Stickers", icon:Image, description:"Decorative accents and creator graphics." },
  { id:"ai-fonts", label:"AI Fonts", icon:WandSparkles, description:"Prompt-led editable font style concepts." }
] as const;
const groupsFor = (section: string): Record<string,string[]> => {
  if (section==="fonts") return fontGroups;
  if (section==="templates") return templateGroups;
  if (section==="presets") return {Trending:presetNames.slice(0,10),TikTok:presetNames.slice(1,8),YouTube:presetNames.slice(0,8),Business:presetNames.slice(4,12),Cinematic:presetNames.slice(5,10),Gaming:presetNames.slice(6,9),Premium:presetNames.slice(8,16)};
  if (section==="captions") return {Social:captionNames.slice(0,8),Creator:captionNames.slice(5,12),Gaming:captionNames.slice(7,14),Cinematic:captionNames.slice(8,15),Business:captionNames.slice(9,16),Music:captionNames.slice(10,18),Education:captionNames.slice(11,19),Premium:captionNames.slice(12,20)};
  if (section==="animations") return {"In":animationNames.slice(0,24),Out:animationNames.slice(25,36),Loop:animationNames.slice(36,46),"Social & Cinematic":animationNames.slice(46)};
  if (section==="effects") return {Glow:effectNames.slice(0,4),"Outline & Shadow":effectNames.slice(4,9),Gradient:effectNames.slice(9,12),Metallic:effectNames.slice(12,14),Glass:effectNames.slice(14,16),"3D & Glitch":effectNames.slice(16,20),"Special FX":effectNames.slice(20)};
  if (section==="backgrounds") return {Solid:["Solid"],Gradient:["Linear Gradient","Radial Gradient","Sunset Blend","Aurora Blend"],Glass:["Frosted Glass","Liquid Glass"],Neon:["Neon Panel","Glow Box"],Corporate:["Light Card","Dark Card","Rounded Label"],Gaming:["Grid Tech","Gaming HUD"],Luxury:["Luxury Marble","Metallic Plate"],Shapes:["Speech Bubble","Tag Label","Highlight Marker"]};
  if (section==="ai-fonts") return {"Social Media":aiFontNames.slice(0,5),Gaming:aiFontNames.slice(5,8),Business:aiFontNames.slice(9,13),Cinematic:aiFontNames.slice(13)};
  return {Reactions:["Like","Love","Wow","Laugh","Celebrate","Fire","Clap","Star"],Creator:["Camera","Microphone","Subscribe","Record","Play","Comment","Share","Follow"],Shapes:["Arrow","Circle","Star","Heart","Speech Bubble","Underline"],Gaming:["GG","Victory","Level Up","MVP","Power Up","Game On"]};
};
const itemDescription = (name:string, section:string) => section==="fonts" ? "Font family · adjustable weight and spacing" : section==="templates" ? "Editable title layout · typography and colour settings" : section==="animations" ? "Motion preset · timing and easing controls" : section==="effects" ? "Visual treatment · adjustable intensity" : section==="captions" ? "Caption treatment · highlight and alignment options" : section==="ai-fonts" ? "Prompt style · editable output configuration" : "Text asset · customizable appearance";
export default function TextLibraryPage() {
  const [activeSection,setActiveSection] = useState<string>("fonts");
  const [activeCategory,setActiveCategory] = useState("All");
  const [query,setQuery] = useState("");
  const [favorites,setFavorites] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("nexus-text-library-favorites") || "[]") as string[]; }
    catch { return []; }
  });
  const [showFavorites,setShowFavorites] = useState(false);
  const [selected,setSelected] = useState<LibraryItem|null>(null);
  const groups = groupsFor(activeSection);
  useEffect(() => {
    const families = [...googleFontFamilies];
    // Keep each stylesheet request small and independent so one oversized URL
    // cannot prevent the entire catalogue from loading on mobile networks.
    for (let offset = 0; offset < families.length; offset += 18) {
      const batch = families.slice(offset, offset + 18);
      const id = "nexus-text-library-fonts-" + Math.floor(offset / 18);
      if (document.getElementById(id)) continue;
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?" + batch.map((family) => "family=" + encodeURIComponent(family)).join("&") + "&display=swap";
      document.head.appendChild(link);
    }
  }, []);
  useEffect(() => {
    try { localStorage.setItem("nexus-text-library-favorites", JSON.stringify(favorites)); }
    catch { /* Favorites remain usable for this session when storage is unavailable. */ }
  }, [favorites]);
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setSelected(null); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);
  const items = useMemo(() => Object.entries(groups).flatMap(([category,names])=>names.map(name=>({name,category,description:itemDescription(name,activeSection)}))).filter(item=>(activeCategory==="All"||item.category===activeCategory)&&(showFavorites?favorites.includes(activeSection+":"+item.name):true)&&item.name.toLowerCase().includes(query.toLowerCase())),[groups,activeCategory,activeSection,query,showFavorites,favorites]);
  const categories = ["All",...Object.keys(groups)];
  const toggleFavorite = (item:LibraryItem) => { const key=activeSection+":"+item.name; setFavorites(old=>old.includes(key)?old.filter(x=>x!==key):[...old,key]); };
  return <section className="page-content text-library-page">
    <div className="text-library-heading"><div><div className="eyebrow">NEXUS CREATIVE ASSETS</div><h1>Text Library</h1><p>Browse and save typography assets. Editing and applying assets happens in the editor, not on this page.</p></div><div className="text-library-count"><b>{items.length}</b><span>{showFavorites?"saved items":"items in this view"}</span></div></div>
    <div className="text-library-toolbar"><label className="text-library-search"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search the text library…"/>{query&&<button onClick={()=>setQuery("")} aria-label="Clear search"><X size={15}/></button>}</label><button className={showFavorites?"text-library-filter active":"text-library-filter"} onClick={()=>setShowFavorites(v=>!v)}><Star size={16} fill={showFavorites?"currentColor":"none"}/> Favorites <span>{favorites.length}</span></button></div>
    <div className="text-library-layout">
      <aside className="text-library-sidebar" aria-label="Text library categories">{sections.map(section=>{const Icon=section.icon;return <button key={section.id} className={activeSection===section.id?"active":""} onClick={()=>{setActiveSection(section.id);setActiveCategory("All");setShowFavorites(false);}}><Icon size={17}/><span>{section.label}</span><ChevronRight size={14}/></button>})}</aside>
      <div className="text-library-content"><div className="text-library-section-head"><div><h2>{sections.find(s=>s.id===activeSection)?.label}</h2><p>{sections.find(s=>s.id===activeSection)?.description}</p></div><span>{items.length} results</span></div>
        <div className="text-library-categories">{categories.map(category=><button key={category} className={activeCategory===category?"active":""} onClick={()=>setActiveCategory(category)}>{category}</button>)}</div>
        <div className="text-library-grid">{items.map((item,index)=>{const favorite=favorites.includes(activeSection+":"+item.name);return <article className={"text-library-card "+(activeSection==="fonts"?"font-card":"")} key={item.category+item.name}><button className="text-library-favorite" onClick={()=>toggleFavorite(item)} aria-label={favorite?"Remove favorite":"Add favorite"}><Star size={15} fill={favorite?"currentColor":"none"}/></button><button className="text-library-card-open" onClick={()=>setSelected(item)}><div className={"text-library-art art-"+(index%8)}>{activeSection==="fonts"?<span style={{fontFamily:fontStackFor(item.name)}}>Aa Bb 0123</span>:<><small>{item.category.toUpperCase()}</small><strong>{item.name}</strong></>}</div><div className="text-library-card-meta"><b>{item.name}</b><span>{activeSection==="fonts"?fontSourceFor(item.name):item.category}</span></div></button></article>})}</div>
        {items.length===0&&<div className="text-library-empty"><Search size={26}/><b>No matching assets</b><span>Try another search or category.</span><button onClick={()=>{setQuery("");setActiveCategory("All");setShowFavorites(false);}}>Clear filters</button></div>}
      </div>
    </div>
    {selected&&<div className="text-library-modal-backdrop" role="presentation" onClick={()=>setSelected(null)}><section className="text-library-modal" role="dialog" aria-modal="true" aria-label={selected.name+" details"} onClick={e=>e.stopPropagation()}><button className="text-library-modal-close" onClick={()=>setSelected(null)} aria-label="Close details"><X size={18}/></button><div className="eyebrow">LIBRARY ITEM</div><h2>{selected.name}</h2><p>{selected.description}</p><div className="text-library-modal-preview" style={activeSection==="fonts"?{fontFamily:fontStackFor(selected.name)}:undefined}>{activeSection==="fonts"?"Aa Bb 0123":selected.name}</div><div className="text-library-modal-actions"><button className="text-library-secondary" onClick={()=>toggleFavorite(selected)}><Star size={15}/> {favorites.includes(activeSection+":"+selected.name)?"Saved":"Save favorite"}</button><button className="text-library-primary" onClick={()=>setSelected(null)}><Check size={15}/> Done</button></div><small className="text-library-modal-note">{activeSection==="fonts"?fontSourceFor(selected.name)+" · Font catalogue entry. Interactive text editing and live canvas preview belong in the editor.":"Catalogue reference only. Applying assets to a project is reserved for the editor integration stage; this page does not edit a canvas or project."}</small></section></div>}
  </section>;
}
