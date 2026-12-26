(function(){ // todo el código dentro de una función: Safari no resuelve bien las funciones declaradas dentro de un bloque { }
/* ---------- app en pantalla de inicio (iOS) ----------
   Con la barra de estado transparente, iOS calcula la altura de la página sin esa barra
   y deja una franja vacía abajo. Usamos la altura real de la pantalla. */
function fitStandalone(){
  if(!navigator.standalone)return;
  const land=innerWidth>innerHeight,sw=Math.max(screen.width,screen.height),sh=Math.min(screen.width,screen.height);
  const W=land?sw:sh,H=land?sh:sw;
  // solo a pantalla completa (no en Split View)
  document.documentElement.style.height=Math.abs(innerWidth-W)<4&&H>innerHeight?H+'px':'';
}
fitStandalone();addEventListener('resize',fitStandalone);addEventListener('orientationchange',()=>setTimeout(fitStandalone,300));

/* ---------- utilidades ---------- */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const pdate=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const monday=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const uid=()=>Math.random().toString(36).slice(2,10);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??f}catch(e){return f}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const toast=t=>{const el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('on'),2600)};
const hmNow=()=>{const n=new Date();return pad(n.getHours())+':'+pad(n.getMinutes())};
const COL_D=['#ff7a59','#5fb3ff','#b58cff','#ffcf70','#6fd6b0'],COL_L=['#e0582f','#2a80d4','#8656d4','#b8860b','#16946b']; // en claro, más oscuros para que se lean
let COLORS=document.documentElement.classList.contains('light')?COL_L:COL_D;
const DN=['Dl','Dt','Dc','Dj','Dv','Ds','Dg'];
const BCN={name:'Barcelona',lat:41.3874,lon:2.1686};

/* ---------- datos ---------- */
// enlaces universales: en el iPad abren la app si está instalada; si no, la web
const LINKS=[
  {n:'Música',u:'https://open.spotify.com',i:'music'},
  {n:'YouTube',u:'https://www.youtube.com',i:'play'},
  {n:'Trànsit',u:'https://www.google.com/maps/@?api=1&map_action=map&center=41.3874,2.1686&zoom=13&layer=traffic',i:'map'}
];
const PHONE=document.documentElement.classList.contains('phone'); // iPhone: sin luna, sin tiempo, calendario en lista
const cfg=Object.assign({v:4,city:BCN,idle:5,night:'23-7',links:LINKS},load('casa.cfg',{}));
if(!(cfg.v>=2)){cfg.city=BCN} // la primera versión usaba Madrid por defecto
if(!(cfg.v>=3)){cfg.v=3;cfg.links=LINKS;store('casa.cfg',cfg)} // nuevos accesos: Spotify, YouTube, Google Maps
if(!(cfg.v>=4)){cfg.v=4;(cfg.links||[]).forEach(l=>{if(l.n==='Tráfico')l.n='Trànsit'});if(cfg.city&&cfg.city.name==='Mi ubicación')cfg.city.name='La meva ubicació';store('casa.cfg',cfg)} // app en catalán
let events=load('casa.events',null);
if(!events){ // ejemplos de estas dos semanas (se pueden borrar)
  const m=monday(new Date()),d=i=>ymd(addD(m,i));
  events=[
    {id:uid(),t:'Recollida d\'escombraries orgànica',d:d(0),time:'21:00',c:4},
    {id:uid(),t:'Natació',d:d(1),time:'17:30',c:1},
    {id:uid(),t:'Reunió de pares',d:d(3),time:'18:00',c:0},
    {id:uid(),t:'Natació',d:d(3),time:'17:30',c:1},
    {id:uid(),t:'Comanda del súper',d:d(4),time:'10:00',c:3},
    {id:uid(),t:'Sopar amb amics',d:d(4),time:'21:00',c:2},
    {id:uid(),t:'Mercat',d:d(5),time:'',c:4},
    {id:uid(),t:'Dinar a casa de l\'àvia',d:d(6),time:'14:00',c:0},
    {id:uid(),t:'Natació',d:d(8),time:'17:30',c:1},
    {id:uid(),t:'Dentista',d:d(9),time:'10:00',c:0},
    {id:uid(),t:'Natació',d:d(10),time:'17:30',c:1},
    {id:uid(),t:'Revisió del cotxe',d:d(10),time:'09:00',c:3},
    {id:uid(),t:'Aniversari de la Lucía',d:d(12),time:'',c:2},
    {id:uid(),t:'Berenar',d:d(12),time:'17:00',c:2}
  ];
  store('casa.events',events);
}
const sortEv=a=>a.sort((x,y)=>(x.time||'').localeCompare(y.time||''));
const refreshEv=()=>{renderCal();renderNext();if($('#dDay').open)renderDay()};
const saveEv=()=>{store('casa.events',events);refreshEv()};

/* ---------- calendario de Google (vía Apps Script) ---------- */
const G={events:load('casa.gcache',[]),at:load('casa.gcacheAt',0),home:load('casa.ghome',null),homeAt:load('casa.ghomeAt',0),err:'',busy:false};
const NEXT_DIAS=30; // la línea «Próximo» mira estos días hacia delante
const gOn=()=>!!(cfg.gcal&&cfg.gcal.url&&cfg.gcal.key);
const evList=()=>(gOn()?G.events:events).concat(bdAround(wk.getFullYear()));
function srcTxt(){
  const el=$('#calsrc');if(!el)return;
  if(!gOn()){el.className='src';el.textContent='Només en aquest iPad';return}
  const t=G.at?new Date(G.at):null,hm=t?pad(t.getHours())+':'+pad(t.getMinutes()):'';
  if(G.err){el.className='src err';el.textContent=G.err+(hm?' · dades de les '+hm:'')}
  else{el.className='src ok';el.textContent=G.at?'Google · '+hm:'Connectant…'}
}
function gWindow(){
  const today=new Date(new Date().getFullYear(),new Date().getMonth(),new Date().getDate());
  let a=addD(wk,-7),b=addD(wk,21);
  if(today<a)a=today;
  if(addD(today,NEXT_DIAS+1)>b)b=addD(today,NEXT_DIAS+1);
  let days=Math.round((b-a)/864e5);if(days>62){a=addD(wk,-7);days=35}
  return {desde:ymd(a),dias:days};
}
async function gFetch(url,key,w){
  const r=await fetch(url+(url.includes('?')?'&':'?')+'clave='+encodeURIComponent(key)+'&desde='+w.desde+'&dias='+w.dias,{cache:'no-store'});
  if(!r.ok)throw new Error('HTTP '+r.status);
  const j=await r.json();
  if(j.error)throw new Error(j.error==='clave'?'Clau incorrecta':j.error==='calendario'?'No es troba el calendari':j.error);
  return j;
}
// descripción de Google: puede venir con HTML si se editó en la web; la pasamos a texto
const plain=h=>{h=String(h||'');if(!/[<&]/.test(h))return h;
  return new DOMParser().parseFromString(h.replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|div|li)>/gi,'\n'),'text/html').body.textContent.replace(/\n{3,}/g,'\n\n').trim()};
const clean=e=>({id:String(e.id||''),t:String(e.t||''),d:String(e.d||'').slice(0,10),time:/^\d{2}:\d{2}$/.test(e.time||'')?e.time:'',c:Math.max(0,Math.min(4,e.c|0)),rec:!!e.rec,loc:String(e.loc||'').slice(0,300),desc:plain(e.desc).slice(0,2000),priv:!!e.priv,fin:/^\d{4}-\d{2}-\d{2}$/.test(String(e.fin||''))&&String(e.fin)>String(e.d||'').slice(0,10)?String(e.fin):'',g:1});
async function gLoad(){
  if(!gOn()){srcTxt();return}
  if(G.busy)return;G.busy=true;
  try{
    const w=gWindow();
    const j=await gFetch(cfg.gcal.url,cfg.gcal.key,w);
    G.events=(Array.isArray(j.eventos)?j.eventos:[]).map(clean).filter(e=>/^\d{4}-\d{2}-\d{2}$/.test(e.d));
    G.at=Date.now();G.err='';store('casa.gcache',G.events);store('casa.gcacheAt',G.at);
    // si la ventana cubre hoy y los próximos 30 días, es la lista que usa «Próximo»
    const t0=ymd(new Date());
    if(w.desde<=t0&&ymd(addD(pdate(w.desde),w.dias))>ymd(addD(new Date(),NEXT_DIAS))){G.home=G.events;G.homeAt=G.at;store('casa.ghome',G.home);store('casa.ghomeAt',G.homeAt)}
  }catch(e){G.err=/Clau|calendari/.test(e.message)?e.message:'Sense connexió amb Google'}
  G.busy=false;srcTxt();refreshEv();
}
async function gWrite(body){
  try{
    const r=await fetch(cfg.gcal.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({clave:cfg.gcal.key},body))});
    const j=await r.json();
    if(j.error)throw new Error(j.error==='repetido'?'Els esdeveniments que es repeteixen s\'editen a Google Calendar':j.error==='varios_dias'?'Els esdeveniments de diversos dies s\'editen a Google Calendar':j.error==='clave'?'Clau incorrecta':'No s\'ha pogut desar a Google');
    toast(body.accion==='borrar'?'Esdeveniment esborrat a Google':'Desat a Google Calendar');
  }catch(e){toast(e.message&&!/fetch|JSON|Load failed/i.test(e.message)?e.message:'Sense connexió: no s\'ha desat a Google')}
  gLoad();
}
let navT=null;const gNav=()=>{if(!gOn())return;clearTimeout(navT);navT=setTimeout(gLoad,400)};
let wk=monday(new Date());

/* ---------- cumpleaños (hoja «Aniversaris Familiars», vía Apps Script) ---------- */
const BD={list:load('casa.cumples',[]),at:load('casa.cumplesAt',0),busy:false,err:''};
const BDC_D='#ff8a3d',BDC_L='#dd6512';
const evC=e=>e.bd?(document.documentElement.classList.contains('light')?BDC_L:BDC_D):COLORS[e.c|0];
const bdMemo={};
function bdYear(Y){
  const key=Y+'|'+BD.at;if(bdMemo[Y]&&bdMemo[Y].k===key)return bdMemo[Y].v;
  const leap=(Y%4===0&&Y%100!==0)||Y%400===0,v=[];
  BD.list.forEach((p,i)=>{
    if(!p.d)return;
    const age=p.y?Y-p.y:null;if(age!==null&&age<1)return;
    const md=p.d==='02-29'&&!leap?'02-28':p.d;
    const nac=p.y?'\nNaixement: '+p.d.slice(3)+'/'+p.d.slice(0,2)+'/'+p.y:'';
    v.push({id:'bd'+i+'-'+Y,t:'🎂 '+p.n+(age?' ('+age+')':''),d:Y+'-'+md,time:'',c:0,rec:true,bd:1,bi:i,age:age,loc:'',fin:'',priv:false,g:1,
      desc:(age?'Fa '+age+' anys':'Aniversari')+(p.f?'\nFamília: '+p.f:'')+nac});
  });
  return (bdMemo[Y]={k:key,v}).v;
}
const bdAround=y=>bdYear(y-1).concat(bdYear(y),bdYear(y+1));
const bdRange=(a,b)=>{let o=[];for(let y=+a.slice(0,4);y<=+b.slice(0,4);y++)o=o.concat(bdYear(y));return o.filter(e=>e.d>=a&&e.d<b)};
async function bdLoad(){
  if(!gOn()||BD.busy)return;BD.busy=true;
  try{
    const u=cfg.gcal.url;
    const r=await fetch(u+(u.includes('?')?'&':'?')+'clave='+encodeURIComponent(cfg.gcal.key)+'&accion=cumples',{cache:'no-store'});
    const txt=await r.text();let j;
    try{j=JSON.parse(txt)}catch(_){BD.err='L\'Apps Script ha donat un error (falta donar permís al full?)';throw 0}
    if(!Array.isArray(j.cumples)){BD.err=j.error==='clave'?'Clau incorrecta':j.error?'Error en llegir el full: '+String(j.detalle||j.error).slice(0,120):'viejo'}
    else{
      BD.list=j.cumples.map(p=>({n:String(p.n||'').slice(0,60),f:String(p.f||'').slice(0,60),d:/^\d{2}-\d{2}$/.test(p.d||'')?p.d:'',y:(p.y|0)>1880?p.y|0:0})).filter(p=>p.n);
      BD.at=Date.now();BD.err='';store('casa.cumples',BD.list);store('casa.cumplesAt',BD.at);
    }
  }catch(e){if(e!==0)BD.err='Sense connexió amb Google'}
  BD.busy=false;
  refreshEv();if($('#dYear').open)yRender();if($('#dBd').open)bdRender();if($('#dAg').open)agRender(AG.busy);
}

/* ---------- iconos del tiempo ---------- */
const CL='<path d="M14 34h20a8 8 0 0 0 0-16 11 11 0 0 0-21-2.5A9 9 0 0 0 14 34z"/>';
const CLH='<path d="M14 29h20a8 8 0 0 0 0-16 11 11 0 0 0-21-2.5A9 9 0 0 0 14 29z"/>';
const SUN=(cx,cy,r)=>{let s='<g class="s"><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'"/>';for(let i=0;i<8;i++){const a=i*Math.PI/4,c=Math.cos(a),n=Math.sin(a);s+='<line x1="'+(cx+c*(r+4)).toFixed(1)+'" y1="'+(cy+n*(r+4)).toFixed(1)+'" x2="'+(cx+c*(r+8)).toFixed(1)+'" y2="'+(cy+n*(r+8)).toFixed(1)+'"/>'}return s+'</g>'};
const MOON='<path class="s" d="M31 9a15 15 0 1 0 9 25A12 12 0 0 1 31 9z"/>';
function kind(c){if(c===0)return 'clear';if(c<=2)return 'partly';if(c===3)return 'cloud';if(c===45||c===48)return 'fog';if((c>=71&&c<=77)||c===85||c===86)return 'snow';if(c>=95)return 'storm';return 'rain'}
function wIcon(c,day=1){
  const k=kind(c);let g;
  if(k==='clear')g=day?SUN(24,24,8):MOON;
  else if(k==='partly')g=(day?'<g transform="translate(-5 -6) scale(.8)">'+SUN(24,24,8)+'</g>':'<g transform="translate(-6 -7) scale(.7)">'+MOON+'</g>')+'<path fill="var(--panel)" d="M16 38h19a7 7 0 0 0 0-14 10 10 0 0 0-19-2A8 8 0 0 0 16 38z"/>';
  else if(k==='cloud')g=CL;
  else if(k==='fog')g='<line x1="9" y1="17" x2="39" y2="17"/><line x1="13" y1="24" x2="35" y2="24"/><line x1="9" y1="31" x2="39" y2="31"/><line x1="15" y1="38" x2="33" y2="38"/>';
  else if(k==='snow')g=CLH+'<g class="w"><circle cx="17" cy="37" r="1.4"/><circle cx="25" cy="40" r="1.4"/><circle cx="33" cy="37" r="1.4"/></g>';
  else if(k==='storm')g=CLH+'<polyline class="s" points="26,31 21,38 27,38 23,45"/>';
  else g=CLH+'<g class="w"><line x1="18" y1="34" x2="16" y2="40"/><line x1="25" y1="34" x2="23" y2="40"/><line x1="32" y1="34" x2="30" y2="40"/></g>';
  return '<svg class="wi" viewBox="0 0 48 48" aria-hidden="true">'+g+'</svg>';
}
const WDESC={0:'Serè',1:'Gairebé serè',2:'Parcialment ennuvolat',3:'Ennuvolat',45:'Boira',48:'Boira gebradora',51:'Plugim feble',53:'Plugim',55:'Plugim intens',56:'Plugim gelat',57:'Plugim gelat',61:'Pluja feble',63:'Pluja',65:'Pluja forta',66:'Pluja gelada',67:'Pluja gelada',71:'Neu feble',73:'Neu',75:'Neu intensa',77:'Calabruix fi',80:'Ruixats febles',81:'Ruixats',82:'Ruixats forts',85:'Ruixats de neu',86:'Nevades fortes',95:'Tempesta',96:'Tempesta amb calamarsa',99:'Tempesta amb calamarsa'};

/* ---------- tiempo (Open-Meteo, sin clave) ---------- */
let wx=load('casa.wx',null);
if(wx&&wx.place!==cfg.city.name)wx=null;
async function loadWeather(){
  if(PHONE)return;
  const {lat,lon}=cfg.city;
  const url='https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+
    '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day'+
    '&hourly=temperature_2m,weather_code,precipitation_probability,is_day'+
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset'+
    '&timezone=auto&forecast_days=7';
  try{
    const r=await fetch(url);if(!r.ok)throw new Error(r.status);
    wx={at:Date.now(),place:cfg.city.name,data:await r.json()};store('casa.wx',wx);
  }catch(e){if(wx)wx.offline=true}
  renderWeather();
}
function dayData(k){const d=wx?.data?.daily;if(!d)return null;const i=d.time.indexOf(k);return i<0?null:{c:d.weather_code[i],mx:d.temperature_2m_max[i],mn:d.temperature_2m_min[i],p:d.precipitation_probability_max[i],sr:d.sunrise[i],ss:d.sunset[i]}}
function renderWeather(){
  if(!wx?.data){$('#nowdesc').innerHTML='Sense dades del temps<small>Revisa la connexió o la ciutat a Configuració</small>';$('#nowtx').innerHTML='';$('#hours').innerHTML='';$('#days').innerHTML='';return}
  const c=wx.data.current,n=new Date(),dd=dayData(ymd(n))||{};
  $('#nowicon').innerHTML=wIcon(c.weather_code,c.is_day);
  $('#temp').textContent=Math.round(c.temperature_2m)+'°';
  const hm=s=>s?s.slice(11,16):'--';
  const upd=new Date(wx.at);
  const sunTxt=dd.ss&&hmNow()<hm(dd.ss)?(hmNow()<hm(dd.sr)?['Sortida del sol',hm(dd.sr)]:['Posta de sol',hm(dd.ss)]):['Sortida del sol',hm(dayData(ymd(addD(n,1)))?.sr)];
  const st=(l,v)=>'<div class="st">'+l+'<b class="num">'+v+'</b></div>';
  $('#nowdesc').innerHTML=esc(WDESC[c.weather_code]||'')+'<small>'+esc(wx.place)+' · '+(wx.offline?'sense connexió, ':'')+'act. '+pad(upd.getHours())+':'+pad(upd.getMinutes())+'</small>';
  $('#nowtx').innerHTML='<div class="stats">'+st('Màx / Mín',Math.round(dd.mx)+'° / '+Math.round(dd.mn)+'°')+st('Sensació',Math.round(c.apparent_temperature)+'°')+st('Pluja',(dd.p??0)+'%')+
    st('Vent',Math.round(c.wind_speed_10m)+' km/h')+st('Humitat',c.relative_humidity_2m+'%')+st(sunTxt[0],esc(sunTxt[1]))+'</div>';
  // próximas 12 horas
  const h=wx.data.hourly,key=ymd(n)+'T'+pad(n.getHours())+':00';
  let i=h.time.indexOf(key);if(i<0)i=0;
  let out='';
  for(let k=1;k<=12;k++){const j=i+k;if(j>=h.time.length)break;
    const nd=h.time[j].slice(11,13)==='00'&&k>1;
    out+='<div class="h'+(nd?' nd':'')+'">'+(nd?DN[(pdate(h.time[j].slice(0,10)).getDay()+6)%7]:h.time[j].slice(11,13)+'h')+wIcon(h.weather_code[j],h.is_day[j])+'<b class="num">'+Math.round(h.temperature_2m[j])+'°</b><i>'+(h.precipitation_probability[j]>=20?h.precipitation_probability[j]+'%':'&nbsp;')+'</i></div>'}
  $('#hours').innerHTML=out;
  // próximos 6 días
  $('#days').innerHTML=[1,2,3,4,5,6].map(o=>{const d=addD(n,o),w=dayData(ymd(d));if(!w)return '';
    const name=o===1?'Demà':DN[(d.getDay()+6)%7]+' <span>'+d.getDate()+'</span>';
    const red=d.getDay()===0||fest(ymd(d));
    return '<div class="dcard'+(o===1?' tm':'')+'" title="'+esc(WDESC[w.c]||'')+'"><div class="dn'+(red?' red':'')+'">'+name+'</div>'+wIcon(w.c)+
      '<div class="tp num">'+Math.round(w.mx)+'° <small>'+Math.round(w.mn)+'°</small></div><i>'+(w.p>=10?w.p+'%':'&nbsp;')+'</i></div>'}).join('');
}

/* ---------- festivos de Barcelona (nacionales, de Cataluña y locales) ----------
   Fechas fijas + las que dependen de Pascua. Si un año cambia alguno, edítalo en FIJOS o EXTRA. */
const FIJOS={'01-01':'Cap d\'Any','01-06':'Reis','05-01':'Festa del Treball','06-24':'Sant Joan','08-15':'L\'Assumpció',
  '09-11':'Diada','09-24':'La Mercè','10-12':'Festa Nacional','11-01':'Tots Sants',
  '12-06':'Constitució','12-08':'La Puríssima','12-25':'Nadal','12-26':'Sant Esteve'};
const EXTRA={}; // p. ej. {'2027-12-07':'Pont (exemple)'}
const festCache={};
function pascua(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),da=((h+l-7*m+114)%31)+1;return new Date(y,mo-1,da)}
function festivos(y){
  if(festCache[y])return festCache[y];
  const r={};for(const md in FIJOS)r[y+'-'+md]=FIJOS[md];
  const p=pascua(y);
  r[ymd(addD(p,-2))]='Divendres Sant';
  r[ymd(addD(p,1))]='Dilluns de Pasqua';
  r[ymd(addD(p,50))]='Pasqua Granada';
  for(const k in EXTRA)if(k.startsWith(y+'-'))r[k]=EXTRA[k];
  return festCache[y]=r;
}
const fest=k=>festivos(+k.slice(0,4))[k]||'';

/* eventos de varios días (viajes…): d = primer día, fin = último día */
const onDay=(e,k)=>e.d===k||(!!e.fin&&e.d<k&&k<=e.fin);
const spanN=e=>e.fin?Math.round((pdate(e.fin)-pdate(e.d))/864e5)+1:1;
const spanI=(e,k)=>Math.round((pdate(k)-pdate(e.d))/864e5)+1;
function spanTxt(e,long){
  const o=long?{weekday:'long',day:'numeric',month:'long'}:{day:'numeric',month:'short'};
  const f=d=>pdate(d).toLocaleDateString('ca-ES',o).replace('.','');
  return 'Del '+f(e.d)+' al '+f(e.fin)+(long?' ('+spanN(e)+' dies)':'');
}

/* ---------- calendario de dos semanas ---------- */
function renderCal(){
  const today=ymd(new Date()),end=addD(wk,13),now=hmNow();
  const f=(d,o)=>d.toLocaleDateString('ca-ES',o);
  $('#weektitle').textContent=f(wk,{day:'numeric',month:'short'})+' – '+f(end,{day:'numeric',month:'short'});
  const cell=$('#grid').clientHeight/2-8;
  const fit=PHONE?99:Math.max(1,Math.floor((cell-36)/26)); // líneas de evento que caben (en el iPhone, todas)
  let h='';
  for(let i=0;i<14;i++){
    const d=addD(wk,i),k=ymd(d),list=sortEv(evList().filter(e=>onDay(e,k)));
    const fe=fest(k),room=fe?fit-1:fit;
    const show=list.length>room?Math.max(0,room-1):room,rest=list.length-Math.min(list.length,show);
    h+='<button class="cell'+(k===today?' today':'')+(k<today?' past':'')+(i%7>4?' wkend':'')+(i%7===6?' sun':'')+(fe?' fest':'')+'" data-day="'+k+'" aria-label="'+esc(f(d,{weekday:'long',day:'numeric',month:'long'}))+(fe?', festiu: '+esc(fe):'')+', '+list.length+' esdeveniments">'+
      '<div class="ch"><span class="dn">'+DN[i%7]+'</span><span class="dd num">'+d.getDate()+'</span>'+(d.getDate()===1||i===0?'<span class="mo">'+esc(f(d,{month:'short'}))+'</span>':'')+'</div>'+
      (fe?'<div class="fe">'+esc(fe)+'</div>':'')+
      list.slice(0,show).map(e=>'<div class="el" style="--c:'+evC(e)+(k===today&&e.time&&e.time<now?';opacity:.5':'')+'">'+(e.fin?'<time>'+spanI(e,k)+'/'+spanN(e)+'</time>':e.time?'<time>'+esc(e.time)+'</time>':'')+'<span>'+esc(e.t)+'</span>'+(evInfo(e).tickets.length?TK:'')+'</div>').join('')+
      (rest>0?'<div class="more">+'+rest+' més</div>':'')+'</button>';
  }
  $('#grid').innerHTML=h;
  $('#grid').classList.toggle('allpast',ymd(end)<today); // en el iPhone, los días pasados se ocultan salvo si toda la quincena es pasada
  // si un día no cabe (p. ej. eventos en dos líneas), quita los últimos y pone «+N más»
  $('#grid').querySelectorAll('.cell').forEach(c=>{
    if(PHONE||c.scrollHeight<=c.clientHeight+1)return;
    const els=[...c.querySelectorAll('.el')];let more=c.querySelector('.more');
    let n=more?parseInt(more.textContent.replace(/\D/g,''),10)||0:0;
    if(!more){more=document.createElement('div');more.className='more';c.appendChild(more)}
    while(els.length&&c.scrollHeight>c.clientHeight+1){els.pop().remove();n++;more.textContent='+'+n+' més'}
  });
}
// observa cambios de tamaño sin entrar en bucle: espera al siguiente fotograma y, en el iPhone (donde la altura
// depende del contenido), solo reacciona a cambios de ancho
function roSafe(fn,widthOnly){let w=-1,h=-1,raf=0;return new ResizeObserver(es=>{const r=es[0].contentRect,W=Math.round(r.width),H=Math.round(r.height);if(W===w&&(widthOnly||H===h))return;w=W;h=H;cancelAnimationFrame(raf);raf=requestAnimationFrame(fn)})}
const roCal=roSafe(()=>renderCal(),PHONE);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>renderCal());roCal.observe($('#grid'));
$('#prevW').onclick=()=>{wk=addD(wk,-7);renderCal();gNav()};
$('#nextW').onclick=()=>{wk=addD(wk,7);renderCal();gNav()};
$('#todayW').onclick=()=>{wk=monday(new Date());renderCal();gNav()};
$('#addEv').onclick=()=>openEv(null,ymd(new Date()));
$('#grid').addEventListener('click',e=>{const c=e.target.closest('.cell');if(c)openDay(c.dataset.day)});

/* vista de un día */
let dayK='';
const daySrc=()=>$('#dYear')&&$('#dYear').open?YV.list.concat(bdYear(YV.y)):evList();
function openDay(k){dayK=k;renderDay();$('#dDay').showModal()}
function renderDay(){
  $('#dayHead').textContent=pdate(dayK).toLocaleDateString('ca-ES',{weekday:'long',day:'numeric',month:'long'});
  const fe=fest(dayK);$('#dayFest').hidden=!fe;$('#dayFest').textContent=fe?'Festiu: '+fe:'';
  const list=sortEv(daySrc().filter(e=>onDay(e,dayK)));
  $('#dayList').innerHTML=list.length?list.map(e=>'<button class="dev" style="--c:'+evC(e)+'" data-id="'+esc(e.id)+'"><time>'+esc(e.fin?'Dia '+spanI(e,dayK)+' de '+spanN(e):e.time||'Tot el dia')+'</time><span>'+esc(e.t)+'</span>'+(evInfo(e).tickets.length?TK:'')+'</button>').join(''):'<div class="empty">No hi ha res previst aquest dia.</div>';
}
$('#dayList').onclick=e=>{const b=e.target.closest('.dev');if(!b)return;$('#dDay').close();const ev=daySrc().find(x=>x.id===b.dataset.id&&onDay(x,dayK));if(ev&&(ev.loc||ev.desc||ev.fin))openInfo(ev);else openEv(ev)};
$('#dayAdd').onclick=()=>{$('#dDay').close();openEv(null,dayK)};
$('#dayClose').onclick=()=>$('#dDay').close();

/* ficha de evento (entradas, ubicación, enlaces) */
const TK='<svg class="tk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-label="Amb entrada"><path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 2"/></svg>';
const URLRE=/https:\/\/[^\s<>"']+/;
function evInfo(e){
  if(e._info&&e._info.src===e.desc)return e._info;
  const r={src:e.desc,sub:'',rows:[],tickets:[],info:''};
  (e.desc||'').split('\n').map(l=>l.trim()).filter(Boolean).forEach(l=>{
    const m=l.match(/^([^:]{1,24}):\s*(.+)$/),u=l.match(URLRE);
    const key=m&&!/^https?$/i.test(m[1])?m[1].trim():'';
    if(u&&/^entrad?(es|as?)?$/i.test(key))r.tickets.push(u[0]);
    else if(u&&!r.info&&(/^(info|web|más info|més info|informació)/i.test(key)||!key))r.info=u[0];
    else if(key)r.rows.push([key,m[2]]);
    else if(!r.sub)r.sub=l;else r.rows.push(['',l]);
  });
  try{Object.defineProperty(e,'_info',{value:r,configurable:true,writable:true,enumerable:false})}catch(_){}
  return r;
}
const ICL={map:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
  tk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/></svg>',
  web:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>'};
let infoEv=null;
function openInfo(ev){
  if(ev&&ev.priv){toast('🎁 És una sorpresa');return}
  infoEv=ev;const r=evInfo(ev);
  $('#inT').textContent=ev.t;
  $('#inWhen').textContent=ev.fin?spanTxt(ev,true):pdate(ev.d).toLocaleDateString('ca-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+(ev.time?' · '+ev.time:'');
  $('#inSub').hidden=!r.sub;$('#inSub').textContent=r.sub;
  const rows=(ev.loc?[['Lloc',ev.loc]]:[]).concat(r.rows);
  $('#inDl').hidden=!rows.length;
  $('#inDl').innerHTML=rows.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('');
  const a=(u,ic,txt,pri)=>'<a class="btn'+(pri?' pri':'')+'" href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+ICL[ic]+esc(txt)+'</a>';
  let l='';
  if(ev.loc)l+=a('https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(ev.loc),'map','Com arribar-hi');
  r.tickets.forEach((u,i)=>l+=a(u,'tk',r.tickets.length>1?'Entrada '+(i+1):'Veure l\'entrada',true));
  if(r.info)l+=a(r.info,'web','Més informació');
  $('#inLinks').innerHTML=l;$('#inLinks').hidden=!l;
  $('#inEdit').hidden=!!ev.rec||!!ev.fin;
  $('#dInfo').showModal();
}
$('#inClose').onclick=()=>$('#dInfo').close();
$('#inEdit').onclick=()=>{$('#dInfo').close();openEv(infoEv)};

/* editor de eventos */
let editing=null,pickC=0;
function paintColors(){$('#evC').innerHTML=COLORS.map((c,i)=>'<button type="button" style="--c:'+c+'" data-c="'+i+'" class="'+(i===pickC?'sel':'')+'" aria-label="Color '+(i+1)+'"></button>').join('')}
$('#evC').onclick=e=>{const b=e.target.closest('[data-c]');if(b){pickC=+b.dataset.c;paintColors()}};
function openEv(ev,day){
  if(ev&&ev.priv){toast('🎁 És una sorpresa');return}
  editing=ev||null;pickC=ev?ev.c|0:0;
  $('#evHead').textContent=ev?'Edita l\'esdeveniment':'Nou esdeveniment';
  $('#evT').value=ev?ev.t:'';$('#evD').value=ev?ev.d:day;$('#evH').value=ev?ev.time:'';
  const ro=!!(ev&&ev.rec);
  $('#evDel').style.visibility=ev&&!ro?'visible':'hidden';
  ['#evT','#evD','#evH'].forEach(q=>$(q).disabled=ro);$('#evSave').hidden=ro;$('#evC').style.pointerEvents=ro?'none':'';
  $('#evNote').hidden=!(ro||(!ev&&gOn()));
  $('#evNote').textContent=ro?'És un esdeveniment que es repeteix: canvia\'l des de Google Calendar.':'Es desarà al calendari familiar de Google.';
  paintColors();$('#dEv').showModal();if(!ev)$('#evT').focus();
}
$('#fEv').addEventListener('submit',e=>{
  const t=$('#evT').value.trim(),d=$('#evD').value;if(!t||!d){e.preventDefault();return}
  const time=$('#evH').value;
  if(gOn()){
    if(editing){Object.assign(editing,{t,d,time,c:pickC});gWrite({accion:'editar',id:editing.id,t,d,time,c:pickC})}
    else{{const n={id:'tmp'+uid(),t,d,time,c:pickC,g:1};G.events.push(n);if(G.home&&G.home!==G.events)G.home.push(n)}gWrite({accion:'crear',t,d,time,c:pickC})}
    refreshEv();return;
  }
  if(editing)Object.assign(editing,{t,d,time,c:pickC});
  else events.push({id:uid(),t,d,time,c:pickC});
  saveEv();
});
$('#evCancel').onclick=()=>$('#dEv').close();
$('#evDel').onclick=()=>{if(!editing)return;const old=editing;
  if(gOn()){G.events=G.events.filter(x=>x!==old);if(G.home)G.home=G.home.filter(x=>x.id!==old.id);refreshEv();$('#dEv').close();gWrite({accion:'borrar',id:old.id});return}
  events=events.filter(x=>x!==old);saveEv();$('#dEv').close();toast('Esdeveniment esborrat')};

/* importar .ics (eventos sueltos; las repeticiones no se expanden) */
$('#icsFile').addEventListener('change',async e=>{
  const file=e.target.files[0];if(!file)return;
  const txt=(await file.text()).replace(/\r?\n[ \t]/g,'');let n=0;
  for(const blk of txt.split('BEGIN:VEVENT').slice(1)){
    const get=k=>{const m=blk.match(new RegExp('^'+k+'[^:\\n]*:(.*)$','m'));return m?m[1].trim():''};
    const s=get('DTSTART');const t=get('SUMMARY').replace(/\\,/g,',').replace(/\\n/gi,' ').replace(/\\;/g,';');
    const m=s.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?/);if(!m||!t)continue;
    let d,time='';
    if(m[4]){const dt=m[7]?new Date(Date.UTC(+m[1],m[2]-1,+m[3],+m[4],+m[5])):new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5]);d=ymd(dt);time=pad(dt.getHours())+':'+pad(dt.getMinutes())}
    else d=m[1]+'-'+m[2]+'-'+m[3];
    if(events.some(x=>x.t===t&&x.d===d&&x.time===time))continue;
    events.push({id:uid(),t,d,time,c:1});n++;
  }
  e.target.value='';saveEv();toast(n+' esdeveniments importats');
});

/* ---------- reloj, próximo evento y salvapantallas ---------- */
let last=Date.now(),saverOn=false,driftAt=0,lastDay='';
const isNight=()=>{if(!cfg.night)return false;const[a,b]=cfg.night.split('-').map(Number),h=new Date().getHours();return a<b?h>=a&&h<b:h>=a||h<b};
function nextEvents(){
  const k=ymd(new Date()),hm=hmNow(),lim=ymd(addD(new Date(),NEXT_DIAS));
  const src=(gOn()?(G.home||G.events):events).concat(bdAround(new Date().getFullYear()));
  return src.filter(e=>e.d<=lim).filter(e=>e.d>k||(e.d===k&&(!e.time||e.time>=hm))).sort((a,b)=>(a.d+(a.time||'00:00')).localeCompare(b.d+(b.time||'00:00'))).slice(0,4);
}
const nextEvent=()=>nextEvents()[0];
function whenTxt(n){
  const k=ymd(new Date());
  const day=n.d===k?'Avui':n.d===ymd(addD(new Date(),1))?'Demà':pdate(n.d).toLocaleDateString('ca-ES',{weekday:'long',day:'numeric'});
  return day.charAt(0).toUpperCase()+day.slice(1)+(n.time?' · '+n.time:' · tot el dia');
}
/* ---------- fase lunar ---------- */
// Fases lunares (Meeus, Astronomical Algorithms, cap. 49). type: 0 nueva, 1 c. creciente, 2 llena, 3 c. menguante
function moonPhaseDate(k,type){
  k=k+type/4;const T=k/1236.85,rad=Math.PI/180;
  let jde=2451550.09766+29.530588861*k+0.00015437*T*T-0.00000015*T**3+0.00000000073*T**4;
  const E=1-0.002516*T-0.0000074*T*T;
  const M=(2.5534+29.1053567*k-0.0000014*T*T-0.00000011*T**3)*rad;
  const Mp=(201.5643+385.81693528*k+0.0107582*T*T+0.00001238*T**3-0.000000058*T**4)*rad;
  const F=(160.7108+390.67050284*k-0.0016118*T*T-0.00000227*T**3+0.000000011*T**4)*rad;
  const O=(124.7746-1.56375588*k+0.0020672*T*T+0.00000215*T**3)*rad;
  const s=Math.sin;let c;
  if(type===0||type===2){
    const a=type===0?[-0.4072,0.17241,0.01608,0.01039,0.00739,-0.00514,0.00208]:[-0.40614,0.17302,0.01614,0.01043,0.00734,-0.00515,0.00209];
    c=a[0]*s(Mp)+a[1]*E*s(M)+a[2]*s(2*Mp)+a[3]*s(2*F)+a[4]*E*s(Mp-M)+a[5]*E*s(Mp+M)+a[6]*E*E*s(2*M)
      -0.00111*s(Mp-2*F)-0.00057*s(Mp+2*F)+0.00056*E*s(2*Mp+M)-0.00042*s(3*Mp)+0.00042*E*s(M+2*F)
      +0.00038*E*s(M-2*F)-0.00024*E*s(2*Mp-M)-0.00017*s(O)-0.00007*s(Mp+2*M)+0.00004*s(2*Mp-2*F)
      +0.00004*s(3*M)+0.00003*s(Mp+M-2*F)+0.00003*s(2*Mp+2*F)-0.00003*s(Mp+M+2*F)+0.00003*s(Mp-M+2*F)
      -0.00002*s(Mp-M-2*F)-0.00002*s(3*Mp+M)+0.00002*s(4*Mp);
  }else{
    c=-0.62801*s(Mp)+0.17172*E*s(M)-0.01183*E*s(Mp+M)+0.00862*s(2*Mp)+0.00804*s(2*F)+0.00454*E*s(Mp-M)
      +0.00204*E*E*s(2*M)-0.0018*s(Mp-2*F)-0.0007*s(Mp+2*F)-0.0004*s(3*Mp)-0.00034*E*s(2*Mp-M)
      +0.00032*E*s(M+2*F)+0.00032*E*s(M-2*F)-0.00028*E*E*s(Mp+2*M)+0.00027*E*s(2*Mp+M)-0.00017*s(O)
      -0.00005*s(Mp-M-2*F)+0.00004*s(2*Mp+2*F)-0.00004*s(Mp+M+2*F)+0.00004*s(Mp-2*M)+0.00003*s(Mp+M-2*F)
      +0.00003*s(3*M)+0.00002*s(2*Mp-2*F)+0.00002*s(Mp-M+2*F)-0.00002*s(3*Mp+M);
    const cs=Math.cos,W=0.00306-0.00038*E*cs(M)+0.00026*cs(Mp)-0.00002*cs(Mp-M)+0.00002*cs(Mp+M)+0.00002*cs(2*F);
    c+=type===1?W:-W;
  }
  jde+=c-69/86400; // TT -> UT aprox.
  return new Date((jde-2440587.5)*86400000);
}
const SYN=29.530588853,PH=['Lluna nova','Quart creixent','Lluna plena','Quart minvant'],PHS=['Nova','Creixent','Plena','Minvant'],PHL=['Nova','Creixent','Plena','Minvant'];
let moonCache={day:'',ev:[]};
function moonEvents(){
  const n=new Date(),key=ymd(n);
  if(moonCache.day!==key){
    const y=n.getFullYear()+(n-new Date(n.getFullYear(),0,1))/31557600000,k0=Math.floor((y-2000)*12.3685);
    const ev=[];for(let k=k0-2;k<k0+3;k++)for(let t=0;t<4;t++)ev.push({t,d:moonPhaseDate(k,t)});
    ev.sort((a,b)=>a.d-b.d);moonCache={day:key,ev};
  }
  return moonCache.ev;
}
function moonSvg(age,cls){ // age en días desde luna nueva; iluminado a la derecha cuando crece (hemisferio norte)
  const R=20,th=2*Math.PI*age/SYN,rx=Math.abs(Math.cos(th))*R,wax=age<SYN/2,cres=Math.cos(th)>0;
  let lit;
  if(age<0.4||age>SYN-0.4)lit='';
  else if(Math.abs(age-SYN/2)<0.4)lit='<circle cx="24" cy="24" r="20" class="ml"/>';
  else lit='<path class="ml" d="M24 4A20 20 0 0 '+(wax?1:0)+' 24 44A'+rx.toFixed(2)+' 20 0 0 '+(wax?(cres?0:1):(cres?1:0))+' 24 4Z"/>';
  return '<svg viewBox="0 0 48 48" class="'+(cls||'')+'" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#24262d" stroke="#3a3d47" stroke-width="1"/>'+lit+'</svg>';
}
function alignMoon(){
  const m=$('#moon'),w=$('.wx'),h=$('#hours');if(!m||!w||!h)return;
  const mr=m.getBoundingClientRect(),wr=w.getBoundingClientRect(),hr=h.getBoundingClientRect();
  if(Math.abs(mr.top-wr.top)>4||!hr.height){m.style.removeProperty('--mtop');m.style.removeProperty('--md');return} // sin el tiempo al lado
  const top=Math.round(hr.bottom-mr.top-2); // -1 borde de la caja, -1 grosor de la línea
  m.style.setProperty('--mtop',top+'px');
  const md=Math.max(70,Math.min(top-90,m.clientWidth-28,170));
  m.style.setProperty('--md',md+'px');
}
const roMoon=roSafe(()=>alignMoon());
function renderMoon(){
  const now=new Date(),ev=moonEvents();
  let i=ev.findIndex(e=>e.d>now);if(i<1)return;
  const prev=ev[i-1],nx=ev.slice(i,i+4);
  let lastNew=ev.slice(0,i).reverse().find(e=>e.t===0);
  const age=lastNew?(now-lastNew.d)/864e5:((prev.t*SYN/4)+(now-prev.d)/864e5);
  const ill=Math.round((1-Math.cos(2*Math.PI*age/SYN))/2*100);
  const near=[prev,ev[i]].find(e=>ymd(e.d)===ymd(now));
  const name=near?PH[near.t]:['Lluna creixent','Gibosa creixent','Gibosa minvant','Lluna minvant'][prev.t];
  const dl=d=>{const k=ymd(d);const wd=k===ymd(now)?'avui':k===ymd(addD(now,1))?'demà':d.toLocaleDateString('ca-ES',{weekday:'short'}).replace('.','');return '<i>'+wd+'</i><time>'+d.getDate()+'</time>'};
  const tAge=t=>[0.01,SYN/4,SYN/2,SYN*3/4][t];
  $('#moon').innerHTML='<div class="mnow">'+moonSvg(age)+'<div><b>'+name+'</b><span>'+ill+' % il·luminada</span></div></div>'+
    '<div class="mnext">'+nx.map(e=>'<div title="'+PH[e.t]+' · '+e.d.toLocaleString('ca-ES',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+'" aria-label="'+PH[e.t]+', '+e.d.toLocaleDateString('ca-ES',{weekday:'long',day:'numeric'})+'">'+moonSvg(tAge(e.t))+dl(e.d)+'</div>').join('')+'</div>';
  alignMoon();
}
function shortWhen(n){
  const k=ymd(new Date()),d=n.d===k?'Avui':n.d===ymd(addD(new Date(),1))?'Demà':pdate(n.d).toLocaleDateString('ca-ES',{weekday:'short',day:'numeric'}).replace('.','');
  return d.charAt(0).toUpperCase()+d.slice(1)+(n.time?' · '+n.time:'');
}
function renderNext(){
  const list=nextEvents(),n=list[0];
  if(!n){$('#next').innerHTML='<div class="next"><div class="lb">Pròxim</div><div class="wh" style="color:var(--mute)">Res previst</div></div>';return}
  $('#next').innerHTML='<div class="next" data-id="'+esc(n.id)+'" style="--c:'+evC(n)+'"><div class="lb">Pròxim</div><div class="tt">'+esc(n.t)+'</div><div class="wh">'+esc(whenTxt(n))+'</div></div>'+
    (list.length>1?'<div class="nmore">'+list.slice(1).map(e=>'<button data-id="'+esc(e.id)+'" style="--c:'+evC(e)+'"><span class="w">'+esc(shortWhen(e))+'</span><span class="t">'+esc(e.t)+'</span></button>').join('')+'</div>':'');
  // quita los que no caben enteros
  const box=$('#next'),more=box.querySelector('.nmore');
  if(more){const bs=[...more.children];while(bs.length&&box.scrollHeight>box.clientHeight+1)bs.pop().remove();if(!more.children.length)more.remove()}
}
$('#next').addEventListener('click',e=>{
  const b=e.target.closest('[data-id]');if(!b)return;
  const ev=evList().find(x=>x.id===b.dataset.id)||(G.home||[]).concat(bdAround(new Date().getFullYear())).find(x=>x.id===b.dataset.id);if(!ev)return;
  if(ev.loc||ev.desc||ev.fin)openInfo(ev);else openEv(ev);
});
const roNext=roSafe(()=>renderNext(),PHONE);roNext.observe($('.clk'));
function renderChip(){
  $('#tchipbox').innerHTML=T.end?'<button class="chip" id="tchip">⏱ '+fmt(T.end-Date.now())+'</button>':'';
}
function tick(){
  const n=new Date(),hh=pad(n.getHours()),mm=pad(n.getMinutes());
  $('#time').innerHTML=hh+':'+mm+'<span class="sec">'+pad(n.getSeconds())+'</span>';
  const ds=n.toLocaleDateString('ca-ES',{weekday:'long',day:'numeric',month:'long'});
  $('#date').textContent=ds;
  if(lastDay!==ymd(n)){const first=!lastDay;lastDay=ymd(n);if(!first){wk=monday(n);renderWeather()}renderCal();renderNext()}
  document.body.classList.toggle('night',isNight()&&!saverOn&&!PHONE);
  if(n.getSeconds()===0){renderNext();renderCal();renderMoon()}
  timerTick();
  if(!PHONE&&!saverOn&&cfg.idle>0&&Date.now()-last>cfg.idle*60000&&!document.querySelector('dialog[open]'))showSaver();
  if(saverOn){
    $('#stime').textContent=hh+':'+mm;$('#sdate').textContent=ds;
    $('#saver').classList.toggle('night',isNight());
    if(Date.now()-driftAt>60000)drift();
  }
}
function saverInfo(){
  let h='';
  if(wx?.data){const c=wx.data.current;h+='<span>'+wIcon(c.weather_code,c.is_day)+Math.round(c.temperature_2m)+'° '+esc(WDESC[c.weather_code]||'')+'</span>'}
  const n=nextEvent();if(n&&n.d===ymd(new Date()))h+='<span>'+esc(n.time||'Avui')+' · '+esc(n.t)+'</span>';
  if(T.end)h+='<span style="color:var(--acc)">⏱ '+fmt(T.end-Date.now())+'</span>';
  $('#sinfo').innerHTML=h;
}
function drift(){
  driftAt=Date.now();saverInfo();
  const b=$('#sbox'),r=b.getBoundingClientRect(),mx=Math.max(0,(innerWidth-r.width)/2-30),my=Math.max(0,(innerHeight-r.height)/2-30);
  b.style.transform='translate('+((Math.random()*2-1)*mx).toFixed(0)+'px,'+((Math.random()*2-1)*my).toFixed(0)+'px)';
}
function showSaver(){saverOn=true;$('#saver').classList.add('on');document.body.classList.remove('night');tick();driftAt=0;drift()}
function hideSaver(){saverOn=false;$('#saver').classList.remove('on');last=Date.now()}
$('#saver').addEventListener('pointerdown',e=>{e.stopPropagation();hideSaver()});
$('#clockbtn').onclick=showSaver;
$('#tchipbox').onclick=()=>{paintTimer();$('#dTimer').showModal()};
['pointerdown','keydown','touchstart'].forEach(t=>addEventListener(t,()=>{last=Date.now()},{passive:true}));

/* mantener la pantalla encendida (Safari 16.4+) */
let lock=null;
async function wake(){if(PHONE)return;try{if('wakeLock' in navigator&&!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}}catch(e){}}
addEventListener('pointerdown',wake,{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){wake();loadWeather();gDaily()}});

/* ---------- temporizador de cocina ---------- */
const T={total:300000,left:300000,end:0,ring:null};let actx=null;
const fmt=ms=>{ms=Math.max(0,ms);const s=Math.ceil(ms/1000);return (s>=3600?Math.floor(s/3600)+':':'')+pad(Math.floor(s/60)%60)+':'+pad(s%60)};
$('#presets').innerHTML=[1,3,5,10,15,20,30,60].map(m=>'<button class="btn" data-m="'+m+'">'+(m<60?m+' min':'1 h')+'</button>').join('');
$('#presets').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;stopRing();T.total=T.left=b.dataset.m*60000;T.end=0;paintTimer()};
function paintTimer(){$('#tdisp').textContent=fmt(T.end?T.end-Date.now():T.left);$('#tGo').textContent=T.ring?'Atura l\'alarma':T.end?'Pausa':(T.left<T.total?'Continua':'Comença');renderQuick();renderChip()}
$('#tGo').onclick=()=>{
  if(T.ring){stopRing();T.left=T.total;paintTimer();return}
  if(T.end){T.left=T.end-Date.now();T.end=0}
  else{try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume()}catch(e){}T.end=Date.now()+T.left}
  paintTimer();
};
$('#tReset').onclick=()=>{stopRing();T.end=0;T.left=T.total;paintTimer()};
$('#tClose').onclick=()=>$('#dTimer').close();
function timerTick(){
  if(!T.end)return;
  const left=T.end-Date.now();
  if(left<=0){T.end=0;T.left=0;startRing();if(saverOn)hideSaver();if(!$('#dTimer').open)$('#dTimer').showModal();paintTimer();toast('Temps!');return}
  if($('#dTimer').open)$('#tdisp').textContent=fmt(left);
  const c=$('#tchip');if(c)c.textContent='⏱ '+fmt(left);
  const q=$('#quick [data-a=timer]');if(q)q.lastChild.textContent=fmt(left);
}
function beep(){if(!actx)return;const t=actx.currentTime;[0,.25,.5].forEach(o=>{const g=actx.createGain(),os=actx.createOscillator();os.frequency.value=880;os.connect(g);g.connect(actx.destination);g.gain.setValueAtTime(.0001,t+o);g.gain.exponentialRampToValueAtTime(.4,t+o+.02);g.gain.exponentialRampToValueAtTime(.0001,t+o+.2);os.start(t+o);os.stop(t+o+.22)})}
function startRing(){stopRing();let n=0;beep();T.ring=setInterval(()=>{beep();if(++n>20)stopRing()},1500)}
function stopRing(){clearInterval(T.ring);T.ring=null}

/* ---------- accesos rápidos ---------- */
const IC={
  timer:'<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>',
  saver:'<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
  music:'<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
  play:'<svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10 9.2v5.6l4.8-2.8z"/></svg>',
  map:'<svg viewBox="0 0 24 24"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
  full:'<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  set:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
};
function renderQuick(){
  const safe=u=>/^[a-z][a-z0-9+.-]*:/i.test(u)&&!/^(javascript|data|vbscript):/i.test(u);
  $('#quick').innerHTML=
    '<button class="q'+(T.end||T.ring?' live':'')+'" data-a="timer">'+IC.timer+'<span>'+(T.end?fmt(T.end-Date.now()):'Temporitzador')+'</span></button>'+
    '<button class="q" data-a="saver">'+IC.saver+'Estalvi de pantalla</button>'+
    cfg.links.filter(l=>l.n&&safe(l.u)).map(l=>'<a class="q" href="'+esc(l.u)+'" target="_blank" rel="noopener">'+(IC[l.i]&&l.i!=='full'&&l.i!=='set'?IC[l.i]:'<span class="mono">'+esc(l.n.trim().charAt(0).toUpperCase())+'</span>')+esc(l.n)+'</a>').join('')+
    '<button class="q ico" data-a="full" aria-label="Pantalla completa" title="Pantalla completa">'+IC.full+'</button>'+
    '<button class="q ico" data-a="set" aria-label="Configuració" title="Configuració">'+IC.set+'</button>';
}
$('#quick').addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='timer'){paintTimer();$('#dTimer').showModal()}
  if(a==='saver')showSaver();
  if(a==='set')openSet();
  if(a==='full'){const d=document.documentElement,doc=document;
    try{if(doc.fullscreenElement||doc.webkitFullscreenElement)(doc.exitFullscreen||doc.webkitExitFullscreen).call(doc);else{const r=(d.requestFullscreen||d.webkitRequestFullscreen);if(r)r.call(d);else toast('Fes servir «Afegeix a la pantalla d\'inici» per veure-ho a pantalla completa')}}catch(err){toast('La pantalla completa no està disponible aquí')}}
});

/* ---------- ajustes ---------- */
let pending=null;
function linkRow(l){return '<div class="lr" data-i="'+esc(l.i||'')+'"><input placeholder="Nom" value="'+esc(l.n)+'"><input placeholder="https://…" value="'+esc(l.u)+'" inputmode="url" autocapitalize="off"><button type="button" aria-label="Treu">×</button></div>'}
/* tema */
const mqLight=matchMedia('(prefers-color-scheme: light)');
function applyTheme(t){
  const light=t==='light'||(t==='auto'&&mqLight.matches);
  document.documentElement.classList.toggle('light',light);
  COLORS=light?COL_L:COL_D;
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=light?'#efede8':'#0a0a0c';
  try{renderCal();renderNext();if($('#dDay').open)renderDay();if($('#dAg').open)agRender(AG.busy);if($('#dYear').open)yRender();if($('#dBd').open)bdRender()}catch(_){}
}
const onSys=()=>{if(cfg.theme==='auto')applyTheme('auto')};
if(mqLight.addEventListener)mqLight.addEventListener('change',onSys);else if(mqLight.addListener)mqLight.addListener(onSys);
function openSet(){
  pending=null;$('#sCity').value=cfg.city.name;$('#sCityOk').textContent='';
  $('#sIdle').value=String(cfg.idle);$('#sNight').value=cfg.night;$('#sTheme').value=cfg.theme||'dark';
  $('#sGUrl').value=cfg.gcal?.url||'';$('#sGKey').value=cfg.gcal?.key||'';$('#sGOk').textContent='';
  $('#sLinks').innerHTML=cfg.links.map(linkRow).join('');
  $('#dSet').showModal();
}
$('#sLinks').onclick=e=>{if(e.target.closest('button'))e.target.closest('.lr').remove()};
$('#sAddLink').onclick=()=>$('#sLinks').insertAdjacentHTML('beforeend',linkRow({n:'',u:'https://'}));
$('#sFind').onclick=async()=>{
  const q=$('#sCity').value.trim();if(!q)return;$('#sCityOk').textContent='Cercant…';
  try{const r=await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=ca&name='+encodeURIComponent(q));const j=await r.json();const p=j.results?.[0];
    if(!p){$('#sCityOk').textContent='No s\'ha trobat';return}
    pending={name:p.name,lat:p.latitude,lon:p.longitude};$('#sCityOk').textContent='✓ '+[p.name,p.admin1,p.country].filter(Boolean).join(', ');
  }catch(e){$('#sCityOk').textContent='Sense connexió'}
};
$('#sGeo').onclick=()=>{
  if(!navigator.geolocation){$('#sCityOk').textContent='Ubicació no disponible';return}
  $('#sCityOk').textContent='Obtenint la ubicació…';
  navigator.geolocation.getCurrentPosition(p=>{pending={name:'La meva ubicació',lat:+p.coords.latitude.toFixed(3),lon:+p.coords.longitude.toFixed(3)};$('#sCity').value='La meva ubicació';$('#sCityOk').textContent='✓ Ubicació obtinguda'},()=>{$('#sCityOk').textContent='Permís denegat'},{timeout:10000});
};
$('#sIcs').onclick=()=>$('#icsFile').click();
$('#sGTest').onclick=async()=>{
  const url=$('#sGUrl').value.trim(),key=$('#sGKey').value.trim();
  if(!/^https:\/\/script\.google(usercontent)?\.com\//.test(url)){$('#sGOk').textContent='La URL ha de ser de script.google.com';return}
  $('#sGOk').textContent='Provant…';
  try{const j=await gFetch(url,key,gWindow());$('#sGOk').textContent='✓ '+String(j.calendario||'Calendari')+': '+(j.eventos||[]).length+' esdeveniments'}
  catch(e){$('#sGOk').textContent='✗ '+(e.message||'Error')}
};
$('#sClear').onclick=e=>{const b=e.target;if(b.dataset.sure){events=[];saveEv();b.textContent='Esborra tots els esdeveniments';delete b.dataset.sure;toast('Esdeveniments esborrats')}else{b.dataset.sure=1;b.textContent='Toca un altre cop per confirmar';setTimeout(()=>{if(b.dataset.sure){delete b.dataset.sure;b.textContent='Esborra tots els esdeveniments'}},4000)}};
$('#sCancel').onclick=()=>{$('#dSet').close();applyTheme(cfg.theme||'dark')};
$('#sTheme').onchange=()=>applyTheme($('#sTheme').value); // vista previa al momento
$('#dSet').addEventListener('cancel',()=>applyTheme(cfg.theme||'dark'));
$('#fSet').addEventListener('submit',()=>{
  const moved=!!pending;if(pending)cfg.city=pending;
  cfg.idle=+$('#sIdle').value;cfg.night=$('#sNight').value;cfg.theme=$('#sTheme').value;applyTheme(cfg.theme);
  cfg.links=[...$('#sLinks').querySelectorAll('.lr')].map(r=>{const i=r.querySelectorAll('input');return{n:i[0].value.trim(),u:i[1].value.trim(),i:r.dataset.i||''}}).filter(l=>l.n&&l.u&&l.u!=='https://');
  const gu=$('#sGUrl').value.trim(),gk=$('#sGKey').value.trim();
  cfg.gcal=gu&&gk&&/^https:\/\/script\.google(usercontent)?\.com\//.test(gu)?{url:gu,key:gk}:null;
  G.err='';store('casa.cfg',cfg);renderQuick();if(moved)loadWeather();srcTxt();refreshEv();gLoad();bdLoad();toast('Configuració desada');
});

/* ---------- tipos de evento (por el título) ---------- */
const KINDS=[{k:'surprise',n:'🎁 Sorpreses',c:'#ff7eb6'},{k:'bday',n:'🎂 Aniversaris',c:BDC_D},{k:'marc',n:'⚽ Marc',c:'#5fd6a4'},{k:'eric',n:'⚽ Eric',c:'#ffc35a'},{k:'fcb',n:'🔵🔴 Barça',c:'#5b8cff'},{k:'show',n:'🎭 Espectacles',c:'#c08bff'},{k:'trip',n:'✈️ Viatges',c:'#4fd1e0'},{k:'other',n:'Altres',c:'#9aa0ab'}];
function kindOf(e){
  const t=e.t||'';
  if(e.priv||/🎁/.test(t))return 'surprise';
  if(e.bd||/🎂/.test(t))return 'bday';
  if(/\bEric\b/i.test(t))return 'eric';
  if(/⚽/.test(t)&&/\bMarc\b/i.test(t))return 'marc';
  if(/🔵🔴|\bBar[cç]a\b|FC Barcelona/i.test(t))return 'fcb';
  if(/🎭|🎵/.test(t))return 'show';
  if(/✈|\bvia(je|tge)\b/i.test(t))return 'trip';
  return 'other';
}

/* ---------- año completo ---------- */
const YV={y:0,list:[],at:0,err:'',busy:false,hide:new Set(load('casa.yhide',[]))};
const yDefault=()=>{const n=new Date();return n.getMonth()===11?n.getFullYear()+1:n.getFullYear()};
function yUseCache(){const c=load('casa.year',null);if(c&&c.y===YV.y){YV.list=c.list||[];YV.at=c.at||0}else{YV.list=[];YV.at=0}}
async function yLoad(){
  if(YV.busy)return;YV.busy=true;YV.err='';
  const Y=YV.y,end=new Date(Y+1,0,1),parts=[];
  for(let a=new Date(Y,0,1);a<end;a=addD(a,61)){const b=addD(a,61);parts.push([ymd(a),ymd(b<end?b:end)])}
  ySrc();
  try{
    const res=await Promise.all(parts.map(([a,b])=>agFetch(a,b,true)));
    const seen=new Set(),out=[];
    res.flat().forEach(e=>{const k=e.id+'|'+e.d;if(!seen.has(k)&&e.d<=Y+'-12-31'&&(e.fin||e.d)>=Y+'-01-01'){seen.add(k);out.push(e)}});
    if(YV.y===Y){YV.list=out;YV.at=Date.now();store('casa.year',{y:Y,list:out,at:YV.at})}
  }catch(e){if(YV.y===Y)YV.err='Sense connexió amb Google'}
  YV.busy=false;if(YV.y===Y)yRender();
}
function ySrc(){
  const el=$('#ySrc'),t=YV.at?new Date(YV.at):null,hm=t?pad(t.getHours())+':'+pad(t.getMinutes()):'';
  el.className='ysrc'+(YV.err?' err':'');
  el.textContent=YV.busy?'Carregant…'+(hm?' (dades de les '+hm+')':''):YV.err?YV.err+(hm?' · dades de les '+hm:''):gOn()?'Google · '+hm:'Només en aquest iPad';
}
function yRender(){
  const Y=YV.y,today=ymd(new Date());
  $('#yT').textContent=Y;
  const by={},cnt={};
  YV.list.concat(bdYear(Y)).forEach(e=>{const k=kindOf(e);cnt[k]=(cnt[k]||0)+1;if(YV.hide.has(k))return;for(let d=pdate(e.d),n=0;n<spanN(e);n++,d=addD(d,1)){const x=ymd(d);(by[x]=by[x]||new Set()).add(k)}});
  const col={};KINDS.forEach(x=>col[x.k]=x.c);
  let h='';
  for(let m=0;m<12;m++){
    const first=new Date(Y,m,1),off=(first.getDay()+6)%7,n=new Date(Y,m+1,0).getDate();
    h+='<div class="ym'+(today.slice(0,7)===ymd(first).slice(0,7)?' cur':'')+'"><div class="ymt">'+esc(first.toLocaleDateString('ca-ES',{month:'long'}))+'</div><div class="ywd">'+['Dl','Dt','Dc','Dj','Dv','Ds','Dg'].map(x=>'<span>'+x+'</span>').join('')+'</div><div class="ydg">';
    for(let i=0;i<off;i++)h+='<span></span>';
    for(let d=1;d<=n;d++){
      const k=ymd(new Date(Y,m,d)),fe=fest(k),dow=(off+d-1)%7,ks=by[k]?KINDS.map(x=>x.k).filter(x=>by[k].has(x)):[];
      let st='';
      if(ks.length){const p=100/ks.length;st=' style="--g:'+ks.map((x,i)=>col[x]+' '+(i*p).toFixed(2)+'% '+((i+1)*p).toFixed(2)+'%').join(',')+';--in:color-mix(in srgb,'+col[ks[0]]+' 22%,var(--panel2))"'}
      h+='<button class="yd'+(dow===6?' sun':'')+(fe?' fest':'')+(k<today?' past':'')+(k===today?' today':'')+'" data-d="'+k+'" aria-label="'+esc(pdate(k).toLocaleDateString('ca-ES',{weekday:'long',day:'numeric',month:'long'}))+(fe?', festiu: '+esc(fe):'')+(ks.length?', '+esc(ks.map(x=>KINDS.find(z=>z.k===x).n).join(', ')):'')+'"><span class="yn'+(ks.length?' ev':'')+'"'+st+'>'+d+'</span></button>';
    }
    h+='</div></div>';
  }
  $('#yGrid').innerHTML=h;
  $('#yLeg').innerHTML=KINDS.map(x=>'<button type="button" data-k="'+x.k+'" class="'+(YV.hide.has(x.k)?'off':'')+'" style="--c:'+x.c+'" aria-pressed="'+!YV.hide.has(x.k)+'"><i></i><span>'+esc(x.n)+'</span><b>'+(cnt[x.k]||0)+'</b></button>').join('')+'<span class="fl"><i></i>Festiu</span>';
  ySrc();
}
function yGo(Y){YV.y=Y;yUseCache();yRender();yLoad()}
$('#yearW').onclick=()=>{$('#dYear').showModal();yGo(YV.y||yDefault());if(PHONE){const m=$('#yGrid .ym.cur');if(m)m.scrollIntoView({block:'start'})}};
$('#yClose').onclick=()=>$('#dYear').close();
$('#yPrev').onclick=()=>yGo(YV.y-1);
$('#yNext').onclick=()=>yGo(YV.y+1);
$('#yLeg').onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;YV.hide.has(k)?YV.hide.delete(k):YV.hide.add(k);store('casa.yhide',[...YV.hide]);yRender()};
$('#yGrid').addEventListener('click',e=>{const b=e.target.closest('.yd');if(b)openDay(b.dataset.d)});
$('#dEv').addEventListener('close',()=>{if($('#dYear').open)setTimeout(yLoad,1500)});

/* ---------- agenda en lista ---------- */
const AG={from:'',to:'',list:[],filter:'all',busy:false,err:''};
const AG_DIAS=30;
async function agFetch(desde,hasta,sinCumples){
  const dias=Math.round((pdate(hasta)-pdate(desde))/864e5);
  if(gOn()){const j=await gFetch(cfg.gcal?.url||'',cfg.gcal?.key||'',{desde,dias});return (Array.isArray(j.eventos)?j.eventos:[]).map(clean).filter(e=>/^\d{4}-\d{2}-\d{2}$/.test(e.d)).concat(sinCumples?[]:bdRange(desde,hasta))}
  return events.filter(e=>(e.fin||e.d)>=desde&&e.d<hasta).concat(sinCumples?[]:bdRange(desde,hasta));
}
async function agLoad(more){
  if(AG.busy)return;AG.busy=true;AG.err='';
  if(!more){AG.from=ymd(new Date());AG.to=AG.from;AG.list=[]}
  const desde=AG.to,hasta=ymd(addD(pdate(desde),AG_DIAS));
  agRender(true);
  try{
    const got=await agFetch(desde,hasta);
    const seen=new Set(AG.list.map(e=>e.id+'|'+e.d));
    got.forEach(e=>{if(!seen.has(e.id+'|'+e.d))AG.list.push(e)});
    AG.to=hasta;
  }catch(e){
    AG.err='No s\'ha pogut carregar de Google: es mostra el que ja hi ha a la pantalla';
    const seen=new Set(AG.list.map(e=>e.id+'|'+e.d));
    evList().filter(e=>(e.fin||e.d)>=desde&&e.d<hasta).forEach(e=>{if(!seen.has(e.id+'|'+e.d))AG.list.push(e)});
    AG.to=hasta;
  }
  AG.busy=false;agRender();
}
function agItems(){
  const k=ymd(new Date()),hm=hmNow();
  return AG.list.filter(e=>(e.fin&&e.fin>=k)||e.d>k||(e.d===k&&(!e.time||e.time>=hm)))
    .filter(e=>AG.filter==='all'||kindOf(e)===AG.filter)
    .sort((a,b)=>(agD(a)+(a.time||'00:00')).localeCompare(agD(b)+(b.time||'00:00')));
}
function agD(e){const k=ymd(new Date());return e.d<k?k:e.d}
function agDayLabel(k){
  const d=pdate(k),t=ymd(new Date()),m=ymd(addD(new Date(),1));
  const long=d.toLocaleDateString('ca-ES',{weekday:'long',day:'numeric',month:'long'});
  if(k===t)return ['Avui',long];if(k===m)return ['Demà',long];
  return [long.charAt(0).toUpperCase()+long.slice(1),''];
}
const agPlace=e=>e.loc||(evInfo(e).rows.find(r=>/^(pista|lugar|sitio|lloc)$/i.test(r[0]))||[])[1]||'';
function agRender(loading){
  const items=agItems();let h='',last='';
  items.forEach(e=>{
    const ed=agD(e);
    if(ed!==last){last=ed;const [a,b]=agDayLabel(ed),fe=fest(ed),dow=pdate(ed).getDay();
      h+='<div class="agday'+(fe||dow===0?' red':'')+'"><b>'+esc(a)+'</b>'+(b?' · '+esc(b):'')+(fe?'<span class="fs">'+esc(fe)+'</span>':'')+'</div>'}
    const pl=e.fin?spanTxt(e)+(agPlace(e)?' · '+agPlace(e):''):agPlace(e);
    h+='<button class="agev" data-id="'+esc(e.id)+'" data-d="'+esc(e.d)+'" style="--c:'+evC(e)+'"><time>'+esc(e.fin?spanN(e)+' dies':e.time||'Tot el dia')+'</time><span class="at">'+esc(e.t)+'</span>'+(evInfo(e).tickets.length?TK:'<span></span>')+(pl?'<span class="ap">'+esc(pl)+'</span>':'')+'</button>';
  });
  const fT=d=>pdate(d).toLocaleDateString('ca-ES',{day:'numeric',month:'short'});
  if(!items.length&&!loading)h='<div class="agempty">'+(AG.filter==='all'?'No hi ha res previst':'No hi ha esdeveniments d\'aquest tipus')+' fins al '+esc(fT(ymd(addD(pdate(AG.to),-1))))+'.</div>';
  if(AG.err)h='<div class="evnote" style="margin-top:14px">'+esc(AG.err)+'</div>'+h;
  h+='<div class="agmore">'+(loading?'<span class="agempty" style="padding:0">Carregant…</span>':'<button type="button" class="btn" id="agMore">Mostra\'n més (fins al '+esc(fT(ymd(addD(pdate(AG.to),AG_DIAS-1))))+')</button>')+'</div>';
  $('#agBody').innerHTML=h;
}
function agText(){
  const items=agItems();if(!items.length)return '';
  const f=d=>{const s=pdate(d).toLocaleDateString('ca-ES',{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,'');return s.charAt(0).toUpperCase()+s.slice(1)};
  let out='',last='';
  items.forEach(e=>{
    const ed=agD(e);
    if(ed!==last){last=ed;out+=(out?'\n':'')+f(ed)+(fest(ed)?' (festiu)':'')+'\n'}
    const pl=agPlace(e);
    out+='· '+(e.fin?spanTxt(e).toLowerCase():e.time||'Tot el dia')+' '+e.t+(pl?' — '+pl:'')+'\n';
  });
  return out.trim();
}
async function copyText(t){
  try{await navigator.clipboard.writeText(t);return true}catch(_){}
  try{const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;opacity:0;top:0';$('#dAg').appendChild(a);a.select();a.setSelectionRange(0,t.length);const ok=document.execCommand('copy');a.remove();return ok}catch(_){return false}
}
$('#agendaW').onclick=()=>{$('#dAg').showModal();agLoad(false)};
$('#agClose').onclick=()=>$('#dAg').close();
$('#agF').onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;AG.filter=b.dataset.f;$('#agF').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));agRender(AG.busy)};
$('#agBody').addEventListener('click',e=>{
  if(e.target.closest('#agMore')){agLoad(true);return}
  const b=e.target.closest('.agev');if(!b)return;
  const ev=AG.list.find(x=>x.id===b.dataset.id&&x.d===b.dataset.d);if(!ev)return;
  if(ev.loc||ev.desc||ev.fin)openInfo(ev);else openEv(ev);
});
$('#agCopy').onclick=async()=>{
  const b=$('#agCopy'),t=agText();
  const msg=!t?'No hi ha res a copiar':await copyText(t)?'✓ Copiada':'No s\'ha pogut copiar';
  b.textContent=msg;clearTimeout(b._t);b._t=setTimeout(()=>b.textContent='Copia com a text',2200);
};
// si se edita o borra algo desde la agenda, se vuelve a cargar
$('#dEv').addEventListener('close',()=>{if($('#dAg').open)setTimeout(()=>agLoad(false),1500)});

/* ---------- ventana de cumpleaños por meses ---------- */
const BV={y:0};
function bdRender(){
  const Y=BV.y,today=ymd(new Date()),list=bdYear(Y);
  $('#bT').textContent=Y;
  const up=list.filter(e=>e.d>=today).sort((a,b)=>a.d.localeCompare(b.d))[0];
  let h='';
  for(let m=0;m<12;m++){
    const mm=pad(m+1),first=new Date(Y,m,1),items=list.filter(e=>e.d.slice(5,7)===mm).sort((a,b)=>a.d.localeCompare(b.d));
    h+='<div class="bm'+(today.slice(0,7)===Y+'-'+mm?' cur':'')+'"><div class="bmt"><span>'+esc(first.toLocaleDateString('ca-ES',{month:'long'}))+'</span>'+(items.length?'<b>'+items.length+'</b>':'')+'</div><div class="bml">';
    h+=items.length?items.map(e=>{const p=BD.list[e.bi],d=pdate(e.d),wd=d.toLocaleDateString('ca-ES',{weekday:'short'}).replace('.','');
      return '<button class="bdr'+(e.d<today?' past':'')+(e.d===today?' today':'')+(e===up&&e.d!==today?' next':'')+'" data-id="'+esc(e.id)+'"><span class="bdd"><b>'+d.getDate()+'</b><i>'+esc(wd)+'</i></span><span class="bdn"><span>'+esc(p.n)+(e.d===today?' 🎉':'')+'</span>'+(p.f?'<i>'+esc(p.f)+'</i>':'')+'</span>'+(e.age?'<span class="bda"><b>'+e.age+'</b><i>anys</i></span>':'')+'</button>'}).join(''):'<div class="bme">—</div>';
    h+='</div></div>';
  }
  $('#bGrid').innerHTML=h;
  const sin=BD.list.filter(p=>!p.d).map(p=>p.n);
  $('#bFoot').innerHTML=(up?'<span class="bnx">Pròxim: <b>'+esc(BD.list[up.bi].n)+'</b> · '+esc(up.d===today?'avui!':pdate(up.d).toLocaleDateString('ca-ES',{weekday:'long',day:'numeric',month:'long'})+(Math.round((pdate(up.d)-pdate(today))/864e5)===1?' (demà)':' (d\'aquí a '+Math.round((pdate(up.d)-pdate(today))/864e5)+' dies)'))+(up.age?' · en fa '+up.age:'')+'</span>':'')+
    (sin.length?'<span class="bsin">Sense data al full ('+sin.length+'): '+esc(sin.join(', '))+'</span>':'');
  const s=$('#bSrc'),t=BD.at?new Date(BD.at):null,hm=t?pad(t.getHours())+':'+pad(t.getMinutes()):'';
  s.className='ysrc'+(BD.err?' err':'');
  s.textContent=!gOn()?'Connecta el calendari de Google a Configuració':BD.err==='viejo'?'Cal actualitzar l\'Apps Script':BD.busy&&!BD.at?'Carregant…':BD.err?BD.err+(hm?' · dades de les '+hm:''):'Full de Google · '+hm;
  if(!BD.list.length&&!BD.busy)$('#bGrid').innerHTML='<div class="agempty" style="grid-column:1/-1">'+(BD.err==='viejo'?'Per veure els aniversaris cal actualitzar l\'Apps Script (instruccions al README).':'Encara no hi ha aniversaris.')+'</div>';
}
$('#bdW').onclick=()=>{BV.y=new Date().getFullYear();$('#dBd').showModal();bdRender();bdLoad().then(()=>{});if(PHONE){const m=$('#bGrid .bm.cur');if(m)m.scrollIntoView({block:'start'})}};
$('#bClose').onclick=()=>$('#dBd').close();
$('#bPrev').onclick=()=>{BV.y--;bdRender()};
$('#bNext').onclick=()=>{BV.y++;bdRender()};
$('#bGrid').addEventListener('click',e=>{const b=e.target.closest('.bdr');if(!b)return;const ev=bdYear(BV.y).find(x=>x.id===b.dataset.id);if(ev)openInfo(ev)});

/* ---------- arranque ---------- */
applyTheme(cfg.theme||'dark');renderQuick();renderWeather();renderMoon();tick();
roMoon.observe($('.wx'));roMoon.observe($('#hours'));roMoon.observe($('#moon'));
setInterval(tick,1000);
loadWeather();setInterval(loadWeather,15*60000);
srcTxt();gLoad();bdLoad();
/* actualización diaria a las 6:00: vuelve a la semana actual y recarga.
   Se comprueba cada minuto (por si el iPad estuvo dormido a esa hora). */
const HORA_ACTUALIZA=6;
function last6(){const d=new Date();d.setHours(HORA_ACTUALIZA,0,0,0);if(d>new Date())d.setDate(d.getDate()-1);return d.getTime()}
function gDaily(){
  if(!gOn()||G.busy||G.homeAt>=last6())return;
  wk=monday(new Date());renderCal();gLoad();bdLoad();
}
setInterval(gDaily,60000);
$('#calsrc').onclick=()=>{if(!gOn())return;$('#calsrc').textContent='Actualitzant…';wk=monday(new Date());renderCal();gLoad()};
$('#calsrc').title='Toca per actualitzar ara';

/* ---------- app instalable: funciona sin conexión y se actualiza sola ---------- */
const APP_V='1.3.0'; // igual que version.json
const verNow=()=>fetch('version.json',{cache:'no-store'}).then(r=>r.json()).then(j=>String(j.v||'')).catch(()=>'');
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('sw.js').catch(()=>{});
// al abrir, al volver a la app y cada 30 minutos: si hay versión nueva publicada, recarga
let verChecked=0;
async function appUpdate(){
  if(!navigator.onLine||Date.now()-verChecked<30*60000)return;
  verChecked=Date.now();
  const v=await verNow();
  if(!v||v===APP_V)return;
  try{if(sessionStorage.getItem('casa.recarga')===v)return;sessionStorage.setItem('casa.recarga',v)}catch(_){}
  location.reload();
}
appUpdate();
setInterval(appUpdate,60000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-verChecked>2*60000){verChecked=0;appUpdate()}});
})();
