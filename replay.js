// Keep navigation and the original demos usable without loading the player.
;(() => {
  const id = name => document.getElementById(name)
  if (!id('yard') || typeof parkingPlan !== 'function' || location.protocol === 'about:') return
  const t = (en,zh) => document.documentElement.lang === 'zh' ? zh : en
  const pulse = id('finpulse-demo')
  const variants = {
    '#replays':['menu'],
    '#parking-replay':['parking','in'], '#parking-exit':['parking','out'],
    '#lift-replay':['lift','stall'], '#lift-normal':['lift','normal'], '#lift-reset':['lift','home'],
    '#finpulse-replay':['finpulse','gaps'], '#finpulse-logging':['finpulse','collect']
  }
  let sheet,code,player,request=0,from,retries=0,returnFocus,replayState
  function load(){
    // Retry only the failed resource so a CSS retry never attaches a second player.
    sheet??=new Promise((resolve,reject)=>{
      const style=document.createElement('link')
      style.rel='stylesheet'
      style.href='replay.css'
      style.onload=resolve
      style.onerror=event=>{sheet=null;style.remove();reject(event)}
      document.head.append(style)
    })
    code??=import('./replay-player.js'+(retries?'?retry='+retries:'')).catch(error=>{
      code=null;retries++
      throw error
    })
    return Promise.all([sheet,code]).then(([,api])=>api)
  }
  function updateFragment(key,mode,open=false){
    if(open&&key==='menu'&&history.state?.viaMenu){
      history.back()
      return
    }
    const pair=Object.entries(variants).find(([,v])=>v[0]===key&&v[1]===mode)
    const url=new URL(location.href)
    // A private trip has no shareable data. Its public link opens the sample arrival.
    url.hash=pair?.[0]||(key==='parking'&&mode==='last'?'#parking-replay':'#replays')
    if(document.documentElement.lang==='zh')url.searchParams.set('lang','zh')
    else url.searchParams.delete('lang')
    // One level for the chooser. Changing tabs inside a replay stays on the same level.
    if(open&&location.hash==='#replays'&&key!=='menu'){
      history.pushState({replay:true,viaMenu:true},'',url)
    }else history.replaceState(replayState,'',url)
    if(open)route()
  }
  function restore(){
    if(!from)return
    const {anchor,top}=from
    from=null
    const ticket=request
    const focus=()=>{
      if(request!==ticket||!anchor.isConnected)return
      anchor.focus({preventScroll:true})
      window.scrollTo({top,behavior:'instant'})
    }
    focus()
    // The browser can restore scroll on the next frame, while the original
    // project handler can focus its first control in a later hashchange.
    returnFocus=focus
    requestAnimationFrame(focus)
  }
  function close(dest,mode,goToModel){
    // Local project view: leave the replay history before switching the model.
    if(goToModel&&from&&history.state?.replay&&window.openWorkModel){
      const anchor=from.anchor
      window.addEventListener('popstate',()=>{
        requestAnimationFrame(()=>window.openWorkModel(dest,mode,anchor))
      },{once:true})
      history.go(history.state.viaMenu?-2:-1)
      return
    }
    if(from&&!goToModel&&history.state?.replay){
      // Return through the real history entry, without stacking duplicate anchors.
      history.go(history.state.viaMenu?-2:-1)
      return
    }
    player.hide()
    from=null
    if(!goToModel&&history.state?.viaMenu)dest='#projects'
    history.replaceState(null,'',dest)
    if(dest==='#projects'){
      id('projects').scrollIntoView({behavior:'instant'})
      all.focus({preventScroll:true})
    }
    if(dest==='#finpulse-demo'){
      const panel=mode==='collect'?'fp-flow':'fp-gaps'
      pulse?.querySelector('button[aria-controls="'+panel+'"]')?.click()
    }
    window.dispatchEvent(new Event('hashchange'))
  }
  function failed(){
    if(id('replay-error'))return
    const notice=document.createElement('div')
    notice.id='replay-error';notice.setAttribute('role','alert')
    notice.append(t('Replay unavailable. The original demos still work.','回放未加载，原模拟器仍可操作。'))
    const retry=document.createElement('button'),dismiss=document.createElement('button')
    retry.textContent=t('Retry','重试');retry.onclick=()=>route()
    dismiss.textContent=t('Close','关闭')
    dismiss.onclick=()=>{
      notice.remove()
      if(from)history.back()
      else {history.replaceState(null,'','#projects');id('projects').scrollIntoView()}
    }
    notice.append(retry,dismiss);document.body.append(notice)
  }
  async function route(){
    const token=++request
    // The page language switch rewrites the query with a null state before the player updates.
    replayState=history.state
    returnFocus=null
    id('replay-error')?.remove()
    const entry=variants[location.hash]
    if(!entry){
      player?.hide()
      if(from){
        const url=new URL(location.href)
        if(document.documentElement.lang==='zh')url.searchParams.set('lang','zh')
        else url.searchParams.delete('lang')
        history.replaceState(history.state,'',url)
        restore()
      }
      return
    }
    const [key,mode]=entry
    try{
      const mod=await load()
      if(token!==request)return
      player=mod
      const last=key==='parking'&&mode==='in'&&from?.anchor===lot&&!history.state?.viaMenu&&lastParkingPlan
      updateFragment(key,mode)
      player.show(key,last?'last':mode,updateFragment,close)
    }catch(error){
      if(token!==request)return
      player?.hide()
      console.warn('Replay unavailable',error)
      failed()
    }
  }
  function link(hash,where){
    const a=document.createElement('a')
    a.className='replay-link';a.href=hash
    a.setAttribute('aria-haspopup','dialog')
    a.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return
      event.preventDefault()
      from={anchor:a,top:window.scrollY}
      history.pushState({replay:true},'',a.hash)
      route()
    })
    where(a)
    return a
  }
  const all=link('#replays',a=>id('projects').querySelector('h2').after(a))
  all.classList.add('rp-all')
  const lot=link('#parking-replay',a=>id('spaces').before(a))
  const lift=link('#lift-replay',a=>id('mode').before(a))
  const tabs=pulse?.querySelector('.fp-tabs')
  const fp=tabs&&pulse.querySelectorAll('.ym-plot svg circle[cx]').length===12?
    link('#finpulse-replay',a=>tabs.after(a)):null
  function labels(){
    all.textContent=t('Replays','案例回放')
    all.setAttribute('aria-label',t('Replays, choose a scenario','案例回放，选择场景'))
    lift.textContent=t('Stall replay','卡滞回放')
    lot.textContent=lastParkingPlan?t('Replay trip','回看行程'):t('Step replay','分步回放')
    if(fp){
      const logging=!id('fp-flow').hidden
      fp.href=logging?'#finpulse-logging':'#finpulse-replay'
      fp.textContent=logging?t('Trace the collector','追踪后台采集'):t('Compare both charts','对照修复前后')
    }
  }
  labels()
  tabs?.addEventListener('click',labels)
  id('lot').addEventListener('tripcomplete',labels)
  id('lang').addEventListener('click',labels)
  // A change to ?lang together with the hash triggers popstate but may skip hashchange.
  // Hash-only navigations can fire both. Avoid opening the same sheet twice.
  let traversed=''
  window.addEventListener('popstate',()=>{
    traversed=location.href
    route()
  })
  window.addEventListener('hashchange',event=>{
    if(!event.newURL||event.newURL!==traversed)route()
    else returnFocus?.()
    returnFocus=null
    traversed=''
  })
  route()
  if(location.hash==='#projects'){
    const pending=new AbortController()
    for(const event of ['wheel','keydown','touchstart','pointerdown','pagehide']){
      window.addEventListener(event,()=>pending.abort(),{once:true,passive:true,signal:pending.signal})
    }
    window.addEventListener('pageshow',event=>{
      if(!event.persisted)requestAnimationFrame(()=>{
        if(!pending.signal.aborted&&location.hash==='#projects')id('projects').scrollIntoView({behavior:'instant'})
        pending.abort()
      })
    },{once:true,signal:pending.signal})
  }
})()
