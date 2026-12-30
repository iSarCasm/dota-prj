const hoverToggle=document.querySelector('#details-hover')
const hoverKey='lane-review.details-hover'
let hoveredWave=null

function expandInline(index){
 if(index===hoveredWave)return
 const previous=hoveredWave
 hoveredWave=index
 if(previous!==null)collapsed[lane].add(previous)
 if(index!==null)collapsed[lane].delete(index)

 // Keep the new wave under the pointer when the previous one shrinks.
 const selector='[data-i="'+index+'"]'
 const before=index===null?null:scroller.querySelector(selector).getBoundingClientRect()
 const selected=index??currentWave
 render(selected)
 showLead(selected)
 if(before&&previous!==null&&previous<index){
  const after=scroller.querySelector(selector).getBoundingClientRect()
  if(layout==='horizontal')scroller.scrollLeft+=after.left-before.left
  else scroller.scrollTop+=after.top-before.top
 }
}
function setHoverMode(enabled){
 hoverToggle.checked=enabled
 document.body.classList.toggle('hover-details',enabled)
 if(!enabled)return expandInline(null)
 hoveredWave=null
 worksheets.forEach((rows,i)=>collapsed[i]=new Set(rows.map(r=>r.i)))
 const index=Math.max(0,currentWave)
 render(index)
 showLead(index)
}
hoverToggle.onchange=()=>{
 setHoverMode(hoverToggle.checked)
 try{localStorage.setItem(hoverKey,hoverToggle.checked?'on':'off')}catch{}
}
window.addEventListener('pageshow',()=>{
 let enabled=false
 try{enabled=localStorage.getItem(hoverKey)==='on'}catch{}
 setHoverMode(enabled)
})
window.addEventListener('storage',e=>{
 if(e.key===hoverKey)setHoverMode(e.newValue==='on')
})
scroller.addEventListener('pointermove',e=>{
 if(!hoverToggle.checked||e.pointerType==='touch')return
 const row=e.target.closest('[data-i],[data-tip]')
 expandInline(row?Number(row.dataset.i??row.dataset.tip):null)
})
scroller.addEventListener('pointerleave',()=>expandInline(null))
scroller.addEventListener('click',e=>{
 if(hoverToggle.checked&&e.detail&&e.pointerType!=='touch'&&e.target.closest('[data-i]')){
  e.stopPropagation()
  e.preventDefault()
 }
},true)
