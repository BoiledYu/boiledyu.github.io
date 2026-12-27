// Optional equipment in the standard project sheet. Copy and photographs come from Studio.
;(()=>{
  const t=(en,zh)=>document.documentElement.lang==='zh'?zh:en
  const q=(s,root=document)=>root.querySelector(s)
  const qa=(s,root=document)=>[...root.querySelectorAll(s)]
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
  // Callouts belong to the exact photograph. A new photo never inherits another image's labels.
  const pins={
    '473bf3c372f7be44dee9c05f058e2f6a83560b0e':[
      [24,41,'Ultrasonic sensor','超声波传感器','The cardboard wall holds the sensor in place.','传感器固定在纸盒侧壁上。',12,26],
      [55,64,'Breadboard','面包板','The sensor leads and indicators meet on the prototype circuit.','传感器和指示灯接入原型电路。',79,52],
      [59,80,'Arduino','Arduino 控制板','The board sits below the breadboard beside the USB lead.','控制板在面包板下方，旁边是 USB 线。',34,86]
    ],
    '9d3bf3f4f74fa70660dbd50cf3c8d2acf821f6b3':[
      [78,20,'Gate indicator','闸门指示灯','Gate Open is off in this layout capture; compare it with live LabVIEW signals during testing.','截图中的 Gate Open 为暗态，调试时需对照 LabVIEW 实时信号核对。',92,32],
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
  function annotate(figure){
    const photo=q('img',figure),spots=pins[figure.dataset.media.slice(14,-4)]
    if(!photo||!spots)return
    const frame=photo.closest('a').parentElement
    frame.classList.add('pv-annotated')
    const overlay=make('div','pv-points')
    const label=make('output','pv-point-info')
    label.setAttribute('aria-live','polite')
    const revealLabel=()=>{
      if(!open)return
      requestAnimationFrame(()=>{
        label.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
      })
    }
    const toggle=button('','pv-pins-toggle',()=>{open=!open;refresh();revealLabel()})
    let open=false,selected=0
    const marks=spots.map(([x,y],i)=>{
      const b=button('','pv-pin',()=>{selected=i;refresh();revealLabel()},two(i+1))
      b.style.left=x+'%';b.style.top=y+'%'
      overlay.append(b)
      return b
    })
    frame.append(overlay)
    const cap=q('figcaption',figure)
    cap.hidden=false
    cap.prepend(toggle)
    cap.after(label)
    function fit(){
      const w=photo.clientWidth,h=photo.clientHeight
      if(!w||!h||!photo.naturalWidth)return
      const scale=Math.min(w/photo.naturalWidth,h/photo.naturalHeight)
      overlay.style.width=photo.naturalWidth*scale+'px'
      overlay.style.height=photo.naturalHeight*scale+'px'
    }
    function refresh(){
      toggle.setAttribute('aria-pressed',String(open))
      const name=open?t('Hide labels','隐藏标注'):t('Show labels','查看标注')
      toggle.textContent=toggle.title=name
      toggle.setAttribute('aria-label',name)
      overlay.hidden=label.hidden=!open
      marks.forEach((b,i)=>{
        b.setAttribute('aria-pressed',String(selected===i))
        b.title=t(spots[i][2],spots[i][3])
        b.setAttribute('aria-label',two(i+1)+' · '+b.title)
      })
      const [,,en,zh,detail,explain]=spots[selected]
      label.replaceChildren(make('b','',two(selected+1)+' / '+t(en,zh)),document.createTextNode(t(detail,explain)))
      fit()
    }
    photo.addEventListener('load',fit)
    if(window.ResizeObserver)new ResizeObserver(fit).observe(photo)
    q('#lang').addEventListener('click',refresh)
    refresh()
  }
  function attach(id,section){
    if(!['lift','parking','finpulse'].includes(id))return
    const mode={frozen:true,gate:false,last:true,time:8,remoteAt:5,lift:1,divider:50}
    const rig=make('div','rig')
    rig.dataset.case=id
    const heading=make('div','rig-title'),panel=make('div','pv-test')
    rig.append(heading,panel)
    section.append(rig)
    function update(){
      const name=id==='lift'?t('Floor switches','楼层开关'):id==='parking'?t('Gate signal','闸门信号'):t('Chart comparison','曲线对照')
      heading.replaceChildren(make('b','',name),make('span','',t('Web simulation','网页模拟')))
      experiment()
    }
  function experiment(){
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
      const points=qa('.ym-plot svg circle[cx]',document.querySelector('#ym-study')?.content||document)
        .map(p=>[Number(p.getAttribute('cx')),Number(p.getAttribute('cy'))]).sort((a,b)=>a[0]-b[0])
      const split=points.findIndex(([x],i)=>i>0&&x-points[i-1][0]>120)
      if(points.length!==12||split<1){
        const a=make('a','',t('Open chart replay ↗','打开曲线回放 ↗'))
        a.href='#finpulse-replay'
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
    q('#lang').addEventListener('click',update)
    update()
  }
  // Ordinary blank lines separate sections. Incomplete or free-form text also works.
  function narrative(pane,copy,body,key,kind,pair){
    if(!['lift','parking','finpulse'].includes(key)||!['check','design'].includes(kind)||!body)return
    const [en,zh]=pair(body)
    const content=make('div','pv-narrative')
    body.replaceWith(content)
    const check=kind==='check'
    const standalone=pane.classList.contains('pv-reading')
    pane.classList.add(check?'pv-check':'pv-design')
    if(check){
      if(standalone)pane.classList.remove('pv-reading')
      attach(key,standalone?pane:copy)
    }
    function draw(){
      const parts=t(en,zh).trim().split(/\n\s*\n/).filter(Boolean)
      content.replaceChildren()
      if(!parts.length)return
      if(parts.length>1)content.append(make('h4','',parts.shift()))
      if(check){
        for(const p of parts)content.append(make('p','',p))
        return
      }
      const steps=make('ol','pv-steps')
      for(const part of parts){
        const step=make('li'),lines=part.split('\n')
        if(lines.length>1)step.append(make('b','',lines.shift()))
        step.append(make('p','',lines.join('\n')))
        steps.append(step)
      }
      content.append(steps)
    }
    q('#lang').addEventListener('click',draw)
    draw()
  }
  window.ProjectTools={narrative,annotate}
})()
