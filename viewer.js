// The same full-resolution reader is used for case studies, photos, projects and journal entries.
;(()=>{
  const link=document.createElement('link')
  link.rel='stylesheet'
  link.href='viewer.css'
  document.head.append(link)
  const sourceFor=src=>{
    const url=new URL(src,document.baseURI)
    if(url.origin!==location.origin||!/^https?:$/.test(url.protocol))return null
    const base=new URL('.',document.baseURI).pathname
    if(!url.pathname.startsWith(base))return null
    const path=url.pathname.slice(base.length)
    return window.PortfolioThumbs?.[path]
  }
  function setImage(img,src,sizes,failed){
    const data=sourceFor(src)
    img.decoding='async'
    img.onerror=()=>{
      if(img.hasAttribute('srcset')){
        img.removeAttribute('srcset')
        img.removeAttribute('sizes')
        img.src=src
      }else failed?.()
    }
    if(data){
      const [width,height,key,variants]=data
      img.width=width
      img.height=height
      img.dataset.catalogSize=''
      if(sizes&&variants.length){
        const list=variants.map(n=>'thumbs/'+key+'-'+n+'.webp '+n+'w')
        if(variants.at(-1)<width*.68)list.push(src+' '+width+'w')
        img.sizes=sizes
        img.srcset=list.join(', ')
      }else{img.removeAttribute('srcset');img.removeAttribute('sizes')}
    }else{
      img.removeAttribute('sizes');img.removeAttribute('srcset')
      if(img.hasAttribute('data-catalog-size')){
        for(const attr of ['width','height','data-catalog-size'])img.removeAttribute(attr)
      }
    }
    img.src=src
  }
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
  const pad=n=>String(n).padStart(2,'0')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  function open({items,index=0,label,trigger,onChange,onClose}){
    if(!items?.length||document.querySelector('#image-viewer'))return
    const t=(en,zh)=>document.documentElement.lang==='zh'?zh:en
    const dialog=document.createElement('dialog')
    dialog.id='image-viewer'
    dialog.setAttribute('aria-labelledby','iv-album')
    dialog.setAttribute('aria-describedby','iv-hint')
    dialog.innerHTML=[
      '<div class="iv-bar"><b id="iv-album"></b><output id="iv-count" aria-live="off"></output>',
      '<div class="iv-tools"><button class="iv-minus">−</button><button class="iv-fit"></button>',
      '<button class="iv-plus">+</button></div><a class="iv-original" target="_blank" rel="noopener"></a>',
      '<button class="iv-close">×</button></div>',
      '<div class="iv-stage"><span class="iv-wait"></span><button class="iv-retry" hidden></button></div>',
      '<div class="iv-caption"><button class="iv-prev">←</button><div aria-live="polite" aria-atomic="true">',
      '<strong></strong><span></span><small></small><div id="iv-hint"></div></div><button class="iv-next">→</button></div>'
    ].join('')
    const get=s=>dialog.querySelector(s)
    const stage=get('.iv-stage'),count=get('#iv-count'),original=get('a')
    const loading=get('.iv-wait'),retry=get('.iv-retry'),fit=get('.iv-fit')
    const hint=get('#iv-hint'),touch=matchMedia('(pointer:coarse)').matches
    const normalHint=touch?
      (items.length>1?t('Swipe to browse · ','左右滑动切图 · '):'')+t('Pinch to zoom','双指缩放'):
      (items.length>1?t('← → Browse · ','← → 切图 · '):'')+t('Click to zoom · Esc to close','点击放大 · Esc 关闭')
    const zoomHint=touch?t('Drag to pan · Double tap to fit','拖动平移 · 双击复位'):t('Drag or Shift + arrows to pan · 0 to fit','拖动或 Shift + 方向键平移 · 0 复位')
    get('#iv-album').textContent=label||t('Images','图片')
    original.textContent=t('Original ↗','原图 ↗')
    retry.textContent=t('Retry image ↻','重新加载 ↻')
    loading.textContent=t('Loading original…','正在加载原图…')
    let img,scale=1,x=0,y=0,animation
    const pointers=new Map()
    let drag,pinch,lastTap
    function control(selector,name,action){
      const b=get(selector)
      b.type='button'
      b.title=name
      b.setAttribute('aria-label',name)
      b.onclick=action
      return b
    }
    const close=control('.iv-close',t('Close image','关闭图片'),()=>dialog.close())
    const prev=control('.iv-prev',t('Previous image','上一张'),()=>show(index-1))
    const next=control('.iv-next',t('Next image','下一张'),()=>show(index+1))
    prev.disabled=next.disabled=items.length<2
    const plus=control('.iv-plus',t('Zoom in','放大'),()=>zoom(scale+.5))
    const minus=control('.iv-minus',t('Zoom out','缩小'),()=>zoom(scale-.5))
    control('.iv-fit',t('Fit image','适应窗口'),()=>zoom(1))
    function repaint(){
      if(!img)return
      const dx=Math.max(0,(img.offsetWidth*scale-stage.clientWidth)/2)
      const dy=Math.max(0,(img.offsetHeight*scale-stage.clientHeight)/2)
      x=clamp(x,-dx,dx)
      y=clamp(y,-dy,dy)
      img.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')'
      stage.classList.toggle('iv-zoomed',scale>1)
      const instructions=scale>1?zoomHint:normalHint
      if(hint.textContent!==instructions)hint.textContent=instructions
      fit.textContent=scale===1?t('Fit','适应'):Math.round(scale*100)+'%'
      fit.title=t('Fit image','适应窗口')+' · '+fit.textContent
      minus.disabled=scale<=1
      plus.disabled=scale>=5
    }
    function zoom(n,px=0,py=0){
      animation?.cancel()
      const target=clamp(n,1,5)
      x=px-(px-x)*target/scale
      y=py-(py-y)*target/scale
      scale=target
      repaint()
    }
    function toggleZoom(e){
      const b=stage.getBoundingClientRect()
      zoom(scale>1?1:2.5,e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2)
    }
    function show(i,first=false){
      index=(i+items.length)%items.length
      pointers.clear();drag=pinch=lastTap=null
      animation?.cancel()
      const item=items[index]
      count.textContent=pad(index+1)+' / '+pad(items.length)
      const name=item.caption||item.alt||count.textContent
      original.href=item.src
      get('.iv-caption strong').textContent=item.tag||''
      get('.iv-caption span').textContent=name
      get('.iv-caption small').textContent=item.exif||''
      retry.hidden=true;loading.hidden=false
      img?.remove()
      const picture=new Image()
      img=picture
      picture.alt=item.alt||name
      picture.draggable=false
      picture.hidden=true
      picture.decoding='async'
      stage.append(picture)
      scale=1;x=y=0;repaint()
      picture.onload=()=>{
        if(picture!==img||!dialog.open)return
        picture.hidden=false;loading.hidden=true
        repaint()
        if(!picture.animate||reduce.matches)return
        const a=first&&trigger?.getBoundingClientRect()
        const b=picture.getBoundingClientRect()
        const visible=a&&a.height>0&&a.width>0&&a.top<innerHeight&&a.bottom>0
        const before=visible?'translate('+(a.x+a.width/2-b.x-b.width/2)+'px,'+(a.y+a.height/2-b.y-b.height/2)+'px) scale('+Math.min(1,a.width/b.width,a.height/b.height)+')':'scale(.985)'
        animation=picture.animate([{transform:before,opacity:.25},{transform:'none',opacity:1}],{duration:visible?245:145,easing:'cubic-bezier(.2,.7,.25,1)'})
      }
      picture.onerror=()=>{
        if(picture!==img)return
        loading.hidden=true;retry.hidden=false
        retry.onclick=()=>{close.focus();show(index)}
      }
      picture.src=item.src
      onChange?.(index)
    }
    const gesture=()=>{
      const [a,b]=pointers.values()
      const bounds=stage.getBoundingClientRect()
      return {cx:(a.x+b.x-bounds.width)/2-bounds.left,cy:(a.y+b.y-bounds.height)/2-bounds.top,
        distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
    }
    stage.onpointerdown=e=>{
      if(e.button!==0||e.target===retry||!retry.hidden||img.hidden)return
      stage.setPointerCapture(e.pointerId)
      animation?.cancel()
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if(pointers.size===1)drag={x:e.clientX,y:e.clientY,left:x,top:y,time:e.timeStamp}
      if(pointers.size===2){
        drag=lastTap=null
        pinch={...gesture(),scale,x,y}
      }
    }
    stage.onpointermove=e=>{
      if(!pointers.has(e.pointerId))return
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if(pinch&&pointers.size===2){
        const {cx,cy,distance}=gesture()
        scale=clamp(pinch.scale*distance/pinch.distance,1,5)
        x=cx-(pinch.cx-pinch.x)*scale/pinch.scale
        y=cy-(pinch.cy-pinch.y)*scale/pinch.scale
        repaint()
      }
      else if(drag&&scale>1){
        x=drag.left+e.clientX-drag.x
        y=drag.top+e.clientY-drag.y
        repaint()
      }
    }
    stage.onpointercancel=()=>{drag=pinch=lastTap=null;pointers.clear()}
    stage.onpointerup=e=>{
      if(!pointers.delete(e.pointerId))return
      if(pinch){
        if(pointers.size<2){
          pinch=null
          const remaining=pointers.values().next().value
          if(remaining)drag={...remaining,left:x,top:y,time:-Infinity,pinched:true}
        }
        return
      }
      if(!drag)return
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y
      if(drag.pinched){drag=null;return}
      const tap=Math.hypot(dx,dy)<6&&e.timeStamp-drag.time<450
      drag=null
      if(tap&&e.pointerType==='mouse')toggleZoom(e)
      else if(tap){
        if(lastTap&&e.timeStamp-lastTap.time<330&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<28){
          toggleZoom(e);lastTap=null
        }else lastTap={time:e.timeStamp,x:e.clientX,y:e.clientY}
      }else if(scale===1&&Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.6&&items.length>1)show(index+(dx>0?-1:1))
    }
    stage.addEventListener('wheel',e=>{
      if(e.ctrlKey||e.metaKey||!e.deltaY||img.hidden)return
      e.preventDefault()
      const b=stage.getBoundingClientRect()
      zoom(scale+(e.deltaY<0?.25:-.25),e.clientX-b.x-b.width/2,e.clientY-b.y-b.height/2)
    },{passive:false})
    dialog.onkeydown=e=>{
      if(e.ctrlKey||e.altKey||e.metaKey)return
      if(e.shiftKey&&scale>1&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        x+=e.key==='ArrowLeft'?64:e.key==='ArrowRight'?-64:0
        y+=e.key==='ArrowUp'?64:e.key==='ArrowDown'?-64:0
        repaint()
      }else if(e.key==='ArrowLeft')prev.click()
      else if(e.key==='ArrowRight')next.click()
      else if(e.key==='Home')show(0)
      else if(e.key==='End')show(items.length-1)
      else if(e.key==='+'||e.key==='=')plus.click()
      else if(e.key==='-')minus.click()
      else if(e.key==='0')fit.click()
      else return
      e.preventDefault()
    }
    const resize=new ResizeObserver(repaint)
    dialog.onclose=()=>{
      resize.disconnect();animation?.cancel();dialog.remove()
      document.documentElement.classList.remove('viewing-image')
      if(onClose)onClose(index)
      else trigger?.closest('a,button')?.focus({preventScroll:true})
    }
    document.body.append(dialog)
    document.documentElement.classList.add('viewing-image')
    dialog.showModal()
    close.focus({preventScroll:true})
    show(index,true)
    resize.observe(stage)
  }
  window.FelixMedia=Object.freeze({setImage,open,sourceFor})
})()
