// The website and the sandboxed Studio preview mount exactly the same project pages.
window.setupWorkViews = function ({list,rows,layout,text,str,studio,models,selectMedia}) {
  const id=name=>document.getElementById(name)
  const route=new Map()
  const work=[]
  const lift=id('lab')
  const language=id('lang')
  const placeholder=document.createElement('div')
  placeholder.setAttribute('aria-hidden','true')
  let shown=null,from=null,serial=0
  const node=(tag,cls,parent)=>{
    const el=document.createElement(tag)
    el.className=cls
    parent?.append(el)
    return el
  }
  const control=(parent,cls)=>{
    const b=node('button',cls,parent)
    b.type='button'
    return b
  }
  function tab(item, hash, en, zh, mode){
    const button=control(item.bar,'pv-tab')
    button.id='pv-tab-'+hash.slice(1).replace('/','--page--')
    button.setAttribute('role','tab')
    button.append(text('span','',en,zh))
    const panel=node('div','pv-panel pv-'+mode,item.area)
    panel.setAttribute('role','tabpanel')
    panel.id='pv-'+hash.slice(1).replace('/','--page--')
    panel.hidden=true
    panel.setAttribute('aria-labelledby',button.id)
    button.setAttribute('aria-controls',panel.id)
    const dest={item,hash,button,panel,mode}
    item.tabs.push(dest)
    route.set(hash,dest)
    button.onclick=()=>go(dest,button)
    return dest
  }
  // Page headings are escaped by the Studio renderer. Keep both language
  // strings when the visitor arrives in Chinese and later switches to English.
  function pair(el){
    const plain=value=>{
      const t=document.createElement('textarea')
      t.innerHTML=value
      return t.value.trim()
    }
    return [plain(el.dataset.en||el.innerHTML),plain(el.dataset.z||'')]
  }
  function revealWithin(strip,button){
    const r=strip.getBoundingClientRect(),b=button.getBoundingClientRect()
    if(b.left<r.left||b.right>r.right)strip.scrollLeft+=b.left-r.left-(r.width-b.width)/2
  }
  function pageMenu(item,line){
    const wrap=node('div','pv-all',line)
    const mark=node('span','',wrap)
    mark.setAttribute('aria-hidden','true')
    const menu=node('select','',wrap)
    const sync=()=>{
      if(!item.dialog.open)return
      const bar=item.bar,css=getComputedStyle(bar)
      // Keep both rows visible for short titles on phones. Arbitrary or long
      // Studio page names retain the scrollable strip and native all-pages menu.
      const count=item.tabs.length
      const fit=line.clientWidth<=620&&count>=4&&count<=6&&item.tabs.every(t=>{
        const title=t.button.textContent.trim()
        return [...title].reduce((n,c)=>n+(c.charCodeAt(0)>255?1:.54),0)<=9
      })
      bar.dataset.grid=fit?String(count):''
      if(fit){wrap.hidden=true;bar.scrollLeft=0;return}
      const need=item.tabs.reduce((n,t)=>n+t.button.offsetWidth,0)+
        parseFloat(css.columnGap)*(item.tabs.length-1)+parseFloat(css.paddingLeft)+parseFloat(css.paddingRight)
      wrap.hidden=need<=line.clientWidth+1
      if(shown?.item!==item)return
      const index=item.tabs.indexOf(shown)
      menu.selectedIndex=index
      mark.textContent=(index+1)+' / '+item.tabs.length
      revealWithin(bar,shown.button)
    }
    item.labelMenu=()=>{
      menu.replaceChildren(...item.tabs.map((t,i)=>new Option(t.button.textContent.trim(),String(i))))
      menu.setAttribute('aria-label',str('All project pages','全部项目分页'))
      sync()
    }
    menu.onchange=()=>item.tabs[menu.selectedIndex]?.button.click()
    item.arrange=sync
    if(window.ResizeObserver){
      const observer=new ResizeObserver(sync)
      observer.observe(line)
      item.tabs.forEach(t=>observer.observe(t.button))
    }
  }
  function sharePage(top){
    const b=control(top,'pv-share')
    b.append(text('span','pv-blind','Copy page link','复制本页链接'))
    const notice=node('span','pv-notice',top)
    notice.setAttribute('role','status')
    let timer
    b.onclick=async()=>{
      if(!shown)return
      const url=new URL(location.href)
      url.hash=shown.hash
      if(document.documentElement.lang==='zh')url.searchParams.set('lang','zh')
      else url.searchParams.delete('lang')
      try{
        await navigator.clipboard.writeText(url.href)
        notice.textContent=str('Page link copied','已复制本页链接')
        clearTimeout(timer)
        timer=setTimeout(()=>{notice.textContent=''},2100)
      }catch{window.prompt(str('Copy this page link','复制本页链接'),url.href)}
    }
    return b
  }
  function mediaStage(panel,figures){
    if(!figures.length){panel.classList.add('pv-reading');return}
    const visual=node('div','pv-visual',panel)
    const gallery=node('div','project-media build-gallery',visual)
    gallery.setAttribute('aria-live','polite')
    const count=figures.length
    const controls=count>1?node('div','pv-film',visual):null
    const previous=controls&&control(controls,'pv-arrow pv-prev')
    const rail=controls&&node('div','pv-thumbs',controls)
    const next=controls&&control(controls,'pv-arrow pv-next')
    const choices=[]
    let current=0
    function select(index){
      current=(index+count)%count
      for(const [i,f] of figures.entries()){
        f.hidden=i!==current
        if(f.hidden)f.querySelector('video')?.pause()
        if(choices[i]){
          choices[i].setAttribute('aria-pressed',String(i===current))
          choices[i].tabIndex=i===current?0:-1
        }
      }
      if(rail)revealWithin(rail,choices[current])
    }
    for(const [i,f] of figures.entries()){
      const {sourceType,version,shortEn,shortZh}=f.dataset
      const cap=f.querySelector('.media-caption'),counter=f.querySelector('figcaption b')
      const photo=f.querySelector('img'),video=f.querySelector('video')
      const [en,zh]=pair(cap),n=String(i+1).padStart(2,'0')
      const names=[shortEn||en.split(' · ')[0]||(photo?'Image ':'Video ')+n,shortZh||zh.split(' · ')[0]||(photo?'图片 ':'视频 ')+n]
      const kind=sourceType==='demo'?['Simulated data','模拟数据']:sourceType==='device'?['On device','实机截图']:['','']
      const label=kind.map(v=>[version,v].filter(Boolean).join(' · '))
      if(label[0])cap.before(text('span','fp-mark',...label))
      counter.textContent=count>1?n+' / '+String(count).padStart(2,'0'):''
      if(!cap.textContent&&!label[0]&&count===1)cap.parentElement.hidden=true
      if(video)video.preload='none'
      if(photo)photo.alt=str(en||names[0],zh||names[1])
      gallery.append(f)
      if(photo)window.ProjectTools?.annotate(f)
      if(!rail)continue
      const b=control(rail,'pv-thumb')
      if(photo){
        const thumb=node('img','',b)
        thumb.alt='';thumb.loading='lazy';thumb.decoding='async'
        if(window.FelixMedia)FelixMedia.setImage(thumb,photo.src,'82px')
        else thumb.src=photo.src
      }else node('span','pv-play',b).textContent='▶'
      b.append(text('span','pv-thumb-label',...names))
      b.onclick=()=>select(i)
      choices.push(b)
    }
    if(rail){
      previous.append(text('span','pv-blind','Previous item','上一项'))
      next.append(text('span','pv-blind','Next item','下一项'))
      previous.onclick=()=>select(current-1)
      next.onclick=()=>select(current+1)
      rail.onkeydown=e=>{
        const j=({ArrowLeft:current-1,ArrowRight:current+1,Home:0,End:count-1})[e.key]
        if(j===undefined)return
        e.preventDefault()
        select(j)
        choices[current].focus({preventScroll:true})
      }
      selectMedia.set(visual,select)
    }
    select(0)
  }
  function compose(item){
    const {row,head,key,intro}=item
    const info=row.querySelector(':scope > .detail,:scope > .parkintro')
    const pages=row.querySelector(':scope > .work-pages')
    const originals=row.querySelector(':scope > .project-media')
    const figures=[...(originals?.children||[])]
    const tech=head.querySelector('.small')
    const sections=[['overview',intro,info]]
    for(const page of pages?.children||[]){
      const pid=page.dataset.pageId
      const dest=tab(item,intro.hash+'/'+pid,...pair(page.querySelector('h4')),'overview')
      sections.push([pid,dest,page.querySelector('p')])
    }
    for(const [pid,dest,body] of sections){
      const pane=dest.panel
      pane.dataset.pageId=pid
      const copy=node('div','pv-copy',pane)
      const first=pid==='overview'
      const photos=figures.filter(f=>(f.dataset.pages||'overview').split(' ').includes(pid)).map(f=>f.cloneNode(true))
      if(tech.textContent.trim())copy.append(text('div','pv-tech',...pair(tech)))
      if(body){
        body.removeAttribute('style')
        copy.append(body)
      }
      if(first){
        const link=copy.querySelector('.project-link')
        if(link){link.removeAttribute('style');link.className='pv-story project-link';copy.append(link)}
        copy.querySelector('#try')?.remove()
        const extras=row.querySelector('.work-extras')
        const actions=node('div','pv-actions',copy)
        if(item.demo){
          const [hash,en,zh]=models[key]
          const launch=text('a','pv-try',en,zh)
          launch.href=hash
          actions.append(launch)
          if(!studio)window.addProjectReplay?.(key,actions)
        }
        if(link)actions.append(link)
        if(extras)copy.append(extras)
        const note=row.querySelector('.bay-note')
        if(note)copy.append(note)
      }else if(!body.textContent.trim()){
        copy.remove()
        pane.classList.add('pv-image-only')
      }
      mediaStage(pane,photos)
      if(!first)window.ProjectTools?.narrative(pane,copy,body,key,pid,pair)
      if(!studio&&(first||pid==='notes')) {
        const related=node('div','pv-related',copy)
        related.dataset.forWork=key
        if(!first&&sections.some(([pid])=>pid==='check')){
          const a=text('a','pv-story','Try the comparison →','动手核对 →')
          a.href=intro.hash+'/check'
          related.append(a)
        }
      }
    }
    pages?.remove()
    originals?.remove()
  }
  for(const row of rows){
    const key=row.dataset.projectId||row.dataset.project
    const head=row.querySelector(':scope>summary')
    const demo=Object.hasOwn(models,key)?list.querySelector('.work-launch[href="'+models[key][0]+'"]'):null
    if(!head)continue
    const item={key,row,head,demo,tabs:[],title:head.querySelector('h3')}
    work.push(item)
    row.querySelector('.work-close')?.remove()
    // One hit area for the entire introduction, including the photo.
    head.setAttribute('aria-haspopup','dialog')
    demo?.setAttribute('aria-haspopup','dialog')
    head.querySelector('.work-more').replaceChildren(text('span','','Project details','项目详情'))
    row.classList.add('has-view')
    const dialog=item.dialog=node('dialog','work-sheet',row)
    dialog.dataset.work=key
    const top=node('div','pv-top',dialog)
    const number=node('span','pv-number',top)
    number.textContent=head.querySelector('.number').textContent
    const title=item.label=node('h3','pv-name',top)
    title.id='pv-heading-'+key
    dialog.setAttribute('aria-labelledby',title.id)
    if(!studio)item.share=sharePage(top)
    const lang=item.lang=control(top,'pv-lang')
    const close=item.close=control(top,'pv-close')
    close.append(text('span','','Back to work','返回作品选'))
    close.onclick=exit
    lang.onclick=()=>{
      const prev=studio?null:history.state
      language.click()
      if(!studio)history.replaceState(prev,'',location.href)
    }
    const line=node('div','pv-line',dialog)
    const bar=item.bar=node('div','pv-tabs',line)
    bar.setAttribute('role','tablist')
    bar.setAttribute('aria-labelledby',title.id)
    item.area=node('div','pv-body',dialog)
    item.intro=tab(item,'#build-'+key,'Overview','项目介绍','overview')
    compose(item)
    // Interactive tools are optional extensions, never a requirement for a new work.
    if(demo)item.tryIt=tab(item,...models[key],'run')
    if(key==='finpulse'&&item.tryIt){
      item.tryIt.panel.append(id('finpulse-demo'))
      item.tryIt.panel.querySelector('.ym-case > .build-link')?.remove()
    }
    if(key==='parking'&&item.tryIt){
      const lot=id('lot')
      item.dashboard=tab(item,'#dashboard','Dashboard','监控仪表盘','dash')
      item.dashboard.panel.append(id('tb'))
      lot.querySelector('.model-links')?.remove()
      item.tryIt.panel.append(lot)
    }
    pageMenu(item,line)
    head.addEventListener('click',e=>{e.preventDefault();go(item.intro,head)})
    dialog.addEventListener('cancel',e=>{e.preventDefault();exit()})
    let outside=false
    const off=e=>{
      const r=dialog.getBoundingClientRect()
      return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom
    }
    dialog.addEventListener('pointerdown',e=>{outside=off(e)})
    dialog.addEventListener('click',e=>{if(e.target===dialog&&outside&&off(e))exit();outside=false})
    bar.addEventListener('keydown',e=>{
      const i=item.tabs.findIndex(t=>t.button===e.target)
      const count=item.tabs.length
      const j=({ArrowRight:(i+1)%count,ArrowLeft:(i+count-1)%count,Home:0,End:count-1})[e.key]
      if(i<0||j===undefined)return
      e.preventDefault()
      item.tabs[j].button.click()
      item.tabs[j].button.focus({preventScroll:true})
    })
  }
  for(const [a,b] of [['#lot','#parking'],['#lift','#lab'],['#yu-monitor','#build-finpulse'],['#finpulse','#build-finpulse']]){
    if(route.has(b))route.set(a,route.get(b))
  }
  function refresh(){
    for(const i of work){
      i.label.textContent=i.title.textContent.trim()
      i.labelMenu()
      if(i.share)i.share.title=str('Copy page link','复制本页链接')
      i.head.setAttribute('aria-label',i.label.textContent+' · '+str('Project details','项目详情'))
      i.demo?.setAttribute('aria-label',i.demo.textContent+' · '+i.label.textContent)
      i.row.querySelectorAll('figure[data-media]').forEach(f=>{
        const media=f.querySelector('img,video')
        const value=f.querySelector('.media-caption').textContent.trim()||str(f.dataset.shortEn||'Project image',f.dataset.shortZh||'项目图片')
        if(media?.tagName==='IMG')media.alt=value
        else media?.setAttribute('aria-label',value)
      })
      i.lang.textContent=str('中文','EN')
      i.lang.setAttribute('aria-label',str('Switch to Chinese','切换英文'))
      const label=from?.place==='hero'?str('Back to home','返回首页'):
        from?.place==='journal'?str('Back to journal','返回日记'):
        from?.place==='replay'?str('Back to replay','返回回放'):str('Back to work','返回作品选')
      i.close.querySelector('span').textContent=label
      i.close.setAttribute('aria-label',label)
      i.close.title=label
    }
    layout()
    if(shown)revealWithin(shown.item.bar,shown.button)
  }
  function dockLift(item){
    if(item.key!=='lift'||!item.tryIt||!lift||placeholder.isConnected)return
    placeholder.style.height=lift.getBoundingClientRect().height+'px'
    lift.replaceWith(placeholder)
    item.tryIt.panel.append(lift)
    lift.querySelector('.build-link').hidden=true
  }
  // The outer Studio preview is already modal. Its sandbox must not ask
  // the browser to move focus a second time when srcdoc finishes loading.
  const muted=[]
  function embed(dialog){
    for(let el=dialog;el&&el!==document.body;el=el.parentElement){
      for(const sibling of el.parentElement.children){
        if(sibling===el||sibling.inert||!('inert' in sibling))continue
        sibling.inert=true
        muted.push(sibling)
      }
    }
    dialog.setAttribute('aria-modal','true')
    dialog.open=true
  }
  function dismiss(){
    if(!shown)return
    const {item}=shown
    shown=null
    item.dialog.close()
    if(muted.length){
      item.dialog.removeAttribute('aria-modal')
      for(const sibling of muted.splice(0))sibling.inert=false
    }
    if(placeholder.isConnected){
      lift.querySelector('.build-link').hidden=false
      // Diagnostics belong to the full simulator, even if they were open on exit.
      placeholder.replaceWith(lift)
    }
    item.row.open=false
    document.documentElement.classList.remove('viewing-work')
  }
  function display(dest,focus=true){
    ++serial
    const {item}=dest
    if(shown&&shown.item!==item)dismiss()
    if(!item.dialog.open){
      dockLift(item)
      refresh()
      item.row.open=true
      document.documentElement.classList.add('viewing-work')
    }
    for(const t of item.tabs){
      const on=t===dest
      t.panel.hidden=!on
      t.button.setAttribute('aria-selected',String(on))
      t.button.tabIndex=on?0:-1
      if(!on)t.panel.querySelectorAll('video').forEach(v=>v.pause())
    }
    item.dialog.dataset.panel=dest.mode
    shown=dest
    if(!item.dialog.open){
      if(studio&&!focus)embed(item.dialog)
      else item.dialog.showModal()
    }
    item.area.scrollTop=0
    if(focus)dest.button.focus({preventScroll:true})
    item.arrange()
    layout()
  }
  function go(dest,anchor){
    if(!dest||shown===dest)return
    if(studio){display(dest);return}
    if(!shown){
      // Resolve origin before moving the live elevator into the dialog.
      const place=anchor?.closest('.hero')?'hero':anchor?.closest('#journal')?'journal':
        /^#(?:replays|parking-replay|parking-exit|lift-replay|lift-normal|lift-reset|finpulse-replay|finpulse-logging)$/.test(location.hash)?'replay':'work'
      // A return to an already open entry must not run its share-link scroller.
      if(place==='journal')history.replaceState({...history.state,journalAt:location.hash},'',location.href)
      from={anchor,y:scrollY,hash:location.hash,place}
      history.pushState({workView:true,y:scrollY,ref:from.hash,place,viaIntro:anchor===dest.item.head,
        entryId:anchor?.closest('article')?.id},'',dest.hash)
    }else {
      const {workPosition,...state}=history.state||{}
      history.replaceState(state,'',dest.hash)
    }
    display(dest)
  }
  function restore(useOrigin=true){
    if(!shown)return
    const {item}=shown
    const origin=useOrigin?from:null
    const token=++serial
    dismiss()
    from=null
    const url=new URL(location.href)
    if(document.documentElement.lang==='zh')url.searchParams.set('lang','zh')
    else url.searchParams.delete('lang')
    history.replaceState(history.state,'',url)
    const align=()=>{
      if(token!==serial||shown)return
      const target=origin?.anchor?.isConnected?origin.anchor:item.head
      target.focus({preventScroll:true})
      if(origin)window.scrollTo({top:origin.y,behavior:'instant'})
      else item.head.scrollIntoView({block:'center',behavior:'instant'})
    }
    align()
    requestAnimationFrame(align)
  }
  function exit(){
    if(!shown)return
    if(studio){
      const head=shown.item.head
      dismiss()
      head.scrollIntoView({block:'center',behavior:'instant'})
      head.focus({preventScroll:true})
      return
    }
    if(history.state?.workView&&from){history.back();return}
    history.replaceState(null,'','#projects')
    restore()
  }
  function reenter(dest,state){
    const anchor=state.place==='hero'?lift?.querySelector('.build-link'):
      state.place==='journal'?id(state.entryId)?.querySelector('.j-project'):
      state.viaIntro?dest.item.head:dest.item.demo
    return {anchor:anchor||dest.item.head,y:state.y,hash:state.ref,place:state.place}
  }
  function reconcile(){
    const hash=location.hash
    const dest=route.get(hash)||(hash.startsWith('#build-')&&hash.includes('/')?route.get(hash.split('/')[0]):null)
    if(dest){
      if(shown===dest)return
      if(!shown&&history.state?.workView){
        from=reenter(dest,history.state)
      }
      display(dest)
      const position=history.state?.workPosition
      if(position?.hash===hash){
        dest.item.area.scrollTop=position.y
        dest.panel.querySelector('.j-related')?.focus({preventScroll:true})
      }
    }else if(shown){
      if(/^#(?:replays|parking-replay|parking-exit|lift-replay|lift-normal|lift-reset|finpulse-replay|finpulse-logging)$/.test(hash)){
        if(from?.place==='replay'){dismiss();from=null}
        return
      }
      if(from&&hash===from.hash)restore()
      else {dismiss();from=null}
    }
  }
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href^="#"]')
    if(!link||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
    if(shown&&link.matches('.j-related')){
      e.preventDefault()
      const fragment=link.hash
      // If this is the article that opened the project, avoid stacking duplicates.
      if(from?.place==='journal'&&history.state?.entryId===fragment.slice(1)){
        exit()
        return
      }
      history.replaceState({...history.state,workPosition:{hash:location.hash,y:shown.item.area.scrollTop}},'',location.href)
      dismiss()
      from=null
      history.pushState({journalFrom:location.hash},'',fragment)
      id('journal').locate?.()
      const article=id(fragment.slice(1))
      if(article){
        article.tabIndex=-1
        article.focus({preventScroll:true})
        article.scrollIntoView({behavior:'instant',block:'start'})
      }
      return
    }
    if(link.matches('.j-project')&&history.state?.journalFrom?.split('/')[0]===link.hash){
      e.preventDefault()
      history.back()
      return
    }
    if(!route.has(link.hash))return
    e.preventDefault()
    go(route.get(link.hash),link)
  })
  window.openWorkModel=(hash,mode,anchor)=>{
    const dest=route.get(hash)
    if(!dest)return
    if(hash==='#finpulse-demo'){
      const example=mode==='collect'?'fp-flow':'fp-gaps'
      id('finpulse-demo').querySelector('button[aria-controls="'+example+'"]')?.click()
    }
    if(shown===dest)display(dest)
    else go(dest,anchor)
  }
  language.addEventListener('click',()=>{
    if(from?.place==='journal'&&shown&&history.state?.workView)from=reenter(shown,history.state)
    refresh()
  })
  window.dispatchEvent(new Event('work-ready'))
  window.addEventListener('resize',()=>shown?.item.arrange())
  list.classList.add('work-index')
  refresh()
  if(studio){
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&muted.length&&!document.querySelector(':modal')&&!e.defaultPrevented){
        e.preventDefault()
        exit()
      }
    })
    window.previewWorkPage=(index,pageId)=>{
      const item=work[index]
      if(!item)return
      display(item.tabs.find(t=>t.panel.dataset.pageId===pageId||t.mode===pageId)||item.intro,false)
    }
  }else{
    window.addEventListener('popstate',reconcile)
    window.addEventListener('hashchange',reconcile)
    reconcile()
    // Native fragment navigation to a legacy ID can move focus back to the
    // document after the modal opens. Don't steal it from a control in use.
    const restoreInitialFocus=()=>{
      if(shown&&document.activeElement===document.body)shown.button.focus({preventScroll:true})
    }
    requestAnimationFrame(restoreInitialFocus)
    window.addEventListener('load',()=>requestAnimationFrame(restoreInitialFocus),{once:true})
  }
}
