// The replays are local simulations using the original project geometry and plotted samples.
const byId=id=>document.getElementById(id)
export const text=(node,value)=>{if(node.textContent!==String(value))node.textContent=value}
const t = (en,cn) => document.documentElement.lang === 'zh' ? cn : en
const two = n => String(n).padStart(2,'0')
const clip = (x,lo,hi) => Math.min(hi,Math.max(lo,x))
const make = (tag,cls,text) => {
  const el = document.createElement(tag)
  if (cls) el.className = cls
  if (text != null) el.textContent = text
  return el
}
const btn = (text,click) => {
  const el=make('button','',text)
  el.type='button'
  el.onclick=click
  return el
}
function svg(parent,tag,attrs){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag)
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
  parent.append(el)
  return el
}
// Preserve pattern and use references. Keep the copy outside the original model's selectors.
function diagram(id){
  const copy=byId(id).cloneNode(true)
  copy.querySelector('#hits')?.remove()
  for(const el of [copy,...copy.querySelectorAll('*')]){
    if(el.id)el.id='re-'+el.id
    for(const key of ['fill','stroke','href']){
      const v=el.getAttribute(key)
      if(v?.startsWith('url(#')||key==='href'&&v?.startsWith('#'))el.setAttribute(key,v.replace('#','#re-'))
    }
    if(el.hasAttribute('class'))el.setAttribute('class',[...el.classList].map(c=>'re-'+c).join(' '))
    for(const key of ['data-z','data-z-aria','tabindex','aria-label','role'])el.removeAttribute(key)
  }
  copy.setAttribute('aria-hidden','true')
  return copy
}

function parkingCase(type){
  const plan=type==='last'?lastParkingPlan:parkingPlan(1,type!=='out')
  const {bay,enter,manual,duration,detected,opened,passed,changed}=plan
  const key='P'+(bay+1), probe=enter?0:1, sensor=enter?'A':'B'
  const goal=duration, init=plan.at(0), after=plan.at(duration)
  const pct=n=>Math.round(n*100/3)+'%'
  const cm=n=>n>=180?'≥180 cm':n+' cm'
  const read=ms=>{
    const s=plan.at(ms)
    const distances=sensors.map((_,k)=>bayDistance(s.poses,k))
    return {...s,distances,d:distances[bay+2],beam:distances[probe],deg:Math.round(s.raised*90)}
  }
  // Find the first visible 79 cm sample on this path, without assuming a physical switch point.
  let lo=passed,hi=duration
  if(enter)while(hi-lo>1){
    const mid=(lo+hi)>>1
    if(read(mid).d<80)hi=mid
    else lo=mid
  }
  const threshold=hi
  const stages=enter?
    [[detected,t('Detect','检测'),0],[opened,manual?t('Ready','放行'):t('Open','抬杆'),1],
     [passed,t('Cross','过闸'),2],[threshold,t('Align','入位'),3],[goal,t('Park','停稳'),4]]:
    [[0,t('Parked','停稳'),4],[changed,t('Back out','倒车'),3],[detected,t('Detect','检测'),0],
     [passed,t('Cross','过闸'),2],[goal,t('Exit','离场'),1]]
  const tracks=[
    [t(sensor+' sensor',sensor+(enter?' 入口':' 出口')),s=>s.beam,180,cm],
    [t('Gate','闸杆'),s=>s.deg,90,n=>n+'°'],
    [t('On site','场内车辆'),s=>s.onSite,Math.max(init.onSite,after.onSite),String,true],
    [t(key+' range',key+' 测距'),s=>s.d,180,cm],
    [t('Parked','已停稳'),s=>s.parked,Math.max(init.parked,after.parked),String,true]
  ]
  const name=t('Bay ','车位 ')+key
  const question=enter?
    t('The car is inside. Why is occupancy still '+pct(init.parked)+'?','车已进场，为什么占用率还是 '+pct(init.parked)+'？'):
    t('How can '+key+' be free before the car leaves?','车还没出场，为什么 '+key+' 已经空了？')
  function story(ms,s){
    if(enter&&ms>=changed)return [
      t(key+' is occupied. The count catches up.',key+' 已停稳，占用数加一。'),
      t('The parking manoeuvre has ended. '+s.parked+' of 3 bays are occupied, rounded to '+pct(s.parked)+'. '+(3-s.parked)+' available.',
        '入位动作结束，模型才更新占用标记。'+s.parked+' / 3 取整为 '+pct(s.parked)+'，还剩 '+(3-s.parked)+' 个空位。')]
    if(enter&&ms>=passed)return ms>=threshold?[
      t('The car is close. It is still moving.','测距已缩短，车还在动。'),
      t('At '+cm(s.d)+', the simulated sensor lights up. The bay stays free until the car finishes parking.',
        key+' 模拟测距为 '+cm(s.d)+'，接近灯已亮。还要等车辆停稳，车位才会计入占用。')]:[
      t('One more car on site. No new bay occupied.','场内多了一辆车，停稳数没变。'),
      t('The car has cleared the gate but is still in the aisle. Follow '+key+' as it turns in.',
        '车辆越过闸门，仍在车道里。看 '+key+' 的测距，等车转入车位后再对照占用率。')]
    if(!enter&&ms<changed)return [
      t(key+' still counts as occupied.',key+' 仍计入占用。'),
      t('This model frees the bay when the car finishes reversing into the aisle.','模型等车辆倒出车位、进入车道后，才释放这个车位。')]
    if(!enter&&ms>=passed)return [
      t('The car has left the site.','车辆已通过出口。'),
      t('The on-site count drops by one. The free-bay count already changed when the car reversed out.',
        '场内车辆数减一。车位在倒车出库时已经释放，所以此刻空位数不再变化。')]
    if(!enter&&ms<detected)return [
      t(key+' is free, but the car is still inside.',key+' 已空，车仍在场内。'),
      t('The car has backed out. Only crossing the exit will reduce the on-site count.',
        '车已经倒进车道，空位数加一。只有通过出口，场内车辆数才会减一。')]
    if(ms>=opened)return [
      t('Green means the car can cross.','绿灯亮起，允许通行。'),
      t('The arm is at 90°. The on-site count changes only when the whole crossing is complete.',
        '闸杆到达 90°。等车辆通过闸门，场内车辆数才会变化。')]
    if(ms>=detected)return [
      t('Sensor '+sensor+' sees the car.',(enter?'入口':'出口')+'传感器 '+sensor+' 检测到车。'),
      manual?t('The gate was already open in remote mode. No automatic lift is needed.','远程模式下闸杆已打开，这次行程跳过自动抬杆。'):
      t('The car waits while the arm rises. A detection alone changes neither count.',
        '车在闸前等待。检测到车辆时，场内车辆数和已停稳数都不会改变。')]
    return [t('The car approaches sensor A.','车辆驶向入口 A。'),t('Watch the entry range fall as the car reaches the barrier.','看入口测距如何随车辆接近而变小。')]
  }
  function mount(root){
    const yard=diagram('yard')
    root.append(yard)
    const get=x=>yard.querySelector('#re-'+x)
    const ray=svg(yard,'path',{class:'re-ray',fill:'none','stroke-width':3,stroke:'#edff38','stroke-dasharray':'7 5'})
    const ring=svg(yard,'rect',{fill:'none',stroke:'#edff38','stroke-width':4,rx:4})
    const cars=bays.map((_,i)=>get('car'+i)),lights=bays.map((_,i)=>get('bay'+i))
    const probes=sensors.map((_,i)=>get('probe'+i))
    const arm=get('boom'),red=get('redlight'),green=get('greenlight')
    return (s,channel)=>{
      drawBoom(arm,red,green,s.raised)
      s.poses.forEach((pose,i)=>{
        drawCar(cars[i],pose)
        lights[i].setAttribute('fill',s.flags[i]?'#ff3838':'#39ed80')
      })
      probes.forEach((p,k)=>p.classList.toggle('re-near',s.distances[k]<80))
      const k=channel===0?probe:bay+2
      const x=sensors[k],y=k<2?214:53
      const box=channel===1?[160,60,106,64]:channel===2?[92,230,224,105]:
        channel===4?[bays[bay]-53,66,106,128]:[x-25,y-15,50,30]
      ;['x','y','width','height'].forEach((a,i)=>ring.setAttribute(a,box[i]))
      ray.setAttribute('d',channel===0||channel===3?'M'+x+' '+(y+10)+'V'+Math.min(392,y+s.distances[k]):'')
    }
  }
  return {
    title:question,meta:name+' · '+(manual?t('Remote','远程'):t('Auto','自动'))+' / '+(enter?t('Entry','入场'):t('Exit','离场')),
    duration,stages,tracks,read,story,mount,start:enter?2:1,units:2,
    metrics:[[t('On site','场内车辆'),s=>s.onSite],[t('Parked','已停稳'),s=>s.parked],[t('Occupancy','占用率'),s=>pct(s.parked)],[t('Free','空位'),s=>3-s.parked]],
    guide:[
      t('The simulated range is measured from '+sensor+' to the nearest car along its beam. A shorter range means a closer car.',
        '从 '+sensor+' 沿探测方向测到最近的车身。数值越小，车离传感器越近。'),
      t('At 90° the light turns green. With remote control the arm stays raised for the whole trip.',
        '闸杆到 90° 时亮绿灯。远程模式下，闸杆在行程开始前已抬起，全程保持开启。'),
      t('The counter changes when the car clears the barrier. Cars in the aisle are on site too.',
        '模型在车辆完全过闸时更新计数。车道里的车辆也算在场内。'),
      t('The browser computes this from the car outline. Below 80 cm the simulated proximity light turns on. That threshold belongs to this demo.',
        '网页按车身轮廓计算距离。低于 80 cm 时亮接近灯，这只是网页的显示阈值。'),
      t('This count changes after the car parks or backs out. Divide by three to get the simulated occupancy.',
        '停稳时加一，倒出时减一。用已停稳数除以三个模拟车位，得到占用率。')
    ],
    foot:t('I used LabVIEW to detect occupied bays from ultrasonic readings. ThingsBoard showed P1 and P2. P3, readings and timing here are simulated.',
      '实物项目中，我用 LabVIEW 根据超声波测距判断车位占用。ThingsBoard 显示 P1、P2。这里的 P3、读数和时序来自网页模拟。')
  }
}
function liftCase(mode){
  const home=mode==='home',stall=mode==='stall'
  const {speed,switchZone,timeout}=liftLimits
  const jam=1150,cut=timeout*1000
  const stuck=2+jam*speed/1000
  const start=home?stuck:2,target=home?1:3
  const duration=stall?cut:Math.ceil(Math.abs(target-start)/speed*1000)
  const nearEnd=duration-Math.floor(switchZone/speed*1000)
  const middle=Math.round((stuck-2)/speed*1000)
  function read(ms){
    const arrived=ms>=duration
    const position=stall&&ms>=jam?stuck:arrived?target:start+(home?-1:1)*speed*ms/1000
    const floor=[1,2,3].find(n=>Math.abs(n-position)<switchZone)||0
    const state=arrived?(stall?'TIMEOUT':'IDLE'):home?'HOME':ms===0?'IDLE':'UP'
    const motor=state==='UP'?'10':state==='HOME'?'01':'00'
    const bits=[1,2,3].map(n=>Number(floor===n)).join('')
    const elapsed=arrived&&!stall?0:Math.floor(ms/100)/10
    return {ms,position,floor,bits,state,motor,elapsed,jammed:stall&&ms>=jam&&!arrived}
  }
  const stages=stall?
    [[0,t('Start','起点'),0],[jam,t('Stall','卡滞'),1],[10000,t('Waiting','等待'),4],[cut-100,'14.9 s',3],[cut,t('Cutoff','超时'),3]]:
    home?[[0,t('Reset','复位'),3],[middle,t('Level 2','经二层'),1],[middle+300,t('Down','下行'),0],[nearEnd,t('Switch','到层'),2],[duration,t('Home','停稳'),3]]:
    [[0,t('Start','起点'),1],[150,t('Depart','上行'),3],[jam,t('Travel','途中'),0],[nearEnd,t('Switch','到层'),2],[duration,t('Stop','停稳'),3]]
  function story(ms,s){
    if(s.state==='TIMEOUT')return [
      t('15.0 s. The motor command drops to 00.','15.0 秒，电机指令变成 00。'),
      t('The car never reached level 3. TIMEOUT latches the fault. Choose Reset to trace a separate return to level 1.',
        '轿厢没有到达三楼，控制器进入超时保护。选择「复位」可以单独查看回到一楼的过程。')]
    if(s.state==='IDLE'&&ms>0)return [
      t('Stopped at level '+target+'.','轿厢已在'+(home?'一':'三')+'楼停稳。'),
      t('The motor is off. The floor switch stays active and the travel timer resets to zero.',
        '电机关闭，到层开关保持有效，行程计时清零。')]
    if(home&&s.floor===2)return [
      t('The car passes level 2.','轿厢经过二楼。'),
      t('S2 is active, but the reset destination is level 1. The controller keeps driving down.',
        '二楼开关 S2 有信号，但复位目标是一楼。控制器继续下行。')]
    if(s.floor===target)return [t('S'+target+' has just switched on.','到层开关 S'+target+' 已触发。'),
      t('The car has entered the sensing zone and will stop at its target position.','轿厢已进入目标层的检测区，抵达目标位置时会停止。')]
    if(home)return [
      t('Reset starts a new trip to level 1.','手动复位，开始回到一楼。'),
      t('In this example the obstruction is cleared. HOME commands 01 for downward travel, with a fresh timer.',
        '这段模拟假设卡滞已解除。复位让控制器进入 HOME，发出下行指令 01，并重新计时。')]
    if(!ms)return [t('The car is waiting at level 2.','轿厢停在二楼。'),
      t('Only the middle switch is on. Requesting level 3 starts the travel timer.','只有中间的开关亮。选择三楼后，行程计时开始。')]
    if(s.jammed)return [
      ms>=cut-100?t('Last 0.1 s. The up command is still on.','最后 0.1 秒，上行指令仍有效。'):
        t('The car has stopped moving. The timer is still running.','轿厢不动了，计时器仍在走。'),
      t('The timer started at departure. All three switches are off. The 10 command requests upward travel but cannot confirm movement.',
        '计时从出发时算起。三个楼层开关都没有信号，10 代表上行指令，无法证明轿厢正在移动。')]
    return [t('The car is moving toward level 3.','轿厢正在上行。'),
      t('Compare the position trace with the motor command. Between floors all three switches normally read zero.',
        '对照位置和电机指令。行驶在两层之间时，三个楼层开关都为零是正常的。')]
  }
  function mount(root){
    const art=diagram('art')
    art.setAttribute('viewBox','45 0 435 536')
    const field=make('div','rp-lift')
    const panel=make('div','rp-floor')
    field.append(art,panel)
    const tag=make('b','rp-alarm')
    const shaft=svg(panel,'svg',{viewBox:'0 0 212 236','aria-hidden':'true'})
    const lights=[3,2,1].map((n,i)=>{
      const y=33+i*82
      svg(shaft,'line',{x1:28,x2:196,y1:y,y2:y,stroke:'#b6c0ff','stroke-dasharray':'5 4','stroke-width':2})
      svg(shaft,'text',{x:28,y:y-11}).textContent='S'+n
      svg(shaft,'text',{x:167,y:y-11}).textContent='0'+n
      return svg(shaft,'circle',{cx:36,cy:y,r:9,stroke:'#101010','stroke-width':2})
    })
    svg(shaft,'path',{d:'M82 9V220M138 9V220',fill:'none',stroke:'white','stroke-width':3})
    const cabin=svg(shaft,'g',{})
    svg(cabin,'rect',{x:87,y:-19,width:46,height:38,fill:'#edff38',stroke:'#101010','stroke-width':3})
    svg(cabin,'path',{d:'M110 -18V18',stroke:'#101010','stroke-width':2})
    panel.append(tag);root.append(field)
    const ropes=art.querySelector('#re-ropes').children
    const car=art.querySelector('#re-car'),alarm=art.querySelector('#re-beacon')
    const lamps=[1,2,3].map(n=>art.querySelector('#re-sw'+(n-1)))
    return (s,focus)=>{
      const p=s.position
      Array.from(ropes).forEach((e,i)=>{
        const x=-13+7*i
        e.setAttribute('d','M'+pt(x,0,398)+' L'+pt(x,0,135+(p-1)*115))
      })
      car.setAttribute('transform','translate(0 '+(-32-(p-1)*115)+')')
      cabin.setAttribute('transform','translate(0 '+(197-(p-1)*82)+')')
      lights.forEach((light,i)=>{
        light.setAttribute('fill',s.floor===3-i?'#edff38':'#11132a')
        light.setAttribute('stroke',focus===1&&i===1||focus===2&&3-i===target?'#edff38':'#0a1238')
        lamps[i].classList.toggle('re-on',s.floor===i+1)
      })
      tag.dataset.alert=String(s.jammed||s.state==='TIMEOUT')
      text(tag,s.jammed?'STALL':s.state)
      alarm.setAttribute('fill',s.state==='TIMEOUT'?'#ff4628':'#181d36')
    }
  }
  const on=n=>n?'1':'0',timer=n=>n.toFixed(1)+' s'
  return {
    title:stall?t('When does the controller stop driving the motor?','轿厢卡住，电机指令何时归零？'):
      home?t('What happens after a reset?','按下复位后，轿厢去哪里？'):t('How does a normal trip end?','正常到层时，电梯如何停止？'),
    meta:home?t('Return to 01','复位至一楼'):'02 → 03 / FPGA',duration,stages,read,mount,story,units:2,start:stall?3:home?1:2,
    ticks:home?[middle-60,middle+61]:[1,61],
    metrics:[['FSM',s=>s.state],[t('Motor','电机'),s=>s.motor],['SW',s=>s.bits],[t('Timer','计时'),s=>timer(s.elapsed)]],
    tracks:[
      [t('Position','模拟位置'),s=>s.position-1,2,n=>(n+1).toFixed(2)],
      ['S2',s=>Number(s.floor===2),1,on,true],
      ['S'+target,s=>Number(s.floor===target),1,on,true],
      [t('Motor','电机指令'),s=>Number(s.motor!=='00'),1,n=>n?home?'01':'10':'00',true],
      [t('Timer','行程计时'),s=>s.elapsed,timeout,timer]
    ],
    guide:[
      t('Position is drawn in floor units. A flat segment while a drive command is active shows the simulated stall.',
        '位置用楼层表示。电机有指令而位置曲线变平，说明模拟轿厢卡住了。'),
      t('S2 is the middle switch. A brief pulse on the way down marks level 2.','S2 是二楼开关。复位下行时，它会在轿厢经过二楼时短暂亮起。'),
      t('S'+target+' is the switch at the destination. It stays low if the car never reaches that level.',
        'S'+target+' 是目标层的开关。轿厢没有到达这一层时，它会一直为零。'),
      t('10 commands up, 01 commands down, 00 disables the motor. Read the position trace to check for movement.',
        '10 上行，01 下行，00 关闭电机。是否真的在移动，还要看位置曲线。'),
      t('The web model times the whole trip, including motion before the stall. It cuts the drive at 15 seconds.',
        '网页模型对整段行程计时，包含卡住之前的运行时间。15 秒未到达，电机指令归零。')
    ],
    foot:t('Web simulation. The 15 s trip timeout and switch positions describe this model. The physical FPGA timing was not measured here.',
      '15 秒超时与开关位置来自网页模型。实物 FPGA 的时序需要另看代码或测试记录。')
  }
}
function pulseCase(mode){
  if(mode==='collect')return collectionCase()
  // Project chart circles are the only recorded samples. Line heights are uncalibrated.
  const points=[...document.querySelectorAll('#fp-gaps .ym-plot svg circle[cx]')].map(p=>({
    time:(Number(p.getAttribute('cx'))-10)/4,
    y:Number(p.getAttribute('cy'))
  })).sort((a,b)=>a.time-b.time)
  const cadence=10,limit=3*cadence
  const end=points.at(-1).time
  const split=points.findIndex((p,i)=>i>0&&p.time-points[i-1].time>limit)
  const left=points[split-1].time,right=points[split].time,mid=(left+right)/2
  const at=time=>time*1000
  const stages=[[0,t('Start','开始'),0],[at(left),t('Last point','前一点'),1],[at(mid),t('Gap','缺测'),4],
    [at(right),t('Next point','后一点'),2],[at(end),t('End','结束'),3]]
  function read(ms){
    const second=ms/1000
    const before=points.findLast(p=>p.time<=second)
    const next=points.find(p=>p.time>=second)
    const exact=before===next
    const gap=next.time-before.time>limit
    return {second,before,next,gap,exact}
  }
  function mount(root,{seek,announce}){
    const frame=make('div','rp-charts')
    root.append(frame)
    const x=time=>20+time/end*600,y=p=>12+p.y*.55
    const plots=[true,false].map(old=>{
      const row=make('div','rp-graph')
      const label=make('div','rp-version')
      const status=make('span')
      label.append(make('b','',old?'v8.1':'v8.1.1'),status)
      row.append(label);frame.append(row)
      const chart=svg(row,'svg',{viewBox:'0 0 640 131',preserveAspectRatio:'none','aria-hidden':true})
      svg(chart,'rect',{x:x(left),y:3,width:x(right)-x(left),height:116,fill:old?'#422f29':'#2f3546'})
      for(let n=0;n<=end;n+=cadence){
        svg(chart,'path',{d:'M'+x(n)+' 5V121',stroke:'#e8ebff33','stroke-width':1})
      }
      for(const n of [24,62,100])svg(chart,'path',{d:'M16 '+n+'H624',stroke:'#e8ebff27'})
      if(old)svg(chart,'path',{d:'M'+x(left)+' '+y(points[split-1])+'L'+x(right)+' '+y(points[split]),
        stroke:'#ff966b','stroke-width':4})
      const line=points.map((p,i)=>(!i||i===split?'M':'L')+x(p.time)+' '+y(p)).join('')
      svg(chart,'path',{d:line,stroke:'#6be0b4','stroke-width':4,'stroke-linejoin':'round',fill:'none'})
      points.forEach(p=>svg(chart,'circle',{cx:x(p.time),cy:y(p),r:5,fill:'#121318',stroke:'#6be0b4','stroke-width':3}))
      const cursor=svg(chart,'g',{})
      svg(cursor,'path',{d:'M0 2V126',stroke:'#edff38','stroke-width':3,'stroke-dasharray':'7 5'})
      const dot=svg(cursor,'circle',{r:8,fill:'#edff38',stroke:'#101010','stroke-width':2})
      const cursorTime=e=>{
        const rect=chart.getBoundingClientRect()
        seek(clip(Math.round(((e.clientX-rect.left)*640/rect.width-20)*end/600),0,end)*1000,false)
      }
      chart.onpointerdown=e=>{if(e.button===0){chart.setPointerCapture(e.pointerId);cursorTime(e)}}
      chart.onpointermove=e=>{if(chart.hasPointerCapture(e.pointerId))cursorTime(e)}
      chart.onpointerup=e=>{if(chart.hasPointerCapture(e.pointerId))announce()}
      return s=>{
        cursor.setAttribute('transform','translate('+x(s.second)+' 0)')
        dot.style.display=s.exact?'':'none'
        if(s.exact)dot.setAttribute('cy',y(s.before))
        text(status,s.gap?(old?t('Line across gap','跨缺口连线'):t('Gap preserved','保留空白')):
          s.exact?t('Recorded point','有采样点'):t('Between samples','两点之间'))
      }
    })
    const ticks=make('div','rp-ticks')
    for(const n of [0,left,right,end])ticks.append(make('span','',n+' s'))
    frame.append(ticks)
    return s=>plots.forEach(draw=>draw(s))
  }
  function story(ms,s){
    if(s.gap)return [
      t('No reading at '+s.second+' s. The orange line joins two plotted samples.',
        '第 '+s.second+' 秒没有读数。橙线连接了两端的点。'),
      t('The adjacent samples are '+(right-left)+' s apart. That exceeds 3 × 10 s, so v8.1.1 splits the line. The temperature in between is unknown.',
        '相邻样本相隔 '+(right-left)+' 秒，超过了 3 × 10 秒。v8.1.1 在这里断线。这段时间内的温度变化无法确定。')]
    if(!s.exact)return [t('The cursor is between samples.','游标在两个采样点之间。'),
      t('The two samples are one normal interval apart. The line shows a trend. There is no recorded point at this instant.',
        '这两点相隔一个正常采样周期。曲线表示趋势，当前位置没有单独的记录。')]
    if(s.second===left)return [t('The last sample before the gap.','缺测前的最后一个采样点。'),
      t('The next sample is at '+right+' s. Drag the yellow cursor into the shaded interval.',
        '下一个采样点在第 '+right+' 秒。把黄色游标拖入阴影区，比较上下两张图。')]
    if(s.second===right)return [t('Sampling resumes at '+right+' s.','第 '+right+' 秒重新有了采样点。'),
      t('Both charts show this point. The fix changes how the gap is drawn and preserves every available reading.',
        '上下两张图都保留了这个点。修复只改变缺口的画法，已有的读数都保留着。')]
    return [t('Both charts have the same '+points.length+' samples.','两张图都使用同样的 '+points.length+' 个采样点。'),
      t('Follow the circles. They mark the stored timestamps. The vertical positions are illustrative and have no numeric temperature scale.',
        '圆点标记已存的采样时间。曲线高度只作示意，图中没有给出具体温度刻度。')]
  }
  const yes=n=>n?t('Yes','有'):t('No','无'),seconds=v=>v+' s'
  return {
    title:t('What was the CPU temperature at '+mid+' seconds?','第 '+mid+' 秒的 CPU 温度是多少？'),
    meta:t('CPU chart / same samples','CPU 曲线 / 同一组样本'),
    stages,duration:at(end),start:2,units:0,timeScale:10,quantum:1000,increment:5000,read,mount,story,
    ticks:points.flatMap(p=>[at(p.time)-1,at(p.time),at(p.time)+1]).filter(ms=>ms>=0&&ms<=at(end)),
    metrics:[[t('Time','时间'),s=>seconds(s.second)],[t('Sample','读数'),s=>yes(s.exact)],
      [t('Earlier','上一条'),s=>{const p=points.findLast(p=>p.time<s.second);return p?seconds(p.time):'—'}],
      [t('Later','下一条'),s=>{const p=points.find(p=>p.time>s.second);return p?seconds(p.time):'—'}]],
    tracks:[
      [t('Sample','有记录'),s=>+s.exact,1,yes,true],
      [t('Latest','最近采样'),s=>s.before.time,end,seconds,true],
      [t('Elapsed','距上条'),s=>s.second-s.before.time,right-left,seconds],
      ['v8.1',()=>1,1,()=>t('Joined','连线'),true],
      ['v8.1.1',s=>+!s.gap,1,v=>v?t('Joined','连线'):t('Split','断开'),true]
    ],
    guide:[
      t('Each pulse marks an actual point in this example. The line between points is a drawing choice.',
        '每个脉冲都对应示意数据中的一个采样点。点与点之间是否连线由绘图逻辑决定。'),
      t('Most recent available sample at or before the cursor. It stays at 50 s until sampling resumes.',
        '截至当前时刻，最近一次可用样本的时间。缺测期间一直停在第 50 秒。'),
      t('Time since the last reading. This rises above the usual 10 s interval inside the gap.',
        '从上一个采样点到游标经过的时间。在缺口内，它会超过正常的 10 秒间隔。'),
      t('v8.1 connected adjacent samples even when timestamps were far apart. The orange line could be mistaken for a steady fall.',
        'v8.1 直接连接相邻样本。即使中间有很长的间隔，橙色直线看起来仍像持续降温。'),
      t('v8.1.1 breaks the line across gaps longer than three sample periods. Both plotted sections keep their original points.',
        'v8.1.1 先按时间间隔分段，再分别绘图。超过三个采样周期的缺口会保留为空白。')
    ],
    foot:t('Illustrative timestamps from the project chart. Drag either chart or use the time slider. Playback compresses 150 seconds into 15.',
      '沿用项目里的示意时间戳。可以直接拖动任一图表或时间轴。默认用 15 秒回放 150 秒。')
  }
}
function collectionCase(){
  // This is a fixed illustration of the existing example. No connection to a Pi.
  const cadence=10,base=120
  const seconds=n=>n+' s',on=n=>n?t('On','开'):t('Off','关')
  const stages=[[0,t('Close','关闭'),0],[10000,t('Write 1','写入 1'),2],[20000,t('Write 2','写入 2'),2],
    [30000,t('Write 3','写入 3'),2],[31000,t('Reopen','重开'),4]]
  function read(ms){
    const second=Math.floor(ms/1000),rows=Math.floor(second/cadence)
    return {second,rows,open:second>=31,count:base+rows}
  }
  function mount(root){
    const board=make('div','rp-pipeline')
    const collector=make('div','rp-node'), snapshot=make('div','rp-node'),database=make('div','rp-node'),windowBox=make('div','rp-node')
    const clock=make('strong'),count=make('strong'),connected=make('strong')
    collector.append(make('span','','systemd'),make('strong','',t('Collect','采集器')))
    windowBox.append(make('span','','Tkinter'),connected)
    snapshot.append(make('span','','JSON'),clock)
    database.append(make('span','','SQLite'),count)
    const fork=svg(board,'svg',{viewBox:'0 0 100 100',preserveAspectRatio:'none','aria-hidden':'true'})
    const wires=['M23 50H30V25H36','M23 50H30V75H36','M64 25H70V50H77','M64 75H70V50H77']
    const links=wires.map((d,i)=>{
      svg(fork,'path',{d,stroke:'#8393ec',fill:'none','stroke-width':2,'vector-effect':'non-scaling-stroke','stroke-dasharray':i<2?'':'4 3'})
      return svg(fork,'path',{d,stroke:'#edff38',fill:'none','stroke-width':4,'vector-effect':'non-scaling-stroke',pathLength:100})
    })
    board.append(collector,snapshot,database,windowBox)
    root.append(board)
    return (s,k,ms,playing)=>{
      text(clock,'+'+s.second+' s')
      text(count,s.count)
      text(connected,s.open?t('Open','已打开'):t('Closed','已关闭'))
      windowBox.dataset.wait=String(!s.open)
      ;[windowBox,collector,database,snapshot,windowBox].forEach(n=>n.classList.remove('re-on'))
      ;[windowBox,collector,database,snapshot,windowBox][k].classList.add('re-on')
      links.forEach((el,i)=>{
        const sending=i===0||i===1&&s.rows>0&&s.second%10<2||i>=2&&s.open
        el.style.opacity=sending?'1':'0'
        const running=playing&&i<2
        el.style.strokeDasharray=running?'30 100':'none'
        el.style.strokeDashoffset=running?30-(ms%1000)/1000*130:0
      })
    }
  }
  return {
    title:t('Does logging stop when the window closes?','关掉窗口，采集也会停止吗？'),
    meta:t('FinPulse v10 / collector','FinPulse v10 / 后台采集'),
    stages,duration:31000,start:3,units:1,increment:1000,timeScale:4,read,mount,
    ticks:Array.from({length:32},(_,second)=>second*1000),
    story:(ms,s)=>s.open?[
      t('Reopened. All three entries are available.','窗口重开，三条记录都在。'),
      t('The dashboard reads the current snapshot and the SQLite history. The collector has kept running.',
        '仪表盘重新读取当前快照和 SQLite 历史。窗口关闭期间，后台采集器一直在运行。')]:[
      s.rows?t('The dashboard is closed. SQLite has '+s.count+' rows.','窗口已关闭，SQLite 里有 '+s.count+' 条记录。'):
        t('Closing the window leaves the collector running.','关掉窗口，后台仍在采集。'),
      t('systemd runs the collector separately. It refreshes a JSON snapshot every second and stores a history row every 10 seconds.',
        '采集器由 systemd 独立运行。默认每秒刷新一次 JSON 快照，每 10 秒向 SQLite 写入一条历史记录。')],
    metrics:[[t('Window','窗口'),s=>on(s.open)],['JSON',s=>'+'+s.second+' s'],['SQLite',s=>s.count],[t('Added','新增'),s=>'+'+s.rows]],
    tracks:[[t('Window','窗口'),s=>+s.open,1,on,true],[t('Service','采集服务'),()=>1,1,on,true],
      [t('New rows','新增记录'),s=>s.rows,3,n=>'+'+n,true],['JSON',s=>s.second,31,seconds,true],
      [t('UI reads','界面读取'),s=>+s.open,1,on,true]],
    guide:[
      t('The window is closed at time zero and reopens at 31 seconds in this example.',
        '示例在第 0 秒关闭窗口，第 31 秒重新打开。'),
      t('The systemd user service keeps sampling as long as the service is running.',
        '采集器以 systemd 用户服务运行，只要服务继续运行，采集就会继续。'),
      t('Start with 120 rows. Three simulated writes at 10, 20 and 30 seconds bring the total to 123.',
        '从 120 条记录开始。在第 10、20、30 秒各模拟写入一条，总数变为 123。'),
      t('The snapshot is refreshed every second. This clock shows the timestamp of the latest snapshot.',
        '快照每秒更新。时钟显示当前快照的时间，不代表历史记录条数。'),
      t('Reopening the window restores the display from the snapshot and history. A stale heartbeat would suppress outdated values.',
        '重开后读取快照和历史。如果采集心跳已过期，界面会隐藏旧读数。')
    ],
    foot:t('Simulated v10 data flow. The counter starts at 120. Playback runs at four times the illustrated clock by default.',
      'v10 数据流模拟，起始为 120 条记录。默认用 1 秒回放 4 秒的采集过程。')
  }
}
const cases={
  lift:{label:()=>t('Elevator','电梯'),model:'#lab',view:liftCase,
    types:()=>[['stall',t('Stall','卡滞')],['normal',t('Normal','正常')],['home',t('Reset','复位')]]},
  parking:{label:()=>t('Parking','停车场'),model:'#parking',view:parkingCase,
    types:()=>[['in',t('Arrival','入场')],['out',t('Departure','离场')],...(lastParkingPlan?[['last',t('My trip','刚才的行程')]]:[])]}
}
// Studio can remove a portfolio entry. The other replays remain available.
if(byId('finpulse-demo')&&document.querySelectorAll('#fp-gaps .ym-plot svg circle[cx]').length===12){
  cases.finpulse={label:()=>'FinPulse',model:'#finpulse-demo',view:pulseCase,
    types:()=>[['gaps',t('Chart gap','曲线缺测')],['collect',t('Logging','后台采集')]]}
}

for(const key of Object.keys(cases)){
  if(window.FelixCases&&!FelixCases.has(key))delete cases[key]
}
export {cases,t,two,clip,make,btn,svg}
