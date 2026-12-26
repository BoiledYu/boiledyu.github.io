// Independent URLs keep editorial copy in the HTML. Studio fields and image order
// follow the current homepage. Only plain text and allowed public media paths leave the template.
;(()=>{
  const id=document.documentElement.dataset.case
  const q=(s,root=document)=>root.querySelector(s)
  const qa=(s,root=document)=>[...root.querySelectorAll(s)]
  let chinese=new URLSearchParams(location.search).get('lang')==='zh'
  const t=(en,zh)=>chinese?zh:en
  const two=n=>String(n).padStart(2,'0')
  function make(tag,cls='',content){
    const e=document.createElement(tag)
    if(cls)e.className=cls
    if(content!=null)e.textContent=content
    return e
  }
  function button(name,cls,fn,text=name){
    const b=make('button',cls,text)
    b.type='button';b.title=name
    b.setAttribute('aria-label',name)
    b.onclick=fn
    return b
  }
  function local(file){
    const u=new URL(file,location.href)
    if(chinese)u.searchParams.set('lang','zh')
    else u.searchParams.delete('lang')
    return u.pathname+u.search+u.hash
  }
  const cnValue=el=>{
    const escaped=el.dataset.z||''
    const literal=make('textarea')
    literal.innerHTML=escaped.replaceAll('<','&lt;')
    return literal.value
  }
  const field=el=>{
    if(!el)return ''
    const cn=cnValue(el),en=el.textContent.trim()
    return t(en||cn,cn||en)
  }
  const labels=qa('[data-cn],[data-z]').map(el=>({el,en:el.textContent,zh:el.dataset.cn||el.dataset.z}))
  const heading=labels.find(({el})=>el.parentElement===q('#project-name'))
  const sun=q('#sun')
  for(let i=0;i<17;i++){
    const a=Math.PI*i/16
    sun.innerHTML+='<path d="M'+[28+9*Math.cos(a),34-9*Math.sin(a)]+'L'+[28+25*Math.cos(a),34-25*Math.sin(a)]+'"/>'
  }
  sun.innerHTML+='<path d="M2 39H54M16 34H40"/>'
  let row,lookupFailed=false,gallery=[],selected=0,tab=0,note,rootTemplate,showPins=true
  const evidence=q('#evidence')
  const mode={frozen:true,gate:false,last:true,time:8,remoteAt:5,lift:1,divider:50}
  function language(){
    document.documentElement.lang=t('en','zh')
    for(const {el,en,zh} of labels)el.textContent=t(en,zh)
    // Let each short Chinese clause move as a unit on narrow screens.
    if(chinese)for(const title of qa('.investigation h2 [data-cn],#build h2 [data-cn]')){
      const clauses=title.textContent.split(/(?<=，)/)
      if(clauses.length>1)title.replaceChildren(...clauses.map(text=>make('span','clause',text)))
    }
    q('.brand').setAttribute('aria-label',t('Felix Sun','孙泽宇'))
    q('#lang').textContent=t('中文','EN')
    q('#lang').setAttribute('aria-label',t('Switch to Chinese','切换到英文'))
    q('#share').title=t('Copy case link','复制案例链接')
    q('.section-nav').setAttribute('aria-label',t('Sections','页内导航'))
    if(heading)q('#project-name').textContent=t(heading.en,heading.zh)
    if(q('.missing-case'))q('.missing-case').textContent=t('This project is no longer listed.','该项目已从作品选中移除。')
    if(row){
      const title=field(q('summary h3',row))
      const tech=field(q('summary .small',row))
      if(title)q('#project-name').textContent=title
      if(tech)q('#project-tech').textContent=tech
      const role=field(q(':scope > .contribution',row))
      q('.role').hidden=!role
      q('#project-role').textContent=role
    }
    const title=q('#project-name').textContent.trim()
    document.title=title+' — '+t('Felix Sun','孙泽宇')
    if(id==='finpulse'&&title.includes(' · ')){
      const [lead,...end]=title.split(' · ')
      q('#project-name').replaceChildren(make('span','product',lead),make('small','',end.join(' · ')))
    }
    for(const a of qa('a[href]')){
      if(a.origin!==location.origin||a.getAttribute('href').startsWith('#'))continue
      a.href=local(a.href)
    }
    if(row||lookupFailed)renderEvidence()
    if(note)renderNote()
    experiment()
    progress()
  }
  q('#lang').onclick=()=>{
    chinese=!chinese
    history.replaceState(null,'',local(location.href))
    q('#share-message').replaceChildren()
    language()
  }
  let copied
  q('#share').onclick=async e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
    e.preventDefault()
    const msg=q('#share-message')
    const url=new URL(local(location.href),location.origin)
    // A shared project link opens at the current section in the current language.
    try{
      await navigator.clipboard.writeText(url.href)
      msg.textContent=t('Link copied','链接已复制')
      clearTimeout(copied)
      copied=setTimeout(()=>msg.replaceChildren(),1800)
    }catch{window.prompt(t('Copy this project link','复制项目链接'),url.href)}
  }
  const sections=qa('.section-nav a')
  function progress(){
    const height=document.documentElement.scrollHeight-innerHeight
    q('#progress').style.transform='scaleX('+Math.max(0,Math.min(1,scrollY/Math.max(1,height)))+')'
    let active=sections[0]
    for(const sec of sections){
      if(sec.hidden)continue
      if(q(sec.hash)?.getBoundingClientRect().top<Math.min(150,innerHeight*.35))active=sec
    }
    if(scrollY>=height-3&&height>0)active=sections.filter(a=>!a.hidden).at(-1)
    for(const sec of sections){
      if(sec===active)sec.setAttribute('aria-current','location')
      else sec.removeAttribute('aria-current')
    }
  }
  let frame
  function updateScroll(){
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;progress()})
  }
  addEventListener('scroll',updateScroll,{passive:true})
  addEventListener('resize',updateScroll)
  new ResizeObserver(updateScroll).observe(q('main'))

  // Callouts belong to the exact photograph. A new photo never inherits another image's labels.
  const pins={
    '473bf3c372f7be44dee9c05f058e2f6a83560b0e':[
      [24,41,'Ultrasonic sensor','超声波传感器','The cardboard wall holds the sensor in place.','传感器固定在纸盒侧壁上。',12,26],
      [55,64,'Breadboard','面包板','The sensor leads and indicators meet on the prototype circuit.','传感器和指示灯接入原型电路。',79,52],
      [59,80,'Arduino','Arduino 控制板','The board sits below the breadboard beside the USB lead.','控制板在面包板下方，旁边是 USB 线。',34,86]
    ],
    '9d3bf3f4f74fa70660dbd50cf3c8d2acf821f6b3':[
      [78,20,'Gate indicator','闸门指示灯','Gate Open is dark in this still image. This is a layout reference.','截图中的 Gate Open 是暗的。原图用来说明界面布局。',92,32],
      [19,55,'P1 distance','P1 测距','The distance and the red and green indicators share one row.','P1 距离与红绿指示灯在同一行。',8,47],
      [19,88,'Entrance','入口','The entrance reading has its own row below P1 and P2.','入口检测独立显示在 P1、P2 下方。',8,78]
    ],
    '9a7b066a7e9542a35b13cfcbda4037706ad90a9a':[
      [33,26,'Elevator','电梯模型','The floor switches sit on the upright beside the car.','楼层开关沿轿厢旁的立柱分布。',9,35],
      [38,63,'FPGA board','FPGA 开发板','The controller connects the model to the controls on the right.','控制板连接左侧模型和右侧操作电路。',23,81],
      [72,65,'Controls','选层和显示','The floor buttons, indicator LEDs and seven-segment display are on the breadboard.','面包板上有选层按钮、指示灯和七段数码管。',88,50]
    ],
    '978436cf612ef552601c2f92b773c320c701c584':[
      [87,17,'CPU temperature','CPU 温度','A current reading alone cannot show how long the temperature stayed high.','单次读数无法反映温度升高持续了多久。',71,31],
      [55,48,'Trend lines','实时曲线','Temperature, CPU load and memory use share one timeline.','温度、CPU 负载和内存用量共用一条时间轴。',37,34],
      [74,80,'Demo data','模拟数据','The device panel identifies this v10 screenshot as a demo.','设备栏标明这张 v10 截图使用模拟数据。',90,72]
    ]
  }
  const sourceTag=fig=>{
    const kind=fig.dataset.sourceType
    if(kind==='demo'||kind==='device')return [fig.dataset.version,kind==='demo'?t('Simulated data','模拟数据'):t('On device','实机截图')].filter(Boolean).join(' · ')
    if(fig.dataset.media.includes('9d3bf3f4f74f'))return t('Original dashboard','仪表盘原图')
    if(pins[fig.dataset.media.slice(14,-4)]&&id!=='finpulse')return t('Prototype','实物原型')
    return t('Project image','项目图片')
  }
  function renderEvidence(){
    evidence.replaceChildren()
    if(!gallery.length){
      const box=make('div','photo-placeholder')
      if(lookupFailed){
        box.append(make('p','',t('Images could not be loaded.','未能载入项目图片。')),button(t('Retry','重试'),'try-again',loadProjects))
      }else{
        const link=make('a','',t('View all current projects ↗','查看当前项目 ↗'))
        link.href=local('index.html#projects');box.append(link)
      }
      evidence.append(box)
      return
    }
    const entries=gallery.map(fig=>({
      src:fig.dataset.media,tag:sourceTag(fig),
      caption:field(q('.media-caption',fig))||q('img',fig).alt||q('#project-name').textContent
    }))
    const item=entries[selected]
    const controls=make('div','figure-tools')
    const count=make('span','',two(selected+1)+' / '+two(entries.length))
    controls.append(make('b','figure-tag',item.tag),count)
    function move(delta,focus){
      selected=(selected+delta+entries.length)%entries.length
      tab=0;renderEvidence()
      if(focus)q('.'+focus,evidence)?.focus({preventScroll:true})
    }
    if(entries.length>1){
      controls.append(button(t('Previous image','上一张'),'case-prev',()=>move(-1,'case-prev'),'←'),
        button(t('Next image','下一张'),'case-next',()=>move(1,'case-next'),'→'))
    }
    const full=button(t('View original image','查看原图'),'view-full',enlarge,t('Zoom ↗','放大 ↗'))
    controls.append(full)
    const stage=make('div','plate-back')
    const plate=make('div','plate')
    const img=new Image()
    const size=window.FelixMedia?.sourceFor(item.src)
    plate.style.setProperty('--ratio',size?size[0]/size[1]:1.5)
    img.alt=item.caption;img.fetchPriority='high'
    const picture=make('a','case-pic')
    picture.href=item.src;picture.target='_blank';picture.rel='noopener'
    picture.setAttribute('aria-label',t('Enlarge image','放大图片')+' · '+item.caption)
    picture.onclick=e=>{
      if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||!window.FelixMedia)return
      e.preventDefault();enlarge(e)
    }
    function enlarge(event){
      if(!window.FelixMedia)return window.open(item.src,'_blank','noopener')
      const restore=event?.currentTarget===picture?'.case-pic':'.view-full'
      FelixMedia.open({items:entries,index:selected,label:document.title.split(' — ')[0],trigger:img,onClose:i=>{
        if(selected!==i){selected=i;tab=0;renderEvidence()}
        q(restore,evidence)?.focus({preventScroll:true})
      }})
    }
    picture.append(img)
    plate.append(picture);stage.append(plate)
    const caption=make('figcaption','case-caption')
    caption.setAttribute('aria-live','polite')
    const markers=pins[item.src.split('/').at(-1).replace(/\.jpg$/,'')]
    const switcher=make('div','case-labels')
    const active=[]
    const legend=make('div','pin-note')
    const overlay=make('div','callouts')
    function explain(n){
      tab=n
      const pin=markers[n]
      if(showPins)legend.replaceChildren(make('strong','',two(n+1)+' / '+t(pin[2],pin[3])),make('span','',t(pin[4],pin[5])))
      else legend.textContent=item.caption
      active.forEach((b,j)=>{
        b.setAttribute('aria-pressed',String(n===j))
        b.parentElement.classList.toggle('current',n===j)
      })
    }
    if(markers){
      plate.append(overlay)
      const toggle=button('','pin-toggle',()=>{showPins=!showPins;refreshMarkers()})
      caption.append(legend,toggle)
      function refreshMarkers(){
        overlay.hidden=!showPins
        const label=showPins?t('Hide labels','隐藏标注'):t('Show labels','显示标注')
        toggle.textContent=toggle.title=label
        toggle.setAttribute('aria-label',label)
        explain(tab)
      }
      markers.forEach((entry,i)=>{
        const [x,y,,,,,left,top]=entry
        const group=make('div','callout')
        group.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M'+left+' '+top+' L'+x+' '+y+'"/><path d="M'+left+' '+top+' L'+x+' '+y+'"/></svg>'
        const dot=make('i')
        dot.style.left=x+'%';dot.style.top=y+'%'
        const pin=button(two(i+1)+' · '+t(entry[2],entry[3]),'pin',()=>explain(i),two(i+1))
        pin.style.left=left+'%';pin.style.top=top+'%'
        group.append(dot,pin);overlay.append(group);active.push(pin)
      })
      refreshMarkers()
    }else caption.append(make('span','',item.caption))
    const failed=()=>{
      stage.replaceChildren(button(t('Reload image ↻','重新加载原图 ↻'),'try-again',()=>renderEvidence()))
      caption.textContent=item.caption
    }
    img.onload=()=>plate.style.setProperty('--ratio',img.naturalWidth/img.naturalHeight)
    if(window.FelixMedia)FelixMedia.setImage(img,item.src,'(max-width: 810px) 93vw, min(51vw, 790px)',failed)
    else{img.onerror=failed;img.src=item.src}
    evidence.append(controls,stage,caption)
    if(entries.length>1){
      const selectedFig=gallery[selected]
      gallery.forEach((fig,i)=>{
        const figLabel=t(fig.dataset.shortEn,fig.dataset.shortZh)||entries[i].caption.split(' · ')[0]
        const b=button(entries[i].tag+' · '+figLabel,'case-select',()=>{
          if(selected!==i){move(i-selected);q('.case-select[aria-pressed=true]',evidence).focus({preventScroll:true})}
        },entries.length>3?two(i+1):figLabel)
        b.setAttribute('aria-pressed',String(fig===selectedFig))
        switcher.append(b)
      })
      evidence.append(switcher)
    }
    evidence.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key)||entries.length<2)return
      e.preventDefault();move(e.key==='ArrowRight'?1:-1,'view-full')
    }
  }

  function experiment(){
    const panel=q('#experiment')
    panel.replaceChildren()
    const visual=make('div','test-visual'),actions=make('div','test-actions'),result=make('p','test-result')
    result.setAttribute('aria-live','polite')
    panel.append(visual,actions,result)
    if(id==='parking'){
      const indicators=[]
      for(const [name,location] of [['LabVIEW',t('Local','本地')],['ThingsBoard',t('Remote','远程')]]){
        const unit=make('div','instrument')
        const dial=make('span','mini-gate')
        dial.innerHTML='<i></i><i></i>'
        const reading=make('strong'),time=make('span','sample-time')
        unit.append(make('small','',location),make('b','',name),dial,reading,time)
        indicators.push({unit,reading,time})
        visual.append(unit)
      }
      const line=make('div','connection')
      line.append(make('span','','MQTT'),make('i'))
      visual.append(line)
      const toggle=button(t('Toggle gate','切换闸门'),'toggle-gate',()=>{
        mode.gate=!mode.gate
        mode.time++
        if(!mode.frozen)sync()
        draw()
      })
      function sync(){mode.last=mode.gate;mode.remoteAt=mode.time}
      const freeze=button(t('Resume updates','恢复更新'),'sync-remote',()=>{
        mode.frozen=!mode.frozen
        if(!mode.frozen)sync()
        draw()
      })
      function draw(){
        indicators.forEach(({unit,reading,time},i)=>{
          const open=i?mode.last:mode.gate
          unit.dataset.open=String(open)
          reading.textContent=open?t('Open','开启'):t('Closed','关闭')
          time.textContent='T + '+two(i?mode.remoteAt:mode.time)+' s'
        })
        const cmd=mode.frozen?t('Resume updates','恢复更新'):t('Freeze display','冻结画面')
        freeze.textContent=freeze.title=cmd
        freeze.setAttribute('aria-label',cmd)
        visual.dataset.frozen=String(mode.frozen)
        const age=mode.time-mode.remoteAt
        panel.dataset.next=mode.frozen&&age>0?'resume':'gate'
        result.textContent=!mode.frozen?
          t('Same time, same state. Toggle the gate to send the next change to both displays.','时间和状态一致。切换闸门，两边都会跟着更新。'):
          age===0?t('The remote display is frozen. Change the gate to see which timestamp moves.','远程画面已冻结。切换闸门，看哪边的时间还会更新。'):
          (mode.gate===mode.last?t('Both show the same state. The remote reading is ','两边状态相同，远程读数仍落后 '):t('The states differ. The remote reading is ','两边状态不同，远程读数落后 '))+age+
          t(' s older. Resume updates to refresh the dashboard.',' 秒。恢复更新后再核对。')
      }
      actions.append(toggle,freeze);draw()
    }else if(id==='lift'){
      const graph=make('div','lift-graph')
      graph.innerHTML='<svg viewBox="0 0 340 128" role="img"><path stroke="#646a7f" stroke-dasharray="4 4" d="M38 22H318M38 107H318"/><g fill="currentColor" font-size="15"><text x="3" y="27">03</text><text x="3" y="111">02</text></g><path class="path-travel" fill="none" stroke="#edff38" stroke-width="4"/><circle cx="316" r="6" fill="#edff38"/></svg>'
      const timer=make('b','clock')
      graph.append(timer)
      const metrics=make('div','bits')
      const cells=[t('Switches','楼层开关'),t('Motor','电机指令'),'FSM'].map(label=>{
        const box=make('div'),v=make('b')
        box.append(make('span','',label),v);metrics.append(box)
        return v
      })
      visual.append(graph,metrics)
      const choices=[t('Moving','上行'),t('Stalled','卡滞'),t('Timeout','超时')]
      const buttons=choices.map((name,k)=>button(name,'',()=>{mode.lift=k;draw()}))
      function draw(){
        const k=mode.lift,seconds=k===2?15:1.7,unit=.43
        const end=107-Math.min(seconds,k===0?seconds:1.15)*unit*85
        const stop=k===0?316:38+278*(1.15/seconds)
        q('.path-travel',graph).setAttribute('d','M38 107L'+stop+' '+end+'H316')
        q('circle',graph).setAttribute('cy',end)
        const label=t('Position in floors over time','轿厢模拟位置随时间变化')
        q('svg',graph).setAttribute('aria-label',label+' · '+choices[k])
        timer.textContent='0 → '+seconds.toFixed(1)+' s'
        cells[0].textContent='000'
        cells[1].textContent=k===2?'00':'10'
        cells[2].textContent=k===2?'TIMEOUT':'UP'
        buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(k===i)))
        result.textContent=[
          t('The car is moving up between floors. No floor switch is active yet.','轿厢在楼层之间继续上行，三个开关都没有触发。'),
          t('The up command is still on, but the position stopped changing at 1.15 s. The switches still read 000.','在第 1.15 秒，位置停止变化。上行指令仍然有效，楼层开关仍为 000。'),
          t('The travel timer reaches 15 s. The simulated controller disables the motor command.','行程计时达到 15 秒，模拟控制器将电机指令归零。')
        ][k]
      }
      actions.append(...buttons);draw()
    }else{
      const points=qa('.ym-plot svg circle[cx]',rootTemplate?.querySelector('#ym-study')?.content||document)
        .map(p=>[Number(p.getAttribute('cx')),Number(p.getAttribute('cy'))]).sort((a,b)=>a[0]-b[0])
      const split=points.findIndex(([x],i)=>i>0&&x-points[i-1][0]>120)
      if(points.length!==12||split<1){
        const a=make('a','',t('Open chart replay ↗','打开曲线回放 ↗'))
        a.href=local('index.html#finpulse-replay')
        panel.replaceChildren(a);return
      }
      const before=points[split-1],after=points[split]
      const shape=points.map((p,i)=>(!i||i===split?'M':'L')+p.join(' ')).join('')
      const graph=make('div','line-chart')
      graph.innerHTML=[
        '<svg viewBox="0 0 620 210" aria-hidden="true"><defs><clipPath id="original-line"><rect width="310" height="210"/></clipPath></defs>',
        '<rect x="210" y="12" width="200" height="170" fill="#363744"/>',
        '<path d="M10 42H610M10 100H610M10 157H610M210 13V182M410 13V182" fill="none" stroke="#696e83" stroke-dasharray="5 6"/>',
        '<path d="'+shape+'" stroke="#6be0b4" stroke-width="4" fill="none"/>',
        '<path d="M'+before.join(' ')+'L'+after.join(' ')+'" stroke="#ff9852" stroke-width="5" clip-path="url(#original-line)"/>',
        ...points.map(([cx,cy])=>'<circle cx="'+cx+'" cy="'+cy+'" r="6" stroke="#6be0b4" fill="#161718" stroke-width="3"/>'),
        '</svg>'].join('')
      const names=make('div','chart-key')
      names.append(make('span','','v8.1'),make('span','','v8.1.1'))
      const times=make('div','chart-times')
      for(const time of ['0','50','100','150'])times.append(make('span','',time+' s'))
      const slider=make('input','compare')
      slider.type='range';slider.min=0;slider.max=100;slider.step=1;slider.value=mode.divider
      slider.setAttribute('aria-label',t('Compare v8.1 on the left with v8.1.1 on the right','拖动对比左侧 v8.1 和右侧 v8.1.1'))
      const rule=make('div','divider','')
      rule.append(make('b','','↔'))
      graph.append(slider,rule)
      visual.append(names,graph,times)
      const options=[[100,t('Before','修复前')],[50,t('Compare','对照')],[0,t('After','修复后')]]
      const buttons=options.map(([n,name])=>button(name,'',()=>{slider.value=n;draw()}))
      actions.append(...buttons)
      function draw(){
        const v=mode.divider=Number(slider.value)
        q('#original-line rect',graph).setAttribute('width',v*6.2)
        rule.style.left=v+'%'
        slider.setAttribute('aria-valuetext',t('Original ','原版 ')+v+'% · '+t('Fixed ','修复后 ')+(100-v)+'%')
        buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(v===options[k][0])))
        result.textContent=v>=67?t('The orange segment joins the endpoints. It can look like continuous cooling.','橙线连接了两端的读数，看起来像持续降温。'):
          v<=33?t('Both endpoint readings are preserved. A blank interval reveals the missing samples.','两端读数都保留了下来。中间留白，说明没有采样。'):
          t('On the left the old chart draws a line. On the right the fix leaves the same interval empty.','左侧旧版跨过缺口连线，右侧新版将同一区间留白。')
      }
      slider.oninput=draw;draw()
    }
  }

  function renderNote(){
    const area=q('#read')
    const pick=pair=>t(pair[1]||pair[0],pair[0]||pair[1])
    const link=make('a','journal-card')
    link.href=local('index.html#entry-'+note.id)
    const body=make('div')
    const tag=make('div','case-kicker',t('Engineering journal','工程日记'))
    const stamp=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Toronto'}).format(new Date(note.publishedAt)).replaceAll('-','.')
    tag.append(make('small','',stamp))
    const text=pick(note.body)
    const start=text.split(/\n\s*\n/)[0]
    const preview=Array.from(start).length>(chinese?120:250)?Array.from(start).slice(0,chinese?110:236).join('')+'…':start
    body.append(tag,make('h2','',pick(note.title)),make('p','',preview),make('b','entry-link',t('Read the entry ↗','阅读日记 ↗')))
    link.append(body)
    const attachment=note.media.find(m=>/^project-media\/[a-f0-9]{40}\.jpg$/.test(m.path))
    if(attachment){
      const photo=new Image()
      photo.alt=pick(attachment.caption)
      photo.loading='lazy'
      if(window.FelixMedia)FelixMedia.setImage(photo,attachment.path,'(max-width: 700px) 90vw, 36vw',()=>photo.remove())
      else photo.src=attachment.path
      link.append(photo)
    }
    area.replaceChildren(link);area.hidden=false
    q('.jump-note').href=link.href
    q('.jump-note').hidden=false
    q('.to-journal').hidden=false
  }
  const cancelled=new AbortController()
  for(const kind of ['wheel','touchstart','pointerdown','keydown'])addEventListener(kind,()=>cancelled.abort(),{once:true,passive:true,signal:cancelled.signal})
  async function loadProjects(){
    lookupFailed=false
    const entries=id==='lift'?null:fetch('journal.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).catch(()=>[])
    try{
      const response=await fetch('index.html',{cache:'no-cache'})
      if(!response.ok)throw Error('Homepage unavailable')
      const inert=make('template')
      inert.innerHTML=await response.text()
      rootTemplate=inert.content
      const rows=qa('#projects > details[data-project-id]',rootTemplate)
      if(!rows.length)throw Error('Missing project data')
      row=rows.find(r=>r.dataset.projectId===id)
      if(!row){
        q('.hero-case').hidden=true
        q('.section-nav').hidden=true
        q('#check').hidden=q('#build').hidden=true
        q('#overview').insertBefore(make('p','missing-case',t('This project is no longer listed.','该项目已从作品选中移除。')),q('.hero-case'))
        q('.next-case').hidden=true
        document.documentElement.dataset.ready='removed'
        cancelled.abort()
        return
      }
      q('.path-number').textContent=two(rows.indexOf(row)+1)
      for(const a of qa('[data-switch]')){
        const pos=rows.findIndex(r=>r.dataset.projectId===a.dataset.switch)
        a.hidden=pos<0
        if(pos>=0)q('small',a).textContent=two(pos+1)
      }
      const next=q('.next-case')
      if(qa('[data-switch]').some(a=>a.hidden&&a.pathname===next.pathname))next.hidden=true
      gallery=qa('figure[data-media]',row).filter(f=>q('img',f)&&/^project-media\/[a-f0-9]{40}\.jpg$/.test(f.dataset.media))
      if(id==='finpulse'){
        const source=q('.project-link',row)?.getAttribute('href')
        const link=q('.case-refs a[href^="https://github.com/"][href$="finpulse-monitor"]')
        if(link){
          if(/^https:\/\/github\.com\/BoiledYu\/[\w.-]+\/?$/i.test(source))link.href=source
          else link.remove()
        }
      }
    }catch{
      lookupFailed=true
    }
    language()
    if(entries){
      const key=id==='parking'?rootTemplate?.querySelector('#journal')?.dataset.parkingEntry:
        rootTemplate?.querySelector('#ym-study')?.content.querySelector('[data-journal-entry]')?.dataset.journalEntry
      const rows=await entries
      if(Array.isArray(rows))note=key&&rows.find(r=>r.id===key)
      if(note)renderNote()
    }
    const hash=location.hash
    // The native fragment jump can happen before the journal exists or before
    // translated headings and the gallery have their final height.
    if(['#check','#build','#read'].includes(hash)&&!cancelled.signal.aborted&&!q(hash).hidden){
      await document.fonts?.ready
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      if(!cancelled.signal.aborted&&location.hash===hash)q(hash).scrollIntoView({behavior:'instant'})
    }
    cancelled.abort()
    document.documentElement.dataset.ready=lookupFailed?'fallback':'yes'
    updateScroll()
  }
  language()
  loadProjects()
})()
