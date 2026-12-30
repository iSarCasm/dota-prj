const hoverToggle=document.querySelector('#details-hover')
const preview=document.createElement('div')
preview.id='wave-preview'
preview.hidden=true
document.body.append(preview)
const hoverKey='lane-review.details-hover'
let previewWave=null
function dismissPreview(){
 preview.hidden=true
 previewWave=null
}
function setHoverMode(enabled){
 hoverToggle.checked=enabled
 document.body.classList.toggle('hover-details',enabled)
 dismissPreview()
 if(enabled){
  worksheets.forEach((rows,i)=>collapsed[i]=new Set(rows.map(r=>r.i)))
  const index=Math.max(0,currentWave)
  render(index)
  showLead(index)
 }
}
function restoreHover(){
 try{setHoverMode(localStorage.getItem(hoverKey)==='on')}catch{}
}
hoverToggle.onchange=()=>{
 setHoverMode(hoverToggle.checked)
 try{localStorage.setItem(hoverKey,hoverToggle.checked?'on':'off')}catch{}
}
window.addEventListener('pageshow',restoreHover)
window.addEventListener('storage',e=>{
 if(e.key===hoverKey)setHoverMode(e.newValue==='on')
})
function previewDetails(e){
 if(!hoverToggle.checked||e.pointerType==='touch')return
 const target=e.target.closest('[data-i]')
 if(!target)return dismissPreview()
 if(target===previewWave)return
 previewWave=target
 const r=worksheets[lane][Number(target.dataset.i)]
 const teams=r.teams.map((team,j)=>`<section>
  <div class="gains"><strong class="${j?'direText':'r'}">${j?'Dire':'Radiant'}</strong>${rawGains(team)}</div>
  ${team.heroes.map((_,k)=>heroLine(team,k,true)).join('')}
 </section>`).join('')
 preview.innerHTML=`<strong>${r.start} – ${r.end}</strong>${teams}
 <small>${r.time} · ${r.text}</small><div class="advice">◆ ${r.tip||laneHints[r.type]}</div>`
 preview.hidden=false
 const rect=target.getBoundingClientRect()
 const w=preview.offsetWidth,h=preview.offsetHeight
 const horizontal=target.matches('article')
 const left=horizontal?rect.right+w+10<=innerWidth?rect.right+8:rect.left-w-8:
  e.clientX<innerWidth/2?innerWidth-w-16:16
 const top=horizontal?rect.top:rect.bottom+h+10<=innerHeight?rect.bottom+6:rect.top-h-6
 preview.style.left=Math.max(6,Math.min(left,innerWidth-w-6))+'px'
 preview.style.top=Math.max(6,Math.min(top,innerHeight-h-6))+'px'
}
scroller.addEventListener('pointermove',previewDetails)
scroller.addEventListener('pointerleave',dismissPreview)
scroller.addEventListener('click',e=>{
 if(hoverToggle.checked&&e.detail&&e.pointerType!=='touch'&&e.target.closest('[data-i]')){
  e.stopPropagation()
  e.preventDefault()
 }
},true)
window.addEventListener('scroll',dismissPreview,true)
window.addEventListener('resize',dismissPreview)
document.addEventListener('keydown',dismissPreview)
