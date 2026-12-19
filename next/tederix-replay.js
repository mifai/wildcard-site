// Preview for the three bundled Variscope recordings. No network or file picker needed.
(() => {
'use strict'
const $ = selector => document.querySelector(selector)
const stage=$('#stage'), space=$('#space'), trace=$('#trace'), ctx=trace.getContext('2d')
const slider=$('#position'), play=$('#play'), loading=$('#loading')
const T=Replay3D, utf=new TextDecoder()
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const json=b=>JSON.parse(utf.decode(b))
const colors=['#50e3e2','#ffab61','#bfa9ff']
const devices=[
 {name:'Scout',start:3.2,channels:['roll','pitch','yaw'],labels:['Roll','Pitch','Yaw'],
  tip:'Pause the flight and switch to Waveforms to check the bank angle.'},
 {name:'FOC Motor',start:1.28,channels:['ia','ib','ic'],labels:['Ia','Ib','Ic'],
  tip:'Watch the current vector grow as the load increases at 2 s. Compare the phase currents in Waveforms or XY.'},
 {name:'Robot Arm',start:35.5,channels:['elbow_flex','wrist_deviation','ring_flex'],labels:['Elbow','Wrist','Ring'],
  tip:'Watch the hand open. Switch to Waveforms to see when the ring finger straightens.'}
]
// The bundled ZIPs have sized local entries and one packed i16 sample lane each.
async function unpack(data,format){
 const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream(format))
 return new Uint8Array(await new Response(stream).arrayBuffer())
}
async function entries(data){
 const view=new DataView(data.buffer),files={}
 const tasks=[]
 for(let p=0;view.getUint32(p,true)===0x04034b50;){
  const len=view.getUint16(p+26,true),size=view.getUint32(p+18,true)
  const key=utf.decode(data.subarray(p+30,p+30+len)).replace(/^artifacts\/(sample|event)-\d+\//,'$1/')
  const start=p+30+len+view.getUint16(p+28,true)
  const part=data.subarray(start,start+size)
  if(!key.endsWith('.txt')&&!key.includes('behavior-state')){
   tasks.push((async()=>{files[key]=await unpack(part,'deflate-raw')})())
  }
  p=start+size
 }
 await Promise.all(tasks)
 return files
}
async function readRecording(id){
 const files=await entries(devices[id].archive)
 const desc=json(files['sample/descriptor.json']), index=json(files['sample/frames/packed-index.json'])
 const rate=desc.timebase.samples_per_second
 const record={rate:rate.numerator/rate.denominator, count:index.frame_count, data:{}, step:1}
 const body=new DataView(files['sample/'+index.chunks[0].body_file].buffer)
 desc.channels.forEach((ch,j)=>{
  record.data[ch.id]=Float32Array.from({length:record.count},(_,i)=>
   body.getInt16(i*index.frame_size_bytes+2+2*j,true)*ch.scale.num/ch.scale.den)
 })
 if(id===1){
  // Show a common cursor at each 25 Hz scene timestamp. Plot all 500 Hz signal samples.
  record.step=record.rate/25
  record.motor=await motorScene(files)
 }
 else if(webgl)record.model=await spatial(files['sample/model.glb'],desc.views[0],id)
 return record
}

// Only the CBOR arrays, strings and numbers used by the bundled FOC scene.
function decode(data){
 const view=new DataView(data.buffer,data.byteOffset,data.length)
 let pos=0
 function take(n){const off=pos;pos+=n;return off}
 function item(){
  const head=data[take(1)],type=head>>5,k=head&31
  if(type===7)return k===26?view.getFloat32(take(4)):view.getFloat64(take(8))
  const n=k<24?k:k===24?data[take(1)]:k===25?view.getUint16(take(2)):view.getUint32(take(4))
  if(type===0)return n
  if(type===1)return -1-n
  if(type===3)return utf.decode(data.subarray(take(n),pos))
  if(type===4)return Array.from({length:n},item)
  throw Error('Unexpected motor scene element')
 }
 return item()
}
async function motorScene(files){
 const scene=json(files['event/descriptor.json']).scene_views[0]
 const base=decode(bytes(scene.bases[0].data_base64))[1]
 const {chunks}=json(await unpack(files['event/chunks/packed-index.json.gz'],'gzip'))
 let previous,commands
 return function(time,w,h){
  // Hold each timed scene frame until the next one starts, including on reverse seeks.
  let lo=0,hi=chunks.length
  while(hi-lo>1){
   const mid=(lo+hi)>>1
   if(chunks[mid].raster.timestamp_us<=Math.round(time*1e6))lo=mid
   else hi=mid
  }
  const chunk=chunks[lo]
  if(previous!==chunk){
   // Each event here has a three-byte header, a two-byte length, then CBOR and a sequence number.
   const start=chunk.body_offset+5
   commands=decode(files['event/'+chunk.body_file].subarray(start,start+chunk.raster.payload_bytes))[2]
   previous=chunk
  }
  ctx.save()
  ctx.fillStyle='#101B23';ctx.fillRect(0,0,w,h)
  const scale=Math.min(w/scene.scene_width,h/scene.scene_height)
  ctx.translate((w-scene.scene_width*scale)/2,(h-scene.scene_height*scale)/2)
  ctx.scale(scale,scale)
  function paint(fill,stroke,width){
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   if(stroke&&width){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
  }
  for(const [op,a,b,c,d,e,f,g] of [...base,...commands]){
   ctx.beginPath()
   switch(op){
    case 0:ctx.moveTo(a,b);ctx.lineTo(c,d);paint('',e,f);break
    case 1:case 2:
     for(let j=0;j<a.length;j+=2)ctx.lineTo(a[j],a[j+1])
     if(op===2){ctx.closePath();paint(b,c,d)}else paint('',b,c)
     break
    case 3:ctx.rect(a,b,c,d);paint(e,f,g);break
    case 4:ctx.arc(a,b,c,0,Math.PI*2);paint(d,e,f);break
    case 5:ctx.font=d+'px Segoe UI, sans-serif';ctx.textAlign=f;ctx.fillStyle=e;ctx.fillText(c,a,b);break
   }
  }
  ctx.restore()
 }
}

// Variscope Spatial maps world X forward, Y left, Z up to the renderer.
// Apply each local joint rotation to its original glTF rest orientation.
const webgl=space.getContext('webgl2',{alpha:true,antialias:true})
const renderer=webgl && new T.WebGLRenderer({canvas:space,context:webgl,alpha:true,antialias:true})
const world=new T.Quaternion(-.5,.5,.5,.5),mount=new T.Quaternion(.5,.5,.5,.5)
const localX=new T.Vector3(1,0,0), rotation=new T.Quaternion()
async function spatial(glb,view,id){
 const model=(await new T.GLTFLoader().parseAsync(glb.buffer,'')).scene
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.01,100)
 const arm=id===2, bindings=[]
 if(arm){
  const variant=view.variants.options.find(v=>v.variant_id===view.variants.default_variant_id)
  for(const root of model.children)root.visible=root.name===variant.node_name
  for(const joint of view.joints){
   const node=model.getObjectByName(joint.node_name)
   bindings.push({node,rest:node.quaternion.clone(),key:joint.channel_id})
  }
 }
 const target=arm?model.getObjectByName('arm_a_root'):model
 const box=new T.Box3().setFromObject(target)
 const extent=box.getSize(new T.Vector3()),center=new T.Vector3()
 const size=arm?1.19:Math.max(extent.x,extent.y,extent.z)
 const cameraAxis=(arm?new T.Vector3(.65,.28,-1):new T.Vector3(1,.98,-.84)).normalize()
 const grid=new T.GridHelper(size*18,144,0x37789a,0x37789a)
 grid.material.transparent=true
 grid.material.opacity=.34
 scene.fog=new T.FogExp2(0x102638,.2/size)
 scene.add(model,grid,new T.HemisphereLight(0xe7f6ff,0x8aaccb,1.82))
 for(const [x,y,z,color,power] of [[-4,7,-3,0xfff8e7,2.1],[4,2,3,0x94deff,2.5],[3,1,-5,0xcee5ff,.9]]){
  const light=new T.DirectionalLight(color,power)
  light.position.set(x,y,z)
  scene.add(light)
 }
 return function(data,i,w,h){
  model.quaternion.set(data.q_x[i],data.q_y[i],data.q_z[i],data.q_w[i]).normalize().premultiply(world).multiply(mount)
  for(const {node,rest,key} of bindings){
   node.quaternion.copy(rest).multiply(rotation.setFromAxisAngle(localX,data[key][i]*Math.PI/180))
  }
  if(arm){
   model.updateMatrixWorld()
   box.setFromObject(target).getCenter(center)
   grid.position.y=-.1
  }else{
   // Follow the aircraft while the ground plane tracks recorded displacement.
   model.position.set(data.position_x[i],data.position_y[i],data.position_z[i]).applyQuaternion(world)
   center.copy(model.position)
   grid.position.y=-size*.54+center.y*.88
  }
  camera.aspect=w/h
  camera.position.copy(cameraAxis).multiplyScalar(size*(arm?2.04:2.13)*Math.max(1,1.58/camera.aspect)).add(center)
  camera.lookAt(center);camera.updateProjectionMatrix()
  renderer.render(scene,camera)
 }
}

let device,mode='visual',record,frame=0,plot,visible=true
let running=!matchMedia('(prefers-reduced-motion: reduce)').matches
let epoch,animation,token=0
const headings=['Flight attitude','Phase currents','Joint angles']
const degrees=v=>v.toFixed(1)+'°'
const amps=v=>v.toFixed(2)+' A'
const time=()=>frame/record.rate
const drawLine=(points,color,width=1)=>{
 ctx.strokeStyle=color;ctx.lineWidth=width
 ctx.beginPath()
 for(const [x,y] of points)ctx.lineTo(x,y)
 ctx.stroke()
}
function label(s,x,y,align='center',color='#adc6d8'){
 ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(s,x,y)
}
function dot(x,y,c){
 ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2)
 ctx.fillStyle=c;ctx.fill();ctx.strokeStyle='#081522';ctx.lineWidth=1.5;ctx.stroke()
}
function xy(w,h){
 const s=Math.min(w-95,h-48)/6, x=a=>w/2+a*s, y=a=>h/2-a*s
 for(let n=-3;n<=3;n++){
  const color=n?'#254055':'#547792'
  drawLine([[x(-3),y(n)],[x(3),y(n)]],color)
  drawLine([[x(n),y(-3)],[x(n),y(3)]],color)
  if(n%3===0){label(n,x(n),y(-3)+17);label(n,x(-3)-8,y(n)+4,'right')}
 }
 label('Ib (A)',x(-3),y(3)-9,'left',colors[1])
 label('Ia (A)',x(3)+7,y(0)+4,'left',colors[0])
 const {ia,ib}=record.data
 const n=8*record.rate, start=Math.min(record.count-n,Math.floor(frame/n)*n)
 const points=Array.from({length:n},(_,i)=>[x(ia[start+i]),y(ib[start+i])])
 drawLine(points,'#50d9df',1.65)
 dot(x(ia[frame]),y(ib[frame]),'white')
}
function waves(w,h){
 const motor=device===1, speed=mode==='speed', channels=speed?['speed','speed-ref']:devices[device].channels
 const left=39,right=w-19,top=31,bottom=h-28
 const axis=speed?14:motor?3:device===0?180:120,mid=speed?60:0
 const windowSize=(motor?8:device===2?24:36)*record.rate
 const first=Math.floor(frame/windowSize)*windowSize, last=Math.min(record.count-1,first+windowSize)
 const span=last-first
 plot={left,right,first,span}
 const x=i=>left+(right-left)*(i-first)/span
 const y=a=>bottom-(bottom-top)*(a-mid+axis)/(axis*2)
 label(speed?'Shaft speed (rpm)':headings[device]+(motor?' (A)':' (°)'),left,17,'left','#d2e3ef')
 for(let j=-2;j<=2;j++){
  const val=mid+j*axis/2
  drawLine([[left,y(val)],[right,y(val)]],j?'#254055':'#547792')
  label(val,left-7,y(val)+4,'right')
 }
 for(let k=0;k<=8;k++){
  const i=first+span*k/8
  drawLine([[x(i),top],[x(i),bottom]],'#254055')
  if(k%2===0)label(+(i/record.rate).toFixed(1)+'s',x(i),bottom+18,k===8?'right':'center')
 }
 channels.forEach((key,k)=>{
  const seq=record.data[key]
  ctx.beginPath();ctx.strokeStyle=colors[k];ctx.lineWidth=w<400?1.5:1.9
  for(let i=first;i<=last;i++){
   if(i>first&&key==='yaw'&&Math.abs(seq[i]-seq[i-1])>180)ctx.moveTo(x(i),y(seq[i]))
   else ctx.lineTo(x(i),y(seq[i]))
  }
  ctx.stroke()
 })
 drawLine([[x(frame),top],[x(frame),bottom]],'#e3f7ff',1.3)
 channels.forEach((key,k)=>dot(x(frame),y(record.data[key][frame]),colors[k]))
}

function render(){
 if(!record)return
 const w=stage.clientWidth,h=stage.clientHeight
 const model=mode==='visual'&&device!==1
 space.hidden=!model;trace.hidden=model
 const meta=devices[device]
 const dpr=Math.min(2,devicePixelRatio)
 if(model){
  if(space.width!==Math.round(w*dpr)||space.height!==Math.round(h*dpr))
   renderer.setSize(Math.round(w*dpr),Math.round(h*dpr),false)
  record.model(record.data,frame,w,h)
 }else{
  if(trace.width!==Math.round(w*dpr)||trace.height!==Math.round(h*dpr)){
   trace.width=Math.round(w*dpr);trace.height=Math.round(h*dpr)
  }
  ctx.setTransform(dpr,0,0,dpr,0,0)
  ctx.clearRect(0,0,w,h)
  ctx.font=(w<400?'10px':'12px')+' Consolas,monospace'
  trace.style.cursor=mode==='wave'||mode==='speed'?'crosshair':'default'
  if(mode==='visual')record.motor(time(),w,h)
  else if(mode==='xy')xy(w,h)
  else waves(w,h)
 }
 const values=mode==='speed'?['Speed '+record.data.speed[frame].toFixed(2)+' rpm','Target 60 rpm']:meta.channels.slice(0,mode==='xy'?2:3).map((key,k)=>{
  const value=record.data[key][frame]
  return meta.labels[k]+' '+(device===1?amps:degrees)(value)
 })
 const fields=$('#values')
 if(fields.childElementCount!==values.length){
  fields.replaceChildren(...values.map((_,i)=>{
   const el=document.createElement('span');el.style.color=colors[i];return el
  }))
 }
 values.forEach((s,i)=>{fields.children[i].textContent=s})
 slider.value=frame
 $('#clock').value=time().toFixed(2)
 slider.setAttribute('aria-valuetext',$('#clock').value+' seconds, '+values.join(', '))
}
function tick(now){
 if(!record||!running||!visible||document.hidden)return
 if(epoch==null)epoch=now-frame/record.rate*1000
 const i=Math.max(0,Math.floor((now-epoch)*record.rate/(1000*record.step)+1e-6)*record.step)
 if(i>=record.count){
  frame=record.count-record.step;render();setRunning(false);return
 }
 if(i!==frame){frame=i;render()}
 animation=requestAnimationFrame(tick)
}
function setRunning(on){
 running=on
 play.setAttribute('aria-label',on?'Pause':'Play')
 play.title=on?'Pause':'Play'
 play.querySelector('path').setAttribute('d',on?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3v18l15-9z')
 cancelAnimationFrame(animation);epoch=null
 if(on&&record&&visible&&!document.hidden)animation=requestAnimationFrame(tick)
}
function showMode(next){
 mode=next
 for(const b of document.querySelectorAll('[data-mode]')){
  b.hidden=['xy','speed'].includes(b.dataset.mode)&&device!==1
  b.setAttribute('aria-pressed',b.dataset.mode===mode)
 }
 trace.setAttribute('aria-label',mode==='visual'?'Motor cross-section and current vector':mode==='xy'?'Phase B versus phase A current':mode==='speed'?'Shaft speed and target speed':headings[device]+' over time')
 space.setAttribute('aria-label',devices[device].name+' in the recorded 3D pose')
 render()
}
async function select(id,next='visual'){
 const version=++token, meta=devices[id]
 if(record)devices[device].resume=frame
 record=null;device=id
 cancelAnimationFrame(animation)
 play.disabled=slider.disabled=true
 space.hidden=trace.hidden=true
 loading.hidden=false;loading.textContent='Loading recording…'
 $('#values').replaceChildren()
 const [name,encoded]=replayFiles[id]
 if(!meta.archive){
  meta.archive=bytes(encoded)
  meta.url=URL.createObjectURL(new Blob([meta.archive],{type:'application/octet-stream'}))
 }
 $('#recording').download=name
 $('#recording').href=meta.url
 $('#recording').setAttribute('aria-label','Download '+name)
 $('#tip').textContent=meta.tip
 for(const b of document.querySelectorAll('[data-device]'))b.setAttribute('aria-pressed',Number(b.dataset.device)===id)
 const unavailable=!webgl&&id!==1
 $('[data-mode=visual]').disabled=unavailable
 if(unavailable)$('#tip').textContent='3D requires WebGL 2. You can still replay the waveforms or download the recording.'
 showMode(unavailable?'wave':next)
 try{
  const loaded=await (meta.promise??=readRecording(id))
  if(token!==version)return
  record=loaded
  frame=meta.resume??Math.round(meta.start*record.rate)
  slider.max=record.count-record.step
  slider.step=record.step
  $('#duration').textContent=(slider.max/record.rate).toFixed(2)+' s'
  loading.hidden=true
  play.disabled=slider.disabled=false
  render();setRunning(running)
 }catch(error){
  if(token!==version)return
  console.error(error)
  loading.hidden=false;loading.textContent='Preview unavailable. Download the recording to open it in Variscope.'
 }
}
for(const b of document.querySelectorAll('[data-device]'))b.onclick=()=>{
 if(device!==Number(b.dataset.device))select(Number(b.dataset.device),mode==='wave'?'wave':'visual')
}
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>showMode(b.dataset.mode)
play.onclick=()=>{
 if(!running&&frame===record.count-record.step){frame=0;render()}
 setRunning(!running)
}
slider.oninput=()=>{setRunning(false);frame=+slider.value;render()}
function seek(e){
 const x=e.clientX-trace.getBoundingClientRect().left
 const p=Math.min(1,Math.max(0,(x-plot.left)/(plot.right-plot.left)))
 const step=record.step
 const last=plot.first+plot.span===record.count-1?record.count-step:plot.first+plot.span-step
 frame=Math.min(last,plot.first+Math.round(plot.span*p/step)*step)
 render()
}
trace.onpointerdown=e=>{
 if((mode!=='wave'&&mode!=='speed')||!record)return
 setRunning(false);trace.setPointerCapture(e.pointerId);seek(e)
}
trace.onpointermove=e=>{if(mode==='wave'&&trace.hasPointerCapture(e.pointerId))seek(e)}
new ResizeObserver(render).observe(stage)
new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting;setRunning(running)
}).observe(stage)
document.addEventListener('visibilitychange',()=>setRunning(running))
function motorLink(){
 if(location.hash!=='#drive-xy')return
 if(device===1)showMode('xy')
 else select(1,'xy')
 stage.scrollIntoView({block:'center'})
}
window.addEventListener('hashchange',motorLink)
$('a[href="#drive-xy"]').onclick=()=>{if(location.hash==='#drive-xy')motorLink()}
if(location.hash==='#drive-xy')motorLink()
else select(0)
})()
