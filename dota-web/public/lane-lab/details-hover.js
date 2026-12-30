const hoverToggle=document.querySelector('#details-hover')
const hoverKey='lane-review.details-hover'
function setHoverMode(enabled){
 hoverToggle.checked=enabled
 document.body.classList.toggle('hover-details',enabled)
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
