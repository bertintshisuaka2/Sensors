/* Trainer panel, the same file in every simulator. The lessons are in trainer-lessons.js, which sets window.AVATAR_TRAINER:
   {key, media:{photo, name, clips:{partId:{src, marks:[seconds]}}}, avoid, parts:[{id, t, steps:[{say, at, go}]}]}
   say: text or a function that returns it. at: selector to outline. go: runs first, for example to open a tab.
   parts can also be a function that gets the helpers H below. A part's g is its heading in the lesson list.
   A part with a clip plays the owner's own video. A part without one is read by the stand-in Claude voice. */
(()=>{/* a function, not a block, so that no name here can replace one of the simulator's own */
const plain=h=>/[<&]/.test(h)?(d=>{d.querySelectorAll('p,li,h2,h3,td,th,div,br,tr').forEach(e=>e.append(' '));return d.textContent})(new DOMParser().parseFromString(h,'text/html').body).replace(/\s+/g,' ').trim():String(h);
/* H.blocks: the paragraphs, list items and table rows of a lesson as steps of a comfortable length */
const H={text:plain,blocks(h,max=420){const b=new DOMParser().parseFromString(h,'text/html').body,o=[],end=t=>/[.:?!]$/.test(t)?t:t+'.';
 const row=t=>{const hd=[...t.rows[0].cells].map(c=>c.textContent.trim());[...t.rows].slice(1).forEach(r=>o.push(end([...r.cells].map((c,i)=>i?hd[i]+': '+c.textContent.trim():c.textContent.trim()).join('. '))))};
 const walk=e=>{for(const c of e.children){if(c.tagName=='TABLE')row(c);else if(/^(UL|OL|DIV)$/.test(c.tagName)&&c.children.length)walk(c);else{const t=plain(c.innerHTML);if(t)o.push(end(t))}}};walk(b);
 const r=[];for(const t of o){if(r.length&&(r[r.length-1]+' '+t).length<=max)r[r.length-1]+=' '+t;else r.push(t)}return r}};
/* what the voice reads: units and signs written out, because voices guess them wrongly */
const spoken=t=>t.replace(/(\d)\s?[–-]\s?(?=\d+(\.\d+)?\s?(V|mA|Hz|A|kW|Ω|%|°|s)\b)/g,'$1 to ').replace(/(\d)\s?kΩ/g,'$1 kilohms').replace(/(\d)\s?MΩ/g,'$1 megohms').replace(/\bkΩ/g,'kilohms').replace(/\bMΩ/g,'megohms').replace(/Ω/g,'ohms').replace(/(\d)\s?mA\b/g,'$1 milliamps').replace(/(\d)\s?mV\b/g,'$1 millivolts').replace(/(\d)\s?kW\b/g,'$1 kilowatts').replace(/(\d)\s?Hz\b/g,'$1 hertz').replace(/(\d)\s?V\b/g,'$1 volts').replace(/(?<!\b2(?=[025]A\b))(\d)\s?A\b/g,'$1 amps').replace(/(\d)\s?°C/g,'$1 degrees Celsius').replace(/(\d)\s?hp\b/gi,'$1 horsepower').replace(/÷/g,' divided by ').replace(/×/g,' times ').replace(/(^|[\s(])−(?=\d)/g,'$1minus ').replace(/−/g,' minus ').replace(/±/g,'plus or minus ').replace(/→/g,' to ').replace(/[\[\]]/g,'').replace(/_/g,' ').replace(/\s+/g,' ').trim();
const TR=window.AVATAR_TRAINER,parts=typeof TR.parts=='function'?TR.parts(H):TR.parts,m=TR.media||{},clips=m.clips||{};
const store=(v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(TR.key))||{};localStorage.setItem(TR.key,JSON.stringify(v))}catch{return{}}};
let mem=store(),pi=Math.max(0,parts.findIndex(p=>p.id==mem.part)),si=0,playing=false,token=0,tts=null,ttsKnown=false,rate=mem.rate||1,mark=null;
const done=new Set(Array.isArray(mem.done)?mem.done:[]);
const save=()=>store({part:parts[pi].id,done:[...done],rate});
const host=document.createElement('div');host.id='trainer';document.body.append(host);const root=host.attachShadow({mode:'open'});
root.innerHTML=`<style>
:host{all:initial}*{box-sizing:border-box;min-width:0}
#open,#panel{position:fixed;z-index:20;right:12px;bottom:calc(12px + var(--lift,0px) + env(safe-area-inset-bottom,0px));font:16px/1.45 Barlow,system-ui,sans-serif}
button,select{font:inherit;color:inherit;min-height:44px;border-radius:8px;border:1.5px solid #59616a;background:#262b30;color:#fff;padding:6px 12px;cursor:pointer;font-weight:600;touch-action:manipulation}
:focus-visible{outline:3px solid #6ea8ff;outline-offset:2px}button:disabled{opacity:.45;cursor:default}
#open{display:flex;align-items:center;gap:10px;background:#16181b;border-color:#fff;border-radius:30px;padding:6px 18px 6px 6px;box-shadow:0 4px 16px #0006}
#open .pic{width:42px;height:42px}
.pic{flex:none;border-radius:50%;overflow:hidden;background:#3b434b;display:block}.pic img,.pic svg{width:100%;height:100%;display:block;object-fit:cover}
#panel{width:min(400px,calc(100vw - 24px));max-height:min(620px,calc(100vh - 24px - var(--lift,0px)));overflow:auto;background:#16181b;color:#fff;border-radius:14px;padding:14px;display:grid;gap:12px;box-shadow:0 8px 30px #0008}
[hidden]{display:none!important}
.top{display:flex;gap:12px;align-items:center}.top>div{flex:1}.top b{display:block;font-size:18px;line-height:1.2}.top small{font-size:14px;color:#c4cad0}
#face{width:84px;height:84px;border:3px solid #59616a}#panel.talk #face{border-color:#3ddc78}
video{width:100%;max-height:38vh;border-radius:10px;background:#000;display:block}
select{width:100%}
#cap{margin:0;min-height:4.4em;max-height:9.2em;overflow:auto;font-size:17px}
.row{display:flex;gap:8px;align-items:center}#play{flex:1;background:#f9b000;color:#16181b;border-color:transparent}
#n{font-size:14px;color:#c4cad0;flex:none;font-variant-numeric:tabular-nums}.row select{width:auto;flex:none}
@media(max-width:600px){#panel{max-height:52vh}#face{width:60px;height:60px}#cap{min-height:0;max-height:7em;font-size:16px}}
</style>
<button id="open" aria-expanded="false"><span class="pic"></span><span>Trainer</span></button>
<section id="panel" aria-label="Trainer" hidden>
<div class="top"><span class="pic" id="face"></span><div><b id="who"></b><small id="note"></small></div><button id="close" aria-label="Close trainer">Close</button></div>
<video id="vid" playsinline controls hidden></video>
<select id="part" aria-label="Lesson"></select>
<p id="cap" aria-live="off"></p>
<div class="row"><button id="prev">Back</button><button id="play">Start</button><button id="next">Next</button></div>
<div class="row"><span id="n" style="margin-right:auto"></span><label for="rate" style="font-size:14px">Pace</label><select id="rate"><option value="0.8">Slow</option><option value="1">Normal</option><option value="1.2">Fast</option></select></div>
</section>`;
const $=i=>root.getElementById(i),V=$('vid');
/* a plain stand-in figure until there is a photo: it is not meant to look like anyone */
const FIG='<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M8 60q2-19 22-19t22 19" fill="#7d8791"/><circle cx="30" cy="28" r="12" fill="#b4bcc4"/><path d="M15 24a15 14 0 0 1 30 0h3v3H12v-3z" fill="#f9b000"/></svg>';
root.querySelectorAll('.pic').forEach(p=>{if(m.photo){const i=new Image();i.src=m.photo;i.alt='';p.append(i)}else p.innerHTML=FIG});
$('who').textContent=m.name||'Trainer';$('rate').value=String(rate);if(!$('rate').value){rate=1;$('rate').value='1'}
const css=document.createElement('style');css.textContent='.tr-mark{outline:4px solid #f9b000!important;outline-offset:4px;border-radius:6px}';document.head.append(css);
const text=s=>plain(typeof s.say=='function'?s.say():s.say);
const clip=()=>clips[parts[pi].id];
const opts=()=>{$('part').innerHTML='';let G=null;parts.forEach((p,i)=>{const o=document.createElement('option');o.value=i;o.textContent=(done.has(p.id)?'✓ ':'')+p.t;if(p.g){if(G?.label!=p.g){G=document.createElement('optgroup');G.label=p.g;$('part').append(G)}G.append(o)}else{G=null;$('part').append(o)}});$('part').value=pi};
const unmark=()=>{mark?.classList.remove('tr-mark');mark=null};
let wait=0;
function show(act){const p=parts[pi],s=p.steps[si];unmark();
 if(act&&s.go)try{s.go()}catch(e){console.error('trainer step',e)}
 $('cap').textContent=text(s);$('cap').scrollTop=0;$('n').textContent=`Step ${si+1} of ${p.steps.length}`;
 clearTimeout(wait);if(act&&s.at)wait=setTimeout(()=>{unmark();const e=document.querySelector(s.at);if(e&&e.getClientRects().length){mark=e;e.classList.add('tr-mark');const y=e.getBoundingClientRect(),c=TR.scroll&&document.querySelector(TR.scroll);(c||window).scrollTo({top:Math.max(0,(c?c.scrollTop-c.getBoundingClientRect().top:scrollY)+y.top-24-(TR.top||0)),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}},80);/* some pages draw a new section a moment later */
 paint()}
function paint(){const c=clip(),voice=c||tts;$('panel').classList.toggle('talk',playing);V.hidden=!c;$('face').hidden=!!c;
 $('note').textContent=c?'':!ttsKnown?'Getting the voice ready':tts?'Stand-in Claude voice':'Voice is not available in this view. Read along with Next.';
 $('play').textContent=playing?'Pause':si||(c&&V.currentTime>0)?'Continue':'Start';$('play').disabled=!voice;$('prev').disabled=!pi&&!si;$('next').disabled=pi==parts.length-1&&si==parts[pi].steps.length-1}
function halt(){token++;if(playing){playing=false;try{tts?.stop()}catch{}if(!V.paused)V.pause()}paint()}
function finish(){playing=false;done.add(parts[pi].id);if(pi<parts.length-1){pi++;si=0}save();opts();load();show(false);$('play').textContent=pi?'Start next lesson':'Start'}
async function talk(){const t=++token;playing=true;paint();
 while(t==token){show(true);try{await tts.speak(spoken(text(parts[pi].steps[si])).slice(0,1990),{rate,language:'en'})}
  catch(e){if(t!=token)return;playing=false;if(e?.code=='not_granted')tts=null;paint();if(e?.code=='rate_limited')$('note').textContent='The voice is busy. Wait a minute, then press Continue.';return}
  if(t!=token)return;if(si<parts[pi].steps.length-1)si++;else return finish()}}
/* clips: move the outline and caption at the marks, or by share of the words when a clip has none */
let at=[];
function load(){const c=clip();at=[];V.removeAttribute('src');if(!c){V.load();return}V.src=c.src;V.playbackRate=rate}
const times=()=>{const c=clip(),S=parts[pi].steps;if(c.marks?.length==S.length)return c.marks;const w=S.map(s=>text(s).length),n=w.reduce((a,b)=>a+b,0);let x=0;return w.map(k=>{const r=x/n*V.duration;x+=k;return r})};
V.onloadedmetadata=()=>{at=times();V.playbackRate=rate};
V.ontimeupdate=()=>{if(!at.length||!playing)return;let i=0;while(i<at.length-1&&V.currentTime>=at[i+1]-.05)i++;if(i!=si){si=i;show(true)}};
V.onplay=()=>{playing=true;show(true)};V.onpause=()=>{if(!V.ended){playing=false;paint()}};V.onended=()=>finish();
const seek=()=>{if(clip()&&at.length)V.currentTime=at[si]};
$('play').onclick=()=>{if(playing)halt();else if(clip())V.play().catch(()=>{$('note').textContent='The video could not play. Try again.'});else if(tts)talk()};
const step=d=>{const was=playing,c=clip();if(!c)halt();if(d>0&&si==parts[pi].steps.length-1){if(c)halt();done.add(parts[pi].id);pi++;si=0;save();opts();load()}else if(d<0&&!si){if(c)halt();pi--;si=parts[pi].steps.length-1;save();opts();load()}else si+=d;show(true);if(c&&clip()==c)seek();else if(was&&!clip()&&tts)talk()};
$('next').onclick=()=>step(1);$('prev').onclick=()=>step(-1);
$('part').onchange=e=>{halt();pi=+e.target.value;si=0;save();load();show(true)};
$('rate').onchange=e=>{rate=+e.target.value;save();V.playbackRate=rate;try{tts?.setRate?.(rate)}catch{}};
const toggle=o=>{$('panel').hidden=!o;$('open').hidden=o;$('open').setAttribute('aria-expanded',o);if(o){show(false);$('play').focus()}else{halt();clearTimeout(wait);unmark();$('open').focus()}};
$('open').onclick=()=>toggle(true);$('close').onclick=()=>toggle(false);root.addEventListener('keydown',e=>{if(e.key=='Escape'&&!$('panel').hidden)toggle(false)});
if(TR.avoid)setInterval(()=>{const e=document.querySelector(TR.avoid),b=e&&e.getBoundingClientRect(),h=b&&b.bottom>innerHeight-4&&b.top>innerHeight/2?b.height:0;/* only a bar at the bottom of the screen */host.style.setProperty('--lift',h?h+12+'px':'0px')},400);
opts();load();show(false);
(async()=>{const u=window.claude?.use;const tm=setTimeout(()=>{ttsKnown=true;paint()},9000);try{tts=u?await u('tts')||null:null}catch{}clearTimeout(tm);ttsKnown=true;paint()})();
})();
