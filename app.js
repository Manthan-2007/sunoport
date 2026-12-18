'use strict';
// Content-based ranking. Each interaction changes the importance of shared features.
function mix(pool,history,fresh=false,rand=Math.random){
 const weights=new Map();
 for(const h of Object.values(history)){
  const score=(h.like?6:0)+Math.min(h.ends,4)*2-Math.min(h.skips,4)*2;
  for(const feature of h.track.keys) weights.set(feature,(weights.get(feature)||0)+score);
 }
 const ranked=pool.map(t=>{
  const h=history[t.id];
  return {t,known:!!h?.played,score:t.keys.reduce((n,k)=>n+(weights.get(k)||0),0)+rand()*4+(h?.like?4:0)-(h?.skips||0)*3};
 }).sort((a,b)=>b.score-a.score);
 const unseen=ranked.filter(x=>!x.known), familiar=ranked.filter(x=>x.known),out=[];
 if(fresh)return unseen.map(x=>x.t);
 while(unseen.length||familiar.length){
  const batch=unseen.length&&(!familiar.length||out.length%2===0)?unseen:familiar;
  const index=batch.length>1&&out.length%7===6?Math.floor(rand()*batch.length):0;
  out.push(batch.splice(index,1)[0].t);
 }
 return out;
}
// Manually checked label and artist videos. Never infer an official video from a title.
const selections=[
 ['Bollywood love songs','Tum Hi Ho|Chahun Main Ya Naa|Shayad|Phir Bhi Tumko Chaahunga|Soch Na Sake|Kesariya|Apna Bana Le'],
 ['Aashiqui 2 • Highlights','Tum Hi Ho|Sunn Raha Hai|Chahun Main Ya Naa'],
 ['Diljit Dosanjh • Essentials','Born To Shine|G.O.A.T.|Lover'],
 ['Punjabi favourites','Pasoori|Lover|Born To Shine|G.O.A.T.'],
 ['Gujarati favourites','Khalasi|Vhalam Aavo Ne|Nayan Ne Bandh Rakhine'],
 ['Global pop','Shape of You|Dynamite|Blinding Lights|Perfect|Butter|Calm Down|Despacito'],
 ['Coke Studio picks','Khalasi|Pasoori'],
 ['Arijit Singh • Essentials','Kesariya|Tum Hi Ho|Apna Bana Le|Shayad|Soch Na Sake|Chahun Main Ya Naa|Phir Bhi Tumko Chaahunga']
];
const official=[
 ['Tum Hi Ho','Arijit Singh','Aashiqui 2','Umqb9KENgmk','तुम ही हो आशिकी 2 अरिजीत सिंह'],
 ['Chahun Main Ya Naa','Arijit Singh & Palak Muchhal','Aashiqui 2','VdyBtGaspss','chahu main ya na'],
 ['Sunn Raha Hai','Ankit Tiwari','Aashiqui 2','z3UHfi9vpbc','sun raha hai na tu'],
 ['Kesariya','Arijit Singh','Brahmastra','BddP6PYo2gs','केसरिया'],
 ['Apna Bana Le','Arijit Singh & Sachin-Jigar','Bhediya','u2NAuswnTKs'],
 ['Shayad','Arijit Singh','Love Aaj Kal','MJyKN-8UncM'],
 ['Soch Na Sake','Arijit Singh & Tulsi Kumar','Airlift','MRtRcTfszjY'],
 ['Phir Bhi Tumko Chaahunga','Arijit Singh & Shashaa Tirupati','Half Girlfriend','tM2-J3_zi8U','phir bhi tumko chahunga'],
 ['Lover','Diljit Dosanjh','Punjabi','mH_LFkWxpI0'],
 ['G.O.A.T.','Diljit Dosanjh','Punjabi','cl0a3i2wFcc','goat'],
 ['Born To Shine','Diljit Dosanjh','Punjabi','dCmp56tSSmA'],
 ['Pasoori','Ali Sethi & Shae Gill','Punjabi · Coke Studio','5Eqb_-j3FDA'],
 ['Khalasi','Aditya Gadhvi & Achint','Gujarati · Coke Studio','t7wSjy9Lv-o','gotilo ખલાસી ગોતીલો'],
 ['Vhalam Aavo Ne','Jigardan Gadhavi','Gujarati · Love Ni Bhavai','5gIpqS-Qpzw'],
 ['Nayan Ne Bandh Rakhine','Darshan Raval','Gujarati','8pfdxZAvKoU'],
 ['Why This Kolaveri Di','Dhanush','Tamil · 3','5DK-ZWyxZ8k'],
 ['Hanuman Chalisa','Hariharan','Hindi · Devotional','LUx8wlA_dk8','हनुमान चालीसा'],
 ['Perfect','Ed Sheeran','English pop','2Vv-BfVoq4g'],
 ['Shape of You','Ed Sheeran','English pop','JGwWNGJdvx8'],
 ['Blinding Lights','The Weeknd','English pop','4NRXx6U8ABQ'],
 ['Dynamite','BTS','K-pop','gdZLi9oWNZg'],
 ['Butter','BTS','K-pop','WMweEpGlu_U'],
 ['Calm Down','Rema','Afrobeats','CQLsdm1ZYAw'],
 ['Despacito','Luis Fonsi & Daddy Yankee','Latin','FXovf5dsRTw']
].map(([name,artist,genre,video,alias=''],i)=>{
 const keys=['artist:'+artist.split(' & ')[0],genre,...(i<8?['Hindi','Bollywood']:[])];
 return {name,artist,genre,video,keys,id:'yt:'+video,alias};
});
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
const version=/\b(cover|instrumental|piano|tribute|karaoke|remix|rework|sped up|slowed|reverb|lo fi|lofi|mashup|mash up|bootleg|ringtone|guitar|flute|unplugged|acoustic|live|flip|edit|remake|theme|reprise|8d|nightcore|rendition|version|mix|medley)\b/i;
function clean(items,term=''){
 const seen=new Set(),intent=norm(term).match(version)?.[0];
 return items.filter(t=>{
 const n=norm(t.name),v=n.match(version)?.[0];
 if(intent?!n.includes(intent):v)return false;
 const key=norm(t.name.replace(/\([^)]*\)|\[[^\]]*\]/g,'').replace(/\s+-\s+.*$/,'')).replace(/\s/g,'');
 if(!key||seen.has(key))return false;
 seen.add(key);return true;
 });
}
function findOfficial(term){
 const q=norm(term).replace(/\b(official|full|audio|video|lyrics|song|songs|original|hd)\b/g,' ').replace(/\s+/g,' ').trim();
 if(!q||version.test(q))return [];
 if(q==='k pop')return official.filter(t=>t.genre==='K-pop');
 const exact=official.find(t=>norm(t.name)===q);
 if(exact)return [exact];
 return official.filter(t=>{
 const data=norm([t.name,t.artist,t.genre,t.alias,...t.keys].join(' '));
 return q.split(' ').every(w=>data.includes(w));
 });
}
function playlists(hits){
 return selections.map(([name,names])=>({name,tracks:names.split('|').map(n=>official.find(t=>t.name===n))}))
 .map(p=>({...p,score:p.tracks.filter(t=>hits.includes(t)).length}))
 .filter(p=>p.score).sort((a,b)=>b.score-a.score).slice(0,3);
}
if(typeof module!=='undefined')module.exports=Object.assign(mix,{official,findOfficial,clean,playlists});
if(typeof document!=='undefined'){
const $=s=>document.querySelector(s),el=(tag,text,cls)=>{const x=document.createElement(tag);x.textContent=text||'';if(cls)x.className=cls;return x};
const audio=new Audio(),list=$('#list'),notice=$('#notice'),seek=$('#seek'),tabs=[...document.querySelectorAll('nav button')],query=$('input[type=search]');
const base='https://api.audius.co/v1/tracks/',catalog=new Map();
let history={},view=0,shown=[],queue=[],current,chart=[],request=0,started=false,credited=false;
try{history=JSON.parse(localStorage.getItem('sunoport1')||'{}')}catch{}
for(const h of Object.values(history))if(!h.track.local)catalog.set(h.track.id,h.track);
function update(t,action){
 const h=history[t.id]??={track:t,ends:0,skips:0,like:false};
 if(action==='like')h.like=!h.like;
 else if(action==='played')h.played=Date.now();
 else h[action]++;
 try{localStorage.setItem('sunoport1',JSON.stringify(history))}catch{notice.textContent='Browser storage unavailable. Changes may be temporary.'}
}
function clock(s){return Number.isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00'}
async function load(term='',cancel){
 const timeout=AbortSignal.timeout(12000);
 const signal=cancel&&AbortSignal.any?AbortSignal.any([cancel,timeout]):timeout;
 const res=await fetch(base+(term?'search?query='+encodeURIComponent(term):'trending?time=week')+'&limit=50&app_name=Sunoport',{signal});
 if(!res.ok)throw Error(res.status);
 const result=[];
 for(const x of (await res.json()).data){
 if(!/^[a-zA-Z0-9_-]+$/.test(x.id)||x.is_streamable===false||x.is_stream_gated||x.stream_conditions||x.is_delete||x.is_unlisted)continue;
 const artist=x.user?.name||'Unknown artist',genre=x.genre||'',art=x.artwork?.['150x150'];
 const t={plays:x.play_count||0,id:'a:'+x.id,name:x.title||'Untitled',artist,genre,art:art?.startsWith('https://')?art:'',duration:x.duration,url:base+x.id+'/stream?app_name=Sunoport',keys:['artist:'+artist,...[genre,x.mood,...(x.tags||'').split(',').slice(0,4)].filter(Boolean).map(k=>k.trim().toLowerCase())]};
 catalog.set(t.id,t);result.push(t);
 }
 return result;
}
function describe(t,node){
 node.replaceChildren(el('b',t.name),el('em',[t.artist,t.genre,t.video?'YouTube':''].filter(Boolean).join(' · ')));
}
let timer,controller,groups=new Map(),recent=[],collections=[],links=[],topSongs=[],lastMB=0;
const unique=items=>Array.from(new Map(items.map(t=>[t.id,t])).values());
official.forEach(t=>catalog.set(t.id,t));
const link=(text,url)=>{const a=el('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const musicLink=q=>'https://music.youtube.com/search?q='+encodeURIComponent(q);
query.placeholder='Search songs, artists or albums';
query.setAttribute('aria-label','Search music');
$('main > span').replaceChildren('Search uses MusicBrainz, ListenBrainz and Audius. YouTube loads when you select a video. History and likes stay in this browser. Local files must be reselected after refresh.');
const style=el('style',`
.modes{display:flex;gap:6px}.modes button{font-size:14px;padding:10px 16px}.hint{font-size:13px;color:#b5c6c3;margin:10px 0 18px;line-height:1.45}
.collection{display:flex;gap:9px;overflow-x:auto;padding:4px 0 12px}
.collection button{border-radius:14px;min-width:175px;text-align:left;padding:16px;background:linear-gradient(120deg,#18433e,#263038)}
.collection em{margin-top:7px;color:#b1ead9}
.row a{font-size:13px;white-space:nowrap}
#video{width:min(94vw,400px);position:fixed;bottom:112px;right:3%;background:#181a20;z-index:4;padding:9px;border-radius:16px;box-shadow:0 4px 32px #0009}
#video iframe{display:block;width:100%;aspect-ratio:16/9;min-height:200px;border:none}
#video button{float:right;padding:5px 13px}
#video a{display:inline-block;margin:6px}
#title{overflow-wrap:anywhere}
@media(max-width:760px){#video{bottom:130px}}
`);
document.head.append(style);
// Keep a single audio element alive across queue changes and visibility changes.
let background=true;
try{background=localStorage.getItem('sunoport-mode')!=='all'}catch{}
const eligible=t=>!background||!t.video;
const modes=el('div','','modes'),audioMode=el('button','Background audio'),allMode=el('button','All sources'),hint=el('div','','hint');
modes.append(audioMode,allMode);
$('section').before(modes,hint);
function paintMode(){
 for(const b of [audioMode,allMode]){
  const selected=(b===audioMode)===background;
  b.classList.toggle('active',selected);
  b.setAttribute('aria-pressed',String(selected));
 }
 hint.textContent=background?'Audius & local files · Keep this tab open when switching apps. YouTube videos are in All sources.':'Includes YouTube videos, which require the player to stay visible.';
 query.placeholder=background?'Search Audius and your files':'Search songs, artists or albums';
}
function changeMode(next){
 if(background===next)return;
 background=next;
 try{localStorage.setItem('sunoport-mode',next?'audio':'all')}catch{}
 if(current?.video){
  closeVideo();current=null;started=credited=false;queue=[];notice.textContent='';
  $('#info').replaceChildren(el('b','Choose a track'),el('em','Ready to play'));
  seek.value=0;$('#time').textContent='0:00 / 0:00';
 }else queue=queue.filter(eligible);
 recent=[];paintMode();
 const term=query.value.trim();
 show(term?6:view<6?view:0,term);
}
audioMode.onclick=()=>changeMode(true);
allMode.onclick=()=>changeMode(false);
paintMode();
const session=typeof navigator!=='undefined'&&navigator.mediaSession;
function seekAudio(value){
 if(!current?.video&&Number.isFinite(audio.duration)&&Number.isFinite(value))
 audio.currentTime=Math.min(audio.duration,Math.max(0,value));
}
const actions={
 play:()=>play(),pause:()=>audio.pause(),nexttrack:()=>step(1),previoustrack:()=>step(-1),
 seekto:e=>seekAudio(e.seekTime),seekbackward:e=>seekAudio(audio.currentTime-(e.seekOffset||10)),
 seekforward:e=>seekAudio(audio.currentTime+(e.seekOffset||10)),
 stop:()=>{audio.pause();seekAudio(0)}
};
function setupSession(t){
 if(!session)return;
 for(const [name,handler] of Object.entries(actions)){
  try{session.setActionHandler(name,t.video?null:handler)}catch{}
 }
 try{
  session.setPositionState();
 }catch{}
 try{
  session.metadata=t.video?null:new MediaMetadata({title:t.name,artist:t.artist,album:t.genre||'Sunoport',artwork:t.art?[{src:t.art}]:[]});
  session.playbackState='none';
 }catch{}
}
function syncPosition(){
 if(!session||!current||current.video||!Number.isFinite(audio.duration)||audio.duration<=0)return;
 try{session.setPositionState({duration:audio.duration,position:Math.min(audio.duration,audio.currentTime),playbackRate:audio.playbackRate})}catch{}
}
audio.onloadedmetadata=audio.onseeked=audio.onratechange=syncPosition;

const mbCache=new Map();
async function metadata(term,signal){
 const q=norm(term);
 if(!q||version.test(q))return [];
 if(mbCache.has(q))return mbCache.get(q);
 await new Promise(resolve=>setTimeout(resolve,Math.max(0,lastMB+1100-Date.now())));
 if(signal.aborted)return [];
 lastMB=Date.now();
 const get=async(url,options={})=>{
 const timeout=AbortSignal.timeout(6500);
 const r=await fetch(url,{...options,signal:AbortSignal.any?AbortSignal.any([signal,timeout]):timeout});
 if(!r.ok)throw Error(r.status);
 return r.json();
 };
 const queryText='(recording:"'+q+'" AND isrc:*)^4 OR recording:"'+q+'"^2 OR artist:"'+q+'" OR ('+q.split(' ').filter(x=>!['or','and','not'].includes(x)).map(w=>'"'+w+'"').join(' AND ')+')';
 const data=await get('https://musicbrainz.org/ws/2/recording/?fmt=json&limit=100&query='+encodeURIComponent(queryText));
 const rows=data.recordings.filter(r=>r.title&&r['artist-credit']?.length&&r.releases?.some(x=>x.status==='Official')&&!version.test(norm(r.disambiguation||''))&&(!r.length||r.length>60000))
 .map(r=>({artistId:r['artist-credit'][0]?.artist?.id,id:r.id,name:r.title,artist:r['artist-credit'].map(x=>x.name||x.artist.name).join(', '),score:Number(r.score),listeners:0}))
 .filter(t=>q.split(' ').every(w=>norm(t.name+' '+t.artist).includes(w))&&!version.test(norm(t.name)));
 if(rows.length)try{
 const counts=await get('https://api.listenbrainz.org/1/popularity/recording',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({recording_mbids:rows.map(t=>t.id)})});
 rows.forEach((t,i)=>t.listeners=counts[i]?.total_user_count||0);
 }catch{} // Catalogue relevance remains usable during a popularity outage.
 const rank=t=>(norm(t.name)===q?1000:0)+Math.log1p(t.listeners)*10+t.score;
 const ranked=clean(rows.sort((a,b)=>rank(b)-rank(a)));
 const precise=ranked.filter(t=>[t.name,t.name+' '+t.artist,t.artist+' '+t.name].some(x=>norm(x)===q));
 const artistMatches=ranked.filter(t=>norm(t.artist)===q);
 const best=precise.length&&(!artistMatches.length||precise[0].listeners>=artistMatches[0].listeners)?
  precise.slice(0,1):(artistMatches.length?artistMatches:ranked).slice(0,5);
 if(!signal.aborted)mbCache.set(q,best);
 return best;
}
function openCollection(p){
 clearTimeout(timer);controller?.abort();request++;groups.clear();collections=[];links=[];topSongs=[];view=7;
 query.value='';$('section').hidden=true;$('#title').textContent=p.name;$('#status').textContent='';
 shown=p.tracks;draw();
}
async function search(term,id,status){
 controller=new AbortController();
 const signal=controller.signal;
 const hits=background?[]:findOfficial(term);
 if(hits.length){
 collections=playlists(hits);
 const related=unique(collections.flatMap(p=>p.tracks)).filter(t=>!hits.includes(t));
 shown=[...hits,...related.slice(0,6)];recent=hits.slice(0,6);
 groups.set(0,hits.length===1?'Top result · YouTube':'Artist & label videos · YouTube');
 if(related.length)groups.set(hits.length,'Related songs');
 status.textContent='';draw();return;
 }
 const q=norm(term);
 const local=[...catalog.values()].filter(t=>t.local&&q&&norm(t.name+' '+t.artist).includes(q));
 shown=local;recent=[];draw();
 let candidates=[],failed=false;
 function refresh(){
 if(id!==request)return;
 groups.clear();
 const audioHits=links.length?[]:clean(candidates,term).slice(0,5);
 shown=[...local,...audioHits];recent=shown.slice(0,3);
 if(local.length)groups.set(0,'On this device');
 if(audioHits.length)groups.set(local.length,'Audius · Community uploads, unverified');
 status.textContent=failed?'Some sources are unavailable.':!shown.length&&!links.length?'No confirmed match. Try adding the singer or album.':'';
 if(background&&!shown.length)status.textContent=failed?'Audius is unavailable. Try Add audio.':'No audio match. Try All sources for official videos or add your own file.';
 if(!background&&!shown.length&&!links.length){shown=mix(official,history).slice(0,5);groups.set(0,'Recommended for you')}
 draw();
 }
 const mb=background?null:metadata(term,signal).then(async rows=>{
 if(id!==request)return;
 links=rows;if(rows.length)refresh();
 const artist=rows[0]?.artistId;
 if(!artist)return;
 try{
 const res=await fetch('https://api.listenbrainz.org/1/popularity/top-recordings-for-artist/'+encodeURIComponent(artist),{signal:AbortSignal.any?AbortSignal.any([signal,AbortSignal.timeout(4500)]):signal});
 const json=await res.json();
 const tracks=Array.isArray(json)?json:json.recordings;
 if(id!==request||!Array.isArray(tracks))return;
 topSongs=clean(tracks.filter(x=>x.recording_name&&x.artist_name).map(x=>({name:x.recording_name,artist:x.artist_name})))
 .filter(t=>!links.some(l=>norm(l.name)===norm(t.name))).slice(0,8);
 refresh();
 }catch{}
 }).catch(()=>{failed=true});
 const aud=load(term,signal).then(rows=>{
 candidates=rows.filter(t=>q&&q.split(' ').every(w=>norm(t.name+' '+t.artist+' '+t.genre).includes(w)))
 .sort((a,b)=>b.plays-a.plays);
 }).catch(()=>{failed=true});
 await Promise.all([mb,aud]);refresh();
}
function extras(){
 if(background)return;
 if(links.length){
 list.append(el('h3','MusicBrainz · Recording matches'));
 for(const t of links){
 const row=el('div','','row'),text=el('div');
 text.style.cssText='flex:1;min-width:0;padding:10px 0';
 text.append(el('b',t.name),el('em',t.artist+(t.listeners?' · '+t.listeners.toLocaleString()+' ListenBrainz listeners':'')));
 row.append(text,link('Find on YouTube Music ↗',musicLink(t.name+' '+t.artist)));list.append(row);
 }
 }
 if(topSongs.length){
 const details=el('details');
 const summary=el('summary','Top songs by '+links[0].artist+' · ListenBrainz');
 summary.style.cssText='cursor:pointer;padding:18px 0;color:#acffd9;font-weight:600';
 details.append(summary);
 for(const t of topSongs){
 const row=el('div','','row');
 row.append(link(t.name+' · YouTube Music ↗',musicLink(t.name+' '+t.artist)));details.append(row);
 }
 list.append(details);
 }
 if(view===6&&!collections.length&&!official.includes(recent[0])&&query.value.trim()){
 list.append(link('Search YouTube Music for “'+query.value.trim()+'” ↗',musicLink(query.value.trim())));
 }
}
function cards(){
 if(!collections.length)return;
 const box=el('div','','collection');
 for(const p of collections){
 const b=el('button',p.name);b.append(el('em',p.tracks.length+' songs · Sunoport'));b.onclick=()=>openCollection(p);box.append(b);
 }
 list.append(el('h3','Related playlists'),box);
}
function draw(){
 list.replaceChildren();extras();
 shown.forEach((t,i)=>{
 if(i===1)cards();
 if(groups.has(i))list.append(el('h3',groups.get(i)));
 const row=el('div','','row'+(current?.id===t.id?' playing':''));
 const song=el('button','','song'),caption=el('div'),fallback=el('div','♫','cover');
 if(t.art){const img=el('img');img.alt='';img.loading='lazy';img.onerror=()=>img.replaceWith(fallback);img.src=t.art;song.append(img)}else song.append(fallback);
 describe(t,caption);song.append(caption);song.onclick=()=>begin(t);
 const liked=history[t.id]?.like,heart=el('button',liked?'♥':'♡',liked?'liked':'');
 heart.setAttribute('aria-label',(liked?'Unlike ':'Like ')+t.name);
 heart.onclick=()=>{update(t,'like');if(view===3)shown=shown.filter(s=>history[s.id]?.like);draw()};
 row.append(song,el('span',t.duration?clock(t.duration):''),heart);list.append(row);
 });
 if(shown.length===1)cards();
 if(!links.length&&!shown.length&&!$('#status').textContent)list.append(el('p',(['Search for music or add audio to get started.','Search for more songs to expand your discoveries.','No free tracks found.','Tap a heart to save a track here.','Your recently played songs will appear here.','Use Add audio to select songs from this device.'][view]||'No free matches on Audius. Try another song or artist.')));
}
async function show(mode,term=''){
 clearTimeout(timer);controller?.abort();groups.clear();
 $('section').hidden=mode===6;
 if(mode!==6)query.value='';
 collections=[];links=[];topSongs=[];view=mode;const id=++request,status=$('#status');
 tabs.forEach((b,i)=>b.classList.toggle('active',i===mode));
 $('#title').textContent=tabs[mode]?.textContent||'Results for “'+term+'”';
 list.replaceChildren();shown=[];status.textContent='';
 if(mode===6){
  status.textContent=background?'Searching audio…':'Checking music sources…';
  return search(term,id,status);
 }
 if(mode<3){
 status.textContent='Finding tracks…';
 try{
 if(!chart.length)chart=clean(await load());
 if(mode<2){
 const seed=Object.values(history).filter(h=>!h.track.local&&(h.like||h.ends>h.skips)).sort((a,b)=>(b.played||0)-(a.played||0))[0];
 if(seed&&!seed.track.video&&!recent.length){const suggestions=await load(seed.track.artist);if(id===request)recent=clean(suggestions)}
 }
 }catch{if(id===request)status.textContent='Audius is unavailable. Try again or use Add audio.'}
 if(id!==request)return;
 if(status.textContent==='Finding tracks…')status.textContent='';
 }
 const pool=[...catalog.values()].filter(eligible);
 const picks=fresh=>unique([...recent.filter(eligible).filter(t=>!fresh||!history[t.id]?.played).slice(0,3),...mix(pool.filter(t=>t.video||t.local||history[t.id]?.like||chart.includes(t)),history,fresh)]).slice(0,50);
 shown=[()=>picks(false),()=>picks(true),()=>chart,()=>pool.filter(t=>history[t.id]?.like),()=>pool.filter(t=>history[t.id]?.played).sort((a,b)=>history[b.id].played-history[a.id].played),()=>pool.filter(t=>t.local)][mode]();
 draw();
}
tabs.forEach((b,i)=>b.onclick=()=>show(i));
query.oninput=e=>{
 clearTimeout(timer);
 if(e.isComposing)return;
 const term=query.value.trim();
 if(!term)return show(0);
 if(view===6){request++;controller?.abort()}
 timer=setTimeout(()=>show(6,term),400);
};
$('form').onsubmit=e=>{e.preventDefault();const term=query.value.trim();term?show(6,term):show(0)};
for(const term of ['Bollywood','Punjabi','Gujarati','English pop','Tamil','K-pop','Afrobeats','Latin','Lo-Fi','House']){
 const b=el('button',term);b.onclick=()=>{query.value=term;show(6,term)};$('#tags').append(b);
}
$('#files').onchange=e=>{
 for(const file of e.target.files){
 const name=file.name.replace(/\.[^.]+$/,''),id='local:'+name+file.size;
 if(catalog.has(id))continue;
 const artist=name.includes(' - ')?name.split(' - ')[0]:'Local file';
 catalog.set(id,{id,name,artist,local:true,url:URL.createObjectURL(file),keys:artist==='Local file'?[]:['artist:'+artist]});
 }
 show(5);
};
const panel=el('div');panel.id='video';panel.hidden=true;document.body.append(panel);
let player,videoAPI;
function closeVideo(){
 player?.destroy?.();player=null;panel.hidden=true;panel.replaceChildren();
 $('#toggle').textContent='▶';seek.disabled=false;
}
function startVideo(t){
 audio.pause();closeVideo();panel.hidden=false;seek.disabled=true;
 $('#time').textContent='YouTube';seek.value=0;
 const close=el('button','Close'),mount=el('div');
 close.onclick=closeVideo;
 panel.append(close,link('Open on YouTube ↗','https://www.youtube.com/watch?v='+t.video),mount);
 if(!videoAPI)videoAPI=new Promise((resolve,reject)=>{
 window.onYouTubeIframeAPIReady=resolve;
 const s=el('script');s.src='https://www.youtube.com/iframe_api';s.onerror=reject;document.head.append(s);
 });
 videoAPI.then(()=>{
 if(!mount.isConnected)return;
 player=new YT.Player(mount,{videoId:t.video,width:'100%',height:'225',playerVars:{playsinline:1,origin:location.origin},
 events:{
 onReady:e=>{if(e.target===player)e.target.playVideo()},
 onStateChange:e=>{
 if(e.target!==player)return;
 $('#toggle').textContent=e.data===1?'Ⅱ':'▶';
 if(e.data===1&&!started){started=true;update(t,'played')}
 if(e.data===0&&!credited){credited=true;update(t,'ends');step(1,true)}
 },
 onError:e=>{if(e.target===player)notice.textContent='This video cannot play here. Use Open on YouTube.'}
 }});
 }).catch(()=>{if(mount.isConnected)notice.textContent='Use Open on YouTube to play this song.'});
}
function toggle(){
 if(!current)return begin(shown[0]);
 if(!current.video)return audio.paused?play():audio.pause();
 if(panel.hidden)return startVideo(current);
 if(player?.getPlayerState?.()===1)player.pauseVideo();else player?.playVideo?.();
}
function play(){audio.play().catch(e=>{if(e.name!=='AbortError')notice.textContent='Playback unavailable. Press play again or choose another track.'})}
function begin(t,items=shown){
 if(!t||!eligible(t))return;
 if(started&&!credited&&(current.video?(player?.getCurrentTime?.()??16):audio.currentTime)<15&&current.id!==t.id)update(current,'skips');
 queue=items.filter(eligible);current=t;setupSession(t);started=credited=false;notice.textContent='';describe(t,$('#info'));
 if(t.video)startVideo(t);else{closeVideo();audio.src=t.url;play()}draw();
}
function step(n,auto=false){
 if(!current)return begin(shown[0]);
 const i=queue.findIndex(t=>t.id===current.id)+n;
 if(auto&&i>=queue.length)return;
 begin(queue[(i+queue.length)%queue.length],queue);
}
audio.onplaying=()=>{if(current?.video)return;if(session)session.playbackState='playing';syncPosition();notice.textContent='';if(!started){started=true;update(current,'played')}$('#toggle').textContent='Ⅱ'};
audio.onpause=()=>{if(current?.video)return;if(session)session.playbackState='paused';syncPosition();$('#toggle').textContent='▶'};
audio.onerror=()=>notice.textContent='This track could not load. Try the next track.';
audio.onended=()=>{if(current?.video)return;if(!credited){credited=true;update(current,'ends')}step(1,true)};
audio.ontimeupdate=()=>{if(current?.video)return;
 seek.value=1000*audio.currentTime/audio.duration||0;
 $('#time').textContent=clock(audio.currentTime)+' / '+clock(audio.duration);
 if(started&&!credited&&audio.currentTime>=audio.duration*.85){credited=true;update(current,'ends')}
};
seek.oninput=()=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*seek.value/1000};
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
$('#toggle').onclick=toggle;
$('#start').onclick=()=>{const q=mix([...catalog.values()].filter(eligible).filter(t=>t.video||t.local||history[t.id]?.like||chart.includes(t)),history).slice(0,50);if(q.length)begin(q[0],q);else notice.textContent='Wait for tracks to load or use Add audio.'};
show(0);
}


