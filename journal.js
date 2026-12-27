// Shared by the homepage and the Studio preview.
function journalView(root,entries,preview=false){
 const zh=document.documentElement.lang==='zh', t=(cn,en)=>zh?cn:en
 const labels={lab:['实验','Lab'],debug:['调试','Debugging'],build:['制作','Build'],study:['学习','Learning'],review:['复盘','Reflection']}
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
 const rows=entries.filter(e=>preview||!e.hidden).map(entry=>({...entry,stamp:formatter.format(new Date(entry.publishedAt))}))
 const state=root.filters??={topic:'',month:'',q:'',limit:3}
 state.expanded??=new Set()
 state.selected??=new Map()
 const pulse=!preview&&document.querySelector('#ym-study')?.content.querySelector('[data-journal-entry]')?.dataset.journalEntry
 // Entries written before the project selector keep their original links.
 const forEntry=entry=>entry.projectId??(entry.id===root.dataset.parkingEntry?'parking':entry.id===pulse?'finpulse':null)
 if(!preview){
   const connect=()=>{
     document.querySelectorAll('[data-for-work]').forEach(area=>{
       area.querySelector('.j-related')?.remove()
       const matches=rows.filter(row=>forEntry(row)===area.dataset.forWork)
       if(!matches.length)return
       const label=matches.length>1?t('阅读最新日记 ↓','Read latest entry ↓'):t('阅读工程日记 ↓','Read journal ↓')
       const link=add(area,'a','pv-story j-related',label)
       link.href='#entry-'+matches[0].id
       link.title=pick(matches[0].title)
     })
   }
   connect()
   if(!document.querySelector('.work-index'))window.addEventListener('work-ready',connect,{once:true})
 }
 root.replaceChildren()
 const head=add(root,'div','j-head')
 add(head,'h2','',t('工程日记','Engineering Journal'))
 const counter=add(head,'div','j-counter')
 add(counter,'span','',t('记录',rows.length===1?'ENTRY':'ENTRIES'))
 add(counter,'b','',String(rows.length).padStart(2,'0'))
 if(!rows.length){
   add(root,'p','j-blank',t('还没有公开的记录。','No entries published yet.'))
   return
 }
 const bar=add(root,'div','j-bar'),tabs=add(bar,'div','j-tabs')
 bar.hidden=rows.length<2
 if(bar.hidden)state.topic=state.q=state.month=''
 const topics=['',...new Set(rows.map(r=>r.category))]
 for(const k of topics){
   const btn=button(tabs,'',k?category(k):t('全部','All'),()=>{state.topic=k;filter()})
   btn.dataset.topic=k
 }
 const controls=add(bar,'div','j-tools')
 const month=add(controls,'select')
 month.setAttribute('aria-label',t('按发布月份筛选','Publication month'))
 month.add(new Option(t('全部月份','All months'),''))
 for(const k of new Set(rows.map(r=>r.stamp.slice(0,7))))month.add(new Option(k,k))
 month.value=state.month
 month.onchange=()=>{state.month=month.value;filter()}
 const input=add(controls,'input')
 input.type='search';input.placeholder=t('搜索日记…','Search entries…')
 input.setAttribute('aria-label',input.placeholder)
 input.value=state.q
 input.oninput=()=>{state.q=input.value;filter()}
 const list=add(root,'div','j-list')
 const end=add(root,'div','j-end')
 const light=add(root,'dialog','j-zoom')
 light.setAttribute('aria-label',t('查看照片','Photo viewer'))
 const zoomBar=add(light,'div','j-zoom-bar')
 const prev=button(zoomBar,'','←',()=>show(-1)),number=add(zoomBar,'span')
 const next=button(zoomBar,'','→',()=>show(1))
 prev.setAttribute('aria-label',t('上一张','Previous photo'))
 next.setAttribute('aria-label',t('下一张','Next photo'))
 number.setAttribute('aria-live','polite')
 button(zoomBar,'',t('关闭 ×','Close ×'),()=>light.close())
 const photo=add(light,'img'),caption=add(light,'p')
 let album=[],idx=0,selectZoomed
 function show(step){
   idx=(idx+step+album.length)%album.length
   photo.src=album[idx].path
   caption.textContent=photo.alt=pick(album[idx].caption)
   number.textContent=(idx+1)+' / '+album.length
   prev.disabled=next.disabled=album.length===1
   selectZoomed?.(idx)
 }
 light.onkeydown=e=>{if(e.key==='ArrowRight')show(1);if(e.key==='ArrowLeft')show(-1)}
 light.onclick=e=>{if(e.target===light)light.close()}
 let touch
 photo.ontouchstart=e=>{touch=e.touches.length===1?e.touches[0]:null}
 photo.ontouchcancel=()=>{touch=null}
 photo.ontouchend=e=>{
   if(!touch||e.touches.length)return
   const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY
   touch=null
   if(Math.abs(dx)>45&&Math.abs(dx)>1.6*Math.abs(dy))show(dx>0?-1:1)
 }
 function draw(row){
   const article=add(list,'article','j-entry')
   article.id='entry-'+row.id
   const time=add(article,'time')
   time.dateTime=row.publishedAt
   add(time,'b','',row.stamp.slice(0,10).replaceAll('-','.'))
   add(time,'span','',t('发布 ','Posted ')+row.stamp.slice(11,16)+' ET')
   const body=add(article,'div','j-body')
   const meta=add(body,'div','j-meta')
   add(meta,'span','',category(row.category))
   if(row.eventDate)add(meta,'small','',t('记录日期 ','Entry date ')+row.eventDate)
   if(!preview){
     const link=add(meta,'a','',t('复制链接 ↗','Copy link ↗'))
     link.href='#'+article.id
     link.setAttribute('aria-label',t('复制链接','Copy link')+' · '+pick(row.title))
     link.onclick=async e=>{
       if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
       e.preventDefault()
       const url=new URL(location.pathname,location.origin)
       url.searchParams.set('lang',zh?'zh':'en');url.hash=article.id
       try{
         await navigator.clipboard.writeText(url.href)
         link.textContent=t('已复制 ✓','Copied ✓')
         setTimeout(()=>link.textContent=t('复制链接 ↗','Copy link ↗'),1800)
       }catch{prompt(t('复制这篇日记的链接','Copy this link'),url.href)}
     }
   }
   const grid=add(body,'div',row.media.length?'j-grid':'')
   const content=add(grid,'div','j-copy')
   const preferred=zh?0:1,lang=row.title[preferred]?preferred:1-preferred
   content.lang=lang?'en':'zh'
   add(content,'h3','',row.title[lang])
   const p=add(content,'p','',row.body[lang])
   const full=row.body[lang],cut=lang?300:135
   const roll=!preview&&full.length>cut+30
   const actions=add(content,'div','j-actions')
   let note
   if(row.lesson[lang]){
     note=add(content,'div','j-note')
     add(note,'strong','',t('收获','Takeaway'))
     add(note,'p','',row.lesson[lang])
   }
   if(roll){
     const paragraph=full.lastIndexOf('\n',cut)
     const compact=paragraph>cut*.42?full.slice(0,paragraph).trim():
       Array.from(full).slice(0,cut).join('').replace(lang?/\s+\S*$/:/\s+$/,'')+'…'
     const expand=button(actions,'j-read','',()=>{
       const open=!state.expanded.has(row.id)
       if(open)state.expanded.add(row.id)
       else state.expanded.delete(row.id)
       sync()
       if(!open)article.scrollIntoView()
     })
     function sync(){
       const open=state.expanded.has(row.id)
       expand.setAttribute('aria-expanded',String(open))
       expand.textContent=open?t('收起全文 ↑','Show less ↑'):t('阅读全文 ↓','Read full entry ↓')
       p.textContent=open?full:compact
       if(note)note.hidden=!open
     }
     sync()
   }
   if(!preview&&window.FelixCases){
     const key=forEntry(row),page=FelixCases.href(key)
     if(page){
       const title=document.getElementById('build-'+key)?.querySelector('h3')?.textContent.trim()
       const label=t('项目详情','Project details')+(title?' · '+title:'')
       const link=add(actions,'a','j-project',label)
       link.href=page
       link.setAttribute('aria-haspopup','dialog')
     }
   }
   if(!row.media.length)return
   const gallery=add(grid,'div','j-gallery')
   const main=button(gallery,'j-main','',()=>{
     if(window.FelixMedia&&!preview){
       const items=row.media.map(m=>({src:m.path,caption:pick(m.caption)||row.title[lang]}))
       return window.FelixMedia.open({items,index:active,trigger:image,label:pick(row.title),onChange:select})
     }
     album=row.media;idx=active;selectZoomed=select;show(0);light.showModal()
   })
   main.setAttribute('aria-label',t('放大照片','Enlarge photo'))
   const image=add(main,'img'),badge=add(main,'span')
   image.loading='lazy'
   const desc=add(gallery,'div','j-caption')
   const strip=add(gallery,'div','j-strip')
   let active=0
   function select(i){
     active=i;state.selected.set(row.id,i)
     if(window.FelixMedia&&!preview)window.FelixMedia.setImage(image,row.media[i].path,'(max-width: 780px) 92vw, 34vw')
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
 function render(){
   const query=state.q.trim().toLowerCase()
   const matches=rows.filter(r=>(!state.topic||r.category===state.topic)&&r.stamp.startsWith(state.month)&&
     [r.stamp,r.eventDate,category(r.category),...r.title,...r.body,...r.lesson,...r.media.flatMap(m=>m.caption)].join(' ').toLowerCase().includes(query))
   for(const b of tabs.children)b.setAttribute('aria-pressed',String(state.topic===b.dataset.topic))
   list.replaceChildren();end.replaceChildren()
   matches.slice(0,state.limit).forEach(draw)
   if(!matches.length){
     add(end,'span','',t('没有匹配的记录。','No entries found.'))
     button(end,'',t('清除筛选','Clear filters'),()=>{state.topic=state.q=state.month=input.value=month.value='';filter()})
   }else if(matches.length>state.limit){
     button(end,'',t('更早的记录 ↓','Older entries ↓')+'   '+state.limit+' / '+matches.length,()=>{
       state.limit+=5;render()
     })
   }
 }
 function filter(){
   state.limit=3
   if(!preview&&location.hash.startsWith('#entry-'))history.replaceState(null,'','#journal')
   render()
 }
 root.locate=()=>{
   const target=rows.findIndex(r=>'#entry-'+r.id===location.hash)
   if(target<0)return
   if(!document.getElementById('entry-'+rows[target].id)){
     state.topic=state.q=state.month=input.value=month.value=''
     state.limit=target+1;render()
   }
   const entry=document.getElementById('entry-'+rows[target].id)
   entry?.querySelector('.j-read[aria-expanded="false"]')?.click()
   entry?.scrollIntoView({behavior:'instant'})
 }
 render()
}
;(()=>{
 const root=document.getElementById('journal')
 if(!root)return
 let entries
 const draw=()=>{if(entries)journalView(root,entries)}
 document.getElementById('lang').addEventListener('click',draw)
 window.addEventListener('hashchange',()=>{
   if(history.state?.journalAt!==location.hash)root.locate?.()
 })
 async function load(){
   try{
     const r=await fetch('journal.json',{cache:'no-cache'})
     if(!r.ok)throw Error()
     entries=(await r.json()).filter(row=>!row.hidden)
     if(location.hash.startsWith('#entry-')&&!entries.some(row=>location.hash==='#entry-'+row.id))
       history.replaceState(null,'','#journal')
     draw()
     if(location.hash==='#journal')root.scrollIntoView({behavior:'instant'})
     else root.locate?.()
   }catch{
     entries=null
     const retry=document.createElement('button')
     const label=()=>{retry.textContent=document.documentElement.lang==='zh'?'重新加载日记 ↻':'Retry journal ↻'}
     label()
     retry.className='j-retry'
     document.getElementById('lang').addEventListener('click',label)
     retry.onclick=()=>{document.getElementById('lang').removeEventListener('click',label);load()}
     root.replaceChildren(retry)
   }
 }
 load()
})()
