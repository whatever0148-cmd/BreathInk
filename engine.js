'use strict'
function target(t){return .5-.34*Math.cos(2*Math.PI*t)}
function calibration(values){
 const a=values.filter(Number.isFinite).sort((x,y)=>x-y)
 if(a.length<40)return null
 const lo=a[Math.floor(.05*a.length)],hi=a[Math.floor(.95*a.length)]
 return hi-lo>1e-6?{lo,hi}:null
}
function pressure(x,c){return Math.max(0,Math.min(1,(x-c.lo)/(c.hi-c.lo)))}
function result(stroke){
 if(stroke.length<40)return null
 const errors=stroke.map((x,i)=>Math.abs(x.v-target(x.t)))
 return {mean:errors.reduce((a,b)=>a+b)/errors.length,peak:stroke[errors.indexOf(Math.max(...errors))].t}
}
if(typeof module!=='undefined')module.exports={target,calibration,pressure,result}
