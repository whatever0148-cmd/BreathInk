'use strict'
const $=s=>document.querySelector(s), ctx=$('canvas').getContext('2d')
let run=0,stroke=[],active=false,isLive=false
function draw(){
 ctx.clearRect(0,0,1360,385)
 const x=t=>34+1292*t,y=v=>355-325*v
 ctx.strokeStyle='#e8e4d9';ctx.lineWidth=1
 for(let j=0;j<=8;j++){ctx.beginPath();ctx.moveTo(x(j/8),20);ctx.lineTo(x(j/8),365);ctx.stroke()}
 ctx.beginPath();ctx.setLineDash([7,9]);ctx.lineWidth=4;ctx.strokeStyle='#c15527'
 for(let i=0;i<=300;i++)ctx.lineTo(x(i/300),y(target(i/300)))
 ctx.stroke();ctx.setLineDash([]);ctx.lineCap='round';ctx.strokeStyle='#104d44'
 for(let i=1;i<stroke.length;i++){
 const a=stroke[i-1],b=stroke[i]
 ctx.beginPath();ctx.lineWidth=4+22*b.v;ctx.moveTo(x(a.t),y(a.v));ctx.lineTo(x(b.t),y(b.v));ctx.stroke()
 }
}
let recording
function recordDrawing(){
 const screen=document.createElement('canvas')
 screen.width=1920;screen.height=1080
 const pen=screen.getContext('2d'),stream=screen.captureStream(60)
 let encoder
 try{encoder=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:8000000})}
 catch(e){stream.getTracks().forEach(t=>t.stop());throw e}
 const chunks=[]
 let save=false
 encoder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 encoder.onstop=()=>{
  stream.getTracks().forEach(t=>t.stop())
  if(!save||!chunks.length)return
  const link=$('#download')
  if(link.href)URL.revokeObjectURL(link.href)
  link.href=URL.createObjectURL(new Blob(chunks,{type:encoder.mimeType}))
  link.hidden=false;link.click()
 }
 function paint(){
  pen.fillStyle='#faf8f1';pen.fillRect(0,0,1920,1080)
  pen.fillStyle='#104d44';pen.font='bold 86px system-ui';pen.fillText('Breath Ink',120,164)
  pen.font='40px system-ui';pen.fillText('SmartSpectra   /   Live breathing input',120,248)
  pen.fillStyle='#ab421a';pen.fillText('Dotted target',1400,248)
  pen.drawImage($('canvas'),120,310,1680,476)
  pen.fillStyle='#104d44';pen.font='bold 46px system-ui';pen.fillText($('#status').textContent,120,877)
  pen.font='38px system-ui';pen.fillText($('output').textContent,120,961)
 }
 encoder.start()
 return {paint,finish(ok){save=ok;paint();const paintFinal=()=>pen.drawImage(screen,0,0);if(encoder.state==='recording'){
   if(ok)setTimeout(()=>{paintFinal();encoder.stop()},1500)
   else encoder.stop()
  }}}
}
function display(s){$('#status').textContent=s}
function lock(value){
 active=value
 for(const id of ['begin','camera','duration','live'])$('#'+id).disabled=value
 $('#level').disabled=value&&isLive;$('#stop').disabled=!value
 $('#agree').checked=false;$('#live').disabled=true;$('#consent').hidden=true
}
async function api(name){
 const timeout=name==='start'?30000:name==='stop'?15000:2500
 try{
 const r=await fetch('/'+name,{method:'POST',headers:{'X-Consent':name==='start'?'camera':'none'},signal:AbortSignal.timeout(timeout)})
 if(!r.ok)throw Error('HTTP '+r.status)
 return await r.json()
 }catch(e){
 const reason=e.name==='TimeoutError'?'timed out after '+timeout/1000+' seconds':e.name==='TypeError'?'could not reach the local server':e.message
 throw Error('Camera '+name+' '+reason)
 }
}
async function end(note,keep=false){
 ++run
 const release=isLive;isLive=false
 if(!keep){stroke=[];draw();$('output').textContent=''}
 display(note)
 if(recording){recording.finish(keep);recording=null}
 if(release)try{await api('stop')}catch{display(note+' · Stop not confirmed. Close the local server.')}
 lock(false)
}
async function begin(live){
 if(active||live&&!$('#agree').checked)return
 const capture=live&&$('#record').checked
 $('#record').checked=false
 isLive=live;lock(true);stroke=[];draw();$('output').textContent=''
 const token=++run,period=Number($('#duration').value)*1000,raw=[]
 let zero,started,bounds,last,smoothed
 try{
 if(live){
 display('Starting SmartSpectra · Allow up to 30 seconds')
 const a=await api('start')
 if(token!==run)return
 if(!a.active)return end(a.status)
 }
 while(token===run){
 const data=live?await api('sample'):{value:Number($('#level').value)/100,active:true}
 if(token!==run)return
 if(!data.active)return end(data.status)
 const now=performance.now()
 if(live&&started!==undefined&&now-last>750)return end('Sampling interrupted. Try again.')
 last=now
 if(data.value===null){
 if(started!==undefined)return end('Tracking lost. Stroke discarded.')
 zero=undefined;raw.length=0;display('Waiting for a stable camera signal')
 }else if(live&&!bounds){
 zero??=now;raw.push(data.value)
 display('Calibrating · '+Math.ceil(Math.max(0,30000-now+zero)/1000)+' s')
 if(now-zero>=30000){
 bounds=calibration(raw.slice(-320));raw.length=0
 if(!bounds)return end('Signal too flat. Try again with better light.')
 }
 }else{
 if(capture&&!recording)recording=recordDrawing()
 started??=now
 let t=Math.min(1,(now-started)/period)
 const v=live?pressure(data.value,bounds):data.value
 smoothed=smoothed===undefined?v:.6*smoothed+.4*v
 stroke.push({t,v:smoothed});draw()
 display((live?'SmartSpectra':'Slider')+' · '+((1-t)*period/1000).toFixed(1)+' s')
 recording?.paint()
 if(t>=1){
 const score=result(stroke)
 if(!score)return end('Too few samples. Try again.')
 $('output').textContent='Mean deviation '+(100*score.mean).toFixed(1)+'% · Largest gap at '+(score.peak*period/1000).toFixed(1)+' seconds.'
 return end(live?'Camera stroke complete':'Slider practice complete',true)
 }
 }
 await new Promise(resolve=>setTimeout(resolve,live?46:25))
 }
 }catch(e){if(token===run)await end(e.message.startsWith('Camera ')?e.message:'Stroke processing failed ('+e.name+').')}
}
$('#camera').onclick=()=>{$('#consent').hidden=!$('#consent').hidden}
$('#agree').onchange=()=>{$('#live').disabled=!$('#agree').checked}
$('#begin').onclick=()=>begin(false)
$('#live').onclick=()=>begin(true)
$('#stop').onclick=()=>end('Stopped')
addEventListener('pagehide',()=>{if(isLive)navigator.sendBeacon('/stop')})
document.addEventListener('visibilitychange',()=>{if(active&&document.hidden)end('Stopped when the window was hidden')})
draw()
