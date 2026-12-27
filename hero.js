// Two independent layers: a sampled copy of the lettering and a spring around
// the original elevator-driven SVG. The DOM remains the source of both labels.
(() => {
  const title = document.querySelector('.name h1')
  if (!title) return
  const home = title.querySelector('.sun-home')
  const button = home.querySelector('button')
  button.dataset.enAria ||= button.getAttribute('aria-label')
  const tip = document.querySelector('.strip .play-hint')
  if (tip) tip.dataset.en ||= tip.textContent
  const words = [title.firstElementChild, home.previousElementSibling]
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const canvas = document.createElement('canvas')
  canvas.className = 'wake'
  canvas.setAttribute('aria-hidden', 'true')
  title.append(canvas)
  const surface = canvas.getContext('2d')
  // Leave the original heading visible if drawing the binary mask isn't supported.
  const ctx = surface && typeof surface.roundRect === 'function' ? surface : null
  const pad = 10
  let digits, lineStep

  // Two reusable glyphs. A condensed zero and a flagged one stay distinct
  // even when the browser's monospace font has no usable small sizes.
  function makeDigits(color) {
    return [0,1].map(bit => {
      const glyph = document.createElement('canvas')
      glyph.width = Math.ceil(step*4)
      glyph.height = Math.ceil(lineStep*4)
      const g = glyph.getContext('2d')
      g.scale(glyph.width/100,glyph.height/100)
      g.fillStyle=color
      g.beginPath()
      if (bit) {
        g.moveTo(13,24)
        g.lineTo(43,6)
        g.lineTo(70,6)
        g.lineTo(70,75)
        g.lineTo(91,75)
        g.lineTo(91,94)
        g.lineTo(10,94)
        g.lineTo(10,75)
        g.lineTo(37,75)
        g.lineTo(37,32)
        g.lineTo(13,45)
        g.closePath()
      } else {
        g.roundRect(6,5,88,90,25)
        g.roundRect(37,23,26,54,11)
      }
      g.fill('evenodd')
      return glyph
    })
  }
  let points, step, radius, wakeFrame, previous

  // Sample the two actual fonts independently. A zero-width inline box gives
  // the rendered baseline, including the larger second line of Chinese.
  function sample() {
    const rect = title.getBoundingClientRect()
    const scale = Math.max(2,Math.min(devicePixelRatio || 1,3))
    const w = Math.ceil(rect.width + 2*pad), h = Math.ceil(rect.height + 2*pad)
    canvas.width = Math.ceil(w*scale)
    canvas.height = Math.ceil(h*scale)
    ctx.setTransform(scale,0,0,scale,0,0)
    const mask = document.createElement('canvas')
    mask.width = w
    mask.height = h
    const ink = mask.getContext('2d')
    const chinese = document.documentElement.lang === 'zh'
    const size = parseFloat(getComputedStyle(title).fontSize)
    step = chinese ? Math.max(2.75,size/24) : Math.max(4.15,size/33)
    lineStep = step*(chinese ? 1.23 : 1.32)
    digits = makeDigits(getComputedStyle(title).color)
    radius = Math.min(86,Math.max(31,rect.height*(chinese ? .19 : .225)))
    for (const word of words) {
      const style = getComputedStyle(word)
      const text = word.textContent.toUpperCase()
      const line = word.getBoundingClientRect()
      const mark = document.createElement('i')
      mark.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'
      word.append(mark)
      const baseline = mark.getBoundingClientRect().top
      mark.remove()
      ink.save()
      ink.font = style.fontWeight+' '+style.fontSize+' '+style.fontFamily
      ink.letterSpacing = style.letterSpacing
      ink.translate(line.left-rect.left+pad,baseline-rect.top+pad)
      ink.scale(line.width/ink.measureText(text).width,1)
      // Inset the letter shapes so neighboring strokes stay distinct on the grid.
      for (let i=0; i<text.length; i++) {
        const left = ink.measureText(text.slice(0,i)).width
        const advance = ink.measureText(text[i]).width
        const inset = chinese ? .012 : .034
        const ascent = ink.measureText(text[i]).actualBoundingBoxAscent
        ink.save()
        ink.translate(left + advance*inset,-ascent*(chinese ? 0 : .022))
        ink.scale(1-2*inset,chinese ? 1 : .956)
        ink.fillText(text[i],0,0)
        ink.restore()
      }
      ink.restore()
    }
    const alpha = ink.getImageData(0,0,w,h).data
    // Repeat the actual bilingual heading's UTF-8 bits in reading order.
    const bytes = new TextEncoder().encode(words.map(w=>w.textContent).join(chinese?'':' '))
    const dots = []
    for (let y=pad+lineStep/2; y<h-pad+lineStep/2; y+=lineStep) {
      for (let x=pad+step/2; x<w-pad+step/2; x+=step) {
        let cover = 0
        for (const dy of [-.25,.25]) for (const dx of [-.25,.25]) {
          cover += alpha[4*(Math.floor(x+step*dx)+w*Math.floor(y+lineStep*dy))+3]
        }
        if (cover < 435) continue
        const i=dots.length
        const bit=(bytes[(i>>3)%bytes.length] >> (7-i%8)) & 1
        dots.push({x,y,bit,opacity:Math.min(1,cover/580),r:step*(chinese ? .475 : .465)*Math.sqrt(cover/1020),
          phase:x*.043+y*.068+Math.random()*.65, heat:0, vx:0, vy:0})
      }
    }
    points = dots
    if (dots.length) draw(performance.now())
  }

  // Stamp the entire swept segment, including between widely spaced events.
  function disturb(e) {
    if (!ctx || reduce.matches || !e.isPrimary || drag) return
    if (e.target.closest('.sun-home,.holding-fish')) return leave(e)
    const over = words.some(word => {
      const r = word.getBoundingClientRect()
      return e.clientX>=r.left-3 && e.clientX<=r.right+3 && e.clientY>=r.top-3 && e.clientY<=r.bottom+3
    })
    if (!over) return leave(e)
    if (!points) sample()
    if (!points.length) return
    stamp(e)
  }

  function stamp(e) {
    const box = canvas.getBoundingClientRect()
    const x=e.clientX-box.left, y=e.clientY-box.top
    const now=performance.now()
    const old = previous && now-previous.t<140 ? previous : {x,y}
    previous={x,y,t:now}
    wake(old,x,y,now)
  }

  // The mouse and the sun paint into the same field, with separate paths.
  function wake(old,x,y,now) {
    title.classList.add('wake-ready','dotted')
    const dx=x-old.x, dy=y-old.y, len=dx*dx+dy*dy
    const push=step*1.5/Math.sqrt(len+16)
    for (const dot of points) {
      const u = len ? Math.min(1,Math.max(0,((dot.x-old.x)*dx+(dot.y-old.y)*dy)/len)) : 0
      const ax=dot.x-old.x-dx*u, ay=dot.y-old.y-dy*u
      const falloff=1-(ax*ax+ay*ay)/(radius*radius)
      if (falloff<=0) continue
      const power=falloff*falloff
      if (power < dot.heat*.88) continue
      dot.heat=power
      dot.vx=power*(ax*.48+dx*push)
      dot.vy=power*(ay*.48+dy*push)
    }
    if (!wakeFrame) {
      lastDraw=now
      wakeFrame=requestAnimationFrame(draw)
    }
  }

  let lastDraw=0
  function draw(time) {
    wakeFrame=0
    const dt=Math.max(0,Math.min(40,time-lastDraw))
    lastDraw=time
    const damping=Math.exp(-dt/215)
    let alive=false
    ctx.clearRect(0,0,canvas.width,canvas.height)
    for (const d of points) {
      const a=d.heat
      let x=d.x, y=d.y, bit=d.bit
      if (a>.016) {
        alive=true
        d.heat*=damping
        d.vx*=damping
        d.vy*=damping
        const wave=time*.012+d.phase
        x+=d.vx+a*step*1.24*Math.sin(wave)
        y+=d.vy+a*step*.81*Math.cos(wave)
        if (a>.22 && Math.sin(wave*1.8)>0) bit=1-bit
      }
      ctx.globalAlpha=d.opacity*(a>.016 ? 1-.30*a : 1)
      ctx.drawImage(digits[bit],x-step/2,y-lineStep/2,step,lineStep)
    }
    ctx.globalAlpha=1
    if (alive) wakeFrame=requestAnimationFrame(draw)
    else if (!previous) title.classList.remove('dotted')
  }

  function leave(e) {
    if (!previous) return
    // A fast sweep can jump from the middle of the word straight outside.
    // Complete that segment, then let the last moving dots finish naturally.
    if ((e?.type==='pointerleave' || e?.type==='pointermove') &&
        performance.now()-previous.t<140) stamp(e)
    previous=null
    if (!wakeFrame) title.classList.remove('dotted')
  }
  title.addEventListener('pointermove',disturb)
  title.addEventListener('pointerdown',e=>{
    if (e.target.closest('.fish-key')) return leave()
    disturb(e)
  })
  title.addEventListener('pointerleave',leave)
  title.addEventListener('pointercancel',leave)
  title.addEventListener('pointerup',e=>{if (e.pointerType!=='mouse') leave(e)})

  // Anchor stays in layout. Capture follows a moving button even outside h1.
  const star=button.querySelector('.star')
  // The elevator rotates the SVG. Keep the moon's cutout and glint in the same frame.
  const face=document.createElement('span')
  face.className='sun-face'
  face.style.cssText='position:absolute;inset:0;line-height:0;pointer-events:none'
  star.replaceWith(face)
  face.append(star)
  const rayAngle=Math.PI/star.children.length
  let drag=null, flight=0, x=0, y=0, lastHit=null

  // Test the swept star against the original ink, not the heading's bounding
  // box or the moving particles. The six SVG bars form twelve rotating rays.
  function sunContact(dx,dy) {
    if (!ctx || reduce.matches || (!dx && !dy)) return
    if (!points) sample()
    const m=star.getScreenCTM()
    if (!m) return
    const box=canvas.getBoundingClientRect()
    const cx=m.e-box.left, cy=m.f-box.top
    const scale=Math.hypot(m.a,m.b)
    const angle=Math.atan2(m.b,m.a)
    const reach=49*scale, halfWidth=7*scale
    const distance=Math.hypot(dx,dy)
    const frontX=cx+reach*dx/distance, frontY=cy+reach*dy/distance
    let hit=null, best=Infinity
    for (const dot of points) {
      // Closest approach along this frame's movement catches fast flicks.
      const rx=dot.x-cx, ry=dot.y-cy
      const back=Math.min(1,Math.max(0,-(rx*dx+ry*dy)/(distance*distance)))
      const ax=rx+back*dx, ay=ry+back*dy
      if (ax*ax+ay*ay > (reach+dot.r+scale)**2) continue
      const theta=Math.atan2(ay,ax)-angle
      const offset=theta-Math.round(theta/rayAngle)*rayAngle
      const r=Math.hypot(ax,ay)
      if (r*Math.cos(offset)>reach+dot.r || r*Math.abs(Math.sin(offset))>halfWidth+dot.r) continue
      const score=(dot.x-frontX)**2+(dot.y-frontY)**2
      if (score<best) { best=score; hit=dot }
    }
    if (hit) {
      const from=lastHit && Math.hypot(hit.x-lastHit.x,hit.y-lastHit.y)<distance+radius ? lastHit : hit
      wake(from,hit.x,hit.y,performance.now())
    }
    lastHit=hit
  }
  function place(left,top,turn=0) {
    const dx=left-x, dy=top-y
    x=left; y=top
    button.style.transform='translate('+x+'px,'+y+'px) rotate('+turn+'deg)'
    sunContact(dx,dy)
  }
  function park() {
    cancelAnimationFrame(flight)
    flight=0
    const id=drag?.id
    drag=null
    if (id!=null && button.hasPointerCapture(id)) button.releasePointerCapture(id)
    home.classList.remove('moving','pulling')
    home.style.removeProperty('--pull')
    home.style.removeProperty('--angle')
    button.style.removeProperty('transform')
    x=y=0
    lastHit=null
  }
  function launch(tap=false) {
    cancelAnimationFrame(flight)
    drag=null
    home.classList.remove('pulling')
    if (reduce.matches) return park()
    home.classList.add('moving')
    const size=home.offsetWidth
    const startX=x, startY=y
    // Double the initial velocity, easing off near viewport edges. The
    // first peak travels about 0.67 times the pull per unit of boost.
    const r=home.getBoundingClientRect()
    const pullX=tap ? size*.22 : startX, pullY=tap ? size*.95 : startY
    const margin=size*.21+3
    const roomX=(pullX>0 ? r.left : document.documentElement.clientWidth-r.right)-margin
    const roomY=(pullY>0 ? r.top : innerHeight-r.bottom)-margin
    const boost=Math.max(1,Math.min(2,
      pullX ? roomX/(.67*Math.abs(pullX)) : 2,
      pullY ? roomY/(.67*Math.abs(pullY)) : 2))
    // Compensate for the initial velocity contributed by exponential decay.
    const impulse=tap ? boost : .95*boost+(boost-1)*5.6/17
    const speedX=-pullX*impulse, speedY=-pullY*impulse
    const start=performance.now()
    // Closed form damped spring keeps the same trajectory at any frame rate.
    // Decay rotation back to 0 so the dark-mode crescent settles upright without snapping in park().
    function stepFlight(now) {
      const t=(now-start)/1000
      if (t>=1.08) return park()
      const fall=Math.exp(-5.6*t), c=Math.cos(17*t), s=Math.sin(17*t)
      const spin=(tap ? 55 : (startX<0 ? 110 : -110))
      place(fall*(startX*c+speedX*s),fall*(startY*c+speedY*s),spin*fall*s)
      flight=requestAnimationFrame(stepFlight)
    }
    flight=requestAnimationFrame(stepFlight)
  }
  button.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0 || drag || reduce.matches) return
    leave()
    cancelAnimationFrame(flight)
    const r=home.getBoundingClientRect()
    drag={id:e.pointerId,left:e.clientX-x,top:e.clientY-y,r,moved:false}
    button.setPointerCapture(e.pointerId)
    home.classList.add('moving')
  })
  button.addEventListener('pointermove',e=>{
    if (drag?.id!==e.pointerId) return
    const {left,top,r}=drag
    const dx=e.clientX-left, dy=e.clientY-top, dist=Math.hypot(dx,dy)
    if (!drag.moved && dist<4) return
    drag.moved=true
    const limit=Math.min(190,r.width*1.55)
    const stretch=limit*Math.tanh(dist/limit)/(dist||1)
    // Leave room for both the pull and the first overshoot on narrow screens.
    const right=document.documentElement.clientWidth-r.right-5
    const leftRoom=r.left-5
    const shift=Math.min(right,leftRoom*1.28,Math.max(-leftRoom,-right*1.28,dx*stretch))
    place(shift,dy*stretch)
    home.classList.add('pulling')
    home.style.setProperty('--pull',Math.hypot(x,y)+'px')
    home.style.setProperty('--angle',Math.atan2(y,x)+'rad')
  })
  button.addEventListener('pointerup',e=>{
    if (drag?.id===e.pointerId) launch(!drag.moved)
  })
  for (const type of ['lostpointercapture','pointercancel']) {
    button.addEventListener(type,e=>{if (drag?.id===e.pointerId) park()})
  }
  button.addEventListener('click',e=>{if (e.detail===0 && !drag) launch(true)})
  button.addEventListener('keydown',e=>{if (e.key==='Escape') park()})
  button.addEventListener('contextmenu',e=>e.preventDefault())
  function reset() {
    park()
    cancelAnimationFrame(wakeFrame)
    wakeFrame=0
    previous=points=null
    title.classList.remove('wake-ready','dotted')
    ctx?.clearRect(0,0,canvas.width,canvas.height)
  }
  let width=title.offsetWidth, height=title.offsetHeight
  new ResizeObserver(()=>{
    if (width===title.offsetWidth && height===title.offsetHeight) return
    width=title.offsetWidth
    height=title.offsetHeight
    reset()
  }).observe(title)
  function updateAppearance() {
    reset()
    const dark=document.documentElement.dataset.theme==='dark'
    const zh=document.documentElement.lang==='zh'
    const original=zh ? button.dataset.zAria : button.dataset.enAria
    if (tip) tip.textContent=dark
      ? (zh ? '拖动月亮，或选择楼层试运行。' : 'Drag the moon or pick a floor to try the elevator.')
      : (zh ? tip.dataset.z : tip.dataset.en)
    const label=reduce.matches
      ? (dark ? ['按住月亮显示太阳','Hold the moon to reveal the sun'] : ['按住太阳切换颜色','Hold the sun to change its colour'])
      : (dark ? ['拖动月亮露出太阳，松手后回弹','Drag the moon to reveal the sun, then release to bounce'] : null)
    if (label || original) button.setAttribute('aria-label',label ? label[zh?0:1] : original)
  }
  updateAppearance()
  new MutationObserver(updateAppearance).observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-theme']})
  reduce.addEventListener('change',updateAppearance)
  window.addEventListener('blur',reset)
  window.addEventListener('pagehide',reset)
})()
