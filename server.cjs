'use strict'
const http=require('node:http'), fs=require('node:fs'), path=require('node:path')
const origin='http://127.0.0.1:48271'
let sdk,valid=false,last=0,value,expiry,status='Off',busy=false
async function stop(reason='Off'){
 clearTimeout(expiry)
 const instance=sdk
 sdk=null;valid=false;last=0;value=undefined;status=reason
 if(instance){busy=true;try{await instance.stopAsync()}catch{}finally{try{await instance.destroy()}catch{}busy=false}}
}
function start(){
 if(sdk||busy)return
 try{
 const s=require('@smartspectra/node-sdk')
 const apiKey=process.env.SMARTSPECTRA_API_KEY
 if(!apiKey)throw Error()
 const instance=new s.SmartSpectraSDK({apiKey,requestedMetrics:[...s.breathingMetrics],enableTelemetry:false,enableAccumulatedOutput:false})
 sdk=instance;status='Waiting for signal'
 instance.on('validationStatus',code=>{if(sdk===instance){valid=code===0;if(!valid){last=0;value=undefined}}})
 instance.on('error',()=>{if(sdk===instance)void stop('Camera or SDK error')})
 instance.on('metrics',buf=>{
 if(instance!==sdk||!valid)return
 try{for(const x of s.decodeMetrics(buf).breathing?.upperTrace||[]){
 if(Number.isFinite(x.value)){value=x.value;last=Date.now()}
 }}catch{last=0}
 })
 instance.useCamera(s.CameraSelection.default);instance.start()
 expiry=setTimeout(()=>stop('Session ended'),120000)
 }catch{void stop('Check SDK installation, configuration and camera permission')}
}
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Frame-Options','DENY')
 if(req.headers.host!==origin.slice(7)){res.writeHead(403);return res.end()}
 const file={'/':'index.html','/engine.js':'engine.js','/app.js':'app.js'}[req.url]
 if(typeof file==='string'&&req.method==='GET'){
 res.setHeader('Content-Type',file.endsWith('js')?'text/javascript':'text/html; charset=utf-8')
 return res.end(fs.readFileSync(path.join(__dirname,file)))}
 if(req.method!=='POST'||req.headers.origin!==origin){res.writeHead(403);return res.end()}
 if(req.url==='/start'){
  if(req.headers['x-consent']!=='camera'){res.writeHead(403);return res.end()}
  start()
 }
 if(req.url==='/stop')await stop()
 const ready=valid&&Date.now()-last<650
 res.setHeader('Content-Type','application/json')
 res.end(JSON.stringify({active:!!sdk,value:ready?value:null,status:ready?'Live':status}))
})
server.listen(48271,'127.0.0.1',()=>console.log(origin))
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,async()=>{await stop();server.close();process.exit()})
