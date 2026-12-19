// Summaries are computed locally. Only the player can share their text.
function summarize(events){
 const counts=Array.from({length:6},()=>({moves:0,triple:0,wait:0,block:0,undo:0,retry:0,hint:0,won:false}))
 let after='',last=0,order=0,seq=0,first=0,clicked=0,firstBlock=0
 for(const e of events){
  let i=e.level-1,r=counts[i]
  if(!r)continue
  if(e.action==='store'||e.action==='serve'){
   r.moves++;last=i+1
   if(!clicked)clicked=e.time
   if(!first&&e.action==='serve')first=e.time
   if(e.action==='store'&&e.hadChoice)r.wait++
   if(e.amount===3)r.triple++
   if(i===order)seq=order+1
  }
  if(e.action==='win'){r.won=true;if(i===order)order++}
  if(e.action==='blocked'){r.block++;if(!firstBlock)firstBlock=i+1}
  if(e.action==='hint')r.hint++
  if(e.action==='retry'||e.action==='again')r.retry++
  if(['undo','recover'].includes(e.action))r.undo++
  if(firstBlock&&!after){
   if(i+1!==firstBlock)after='换关'
   else if(e.action==='retry'||e.action==='again')after='重开'
   else if(['undo','recover'].includes(e.action))after='撤回'
  }
 }
 return {counts,last,seq,order,firstBlock,after:after||(firstBlock?'未继续':'无'),delay:first&&clicked?Math.max(0,Math.round((first-clicked)/1000)):'—'}
}
function receiptText(events,id){
 const r=summarize(events)
 const lines=['巷口蒸笼铺 R1 · '+id,'最后操作 '+r.last+'　顺序到达 '+r.seq+'　顺序通过 '+r.order,
 '首次卡住 '+r.firstBlock+' / '+r.after+'　首送秒 '+r.delay,
 '关｜取餐 三连 攒餐 卡住 撤回 重玩 提示 通过']
 r.counts.forEach((x,i)=>lines.push((i+1)+'｜'+[x.moves,x.triple,x.wait,x.block,x.undo,x.retry,x.hint,Number(x.won)].join(' ')))
 return lines.join('\n')
}
