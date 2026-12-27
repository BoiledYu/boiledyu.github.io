// Keep retry URLs in sync when a transient error affected the case definitions.
const {cases,t,two,clip,make,btn,svg,text}=await import('./replay-cases.js'+new URL(import.meta.url).search)
const byId=id=>document.getElementById(id)
const modal=make('dialog')
modal.id='replay'
modal.setAttribute('aria-labelledby','rp-title')
modal.innerHTML=[
  '<div class="rp-head">',
  '<div class="rp-menu-title"><svg viewBox="0 0 36 24" aria-hidden="true"><path d="M1 1v22l16-11zM18 1v22l16-11z"/></svg>',
  '<h2 id="rp-picker-title" tabindex="-1"></h2><span id="rp-total"></span></div>',
  '<button type="button" id="rp-all"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg><span></span></button>',
  '<div class="rp-projects"></div><div class="rp-tools"><button id="rp-back" type="button"></button><button id="rp-lang"></button>',
  '<button id="rp-close" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M5 19 19 5"/></svg></button></div></div>',
  '<div id="rp-picker"></div>',
  '<div class="rp-main"><div class="rp-heading"><div class="rp-title-wrap"><div id="rp-state"></div><h2 id="rp-title" tabindex="-1"></h2></div><div class="rp-variants"></div></div>',
  '<div class="rp-layout">',
  '<div class="rp-scene"><div class="rp-scene-bar"><span id="rp-meta"></span><span id="rp-sim"></span></div><div id="rp-board"></div></div>',
  '<dl class="rp-stats"></dl>',
  '<div class="rp-strip"><button id="rp-play" type="button"><svg viewBox="0 0 20 20" aria-hidden="true"><path/></svg><span></span></button>',
  '<button id="rp-prev" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14m13-13-9 6 9 6z"/></svg></button>',
  '<div class="rp-time"><output id="rp-now" aria-live="off" for="rp-range"></output><input id="rp-range" type="range" min="0" step="1"></div>',
  '<button id="rp-next" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5v14M6 6l9 6-9 6z"/></svg></button>',
  '<button id="rp-speed" type="button"></button></div>',
  '<div class="rp-marks"></div>',
  '<div class="rp-story"><div id="rp-index" aria-hidden="true"></div><div><h3 id="rp-summary"></h3><p id="rp-detail"></p></div></div>',
  '<div class="rp-traces"><div class="rp-trace-bar"><span></span><small></small></div><div id="rp-channels"></div>',
  '<div id="rp-guide"></div></div></div>',
  '<div class="rp-note"><span></span></div>',
  '<div id="rp-announce" aria-live="polite" aria-atomic="true"></div></div>'
].join('')
document.body.append(modal)
const q=s=>modal.querySelector(s)
const range=q('#rp-range'),play=q('#rp-play'),prev=q('#rp-prev'),next=q('#rp-next'),speed=q('#rp-speed')
let project,type,view,drawBoard,meters,channels,marks,selected=-1,channel=-1
let moment=0,run=0,tick=0,clockTime=0,rate=1,priority=-1,intro=true
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
// Do not show the 15.00 s cutoff ahead of the actual falling edge.
const elapsed=ms=>(Math.floor(ms/10**(3-view.units))/10**view.units).toFixed(view.units)
const indexAt=ms=>Math.max(0,view.stages.findLastIndex(([time])=>time<=ms))
function setLabel(btn,label){
  btn.setAttribute('aria-label',label)
  btn.title=label
}
function updateControls(){
  const label=run?t('Pause','暂停'):intro?t('Play from start','从头播放'):moment>=view.duration?
    t('Replay','重新播放'):moment===0?t('Play','播放'):t('Resume','继续')
  text(q('#rp-play span'),label)
  const status=run?t('Playing','正在播放'):intro?t('Paused at a key moment','已暂停在关键时刻'):
    moment===view.duration?t('Replay complete','回放结束'):t('Paused','已暂停')
  text(q('#rp-state'),cases[project].label()+'  /  '+status)
  q('#rp-play path').setAttribute('d',run?'M4 3H8V17H4ZM12 3H16V17H12Z':'M5 2L18 10L5 18Z')
  play.dataset.running=String(Boolean(run))
  text(speed,rate+'×')
  setLabel(speed,t('Playback speed ','播放速度 ')+rate+'×')
}
function stop(){
  cancelAnimationFrame(run)
  run=0
  if(project==='finpulse'&&type==='collect')drawBoard(view.read(moment),channel,moment)
  updateControls()
}
function render(ms,notify=false){
  moment=clip(Math.round(ms),0,view.duration)
  const pc=moment/view.duration
  const state=view.read(moment)
  const current=indexAt(moment)
  if(current!==selected){
    selected=current
    marks.forEach((mark,n)=>{
      mark.setAttribute('aria-pressed',String(n===current))
      mark.classList.toggle('re-done',n<current)
    })
    text(q('#rp-index'),two(current+1))
  }
  const focus=priority<0?view.stages[current][2]:priority
  if(channel!==focus){
    channel=focus
    channels.forEach((item,k)=>item.el.setAttribute('aria-pressed',String(k===focus)))
    text(q('#rp-guide'),view.guide[focus])
  }
  drawBoard(state,focus,moment,Boolean(run)&&!reduce.matches)
  meters.forEach((el,i)=>text(el,view.metrics[i][1](state)))
  channels.forEach(({value,bar,trace,point,format,get,y})=>{
    const reading=get(state)
    text(value,format(reading))
    bar.style.left=(pc*100)+'%'
    trace.style.clipPath='inset(0 '+(100-pc*100)+'% 0 0)'
    point.style.top=y(reading)/32*100+'%'
  })
  range.value=moment
  range.style.setProperty('--fill',pc*100+'%')
  const time=elapsed(moment)+' / '+elapsed(view.duration)+' s'
  text(q('#rp-now'),time)
  range.setAttribute('aria-valuetext',view.stages[current][1]+' · '+time)
  const [head,detail]=view.story(moment,state)
  text(q('#rp-summary'),head);text(q('#rp-detail'),detail)
  const start=view.stages[current][0],end=view.stages[current+1]?.[0]??view.duration
  const fraction=end===start?1:clip((moment-start)/(end-start),0,1)
  marks[current].style.setProperty('--part',fraction*100+'%')
  prev.disabled=moment===0
  next.disabled=moment===view.duration
  if(notify)text(q('#rp-announce'),view.stages[current][1]+'. '+head+' '+detail)
}
function seek(ms,notify=true){
  stop();intro=false;render(ms,notify);updateControls()
}
function step(delta){
  priority=-1
  if(delta<0){
    const at=view.stages.findLastIndex(([time])=>time<moment)
    seek(at<0?0:view.stages[at][0])
  }else{
    const item=view.stages.find(([time])=>time>moment)
    seek(item?.[0]??view.duration)
  }
}
function frame(now){
  if(!run)return
  const dt=Math.max(0,now-tick)*rate
  // Reduced motion keeps the same milestones, presenting still frames to step through.
  if(reduce.matches){
    if(dt>=1650){
      tick=now
      const item=view.stages.find(([time])=>time>moment)
      render(item?.[0]??view.duration,true)
    }
  }else{
    tick=now
    clockTime+=dt*(view.timeScale||1)
    const ms=view.quantum?Math.floor(clockTime/view.quantum)*view.quantum:clockTime
    if(ms!==moment)render(ms,ms>=view.duration)
  }
  if(moment>=view.duration)stop()
  else run=requestAnimationFrame(frame)
}
play.onclick=()=>{
  if(run){stop();return}
  if(intro||moment>=view.duration){priority=-1;render(0)}
  intro=false;clockTime=moment;tick=performance.now()
  run=requestAnimationFrame(frame);updateControls()
}
prev.onclick=()=>step(-1);next.onclick=()=>step(1)
speed.onclick=()=>{rate=rate===1?2:rate===2 ? .5 : 1;tick=performance.now();updateControls()}
range.oninput=()=>seek(Number(range.value),false)
range.onchange=()=>render(moment,true)
range.onpointerdown=()=>{if(run)stop()}
range.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','PageUp','PageDown'].includes(e.key))return
  e.preventDefault();e.stopPropagation()
  const dir=['ArrowLeft','ArrowDown','PageDown'].includes(e.key)?-1:1
  if(e.key.startsWith('Page')||e.shiftKey)step(dir)
  else seek(moment+dir*(view.increment||100))
}
function traceButton(track,k,samples){
  const [label,get,max,format,stepped]=track
  let origin,dragged=false
  const el=btn('',event=>{
    if(dragged&&event.detail)return
    priority=priority===k?-1:k
    render(moment)
    const guide=q('#rp-guide')
    text(q('#rp-announce'),view.tracks[channel][0]+'. '+guide.textContent)
    if(guide.getBoundingClientRect().bottom>modal.getBoundingClientRect().bottom){
      guide.scrollIntoView({block:'nearest',behavior:'instant'})
    }
  })
  const name=make('span','',label),value=make('b')
  const line=make('div','rp-plot'),trace=make('i','rp-fill')
  // A tap still selects the signal. Only an intentional horizontal drag seeks.
  el.onpointerdown=()=>{dragged=false}
  line.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return
    origin=e.clientX
    line.setPointerCapture(e.pointerId)
  }
  line.onpointermove=e=>{
    if(!line.hasPointerCapture(e.pointerId)||(!dragged&&Math.abs(e.clientX-origin)<5))return
    const {left,width}=line.getBoundingClientRect()
    const unit=view.quantum||1
    dragged=true
    priority=k
    seek(Math.round(clip((e.clientX-left)/width,0,1)*view.duration/unit)*unit,false)
  }
  line.onpointerup=e=>{
    if(dragged&&line.hasPointerCapture(e.pointerId))render(moment,true)
  }
  const y=n=>28-24*clip(n/max,0,1)
  const path=samples.map(({time,data},i)=>{
    const x=(time/view.duration*400).toFixed(2),h=y(get(data)).toFixed(2)
    return !i?'M'+x+' '+h:stepped?'H'+x+'V'+h:'L'+x+' '+h
  }).join('')
  const chart=svg(line,'svg',{viewBox:'0 0 400 32',preserveAspectRatio:'none','aria-hidden':'true'})
  svg(chart,'path',{d:path,fill:'none',stroke:'currentColor','stroke-width':2,'vector-effect':'non-scaling-stroke'})
  trace.append(chart.cloneNode(true))
  const bar=make('i','rp-cursor'),point=make('i')
  bar.append(point)
  line.append(trace,bar)
  el.append(name,line,value)
  value.id='rp-value-'+k
  el.setAttribute('aria-label',t('Inspect ','查看信号 ')+label)
  el.setAttribute('aria-describedby',value.id)
  el.setAttribute('aria-controls','rp-guide')
  return {el,value,bar,trace,point,format,get,y}
}
const picker=q('#rp-picker')
function commonLabels(){
  text(q('#rp-lang'),t('中文','EN'))
  setLabel(q('#rp-lang'),t('Switch to Chinese','切换到英文'))
  setLabel(q('#rp-close'),history.state?.viaMenu?t('Back to all scenarios','返回全部场景'):
    document.querySelector('dialog.work-sheet[open]')?t('Back to project','返回项目'):
      t('Back to selected work','返回作品选'))
  const label=t('All replays','全部场景')
  text(q('#rp-all span'),label)
  setLabel(q('#rp-all'),label)
}

// Each thumbnail renders its own copy of the existing simulation. Never drive the live models.
const previews=new Set()
function clearPicker(){
  previews.forEach(preview=>preview.stop())
  previews.clear()
  picker.replaceChildren()
}
function thumbnail(root,id){
  let request=0,mode,scene,paint
  function stop(){cancelAnimationFrame(request);request=0}
  function cue(next){
    if(request&&mode===next)return
    stop()
    if(next!==mode){
      mode=next
      root.replaceChildren()
      scene=cases[id].view(mode)
      paint=scene.mount(root,{})
    }
    // A single short pass settles on the key frame. No looping or background playback.
    const end=id==='lift'?scene.duration:scene.stages[scene.start][0]
    const start=performance.now()
    function draw(now){
      const part=reduce.matches||document.hidden?1:clip((now-start)/2800,0,1)
      const ms=Math.floor(part*end)
      const focus=scene.stages.findLast(([at])=>at<=ms)?.[2]??0
      paint(scene.read(ms),focus,ms,part<1)
      request=part<1?requestAnimationFrame(draw):0
    }
    draw(start)
  }
  const preview={cue,stop}
  previews.add(preview)
  return preview
}
function menuItems(){
  return [
    ['lift',t('Three-floor elevator','三层电梯'),'FPGA / Verilog',[
      ['normal',t('Normal trip','正常运行'),t('Floor 2 → 3','二楼 → 三楼')],
      ['stall',t('Stall timeout','卡滞超时'),liftLimits.timeout+' s'],
      ['home',t('Manual reset','手动复位'),t('To floor 1','返回一楼')]
    ]],
    ['parking',t('Parking gate','智能停车场'),'Arduino / LabVIEW',[
      ['in',t('Arrival','车辆入场'),t('Gate → bay','过闸 → 停稳')],
      ['out',t('Departure','车辆离场'),t('Bay → exit','倒车 → 出场')]
    ]],
    ['finpulse','FinPulse','Raspberry Pi / Python',[
      ['gaps',t('Missing sample','曲线缺测'),t('At 75 s','第 75 秒')],
      ['collect',t('Data logging','后台采集'),t('Window closed','关闭窗口后')]
    ]]
  ].filter(([id])=>cases[id])
}
function choose(translate=false,restore){
  const previous=project
  if(previous&&previous!=='menu')stop()
  project='menu'
  modal.dataset.case='menu'
  delete modal.dataset.view
  modal.setAttribute('aria-labelledby','rp-picker-title')
  q('#rp-board').replaceChildren()
  clearPicker()
  commonLabels()
  const groups=menuItems(),count=groups.reduce((n,g)=>n+g[3].length,0)
  text(q('#rp-picker-title'),t('Scenario replays','场景回放'))
  text(q('#rp-total'),t(groups.length+' projects / '+count+' scenarios',groups.length+' 个项目 / '+count+' 个场景'))
  let target
  groups.forEach(([id,name,tech,options],index)=>{
    const group=make('div','rp-group')
    group.setAttribute('role','group')
    group.dataset.project=id
    const board=make('div','rp-mini'),heading=make('div','rp-caption')
    board.setAttribute('aria-hidden','true')
    board.inert=true
    const num=make('span','rp-number',two(index+1))
    num.setAttribute('aria-hidden','true')
    const title=make('h3','',name)
    title.id='rp-name-'+id
    group.setAttribute('aria-labelledby',title.id)
    heading.append(num,title,make('small','',tech))
    const list=make('div','rp-options')
    group.append(board,heading,list)
    picker.append(group)
    const preview=thumbnail(board,id)
    preview.cue(options[0][0])
    for(const [key,label,hint] of options){
      const item=btn('',()=>navigate(id,key,true))
      item.dataset.mode=key
      item.append(make('span','',label),make('small','',hint))
      item.onpointerenter=e=>{if(e.pointerType==='mouse')preview.cue(key)}
      item.onfocus=()=>{if(item.matches(':focus-visible'))preview.cue(key)}
      list.append(item)
      if(restore?id===restore.key&&key===restore.mode:id===previous&&(type===key||type==='last'&&key==='in'))target=item
    }
  })
  if(!translate){
    modal.scrollTop=0
    if(target){
      target.focus({preventScroll:true})
      if(Number.isFinite(restore?.y))modal.scrollTop=restore.y
      else target.scrollIntoView({block:'nearest',behavior:'instant'})
    }else q('#rp-picker-title').focus({preventScroll:true})
  }
}
function build(active,mode,preserve=false){
  if(project==='menu')clearPicker()
  modal.setAttribute('aria-labelledby','rp-title')
  cancelAnimationFrame(run);run=0
  project=active;type=mode
  const adapter=cases[project]
  view=adapter.view(mode)
  selected=channel=-1
  if(!preserve){intro=true;priority=-1}
  modal.dataset.case=project
  modal.dataset.view=mode
  text(q('#rp-title'),view.title)
  text(q('#rp-meta'),view.meta)
  text(q('#rp-sim'),t('SIMULATION','网页模拟'))
  text(q('.rp-note span'),view.foot)
  text(q('.rp-trace-bar span'),t('Signal trace','信号追踪'))
  text(q('.rp-trace-bar small'),t('Select or drag a trace','点选看说明 · 横拖定位'))
  text(q('#rp-back'),t('Try it','自己试试')+' →')
  commonLabels()
  setLabel(prev,t('Previous step','上一步'));setLabel(next,t('Next step','下一步'))
  setLabel(range,t('Replay time','回放时间'))
  range.max=view.duration
  range.step=view.quantum||1
  q('.rp-projects').replaceChildren(...Object.entries(cases).map(([id,entry])=>{
    const b=btn(entry.label(),()=>{if(project!==id){
      navigate(id,entry.types()[0][0])
      build(id,entry.types()[0][0])
      q('.rp-projects button[aria-pressed=true]').focus({preventScroll:true})
    }})
    b.setAttribute('aria-pressed',String(id===project));return b
  }))
  q('.rp-variants').replaceChildren(...adapter.types().map(([id,title])=>{
    const b=btn(title,()=>{
      if(id===type)return
      navigate(project,id)
      build(project,id)
      q('.rp-variants button[aria-pressed=true]').focus({preventScroll:true})
    })
    b.setAttribute('aria-pressed',String(mode===id));return b
  }))
  q('#rp-board').replaceChildren()
  drawBoard=view.mount(q('#rp-board'),{seek,announce:()=>render(moment,true)})
  const stats=q('.rp-stats')
  stats.replaceChildren()
  meters=view.metrics.map(([label])=>{
    const item=make('div'),value=make('dd')
    item.append(make('dt','',label),value);stats.append(item)
    return value
  })
  marks=view.stages.map(([time,label],i)=>{
    const b=btn('',()=>{priority=-1;seek(time)})
    b.append(make('span','',two(i+1)),make('strong','',label))
    b.title=elapsed(time)+' s'
    return b
  })
  q('.rp-marks').replaceChildren(...marks)
  const times=new Set([...Array.from({length:181},(_,i)=>Math.round(view.duration*i/180)),
    ...view.stages.map(s=>s[0]),...(view.ticks||[])])
  const samples=[...times].sort((a,b)=>a-b).map(time=>({time,data:view.read(time)}))
  channels=view.tracks.map((track,i)=>traceButton(track,i,samples))
  q('#rp-channels').replaceChildren(...channels.map(c=>c.el))
  text(q('#rp-announce'),'')
  render(preserve?moment:view.stages[view.start][0],true)
  updateControls()
  if(!preserve)modal.scrollTop=0
}
let navigate,exit
export function hide(){
 if(!modal.open)return
 if(project==='menu')clearPicker()
 else stop()
 project=null
 modal.close()
 document.documentElement.classList.remove('reading-replay')
 q('#rp-board').replaceChildren()
 syncDemo();syncAudio()
}
export const position=()=>({project,type,moment,intro,y:modal.scrollTop})
export function show(id,mode,setURL,done,restore){
 navigate=setURL;exit=done
 if(id==='menu')choose(false,restore)
 else {
   if(!cases[id])throw Error('Project not available')
   build(id,mode)
 }
 if(!modal.open){
   modal.showModal()
   document.documentElement.classList.add('reading-replay')
   syncDemo();syncAudio()
   if(id==='menu')q('#rp-picker-title').focus({preventScroll:true})
 }
 if(id!=='menu'){
    q('#rp-title').focus({preventScroll:true})
    if(restore?.project===id&&restore.type===mode&&Number.isFinite(restore.moment)){
      intro=restore.intro
      render(restore.moment,true)
      updateControls()
      modal.scrollTop=restore.y
      q('#rp-back').focus({preventScroll:true})
    }
  }
}
function close(move=false){exit(project==='menu'?'#projects':cases[project].model,type,move)}
byId('lang').addEventListener('click',()=>{
 if(!modal.open)return
 if(project==='menu'){choose(true);navigate('menu')}
 else {build(project,type,true);navigate(project,type)}
})
q('#rp-all').onclick=()=>navigate('menu',undefined,true)
q('#rp-lang').onclick=()=>byId('lang').click()
q('#rp-close').onclick=()=>close()
q('#rp-back').onclick=()=>close(true)
modal.addEventListener('cancel',e=>{e.preventDefault();close()})
modal.addEventListener('click',e=>{
  if(e.target!==modal)return
  const r=modal.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
})
modal.addEventListener('keydown',e=>{
  if(project==='menu'||e.altKey||e.ctrlKey||e.metaKey)return
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();step(e.key==='ArrowLeft'?-1:1)
  }else if(e.key===' '&&!e.target.closest('button')){
    e.preventDefault();play.click()
  }else if(e.key==='Home'||e.key==='End'){
    e.preventDefault();seek(e.key==='Home'?0:view.duration)
  }
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&run)stop()})
reduce.addEventListener('change',()=>{if(run)stop()})
