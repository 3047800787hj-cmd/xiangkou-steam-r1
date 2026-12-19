const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),fx=$('#effects')
let id=Math.random().toString(36).slice(2,10).toUpperCase()
let lv=0,level,done=[],saves={},last=0
let zoom,ctx,state,past,muted=false,events=[],rescue=0,win=false,timer,notice
function fit(){zoom=Math.min(innerWidth/887,innerHeight/1774);main.style.setProperty('--zoom',zoom)}
onresize=fit;fit()
const key='steam-r1'
try{let info=JSON.parse(localStorage.getItem(key));if(info)({muted,events,done,saves,last,id}=info)}catch{}
function log(action,extra={}){
 events.push({time:Date.now(),level:lv+1,action,step:past.length,served:state.i,...extra});events=events.slice(-2000)
 if(win){
  if(!done.includes(lv))done.push(lv)
  delete saves[lv]
 }else saves[lv]=past.map((v,j)=>v.s.findIndex((a,k)=>a!==(past[j+1]||state).s[k]))
 last=lv
 try{localStorage.setItem(key,JSON.stringify({muted,events,done,saves,last,id}))}catch{}
}
const names=['玉米','虾饺','红薯','鸡蛋','青团']
// Source rectangles within the 1024×1536 atlas. Last entry is the empty basket.
const atlas=[[555,83,433,386],[33,586,460,354],[526,594,465,323],[24,1056,431,414],[14,113,488,336],[494,1038,514,438]]
function art(id,w,h,cl='dish'){
 const [x,y,sw,sh]=atlas[id],fit=Math.min(w/sw,h/sh)
 if(id!==5){w=sw*fit;h=sh*fit}
 return `<span class="art ${cl}" style="width:${w}px;height:${h}px" aria-label="${names[id]||'蒸笼'}"><span class="sprite" style="background-size:${1024*w/sw}px ${1536*h/sh}px;background-position:${-x*w/sw}px ${-y*h/sh}px"></span></span>`
}
const basket=art(5,270,190,'basket'),rim=art(5,270,190,'basket rim')
const steam=['','alt'].map(c=>`<svg class="steam ${c}" viewBox="0 0 80 140"><path fill="#fff8ebbb" d="M43 140C-12 81 80 82 37 46Q12 21 54 2C28 30 66 36 65 58C62 88 10 82 43 140"/></svg>`).join('')
const stacks=[0,1,2].map(k=>{
 const btn=document.createElement('button');btn.style.left=(27+k*279)+'px'
 btn.onclick=()=>take(k);$('#board').append(btn);return btn
})
const slots=[...document.querySelectorAll('.slot')]
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
function msg(t='',warn=false,delay=1450){
 clearTimeout(notice)
 const el=$('#msg');el.hidden=!t;el.textContent=t;el.className=warn?'warn':''
 if(delay)notice=setTimeout(()=>el.hidden=true,delay)
}
function redraw(check=false){
 const {s,q,b,i}=state;win=i===q.length;msg()
 $('#count').textContent=i+'/'+q.length
 $('#fill').style.width=i/q.length*100+'%'
 $('#target').innerHTML=win?'已送完':art(q[i],146,96)+names[q[i]]
 let pending=b,linked=[]
 $('#queue').innerHTML=q.slice(i+1).split('').map((v,j)=>{
  const found=j<2&&pending.includes(v)
  if(found){pending=pending.replace(v,'');if(linked.length===j)linked.push(v)}
  return '<span class="order'+(found?' ready':'')+'">'+art(v,82,65)+'</span>'
 }).join('')||'<em>'+(win?'早市收工':'最后一份')+'</em>'
 stacks.forEach((el,k)=>{
  const items=s[k];el.className='stack';el.disabled=win||!items
  el.style.height=items?(196+145*(items.length-1))+'px':'0px'
  el.ariaLabel='左中右'[k]+'笼，'+(items.split('').map(a=>names[a]).join('、')||'已空')
  el.innerHTML=items.split('').reverse().map((a,j)=>{
   let top=j===items.length-1
   return '<div class="tier">'+basket+art(a,top?202:175,top?148:111,'meal'+(top?' top':''))+rim+'</div>'
  }).join('')
  if(!items)return
  el.insertAdjacentHTML('beforeend',steam)
  const y=move(state,k),n=y?y.i-i:0
  if(n){el.ariaLabel+='，可出'+n+'份';el.insertAdjacentHTML('beforeend','<span class="forecast f'+n+'">×'+n+' 出餐</span>')}
 })
 slots.forEach((el,j)=>{
  let a=b[j],at=linked.indexOf(a)
  if(at>=0)linked.splice(at,1)
  el.classList.toggle('ready',at>=0)
  el.innerHTML=a?art(a,159,119):''
 })
 $('#undo').disabled=win||!past.length
 for(let id of ['#hint','#restart','#menu'])$(id).disabled=win
 const blocked=!win&&stacks.every((_,k)=>!move(state,k))
 rescue=0;$('#hint').textContent='';$('#hint').className='';$('#hint').ariaLabel='提示'
 if(blocked||check&&solve(state)===null)offer(blocked)
 return blocked
}
function offer(blocked){
 let j=past.length-1
 while(j>0&&solve(past[j])===null)j--
 rescue=past.length-j
 $('#hint').className='rescue';$('#hint').textContent='回退 '+rescue+' 步';$('#hint').ariaLabel=$('#hint').textContent
 msg(blocked?'盘满了，暂时取不到'+names[state.q[state.i]]:'这条路走不通，可回退 '+rescue+' 步',true,0)
}
function clean(){
 clearTimeout(timer);silence();fx.replaceChildren();msg()
}
function back(n){
 if(!n||win)return
 const before=past[past.length-n],after=past[past.length-n+1]||state
 const wrong=before.s.findIndex((v,k)=>v!==after.s[k]),lost=solve(state)===null
 clean();state=before;past.length-=n;redraw(true)
 if(!rescue)msg(lost?'上次取了'+'左中右'[wrong]+'笼，试试另一笼':'已撤回')
 log(n===1?'undo':'recover',{steps:n})
}
function animate(el,frames,ms,delay=0){
 const a=el.animate(frames,{duration:ms,delay,easing:'ease-in-out',fill:'both'})
 a.onfinish=()=>el.remove()
}
function fly(source,x,y,delay,served){
 if(!source||still())return
 const r=source.getBoundingClientRect(),m=main.getBoundingClientRect()
 const sx=(r.left+r.width/2-m.left)/zoom,sy=(r.top+r.height/2-m.top)/zoom
 const e=source.cloneNode(true);e.className='art dish fly'
 Object.assign(e.style,{left:sx-r.width/zoom/2+'px',top:sy-r.height/zoom/2+'px'})
 fx.append(e)
 const dx=x-sx,dy=y-sy
 animate(e,[{transform:'none'},{transform:`translate(${dx*.47-32}px,${dy*.5-105}px) rotate(-12deg) scale(.81)`,offset:.46},{transform:`translate(${dx}px,${dy}px) scale(${served?.26:.82})`,opacity:.1}],served?344:226,delay)
}
function celebrate(n){
 if(still()){msg(n+' 连出！');return}
 fx.querySelector('.pop')?.remove()
 const el=document.createElement('div')
 el.className='pop'+(n===3?' gold':'');el.textContent=n===3?'✦ 三连出！':'双连出！';fx.append(el)
 animate(el,[{opacity:0,scale:'.75'},{opacity:1,scale:'1.1',offset:.2},{opacity:1,scale:'1',offset:.75},{opacity:0,translate:'0 -20px'}],720,95)
 for(let j=0;j<n*4;j++){
  const dot=document.createElement('b'),angle=j*2.4
  dot.className='spark';dot.textContent='✦';dot.style.left='425px';dot.style.top='494px';fx.append(dot)
  animate(dot,[{opacity:0},{opacity:1,offset:.4},{opacity:0,transform:`translate(${200*Math.cos(angle)}px,${115*Math.sin(angle)}px) scale(.4)`}],560,150+12*j)
 }
}
function take(k){
 if(win||!state.s[k])return
 const prev=state,next=move(prev,k)
 if(!next){tone(-1);if(!rescue)msg('盘满了，只能取'+names[prev.q[prev.i]],true);return}
 const n=next.i-prev.i
 fly(stacks[k].querySelector('.meal.top'),n?720:388+prev.b.length*261,n?215:1420,0,n)
 let pool=prev.b.split('').map((a,j)=>({a,el:slots[j].firstChild}))
 for(let j=1;j<n;j++){
  const h=pool.findIndex(v=>v.a===prev.q[prev.i+j])
  fly(pool.splice(h,1)[0].el,720,215,105*j,true)
 }
 past.push(prev);state=next;tone(n)
 log(n?'serve':'store',{stack:k,food:prev.s[k][0],amount:n,hadChoice:prev.s.some(t=>t[0]===prev.q[prev.i])})
 const blocked=redraw(!!rescue)
 if(blocked)log('blocked')
 if(n>=2&&!rescue)celebrate(n)
 if(!still()){
  const top=stacks[k].querySelector('.tier:last-of-type')
  top?.animate([{translate:'0 11px'},{translate:'0 -5px'},{translate:'none'}],{duration:220})
  if(!n)slots[prev.b.length].firstChild.animate([{opacity:0},{opacity:1}],{delay:150,duration:80,fill:'backwards'})
  if(n)$('#count').animate([{color:'#0c8453',scale:'1.12'},{scale:'1'}],{duration:230,delay:250})
 }
 if(win){
  const amounts=past.map((v,j)=>(past[j+1]||state).i-v.i),triples=amounts.filter(v=>v===3).length
  log('win',{triples,best:Math.max(...amounts)})
  timer=setTimeout(()=>finish(triples),still()?240:n===3?900:n===2?810:490)
 }
}
function start(index=lv,resume=false){
 clean()
 if(modal.open)modal.close()
 for(let e of main.children)e.inert=false
 lv=index;level=levels[lv];cache.clear()
 $('#label').textContent=String(lv+1).padStart(2,'0')+' · '+level.title
 main.ariaLabel='巷口蒸笼铺 第'+(lv+1)+'关 '+level.title
 past=[];state={s:level.s.slice(),q:level.q,i:0,b:''}
 if(resume){
  for(const k of saves[lv]||[]){
   if(![0,1,2].includes(k))break
   const y=move(state,k)
   if(!y||y.i===y.q.length)break
   past.push(state);state=y
  }
 }
 redraw();log(past.length?'resume':'enter')
 if(!past.length&&lv===0){
  msg('先存虾饺和红薯，再取玉米试试三连',false,0)
  $('#msg').classList.add('lesson')
 }
}
function openCard(html){
 modal.innerHTML=html
 for(let e of main.querySelectorAll(':scope > :not(dialog)'))e.inert=true
 if(!modal.open)modal.show()
 modal.querySelector('.primary,button')?.focus({preventScroll:true})
}
function finish(triples){
 const count=done.length
 const next=[1,2,3,4,5].map(d=>(lv+d)%6).find(i=>!done.includes(i))
 const headline=next===undefined?'六关收工！':level.title+' · 完成'
 const choice=next===undefined?'回到早市选关':'下一关 · '+levels[next].title+'  →'
 openCard(`<small>巷口蒸笼铺　·　已通过 ${count} / 6</small>
 <div class="dishes">${[4,1,0].map(a=>art(a,150,128)).join('')}</div>
 <h2>${headline}</h2><p>送出 ${state.i} 份早点　·　三连出 ${triples} 次</p>
 <button class="primary" id="next">${choice}</button>
 <button id="again">再玩本关</button><button class="link returnData" id="send">查看试玩回执</button>
 ${next===undefined?'':'<button class="link" id="pick">自由选关</button>'}`)
 $('#next').onclick=()=>next===undefined?menu():start(next,true)
 $('#send').onclick=()=>showReceipt(()=>finish(triples))
 $('#again').onclick=()=>{log('again');start(lv)}
 if($('#pick'))$('#pick').onclick=menu
}
function menu(){
 const tiles=levels.map(({title},i)=>{
  const status=saves[i]?.length?'继续出餐':done.includes(i)?'已通过 ✓':'开张 ›'
  return `<button class="tile ${lv===i?'current':''}" data-level="${i}">${art([0,2,1,3,4,2][i],101,94)}<span>${title}<small>${status}</small></span><b>${i+1}</b></button>`
 }).join('')
 openCard(`<small>巷口蒸笼铺　·　首轮试玩</small><h2>早市六关 <em>${done.length}/6</em></h2>
 <div class="tiles">${tiles}</div>
 <p>点蒸笼取顶层，订单从左往右送。<br>绿框代表已暂存，小旗预告出餐份数。</p>
 <button class="primary" id="back">${win?'再玩本关':'继续 · '+level.title}</button>
 <button id="save" class="returnData">查看试玩回执</button><small class="privacy">操作记录保存在本机，由你选择是否分享</small>`)
 modal.querySelectorAll('[data-level]').forEach(el=>el.onclick=()=>start(+el.dataset.level,true))
 $('#back').onclick=()=>{
  if(win){start(lv);return}
  modal.close()
  for(let e of main.children)e.inert=false
 }
 $('#save').onclick=()=>showReceipt(menu)
}
function showReceipt(returnTo){
 openCard(`<h2>我的试玩回执</h2><p class="receiptHelp">复制后粘贴到微信，或直接截图回传。<br>汇总本机本轮记录，不含微信身份。</p>
 <textarea aria-label="试玩摘要" readonly id="receipt"></textarea>
 <button id="copy" class="primary">复制回执</button>
 <p class="receiptHelp" id="status">只复制文字，不会自动发送。</p>
 <button id="goBack">返回</button>`)
 const field=$('#receipt')
 field.value=receiptText(events,id)
 $('#copy').onclick=async()=>{
  let ok=false
  try{await navigator.clipboard.writeText(field.value);ok=true}catch{
   field.focus();field.select();field.setSelectionRange(0,field.value.length)
   try{ok=document.execCommand('copy')}catch{}
  }
  if($('#status'))$('#status').textContent=ok?'已复制，请回微信粘贴。':'可长按选中文字复制，或截屏回传。'
 }
 $('#goBack').onclick=returnTo
}
$('#menu').onclick=menu
$('#restart').onclick=()=>{log('retry');start()}
$('#undo').onclick=()=>back(1)
$('#hint').onclick=()=>{
 if(rescue){back(rescue);return}
 const p=solve(state);log('hint')
 if(p===null){offer(false);return}
 stacks[+p[0]].classList.add('suggest');msg('试试'+'左中右'[+p[0]]+'笼的'+names[state.s[+p[0]][0]])
}
function speaker(){ $('#sound').classList.toggle('muted',muted);$('#sound').ariaLabel=muted?'开启音效':'关闭音效'}
$('#sound').onclick=()=>{muted=!muted;if(muted)silence();else tone(1);speaker();log('sound')}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.open&&$('#back'))$('#back').click()})
speaker()
const requested=Number(location.hash.slice(1))-1
const firstOpen=levels.findIndex((_,i)=>!done.includes(i))
start(levels[requested]?requested:saves[last]?.length?last:Math.max(0,firstOpen),true)
