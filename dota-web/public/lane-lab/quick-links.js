;(()=>{
 const root=new URL('.',document.currentScript.src)
 const host=document.createElement('lane-links')
 document.body.prepend(host)
 const shadow=host.attachShadow({mode:'open'})
 shadow.innerHTML=`<style>
 :host{display:block;background:#0d182b;color:#aabbd4;font:13px system-ui;border-bottom:1px solid #263650}
 nav{max-width:1680px;margin:auto;display:flex;align-items:center;padding:0 3%;gap:16px}
 a{color:#d9e6fc;text-decoration:none;padding:11px 0;font-weight:600}
 a:first-child{margin-right:auto}a:hover,a[aria-current]{color:#73e3c2}
 small{letter-spacing:1px;text-transform:uppercase}
 </style><nav aria-label="Lane review"><a href="${root}index.html">⌂ Home</a><small>Latest</small>
 <a href="${root}timeline-compact-plain/index.html#timeline-navy">Vertical</a>
 <a href="${root}timeline-horizontal/index.html#timeline-navy">Horizontal</a></nav>`
 for(const link of shadow.querySelectorAll('a')){
  if(link.pathname===location.pathname)link.setAttribute('aria-current','page')
 }
})()
