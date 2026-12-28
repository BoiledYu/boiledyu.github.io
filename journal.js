// Shared by the homepage index, the dedicated journal.html page (archive, topic notebooks & reader), and the Studio preview.
function journalView(root,entries,preview=false){
 const zh=document.documentElement.lang==='zh', t=(cn,en)=>zh?cn:en
 const isPage=root.dataset.journalPage==='true'
 const labels={lab:['实验','Lab'],debug:['调试','Debugging'],build:['制作','Build'],study:['学习','Learning'],review:['复盘','Reflection']}
 const projectNames={
   lift:['三层电梯控制器','Three-floor elevator'],
   parking:['停车场闸门与车位监控','Parking gate & occupancy'],
   finpulse:['FinPulse · 树莓派系统监控','FinPulse · Raspberry Pi System Monitor']
 }
 const projectShort={
   lift:['电梯项目','Elevator'],
   parking:['停车场项目','Parking'],
   finpulse:['FinPulse','FinPulse']
 }
 const category=k=>labels[k]?t(...labels[k]):k
 const pick=p=>t(...p)||t(p[1],p[0])
 const add=(parent,tag,cls,value)=>{
   const el=document.createElement(tag)
   if(cls)el.className=cls
   if(value!=null)el.textContent=value
   parent.append(el)
   return el
 }
 const button=(parent,cls,value,fn)=>{
   const btn=add(parent,'button',cls,value)
   btn.type='button';btn.onclick=fn
   return btn
 }
 const formatter=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 const pulse=!preview&&(root.dataset.finpulseEntry||document.querySelector('#ym-study')?.content.querySelector('[data-journal-entry]')?.dataset.journalEntry)
 // Entries written before the project selector keep their original links.
 const forEntry=entry=>entry.projectId??(entry.id===root.dataset.parkingEntry?'parking':entry.id===pulse?'finpulse':null)
 // Explicit featured flag from Studio wins; otherwise project-linked entries default to featured.
 const isFeatured=entry=>typeof entry.featured==='boolean'?entry.featured:Boolean(forEntry(entry))
 const normalizeTopic=entry=>{
   const rawTopic=entry.topic
   if(!rawTopic)return null
   if(typeof rawTopic==='string'){
     const text=rawTopic.trim()
     if(!text)return null
     const id=text.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g,'-').replace(/^-|-$/g,'')||'topic'
     return {id,name:[text,text]}
   }
   if(typeof rawTopic==='object'){
     const id=String(rawTopic.id||'').trim()
     const name=Array.isArray(rawTopic.name)
       ?[String(rawTopic.name[0]||'').trim(),String(rawTopic.name[1]||'').trim()]
       :[String(rawTopic.name||id).trim(),String(rawTopic.name||id).trim()]
     if(!id&&!name[0]&&!name[1])return null
     const cleanId=id||(name[1]||name[0]).toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g,'-').replace(/^-|-$/g,'')||'topic'
     return {id:cleanId,name:[name[0]||name[1]||cleanId,name[1]||name[0]||cleanId]}
   }
   return null
 }

 const raw=entries.filter(e=>preview||!e.hidden).map(entry=>({
   ...entry,
   featured:isFeatured(entry),
   topic:normalizeTopic(entry),
   stamp:formatter.format(new Date(entry.publishedAt))
 }))
 // Complete reverse-chronological list for timeline; featured list for editorial highlights.
 const chronoAll=[...raw].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt))
 const rows=chronoAll
 const topicMap=new Map()
 for(const row of chronoAll){
   if(!row.topic)continue
   const existing=topicMap.get(row.topic.id)
   if(existing)existing.items.push(row)
   else topicMap.set(row.topic.id,{id:row.topic.id,name:row.topic.name,items:[row]})
 }
 const topicList=Array.from(topicMap.values())
 const state=root.filters??={topic:'',month:'',q:'',topicOrder:'asc'}
 state.selected??=new Map()

 const entryUrl=(id,withLang=true)=>{
   const params=new URLSearchParams()
   if(withLang&&zh)params.set('lang','zh')
   if(id)params.set('entry',id)
   const qs=params.toString()
   return 'journal.html'+(qs?'?'+qs:'')
 }
 const topicUrl=(topicId,withLang=true)=>{
   const params=new URLSearchParams()
   if(withLang&&zh)params.set('lang','zh')
   if(topicId)params.set('topic',topicId)
   const qs=params.toString()
   return 'journal.html'+(qs?'?'+qs:'')
 }
 const projectUrl=key=>{
   if(!key)return ''
   if(!isPage&&window.FelixCases)return FelixCases.href(key)
   return 'index.html'+(zh?'?lang=zh':'')+'#build-'+key
 }
 const projectTitle=key=>{
   if(!key)return ''
   const domTitle=!isPage&&document.getElementById('build-'+key)?.querySelector('h3')?.textContent.trim()
   return domTitle||(projectNames[key]?t(...projectNames[key]):key)
 }
 const projectBrief=key=>key?(projectShort[key]?t(...projectShort[key]):projectTitle(key)):''

 if(!preview&&!isPage){
   const connect=()=>{
     document.querySelectorAll('[data-for-work]').forEach(area=>{
       area.querySelector('.j-related')?.remove()
       const matches=chronoAll.filter(row=>forEntry(row)===area.dataset.forWork)
       if(!matches.length)return
       const label=matches.length>1?t('阅读最新日记 ↗','Read latest journal ↗'):t('阅读工程日记 ↗','Read journal ↗')
       const link=add(area,'a','pv-story j-related',label)
       link.href=entryUrl(matches[0].id)
       link.title=pick(matches[0].title)
     })
   }
   connect()
   if(!document.querySelector('.work-index'))window.addEventListener('work-ready',connect,{once:true})
 }

 // Shared photo modal fallback when viewer.js is absent (e.g. Studio sandbox).
 const light=document.createElement('dialog')
 light.className='j-zoom'
 light.setAttribute('aria-label',t('查看照片','Photo viewer'))
 const zoomBar=add(light,'div','j-zoom-bar')
 const prevBtn=button(zoomBar,'','←',()=>showZoom(-1)),zoomNum=add(zoomBar,'span')
 const nextBtn=button(zoomBar,'','→',()=>showZoom(1))
 prevBtn.setAttribute('aria-label',t('上一张','Previous photo'))
 nextBtn.setAttribute('aria-label',t('下一张','Next photo'))
 zoomNum.setAttribute('aria-live','polite')
 button(zoomBar,'',t('关闭 ×','Close ×'),()=>light.close())
 const zoomImg=add(light,'img'),zoomCap=add(light,'p')
 let album=[],zoomIdx=0,selectZoomed
 function showZoom(step){
   zoomIdx=(zoomIdx+step+album.length)%album.length
   zoomImg.src=album[zoomIdx].path
   zoomCap.textContent=zoomImg.alt=pick(album[zoomIdx].caption)
   zoomNum.textContent=(zoomIdx+1)+' / '+album.length
   prevBtn.disabled=nextBtn.disabled=album.length===1
   selectZoomed?.(zoomIdx)
 }
 light.onkeydown=e=>{if(e.key==='ArrowRight')showZoom(1);if(e.key==='ArrowLeft')showZoom(-1)}
 light.onclick=e=>{if(e.target===light)light.close()}
 let touch
 zoomImg.ontouchstart=e=>{touch=e.touches.length===1?e.touches[0]:null}
 zoomImg.ontouchcancel=()=>{touch=null}
 zoomImg.ontouchend=e=>{
   if(!touch||e.touches.length)return
   const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY
   touch=null
   if(Math.abs(dx)>45&&Math.abs(dx)>1.6*Math.abs(dy))showZoom(dx>0?-1:1)
 }

 function attachGallery(container,row,lang){
   if(!row.media.length)return
   const gallery=add(container,'div','j-gallery')
   const main=button(gallery,'j-main','',()=>{
     if(window.FelixMedia&&!preview){
       const items=row.media.map(m=>({src:m.path,caption:pick(m.caption)||row.title[lang]}))
       return window.FelixMedia.open({items,index:active,trigger:image,label:pick(row.title),onChange:select})
     }
     album=row.media;zoomIdx=active;selectZoomed=select;showZoom(0);light.showModal()
   })
   main.setAttribute('aria-label',t('放大照片','Enlarge photo'))
   const image=add(main,'img'),badge=add(main,'span')
   image.loading='lazy'
   const desc=add(gallery,'div','j-caption')
   const strip=add(gallery,'div','j-strip')
   let active=0
   function select(i){
     active=i;state.selected.set(row.id,i)
     if(window.FelixMedia&&!preview)window.FelixMedia.setImage(image,row.media[i].path,'(max-width: 780px) 92vw, 720px')
     else image.src=row.media[i].path
     desc.textContent=pick(row.media[i].caption)
     image.alt=desc.textContent||row.title[lang]
     badge.textContent=(row.media.length>1?(i+1)+' / '+row.media.length+'  ':'')+'↗'
     Array.from(strip.children).forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)))
   }
   if(row.media.length>1)row.media.forEach((m,i)=>{
     const thumb=button(strip,'','',()=>select(i))
     const img=add(thumb,'img');img.alt=pick(m.caption)||t('照片 ','Photo ')+(i+1)
     img.loading='lazy'
     if(window.FelixMedia&&!preview)window.FelixMedia.setImage(img,m.path,'90px')
     else img.src=m.path
   })
   select(Math.min(state.selected.get(row.id)||0,row.media.length-1))
 }

 function excerptOf(text,max,wordSafe){
   const clean=text.replace(/\s+/g,' ').trim()
   const chars=Array.from(clean)
   if(chars.length<=max)return clean
   const cut=chars.slice(0,max).join('')
   return (wordSafe?cut.replace(/\s+\S*$/,''):cut.replace(/[，、；：,:;.\s]+$/,''))+'…'
 }

 function copyUrlWithFeedback(btn,urlHref,defaultLabel,promptLabel){
   navigator.clipboard.writeText(urlHref).then(()=>{
     btn.textContent=t('已复制 ✓','Copied ✓')
     setTimeout(()=>btn.textContent=defaultLabel,1800)
   }).catch(()=>prompt(promptLabel,urlHref))
 }

 function openEntry(id){
   if(!isPage){location.assign(entryUrl(id));return}
   const url=new URL(location.href)
   url.searchParams.delete('topic')
   if(id)url.searchParams.set('entry',id)
   else url.searchParams.delete('entry')
   url.hash=''
   history.pushState({entry:id||'',topic:''},'',url)
   journalView(root,entries,false)
   window.scrollTo({top:0,behavior:'instant'})
 }

 function openTopic(topicId){
   if(!isPage){location.assign(topicUrl(topicId));return}
   const url=new URL(location.href)
   url.searchParams.delete('entry')
   if(topicId)url.searchParams.set('topic',topicId)
   else url.searchParams.delete('topic')
   url.hash=''
   history.pushState({entry:'',topic:topicId||''},'',url)
   journalView(root,entries,false)
   window.scrollTo({top:0,behavior:'instant'})
 }

 function renderTopicRail(parent,totalCount){
   const rail=add(parent,'aside','j-swiss-rail')
   const head=add(rail,'div','j-rail-head')
   add(head,'span','j-sec-kicker',t('02 / 专题笔记本','02 / TOPIC NOTEBOOKS'))
   const stack=add(rail,'div','j-topic-stack')
   for(const topic of topicList){
     const a=add(stack,'a','j-topic-pill')
     a.href=topicUrl(topic.id)
     if(isPage)a.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();openTopic(topic.id)}}
     const top=add(a,'div','j-topic-pill-top')
     add(top,'span','j-topic-kicker',t('连续日志流','NOTEBOOK'))
     add(top,'span','j-topic-count',t(String(topic.items.length).padStart(2,'0')+' 篇 →',String(topic.items.length).padStart(2,'0')+' →'))
     add(a,'b','j-topic-name',pick(topic.name))
     const latest=topic.items[0]
     if(latest)add(a,'small','j-topic-date',t('更新于 ','Updated ')+latest.stamp.slice(5,10).replace('-','.'))
   }
   const stats=add(rail,'div','j-rail-stats')
   add(stats,'span','',t('全部记录 · '+String(totalCount).padStart(2,'0')+' 篇',String(totalCount).padStart(2,'0')+' total entries'))
   add(stats,'span','',t('完整收录重点与学习笔记','Highlights & daily notes'))
   return rail
 }

 function renderArticle(parent,row,isPreview,opts={}){
   const preferred=zh?0:1,lang=row.title[preferred]?preferred:1-preferred
   const article=add(parent,'article',opts.stream?'j-article j-stream-card':'j-article')
   article.id='entry-'+row.id
   article.lang=lang?'en':'zh'
   const meta=add(article,'div','j-meta')
   if(opts.stepLabel)add(meta,'span','j-step',opts.stepLabel)
   if(row.featured)add(meta,'span','j-pin',t('★ 重点','★ Featured'))
   add(meta,'span','j-cat',category(row.category))
   if(row.topic&&!opts.hideTopicBadge){
     if(!isPreview){
       const tag=add(meta,'a','j-topic-tag',pick(row.topic.name))
       tag.href=topicUrl(row.topic.id)
       if(isPage)tag.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();openTopic(row.topic.id)}}
     }else add(meta,'span','j-topic-tag',pick(row.topic.name))
   }
   const time=add(meta,'time')
   time.dateTime=row.publishedAt
   add(time,'b','',row.stamp.slice(0,10).replaceAll('-','.'))
   if(row.eventDate)add(meta,'small','',t('记录日期 ','Entry date ')+row.eventDate)
   if(opts.stream&&!isPreview){
     const perm=add(meta,'a','j-stream-perm',t('单篇链接 ↗','Permalink ↗'))
     perm.href=entryUrl(row.id)
     perm.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();openEntry(row.id)}}
   }
   add(article,opts.stream?'h2':'h1',opts.stream?'j-stream-title':'j-article-title',row.title[lang])
   const p=add(article,'div','j-article-body')
   for(const block of row.body[lang].split(/\n\s*\n/).filter(Boolean)){
     add(p,'p','',block.trim())
   }
   if(row.lesson[lang]){
     const note=add(article,'div','j-note')
     add(note,'strong','',t('收获','Takeaway'))
     add(note,'p','',row.lesson[lang])
   }
   const key=forEntry(row)
   if(!isPreview&&key){
     const links=add(article,'div','j-actions')
     const link=add(links,'a','j-project',t('查看关联作品 · ','Related project · ')+projectTitle(key)+' ↗')
     link.href=projectUrl(key)
   }
   attachGallery(article,row,lang)
 }

 // Studio single-entry sandbox preview: always render full reading view directly.
 if(preview){
   root.replaceChildren()
   root.classList.add('j-preview')
   const head=add(root,'div','j-head')
   add(head,'h2','',t('工程日记','Engineering Journal'))
   const counter=add(head,'div','j-counter')
   add(counter,'span','',t('记录',rows.length===1?'ENTRY':'ENTRIES'))
   add(counter,'b','',String(rows.length).padStart(2,'0'))
   const wrap=add(root,'div','j-reader-wrap')
   for(const row of rows)renderArticle(wrap,row,true)
   root.append(light)
   return
 }

 const searchParams=isPage?new URLSearchParams(location.search):null
 const requestedTopic=isPage?(searchParams.get('topic')||''):''
 const requestedId=isPage?(searchParams.get('entry')||(!requestedTopic&&location.hash.startsWith('#entry-')?location.hash.slice(7):'')):''
 const activeRow=requestedId?rows.find(r=>r.id===requestedId):null
 const activeTopic=!activeRow&&requestedTopic?topicMap.get(requestedTopic):null

 // Scheme A: Dedicated Topic Notebook Stream (journal.html?topic=<id>).
 if(isPage&&activeTopic){
   const topicName=pick(activeTopic.name)
   document.title=topicName+' — '+(zh?'专题笔记本 · 孙泽宇':'Topic Notebook · Felix Sun')
   root.replaceChildren()
   const topbar=add(root,'div','j-crumb')
   const backAll=add(topbar,'a','j-back',t('← 全部工程日记','← All journal entries'))
   backAll.href=entryUrl('')
   backAll.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();openEntry('')}}
   const copyLabel=t('复制专题链接 ↗','Copy notebook link ↗')
   const copyBtn=button(topbar,'j-copy-link',copyLabel,()=>{
     const url=new URL(location.href)
     url.searchParams.delete('entry')
     url.searchParams.set('topic',activeTopic.id)
     if(zh)url.searchParams.set('lang','zh')
     else url.searchParams.delete('lang')
     url.hash=''
     copyUrlWithFeedback(copyBtn,url.href,copyLabel,t('复制本专题链接','Copy this notebook link'))
   })

   const head=add(root,'div','j-head j-topic-head')
   const headTitle=add(head,'div','j-head-title')
   add(headTitle,'span','j-head-eyebrow',t('专题笔记本 · 连续学习记录','TOPIC NOTEBOOK · CONTINUOUS LOG'))
   add(headTitle,'h1','',topicName)
   const counter=add(head,'div','j-counter')
   add(counter,'span','',t('笔记',activeTopic.items.length===1?'NOTE':'NOTES'))
   add(counter,'b','',String(activeTopic.items.length).padStart(2,'0'))

   const chrono=[...activeTopic.items].reverse()
   const ordered=state.topicOrder==='desc'?[...activeTopic.items]:chrono
   const firstDate=chrono[0].stamp.slice(0,10).replaceAll('-','.')
   const lastDate=chrono[chrono.length-1].stamp.slice(0,10).replaceAll('-','.')
   const spanText=firstDate===lastDate?firstDate:firstDate+' — '+lastDate

   const wrap=add(root,'div','j-stream-wrap')
   const bar=add(wrap,'div','j-topic-bar')
   add(bar,'span','j-topic-span',t('记录跨度 '+spanText+' · 共 '+chrono.length+' 篇',spanText+' · '+chrono.length+(chrono.length===1?' entry':' entries')))
   if(chrono.length>1){
     const sortGroup=add(bar,'div','j-sort-toggle')
     const ascBtn=button(sortGroup,'',t('从头顺读 (01→'+String(chrono.length).padStart(2,'0')+')','Oldest first (01→'+String(chrono.length).padStart(2,'0')+')'),()=>{
       state.topicOrder='asc';journalView(root,entries,false)
     })
     ascBtn.setAttribute('aria-pressed',String(state.topicOrder!=='desc'))
     const descBtn=button(sortGroup,'',t('最新在前','Newest first'),()=>{
       state.topicOrder='desc';journalView(root,entries,false)
     })
     descBtn.setAttribute('aria-pressed',String(state.topicOrder==='desc'))
   }

   if(chrono.length>1){
     const toc=add(wrap,'nav','j-topic-toc')
     toc.setAttribute('aria-label',t('本专题目录','Notebook contents'))
     ordered.forEach(item=>{
       const num=String(chrono.indexOf(item)+1).padStart(2,'0')
       const a=add(toc,'a','j-toc-chip')
       a.href='#entry-'+item.id
       add(a,'b','',num)
       add(a,'span','',pick(item.title))
     })
   }

   const stream=add(wrap,'div','j-stream')
   ordered.forEach(item=>{
     const num=String(chrono.indexOf(item)+1).padStart(2,'0')
     const step=add(stream,'div','j-stream-node')
     const rail=add(step,'div','j-stream-rail')
     add(rail,'span','j-stream-num',num)
     add(rail,'small','',item.stamp.slice(5,10).replace('-','.'))
     renderArticle(step,item,false,{stream:true,stepLabel:'#'+num,hideTopicBadge:true})
   })

   const otherTopics=topicList.filter(tp=>tp.id!==activeTopic.id)
   const foot=add(wrap,'div','j-stream-foot')
   if(otherTopics.length){
     const others=add(foot,'div','j-other-topics')
     add(others,'span','',t('其他专题：','Other notebooks:'))
     for(const tp of otherTopics){
       const a=add(others,'a','j-topic-tag',pick(tp.name)+' ('+tp.items.length+')')
       a.href=topicUrl(tp.id)
       a.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();openTopic(tp.id)}}
     }
   }
   const backBtn=add(foot,'a','j-all-link',t('← 返回全部工程日记','← Back to full archive'))
   backBtn.href=entryUrl('')
   backBtn.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();openEntry('')}}

   root.append(light)
   return
 }

 // Scheme C: Dedicated Single-Article Reader on journal.html?entry=<id> (with Topic Context Box when part of a topic).
 if(isPage&&activeRow){
   const preferred=zh?0:1,lang=activeRow.title[preferred]?preferred:1-preferred
   document.title=activeRow.title[lang]+' — '+(zh?'工程日记 · 孙泽宇':'Engineering Journal · Felix Sun')
   root.replaceChildren()
   const topbar=add(root,'div','j-crumb')
   const crumbLeft=add(topbar,'div','j-crumb-left')
   const backAll=add(crumbLeft,'a','j-back',t('← 全部工程日记','← All journal entries'))
   backAll.href=entryUrl('')
   backAll.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();openEntry('')}}
   const rowTopic=activeRow.topic?topicMap.get(activeRow.topic.id):null
   if(rowTopic){
     add(crumbLeft,'span','j-crumb-sep','/')
     const toTopic=add(crumbLeft,'a','j-crumb-topic',t('专题：','Notebook: ')+pick(rowTopic.name))
     toTopic.href=topicUrl(rowTopic.id)
     toTopic.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();openTopic(rowTopic.id)}}
   }
   const copyLabel=t('复制本文链接 ↗','Copy link ↗')
   const copyBtn=button(topbar,'j-copy-link',copyLabel,()=>{
     const url=new URL(location.href)
     url.searchParams.delete('topic')
     url.searchParams.set('entry',activeRow.id)
     if(zh)url.searchParams.set('lang','zh')
     else url.searchParams.delete('lang')
     url.hash=''
     copyUrlWithFeedback(copyBtn,url.href,copyLabel,t('复制这篇日记的链接','Copy this link'))
   })

   const wrap=add(root,'div','j-reader-wrap')
   renderArticle(wrap,activeRow,false)

   if(rowTopic){
     const chrono=[...rowTopic.items].reverse()
     const pos=chrono.indexOf(activeRow)+1
     const box=add(wrap,'section','j-series-box')
     box.setAttribute('aria-label',t('同专题笔记','Notes in this topic'))
     const sHead=add(box,'div','j-series-head')
     const sInfo=add(sHead,'div','j-series-info')
     add(sInfo,'span','j-topic-kicker',t('所属专题 · 第 '+pos+' / '+chrono.length+' 篇','TOPIC NOTEBOOK · '+pos+' OF '+chrono.length))
     add(sInfo,'h2','',pick(rowTopic.name))
     const streamLink=add(sHead,'a','j-series-stream',t('连续阅读本专题全部 '+chrono.length+' 篇 →','Read all '+chrono.length+' in stream →'))
     streamLink.href=topicUrl(rowTopic.id)
     streamLink.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();openTopic(rowTopic.id)}}

     const list=add(box,'ol','j-series-list')
     chrono.forEach((item,i)=>{
       const num=String(i+1).padStart(2,'0')
       const li=add(list,'li','j-series-item'+(item.id===activeRow.id?' is-current':''))
       if(item.id===activeRow.id){
         const cur=add(li,'div','j-series-row')
         add(cur,'span','j-series-num',num)
         add(cur,'b','',pick(item.title))
         add(cur,'em','',t('当前阅读','Reading'))
       }else{
         const a=add(li,'a','j-series-row')
         a.href=entryUrl(item.id)
         a.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();openEntry(item.id)}}
         add(a,'span','j-series-num',num)
         add(a,'span','j-series-name',pick(item.title))
         add(a,'time','',item.stamp.slice(0,10).replaceAll('-','.'))
       }
     })
   }

   const idx=rows.indexOf(activeRow)
   const pager=add(wrap,'nav','j-pager')
   pager.setAttribute('aria-label',t('相邻日记','Adjacent entries'))
   const prevRow=rows[idx-1],nextRow=rows[idx+1]
   if(prevRow){
     const a=add(pager,'a','j-page-prev')
     a.href=entryUrl(prevRow.id)
     a.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();openEntry(prevRow.id)}}
     add(a,'small','',t('← 上一篇','← Previous'))
     add(a,'span','',pick(prevRow.title))
   }
   if(nextRow){
     const a=add(pager,'a','j-page-next')
     a.href=entryUrl(nextRow.id)
     a.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();openEntry(nextRow.id)}}
     add(a,'small','',t('下一篇 →','Next →'))
     add(a,'span','',pick(nextRow.title))
   }
   root.append(light)
   return
 }

 if(isPage)document.title=zh?'工程日记 — 孙泽宇':'Engineering Journal — Felix Sun'

 // Shared editorial helpers for Homepage & Archive (Pattern 1 + 3: Swiss 3:9 Index + Hover Photo Preview).
 function drawFeaturedCard(parent,row){
   const preferred=zh?0:1,lang=row.title[preferred]?preferred:1-preferred
   const a=add(parent,'a','j-feat-card'+(row.media.length?' has-thumb':''))
   a.id='feat-'+row.id
   a.href=entryUrl(row.id)
   a.lang=lang?'en':'zh'
   if(isPage)a.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();openEntry(row.id)}}
   if(row.media.length){
     const frame=add(a,'div','j-feat-thumb')
     const img=add(frame,'img')
     img.alt='';img.loading='lazy';img.decoding='async'
     if(window.FelixMedia&&!preview)window.FelixMedia.setImage(img,row.media[0].path,'(max-width: 780px) 92vw, 620px')
     else img.src=row.media[0].path
   }
   const copy=add(a,'div','j-feat-copy')
   const topMeta=add(copy,'div','j-feat-meta')
   const leftMeta=add(topMeta,'div','j-feat-meta-left')
   add(leftMeta,'span','j-pin',t('★ 重点','★ Featured'))
   const key=forEntry(row)
   const subParts=[category(row.category),key?projectBrief(key):'',row.topic?pick(row.topic.name):''].filter(Boolean)
   add(leftMeta,'span','j-feat-sub',subParts.join(' · '))
   const time=add(topMeta,'time')
   time.dateTime=row.publishedAt
   time.textContent=row.stamp.slice(0,10).replaceAll('-','.')
   add(copy,'h4','',row.title[lang])
   add(copy,'p','',excerptOf(row.body[lang],lang?140:76,Boolean(lang)))
   const foot=add(copy,'div','j-feat-cta')
   add(foot,'span','',t('阅读全文 ↗','Read article ↗'))
   if(row.media.length)add(foot,'small','',t(row.media.length+' 张实拍',row.media.length+(row.media.length===1?' photo':' photos')))
 }

 function renderTimelineBlock(parent,listItems,opts={}){
   const main=add(parent,'div','j-swiss-main')
   const years=[...new Set(listItems.map(r=>r.stamp.slice(0,4)))]
   const multiYear=years.length>1
   const hasAnyPhoto=listItems.some(r=>r.media.length>0)

   const head=add(main,'div','j-tl-head')
   const titleWrap=add(head,'div','j-tl-title')
   add(titleWrap,isPage?'h2':'h3','',opts.heading||t('全部工程记录时间轴','Complete Engineering Log'))
   if(!multiYear&&years.length===1)add(titleWrap,'span','j-tl-year',years[0])
   const hint=add(head,'span','j-tl-hint')
   hint.textContent=hasAnyPhoto
     ?t('悬停带 ★ / 图 项可预览实拍 · 共 '+listItems.length+' 篇','Hover photo entries to preview · '+listItems.length+' entries')
     :t('完整按时间顺序记录 · 共 '+listItems.length+' 篇','Chronological index · '+listItems.length+' entries')

   // Pattern 3 real-photo hover preview plate: docks cleanly in the left rail (zero text overlap) or floats above when no rail exists.
   let plate=null,plateImg=null,plateCap=null,plateCount=null
   if(hasAnyPhoto){
     const host=opts.rail||main
     plate=add(host,'div','j-hover-plate'+(opts.rail?' in-rail':''))
     plate.setAttribute('aria-hidden','true')
     const frame=add(plate,'div','j-hover-plate-img')
     plateImg=add(frame,'img')
     plateImg.alt='';plateImg.decoding='async'
     const capBar=add(plate,'div','j-hover-plate-cap')
     plateCap=add(capBar,'span')
     plateCount=add(capBar,'small')
   }
   const hidePlate=()=>{plate?.classList.remove('is-visible')}
   const showPlate=(row,lang)=>{
     if(!plate||!row.media.length){hidePlate();return}
     if(window.FelixMedia&&!preview)window.FelixMedia.setImage(plateImg,row.media[0].path,'260px')
     else plateImg.src=row.media[0].path
     plateCap.textContent=(row.featured?'★ ':'')+row.title[lang]
     plateCount.textContent=t(row.media.length+' 图',row.media.length+'p')
     plate.classList.add('is-visible')
   }

   const groups=multiYear
     ?years.map(y=>({year:y,items:listItems.filter(r=>r.stamp.startsWith(y))}))
     :[{year:'',items:listItems}]

   const listWrap=add(main,'div','j-dim-list')
   listWrap.addEventListener('mouseleave',hidePlate)
   listWrap.addEventListener('focusout',e=>{if(!listWrap.contains(e.relatedTarget))hidePlate()})

   for(const g of groups){
     if(g.year){
       const yHead=add(listWrap,'div','j-year-divider')
       add(yHead,'b','',g.year)
       add(yHead,'span','',String(g.items.length).padStart(2,'0'))
     }
     const ol=add(listWrap,'ol','j-index-list')
     for(const row of g.items){
       const preferred=zh?0:1,lang=row.title[preferred]?preferred:1-preferred
       const li=add(ol,'li','j-index-item'+(row.featured?' is-featured':'')+(row.media.length?' has-photo':''))
       li.id='entry-'+row.id
       const a=add(li,'a','j-index-link')
       a.href=entryUrl(row.id)
       a.lang=lang?'en':'zh'
       if(isPage)a.onclick=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();openEntry(row.id)}}
       a.addEventListener('mouseenter',()=>showPlate(row,lang))
       a.addEventListener('focus',()=>showPlate(row,lang))

       const time=add(a,'time')
       time.dateTime=row.publishedAt
       time.textContent=row.stamp.slice(5,10).replace('-','.')

       const titleEl=add(a,'span','j-index-title')
       if(row.featured)add(titleEl,'i','j-star','★')
       add(titleEl,'b','',row.title[lang])

       const key=forEntry(row)
       const metaParts=[category(row.category)]
       if(row.topic)metaParts.push(pick(row.topic.name))
       else if(key)metaParts.push(projectBrief(key))
       if(row.media.length)metaParts.push(t(row.media.length+' 图',row.media.length+'p'))
       add(a,'span','j-index-meta',metaParts.join(' · '))

       add(a,'span','j-index-arrow','↗')
     }
   }

   if(opts.footerLink){
     const foot=add(main,'div','j-hub-foot')
     const allLink=add(foot,'a','j-all-link',opts.footerLink.label)
     allLink.href=opts.footerLink.href
   }
 }

 // Index view (Homepage or Archive).
 root.replaceChildren()
 const head=add(root,'div','j-head')
 const headLeft=add(head,'div','j-head-title')
 add(headLeft,isPage?'h1':'h2','',t('工程日记','Engineering Journal'))
 const counter=add(head,'div','j-counter')
 add(counter,'span','',t('记录',rows.length===1?'ENTRY':'ENTRIES'))
 add(counter,'b','',String(rows.length).padStart(2,'0'))
 if(!rows.length){
   add(root,'p','j-blank',t('还没有公开的记录。','No entries published yet.'))
   return
 }

 const featuredList=rows.filter(r=>r.featured)

 // Homepage mode: 2-Col Editorial Feature Cards + Swiss 3:9 (Topic Notebooks + Complete Chronological Timeline).
 if(!isPage){
   const shell=add(root,'div','j-hub')
   if(featuredList.length){
     const sec=add(shell,'section','j-group j-featured-group')
     const gHead=add(sec,'div','j-sec-head')
     add(gHead,'span','j-sec-kicker',t('01 / 重点项目手记','01 / FEATURED NOTES'))
     add(gHead,'span','j-sec-hint',t('双栏展板 · 点击进入单篇精读','Editorial highlights · opens full reader'))
     const grid=add(sec,'div','j-featured-grid')
     for(const row of featuredList.slice(0,4))drawFeaturedCard(grid,row)
   }
   const swiss=add(shell,'section','j-swiss-grid'+(topicList.length?'':' no-rail'))
   const rail=topicList.length?renderTopicRail(swiss,rows.length):null
   renderTimelineBlock(swiss,rows.slice(0,12),{
     rail,
     heading:t('全部工程记录时间轴','Complete Engineering Log'),
     footerLink:{
       href:entryUrl(''),
       label:t('进入完整归档与搜索（共 '+rows.length+' 篇） →','Browse full archive & search ('+rows.length+' entries) →')
     }
   })
   return
 }

 // Archive mode on journal.html: filter bar + unified Pattern 1+3 layout.
 const bar=add(root,'div','j-bar'),tabs=add(bar,'div','j-tabs')
 bar.hidden=rows.length<2
 const hasFeatured=featuredList.length>0&&featuredList.length<rows.length
 const topics=['',...(hasFeatured?['__featured']:[]),...new Set(rows.map(r=>r.category))]
 for(const k of topics){
   const label=k==='__featured'?t('重点','Featured'):k?category(k):t('全部','All')
   const btn=button(tabs,'',label,()=>{state.topic=k;renderArchive()})
   btn.dataset.topic=k
 }
 const controls=add(bar,'div','j-tools')
 const month=add(controls,'select')
 month.setAttribute('aria-label',t('按发布月份筛选','Publication month'))
 month.add(new Option(t('全部月份','All months'),''))
 for(const k of new Set(rows.map(r=>r.stamp.slice(0,7))))month.add(new Option(k,k))
 month.value=state.month
 month.onchange=()=>{state.month=month.value;renderArchive()}
 const input=add(controls,'input')
 input.type='search';input.placeholder=t('搜索日记标题、专题或正文…','Search journal or topics…')
 input.setAttribute('aria-label',input.placeholder)
 input.value=state.q
 input.oninput=()=>{state.q=input.value;renderArchive()}

 const archiveBody=add(root,'div','j-hub')
 function renderArchive(){
   const query=state.q.trim().toLowerCase()
   const isUnfiltered=!state.topic&&!state.month&&!query
   const matches=rows.filter(r=>(!state.topic||(state.topic==='__featured'?r.featured:r.category===state.topic))&&r.stamp.startsWith(state.month)&&
     [r.stamp,r.eventDate,category(r.category),...(r.topic?r.topic.name:[]),...r.title,...r.body,...r.lesson,...r.media.flatMap(m=>m.caption)].join(' ').toLowerCase().includes(query))
   for(const b of tabs.children)b.setAttribute('aria-pressed',String(state.topic===b.dataset.topic))
   archiveBody.replaceChildren()
   if(!matches.length){
     const empty=add(archiveBody,'div','j-end')
     add(empty,'span','',t('没有匹配的记录。','No entries found.'))
     button(empty,'',t('清除筛选','Clear filters'),()=>{state.topic=state.q=state.month=input.value=month.value='';renderArchive()})
     return
   }
   if(isUnfiltered&&featuredList.length){
     const sec=add(archiveBody,'section','j-group j-featured-group')
     const gHead=add(sec,'div','j-sec-head')
     add(gHead,'span','j-sec-kicker',t('01 / 重点项目手记','01 / FEATURED NOTES'))
     add(gHead,'span','j-sec-hint',t('精选复盘与调试','Highlights & deep dives'))
     const grid=add(sec,'div','j-featured-grid')
     for(const row of featuredList)drawFeaturedCard(grid,row)
   }
   const showRail=isUnfiltered&&topicList.length>0
   const swiss=add(archiveBody,'section','j-swiss-grid'+(showRail?'':' no-rail'))
   const rail=showRail?renderTopicRail(swiss,rows.length):null
   renderTimelineBlock(swiss,matches,{
     rail,
     heading:isUnfiltered?t('全部工程记录时间轴','Complete Engineering Log'):t('筛选结果','Filtered Entries')
   })
 }
 renderArchive()
}
;(()=>{
 const root=document.getElementById('journal')
 if(!root)return
 const isPage=root.dataset.journalPage==='true'
 let entries
 const draw=()=>{if(entries)journalView(root,entries)}
 document.getElementById('lang')?.addEventListener('click',draw)
 window.addEventListener('popstate',()=>{if(isPage)draw()})
 window.addEventListener('hashchange',()=>{
   if(!isPage&&location.hash.startsWith('#entry-')&&entries){
     const id=location.hash.slice(7)
     if(entries.some(r=>r.id===id)){
       const zh=document.documentElement.lang==='zh'
       location.assign('journal.html?'+(zh?'lang=zh&':'')+'entry='+id)
     }
   }else if(isPage&&!new URLSearchParams(location.search).get('topic'))draw()
 })
 async function load(){
   try{
     const r=await fetch('journal.json',{cache:'no-cache'})
     if(!r.ok)throw Error()
     entries=(await r.json()).filter(row=>!row.hidden)
     if(!isPage&&location.hash.startsWith('#entry-')){
       const id=location.hash.slice(7)
       if(entries.some(r=>r.id===id)){
         const zh=document.documentElement.lang==='zh'
         location.replace('journal.html?'+(zh?'lang=zh&':'')+'entry='+id)
         return
       }
       history.replaceState(null,'','#journal')
     }
     draw()
     if(!isPage&&location.hash==='#journal')root.scrollIntoView({behavior:'instant'})
   }catch{
     entries=null
     const retry=document.createElement('button')
     const label=()=>{retry.textContent=document.documentElement.lang==='zh'?'重新加载日记 ↻':'Retry journal ↻'}
     label()
     retry.className='j-retry'
     document.getElementById('lang')?.addEventListener('click',label)
     retry.onclick=()=>{document.getElementById('lang')?.removeEventListener('click',label);load()}
     root.replaceChildren(retry)
   }
 }
 load()
})()
