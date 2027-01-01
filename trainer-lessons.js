/* What the trainer teaches in the Industrial sensor workshop. Device, sensor, simulator and fault texts come from app.js. */
{
const X=window.SENSOR,q=s=>document.querySelector(s),tab=h=>()=>{if(location.hash!='#'+h)location.hash=h},ev=(e,t)=>e.dispatchEvent(new Event(t,{bubbles:true}));
const bench=t=>()=>{tab('bench')();const e=q('#btype');if(t&&e.value!=t){e.value=t;ev(e,'change')}},dev=k=>()=>{tab('wire-colours')();const e=q('#wdev');if(e.value!=k){e.value=k;ev(e,'change')}};
const sim=k=>()=>{tab('simulators')();const b=q(`#stabs [data-s="${k}"]`);if(b.getAttribute('aria-pressed')!='true')b.click()};
const all=()=>{tab('sensors')();const s=q('#q');if(s.value){s.value='';ev(s,'input')}const a=q('#cf [data-g="All"]');if(a&&a.getAttribute('aria-pressed')!='true')a.click()};
const fault=i=>()=>{tab('fault-finding')();const d=document.querySelectorAll('#ff details')[i];if(d)d.open=true};
const CONN=q('#ctab').closest('.band').nextElementSibling;CONN.id='tr-conn';
const TRY={
sort:['Try this: set sensor S2 to standard inductive and open the gap step by step. Steel still works when aluminium is already missed. Then choose the factor 1 type, which sees all metals at the same distance.','Now choose the capacitive sensor. It also reacts to plastic and cardboard, so it pushes off parts that are not metal. The right sensor sees what you want and ignores the rest.'],
photo:['Change the object from white card to black rubber and move it away. A diffuse sensor depends on the light that comes back, so black shortens its range. Then put a white wall behind the object and see how the background can fool it.','Try the mirror-like metal with a plain retroreflective sensor, then with the polarised one. Try the clear bottle too. Each result explains its reason beside the picture.'],
tank:['Watch the level, the loop current and the raw value in the PLC together. 4 milliamps is empty, 12 is half, and 20 is full.','Now cut the signal wire with the check switched off. The current falls to zero, and the PLC believes the tank is empty, so the pump keeps filling. Choose the program that checks for a signal below 3.6 milliamps, and compare.'],
temp:['With 2 wires, raise the resistance of each wire. The reading climbs although the real temperature did not change.','Now choose 3 wires, then 4 wires, with the same resistance. With 3 equal wires the instrument subtracts the cable. With 4 wires, the cable no longer matters.'],
enc:['Turn the shaft both ways and watch which signal leads, A or B. That is how the counter knows the direction.','Now raise the speed and the pulses per turn, and choose the standard PLC input. When the real pulse frequency passes the limit of the input, counts are lost. That is why encoders go to high-speed inputs.'],
curtain:['Move the hand towards the press. When it breaks a beam, both safety outputs drop. Take the hand out: the press does not restart until you press Reset.','Raise the stopping time, or choose a coarser resolution, and the required distance grows. On a real machine this calculation belongs to a competent person, using the current standard.']};
window.AVATAR_TRAINER={key:'sensortrainer1',top:52,media:{photo:null,name:'',clips:{}},parts:H=>[
{id:'welcome',t:'Welcome and tour',steps:[
 {say:'Welcome to the industrial sensor workshop. I am your trainer. A sensor tells the PLC what is happening on the machine. We will wire sensors, choose them, connect them to a PLC and a drive, and find faults.',go:tab('bench'),at:'#nav'},
 {say:'These are the six sections: the wiring bench, wire colours, the sensors, the simulators, the PLC and drive, and fault finding. Pause me at any time and try things yourself.',go:tab('bench'),at:'#nav'}]},
{id:'bench',g:'Wiring',t:'Wire a sensor to a PLC input',steps:[
 {say:'This is a sensor wired to a PLC input card. I set it to PNP with 3 wires, wired correctly. Brown goes to plus 24 volts, blue to 0 volts, and black is the signal to the input.',go:bench('pnp'),at:'#bsvg'},
 {say:'Move this slider to bring the steel target closer. The sensor switches at 8 millimetres. Watch the current path and the input lamp.',go:bench('pnp'),at:'#bdist'},
 {say:'Under the picture you read what the meter and the input see. For a PNP sensor, black against 0 volts is about 22 to 24 volts when active, and near 0 when not.',go:bench('pnp'),at:'#bfig'},
 {say:'Now it is an NPN sensor. Its output connects the black wire to 0 volts. So the input common must go to plus 24 volts. Current comes out of the input and into the sensor.',go:bench('npn'),at:'#bsvg'},
 {say:'The input common decides everything. Common on 0 volts is a sinking input, for PNP. Common on plus 24 volts is a sourcing input, for NPN. If they do not match, the input never turns on.',go:bench('npn'),at:'#bcom'},
 {say:'This one has 4 wires. It is PNP with two outputs, one normally open and one normally closed. One of the two is always on, so the PLC can notice a broken cable.',go:bench('pnp4'),at:'#bsvg'},
 {say:'And this is a 2-wire DC sensor. It sits in series with the input, like a switch. A little current always flows through it, even when it is off.',go:bench('two'),at:'#bsvg'},
 {say:'Normally open gives a signal when a target is present. Normally closed gives a signal when there is no target. Use normally closed when a broken wire must look like a detection, such as end of travel or overfill.',go:bench('pnp'),at:'#bfn'},
 {say:'Your turn. Press Give me a fault to find. Measure and think before you change a wire. Wire it correctly puts everything right again.',go:bench('pnp'),at:'#bfault'}]},
{id:'wires',g:'Wiring',t:'Wire colours, device by device',steps:[
 ...Object.entries(X.DEV).map(([k,d])=>({say:`${d[0]}. `+d[1].map(w=>{const c=X.C[w[0]][0];return (w[0]=='NONE'?'':c+(w[1]?`, pin ${w[1]}`:'')+': ')+w[2]}).join('. ')+`. ${d[2]}. ${d[3]}`,go:dev(k),at:'#v-wire-colours .two'})),
 {say:'Be careful. In a 24 volt sensor cable, brown is plus and blue is 0 volts. In an IEC mains cable, brown is live and blue is neutral. Never identify a wire by colour alone. Isolate, check the drawing, and measure.',go:tab('wire-colours'),at:'#v-wire-colours .warn'},
 {say:'Thermocouple cable must be the same type as the thermocouple. In the ANSI code, the red wire is negative. That catches many people out.',go:tab('wire-colours'),at:'#tc'},
 {say:'8-core cables follow a number order, and the device decides what each pin does. Next to it are the usual colours inside a machine cabinet.',go:tab('wire-colours'),at:'#w8'}]},
...['Presence','Distance','Motion','Process','Safety','Identify'].map(g=>({id:'s-'+g,g:'Sensors',t:({Presence:'Is something there?',Distance:'How far?',Motion:'Speed, position and vibration',Process:'Pressure, flow, level, temperature',Safety:'Sensors that protect people',Identify:'Which part is it?'})[g],
 steps:X.A.map((a,i)=>[a,i]).filter(([a])=>a[1]==g).map(([a,i])=>({say:`${a[0]}. ${a[2]} It detects or measures: ${a[3]}. Range: ${a[4]}. Output: ${a[5]}. Use it for: ${a[6]}. Remember: ${a[7]}`,go:all,at:`#cat > :nth-child(${i+1})`}))})),
...Object.entries(X.SIM).map(([k,m])=>({id:'sim-'+k,g:'Simulators',t:m.n,steps:[{say:`${m.t}. ${m.d}`,go:sim(k),at:'#ssvg'},{say:TRY[k][0],go:sim(k),at:'#sctl'},{say:TRY[k][1],go:sim(k),at:'#ssay'}]})),
{id:'machine',g:'PLC and drive',t:'Sensor to PLC to drive to motor',steps:[
 {say:'Here is a whole machine: a conveyor with three sensors, a PLC, a drive and a motor. S1 confirms a part. S2 tells the drive to change from 50 hertz to 15 hertz. S3 stops the conveyor.',go:tab('plc-drive'),at:'#msvg'},
 {say:'Follow the chain from left to right: sensor, PLC input, program, PLC output, drive, motor. When something fails, find the first link that is wrong.',go:tab('plc-drive'),at:'#mchain'},
 {say:'Press Start and watch a part travel. The slow zone makes the stop repeatable. Raise the ramp time and watch the part overshoot.',go:tab('plc-drive'),at:'#mstart'},
 {say:'Then put in a fault, such as a cut wire, and see how the machine reacts. The PLC starts a 7 second timer with each move. If S3 never arrives, it stops the drive and gives an alarm.',go:tab('plc-drive'),at:'#mfault'},
 {say:'These rungs are what the PLC is solving. Green contacts pass power.',go:tab('plc-drive'),at:'#lad'},
 {say:'The emergency stop acts on the Safe Torque Off of the drive through a safety relay, not through the PLC program.',go:tab('plc-drive'),at:'#mes'}]},
{id:'connect',g:'PLC and drive',t:'Connect your own parts',steps:[
 {say:'Choose your drive, how the speed is sent, and your sensor type. The table then lists every connection and what to remember about it.',go:tab('plc-drive'),at:'#cdrv'},
 ...H.blocks(CONN.innerHTML).map(b=>({say:b,go:tab('plc-drive'),at:'#tr-conn'}))]},
{id:'commission',g:'PLC and drive',t:'Commissioning order',steps:[
 {say:'Start a new machine in this order, and tick each line as you finish it.',go:tab('plc-drive'),at:'#chk'},
 ...X.CH.map((c,i)=>({say:`Step ${i+1}. ${c}`,go:tab('plc-drive'),at:`#chk > :nth-child(${i+1})`})),
 {say:'This Structured Text program is a starting point: run, stop in position, slow down, a move timer, and wire break detection. Test it with the motor uncoupled.',go:tab('plc-drive'),at:'#copy'}]},
{id:'faults',g:'Fault finding',t:'Find the fault with a meter',steps:[
 {say:'Always work in the same order: supply at the sensor, sensor light, voltage on the output wire, PLC input lamp, then the bit in the program. The first step that is wrong is where the fault is.',go:tab('fault-finding'),at:'#v-fault-finding h1'},
 ...X.F.map((f,i)=>({say:`${f[0]}. ${f[1].map((t,n)=>`${n+1}: ${t}`).join(' ')}`,go:fault(i),at:`#ff > div:nth-child(${i<5?1:2}) details:nth-of-type(${i<5?i+1:i-4})`}))]},
{id:'words',g:'Fault finding',t:'Words on datasheets',steps:[
 ...[...document.querySelectorAll('#glo article')].map((e,i)=>({say:`${e.querySelector('h3').textContent}. ${e.querySelector('p').textContent}`,go:tab('fault-finding'),at:`#glo > :nth-child(${i+1})`})),
 {say:'That is the whole workshop. The datasheet of your own sensor always wins over typical values. Safety circuits need a risk assessment by a competent person. Thank you for training with me.',go:tab('bench'),at:'#nav'}]}]};
}
