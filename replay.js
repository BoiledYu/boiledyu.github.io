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
  const available=key=>!window.FelixCases||FelixCases.has(key)
  for(const [hash,[key]] of Object.entries(variants))if(key!=='menu'&&!available(key))delete variants[hash]
  const count=Object.keys(variants).length-1
  if(!count)return
  let sheet,code,player,request=0,from,retries=0,returnFocus,replayState
  function load(){
    // Retry only the failed resource so a CSS retry never attaches a second player.
    sheet??=new Promise((resolve,reject)=>{
      const style=document.createElement('link')
      style.rel='stylesheet'
      style.href='replay.css?v=nav2'
      style.onload=resolve
      style.onerror=event=>{sheet=null;style.remove();reject(event)}
      document.head.append(style)
    })
    code??=import('./replay-player.js?v=nav2'+(retries?'&retry='+retries:'')).catch(error=>{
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
      const picker={key,mode,y:id('replay').scrollTop}
      history.replaceState({...history.state,picker},'',location.href)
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
    // One close undoes one opening. Changing a tab never adds a new layer.
    if(!goToModel&&history.state?.replay){
      history.back()
      return
    }
    if(goToModel&&window.openWorkModel){
      if(document.querySelector('dialog.work-sheet[open]')&&history.state?.replay){
        const anchor=from?.anchor
        window.addEventListener('popstate',()=>{
          requestAnimationFrame(()=>window.openWorkModel(dest,mode,anchor))
        },{once:true})
        history.go(history.state.viaMenu?-2:-1)
        return
      }
      // From a shared link or the picker, keep a return point in the player.
      history.replaceState({...history.state,resume:player.position()},'',location.href)
      player.hide()
      window.openWorkModel(dest,mode,all)
      return
    }
    player.hide()
    from=null
    if(!goToModel)dest='#projects'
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
      if(!from&&history.state?.replay&&key==='menu')from={anchor:all,top:history.state.top??scrollY}
      const last=key==='parking'&&mode==='in'&&from?.anchor===lot&&!history.state?.viaMenu&&lastParkingPlan
      updateFragment(key,mode)
      player.show(key,last?'last':mode,updateFragment,close,key==='menu'?history.state?.picker:history.state?.resume)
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
      if(a.getAttribute('aria-disabled')==='true'){event.preventDefault();return}
      if(event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return
      event.preventDefault()
      from={anchor:a,top:window.scrollY}
      history.pushState({replay:true,top:from.top},'',a.hash)
      route()
    })
    where(a)
    return a
  }
  const all=link('#replays',a=>id('projects').querySelector('h2').after(a))
  all.classList.add('rp-all')
  const lot=available('parking')&&link('#parking-replay',a=>id('spaces').before(a))
  const lift=available('lift')&&link('#lift-replay',a=>id('mode').before(a))
  const tabs=pulse?.querySelector('.fp-tabs')
  const fp=tabs&&pulse.querySelectorAll('.ym-plot svg circle[cx]').length===12?
    link('#finpulse-replay',a=>tabs.after(a)):null
  const projectLinks=[]
  window.addProjectReplay=(key,parent)=>{
    const scenario={parking:'#parking-replay',lift:'#lift-normal',finpulse:'#finpulse-replay'}[key]
    if(!scenario||!variants[scenario])return
    const a=link(scenario,a=>parent.append(a))
    projectLinks.push({a,key})
    labels()
  }
  function labels(){
    all.textContent=t('Replays · '+count,'场景回放 · '+count)
    all.setAttribute('aria-label',t('Choose from '+count+' replays','选择回放，共 '+count+' 个场景'))
    if(lift)lift.textContent=t('Stall replay','卡滞回放')
    if(lot){
      // Passing the barrier and settling into the bay are different events.
      // Do not offer the example or the previous trip while a new one runs.
      if(tripActive){
        lot.removeAttribute('href')
        lot.setAttribute('role','link')
        lot.setAttribute('aria-disabled','true')
        lot.textContent=t('In progress','行程进行中')
      }else{
        lot.href='#parking-replay'
        lot.removeAttribute('role')
        lot.removeAttribute('aria-disabled')
        lot.textContent=lastParkingPlan?t('Replay trip','回看行程'):t('Step replay','分步回放')
      }
    }
    for(const {a,key} of projectLinks){
      a.textContent=key==='lift'?t('Watch a trip','运行回放'):key==='parking'?t('Watch arrival','入场回放'):t('Watch gap','缺测回放')
    }
    if(fp){
      const logging=!id('fp-flow').hidden
      fp.href=logging?'#finpulse-logging':'#finpulse-replay'
      fp.textContent=logging?t('Logging replay','采集回放'):t('Gap replay','缺测回放')
    }
  }
  labels()
  tabs?.addEventListener('click',labels)
  if(lot){
    for(const key of ['gate','leave'])id(key).addEventListener('click',labels)
    id('lot').addEventListener('tripcomplete',labels)
  }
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
