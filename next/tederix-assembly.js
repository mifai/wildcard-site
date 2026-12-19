(() => {
  'use strict'
  const q = s => document.querySelector(s)
  const flat = document.body.dataset.assembly === 'a'
  const stacked = document.body.dataset.assembly === 'c'
  const names = ['C compiler','Programmer','Device control','Monitor','Verification','Analysis',
    'Rust compiler','USB loader','Device control','Task trace','Timing test','Curve fitting']
  const cyan = '#62e5e5', ice = '#8ccaff', gold = '#ffaf64', green = '#7ee6ba'
  const palette = [cyan, gold, ice, cyan, green, gold, gold, cyan, gold, ice, gold, green]
  const layout = flat ? [
    [174,74, 'M228 93L281 112V151L325 195H369L403 229V249'],
    [624,94,'M576 112L523 146V185L499 209V283'],
    [95,233,'M159 254L219 296'],
    [704,298,'M649 320L620 336H559'],
    [220,437,'M254 419L291 394V364L265 338'],
    [528,480,'M476 467L419 445V384']
  ] : [
    [174,79,'M250 101H282V156L323 197H371L403 229V249'],
    [626,79,'M548 101H515V189L499 205V283'],
    [100,282,'M174 282H205L219 296'],
    [711,254,'M636 254H610L559 305V336'],
    [232,491,'M265 448V338'],
    [567,502,'M520 458H494L419 383']
  ]
  const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('')
  const group = (transform, inner, attrs='') => `<g transform="${transform}" ${attrs}>${inner}</g>`
  const line = (d, stroke='currentColor', width=3) =>
    `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
  const box = (x,y,w,h,r,fill,stroke='none',sw=1) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
  const circle = (x,y,r,c,stroke='none',sw=1) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="${sw}"/>`
  const ink = '#f5fbff'
  const dial = circle(0,0,15,'#112637',gold,3)+line('M0 -3L7 -10',ink,3)
  const switches = box(-14,-16,28,12,6,cyan)+circle(8,-10,4,'#122c40')+
    box(-14,4,28,12,6,'#466079')+circle(-8,10,4,ink)
  function fitPlot(w) {
    return line(`M-${w} 17C0 17 0 -17 ${w} -17`,green,3)+
      repeat(7,i=>circle((i-3)*w*.29,[12,18,3,5,-13,-10,-21][i],2.9,ink))
  }
  // Each module has a compact engraved symbol and a larger panel version.
  function symbol(id) {
    switch(id) {
      case 0: return line('M-14 -16L-33 0L-14 16M14 -16L33 0L14 16',ink,5)+line('M6 -24L-6 24',cyan,5)
      case 1: return repeat(4,i=>group('rotate('+(90*i)+')',line('M-12 -22v-5M0 -22v-5M12 -22v-5',ice)))+
        box(-21,-21,42,42,6,'#0b2236',ink,3)+line('M0 -12V12M-10 2L0 12L10 2',gold,4)
      case 2: return repeat(3,i=>{const x=(i-1)*24,y=[-9,10,-4][i];return line(`M${x} -23v46`,ink,3.5)+box(x-8,y-4,16,9,2,ice,'#142a40',2)})
      case 3: return line('M-32 0H32M0 -22v44','#56819a',1.5)+line('M-35 4H-22L-13 -20L-2 22L10 -12L17 4H34',cyan,4)
      case 4: return circle(0,0,25,'#0d3240',green,3.5)+group('rotate(-25)',line('M-13 0L-3 10L15 -10',ink,5))
      case 5: return repeat(4,i=>box(i*15-28,22-[14,27,21,40][i],10,[14,27,21,40][i],1,i===3?gold:ice))+
        line('M-30 -5L-11 -17L4 -11L25 -27',ink,3)
      case 6: return line('M-8 -22H-14Q-21 -22 -21 -14V-7Q-21 0 -30 0Q-21 0 -21 7V14Q-21 22 -14 22H-8M8 -22H14Q21 -22 21 -14V-7Q21 0 30 0Q21 0 21 7V14Q21 22 14 22H8',gold,4)+
        line('M-5 -9V10M-5 -9H1Q11 -9 6 0H-4M0 0L8 10',ink,3)
      case 7: return box(-21,-6,42,25,5,cyan)+box(-15,-24,30,18,2,ink)+
        box(-10,-19,6,7,1,'#152c41')+box(4,-19,6,7,1,'#152c41')+line('M0 19v10',cyan,6)
      case 8: return group('translate(-19 0)',dial,'class="part"')+
        group('translate(19 0)',switches,'class="part"')
      case 9: return repeat(3,i=>line('M-31 '+(i*17-17)+'h62','#6487a1',1.5)+box([-29,0,-14][i],i*17-22,[24,30,23][i],10,2,i===1?cyan:ice))
      case 10:return group('',circle(0,4,22,'#132e42',ink,3.5),'class="part"')+
        group('',line('M-7 -26H7M0 -25V-19M17 -12L22 -17',ink,4),'class="part"')+
        group('',line('M0 -11V4L12 9',gold,4),'class="part"')
      case 11:return fitPlot(33)
    }
  }
  function instrument(id) {
    const grid=repeat(7,i=>line('M'+(i*20-60)+' -22v44','#203b50',1))+repeat(3,i=>line('M-72 '+(i*14-14)+'h144','#203b50',1))
    switch(id) {
      case 0: return group('translate(-40 0) scale(.7)',symbol(id))+repeat(4,i=>line(`M${[2,13,13,2][i]} ${i*10-15}h${[38,46,27,51][i]}`,[ice,cyan,gold,ice][i],4))
      case 1: return group('translate(-39 0) scale(.73)',symbol(id))+repeat(6,i=>box(i*10-1,-5,7,10,1,i===5?gold:ice))+line('M-2 14H56','#456078',2)
      case 2: return repeat(3,i=>{const y=i*14-14,x=[5,-31,31][i];return line('M-57 '+y+'h114','#36526a',3)+line(`M-57 ${y}H${x}`,ice)+circle(x,y,5.4,ink)})
      case 3: return grid+line('M-69 8H-52L-41 -10L-32 8H-20L-12 -19L-2 16L7 0H16L24 -8L38 7L48 -15L56 8H69',cyan,2.7)
      case 4: return repeat(3,i=>group('translate(0 '+(i*14-14)+')',line('M-56 -1l4 4 7 -7',green,2.7)+line('M-31 0h'+[74,54,88][i],i===1?ice:'#b7cfdf',3)))
      case 5: return grid+repeat(9,i=>{const h=[9,15,29,18,11,22,34,19,14][i];return box(i*14-60,18-h,9,h,1.5,i===6?gold:'#79b9e6')})
      case 6: return group('translate(-39 0) scale(.78)',symbol(id))+line('M-4 -10L6 0L-4 10M15 10H34',ink,3)+circle(53,0,5,gold)
      case 7: return group('translate(-41 0) scale(.74)',symbol(id))+line('M-9 0H55M45 -10L55 0L45 10',cyan,3)
      case 8: return group('translate(-43 0)',dial,'class="part"')+
        group('rotate(-110)',dial,'class="part"')+group('translate(44 0)',switches,'class="part"')
      case 9: return grid+repeat(3,i=>box(-66+i*23,i*14-19,[41,33,42][i],10,2,ice)+box([16,33,51][i],i*14-19,[12,14,16][i],10,2,cyan))
      case 10:return group('translate(-40 0) scale(.78)',symbol(id))+
        group('',line('M-6 10H6V-10H41V10H61',gold,3),'class="part"')
      case 11:return grid+fitPlot(60)
    }
  }
  function tile(id, depth) {
    const active=depth===0
    const face=active?'url(#tile-face)':depth===1?'#1c374d':'#10293d'
    const frame=active?'#8ab9cb':'#4a7189'
    const plane='matrix(.92 .33 -.71 .46 0 0)'
    const layer=group('translate(0 7)',group(plane,box(-51,-45,102,90,9,'url(#tile-edge)','#436681',1.4)))
    const pins=repeat(5,i=>box(-36+i*8,39,4,5,.7,active?'#efa957':'#7293a4'))
    return layer+group(plane,box(-51,-45,102,90,9,face,frame,2)+pins+
      (active?box(-46,-40,92,76,6,'none','#6f96ae',.9)+symbol(id)+circle(39,38,3.2,palette[id]):''))
  }
  function panel(id, depth) {
    if(depth) return box(-82,-51,164,102,11,depth===1?'#193448':'#102536','#456681',1.4)
    return box(-82,-48,164,102,11,'#071725','#345268',1.5)+box(-82,-52,164,102,11,'url(#panel-face)','#648ba5',1.6)+
      circle(-65,-30,4,palette[id])+`<text class="panel-label" x="6" y="-23" text-anchor="middle">${id%6===2?'Controls':names[id]}</text>`+
      box(-73,-12,146,52,5,'#091a29','#2b4b60')+group('translate(0 14)',instrument(id))
  }
  const build = flat ? tile : panel
  const wires=q('#connections'), stacks=q('#modules')
  const tools=layout.map(([x,y,route],id)=>{
    const move=flat?[0,11]:[-8,8]
    const label=flat?`<text class="module-label" y="91" text-anchor="middle">${names[id]}</text>`:''
    if(stacked)wires.insertAdjacentHTML('beforeend',`<path d="${route}" fill="none" stroke="#375366" stroke-width="2"/>`)
    wires.insertAdjacentHTML('beforeend',`<g>
      <path d="${route}" fill="none" stroke="#061220" stroke-width="5" pathLength="1"/>
      <path d="${route}" fill="none" stroke="#62ced7" stroke-width="2.2" pathLength="1" stroke-linejoin="round"/>
      <circle r="5" fill="#091623" stroke="#6edbe0" stroke-width="2"/>
      <circle r="4" fill="#ffd198"/>
    </g>`)
    stacks.insertAdjacentHTML('beforeend', group(`translate(${x} ${y})`,
      group(`translate(${move[0]*2} ${move[1]*2})`,build(id,2))+
      group(`translate(${move[0]} ${move[1]})`,build(id,1))+
      group('',build(id,0))+group('',build(id+6,0))+label))
    const line=wires.lastElementChild, stack=stacks.lastElementChild
    const [border,path,socket,signal]=line.children
    const length=path.getTotalLength()
    const end=path.getPointAtLength(length)
    socket.setAttribute('cx',end.x);socket.setAttribute('cy',end.y)
    return {id,x,y,line,stack,border,path,socket,signal,length,
      faces:[stack.children[2],stack.children[3]],label:stack.querySelector('.module-label')}
  })

  // A new adapter is assembled away from the six installed tools.
  const art=q('.assembly')
  art.insertAdjacentHTML('beforeend',`<defs><clipPath id="build-area"><rect width="800" height="600"/></clipPath></defs>
    <g id="builder" transform="translate(400 99)">
      <path d="M-100 -54V-63H-85M85 -63H100V-54M100 53V62H85M-85 62H-100V53"
        fill="none" stroke="#ffaf64" stroke-width="2.4"/>
      <text class="builder-title" text-anchor="middle" y="-73">AI AGENT</text>
      <text class="builder-state" text-anchor="middle" y="87"></text>
    </g>
    <g id="arrivals" clip-path="url(#build-area)"></g>`)
  const builder=q('#builder'), state=q('.builder-state')
  for(const id of [2,4]){
    const tool=tools[id]
    tool.card=tool.faces[1].cloneNode(true)
    q('#arrivals').append(tool.card)
    tool.parts=[...tool.card.querySelectorAll('.part')]
  }
  const clamp=x=>Math.min(1,Math.max(0,x))
  const smooth=x=>{const p=clamp(x);return p*p*(3-2*p)}
  const timeline=[
    {at:6.4,id:3,action:'Your agent selects a task trace.'},
    {at:8.6,id:2,create:true,action:'Your agent builds a new control panel.'},
    {at:14.3,id:0,action:'Your agent selects the Rust compiler.'},
    {at:16.4,id:1,action:'Your agent selects the USB loader.'},
    {at:18.5,id:4,create:true,action:'Your agent creates a timing test.'},
    {at:24.2,id:5,action:'Your agent selects a curve fitting tool.'}
  ]
  const reuseStart=28, cycleEnd=38
  for(const tool of tools)tool.event=timeline.find(e=>e.id===tool.id)

  function create(tool,t){
    const {card,parts,x,y,id}=tool
    const flight=smooth((t-3.32)/1.12)
    const entry=smooth(t/.66)
    // Start outside the scene, build the face, then carry the finished card to its socket.
    const cx=400+(x-400)*flight
    const cy=99+(y-99)*flight-166*(1-entry)+(id===2?32:-36)*Math.sin(Math.PI*flight)
    card.setAttribute('transform',`translate(${cx} ${cy})`)
    builder.style.opacity=smooth(t/.25)*(1-smooth((t-3.16)/.42))
    const done=t>=2.75
    const status=done?'Tool ready':id===2?'New controls':'New timing test'
    if(state.textContent!==status)state.textContent=status
    parts.forEach((part,i)=>{
      const p=smooth((t-.9-1.44*i/(parts.length-1))/.38)
      part.style.opacity=p
      part.style.scale=String(.5+.5*p)
    })
  }

  function draw(tool,time){
    const {id,stack,line,border,path,socket,signal,length,faces,label,event,card}=tool
    const age=time-.12-id*.91
    const arrival=stacked?1:smooth((time-.03-id*.16)/.44)
    stack.style.opacity=arrival
    let link=smooth((age-.4)/.55)
    let active=false, lift=0
    const reuse=time-reuseStart-id*1.3
    const t=reuse>=0?reuse:time-event.at
    if(card)card.style.display=t>=0&&t<4.44&&reuse<0?'':'none'
    if(t>=0){
      if(event.create&&reuse<0){
        if(t<4.44)create(tool,t)
        // Keep the previous module working until the new one is about to land.
        active=t>=4.44
        link=1-smooth((t-3.94)/.36)+smooth((t-4.44)/.51)
      }else{
        // A ready-made adapter is selected locally. Its two faces share a stationary deck.
        const p=smooth((t-.21)/.64)
        active=reuse<0?p>=.5:p<.5
        lift=Math.sin(Math.PI*p)
        link=1-smooth(t/.34)+smooth((t-.79)/.49)
      }
    }
    const face=faces[Number(active)]
    faces[Number(!active)].style.display='none'
    face.style.display=''
    const idle=stacked ? .77 : .44
    face.style.opacity=idle+(1-idle)*smooth(age/.48)
    face.setAttribute('transform',`translate(0 ${-lift*12}) scale(1 ${1-.97*lift})`)
    const name=names[id+(active?6:0)]
    if(label&&label.textContent!==name)label.textContent=name
    line.style.opacity=link>0?1:0
    for(const stroke of [border,path])stroke.setAttribute('stroke-dasharray',link+' 1')
    socket.style.opacity=smooth((link-.78)/.2)
    const phase=((time-id*.91)%4.5+4.5)%4.5
    const progress=link<1?link:clamp(phase/1.1)
    signal.style.opacity=link<1?1:Math.sin(Math.PI*progress)
    const point=path.getPointAtLength(length*progress)
    signal.setAttribute('cx',point.x);signal.setAttribute('cy',point.y)
  }
  const steps=[
    [0,'Your agent selects a compiler.'],
    [1.05,'Your agent connects a programmer.'],
    [1.93,'Your agent adds controls and monitoring.'],
    [3.8,'Your agent sets up tests and analysis.'],
    [5.6,'The tools are ready in your project.'],
    ...timeline.map(e=>[e.at,e.action]),
    [11.92,'Your agent connects the new controls.'],
    [21.82,'Your agent connects the new test.'],
    [26,'The new tools stay in your project.'],
    [reuseStart,'Switch back to your saved tools.'],
    [36,'Use the tools with or without your agent.']
  ].sort((a,b)=>a[0]-b[0])
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const player=q('.art .player'), caption=q('#agent-step')
  let paused=motion.matches,visible=!stacked,elapsed=paused?6:0,previous=0,frame
  let reading=stacked
  function render(){
    builder.style.opacity=0
    for(const tool of tools)draw(tool,elapsed)
    const message=steps.findLast(([at])=>at<=elapsed)[1]
    if(caption.textContent!==message)caption.textContent=message
  }
  function tick(now){
    elapsed+=Math.max(0,(now-previous)/1000)
    if(elapsed>=cycleEnd)elapsed=6+(elapsed-cycleEnd)%(cycleEnd-6)
    previous=now
    render()
    frame=requestAnimationFrame(tick)
  }
  function update(){
    cancelAnimationFrame(frame)
    const stopped=paused||reading||(stacked&&!visible)
    player.dataset.paused=stopped
    player.setAttribute('aria-label',stopped?'Play animation':'Pause animation')
    previous=performance.now()
    render()
    if(!stopped&&visible&&!document.hidden)frame=requestAnimationFrame(tick)
  }
  player.onclick=()=>{
    paused=player.dataset.paused!=='true'
    if(stacked){
      reading=false
      visible=true
    }
    update()
  }
  motion.onchange=()=>{paused=motion.matches;elapsed=paused?6:0;update()}
  document.addEventListener('visibilitychange',update)
  if(stacked){
    // Leave the introduction still. Scroll into the demonstration to start the first step.
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(entry.target===art)visible=entry.intersectionRatio>=.8
        else reading=entry.isIntersecting
      }
      update()
    },{threshold:[0,.8]})
    observer.observe(q('.intro h1'))
    observer.observe(art)
  }else{
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(q('.art'))
  }
  update()
})()
