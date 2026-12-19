let output,noise
function silence(){
 if(!ctx||!output)return
 const t=ctx.currentTime
 output.gain.cancelScheduledValues(t)
 output.gain.setTargetAtTime(0,t,.012)
 output=null
}
function tone(n=0){
 if(muted)return
 try{
  ctx??=new (window.AudioContext||window.webkitAudioContext)()
  if(ctx.state==='suspended')ctx.resume()
  if(!output){output=ctx.createGain();output.gain.value=.62;output.connect(ctx.destination)}
  const now=ctx.currentTime
  function hit(f,amp,start,duration,end=f,type='sine'){
   const o=ctx.createOscillator(),g=ctx.createGain(),t=now+start
   o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+duration)
   g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp,t+.006)
   g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g).connect(output);o.start(t);o.stop(t+duration+.01)
  }
  function rustle(time,length,hz,amp){
   if(!noise){noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const a=noise.getChannelData(0);for(let j=0;j<a.length;j++)a[j]=Math.random()*2-1}
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain(),t=now+time
   filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=.82;src.buffer=noise
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+length*.18);g.gain.exponentialRampToValueAtTime(.0001,t+length)
   src.connect(filter).connect(g).connect(output);src.start(t,Math.random()*.4,length)
  }
  if(n<0){hit(240,.11,0,.14,135);hit(196,.08,.08,.12,130);return}
  hit(510,.13,0,.075,180,'triangle');hit(960,.035,.012,.055,420)
  if(!n){hit(352,.13,.115,.135,266);hit(752,.05,.12,.11,662);return}
  rustle(.09,.23,1600,.085)
  for(let j=0;j<n;j++){
   const f=[523.25,659.25,784][j],t=.26+j*.108
   hit(f,.135,t,.29);hit(f*2.01,.028,t,.16);hit(f*.5,.065,t,.18)
  }
  if(n>=2){rustle(.38,.28,2100,.065);hit(n===3?1046.5:784,.09,n===3?.565:.46,.38)}
  if(n===3){hit(1318.5,.063,.625,.38);hit(523.25,.058,.58,.47)}
 }catch{}
}
