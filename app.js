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
 ['Bollywood love songs','Gehra Hua|Tum Hi Ho|Chahun Main Ya Naa|Shayad|Phir Bhi Tumko Chaahunga|Soch Na Sake|Kesariya|Apna Bana Le'],
 ['Aashiqui 2 • Highlights','Tum Hi Ho|Sunn Raha Hai|Chahun Main Ya Naa'],
 ['Diljit Dosanjh • Essentials','Born To Shine|G.O.A.T.|Lover'],
 ['Punjabi favourites','Pasoori|Lover|Born To Shine|G.O.A.T.'],
 ['Gujarati favourites','Khalasi|Vhalam Aavo Ne|Nayan Ne Bandh Rakhine'],
 ['Global pop','Shape of You|Dynamite|Blinding Lights|Perfect|Butter|Calm Down|Despacito'],
 ['Coke Studio picks','Khalasi|Pasoori'],
 ['Arijit Singh • Essentials','Gehra Hua|Kesariya|Tum Hi Ho|Apna Bana Le|Shayad|Soch Na Sake|Chahun Main Ya Naa|Phir Bhi Tumko Chaahunga']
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
 ['Despacito','Luis Fonsi & Daddy Yankee','Latin','FXovf5dsRTw'],
 ['Gehra Hua','Arijit Singh & Shashwat Sachdev','Dhurandhar','GVizJ_jpUnw','गहरा हुआ']
].map(([name,artist,genre,video,alias=''],i)=>{
 const keys=['artist:'+artist.split(' & ')[0],genre,...(i<8||i===24?['Hindi','Bollywood']:[])];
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
const audio=new Audio(),list=$('#list'),notice=$('#notice'),seek=$('#seek'),query=$('input[type=search]');
// Use one native media element across navigation and queue transitions.
audio.preload='auto';
audio.setAttribute('playsinline','');
document.body.append(audio);
function audioCategory(value){
 try{
  if(navigator.audioSession&&navigator.audioSession.type!==value)navigator.audioSession.type=value;
 }catch{} // Older WebKit builds only support their default audio behaviour.
}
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
 const artist=x.user?.name||'Unknown artist',genre=x.genre||'',art=x.artwork?.['480x480']||x.artwork?.['150x150'];
 const t={plays:x.play_count||0,id:'a:'+x.id,name:x.title||'Untitled',artist,genre,art:art?.startsWith('https://')?art:'',duration:x.duration,url:base+x.id+'/stream?app_name=Sunoport',keys:['artist:'+artist,...[genre,x.mood,...(x.tags||'').split(',').slice(0,4)].filter(Boolean).map(k=>k.trim().toLowerCase())]};
 catalog.set(t.id,t);result.push(t);
 }
 return result;
}
const topArea=$('#top'),statusLine=$('#status'),dialog=$('dialog');
let timer,controller,lastMB=0,personal=[],redraw,shuffle=false,repeat=false;
try{personal=JSON.parse(localStorage.getItem('sunLists')||'[]')}catch{}
const save=()=>localStorage.setItem('sunLists',JSON.stringify(personal));
official.forEach(t=>{t.art='https://i.ytimg.com/vi/'+t.video+'/hqdefault.jpg';catalog.set(t.id,t)});
const unique=ts=>[...new Map(ts.map(t=>[t.id,t])).values()];
const collections=selections.map(([name,s])=>({name,tracks:s.split('|').map(n=>official.find(t=>t.name===n))}));
const link=(label,url)=>{const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
const btn=(label,fn,cls)=>{const b=el('button',label,cls);b.onclick=fn;return b};
const icons={Home:'M3 10 12 3l9 7v11h-6v-7H9v7H3z',Search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',Library:'M4 4v16M9 4v16M14 5l6 14',Playlists:'M3 6h17M3 11h10M3 16h7M18 14v8m-4-4h8',prev:'M5 5v14M19 5 8 12l11 7z',next:'M19 5v14M5 5l11 7-11 7z',queue:'M3 5h18M3 11h11M3 17h9M17 14l5 3-5 3z',heart:'M12 21 3 12C-2 4 8 0 12 7c4-7 14-3 9 5z'};
function icon(k,fill=false){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[k]+'"/></svg>'}
for(const k of ['prev','next','queue'])$('#'+k).innerHTML=icon(k);
$('#glass').innerHTML=icon('Search');
const pages=['Home','Search','Library','Playlists'];
for(const name of pages){
 const b=btn(name,()=>{if(name==='Search'){show('Search',query.value.trim());query.focus()}else show(name)});
 b.insertAdjacentHTML('afterbegin',icon(name));$('nav').append(b);
}
$('#home').onclick=()=>show('Home');
$('#add').onclick=()=>$('#files').click();
function describe(t,node){
 node.replaceChildren(el('b',t.name),el('em',(t.video?'YouTube video':t.local?'Device audio':'Audius audio')+' · '+t.artist));
}
function artwork(t){
 const box=el('span','♫','art');
 if(t.art){const img=el('img');img.alt='';img.loading='lazy';img.src=t.art;img.onerror=()=>img.remove();box.append(img)}
 return box;
}
function title(label,more,fn,parent=list){
 const h=el('div','','sectionTitle');h.append(el('h2',label));if(fn)h.append(btn(more,fn));parent.append(h);
}
function chipset(names,fn,on,parent=list){
 const c=el('div','','chips');for(const n of names)c.append(btn(n,()=>fn(n),on===n?'active':''));parent.append(c);
}
function pop(label){
 dialog.replaceChildren();const h=el('div','','flex');h.append(el('small',label),btn('✕',()=>dialog.close()));dialog.append(h);
 if(!dialog.open)dialog.showModal();
}
function addTo(t){
 pop(t?'ADD TO PLAYLIST':'NEW PLAYLIST');
 const field=el('input');field.placeholder='Playlist name';field.maxLength=60;
 function put(p){
 if(t&&!p.ids.includes(t.id))p.ids.push(t.id);
 save();dialog.close();if(!t||view==='Playlists')show('Playlists');
 }
 const create=()=>{const name=field.value.trim();if(!name)return field.focus();
 let p=personal.find(x=>x.name===name);if(!p){p={name,ids:[]};personal.push(p)}put(p)};
 field.onkeydown=e=>{if(e.key==='Enter')create()};
 dialog.append(field,btn('Create playlist',create,'primary'));
 if(t)for(const p of personal)dialog.append(btn((p.ids.includes(t.id)?'✓ ':'＋ ')+p.name,()=>put(p)));
 field.focus();
}
function rows(items,heading,grid=false){
 if(!items.length)return;
 if(heading)title(heading);
 const group=el('div','',grid?'rows':'tracks');list.append(group);
 for(const t of items){
 const r=el('div','','row'),song=btn('',()=>begin(t,items),'song'),meta=el('span','','meta');
 r.dataset.id=t.id;r.classList.toggle('playing',current?.id===t.id);
 describe(t,meta);song.append(artwork(t),meta);song.title=t.name;
 const like=btn('',()=>{update(t,'like');paint();if(view==='Library'&&$('.chips .active')?.textContent==='Liked')show('Library')});
 function paint(){const yes=history[t.id]?.like;like.innerHTML=icon('heart',yes);like.classList.toggle('liked',!!yes);like.setAttribute('aria-label',(yes?'Unlike ':'Like ')+t.name)}
 paint();const add=btn('＋',()=>addTo(t));add.setAttribute('aria-label','Add '+t.name+' to playlist');
 r.append(song,el('span',t.duration?clock(t.duration):t.video?'Video':'','source'),like,add);group.append(r);
 }
}
function rail(items,heading,kind='tracks'){
 if(!items.length)return;
 title(heading);const bar=el('div','','rail');list.append(bar);
 items.forEach((t,i)=>{
 const b=btn('',()=>kind==='tracks'?begin(t,items):show('Collection',t),'card');
 if(kind==='tracks'){const m=el('div');describe(t,m);b.append(artwork(t),m)}
 else{
 const tile=el('div',t.name,'tile'),colors=[['#ff9677','#8a1d61'],['#a69aff','#351475'],['#4bcfc1','#133666'],['#ebbb56','#b32e22'],['#c578e7','#372451']][i%5];
 tile.style.setProperty('--a',colors[0]);tile.style.setProperty('--b',colors[1]);
 b.append(tile,el('em',t.tracks.length+' songs'));
 }
 bar.append(b);
 });
}
function hero(){
 const h=el('section','','hero');
 const wave=Array.from({length:62},(_,i)=>'<path d="M0 '+(175+i*2)+' C240 '+(470-i*6)+' 310 '+(-220+i*10)+' 500 '+(160+i*2)+' S740 '+(380-i*8)+' 930 '+(10+i*3)+'" stroke="hsl('+(249+i*1.3)+' 96% 80%)" />').join('');
 h.innerHTML='<svg aria-hidden="true" viewBox="0 0 900 400" preserveAspectRatio="none" fill="none" stroke-width="1.6">'+wave+'</svg><small>MADE FOR YOU</small><h1>Daily rotation</h1><p>Favourites and fresh finds, tuned by your likes and skips.</p>';
 const audioMix=()=>mix([...catalog.values()].filter(t=>!t.video&&(t.local||chart.includes(t)||history[t.id]?.like)),history);
 h.append(btn('▶　Play audio mix',()=>{const q=audioMix();if(q.length)begin(q[0],q);else notice.textContent='Waiting for audio. You can also add a file.'},'primary'));
 const browse=btn('Audio tracks',()=>show('Collection',{name:'Background audio',tracks:audioMix()}),'pill');
 browse.style.margin='8px 0 0 8px';h.append(browse);
 topArea.append(h);
}
const genres=['Bollywood','Punjabi','Gujarati','English pop','Tamil','K-pop','Afrobeats','Latin','Lo-Fi','House'];
const go=q=>show('Search',q);
function groupBy(ts,key){
 const map=new Map();
 for(const t of ts){const name=key(t);if(!name)continue;if(!map.has(name))map.set(name,[]);map.get(name).push(t)}
 return [...map].map(([name,tracks])=>({name,tracks}));
}
const album=t=>t.album||(t.video&&t.keys.includes('Bollywood')?t.genre:null);
const artist=t=>t.artist.split(' & ')[0];
function draw(){
 for(const n of document.querySelectorAll('.row'))n.classList.toggle('playing',n.dataset.id===current?.id);
 if(current){$('#art').replaceChildren(artwork(current));describe(current,$('#info'))}
}
function show(page,arg=''){
 clearTimeout(timer);controller?.abort();const id=++request;view=page;shown=[];statusLine.textContent='';notice.textContent='';
 topArea.replaceChildren();list.replaceChildren();if(page!=='Search'||query.value.trim()!==arg)query.value=page==='Search'?arg:'';
 [...$('nav').children].forEach((b,i)=>b.classList.toggle('active',pages[i]===page));
 window.scrollTo(0,0);
 const pool=unique([...official,...chart,...[...catalog.values()].filter(t=>t.local||history[t.id])]);
 const fresh=mix(pool,history,true),liked=pool.filter(t=>history[t.id]?.like),played=pool.filter(t=>history[t.id]?.played).sort((a,b)=>history[b.id].played-history[a.id].played);
 if(page==='Home'){
 hero();chipset(genres,go,null,topArea);
 shown=mix(pool,history);rail(shown.slice(0,10),'Picked for you');rail(collections,'Explore playlists','sets');
 rows(fresh.slice(0,8),'New to you',true);rows(chart.slice(0,10),'Trending on Audius',true);
 }else if(page==='Library'){
 const tab=arg||'Liked';title('Your library');chipset(['Liked','History','Artists','Albums','My files'],x=>show(page,x),tab);
 shown=tab==='Liked'?liked:tab==='History'?played:tab==='My files'?pool.filter(t=>t.local):unique([...liked,...played]);
 if(['Artists','Albums'].includes(tab))rail(groupBy(shown,tab==='Artists'?artist:album),tab,'sets');else rows(shown);
 if(!shown.length||tab==='Albums'&&!shown.some(album))list.append(el('p',tab==='My files'?'Select Add audio to play files on this device.':'Like or play a song to build your library.'));
 }else if(page==='Playlists'){
 title('Your playlists','＋ New playlist',()=>addTo());
 rail(personal.map(p=>({name:p.name,tracks:p.ids.map(x=>catalog.get(x)).filter(Boolean),personal:p})),'Saved here','sets');
 if(!personal.length)list.append(el('p','Use ＋ beside a song to create your first playlist.'));
 rail(collections,'Sunoport picks','sets');
 }else if(page==='Collection'){
 shown=arg.tracks;title(arg.name,'← Back',()=>show('Playlists'));
 if(shown.length){list.append(btn('▶　Play all',()=>begin(shown[0]),'primary'));rows(shown)}
 else list.append(el('p','Add songs with ＋ or reselect your local files.'));
 }else if(page==='Search'){
 if(!arg){title('Browse music');chipset(genres,go);rail(played.slice(0,8),'Recently played');rail(collections,'Discover','sets');return}
 search(arg,id);
 }
}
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
  if(t.video)session.playbackState='none';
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
async function search(term,id){
 controller=new AbortController();const signal=controller.signal,q=norm(term);
 const local=[...catalog.values()].filter(t=>t.local&&q&&norm(t.name).includes(q));
 const hits=findOfficial(term);
 const sets=playlists(hits);
 const related=unique(sets.flatMap(p=>p.tracks)).filter(t=>!hits.includes(t));
 const render=()=>{
 list.replaceChildren();shown=[...local,...hits,...related];
 rows(local,'On this device');rows(hits,hits.length===1?'Top result':'Songs');
 if(hits.length)list.append(el('p','YouTube requires the screen to stay on. For background listening, use Play audio mix or add a local file.'));
 rail(sets,'Related playlists','sets');rows(related.slice(0,6),'Related songs',true);
 rail(groupBy(hits,artist),'Artists','sets');rail(groupBy(hits,album),'Albums','sets');
 };
 render();
 if(hits.length)return;
 statusLine.textContent='Finding recordings…';
 let mb=[],aud=[],errors=0;
 const refresh=()=>{
 if(id!==request)return;
 render();
 if(mb.length){
 title('Recordings · MusicBrainz');
 for(const t of mb){
 const row=el('div','','row'),meta=el('div','','meta');
 meta.append(el('b',t.name),el('em',t.artist+(t.listeners?' · '+t.listeners.toLocaleString()+' listeners':'')));
 row.append(meta,link('YouTube Music ↗','https://music.youtube.com/search?q='+encodeURIComponent(t.name+' '+t.artist)));
 list.append(row);
 }
 }
 if(aud.length){shown.push(...aud);rows(aud,'Audius · Unverified uploads')}
 };
 const a=load(term,signal).then(items=>{
 if(id!==request)return;
 aud=clean(items.filter(t=>q&&q.split(' ').every(w=>norm(t.name+' '+t.artist+' '+t.genre).includes(w))).sort((a,b)=>b.plays-a.plays),term).slice(0,5);
 refresh();
 }).catch(()=>errors++);
 const m=metadata(term,signal).then(data=>{mb=data;refresh()}).catch(()=>errors++);
 await Promise.all([a,m]);if(id!==request)return;
 statusLine.textContent=errors?'Some sources are unavailable.':'';
 if(!shown.length&&!mb.length){list.append(el('p','No matching recordings. Try another title or artist.'),link('Search YouTube Music ↗','https://music.youtube.com/search?q='+encodeURIComponent(term)));return}
 const key=mb[0]?.artistId;
 if(!key)return;
 try{
 const res=await fetch('https://api.listenbrainz.org/1/popularity/top-recordings-for-artist/'+encodeURIComponent(key),{signal});
 const data=await res.json();if(id!==request)return;
 const more=clean((Array.isArray(data)?data:data.recordings).filter(x=>x.recording_name&&x.artist_name).map(x=>({name:x.recording_name,artist:x.artist_name}))).filter(t=>!mb.some(m=>norm(m.name)===norm(t.name))).slice(0,6);
 if(more.length)title('More from '+mb[0].artist);
 for(const t of more){const r=el('div','','row');r.append(link(t.name+' · YouTube Music ↗','https://music.youtube.com/search?q='+encodeURIComponent(t.name+' '+t.artist)));list.append(r)}
 }catch{}
}
query.oninput=e=>{
 if(e.isComposing)return;
 clearTimeout(timer);controller?.abort();request++;
 const term=query.value.trim();
 if(!term)return show('Search');
 const suggestions=findOfficial(term).slice(0,4);
 if(suggestions.length){show('Search',term);return}
 timer=setTimeout(()=>show('Search',term),430);
};
$('form').onsubmit=e=>{e.preventDefault();go(query.value.trim());query.blur()};
function drawer(){
 if(!current)return show('Search');
 if(current.video){if(panel.hidden)startVideo(current);else panel.scrollIntoView({block:'nearest'});return}
 pop('NOW PLAYING');
 const t=current,controls=el('div','','transport'),progress=el('input'),stamp=el('em');
 progress.type='range';progress.max=1000;progress.setAttribute('aria-label','Playback position');
 progress.oninput=()=>seekAudio(audio.duration*progress.value/1000);
 const pause=btn(audio.paused?'▶':'Ⅱ',toggle);
 const sync=()=>{progress.value=seek.value;stamp.textContent=$('#time').textContent;pause.textContent=audio.paused?'▶':'Ⅱ'};
 sync();const interval=setInterval(()=>{if(!dialog.open||!progress.isConnected)return clearInterval(interval);sync()},350);
 controls.append(btn('⏮',()=>step(-1)),pause,btn('⏭',()=>step(1)));
 const options=el('div','','flex');
 options.append(btn(shuffle?'Shuffle on':'Shuffle',()=>{shuffle=!shuffle;drawer()},shuffle?'active':''),btn('＋ Playlist',()=>addTo(t)),btn(repeat?'Repeat on':'Repeat',()=>{repeat=!repeat;drawer()},repeat?'active':''));
 dialog.append(artwork(t),el('h2',t.name),el('p',t.artist),progress,stamp,controls,options);
}
$('#mini').onclick=drawer;
$('#queue').onclick=()=>{
 pop('PLAY QUEUE');const stack=el('div','','stack');
 if(!queue.length)stack.append(el('p','Play a song to start a queue.'));
 for(const t of queue)stack.append(btn((t===current?'▶ ':'')+t.name+' · '+t.artist,()=>{dialog.close();begin(t,queue)},t===current?'active':''));
 dialog.append(stack);
};
$('#files').onchange=e=>{
 for(const file of e.target.files){
 const name=file.name.replace(/\.[^.]+$/,''),id='local:'+name+file.size;
 if(catalog.has(id))continue;
 const artist=name.includes(' - ')?name.split(' - ')[0]:'Local file';
 catalog.set(id,{id,name,artist,local:true,url:URL.createObjectURL(file),keys:artist==='Local file'?[]:['artist:'+artist]});
 }
 show('Library','My files');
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
function play(){
 if(!current||current.video)return;
 audioCategory('playback');
 const track=current;
 audio.play().catch(e=>{
  if(track!==current||e.name==='AbortError')return;
  notice.textContent=e.name==='NotAllowedError'?'Your browser paused playback. Tap Play to resume.':'Playback unavailable. Press play again or choose another track.';
 });
}
function begin(t,items=shown){
 if(!t)return;
 const reopen=dialog.open&&dialog.querySelector('.transport');
 if(dialog.open)dialog.close();
 if(started&&!credited&&(current.video?(player?.getCurrentTime?.()??16):audio.currentTime)<15&&current.id!==t.id)update(current,'skips');
 queue=items.filter(x=>!!x.video===!!t.video);current=t;setupSession(t);started=credited=false;notice.textContent='';describe(t,$('#info'));
 if(t.video){audioCategory('auto');startVideo(t)}
 else{closeVideo();seek.value=0;$('#time').textContent='Loading…';audio.src=t.url;play()}
 draw();if(reopen&&!t.video)drawer();
}
function step(n,auto=false){
 if(!current)return begin(shown[0]);
 if(!current.video&&auto&&repeat){audio.currentTime=0;credited=false;play();return}
 if(!current.video&&shuffle&&queue.length>1&&n>0){const others=queue.filter(x=>x.id!==current.id);return begin(others[Math.floor(Math.random()*others.length)],queue)}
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

show('Home');
load().then(tracks=>{chart=clean(tracks);if(view==='Home')show('Home')}).catch(()=>{if(view==='Home')statusLine.textContent='Audius is unavailable. Local audio and videos are still available.'});
}

