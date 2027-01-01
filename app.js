{
const $=i=>document.getElementById(i), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const C={BN:['Brown','#7a4420'],BU:['Blue','#1766d1'],BK:['Black','#17181a'],WH:['White','#ffffff'],GY:['Grey','#8d9498'],GN:['Green','#1f9a4c'],YE:['Yellow','#f5cf1b'],PK:['Pink','#f29ab8'],RD:['Red','#d1291c'],GNYE:['Green-yellow','#8cc21f'],OG:['Orange','#f07f13'],VT:['Violet','#7d48b0'],NONE:['No standard','#ccc']};
const sw=c=>`<span class="sw" style="background:${c==='GNYE'?'repeating-linear-gradient(90deg,#1f9a4c 0 6px,#f5cf1b 6px 12px)':C[c][1]}"></span>`;
const col=c=>sw(c)+C[c][0];
const fig=a=>a.map(([v,t])=>`<div><b>${v}</b>${t}</div>`).join('');
const say=(id,k,h,t)=>{const e=$(id),x=`<b>${h}</b><p>${t}</p>`;if(e._x!==x){e._x=x;e.innerHTML=x;e.className='say '+k}};
const put=(e,x)=>{if(e._x!==x){e._x=x;e.innerHTML=x}};

// ---------- state, kept over reloads ----------
const KEY='sensor-workshop-v1';
const base={bench:{type:'pnp',nc:0,com:0,d:5,w:{BN:'P',BU:'M',BK:'I0',WH:'I1'}},cat:'All',dev:'3no',sim:'sort',p:{gap:4,s2:'ind',mode:'diffuse',obj:'white',pd:200,wall:1,out:5,safe:1,temp:80,lead:1,rw:2,rpm:600,ppr:1024,inp:'std',res:14,T:180,hand:0},m:{ramp:1,fault:''},conn:{cdrv:'pf',cspd:'ma',csen:'pnp'},chk:[]};
let S=structuredClone(base);
const merge=o=>{if(!o)return;for(const k in base){if(o[k]===undefined)continue;S[k]=typeof base[k]==='object'&&!Array.isArray(base[k])?{...base[k],...o[k]}:o[k]}};
try{merge(JSON.parse(localStorage.getItem(KEY)))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
window.claude?.hot?.snapshot?.(()=>S);

// ---------- navigation ----------
const V=[['bench','Wiring bench'],['wire-colours','Wire colours'],['sensors','Sensors'],['simulators','Simulators'],['plc-drive','PLC and drive'],['fault-finding','Fault finding']];
$('nav').innerHTML=V.map(([i,n])=>`<a href="#${i}">${n}</a>`).join('');
let view='bench';
const nar=matchMedia('(max-width:600px)'),fitW=()=>$('wsvg').setAttribute('viewBox',nar.matches?'150 0 510 350':'0 0 720 350');nar.onchange=fitW;fitW();
const route=()=>{const h=location.hash.slice(1);view=V.some(v=>v[0]===h)?h:'bench';
 for(const [i] of V)$('v-'+i).classList.toggle('on',i===view);
 for(const a of $('nav').children){const on=a.hash==='#'+view;on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');if(on)a.parentNode.scrollLeft=a.offsetLeft-60}
 scrollTo(0,0)};
addEventListener('hashchange',route);

// ---------- wiring bench ----------
const T={P:[470,62,'+24 V'],M:[470,128,'0 V'],I0:[470,214,'I0.0'],I1:[470,284,'I0.1'],X:[372,0,'Loose']};
let pick=null,hyst=false;
const wiresOf=t=>t==='two'?['BN','BU']:t==='pnp4'?['BN','BU','BK','WH']:['BN','BU','BK'];
function right(b){const c=+b.com;
 if(b.type==='two')return c?{BN:'I0',BU:'M'}:{BN:'P',BU:'I0'};
 return{BN:'P',BU:'M',BK:'I0',WH:'I1'}}
function solve(b,seen){
 const w=b.w,c=+b.com,two=b.type==='two',npn=b.type==='npn',R=6;
 const r={seen,I0:c,I1:c,led:false,path:[],k:'',h:'',t:''};
 const isI=x=>x==='I0'||x==='I1', act=b.nc&&b.type!=='pnp4'?!seen:seen;
 const end=()=>{for(const i of['I0','I1']){const d=Math.abs(r[i]-c);r['c'+i]=d/R;r['b'+i]=d>=15}return r};
 const msg=(k,h,t)=>{r.k=k;r.h=h;r.t=t;return end()};
 if(two){
  if(w.BN==='X'||w.BU==='X')return msg('bad','Open circuit','A 2-wire sensor sits in series with the input. With one wire loose, no current can flow.');
  if(w.BN===w.BU)return msg('bad','Both wires on one terminal','There is no voltage across the sensor.');
  if(w.BN==='P'&&w.BU==='M')return msg('bad','No load in the circuit','The sensor is straight across the supply. When it switches, nothing limits the current and an unprotected sensor burns out. Put the PLC input in series.');
  if(w.BN==='M'||w.BU==='P')return msg('bad','Polarity is reversed','Brown must be on the positive side of the sensor and blue on the negative side.');
  if(isI(w.BN)&&isI(w.BU))return msg('bad','The sensor has no supply','Connect one side to the supply and the other side to the input.');
  const i=isI(w.BU)?w.BU:w.BN,hi=isI(w.BU);
  if(hi===!!c)return msg('bad','No voltage difference',hi?'The sensor and the input common are both on +24 V. Set the common to 0 V, or move the sensor to the 0 V side.':'The sensor and the input common are both on 0 V. Set the common to +24 V.');
  r.led=act;r[i]=act?(hi?20:4):(hi?4.8:19.2);if(act)r.path=['BN','BU'];
  return msg('good',act?'Input is on':'Input is off',act?'Current flows through the sensor and the input in series. The sensor keeps about 4 V for itself, so the input sees about 20 V.':'About 0.8 mA still leaks through to power the sensor. That puts nearly 5 V across the input. With a more sensitive input, this leakage can hold it on.');
 }
 const pw=w.BN==='P'&&w.BU==='M', outs=b.type==='pnp4'?[['BK',seen],['WH',!seen]]:[['BK',act]];
 if(w.BN==='M'&&w.BU==='P')return msg('bad','Supply is reversed','Brown and blue are swapped. Most sensors survive this because they have reverse polarity protection, but they do not work.');
 if(!pw){const bad=w.BN!=='P'?['Brown','+24 V']:['Blue','0 V'];return msg('bad','The sensor has no supply',`${bad[0]} must go to ${bad[1]}. The LED on the sensor stays dark.`)}
 r.led=outs[0][1];
 for(const [n,on] of outs)if(on&&w[n]===(npn?'P':'M'))return msg('bad','Short circuit through the output',`The active transistor connects ${C[n][0].toLowerCase()} to ${npn?'0 V':'+24 V'}, and you wired it to the opposite pole. A protected sensor pulses its output; an unprotected one is destroyed.`);
 for(const [n,on] of outs)if(on&&isI(w[n])){r[w[n]]=npn?1.5:22.5;r.path.push(n)}
 const sig=outs.filter(o=>isI(w[o[0]]));
 if(!sig.length)return msg('bad','No signal wire on an input','The sensor switches, but its output does not reach the PLC. Put black on I0.0.');
 if(npn&&!c||!npn&&c)return msg('bad','Sensor and input do not match',npn?'NPN pulls the input to 0 V, but the common is also on 0 V. There is no voltage across the input, so it never turns on. Set the common to +24 V.':'PNP pushes +24 V to the input, but the common is also on +24 V. There is no voltage across the input, so it never turns on. Set the common to 0 V.');
 if(sig.length>1&&w.BK===w.WH)return msg('bad','NO and NC on the same input','One of the two outputs is always active, so the input never changes. Give each its own input.');
 if(r.path.length)r.path.unshift(npn?'BU':'BN');
 const on=r.path.length>0;
 if(b.type==='pnp4')return msg('good',seen?'Black is on, white is off':'White is on, black is off','The two outputs are always opposite. If the PLC sees both on or both off, the cable or sensor is faulty.');
 return msg('good',on?'Input is on':'Input is off',on?(npn?'The transistor connects black to 0 V. Current flows from the +24 V common, through the input, into the sensor.':'The transistor connects black to +24 V. Current flows through the input to the 0 V common.'):(seen?'The target is present, but this is an NC sensor, so its output opens.':'Output is open and the input rests at the voltage of its common.'));
}
function bench(){
 const b=S.bench,ws=wiresOf(b.type);hyst=b.d<=8||(hyst&&b.d<=8.8);
 const r=solve(b,hyst),c=+b.com;
 const tx=92-b.d*5;
 let s=`<rect x="${tx-26}" y="140" width="26" height="110" fill="#9aa3a8"/><rect x="${tx-26}" y="140" width="6" height="110" fill="#c3cacd"/><text x="${tx-28}" y="272" >Steel</text>
 <path d="M100 172Q${88-8*3} 195 100 218" fill="none" stroke="${hyst?'#e5341d':'#8d9498'}" stroke-width="2" stroke-dasharray="4 4"/>
 <rect x="100" y="162" width="16" height="66" rx="3" fill="#2b2d30"/><rect x="116" y="166" width="118" height="58" fill="#b4bcc0"/><rect x="116" y="166" width="118" height="14" fill="#dfe4e6"/><rect x="116" y="210" width="118" height="14" fill="#8d979c"/>
 ${[128,138,148,158,168,178].map(x=>`<path d="M${x} 166V224" stroke="#8d979c" stroke-width="1.5"/>`).join('')}
 <rect x="190" y="156" width="18" height="78" fill="#7f898e"/><rect x="234" y="174" width="34" height="42" rx="4" fill="#2b2d30"/>
 <circle cx="222" cy="195" r="7" fill="${r.led?'#ffb300':'#5b6165'}" stroke="#2b2d30" stroke-width="2"/>${r.led?'<circle cx="222" cy="195" r="13" fill="none" stroke="#ffb300" stroke-width="2"/>':''}
 <text x="116" y="150">${{pnp:'PNP',npn:'NPN',pnp4:'PNP',two:'2-wire'}[b.type]} ${b.type==='pnp4'?'NO + NC':b.nc?'NC':'NO'}</text>
 <rect x="470" y="22" width="236" height="376" rx="6" fill="#2b2d30"/><text x="584" y="50" fill="#fff" font-size="17">PLC input card</text>`;
 // internal circuit
 s+=`<g fill="none" stroke="#9aa3a8" stroke-width="2"><path d="M470 214H575M615 214H682V356H470M470 284H575M615 284H682"/><rect x="575" y="205" width="40" height="18"/><rect x="575" y="275" width="40" height="18"/></g>`;
 for(const [i,y] of[['I0',214],['I1',284]])s+=`<circle cx="656" cy="${y-24}" r="9" fill="${r['b'+i]?'#1fd06d':'#4b5156'}" stroke="#fff" stroke-width="1.5"/><text x="516" y="${y-14}" fill="#fff">${T[i][2]}</text>`;
 s+=`<text x="496" y="67" fill="#fff">+24 V</text><text x="496" y="133" fill="#fff">0 V</text><text x="496" y="380" fill="#fff">1M common</text>
 <path d="M470 356H436V${c?62:128}H470" fill="none" stroke="#e5341d" stroke-width="4"/>`;
 // wires
 const order=ws.map(n=>[n,b.w[n]==='X'?[372,300+ws.indexOf(n)*26]:T[b.w[n]]]);
 order.forEach(([n,[x,y]],i)=>{const y0=181+i*28/(ws.length-1||1),off=b.w[n]==='X'?0:(ws.filter(z=>b.w[z]===b.w[n]).indexOf(n)*9);
  const d=`M268 ${y0}C${330+i*8} ${y0} ${330+i*14} ${y+off} ${x-2} ${y+off}`,live=r.path.includes(n);
  s+=`<g data-w="${n}" style="cursor:pointer"><path d="${d}" fill="none" stroke="transparent" stroke-width="22"/><path d="${d}" fill="none" stroke="${pick===n?'#e5341d':'#5d656a'}" stroke-width="${pick===n?13:9}"/><path d="${d}" fill="none" stroke="${C[n][1]}" stroke-width="7"/>${live?`<path class="flow" d="${d}" fill="none" stroke="#ffe45c" stroke-width="3" stroke-dasharray="7 13" data-r="${n==='BU'&&b.type!=='npn'&&b.type!=='two'||n==='BK'&&b.type==='npn'?1:0}"/>`:''}</g>`});
 for(const k of['P','M','I0','I1'])s+=`<g data-t="${k}" style="cursor:pointer"><circle cx="470" cy="${T[k][1]}" r="24" fill="transparent"/><circle cx="470" cy="${T[k][1]}" r="11" fill="#d7dcde" stroke="#141517" stroke-width="3"/><path d="M463 ${T[k][1]}h14" stroke="#141517" stroke-width="3"/></g>`;
 s+=`<circle cx="470" cy="356" r="11" fill="#d7dcde" stroke="#141517" stroke-width="3"/><path d="M463 356h14" stroke="#141517" stroke-width="3"/>`;
 $('bsvg').innerHTML=s;
 const four=b.type==='pnp4';
 $('bfig').innerHTML=fig([[r.I0.toFixed(1)+' V','I0.0 measured to 0 V'],[r.cI0.toFixed(1)+' mA','current in I0.0'],[r.bI0?'1':'0','bit I0.0 in the program']].concat(four?[[r.bI1?'1':'0','bit I0.1 in the program']]:[]));
 say('bsay',r.k,r.h,pick?`${C[pick][0]} is selected. Now click a terminal.`:r.t);
 $('btype').value=b.type;$('bcom').value=b.com;$('bdist').value=b.d;$('bdo').textContent=b.d+' mm, switches at 8 mm';
 put($('bfn'),four?'':['NO','NC'].map((x,i)=>`<button data-nc="${i}" aria-pressed="${+b.nc===i}">${x}: ${i?'on without target':'on with target'}</button>`).join(''));
 put($('bwires'),ws.map(n=>`<div class="wire"><span>${col(n)}</span><select id="w-${n}" aria-label="${C[n][0]} wire goes to">${Object.keys(T).map(k=>`<option value="${k}"${b.w[n]===k?' selected':''}>${T[k][2]}</option>`).join('')}</select></div>`).join(''));
}
$('bsvg').onclick=e=>{const t=e.target.closest('[data-t]'),w=e.target.closest('[data-w]');if(t&&pick){S.bench.w[pick]=t.dataset.t;pick=null}else if(w)pick=pick===w.dataset.w?null:w.dataset.w;bench();save()};
const re=()=>{bench();save()};
$('btype').onchange=e=>{S.bench.type=e.target.value;S.bench.com=e.target.value==='npn'?24:0;S.bench.w={...base.bench.w,...right(S.bench)};pick=null;re()};
$('bcom').onchange=e=>{S.bench.com=+e.target.value;re()};
$('bdist').oninput=e=>{S.bench.d=+e.target.value;re()};
$('bfn').onclick=e=>{const n=e.target.dataset.nc;if(n!==undefined){S.bench.nc=+n;re()}};
$('bwires').onchange=e=>{S.bench.w[e.target.id.slice(2)]=e.target.value;pick=null;re()};
$('bfix').onclick=()=>{const b=S.bench;if(b.type!=='two')b.com=b.type==='npn'?24:0;b.w={...base.bench.w,...right(b)};pick=null;re()};
$('bfault').onclick=()=>{const b=S.bench;$('bfix').onclick();b.d=4;const npn=b.type==='npn',L=[()=>{const x=b.w.BN;b.w.BN=b.w.BU;b.w.BU=x},()=>{b.com=b.com?0:24},()=>{b.w.BU='X'},()=>{b.w.BN='X'}];
 if(b.type!=='two')L.push(()=>{b.w.BK=npn?'P':'M'},()=>{b.w.BK='X'},()=>{b.w.BN='I0';b.w.BK='P'});L[Math.floor(Math.random()*L.length)]();re()};

// ---------- wire colours ----------
const DEV={
'3no':['3-wire sensor, NO',[['BN',1,'+24 V supply'],['BU',3,'0 V supply'],['BK',4,'Switching output']],'The one to memorise','Brown plus, blue minus, black signal. These colours come from the proximity switch standard IEC 60947-5-2 and are the same for PNP and NPN, so read the label to know the type.'],
'3nc':['3-wire sensor, NC',[['BN',1,'+24 V supply'],['BU',3,'0 V supply'],['BK',2,'Switching output, NC']],'NC moves to pin 2','On an M12 plug the NC output sits on pin 2. A ready-made cordset then brings it out on the white wire, not black.'],
'4':['4-wire sensor, NO and NC',[['BN',1,'+24 V supply'],['WH',2,'Output, NC'],['BU',3,'0 V supply'],['BK',4,'Output, NO']],'Two opposite outputs','One output is always on. Comparing both in the PLC detects a broken cable.'],
'2':['2-wire DC sensor, NO',[['BN',1,'Plus side'],['BU',4,'Minus side, to the load']],'In series with the load','There is no separate signal wire. Pin numbers vary between makers (1 and 4, or 3 and 4), and some types work either way round.'],
'nam':['NAMUR sensor',[['BN',1,'+ of the amplifier, about 8 V'],['BU',2,'− of the amplifier']],'Never on 24 V','Made for hazardous areas with an isolating amplifier. Target present lowers the current below about 1.2 mA; no target raises it above about 2.1 mA. A broken wire is close to 0 mA. The cable or housing is often light blue.'],
'an':['Analog sensor, 3 wires',[['BN',1,'+24 V supply'],['WH',2,'Analog output (often)'],['BU',3,'0 V supply'],['BK',4,'Switching output or analog']],'Check which pin is analog','Many makers put 4 to 20 mA or 0 to 10 V on pin 2 and a switching output on pin 4. Others use pin 4 for analog. The datasheet decides.'],
'420':['2-wire transmitter, 4 to 20 mA',[['BN',1,'+24 V to transmitter'],['BU',3,'Signal back to the PLC']],'Power and signal on one pair','Many makers use pins 1 and 3, some use 1 and 2. The blue wire goes to the analog input, not directly to 0 V.'],
'iol':['IO-Link device, class A port',[['BN',1,'L+, 24 V'],['WH',2,'Extra input or output'],['BU',3,'L−, 0 V'],['BK',4,'C/Q, data or switching']],'Data on the black wire','Uses the same unshielded cable as a normal sensor, up to 20 m to the IO-Link master. Class B ports use pins 2 and 5 for extra actuator power.'],
'lc':['Safety light curtain receiver',[['BN',1,'+24 V supply'],['WH',2,'OSSD 1 (typical)'],['BU',3,'0 V supply'],['BK',4,'OSSD 2 (typical)'],['GY',5,'Reset, sync or test']],'Not standardised','This is one common 5-pin layout. Makers differ, so wire only from the manual. Both OSSD outputs go to a safety relay or safety PLC, never to a normal input alone.'],
'rtd':['Pt100, 3 wires',[['RD','','Element, side A'],['RD','','Element, side A, compensation'],['WH','','Element, side B']],'Two reds are joined at the sensor','Between red and red you measure only cable resistance. Between red and white you measure about 100 Ω at 0 °C, about 110 Ω at room temperature near 25 °C.'],
'lcell':['Load cell',[['RD','','Excitation +'],['BK','','Excitation −'],['GN','','Signal +'],['WH','','Signal −']],'Common, not universal','This code is widespread in North America. Other makers use other colours, so check the calibration sheet. Extra sense wires go back to the amplifier.'],
'enc':['Incremental encoder',[['NONE','','Supply + (5 V or 10 to 30 V)'],['NONE','','Supply 0 V'],['NONE','','A and A inverted'],['NONE','','B and B inverted'],['NONE','','Z, one pulse per turn'],['NONE','','Shield']],'No standard colours','Encoder colours change from maker to maker. Read the label on the encoder. A wrong supply voltage destroys a 5 V TTL encoder.'],
'ac':['AC sensor, 2 wires',[['NONE','','Supply, line side'],['NONE','','To the load']],'Any colour except green-yellow','Both wires may be the same colour. Green-yellow is always protective earth and is only for metal housings.']};
$('wdev').innerHTML=Object.entries(DEV).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
function wires(){const d=DEV[S.dev]||DEV['3no'],n=d[1].length,st=Math.min(62,290/n),y0=175-(n-1)*st/2;$('wdev').value=S.dev;
 let s=`<rect x="0" y="136" width="170" height="78" fill="#2b2d30"/><rect x="0" y="136" width="170" height="18" fill="#4b5156"/><path d="M170 140L196 152V198L170 210Z" fill="#5d656a"/><text x="16" y="184" fill="#fff" font-size="17">Sensor cable</text>`;
 d[1].forEach(([c,p,f],i)=>{const y=y0+i*st,yy=160+i*30/(n-1),q=`M192 ${yy}C250 ${yy} 240 ${y} 310 ${y}H372`;
 s+=`<path d="${q}" fill="none" stroke="#5d656a" stroke-width="16"/><path d="${q}" fill="none" stroke="${C[c][1]}" stroke-width="13"/><path d="M370 ${y}h26" stroke="#c98343" stroke-width="7"/>
 ${p?`<circle cx="422" cy="${y}" r="17" fill="#141517"/><text x="422" y="${y+6}" text-anchor="middle" fill="#fff" font-size="17">${p}</text>`:''}<text x="${p?452:412}" y="${y-3}" font-size="17" font-weight="700">${c==='NONE'?'See label':C[c][0]}</text><text x="${p?452:412}" y="${y+16}" font-weight="500">${f}</text>`});
 if(d[1][0][1])s+=`<text x="422" y="22" text-anchor="middle">M12 pin</text>`;
 $('wsvg').innerHTML=s;say('wsay','',d[2],d[3])}
$('wdev').onchange=e=>{S.dev=e.target.value;wires();save()};
$('tc').innerHTML=[['K','GN','WH','YE'],['J','BK','WH','WH'],['T','BN','WH','BU'],['E','VT','WH','VT'],['N','PK','WH','OG'],['R, S','OG','WH','BK']].map(r=>`<tr><td><b>${r[0]}</b></td><td>${col(r[1])}</td><td>${col(r[2])}</td><td>${col(r[3])}</td><td>${col('RD')}</td></tr>`).join('');
$('w8').innerHTML='<table><tbody>'+['WH','BN','GN','YE','GY','PK','BU','RD'].map((c,i)=>`<tr><td style="width:70px"><b>Pin ${i+1}</b></td><td>${col(c)}</td></tr>`).join('')+'</tbody></table>';
$('wc').innerHTML='<table><tbody>'+[['BK','Power circuits, AC and DC'],['RD','AC control circuits'],['BU','DC control circuits'],['OG','Circuits still live when the main switch is off'],['GNYE','Protective earth only, never anything else']].map(r=>`<tr><td style="width:45%">${col(r[0])}</td><td>${r[1]}</td></tr>`).join('')+'</tbody></table>';

// ---------- catalogue ----------
const G=['All','Presence','Distance','Motion','Process','Safety','Identify'];
const A=[
['Inductive','Presence','An oscillating coil makes a field; metal nearby absorbs energy from it.','Metal only','1 to 40 mm','PNP/NPN, 2-wire, NAMUR, IO-Link','Machine position, gear teeth, valve position','Range drops with the metal: stainless about 0.85, aluminium and brass about 0.4, copper about 0.3 of the steel range. Design for 81% of the rated distance.'],
['Capacitive','Presence','Measures the change in capacitance when any material comes near.','Solids, powders, liquids','2 to 25 mm, adjustable','PNP/NPN','Level through a plastic wall, paper stack, grain','Wet dirt on the face causes false signals. Set the sensitivity with the real product.'],
['Magnetic cylinder switch','Presence','A reed contact or an electronic element reacts to the magnet in the piston.','Magnet in the piston','Mounted on the cylinder','2-wire reed, 3-wire PNP/NPN','Cylinder extended or retracted','A reed contact wears out and can weld if it drives a lamp or relay without a limit on current.'],
['Through-beam photoelectric','Presence','A separate emitter and receiver; the object breaks the beam.','Any opaque object','Up to 60 m and more','PNP/NPN','Gates, dusty areas, long conveyors','Needs two cables and good alignment. It may see through clear film or glass.'],
['Retroreflective','Presence','Emitter and receiver in one housing; a reflector sends the light back.','Opaque objects','Up to about 10 m','PNP/NPN','Pallet and carton conveyors','Use the polarised type for shiny objects, or the object itself acts as a reflector.'],
['Diffuse','Presence','Light bounces back from the object itself.','Objects with enough reflection','Up to about 2 m','PNP/NPN','Simple part detection from one side','Range depends on colour. Black shortens it; a bright background can trigger it.'],
['Background suppression','Presence','Uses the angle of the returning light, so it judges distance and not brightness.','Objects nearer than the set point','Up to about 1 m','PNP/NPN, IO-Link','Parts on a belt, changing colours','Mirror-like or tilted surfaces can still mislead it.'],
['Fork and fibre optic','Presence','A fixed small beam in a fork, or light guided to the spot by fibres.','Small parts, edges, labels','Fork 2 to 220 mm','PNP/NPN','Labels, drill break, tight or hot places','Glass fibres stand heat; plastic fibres can be cut to length but not bent sharply.'],
['Limit switch','Presence','A lever or plunger moves a mechanical contact.','Anything that pushes it','Contact','Dry contact NO + NC','Doors, end of travel, cranes','It wears. For safety use positive-opening contacts, marked with an arrow in a circle.'],
['Ultrasonic','Distance','Times the echo of a sound pulse.','Solids and liquids, any colour, clear film','About 30 mm to 8 m','PNP/NPN, 4 to 20 mA, 0 to 10 V','Tank level, reel diameter, glass','Has a blind zone near the face. Foam, soft fabric and strong air flow weaken the echo.'],
['Laser distance','Distance','Triangulation for short range, light travel time for long range.','Most surfaces','µm accuracy near, up to 100 m far','Analog, IO-Link, fieldbus','Thickness, positioning, robot guidance','Follow the laser class on the label. Shiny and black surfaces add error.'],
['Linear position transducer','Distance','A magnet or wiper shows the position along a rod or track.','Axis position','10 mm to several metres','Analog, SSI, fieldbus','Hydraulic cylinders, presses','Potentiometers wear; magnetostrictive types do not touch.'],
['Incremental encoder','Motion','Two pulse trains, A and B, a quarter period apart.','Speed, direction, relative position','10 to 10,000 pulses per turn','HTL, TTL/RS422','Motor speed, cut to length','Loses its position at power off, so home the axis. Needs a high-speed input.'],
['Absolute encoder','Motion','Every shaft angle has its own code.','Position, even after power off','12 to 25 bits','SSI, EnDat, PROFINET, EtherCAT','Robots, cranes, servo axes','Choose multi-turn if the shaft makes more than one revolution.'],
['Speed sensor','Motion','An inductive or Hall sensor counts teeth on a gear.','Ferrous gear teeth','0.5 to 3 mm gap','PNP/NPN pulses','Zero-speed and belt slip monitoring','Check that the switching frequency is higher than teeth per second.'],
['Vibration','Motion','A piezo element produces a signal from acceleration.','Bearing wear, imbalance','10 Hz to 10 kHz','4 to 20 mA, IEPE, IO-Link','Predictive maintenance on motors and pumps','Mount on bare, flat metal near the bearing. Paint and long brackets damp the signal.'],
['Pressure','Process','A diaphragm bends and a bridge on it changes resistance.','Gas and liquid pressure','mbar to 1,000 bar and more','4 to 20 mA, 0 to 10 V, PNP','Hydraulics, compressed air, filters','Pressure spikes destroy cells. Fit a snubber and choose range above the peaks. Check gauge or absolute.'],
['Flow','Process','Magnetic, vortex, thermal, turbine, ultrasonic or Coriolis.','Volume or mass flow','Depends on the pipe size','4 to 20 mA, pulse, PNP','Cooling water, dosing, compressed air','A magnetic meter needs a conductive liquid. Most need straight pipe before and after.'],
['Level','Process','Radar, hydrostatic pressure, float, vibrating fork or capacitive.','Liquid or bulk level','Points, or up to tens of metres','4 to 20 mA, PNP, relay','Tanks, silos, sumps','Use a separate overfill switch besides the continuous measurement.'],
['Pt100 / Pt1000','Process','Platinum resistance rises with temperature: 100 Ω at 0 °C, 138.5 Ω at 100 °C.','Temperature','−200 to about 600 °C','Resistance, or transmitter','Accurate process temperature','Cable resistance adds error with 2 wires. Use 3 or 4.'],
['Thermocouple','Process','Two different metals joined together create a small voltage.','Temperature','Type K to about 1,200 °C','Millivolts','Ovens, furnaces, exhaust','Use matching extension cable and terminals. Copper wire in between adds an error.'],
['Load cell','Process','Strain gauges in a bridge measure the bending of a metal body.','Weight and force','Grams to hundreds of tonnes','About 2 mV per V','Scales, hoppers, press force','Needs an amplifier. Protect from side load, shock and welding current.'],
['Humidity and gas','Process','A polymer film, electrochemical or infrared cell reacts to the gas.','Humidity, CO₂, O₂, leaks','Depends on gas','4 to 20 mA, relay','Drying, ventilation, leak alarm','Cells age. Plan bump tests and calibration.'],
['Current transformer','Process','Measures the magnetic field around a conductor.','Motor current','Amps to thousands of amps','1 A or 5 A, 4 to 20 mA','Motor load, jam detection','Never open the secondary of a 1 A or 5 A transformer under load: high voltage appears.'],
['Safety light curtain','Safety','A field of light beams; any broken beam switches two safe outputs off.','Fingers, hands, body','Resolution 14 to 40 mm and more','2 OSSD outputs','Presses, robot cells','Mount at the calculated distance. Test with the rod supplied.'],
['Safety laser scanner','Safety','A rotating laser measures the area in front of it.','People in a zone','About 3 to 9 m protective field','2 OSSD, safe network','Mobile robots, cell entrances','Separate warning and protective fields. Dust can trip it.'],
['Safety door switch','Safety','A coded magnet, RFID tag or tongue proves the guard is closed.','Guard position','5 to 20 mm, or mechanical','2 OSSD or 2 contacts','Machine doors','Use a locking type if the machine needs time to stop. Do not carry a spare actuator.'],
['Vision','Identify','A camera and software check an image.','Shape, position, print, code','Depends on lens','Ethernet, digital outputs','Quality check, robot picking','Lighting decides success more than the camera does.'],
['Colour, contrast and luminescence','Identify','Compares reflected light in red, green and blue, or looks for UV glow.','Print marks, colours','About 10 to 60 mm','PNP/NPN, analog','Packaging registration marks','Keep distance and angle fixed, and teach again after a material change.'],
['RFID and code reader','Identify','Reads a radio tag or a printed code.','Identity','mm to several metres','Ethernet, IO-Link, serial','Tracking pallets, tool change','Metal and liquid shorten the range of RFID tags.']];
const AP=window.SENSOR_APPS||{},PH=window.SENSOR_PHOTOS||{};
const photo=n=>{const p=PH[n];return p?`<figure><img src="${p.src}" alt="${p.alt}" loading="lazy" width="720" height="480"><figcaption>${p.alt}. Photo: <a href="${p.url}">${p.by}</a>, ${p.licurl?`<a href="${p.licurl}">${p.lic}</a>`:p.lic}</figcaption></figure>`:'<figure><div class="nophoto">Photo to come</div></figure>'};
const app=n=>AP[n]?`<div class="app"><h4>Application: ${AP[n][0]}</h4><p>${AP[n][1]}</p></div>`:'';
function cat(){const q=$('q').value.trim().toLowerCase();put($('cf'),G.map(g=>`<button data-g="${g}" aria-pressed="${S.cat===g}">${g}</button>`).join(''));
 const L=A.filter(a=>(S.cat==='All'||a[1]===S.cat)&&(!q||q.split(/\s+/).every(w=>(a.join(' ')+' '+(AP[a[0]]||[]).join(' ')).toLowerCase().includes(w))));
 $('cn').textContent=L.length?`${L.length} of ${A.length} sensor types. Ranges are typical.`:'No sensor matches. Try a shorter word or choose All.';
 $('cat').innerHTML=L.map(a=>`<article>${photo(a[0])}<h3>${a[0]}</h3><p>${a[2]}</p><dl><dt>Detects</dt><dd>${a[3]}</dd><dt>Range</dt><dd>${a[4]}</dd><dt>Output</dt><dd>${a[5]}</dd><dt>Used for</dt><dd>${a[6]}</dd><dt>Watch out</dt><dd>${a[7]}</dd></dl>${app(a[0])}</article>`).join('')}
$('q').oninput=cat;$('cf').onclick=e=>{if(e.target.dataset.g){S.cat=e.target.dataset.g;cat();save()}};

// ---------- simulators ----------
const P=()=>S.p,rng=(id,l,a,b,st,u)=>`<div><label for="${id}">${l} <output data-o="${id}" data-u="${u}">${P()[id]}${u}</output></label><input type="range" id="${id}" min="${a}" max="${b}" step="${st}" value="${P()[id]}"></div>`,
 sel=(id,l,o)=>`<div><label for="${id}">${l}</label><select id="${id}" style="width:100%">${o.map(([v,n])=>`<option value="${v}"${String(P()[id])===String(v)?' selected':''}>${n}</option>`).join('')}</select></div>`;
const MAT={steel:['Steel','#87929a',1,1],alu:['Aluminium','#cfd8dc',.4,1],plastic:['Plastic','#2f7fe0',0,.4],card:['Card','#c69a63',0,.3]};
const sen=(x,y,on,t)=>`<rect x="${x-13}" y="${y}" width="26" height="52" rx="3" fill="#2b2d30"/><rect x="${x-13}" y="${y+40}" width="26" height="12" fill="#5d656a"/><circle cx="${x}" cy="${y+14}" r="6" fill="${on?'#ffb300':'#5b6165'}"/><text x="${x}" y="${y-8}" text-anchor="middle">${t}</text>`;
const belt=(y,o)=>{let s=`<rect x="0" y="${y}" width="720" height="26" fill="#2b2d30"/>`;for(let x=-40+(o%40);x<720;x+=40)s+=`<path d="M${x} ${y+26}l12 -26" stroke="#4b5156" stroke-width="3"/>`;return s};
let q={},flowT=0;
const SIM={
sort:{n:'Sorting metal',t:'Sort metal parts from a mixed conveyor',d:'S1 counts every part. S2 looks for metal and fires the pusher. Aluminium is the test: a standard inductive sensor sees it at only 0.4 of its range.',
 c:()=>sel('s2','Sensor S2, rated 8 mm',[['ind','Standard inductive'],['f1','Factor 1 inductive (all metals)'],['cap','Capacitive']])+rng('gap','Gap to the part',1,8,.5,' mm'),
 i:()=>{q={it:[],o:0,n:0,e:0,miss:0,wrong:0,push:0,next:0,k:0};for(let x=80;x<420;x+=115)q.it.push({x,m:['steel','alu','plastic','card'][q.k++%4],y:0})},
 f(dt){const p=P(),v=85*dt;q.o+=v;q.next-=v;q.push=Math.max(0,q.push-dt*3);if(q.next<=0){q.next=115;q.it.push({x:-30,m:['steel','alu','plastic','card','alu','steel','card','plastic'][q.k++%8],y:0})}
  q.s1=q.s2=false;const lim=m=>8*.81*(p.s2==='ind'?MAT[m][2]:p.s2==='f1'?(MAT[m][2]?1:0):MAT[m][3]);
  for(const a of q.it){if(a.y){a.y+=dt*170;a.x+=v*.3;continue}const b=a.x;a.x+=v;if(Math.abs(a.x-200)<24)q.s1=true;if(b<200&&a.x>=200)q.n++;
   if(Math.abs(a.x-390)<24&&p.gap<=lim(a.m)){q.s2=true;a.e=1}
   if(b<480&&a.x>=480){const met=MAT[a.m][2]>0;if(a.e){a.y=1;q.push=1;q.e++;if(!met)q.wrong++}else if(met)q.miss++}}
  q.it=q.it.filter(a=>a.x<760&&a.y<150)},
 g(){const p=P();let s=belt(190,q.o)+`<rect x="425" y="270" width="150" height="60" fill="#c3cacd" stroke="#5d656a" stroke-width="3"/><text x="500" y="320" text-anchor="middle">Metal bin</text>`;
  for(const a of q.it)s+=`<rect x="${a.x-22}" y="${146+a.y}" width="44" height="44" rx="2" fill="${MAT[a.m][1]}" stroke="#141517" stroke-width="1.5"/><text x="${a.x}" y="${172+a.y}" text-anchor="middle" font-size="13" fill="${a.m==='plastic'?'#fff':'#141517'}">${{steel:'Fe',alu:'Al',plastic:'PL',card:'CA'}[a.m]}</text>`;
  s+=sen(200,60,q.s1,'S1 count')+`<path d="M200 112V146" stroke="#e5341d" stroke-width="2" stroke-dasharray="4 4"/>`+sen(390,82-p.gap,q.s2,'S2 metal')+`<rect x="462" y="70" width="36" height="42" fill="#7f898e"/><rect x="474" y="${100+q.push*50}" width="12" height="26" fill="#5d656a"/><rect x="462" y="${120+q.push*50}" width="36" height="9" fill="#141517"/><text x="480" y="60" text-anchor="middle">Pusher</text><text x="16" y="26">Fe = steel, Al = aluminium, PL = plastic, CA = card</text>`;return s},
 r(){const p=P(),al=(8*.81*.4).toFixed(1);return[fig([[q.n,'parts counted'],[q.e,'pushed off'],[q.miss,'metal parts missed'],[q.wrong,'non-metal pushed off']]),...(p.s2==='ind'?(p.gap>8*.81?['bad','Out of range','The gap is above 6.5 mm, the assured distance for steel (81% of 8 mm).']:p.gap>+al?['bad','Aluminium gets through',`Steel is seen, but aluminium is only assured up to ${al} mm. Move the sensor closer or fit a factor 1 type.`]:['good','All metal is sorted','The gap is small enough for aluminium. Plastic and card are ignored.']):p.s2==='f1'?(p.gap<=6.4?['good','All metal is sorted','A factor 1 sensor has the same range on every metal.']:['bad','Out of range','Above 6.5 mm no detection is assured.']):p.gap<=2.5?['bad','It pushes off everything close','A capacitive sensor reacts to any material, so it cannot separate metal.']:p.gap<=6.4?['bad','Works here, but fragile','Plastic and card are just out of range. Damp card or a thicker part would trigger it too.']:['bad','Out of range','Nothing is detected at this gap.'])]}},
photo:{n:'Photoelectric types',t:'Choose the right photoelectric sensor',d:'Change the object and the sensor type. The reason for each result is on the right.',
 c:()=>sel('mode','Sensor type',[['thru','Through-beam'],['retro','Retroreflective'],['pol','Retroreflective, polarised'],['diffuse','Diffuse'],['bgs','Background suppression, set to 250 mm']])+sel('obj','Object',[['white','White card'],['black','Black rubber'],['shiny','Mirror-like metal'],['clear','Clear bottle'],['none','No object']])+rng('pd','Object distance',50,400,10,' mm')+sel('wall','Behind the object',[[1,'White wall at 450 mm'],[0,'Nothing']]),
 e(){const p=P(),o=p.obj,d=p.pd,w=+p.wall;
  if(p.mode==='thru')return o==='none'?[0,'Beam arrives','No object is in the way.']:o==='clear'?[0,'Clear bottle is missed','Most of the light passes through. Use an ultrasonic sensor or a retroreflective type made for clear objects.']:[1,'Beam is broken','Colour and shine do not matter. This is the most reliable type.'];
  if(p.mode==='retro'||p.mode==='pol')return o==='none'?[0,'Reflector is seen','Light returns, so nothing is present.']:o==='clear'?[0,'Clear bottle is missed','The light passes through twice, but a standard type does not notice the small loss.']:o==='shiny'&&p.mode==='retro'?[0,'Shiny metal is missed','The metal sends the light back like the reflector does. Use the polarised type.']:[1,'Object is detected',o==='shiny'?'The filter accepts only light turned by the reflector, so the shine is ignored.':'The light no longer returns from the reflector.'];
  if(p.mode==='diffuse'){const m={white:500,black:120,shiny:200,clear:60,none:0}[o];if(o!=='none'&&d<=m)return[1,'Object is detected','Enough light comes back at this distance.'];return w?[1,'It sees the wall, not the object','The white wall is inside the range, so the output is on all the time. Use background suppression.']:[0,o==='none'?'Nothing is seen':'Too little light returns',o==='none'?'No object and no background.':`In this model ${{black:'black rubber is seen to 120 mm',shiny:'mirror-like metal is seen to 200 mm',clear:'a clear bottle is seen to 60 mm',white:''}[o]}.`]}
  return o==='none'?[0,'Wall is ignored','It is beyond the set distance.']:o==='clear'?[0,'Clear bottle is missed','Too little light returns to measure the angle.']:o==='shiny'?[d<=250?1:0,'Not reliable on a mirror','It works square-on, but a small tilt sends the light away from the receiver.','bad']:d<=250?[1,'Object is detected','It is nearer than 250 mm. White and black give nearly the same result.']:[0,'Beyond the set distance','Move the object closer or teach a longer distance.']},
 g(){const p=P(),[on]=this.e(),x=90+p.pd*1.2,two=p.mode==='thru',ref=p.mode==='retro'||p.mode==='pol',vis=p.obj!=='none',pass=!vis||p.obj==='clear',c={white:'#fff',black:'#17181a',shiny:'#cfd8dc',clear:'#bfe3ee'}[p.obj];
  const endx=pass?(two||ref?640:+p.wall?630:720):x;let s=+p.wall&&!two&&!ref?`<rect x="630" y="50" width="90" height="230" fill="#fff" stroke="#8d9498"/><text x="642" y="80">Wall</text>`:'';
  s+=`<path d="M90 158H${endx}" stroke="#e5341d" stroke-width="5"/>`;if(ref&&pass||!two&&!ref&&on||p.obj==='shiny'&&!two&&p.mode!=='pol')s+=`<path d="M${endx} 172H90" stroke="#e5341d" stroke-width="3" stroke-dasharray="9 6"/>`;
  s+=`<rect x="36" y="130" width="54" height="70" rx="5" fill="#2b2d30"/><circle cx="62" cy="144" r="7" fill="${on?'#ffb300':'#5b6165'}"/><text x="30" y="224">${two?'Emitter':'Sensor'}</text>`;
  if(two)s+=`<rect x="640" y="130" width="54" height="70" rx="5" fill="#2b2d30"/><text x="634" y="224">Receiver</text>`;if(ref)s+=`<rect x="640" y="120" width="16" height="90" fill="#e5341d"/><text x="626" y="234">Reflector</text>`;
  if(vis)s+=p.obj==='clear'?`<path d="M${x} 100h16v24q14 8 14 30v96h-44v-96q0-22 14-30z" fill="${c}" fill-opacity=".6" stroke="#3b7c90" stroke-width="2"/>`:`<rect x="${x}" y="98" width="40" height="150" fill="${c}" stroke="#141517" stroke-width="2"/>`;
  return s+`<path d="M90 290H${x}" stroke="#141517" stroke-width="2"/><text x="96" y="312">${vis?p.pd+' mm':'no object'}</text>`},
 r(){const e=this.e(),good=e[3]?false:(P().obj!=='none')===!!e[0]&&!e[1].includes('wall');return[fig([[e[0]?'Yes':'No','reports an object'],[P().obj!=='none'?'Yes':'No','object really there']]),good?'good':'bad',e[1],e[2]]}},
tank:{n:'Tank level',t:'Control a tank level with 4 to 20 mA',d:'The transmitter sends 4 mA for empty and 20 mA for full. The pump starts at 30% and stops at 80%. Cut the wire and see why the signal starts at 4 mA and not at 0.',
 c:()=>rng('out','Water taken out',0,10,1,'')+sel('safe','PLC program',[[1,'Checks for a signal below 3.6 mA'],[0,'No check']])+`<button id="cut" aria-pressed="false">Cut the signal wire</button>`,
 i(){q={L:55,pump:0,cut:0,h:[],t:0,al:0}},
 f(dt){const p=P();const mA=q.cut?0:4+q.L*.16;q.mA=mA;q.raw=Math.round((mA-4)/16*27648);const pl=q.raw/276.48;q.pl=pl;q.al=+p.safe&&mA<3.6;if(q.al)q.pump=0;else if(pl<=30)q.pump=1;else if(pl>=80)q.pump=0;
  q.over=q.L>=100&&q.pump;q.L=clamp(q.L+dt*((q.pump?11:0)-(q.L>0?+p.out:0)),0,100);q.t+=dt;if(q.t>.2){q.t=0;q.h.push(q.L);if(q.h.length>110)q.h.shift()}},
 g(){const h=q.L*2,y=270-h;let s=`<rect x="60" y="60" width="190" height="212" fill="#fff"/><rect x="60" y="${y}" width="190" height="${h}" fill="#2f8fd8"/><path d="M60 50V272H250V50" fill="none" stroke="#5d656a" stroke-width="7"/>${q.over?'<path d="M56 56Q34 120 40 290M254 56Q276 120 270 290" stroke="#2f8fd8" stroke-width="9" fill="none"/>':''}
  <path d="M0 40H90V${q.pump?y:60}" fill="none" stroke="#7f898e" stroke-width="12"/>${q.pump?`<path d="M90 48V${y}" stroke="#2f8fd8" stroke-width="7"/>`:''}<circle cx="26" cy="40" r="20" fill="${q.pump?'#13b45a':'#5d656a'}"/><text x="4" y="86">Pump</text>
  <rect x="148" y="30" width="34" height="30" fill="#2b2d30"/><path d="M152 62L${130} ${y}H200L178 62Z" fill="#e5341d" opacity=".16"/><text x="190" y="42">Level sensor</text>
  <path d="M165 30V14H340" fill="none" stroke="#5d656a" stroke-width="4"/>${q.cut?'<rect x="272" y="4" width="26" height="20" fill="#e4e8ea"/><path d="M276 6l18 16M294 6l-18 16" stroke="#c1200f" stroke-width="4"/>':''}
  <path d="M250 262H300V${270+22}" fill="none" stroke="#7f898e" stroke-width="10"/>`;
  s+=`<rect x="340" y="4" width="370" height="312" fill="#2b2d30" rx="6"/><text x="360" y="34" fill="#fff" font-size="17">Real level, last 20 seconds</text>`;
  for(const [v,t] of[[80,'Stop 80%'],[30,'Start 30%']])s+=`<path d="M360 ${290-v*2.3}H620" stroke="#8d9498" stroke-dasharray="4 5"/><text x="628" y="${295-v*2.3}" fill="#fff" font-size="14">${t}</text>`;
  if(q.h.length>1)s+=`<polyline fill="none" stroke="#5cb8ff" stroke-width="4" points="${q.h.map((v,i)=>`${360+i*2.36},${(290-v*2.3).toFixed(1)}`).join(' ')}"/>`;return s},
 r(){return[fig([[q.L.toFixed(0)+'%','real level'],[q.mA.toFixed(1)+' mA','loop current'],[q.raw,'raw value in the PLC'],[q.pl.toFixed(0)+'%','level the PLC believes']]),...(q.over?['bad','The tank is overflowing','With no current the PLC calculates −25%, thinks the tank is empty, and keeps the pump on.']:q.al?['bad','Wire break alarm','The current is below 3.6 mA, so the PLC knows the value is false. It stops the pump and calls for help.']:q.cut?['bad','The PLC sees a false value','Watch the pump and the real level.']:q.pump?['good','Filling','The pump runs until 80%. The gap between 30% and 80% stops it from switching on and off all the time.']:['good','Pump is off','Water leaves the tank until the level reaches 30%.'])]}},
temp:{n:'Pt100 wiring',t:'See why a Pt100 has three or four wires',d:'The instrument measures resistance. Cable resistance looks like extra temperature unless the wiring cancels it.',
 c:()=>rng('temp','Real temperature',0,300,5,' °C')+rng('lead','Resistance of each wire',0,5,.1,' Ω')+sel('rw','Wires',[[2,'2 wires'],[3,'3 wires'],[4,'4 wires']]),
 k(){const p=P(),A=3.9083e-3,B=-5.775e-7,R=100*(1+A*p.temp+B*p.temp**2),m=R+(+p.rw===2?2*p.lead:0);return{R,m,t:(-A+Math.sqrt(A*A-4*B*(1-m/100)))/(2*B)}},
 g(){const p=P(),k=this.k(),n=+p.rw,ys={2:[130,220],3:[105,155,220],4:[90,140,200,250]}[n],h=p.temp/300*150;let s=`<rect x="30" y="50" width="34" height="200" rx="17" fill="#fff" stroke="#5d656a" stroke-width="3"/><rect x="40" y="${225-h}" width="14" height="${h}" fill="#e5341d"/><circle cx="47" cy="232" r="17" fill="#e5341d"/><text x="22" y="284">${p.temp} °C real</text>
  <rect x="120" y="70" width="60" height="200" rx="6" fill="#b4bcc0"/><rect x="138" y="140" width="24" height="70" fill="#fff" stroke="#141517" stroke-width="3"/><text x="118" y="292">Pt100</text><path d="M150 140V${ys[0]}M150 210V${ys[n-1]}" stroke="#141517" stroke-width="3"/>`;
  ys.forEach((y,i)=>{const red=i<(n===2?1:2);if(n>2&&i===1||n===4&&i===2)s+=`<path d="M150 ${i===1?140:210}V${y}" stroke="#141517" stroke-width="3"/>`;s+=`<path d="M150 ${y}H520" stroke="#5d656a" stroke-width="9"/><path d="M150 ${y}H520" stroke="${red?'#d1291c':'#fff'}" stroke-width="6"/><rect x="310" y="${y-11}" width="62" height="22" fill="#fff" stroke="#141517" stroke-width="2"/><text x="341" y="${y+5}" text-anchor="middle" font-size="14">${(+p.lead).toFixed(1)} Ω</text>`});
  return s+`<rect x="520" y="60" width="180" height="210" rx="6" fill="#2b2d30"/><text x="540" y="96" fill="#fff">Instrument shows</text><text x="540" y="160" fill="#ffcf0d" font-size="44" font-weight="700">${k.t.toFixed(1)}</text><text x="540" y="188" fill="#fff" font-size="17">°C</text>`},
 r(){const p=P(),k=this.k(),e=k.t-p.temp;return[fig([[k.R.toFixed(2)+' Ω','element'],[k.m.toFixed(2)+' Ω','seen by the instrument'],[(e>=0?'+':'')+Math.abs(e).toFixed(1)+' °C','error']]),...(+p.rw===2?(e>.5?['bad','The reading is too high','Both wires add to the element. Each ohm looks like about 2.6 °C.']:['good','Small error','With almost no cable resistance, 2 wires are acceptable.']):+p.rw===3?['good','Cable cancels out','The two red wires let the instrument measure the cable and subtract it. This holds as long as all wires have equal resistance, so a corroded terminal brings the error back.']:['good','Cable has no effect','One pair carries the current and the other pair measures the voltage. Unequal wires do not matter.'])]}},
enc:{n:'Encoder',t:'Read speed and direction from an encoder',d:'A and B are a quarter period apart. If A leads, the shaft turns one way; if B leads, it turns the other way. The disc is slowed down so that you can see it.',
 c:()=>rng('rpm','Shaft speed',-3000,3000,50,' rpm')+sel('ppr','Pulses per turn',[[100,'100'],[360,'360'],[1024,'1,024'],[2048,'2,048']])+sel('inp','PLC input',[['std','Standard, 6.4 ms filter'],['30','High-speed, 30 kHz'],['100','High-speed, 100 kHz']])+`<button id="zero">Set count to zero</button>`,
 i(){q={a:0,c:0}},f(dt){const d=dt*P().rpm/3000*3;q.a+=d;q.c=Math.floor(q.a*4)},
 g(){const w=(f)=>{let s='',pr=null;for(let x=0;x<=380;x+=2){const ph=q.a-(380-x)/95*(P().rpm<0?-1:1)+f,v=((ph%1)+1)%1<.5?0:1;s+=(pr===null?'M':'L')+(310+x)+' '+(v?0:46);if(pr!==null&&pr!==v)s=s.replace(/L(\S+) \S+$/,`L$1 ${pr?0:46}L$1 ${v?0:46}`);pr=v}return s};
  let s=`<circle cx="150" cy="165" r="120" fill="#fff" stroke="#5d656a" stroke-width="4"/>`;for(let i=0;i<24;i++)s+=`<path transform="rotate(${i*15+q.a*15} 150 165)" d="M150 52V84" stroke="#141517" stroke-width="13"/>`;
  s+=`<circle cx="150" cy="165" r="26" fill="#8d979c"/><path transform="rotate(${q.a*15} 150 165)" d="M150 165V143" stroke="#141517" stroke-width="5"/><circle cx="150" cy="68" r="8" fill="#e5341d"/><circle cx="178" cy="71" r="8" fill="#1766d1"/><text x="140" y="34" fill="#c1200f">A</text><text x="180" y="38" fill="#1766d1">B</text>`;
  const A=((q.a%1)+1)%1>=.5,B=(((q.a-.25)%1)+1)%1>=.5;
  return s+`<g transform="translate(0 70)"><path d="${w(0)}" fill="none" stroke="#c1200f" stroke-width="4"/></g><text x="310" y="58">A ${A?1:0}</text><g transform="translate(0 180)"><path d="${w(-.25)}" fill="none" stroke="#1766d1" stroke-width="4"/></g><text x="310" y="168">B ${B?1:0}</text><path d="M690 60V240" stroke="#141517" stroke-dasharray="4 4"/><text x="690" y="262" text-anchor="end">now</text><text x="310" y="300">4 counts per pulse when the PLC reads every edge</text>`},
 r(){const p=P(),hz=Math.abs(p.rpm)/60*p.ppr,lim={std:78,30:3e4,100:1e5}[p.inp],f=x=>x>=1000?(x/1000).toFixed(1)+' kHz':x.toFixed(0)+' Hz';return[fig([[f(hz),'real pulse frequency'],[f(lim),'limit of this input'],[(360/p.ppr/4).toFixed(3)+'°','per count at 4 edges'],[q.c,'counts in the slow view']]),...(+p.rpm===0?['','Shaft is stopped','No edges, so the count holds.']:hz>lim?['bad','The PLC loses pulses','The signal is faster than the input. Position and speed will be wrong without any alarm. Use a faster input or fewer pulses per turn.']:['good',p.rpm>0?'A leads B, counting up':'B leads A, counting down','The input is fast enough. If the direction is wrong on a real machine, swap A and B.'])]}},
curtain:{n:'Light curtain',t:'Protect a press with a light curtain',d:'Move the hand into the beams. The two safety outputs drop, the press stops, and it needs a reset. The curtain must be far enough away that the press stops before the hand arrives.',
 c:()=>rng('hand','Hand position',0,100,1,'%')+`<button class="go" id="lrst">Reset</button>`+sel('res','Curtain resolution',[[14,'14 mm, fingers'],[30,'30 mm, hands'],[40,'40 mm, hands'],[50,'50 mm, body']])+rng('T','Total stopping time',50,600,10,' ms'),
 i(){q={a:0,trip:P().hand>=52}},f(dt){if(P().hand>=52)q.trip=true;if(!q.trip)q.a+=dt*2.2},
 k(){const p=P(),d=+p.res,t=p.T/1000;if(d>40)return[1600*t+850,'1600 × T + 850'];const c=8*(d-14);let s=2000*t+c;if(s>500)return[Math.max(500,1600*t+c),`1600 × T + ${c}, at least 500`];return[Math.max(100,s),`2000 × T + ${c}, at least 100`]},
 g(){const p=P(),ry=60+(1-Math.cos(q.a))*45,hx=20+p.hand*3.6,cut=p.hand>=52;let s=`<rect x="470" y="0" width="220" height="50" fill="#5d656a"/><rect x="560" y="40" width="40" height="${ry-20}" fill="#b4bcc0"/><rect x="500" y="${ry}" width="160" height="46" fill="#7f898e"/><rect x="480" y="236" width="200" height="60" fill="#5d656a"/><rect x="520" y="224" width="120" height="12" fill="#c3cacd"/>
  <rect x="276" y="40" width="26" height="250" rx="3" fill="#ffcf0d" stroke="#141517" stroke-width="2"/>`;
  for(let i=0;i<11;i++){const y=56+i*22,b=cut&&y>150&&y<215;s+=`<circle cx="289" cy="${y}" r="6" fill="${b?'#5b6165':'#e5341d'}"/>`}
  s+=`<g transform="translate(${hx-110} 160)"><rect x="-300" y="4" width="330" height="40" fill="#2f63a8"/><path d="M28 6Q60 0 84 6L108 10Q116 14 108 19L88 20Q116 22 114 28Q112 33 88 31Q108 36 102 41Q84 46 28 42Z" fill="#a8683f" stroke="#5c3418" stroke-width="2"/></g>`;
  for(const [i,x] of[[1,330],[2,392]])s+=`<circle cx="${x}" cy="60" r="11" fill="${cut?'#c1200f':'#13b45a'}"/><text x="${x}" y="90" text-anchor="middle" font-size="13">OSSD ${i}</text>`;
  return s+`<path d="M302 312H500" stroke="#141517" stroke-width="2"/><path d="M302 304v16M500 304v16" stroke="#141517" stroke-width="2"/><text x="401" y="304" text-anchor="middle">${Math.round(this.k()[0])} mm</text>`},
 r(){const k=this.k(),cut=P().hand>=52;return[fig([[Math.round(k[0])+' mm','minimum distance S'],[P().T+' ms','stopping time T, all devices added']])+`<p class="note">S = ${k[1]} (T in seconds). ISO 13855 method for a straight approach. The standard was revised in 2024, so use the current edition and the maker's manual for a real machine.</p>`,...(cut?['bad','Beam broken, press stopped','Both OSSD outputs are off. The safety relay removes power from the drive or valve.']:q.trip?['bad','Clear, but waiting for reset','The press must not restart by itself when the hand leaves. Press Reset.']:['good','Press is running','Both OSSD outputs are on. Each sends short test pulses that the safety relay ignores.'])]}}
};
$('stabs').innerHTML=Object.entries(SIM).map(([k,v])=>`<button data-s="${k}">${v.n}</button>`).join('');
function simOpen(){if(!SIM[S.sim])S.sim='sort';const m=SIM[S.sim];for(const b of $('stabs').children)b.setAttribute('aria-pressed',b.dataset.s===S.sim);$('st').textContent=m.t;$('sd').textContent=m.d;$('sctl').innerHTML=m.c();q={};m.i?.();m.f?.(.001);simDraw()}
function simDraw(){const m=SIM[S.sim],[f,k,h,t]=m.r();$('ssvg').innerHTML=m.g();put($('sfig'),f);say('ssay',k,h,t)}
$('stabs').onclick=e=>{if(e.target.dataset.s){S.sim=e.target.dataset.s;simOpen();save()}};
$('sctl').oninput=e=>{const i=e.target.id;if(!(i in S.p))return;S.p[i]=e.target.type==='range'||/^-?\d+$/.test(e.target.value)&&i!=='inp'?+e.target.value:e.target.value;const o=document.querySelector(`[data-o="${i}"]`);if(o)o.textContent=S.p[i]+o.dataset.u;SIM[S.sim].f?.(.001);simDraw();save()};
$('sctl').onclick=e=>{const i=e.target.id;if(i==='cut'){q.cut=!q.cut;e.target.setAttribute('aria-pressed',!!q.cut);e.target.textContent=q.cut?'Repair the wire':'Cut the signal wire'}if(i==='zero'){q.a=0;q.c=0}if(i==='lrst'&&P().hand<52)q.trip=false;simDraw()};

// ---------- machine ----------
const SX=[12,62,80];let m;
const mnew=()=>{m={x:14,pos:false,v:0,hz:0,run:true,slow:false,es:false,fault:'',tm:0,dw:0,n:0,err:null,o:0,start:0}};mnew();
function mstep(dt){const f=S.m.fault,on=i=>m.x>=SX[i]&&m.x<SX[i]+7.7;
 m.s=[on(0),on(1),on(2)];m.i=[m.s[0],m.s[1]&&f!=='s2',m.s[2]&&f!=='s3'&&f!=='npn'];
 if(m.es||m.fault)m.run=false;
 if(m.i[2])m.pos=true;else if(m.i[0])m.pos=false;
 if(!m.run||m.pos)m.slow=false;else if(m.i[1])m.slow=true;
 m.q0=m.run&&!m.pos;m.q1=m.slow;
 m.tm=m.q0?m.tm+dt:0;if(m.tm>7&&!m.fault){m.fault='Move took longer than 7 seconds';m.run=false}
 const ref=m.q0&&f!=='ref'?(m.slow?15:50):0,st=50/S.m.ramp*dt;
 if(m.es){m.hz=0;m.v=Math.max(0,m.v-28*dt)}else{m.hz+=clamp(ref-m.hz,-st,st);m.v=m.hz}
 m.x+=m.v*.44*dt;m.o+=m.v*.44*dt*6.2;if(m.x>104)m.x=104;
 if(m.pos&&m.v<.05&&m.run){if(!m.dw)m.err=(m.x-SX[2])*10;m.dw+=dt;if(m.dw>1.6){m.n++;m.x=14;m.dw=0;m.tm=0}}else m.dw=0}
function mdraw(){const X=x=>30+x*6.2;let s=belt(190,m.o)+`<path d="M${X(SX[2])} 128V190" stroke="#c1200f" stroke-width="2" stroke-dasharray="4 4"/><circle cx="24" cy="203" r="22" fill="#8d979c" stroke="#141517" stroke-width="3"/><circle cx="696" cy="203" r="22" fill="#8d979c" stroke="#141517" stroke-width="3"/><path transform="rotate(${m.o*2.6} 696 203)" d="M696 203V185" stroke="#141517" stroke-width="5"/>`;
 const fell=m.x>=103;s+=`<rect x="${X(m.x)-48}" y="${142}" width="48" height="48" fill="#c69a63" stroke="#141517" stroke-width="2"/><path d="M${X(m.x)-48} 166h48" stroke="#8a6535" stroke-width="5"/>`;
 ['S1 infeed','S2 slow','S3 stop'].forEach((t,i)=>s+=sen(X(SX[i])-18,54,m.s[i],t)+`<path d="M${X(SX[i])-18} 106V140" stroke="#e5341d" stroke-width="2" stroke-dasharray="4 4"/>`);
 s+=`<path d="M200 300H250M400 300H500M560 280C640 280 690 270 696 226" fill="none" stroke="#141517" stroke-width="5"/>
 <rect x="60" y="262" width="140" height="58" rx="5" fill="#2b2d30"/><text x="78" y="297" fill="#fff" font-size="17">PLC</text><circle cx="180" cy="291" r="8" fill="${m.fault?'#e5341d':m.run?'#13b45a':'#5b6165'}"/>
 <rect x="250" y="252" width="150" height="74" rx="5" fill="#1766d1"/><text x="264" y="276" fill="#fff">Drive</text><rect x="264" y="284" width="122" height="34" fill="#0c1a2c"/><text x="376" y="309" text-anchor="end" fill="#ffcf0d" font-size="24" font-weight="700">${m.es?'STO':m.hz.toFixed(1)+' Hz'}</text>
 <rect x="500" y="268" width="80" height="54" rx="8" fill="#5d656a"/><text x="540" y="301" text-anchor="middle" fill="#fff">Motor</text>${[512,524,536,548,560].map(x=>`<path d="M${x} 268v8" stroke="#2b2d30" stroke-width="4"/>`).join('')}`;
 $('msvg').innerHTML=s;
 const l=(t,on)=>`<div class="lamp${on?' on':''}"><i></i>${t}</div>`;
 put($('mchain'),`<div><h3>Sensor LED</h3>${l('S1',m.s[0])+l('S2',m.s[1])+l('S3',m.s[2])}</div><div><h3>PLC inputs</h3>${l('I0.3 S1',m.i[0])+l('I0.4 S2',m.i[1])+l('I0.5 S3',m.i[2])+l('I0.2 safety OK',!m.es)}</div><div><h3>PLC outputs</h3>${l('Q0.0 run',m.q0)+l('Q0.1 slow',m.q1)}</div><div><h3>Drive</h3>${l('Run command',m.q0)+l('Safe Torque Off released',!m.es)+l('Motor turning',m.v>.1)}</div>`);
 const e=m.err,f=S.m.fault;
 if(m.es)say('msay','bad','Emergency stop','Safe Torque Off removes torque at once and the motor coasts down. Release the button, press Reset, then Start.');
 else if(m.fault)say('msay','bad','PLC alarm',f==='ref'?m.fault+'. The run command is on but the drive shows 0 Hz. Check the speed reference and its parameter.':m.fault+(f==='s3'||f==='npn'?'. The LED on S3 lit but input I0.5 never came on, so the fault is between the sensor and the PLC.':'. Compare each sensor LED with its PLC input.')+' Remove the fault, press Reset, then Start.');
 else if(!m.run)say('msay','','Stopped','Press Start.');
 else if(e!==null)say('msay',e<=15?'good':'bad',`Last part stopped ${e.toFixed(0)} mm past S3`,(e<=15?'That is inside the 15 mm tolerance.':f==='s2'?'S2 never reached the PLC, so the conveyor arrived at full speed.':'Outside the 15 mm tolerance. The ramp is too long for the slow zone.')+` Parts moved: ${m.n}.`);
 else say('msay','good','Running','Follow one part from S1 to S3 and watch the lamps.');
 const c=(t,on)=>`<span class="${on?'on':''}">${t}</span>`,o=(t,on)=>`<em class="${on?'on':''}">${t}</em>`;
 put($('lad'),[[c('Start or Run',m.run)+c('Stop button NC',true)+c('Safety OK',!m.es)+c('no Fault',!m.fault),'Run',m.run],[c('Run',m.run)+c('not In position',!m.pos),'Q0.0 drive run',m.q0],[c('Run',m.run)+c('S2 or Slow',m.i[1]||m.slow)+c('not In position',!m.pos),'Q0.1 slow',m.q1],[c('S3, held until S1 sees a new part',m.pos),'In position',m.pos],[c('Q0.0 on for 7 s',m.tm>7||!!m.fault),'Fault',!!m.fault]].map(r=>`<div class="rung">${r[0]}${o(r[1],r[2])}</div>`).join(''))}
const mrel=()=>{$('mes').textContent=m.es?'Release emergency stop':'Emergency stop';$('mes').setAttribute('aria-pressed',m.es)};
$('mstart').onclick=()=>{if(m.es||m.fault||m.needR)return;if(m.x>SX[2]+8){m.x=14}m.run=true;m.err=null};
$('mstop').onclick=()=>{m.run=false};
$('mes').onclick=()=>{m.es=!m.es;m.needR=true;m.run=false;mrel()};
$('mreset').onclick=()=>{if(m.es)return;m.fault='';m.needR=false;m.x=14;m.pos=false;m.v=m.hz=0;m.tm=0;m.err=null;m.run=false};
$('mramp').oninput=e=>{S.m.ramp=+e.target.value;$('mro').textContent=S.m.ramp.toFixed(1)+' s';save()};
$('mfault').onchange=e=>{S.m.fault=e.target.value;m.err=null;save()};

// ---------- connection list ----------
function conn(){const c=S.conn,pf=c.cdrv==='pf',n=c.csen==='npn',R=[];for(const k in c)$(k).value=c[k];
 R.push(['Sensor supply','PSU +24 V and 0 V','Brown and blue','Fuse each group so one short does not stop the whole machine.'],
 ['Sensor signal','Black wire','PLC input, e.g. I0.3',n?'NPN: input is on when black is at 0 V.':'PNP: input is on when black is at 24 V.'],
 ['PLC input common',n?'PSU +24 V':'PSU 0 V','1M','One common for the whole group, so do not mix PNP and NPN.']);
 if(c.cspd==='net')R.push(['Start, stop, speed',pf?'PLC Ethernet port':'PLC PROFINET port',pf?'Drive Ethernet port (EtherNet/IP)':'Drive PROFINET port (CU240E-2 PN)',pf?'Best with an Allen-Bradley PLC; an S7-1200 does not run EtherNet/IP without extra library work. Set start source P046 and speed reference P047 to EtherNet/IP.':'Use telegram 1: control word and speed out, status word and actual speed back.']);
 else if(pf)R.push(['Run command','Q0.0','Terminal 02','Set the jumper to SRC for the PNP outputs of the PLC. Start source P046 = 2, digital inputs.'],
  ['Stop','Terminal 11 (+24 V)','Terminal 01, through an NC contact','The drive will not run while 01 is open. The factory jumper is between 01 and 11.'],
  ['Common','PLC 0 V','Terminal 04','Without this link the drive sees no signal.'],
  ['Speed',c.cspd==='ma'?'Analog output, current':'Analog output, voltage',c.cspd==='ma'?'15 (+) and 14 (common)':'13 (+) and 14 (common)',c.cspd==='ma'?'P047 = 6. A CPU 1214C needs an analog output board.':'P047 = 5. A CPU 1214C needs an analog output board.']);
 else R.push(['Run command','Q0.0','Terminal 5 (DI 0)','Its common is terminal 69. Pick a wiring macro with p0015 first, as it assigns the inputs.'],
  ['Common','PLC 0 V','Terminals 69 and 34','69 serves DI 0, 2, 4 and 34 serves DI 1, 3, 5.'],
  ['Speed','Analog output','3 (+) and 4 (−)',`Set the DIP switch for AI 0 to ${c.cspd==='ma'?'current':'voltage'}, and p0756 to match.`]);
 R.push(pf?['Sensor direct to drive',n?'Brown 11, blue 04':'Brown 11, blue 04','Black to 05',n?'Needs the jumper on SNK. That changes every input, so the PLC outputs above no longer work: use a relay.':'Jumper stays on SRC. Assign the function of terminal 05 in the parameters.']
  :['Sensor direct to drive','Brown 9, blue 28','Black to 6 (DI 1)',n?'Link 34 to 9 instead of 0 V, for this group only.':'Link 34 to 28.'],
  pf?['Drive fault','Relay R1 and R2','PLC input','Default function is fault. Check the contact state with the power off as well.']:['Drive fault','Relay 18, 19, 20','PLC input','20 is common, 19 is NO, 18 is NC.'],
  pf?['Safe Torque Off','Safety relay, two channels','S1 and S2, fed from S+','Remove the factory jumper. Never leave it in if STO is part of the safety function.']:['Safe Torque Off','Safety relay, two channels','16 and 17 (DI 4 and DI 5)','Works only after the safety function is enabled and tested in the drive.'],
  ['Motor','U, V, W and earth','Motor terminals','Shielded cable. Wait for the time on the drive label after power off: the capacitors stay charged.']);
 $('ctab').innerHTML=R.map(r=>`<tr>${r.map((x,i)=>`<td>${i?x:'<b>'+x+'</b>'}</td>`).join('')}</tr>`).join('')}
for(const k in base.conn)$(k).onchange=e=>{S.conn[k]=e.target.value;conn();save()};
const CH=['Power off and locked. Check every wire against the drawing.','Check for shorts between +24 V, 0 V and earth.','Power the 24 V only. Measure the supply at the last sensor.','Actuate each sensor by hand and watch its PLC input.','Force each PLC output and check the drive input status.','Enter the motor nameplate data in the drive: volts, amps, Hz, rpm.','Test the emergency stop and Safe Torque Off before the first motion.','Jog slowly with the motor uncoupled. Check direction.','Couple the load. Set ramps, then slow speed, then sensor positions.','Pull each sensor plug and confirm that the machine stops safely.','Save the PLC program and drive parameters.'];
$('chk').innerHTML=CH.map((t,i)=>`<label class="chk"><input type="checkbox" id="ck${i}"${S.chk[i]?' checked':''}>${t}</label>`).join('');
$('chk').onchange=e=>{S.chk[+e.target.id.slice(2)]=e.target.checked?1:0;save()};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('code').textContent);$('copy').textContent='Copied'}catch(e){getSelection().selectAllChildren($('code'));$('copy').textContent='Selected, now press Ctrl+C'}setTimeout(()=>$('copy').textContent='Copy code',2500)};

// ---------- faults, glossary, sources ----------
const F=[['Sensor LED is dark, even with a target',['Measure brown to blue at the sensor. You need 24 V, and most types accept 10 to 30 V.','No voltage: fuse, broken cable, or a loose plug.','Voltage is right: check distance, target material and a damaged sensing face.']],
['LED works, but the PLC input stays off',['Measure black to 0 V while the sensor is active. PNP: about 22 to 24 V. NPN: about 0 to 2 V.','Right at the sensor but wrong at the PLC: broken black wire.','Right at the PLC: the input common does not match the sensor type, or the 0 V of two supplies is not joined.']],
['The input is always on',['Unplug the sensor. If the input stays on, look for a short in the cable or a forced bit.','If it goes off: metal around the sensor, a dirty face, a background in range, or an NC sensor where NO was expected.','2-wire sensor: leakage current can hold a sensitive input on. Add a bleeder resistor or use a 3-wire type.']],
['The signal flickers',['Target passes at the edge of the range. Aim for half the rated distance.','Loose M12 nut or a cable breaking inside a drag chain. Move the cable and watch the LED.','Flickers only when the motor runs: sensor cable too near the motor cable, or a poor shield.']],
['Two sensors disturb each other',['Inductive sensors too close together: leave the spacing from the datasheet or use types with different frequencies.','Photoelectric: turn one emitter around or fit polarising filters.','Ultrasonic: use the sync wire.']],
['Analog value is wrong or stuck',['Put a meter in series. 0 mA means a broken loop. Below 3.6 mA or above 21 mA is a fault signal.','12 mA must read 50% in the PLC. If not, check the scaling and the input type.','Reads noise: earth the shield properly and separate the cable.','Raw value stuck at maximum: the input is set to voltage and the sensor sends current, or the reverse.']],
['Temperature is wrong',['Pt100: measure red to red (cable only) and red to white (about 108 Ω at 20 °C).','Thermocouple falls when heated: plus and minus are swapped.','Thermocouple wrong by about the cabinet temperature: wrong extension cable or no cold junction compensation.']],
['Drive has a run signal but the motor does not turn',['Is STO released? Look for a safety message on the display.','Is there a speed reference above 0 Hz?','PowerFlex 525: is terminal 01 on, and is the SNK/SRC jumper right?','Is the drive in remote or local mode? Check the start source parameter.']],
['Motor turns, but position or speed is unstable',['Encoder: check supply, shield, coupling, and that A and B are not swapped.','Loses position slowly: pulses are faster than the input, or noise adds pulses.','Stops at different places: use a slower approach speed and check ramp time.']],
['Fuse blows when a sensor switches',['Output wire touches the opposite pole. Check black.','A coil without a flyback diode or with too much current is on the sensor output. Most outputs are limited to 100 to 250 mA.']]];
$('ff').innerHTML=[F.slice(0,5),F.slice(5)].map((g,j)=>`<div>${g.map((f,i)=>`<details${i?'':' open'}><summary>${f[0]}</summary><ol>${f[1].map(x=>`<li>${x}</li>`).join('')}</ol></details>`).join('')}</div>`).join('');
$('glo').innerHTML=[['Sn, rated distance','The catalogue value for a standard steel target.'],['Sa, assured distance','0 to 81% of Sn. Detection is certain here, so design with it.'],['Hysteresis','The gap between switching on and off. It stops flicker.'],['Flush or non-flush','Flush sensors can sit level in metal. Non-flush need free space but see further.'],['Switching frequency','How many targets per second the sensor can follow.'],['Light-on, dark-on','Output active when light arrives, or when it does not.'],['OSSD','Safe output with test pulses, always used in pairs.'],['STO','Safe Torque Off. The drive cannot make torque, but it does not isolate voltage.'],['HTL and TTL','Encoder signal levels: supply voltage of 10 to 30 V, or 5 V.'],['IO-Link','Digital link to one sensor for values, settings and diagnosis.'],['IP67, IP69K','Dust-tight and short immersion; dust-tight and high-pressure hot cleaning.'],['NAMUR NE 43','Agreed fault levels for 4 to 20 mA: up to 3.6 mA, or 21 mA and above.']].map(g=>`<article><h3>${g[0]}</h3><p>${g[1]}</p></article>`).join('');
$('src').innerHTML=[['Pepperl+Fuchs: connection colours and pins','https://www.pepperl-fuchs.com/en/gp28962'],['Pepperl+Fuchs: operating distances and material factors','https://www.pepperl-fuchs.com/en/gp28808'],['Pepperl+Fuchs: NAMUR current levels','https://www.pepperl-fuchs.com/en/gp31747'],['RS: PNP and NPN with sinking and sourcing inputs','https://us.rs-online.com/expert/sensor-connections-pnp-versus-npn'],['DigiKey: 2-wire sensors on PLC inputs','https://forum.digikey.com/t/connecting-a-2-wire-proximity-sensor-to-a-plc-what-can-go-wrong/71717'],['Beckhoff: NAMUR NE 43 levels','https://infosys.beckhoff.com/content/1033/el31xx/4009211275.html'],['TC Direct: thermocouple colours','https://www.tcdirect.co.uk/thermocouple-sensors/thermocouple-colour-codes.aspx'],['ifm: IO-Link wiring','https://www.ifm.com/us/en/shared/technologies/io-link/technology/io-link-wiring'],['Keyence: light curtain distance, ISO 13855','https://www.keyence.com/ss/products/safetyknowledge/caution/'],['Rockwell: PowerFlex 520 series quick start','https://literature.rockwellautomation.com/idc/groups/literature/documents/pc/520-pc001_-en-p.pdf'],['PLC Exchange: PowerFlex 525 installation','https://plcexchange.net/how-to-powerflex-525-installation/'],['PLC Exchange: SINAMICS G120 CU240E-2','https://plcexchange.net/how-to-sinamics-g120-cu240e2/'],['Siemens S7-1200 CPU 1214C data sheet','https://wm.umg.edu.pl/sites/default/files/zalaczniki/data_sheet_s7-1200_6es7214-1ag40-0xb0_0.pdf'],['SEW-Eurodrive: EMC installation','https://download.sew-eurodrive.com/download/html/31986986/en-EN/5519673549955888969099.html']].map(s=>`<li><a href="${s[1]}">${s[0]}</a></li>`).join('');

// ---------- start ----------
let last=0;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function loop(t){requestAnimationFrame(loop);if(t-last<30)return;const dt=Math.min(.06,(t-last)/1000);last=t;
 if(view==='simulators'){SIM[S.sim].f?.(dt);if(SIM[S.sim].f)simDraw()}
 else if(view==='plc-drive'){mstep(dt);mdraw()}
 else if(view==='bench'&&!calm){flowT+=dt*32;for(const p of document.querySelectorAll('.flow'))p.setAttribute('stroke-dashoffset',p.dataset.r==='1'?flowT:-flowT)}}
function start(d){merge(d);$('mramp').value=S.m.ramp;$('mro').textContent=S.m.ramp.toFixed(1)+' s';$('mfault').value=S.m.fault;
 bench();wires();cat();simOpen();mstep(.001);mdraw();conn();CH.forEach((_,i)=>$('ck'+i).checked=!!S.chk[i]);route();requestAnimationFrame(loop)}
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data);
window.SENSOR={DEV,C,A,SIM,F,CH};/* for the trainer */
}
