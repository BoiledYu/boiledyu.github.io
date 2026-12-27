// Public route names remain independent of Studio titles, media order and row numbers.
;(()=>{
  const paths=Object.freeze({lift:'elevator.html',parking:'parking.html',finpulse:'finpulse.html'})
  const zh=()=>document.documentElement.lang==='zh'
  const href=id=>Object.hasOwn(paths,id)?paths[id]+(zh()?'?lang=zh':''):''
  window.FelixCases=Object.freeze({href,paths})
  if(!document.getElementById('projects'))return
  document.addEventListener('DOMContentLoaded',()=>{
    // The shared project sheet owns the cover and includes the case link inside.
    if (window.setupWorkViews && typeof window.HTMLDialogElement?.prototype.showModal==='function') return
    const rows=document.querySelectorAll('#projects.showcase > details[data-project-id]')
    const tasks=[]
    for(const row of rows){
      const key=row.dataset.projectId
      const title=row.querySelector('summary h3')
      const cover=row.querySelector('summary .work-cover')
      if(!href(key)||!cover||!title)continue
      const link=document.createElement('a')
      link.className='case-cover'
      link.style.gridRow=row.style.gridRow
      const badge=document.createElement('span')
      link.append(badge)
      // The photo link is outside the disclosure button and the editable row.
      const demo=row.previousElementSibling
      ;(demo?.matches('.work-launch')?demo:row).before(link)
      const details=document.createElement('a')
      details.className='case-detail'
      row.querySelector('.detail .inset')?.append(details)
      const align=()=>{
        const r=cover.getBoundingClientRect(),parent=row.getBoundingClientRect()
        link.style.marginTop=(r.top-parent.top)+'px'
        link.style.marginLeft=(r.left-parent.left)+'px'
        link.style.width=r.width+'px'
        link.style.height=r.height+'px'
        badge.textContent=(zh()?'项目案例':r.width<124?'Case':'Case study')+' ↗'
      }
      const sync=()=>{
        details.href=link.href=href(key)
        details.textContent=zh()?'阅读完整案例 ↗':'Read case study ↗'
        link.setAttribute('aria-label',(zh()?'项目案例 · ':'Case study · ')+title.textContent.trim())
        align()
      }
      tasks.push(sync)
      if(window.ResizeObserver){
        const measure=new ResizeObserver(align)
        measure.observe(row.querySelector('summary'))
        measure.observe(cover)
      }
      sync()
    }
    const refresh=()=>tasks.forEach(fn=>fn())
    window.addEventListener('resize',refresh)
    document.fonts?.ready.then(refresh)
    document.getElementById('lang').addEventListener('click',refresh)
  },{once:true})
})()
