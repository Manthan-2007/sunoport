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
if(typeof module!=='undefined')module.exports=mix;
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
 const t={id:'a:'+x.id,name:x.title,artist,genre,art:art?.startsWith('https://')?art:'',duration:x.duration,url:base+x.id+'/stream?app_name=Sunoport',keys:['artist:'+artist,...[genre,x.mood,...(x.tags||'').split(',').slice(0,4)].filter(Boolean).map(k=>k.trim().toLowerCase())]};
 catalog.set(t.id,t);result.push(t);
 }
 return result;
}
function describe(t,node){
 node.replaceChildren(el('b',t.name),el('em',[t.artist,t.genre].filter(Boolean).join(' · ')));
}
let timer,controller,groups=new Map(),recent=[];
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
const unique=items=>Array.from(new Map(items.map(t=>[t.id,t])).values());
function matches(term){
 const words=normalize(term).split(' ').filter(Boolean);
 return words.length?[...catalog.values()].filter(t=>{
  const text=normalize([t.name,t.artist,t.genre,...t.keys].join(' '));
  return words.every(w=>text.includes(w));
 }):[];
}
function renderSearch(hits,extra=[],fallback=false){
 const used=new Set();
 shown=[];groups.clear();
 function add(label,items){
  const first=shown.length;
  for(const t of items)if(!used.has(t.id)){used.add(t.id);shown.push(t)}
  if(shown.length>first&&label)groups.set(first,label);
 }
 add(fallback?'Broader matches':'',hits.slice(0,5));
 const seeds=hits.slice(0,5);
 const affinity=t=>Math.max(0,...seeds.map(s=>
  (s.artist===t.artist?8:0)+(s.genre&&s.genre===t.genre?2:0)+
  t.keys.filter(k=>k&&s.keys.includes(k)).length));
 const related=unique([...extra,...hits.slice(5),...[...catalog.values()].filter(t=>affinity(t)>=3)])
  .filter(t=>!used.has(t.id)).sort((a,b)=>affinity(b)-affinity(a));
 add('Related songs',related.slice(0,6));
 if(!hits.length)add('Recommended for you',mix([...catalog.values()],history).slice(0,8));
 add('More results',hits.slice(5));
 draw();
}
async function search(term,id,status){
 controller=new AbortController();
 const signal=controller.signal;
 const local=matches(term);
 if(local.length)renderSearch(local);
 let hits=[],failed=false,broader=false;
 try{hits=await load(term,signal)}catch{failed=true}
 if(id!==request)return;
 hits=unique([...hits,...local]);
 const words=term.split(/\s+/);
 if(!failed&&!hits.length&&words.length>1){
  const shorter=words.slice(0,Math.ceil(words.length/2)).join(' ');
  try{hits=await load(shorter,signal);broader=hits.length>0}catch{failed=true}
 }
 if(id!==request)return;
 status.textContent=failed?'Audius could not be reached. Showing available tracks.':
  broader?'No exact matches. Try these instead.':hits.length?'':'No matches on Audius. Try another title or artist.';
 recent=hits.slice(0,6);
 renderSearch(hits,[],broader);
 const seed=hits.find(t=>!t.local);
 const more=seed&&normalize(seed.artist)!==normalize(term)?seed.artist:seed?.genre;
 if((!seed&&catalog.size)||(more&&normalize(more)===normalize(term)))return;
 try{
  const extra=await load(more||'',signal);
  if(id===request)renderSearch(hits,seed?extra:[],broader);
 }catch{} // Keep the primary results if the secondary request fails.
}
function draw(){
 list.replaceChildren();
 shown.forEach((t,i)=>{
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
 if(!shown.length&&!$('#status').textContent)list.append(el('p',(['Search for music or add audio to get started.','Search for more songs to expand your discoveries.','No free tracks found.','Tap a heart to save a track here.','Your recently played songs will appear here.','Use Add audio to select songs from this device.'][view]||'No free matches on Audius. Try another song or artist.')));
}
async function show(mode,term=''){
 clearTimeout(timer);controller?.abort();groups.clear();
 $('section').hidden=mode===6;
 if(mode!==6)query.value='';
 view=mode;const id=++request,status=$('#status');
 tabs.forEach((b,i)=>b.classList.toggle('active',i===mode));
 $('#title').textContent=tabs[mode]?.textContent||'Results for “'+term+'”';
 list.replaceChildren();shown=[];status.textContent='';
 if(mode===6){
  status.textContent='Searching Audius…';
  return search(term,id,status);
 }
 if(mode<3){
 status.textContent='Finding tracks…';
 try{
 if(!chart.length)chart=await load();
 if(mode<2){
 const seed=Object.values(history).filter(h=>!h.track.local&&(h.like||h.ends>h.skips)).sort((a,b)=>(b.played||0)-(a.played||0))[0];
 if(seed)await load(seed.track.artist);
 }
 }catch{if(id===request)status.textContent='Audius is unavailable. Try again or use Add audio.'}
 if(id!==request)return;
 if(status.textContent==='Finding tracks…')status.textContent='';
 }
 const pool=[...catalog.values()];
 const picks=fresh=>unique([...recent.filter(t=>!fresh||!history[t.id]?.played).slice(0,3),...mix(pool,history,fresh)]).slice(0,50);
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
function play(){audio.play().catch(e=>{if(e.name!=='AbortError')notice.textContent='Playback unavailable. Press play again or choose another track.'})}
function begin(t,items=shown){
 if(!t)return;
 if(started&&!credited&&audio.currentTime<15&&current.id!==t.id)update(current,'skips');
 queue=items.slice();current=t;started=credited=false;notice.textContent='';describe(t,$('#info'));
 audio.src=t.url;play();draw();
}
function step(n,auto=false){
 if(!current)return begin(shown[0]);
 const i=queue.findIndex(t=>t.id===current.id)+n;
 if(auto&&i>=queue.length)return;
 begin(queue[(i+queue.length)%queue.length],queue);
}
audio.onplaying=()=>{notice.textContent='';if(!started){started=true;update(current,'played')}$('#toggle').textContent='Ⅱ'};
audio.onpause=()=>$('#toggle').textContent='▶';
audio.onerror=()=>notice.textContent='This track could not load. Try the next track.';
audio.onended=()=>{if(!credited){credited=true;update(current,'ends')}step(1,true)};
audio.ontimeupdate=()=>{
 seek.value=1000*audio.currentTime/audio.duration||0;
 $('#time').textContent=clock(audio.currentTime)+' / '+clock(audio.duration);
 if(started&&!credited&&audio.currentTime>=audio.duration*.85){credited=true;update(current,'ends')}
};
seek.oninput=()=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*seek.value/1000};
$('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
$('#toggle').onclick=()=>!current?begin(shown[0]):audio.paused?play():audio.pause();
$('#start').onclick=()=>{const q=mix([...catalog.values()],history).slice(0,50);if(q.length)begin(q[0],q);else show(0)};
show(0);
}
