const assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const path=require('node:path')
const origin='http://127.0.0.1:48271'
const child=spawn(process.execPath,[path.resolve(__dirname,'../server.cjs')],{env:{}})
const timer=setTimeout(()=>{child.kill();process.exitCode=1},6000)
child.stdout.once('data',async()=>{
 try{
  const post=(route,headers={})=>fetch(origin+route,{method:'POST',headers})
  assert.equal((await post('/start')).status,403)
  assert.equal((await post('/start',{origin})).status,403)
  assert.equal((await (await post('/sample',{origin})).json()).active,false)
  assert.equal((await (await post('/stop',{origin})).json()).active,false)
  console.log('PASS missing origin, missing consent, idle sampling and stop. No camera used.')
 }finally{clearTimeout(timer);child.kill()}
})
child.on('exit',code=>{if(code)process.exitCode=code})
