const levels=[
 {title:'开门迎客',q:'012321',s:['13','02','21']},
 {title:'多攒一份',q:'231040213',s:['313','102','240']},
 {title:'左右为难',q:'124310203',s:['102','123','304']},
 {title:'留个空位',q:'310231042',s:['232','143','010']},
 {title:'早餐高峰',q:'140320104213',s:['4213','0203','1041']},
 {title:'老板挑战',q:'234013410201',s:['2412','4130','0103']},
]
const cache=new Map()
function move(x,k){
 let {q,s,b,i}=x
 const a=s[k][0]
 if(!a||b.length===2&&a!==q[i])return null
 s=s.slice();s[k]=s[k].slice(1);b+=a
 while(i<q.length&&b.includes(q[i])){b=b.replace(q[i],'');i++}
 return {q,s,b,i}
}
function solve(x){
 if(x.i===x.q.length)return ''
 const id=x.s.join('/')+'|'+x.b
 if(cache.has(id))return cache.get(id)
 for(let k=0;k<3;k++){let y=move(x,k);if(!y)continue
 let p=solve(y);if(p!==null){cache.set(id,k+p);return k+p}}
 cache.set(id,null);return null
}
