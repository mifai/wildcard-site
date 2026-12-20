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
    [194,488,'M219 441V403L265 357V338'],
    [448,510,'M448 461V412L419 383']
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
  // Insert a short optional experiment before the first module swap.
  // Use the same timed render as all other tools, including pause and reduced motion.
  const demoStart=6.4, demoLength=11.6
  const simSteps=[
    [0,'Your agent can also build a motor model.'],
    [2.85,'Connect the controls and monitor to the model.'],
    [4.35,'Test a speed change on the motor model.'],
    [7.45,'Save the model and switch to the board.'],
    [9.05,'Use the same controls and monitor on hardware.']
  ]
  const motorParts=[
    `<path d="M-78 -10H-48M-78 10H-48" stroke="#153447" stroke-width="6"/>
     <path d="M-78 -10H-48" stroke="#ff9e59" stroke-width="3.5"/>
     <path d="M-78 10H-48" stroke="#68cdd8" stroke-width="3.5"/>
     <rect x="-65" y="-23" width="26" height="46" rx="6" fill="url(#motor-cap)" stroke="#183d54" stroke-width="2"/>`,
    `<path d="M-46 -35H27V35H-46C-64 35 -64 -35 -46 -35Z" fill="url(#motor-steel)" stroke="#193d54" stroke-width="2"/>
     <path d="M-41 -35C-54 -29 -54 29 -41 35M-35 -35C-48 -29 -48 29 -35 35" stroke="#456d82" fill="none" stroke-width="2"/>
     <path d="M-26 -34C-38 -27 -38 27 -26 34H9C-3 27 -3 -27 9 -34Z" fill="url(#motor-band)"/>
     <path d="M-23 -13H-11M-24 -6H-12M-24 1H-12" stroke="#a1deda" stroke-width="3" stroke-linecap="round"/>`,
    `<ellipse cx="26" cy="0" rx="19" ry="35" fill="url(#motor-cap)" stroke="#203e51" stroke-width="2"/>
     <ellipse cx="32" cy="0" rx="19" ry="35" fill="url(#motor-steel)" stroke="#1d425b" stroke-width="2"/>
     <ellipse cx="33" cy="0" rx="15" ry="29" fill="#547990" stroke="#d5e7ed" stroke-width="1.4"/>
     <path d="M32 -24v1M32 23v1M21 0h1M44 0h1" stroke="#122e42" stroke-width="4" stroke-linecap="round"/>
     <ellipse cx="35" cy="0" rx="9" ry="16" fill="#132d41" stroke="#c0d7e0" stroke-width="1.5"/>`,
    `<path d="M35 -9H73V9H35C30 9 30 -9 35 -9Z" fill="url(#motor-steel)" stroke="#25455b" stroke-width="1.8"/>
     <ellipse cx="73" cy="0" rx="5" ry="9" fill="#25445c" stroke="#a2bbcd" stroke-width="1.2"/>
     <path class="shaft-mark" d="M73 0V-7" stroke="#ffac58" stroke-width="3.2" stroke-linecap="round"/>`
  ]
  const gradient=(id,colors)=>`<linearGradient id="${id}" x2="0" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
  const deck=group('translate(-16 16)',panel(0,2))+group('translate(-8 8)',panel(0,1))+
    box(-82,-48,164,102,11,'#071725','#345268',1.5)+
    box(-82,-52,164,102,11,'url(#sim-panel)','#418b95',1.8)+
    circle(-65,-30,4,green)+`<text class="panel-label" text-anchor="middle" x="6" y="-23">Simulations</text>`+
    box(-73,-12,146,52,5,'#091a29','#326475')+
    group('translate(0 14)',line('M-63 0H63M0 -20V20','#345268',1.4)+
      line('M-62 14H-47Q-39 14 -34 -8T-13 -10T12 -3T36 -7H62',green,2.6),
      'id="sim-preview"')+
    group('translate(0 14) scale(.56)',motorParts.join(''),'id="saved-motor"')
  const modelLinks=[
    'M182 282H230L249.5 262.5H279.5',
    'M629 254H556L531 229H457'
  ]
  art.insertAdjacentHTML('beforeend',`<defs>
    ${gradient('motor-steel',['#809dae','#f2f8fa','#adc3cf','#7296ae','#3e647e'])}
    ${gradient('motor-band',['#0b4853','#11939b','#0b6977','#073947'])}
    ${gradient('motor-cap',['#365870','#507998','#142d41','#091c2d'])}
    ${gradient('sim-panel',['#18444e','#112b38'])}
  </defs>
  <g id="model-links">${modelLinks.map(d=>`<g>
    <path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2.8" pathLength="1"/>
    <circle r="4.8" fill="#f79843" stroke="#fff" stroke-width="1.2"/>
  </g>`).join('')}</g>
  <g id="sim-deck">${deck}</g>
  <g id="motor-demo">
    ${motorParts.map(part=>group('',part)).join('')}
  </g>
  <text id="model-label" x="400" y="201" text-anchor="middle">Motor model</text>`)
  art.insertBefore(q('#model-links'),stacks)
  const board=q('#board'),deckNode=q('#sim-deck'),model=q('#motor-demo')
  const modelLabel=q('#model-label'),preview=q('#sim-preview'),saved=q('#saved-motor')
  const motorSections=[...model.children]
  const shaft=model.querySelector('.shaft-mark')
  const links=[...q('#model-links').children].map(g=>{
    const [path,dot]=g.children
    return {path,dot,length:path.getTotalLength()}
  })
  for(const tool of tools)tool.guide=tool.line.previousElementSibling
  // Reuse the speed samples of the page's interactive motor example.
  const example=labEngine()[0], result=example.model(example.values)
  const run=result.lines[1][2].slice(1)
  const speedTrace=run.filter((_,i)=>i%5===0).map(([t,y],i)=>
    (i?'L':'M')+(-68+.136*t).toFixed(2)+' '+(17-30*y/example.values[0]).toFixed(2)).join('')
  const monitor=tools[3].faces[0]
  const waveform=monitor.querySelector('g').lastElementChild
  waveform.insertAdjacentHTML('afterend',`<path d="${speedTrace}" fill="none" stroke="${cyan}" stroke-width="3" pathLength="1" stroke-linejoin="round"/>`)
  const trace=waveform.nextElementSibling
  const slider=tools[2].faces[0].querySelector(':scope > g > circle')
  model.style.opacity=0
  modelLabel.style.opacity=0
  trace.style.opacity=0
  for(const {path,dot} of links){path.style.opacity=0;dot.style.opacity=0}
  let lastDemo=false
  function simulation(clock){
    const t=clock-demoStart
    const active=t>=0&&t<demoLength
    const phase=(at,len)=>smooth((t-at)/len)
    const dock=smooth((clock-2.8)/.8)
    deckNode.style.opacity=dock
    deckNode.setAttribute('transform',`translate(${690+68*(1-dock)} 444)`)
    const save=phase(8.15,.45)*(1-smooth((clock-cycleEnd-demoLength+1.4)/1.3))
    saved.style.opacity=save
    preview.style.opacity=1-save
    if(!active&&!lastDemo)return
    lastDemo=active
    const enter=phase(2.5,1.1),exit=phase(7.45,1.15)
    const testing=enter*(1-exit)
    const detach=phase(2.47,.6)*(1-phase(8,.65))
    const connect=phase(3.53,.65)*(1-phase(7.17,.32))
    const building=phase(.12,.34)*(1-phase(2.34,.38))
    if(building>0){
      builder.style.opacity=building
      state.textContent=t<2.1?'Motor model':'Model ready'
    }
    const cx=400+290*exit,cy=99+179*enter+180*exit
    const scale=1+.55*enter-.99*exit
    model.setAttribute('transform',`translate(${cx} ${cy}) scale(${scale})`)
    model.style.opacity=1-phase(8.15,.45)
    motorSections.forEach((part,i)=>{
      const amount=phase(.22+i*.42,.45)
      part.style.opacity=amount
      part.setAttribute('transform',`translate(${(i<2?-1:1)*62*(1-amount)} 0)`)
    })
    modelLabel.style.opacity=phase(3.38,.32)*(1-phase(7.17,.32))
    board.style.opacity=1-.86*testing
    for(const tool of tools){
      const used=tool.id===2||tool.id===3
      const visible=1-detach
      tool.guide.style.opacity=visible
      tool.line.style.opacity=visible
      if(!used)tool.stack.style.opacity=1-.56*testing
    }
    // Show a control command and a response on the two original board links.
    if(t>=9&&active){
      for(const id of [2,3]){
        const {path,length,signal}=tools[id]
        const travel=clamp((t-9-(id-2)*.75)/.85)
        const p=path.getPointAtLength(length*(id===2?travel:1-travel))
        signal.setAttribute('cx',p.x)
        signal.setAttribute('cy',p.y)
        signal.style.opacity=Math.sin(Math.PI*travel)
      }
    }
    const experiment=phase(4.46,.52),release=phase(7.25,.43)
    const replay=phase(9,.52)*(1-phase(11.08,.49))
    const value=5+35*(experiment-release+replay)
    slider.setAttribute('cx',value)
    slider.previousElementSibling.setAttribute('d',`M-57 -14H${value}`)
    const progress=clamp((t-4.45)/2.55)
    trace.style.opacity=connect
    trace.setAttribute('stroke-dasharray',progress+' 1')
    waveform.style.opacity=1-connect
    shaft.setAttribute('transform',`translate(73 0) scale(.58 1) rotate(${(Math.max(0,t-4.46)**2-Math.max(0,t-4.96)**2)*770}) translate(-73 0)`)
    for(const [i,{path,dot,length}] of links.entries()){
      path.style.opacity=connect
      path.setAttribute('stroke-dasharray',connect+' 1')
      const signal=clamp((t-4.48-i*.28)/.43)
      const p=path.getPointAtLength(length*(i===0?signal:1-signal))
      dot.setAttribute('cx',p.x)
      dot.setAttribute('cy',p.y)
      dot.style.opacity=Math.sin(Math.PI*signal)*connect
    }
  }

  const steps=[
    [0,'Your agent selects a compiler.'],
    [1.05,'Your agent connects a programmer.'],
    [1.93,'Your agent adds controls and monitoring.'],
    [3.8,'Your agent sets up tests and analysis.'],
    [5.3,'The tools are ready in your project.'],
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
    const local=elapsed-demoStart
    const inDemo=local>=0&&local<demoLength
    const time=elapsed-Math.min(demoLength,Math.max(0,local))
    for(const tool of tools)draw(tool,time)
    simulation(elapsed)
    const sequence=inDemo?simSteps:steps
    const message=sequence.findLast(([at])=>at<=(inDemo?local:time))[1]
    if(caption.textContent!==message)caption.textContent=message
  }
  function tick(now){
    elapsed+=Math.max(0,(now-previous)/1000)
    const end=cycleEnd+demoLength
    if(elapsed>=end)elapsed=demoStart+(elapsed-end)%(end-demoStart)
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
