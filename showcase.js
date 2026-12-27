// Keep the editable rows static. Add the independent demo links outside <summary>
// so native keyboard disclosure still works and the Studio parser keeps its anchors.
;(() => {
  const list = document.getElementById('projects')
  if (!list) return
  const studio = location.protocol==='about:'
  if(!studio){
    const header=document.querySelector('body > header')
    const destinations=['projects','journal'].map(key=>[header?.querySelector('nav a[href="#'+key+'"]'),document.getElementById(key)])
    if(header&&destinations.every(([a,s])=>a&&s)){
      let frame=0,active
      const update=()=>{
        frame=0
        const marker=Math.max(0,header.getBoundingClientRect().bottom)+34
        const bottom=scrollY>0&&scrollY+innerHeight>=document.documentElement.scrollHeight-2
        const next=destinations.findLast(([a,section])=>section.getBoundingClientRect().top<=marker||bottom&&section.id==='journal'&&location.hash==='#journal')?.[0]
        if(next===active)return
        active?.removeAttribute('aria-current')
        active=next
        active?.setAttribute('aria-current','location')
      }
      const schedule=()=>{if(!frame)frame=requestAnimationFrame(update)}
      for(const evt of ['scroll','resize','pageshow','hashchange'])addEventListener(evt,schedule,{passive:true})
      if('ResizeObserver' in window)new ResizeObserver(schedule).observe(document.body)
      schedule()
    }
  }
  const sheets = !!window.setupWorkViews && typeof window.HTMLDialogElement?.prototype.showModal==='function'
  const rows = [...list.querySelectorAll(':scope > details[data-project]:not([hidden])')]
  const zh = () => document.documentElement.lang === 'zh'
  const str = (en, cn) => zh() ? cn : en
  const text = (tag, cls, en, cn) => {
    const el = document.createElement(tag)
    el.className = cls
    // The homepage language switch reads the data attributes as HTML.
    el.textContent = en
    el.dataset.en = el.innerHTML
    el.textContent = cn
    el.dataset.z = el.innerHTML
    el.textContent = str(en, cn)
    return el
  }
  const demos = {
    lift: ['#lab', 'Try elevator', '操作电梯'],
    parking: ['#parking', 'Try parking', '模拟停车'],
    finpulse: ['#finpulse-demo', 'Try monitor', '模拟监控']
  }
  const measure = []
  const selectMedia = new Map()
  // The source photos are also the full-size project evidence. Native lazy
  // loading alone can request all three before the visitor leaves the hero.
  const covers = new Map()
  const near = window.IntersectionObserver && new IntersectionObserver(entries=>{
    for (const entry of entries) if (entry.isIntersecting) loadCover(entry.target)
  },{rootMargin:'56px 0px'})
  function loadCover(cover) {
    const src=covers.get(cover)
    if (!src) return
    covers.delete(cover)
    near?.unobserve(cover)
    const img = new Image()
    img.alt = ''
    img.decoding = 'async'
    img.onload = () => cover.prepend(img)
    if(window.FelixMedia)FelixMedia.setImage(img,src,'(max-width: 510px) 25vw, (max-width: 890px) 26vw, min(20vw, 350px)')
    else img.src = src
  }
  function warmCovers() {
    for (const cover of covers.keys()) loadCover(cover)
  }
  for (const link of document.querySelectorAll('a[href="#projects"]')) {
    for (const type of ['pointerenter','focus','pointerdown']) link.addEventListener(type,warmCovers,{once:true})
  }
  function project(row, i) {
    const key = row.dataset.projectId || row.dataset.project
    const head = row.querySelector('summary')
    head.id = 'build-' + key
    const headline = head.querySelector('h3')
    const number = head.querySelector('.number')
    const contribution = row.querySelector(':scope > .contribution')
    if (contribution) head.append(contribution)
    const cover = document.createElement('span')
    cover.className = 'work-cover'
    cover.setAttribute('aria-hidden','true')
    const photo = row.querySelector('.project-media figure[data-cover] img')||row.querySelector('.project-media figure img')
    if(!photo) cover.classList.add('no-photo')
    cover.append(number)
    head.prepend(cover)
    if (photo) {
      covers.set(cover,photo.src)
      if (near) near.observe(cover)
      else loadCover(cover)
    }
    const actions = document.createElement('span')
    actions.className = 'work-actions'
    const more = document.createElement('span')
    more.className = 'work-more'
    more.append(text('span','closed','Project details','项目详情'),text('span','opened','Hide details','收起详情'))
    actions.append(more)
    head.append(actions)
    const order = String(i + 2)
    row.style.gridRow = order
    const demo = Object.hasOwn(demos,key) && demos[key]
    if (demo) {
      const [target,en,cn] = demo
      const link = text('a','work-launch',en,cn)
      link.href = target
      link.style.gridRow = order
      const slot = document.createElement('span')
      slot.className = 'work-slot'
      slot.setAttribute('aria-hidden','true')
      actions.prepend(slot)
      row.before(link)
      // The link and disclosure share a grid row. Only the vertical offset
      // varies with line wrapping, zoom, font loading and language changes.
      const position = () => {
        const top = slot.getBoundingClientRect().top - row.getBoundingClientRect().top
        link.style.marginTop = Math.round(top) + 'px'
      }
      measure.push(position)
      if (window.ResizeObserver) new ResizeObserver(position).observe(head)
    }
    const end = text('button','work-close','Back to '+number.textContent+'  ↑','返回项目 '+number.textContent+'  ↑')
    end.type = 'button'
    end.onclick = () => {
      row.open = false
      head.focus({preventScroll:true})
      head.scrollIntoView({block:'start',behavior:'instant'})
    }
    row.append(end)
    row.addEventListener('toggle', () => {
      if (!row.open) row.querySelectorAll('video').forEach(v=>v.pause())
      if (!row.open && !studio && !sheets) {
        const hash=location.hash
        const target = destinations.has(hash) && document.querySelector(destinations.get(hash))
        if (target && row.contains(target)) history.replaceState(null,'','#projects')
      }
    })
    headline.id = 'work-title-' + key
  }
  list.classList.add('showcase')
  rows.forEach(project)
  if (!rows.length) list.append(text('p','work-empty','No projects on display yet.','暂时没有展示的作品。'))
  const layout = () => measure.forEach(fn=>fn())
  layout()
  window.addEventListener('resize',layout)
  document.fonts?.ready.then(layout)

  // A moving selection behind real pressed buttons. Arrow keys stay in the group.
  function indicator(group) {
    group.classList.add('slide-select')
    function paint() {
      const button = group.querySelector(':scope > button[aria-pressed="true"]')
      if (!button || !button.offsetWidth) return
      group.style.setProperty('--left',button.offsetLeft+'px')
      group.style.setProperty('--top',button.offsetTop+'px')
      group.style.setProperty('--w',button.offsetWidth+'px')
      group.style.setProperty('--h',button.offsetHeight+'px')
    }
    group.addEventListener('click',paint)
    group.addEventListener('keydown',event=>{
      const keys = ['ArrowRight','ArrowLeft','Home','End']
      if (!keys.includes(event.key)) return
      const buttons = [...group.querySelectorAll(':scope > button:not([hidden])')]
      const i = buttons.indexOf(event.target)
      if (i < 0) return
      event.preventDefault()
      const j = event.key==='Home' ? 0 : event.key==='End' ? buttons.length-1 :
        (i+(event.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length
      buttons[j].focus({preventScroll:true})
      buttons[j].click()
    })
    if (window.ResizeObserver) {
      const resize = new ResizeObserver(paint)
      resize.observe(group)
      for (const b of group.querySelectorAll('button')) resize.observe(b)
    }
    group.closest('details')?.addEventListener('toggle',paint)
    measure.push(paint)
    paint()
  }
  // Use each uploaded caption so reordering or adding media needs no JS updates.
  for (const row of rows) {
    if (sheets||row.querySelector('.ym-menu')) continue
    const gallery = row.querySelector('.project-media')
    const figures = [...row.querySelectorAll('figure[data-media]')]
    if (!gallery || !figures.length) continue
    gallery.classList.add('build-gallery')
    if (figures.length===1 || gallery.querySelector('video')) continue
    const controls = document.createElement('div')
    controls.className = 'build-picker'
    controls.setAttribute('role','group')
    controls.setAttribute('aria-labelledby','work-title-'+row.dataset.projectId)
    const choices = figures.map((fig,i)=>{
      const cap = fig.querySelector('.media-caption')
      const label = document.createElement('button')
      label.type = 'button'
      const short = value => value.split(' · ')[0].trim()
      const plain = encoded => {
        const literal = document.createElement('textarea')
        literal.innerHTML = encoded
        return short(literal.value)
      }
      const en = fig.dataset.shortEn || plain(cap.dataset.en || cap.innerHTML) || 'Image '+(i+1)
      const cn = fig.dataset.shortZh || plain(cap.dataset.z||'') || '图片 '+(i+1)
      label.append(text('span','',en,cn))
      label.onclick=()=>select(i)
      controls.append(label)
      return label
    })
    function select(index){
      figures.forEach((fig,i)=>{
        fig.hidden = i!==index
        choices[i].setAttribute('aria-pressed',String(i===index))
      })
    }
    gallery.before(controls)
    selectMedia.set(row,i=>choices[i].click())
    gallery.setAttribute('aria-live','polite')
    select(0)
  }
  for (const group of list.querySelectorAll('.build-picker, .fp-versions, .fp-tabs, .ym-switch')) indicator(group)
  const monitor = document.getElementById('yu-monitor')
  // A cached pre-template homepage still owns its FinPulse media menu.
  if (!sheets&&monitor?.querySelector('.ym-menu')) {
    const options = monitor.querySelectorAll('.ym-menu > button')
    selectMedia.set(monitor,i=>{
      options[i]?.click()
      layout()
    })
  }

  // Full-size originals still work as ordinary links without JavaScript.
  // Return to the photo that was actually viewed, including across versions.
  function openPhoto(row, clicked) {
    const scope = clicked.closest('.pv-visual')||row
    const figures = [...scope.querySelectorAll('figure[data-media]')]
    const pictures = figures.filter(f=>f.querySelector('a img'))
    let index = pictures.indexOf(clicked)
    if (index<0) return
    if(window.FelixMedia){
      const items=pictures.map(f=>{
        const img=f.querySelector('img')
        return {src:img.src,caption:f.querySelector('.media-caption')?.textContent||img.alt,tag:f.querySelector('.fp-mark')?.textContent}
      })
      FelixMedia.open({items,index,label:row.querySelector('h3').textContent,trigger:clicked.querySelector('img'),onClose:i=>{
        const f=pictures[i]
        selectMedia.get(scope)?.(figures.indexOf(f))
        f.querySelector('a').focus({preventScroll:true})
        f.scrollIntoView({behavior:'instant',block:'nearest'})
      }})
      return
    }
    // Studio has a sandboxed, script-free copy of the media links.
    const light = document.createElement('dialog')
    light.className = 'work-zoom'
    light.setAttribute('aria-label',str('Project photos','项目图片'))
    light.innerHTML = '<div class="zoom-tools"><button class="prev">←</button><span></span><button class="next">→</button><a target="_blank" rel="noopener"></a><button class="exit">×</button></div><img><p aria-live="polite"></p>'
    const get = selector => light.querySelector(selector)
    get('.prev').setAttribute('aria-label',str('Previous photo','上一张'))
    get('.next').setAttribute('aria-label',str('Next photo','下一张'))
    get('.exit').setAttribute('aria-label',str('Close photos','关闭图片'))
    get('a').textContent = str('Original ↗','原图 ↗')
    get('a').hidden = studio
    get('.prev').disabled = get('.next').disabled = pictures.length<2
    const img = get('img')
    function show(delta) {
      index = (index+delta+pictures.length)%pictures.length
      const fig = pictures[index]
      const original = fig.querySelector('img')
      const source = fig.querySelector('.fp-mark')
      const desc = fig.querySelector('.media-caption')
      img.src = get('a').href = original.src
      get('span').textContent = (index+1)+' / '+pictures.length
      get('p').textContent = img.alt = (source?source.textContent+' · ':'')+(desc?.textContent||original.alt)
    }
    light.onclick = e=>{if(e.target===light)light.close()}
    get('.exit').onclick = ()=>light.close()
    get('.prev').onclick = ()=>show(-1)
    get('.next').onclick = ()=>show(1)
    light.onkeydown = e=>{
      if (e.key==='ArrowLeft') show(-1)
      if (e.key==='ArrowRight') show(1)
    }
    let start
    img.ontouchstart = e=>{start=e.touches.length===1?e.touches[0]:null}
    img.ontouchcancel = ()=>{start=null}
    img.ontouchend = e=>{
      if (!start||e.touches.length) return
      const x=e.changedTouches[0].clientX-start.clientX, y=e.changedTouches[0].clientY-start.clientY
      start=null
      if (Math.abs(x)>45 && Math.abs(x)>1.6*Math.abs(y)) show(x>0?-1:1)
    }
    light.onclose = ()=>{
      light.remove()
      const current = pictures[index]
      selectMedia.get(scope)?.(figures.indexOf(current))
      current.querySelector('a').focus({preventScroll:true})
      current.scrollIntoView({behavior:'instant',block:'nearest'})
    }
    const before = clicked.querySelector('img').getBoundingClientRect()
    document.body.append(light)
    show(0)
    light.showModal()
    get('.exit').focus({preventScroll:true})
    if (matchMedia('(prefers-reduced-motion: no-preference)').matches && img.animate) {
      const after = img.getBoundingClientRect()
      const dx = before.left+before.width/2-after.left-after.width/2
      const dy = before.top+before.height/2-after.top-after.height/2
      const scale = Math.min(1,before.width/after.width,before.height/after.height)
      img.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')',opacity:.5},{transform:'none',opacity:1}],{duration:230,easing:'ease-out'})
    }
  }
  list.addEventListener('click',event=>{
    const link = event.target.closest('figure[data-media] a')
    if (!link?.querySelector('img') || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    openPhoto(link.closest('details[data-project]'),link.closest('figure'))
  })

  // A sample exists only at a drawn point, even if the old chart joined the gap.
  const probe = document.getElementById('probeTime')
  function inspectSample() {
    if (!probe) return
    const t = Number(probe.value), x = 10 + t*4
    const plot = probe.closest('.ym-plot')
    const point = plot.querySelector('circle[cx="'+x+'"]')
    const mark = plot.querySelector('#probeMark')
    mark.setAttribute('transform','translate('+x+' 0)')
    const dot = mark.querySelector('circle')
    dot.style.display = point ? '' : 'none'
    if (point) dot.setAttribute('cy',point.getAttribute('cy'))
    const gap = t>50 && t<100
    const state = point ? str('Recorded sample','有采样点') :
      gap ? str('No reading','没有读数') : str('Between samples','两次采样之间')
    const value = t+' s · '+state
    document.getElementById('probeReading').textContent = value
    probe.setAttribute('aria-valuetext',value)
  }
  probe?.addEventListener('input',inspectSample)
  inspectSample()
  document.getElementById('lang').addEventListener('click',()=>{layout();inspectSample()})

  // Public résumé links predate the demo controls. Keep them useful on arrival,
  // on Back / Forward, and on a repeated click after closing the same project.
  const destinations = new Map([
    ['#lab','#lab'],['#lift','#lab'],['#parking','#lot'],['#lot','#lot'],
    ['#dashboard','#tb'],['#yu-monitor','#yu-monitor .ym-viewer'],
    ['#finpulse','#yu-monitor .ym-viewer'],['#finpulse-demo','#yu-monitor .ym-case']
  ])
  for (const row of rows) {
    const id = '#'+row.querySelector('summary').id
    destinations.set(id,id)
  }
  const liftTitle = document.querySelector('#lab figcaption > span')
  if (liftTitle) {
    const link = text('a','build-link','Explore this elevator →','了解这个项目 →')
    link.href='#build-lift'
    liftTitle.replaceWith(link)
  }
  const lotLinks = document.createElement('div')
  lotLinks.className = 'model-links'
  for (const [target,en,cn] of [['#build-parking','View prototype ↑','查看实物 ↑'],['#dashboard','Dashboard ↓','模拟仪表盘 ↓']]) {
    const link = text('a','build-link',en,cn)
    link.href=target
    lotLinks.append(link)
  }
  document.getElementById('tb')?.before(lotLinks)
  if (monitor) {
    const back = text('a','build-link','View screenshots ↑','查看界面截图 ↑')
    back.href='#finpulse'
    monitor.querySelector('.ym-case')?.append(back)
  }
  if (sheets) {
    document.addEventListener('DOMContentLoaded',()=>window.setupWorkViews({list,rows,layout,text,str,studio,models:demos,selectMedia}),{once:true})
    return
  }
  function reveal(hash) {
    const target = destinations.has(hash) && document.querySelector(destinations.get(hash))
    if (!target) return
    const row = target.closest('details[data-project]')
    if (row) row.open = true
    if (target.tagName!=='SUMMARY') target.tabIndex = -1
    const first = target.querySelector('.key:enabled,.pick:enabled,.fp-toggle,.fp-tabs button,.ym-menu button,#tbMode:enabled')
    ;(first||target).focus({preventScroll:true})
    target.scrollIntoView({behavior:'instant',block:'start'})
    layout()
  }
  document.addEventListener('click',event=>{
    const link = event.target.closest('a[href^="#"]')
    if (!link || !destinations.has(link.hash) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (studio || location.hash===link.hash) {
      event.preventDefault()
      reveal(link.hash)
    }
  })
  window.addEventListener('hashchange',()=>reveal(location.hash))
  if (!studio) {
    reveal(location.hash)
    // On reload the browser can restore the old scroll position after load,
    // even though a previously expanded row above this one has closed.
    const initial = location.hash
    if (destinations.has(initial)) {
      const pending = new AbortController()
      const done = ()=>pending.abort()
      const options = {once:true,signal:pending.signal}
      // Native fragment handling can focus the BODY for #parking and #lift,
      // which are aliases for controls elsewhere. Yield immediately to input.
      const align = ()=>{
        if (!pending.signal.aborted && location.hash===initial) reveal(initial)
      }
      for (const name of ['wheel','pointerdown','keydown','touchstart','pagehide'])
        window.addEventListener(name,done,{...options,passive:true})
      window.addEventListener('load',align,options)
      window.addEventListener('pageshow',event=>{
        if (event.persisted) return done()
        requestAnimationFrame(()=>{align();done()})
      },options)
    }
  }
})()
