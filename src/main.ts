import { Chase } from './chase'
import { capital } from './city'
import { makeOutposts, type Flag } from './outposts'
import { icon, makeHUD } from './hud'
import { damp, clamp, TAU, V } from './common'
import * as T from 'three'
import { flightDust } from './dust'
import { buildShip } from './ship'
import { makeSky } from './sky'
import { planet } from './planet'
import { flightRenderer } from './render'
import { CosmicAtmosphere } from './studio/atmosphere'
import { StarflagEasterEggs } from './studio/easterEggs'
import { buildOrbitalMyvi } from './studio/cameos'
import { StarflagSoundscape } from './studio/soundscape'
import { StarflagPerfGovernor } from './studio/perfGovernor'
import { installStarflagStudioHud } from './studio/studioHud'

const canvas=document.querySelector<HTMLCanvasElement>('#space')!
const scene=new T.Scene()
const atmosphere=new CosmicAtmosphere()
const renderer=flightRenderer(canvas,scene,atmosphere.uniforms.uBloomGain)
const camera=new T.PerspectiveCamera(54,innerWidth/innerHeight,.4,18500)
const sky=makeSky(scene,atmosphere.uniforms)
const dust=flightDust(scene)
const craft=buildShip()
scene.add(craft.ship)
const myvi=buildOrbitalMyvi(scene)
const worlds=makeOutposts(scene)
const horizon=new T.Group()
scene.add(horizon)
horizon.position.set(-1.01,-1.39,-1).multiplyScalar(2650)
const tickHorizon=planet(horizon,2650*1.21,2)
const tickCapital=capital(horizon,2650*1.21)
const audio=new StarflagSoundscape()
const eggs=new StarflagEasterEggs()
const perf=new StarflagPerfGovernor()
const ui=makeHUD()
const {get,hud,panel,dialog}=ui
const saved='nusantara2157:flags'
const flags:Record<number,Flag>={}
try {
  const log=JSON.parse(localStorage.getItem(saved)??'{}')
  for (const w of worlds){
    const flag=log?.[w.id]
    if(flag==='jalur'||flag==='wau'){
      flags[w.id]=flag
      w.raise(flag)
    }
  }
} catch { /* Storage can be unavailable in a private browser. */ }

const keys=new Set<string>()
const position=new V()
const axis=new V(0,1,0)
const arrivalAngles=[0,-.91,.32,2.45,.18]
for (const w of worlds) {
  w.signal.position.applyAxisAngle(axis,arrivalAngles[w.id])
  w.signal.rotation.y=arrivalAngles[w.id]
}
let yaw=0,steer=0,speed=0,vertical=0,boost=0
const chase=new Chase()
let selected=0,at=-1,clean=false
let drag: {x:number,y:number,panX:number,panY:number,id:number}|undefined
let jump:{start:number,id:number,landed:boolean}|undefined
let narrow=false
const targetName=get('jump').querySelector('h2')!
const speedText=get('speed'), fuel=get('fuel')
const forward=new V()
const offset=new V()
const shipPos=new V()
const normal=new V()
const projection=new V()
const arriveOffset=new V()
const camRight=new V()
const toObj=new V()
const markerDists=ui.markers.map(el=>el.querySelector('small')!)
let renderScale=1
let wasBoosting=false

function spatialPan(target:T.Vector3){
  camRight.set(1,0,0).applyQuaternion(camera.quaternion)
  toObj.copy(target).sub(camera.position)
  const len=toObj.length()
  if(len<1e-4)return 0
  return clamp(toObj.dot(camRight)/len,-1,1)
}

const studioHud=installStarflagStudioHud({
  atmosphere,
  eggs,
  getVolume:()=>audio.getVolume(),
  setVolume:v=>audio.setVolume(v),
  onMoodChange:()=>{
    audio.playMoodShift()
    ui.toast('Mood · '+atmosphere.getPreset().name)
  },
  onUiTick:()=>audio.playUiTick(),
  onToggleClean:()=>display(),
})

eggs.onUnlock((egg,isNew)=>{
  if(egg.id==='space_myvi'){
    myvi.flash()
    audio.playMyviHorn(spatialPan(myvi.position))
  } else {
    audio.playEasterEggChime()
  }
  if(egg.id==='keris_overdrive')atmosphere.triggerOverdrive()
  ui.toast((isNew?'Nusantara Secret':'Signal Awakened')+' · '+egg.title+' ('+eggs.getFoundCount()+'/5)')
  studioHud.refreshEggs()
})

function arrive(id:number){
  const w=worlds[id]
  yaw=arrivalAngles[id]??0
  if(w){
    const depth=w.radius*(narrow?5.1:id===3?4.31:3.9)
    arriveOffset.set(-(narrow?.012:.176)*depth,-(narrow?.068:.106)*depth,depth).applyAxisAngle(axis,yaw)
    position.copy(w.position).add(arriveOffset)
    if(id===1)eggs.unlock('kopi_nine')
    if(id===3)eggs.unlock('merdeka_salute')
    if(id===4)eggs.unlock('wau_harmonic')
  }else position.set(0,0,0)
  at=id
  selected=Math.max(0,id)
  speed=vertical=steer=boost=0
  chase.reset(yaw,at>=0)
  ui.state(at,flags)
}
function resize(){
  camera.aspect=innerWidth/innerHeight
  narrow=camera.aspect<1.12
  chase.resize(camera.aspect)
  const turn=-clamp((1.24-camera.aspect)*.42,0,.34)
  horizon.rotation.set(0,turn,0)
  horizon.position.set(-1.01,-1.435,-1).multiplyScalar(2650).applyQuaternion(horizon.quaternion)
  for(const w of worlds) {
    const {x,y,d,z}=w.info
    w.position.set(x*(narrow?Math.min(1,camera.aspect*(w.id===0?.62:.76)):1),
      y+(narrow&&w.id===0?.046:0),z).multiplyScalar(d*(narrow&&w.id===0?1.12:1))
  }
  if(at>=0&&Math.hypot(speed,vertical)<1)arrive(at)
  camera.updateProjectionMatrix()
  renderer.resize(innerWidth,innerHeight,renderScale)
}
addEventListener('resize',resize)
resize()
arrive(-1)

function warp(id:number) {
  if(jump)return
  panel()
  if(id===at&&id>=0)return
  drag=undefined
  keys.clear()
  get('toast').hidden=true
  jump={start:performance.now(),id,landed:false}
  targetName.textContent=worlds[id]?.info.name??'Home sector'
  get('jump').hidden=false
  hud.classList.add('jumping')
  audio.warp()
}
function plant(flag:Flag) {
  if(at<0)return
  worlds[at].raise(flag)
  flags[at]=flag
  try {localStorage.setItem(saved,JSON.stringify(flags))} catch { /* Keep the session log in memory. */ }
  panel()
  ui.state(at,flags)
  audio.celebrate()
  eggs.unlock('merdeka_salute')
  ui.toast(Object.keys(flags).length===5?'Expedition complete! All 5 flags planted.':(flag==='jalur'?'Jalur Gemilang':'Wau Bulan')+' planted · '+worlds[at].info.name)
}
function showMap(){
  if(jump)return
  keys.clear()
  if(dialog.open&&!get('chart').hidden)panel()
  else panel('chart')
}
function primary() {
  if(at===-1)warp(selected)
  else if(flags[at])showMap()
  else panel('flags')
}
function display(){
  panel()
  clean=!clean
  hud.classList.toggle('clean',clean)
  get('clean').hidden=!clean
}
function setIcon(el:HTMLElement,i:Parameters<typeof icon>[0],label:string){
  el.innerHTML=icon(i)
  el.title=label
  el.setAttribute('aria-label',label)
}
get('mapButton').onclick=get('score').onclick=showMap
get('help').onclick=get('legend').onclick=()=>{keys.clear();panel('manual')}
get('photo').onclick=get('restore').onclick=display
get('close').onclick=()=>panel()
get('home').onclick=()=>warp(-1)
get('malaysia').onclick=()=>plant('jalur')
get('moon').onclick=()=>plant('wau')
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return
  const {left,right,top,bottom}=dialog.getBoundingClientRect()
  if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)panel()
})
ui.primary.onclick=primary
get('sound').onclick=()=>{
  audio.toggle()
  const s=get('sound')
  setIcon(s,audio.active?'on':'off',audio.active?'Mute sound':'Enable sound')
  s.classList.toggle('active',audio.active)
  s.setAttribute('aria-pressed',String(audio.active))
}
get('fullscreen').hidden=!document.fullscreenEnabled
get('fullscreen').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{ui.toast('Fullscreen is unavailable in this browser.')}
}
document.addEventListener('fullscreenchange',()=>{
  const full=!!document.fullscreenElement
  setIcon(get('fullscreen'),full?'exit':'screen',full?'Exit fullscreen':'Enter fullscreen')
})
for(const w of worlds){
  ui.markers[w.id].onclick=ui.sites[w.id].onclick=()=>warp(w.id)
}

const controlCodes=['KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowRight','ArrowLeft']
addEventListener('keydown',e=>{
  if(jump||e.metaKey||e.ctrlKey||e.altKey)return
  const t=e.target
  const inField=t instanceof HTMLInputElement||t instanceof HTMLTextAreaElement||t instanceof HTMLSelectElement
  if(!e.repeat&&e.code==='F2'){e.preventDefault();studioHud.toggle();return}
  if(inField){
    if(e.code==='Escape'&&studioHud.isOpen())studioHud.toggle()
    return
  }
  if(!e.repeat){
    eggs.handleKey(e.code)
    if(e.code==='KeyB'){
      const d=craft.ship.position.distanceTo(myvi.position)
      myvi.flash()
      audio.playMyviHorn(spatialPan(myvi.position))
      if(d<220)eggs.unlock('space_myvi')
      else ui.toast('High-beams flashed · Fly closer to intercept the Myvi 2157!')
    }
  }
  if(e.code==='KeyM'&&!e.repeat){showMap();return}
  if(dialog.open)return
  if(controlCodes.includes(e.code)){
    e.preventDefault()
    keys.add(e.code)
    return
  }
  if(e.repeat)return
  if(e.code==='Escape'){
    if(studioHud.isOpen())studioHud.toggle()
    else if(clean)display()
    else {chase.center()}
  }
  if(e.code==='Space'){e.preventDefault();primary()}
  if(e.code==='KeyF'&&at>=0)panel('flags')
  if(e.code==='KeyH')display()
  if(e.code==='KeyT'){
    e.preventDefault()
    selected=(selected+1)%worlds.length
    audio.playBeaconPing(spatialPan(worlds[selected].position),camera.position.distanceTo(worlds[selected].position))
    ui.toast('Warp target · '+worlds[selected].info.name)
    if(at>=0)showMap()
  }
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();drag=undefined})
document.addEventListener('visibilitychange',()=>{
  keys.clear()
  drag=undefined
  audio.setHidden(document.hidden)
})
for(const el of hud.querySelectorAll<HTMLButtonElement>('[data-key]')){
  el.onpointerdown=e=>{
    el.setPointerCapture(e.pointerId)
    keys.add(el.dataset.key!)
    el.classList.add('pressed')
  }
  el.onlostpointercapture=()=>{
    keys.delete(el.dataset.key!)
    el.classList.remove('pressed')
  }
}
// Use projected world discs as additional touch targets for small beacons.
canvas.onpointerup=e=>{
  if(at>=0||!drag||jump||clean||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)return
  let nearest=Infinity,id=-1
  for(const w of worlds){
    projection.copy(w.position).project(camera)
    if(projection.z>1)continue
    const d=camera.position.distanceTo(w.position)
    const r=w.radius*innerHeight/(2*d*Math.tan(camera.fov*Math.PI/360))
    if(d<nearest&&Math.hypot(e.clientX-(.5+projection.x*.5)*innerWidth,e.clientY-(.5-projection.y*.5)*innerHeight)<r){
      nearest=d
      id=w.id
    }
  }
  if(id>=0)warp(id)
}
canvas.onpointerdown=e=>{
  if(e.button!==0||jump)return
  drag={x:e.clientX,y:e.clientY,panX:chase.targetX,panY:chase.targetY,id:e.pointerId}
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  chase.targetX=drag.panX-(e.clientX-drag.x)*5/innerWidth
  chase.targetY=clamp(drag.panY-(e.clientY-drag.y)*3/innerHeight,-1.08,.92)
}
canvas.onlostpointercapture=()=>{drag=undefined}

function showMarkers(){
  const aspect=camera.aspect
  for(const w of worlds) {
    const m=ui.markers[w.id]
    if(at>=0||jump){m.hidden=true;continue}
    projection.copy(w.position).project(camera)
    const d=camera.position.distanceTo(w.position)
    const radius=innerHeight*w.radius/(2*d*Math.tan(camera.fov*Math.PI/360))
    let x=(.5+projection.x*.5)*innerWidth
    let y=(.5-projection.y*.5)*innerHeight
    const left=x<innerWidth*.43
    x+=radius*(left?1.17:-1.075)
    y-=radius*.36
    if(narrow&&w.id===0){
      x+=radius*.42
      y-=radius*.53
    }
    if(projection.z>1||projection.z< -1||x<18||x>innerWidth-18||y<85||y>innerHeight-140){
      m.hidden=true
      continue
    }
    if(aspect<.95&&w.id!==selected){m.hidden=true;continue}
    m.hidden=false
    m.classList.toggle('selected',w.id===selected)
    m.classList.toggle('flip',x<Math.min(320,innerWidth*.48))
    m.style.setProperty('--text-shift',clamp(x,116,innerWidth-116)-x+'px')
    m.style.left=x.toFixed(1)+'px'
    m.style.top=y.toFixed(1)+'px'
    markerDists[w.id].textContent=(d/100).toFixed(1)+' AU'
  }
}

const held=(a:string,b?:string)=>Number(keys.has(a)||!!b&&keys.has(b))
function fly(dt:number) {
  const {arm,elevation}=chase
  const turning=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
  const pushing=held('ShiftLeft','ShiftRight')
  const thrust=pushing||held('KeyW','ArrowUp')-held('KeyS','ArrowDown')
  const lift=held('KeyE')-held('KeyQ')
  if(keys.size&&!drag&&(chase.targetX||chase.targetY))chase.center()
  const feel=atmosphere.feelScale
  steer=damp(steer,turning,7.8*feel,dt)
  yaw-=steer*dt*.92*feel
  boost=damp(boost,pushing,5.2*feel,dt)
  speed=damp(speed,thrust*(112+boost*265)*feel,4.5*feel,dt)
  vertical=damp(vertical,lift*84*feel,4*feel,dt)
  forward.set(-Math.sin(yaw),0,-Math.cos(yaw))
  position.addScaledVector(forward,speed*dt)
  position.y+=vertical*dt

  // Smooth tangential surface deflection — never snap, teleport, or clear input.
  offset.set(0,-elevation,-arm).applyAxisAngle(axis,yaw)
  shipPos.copy(position).add(offset)
  for(const w of worlds){
    const minDist=w.radius*1.48+10
    const dist=shipPos.distanceTo(w.position)
    if(dist<minDist){
      normal.copy(shipPos).sub(w.position)
      if(normal.lengthSq()<1e-6)normal.set(0,1,0)
      else normal.normalize()
      const push=minDist-dist
      position.addScaledVector(normal,push)
      shipPos.addScaledVector(normal,push)
      // Dampen only the inward component of velocity so the craft glides smoothly around the sphere.
      const inward=forward.dot(normal)*speed+normal.y*vertical
      if(inward<0){
        speed*=Math.max(.35,1+inward*.004)
        vertical-=normal.y*inward*.6
      }
    }
  }
  const horizonMin=2650*1.21+arm+14
  const horizonDist=shipPos.distanceTo(horizon.position)
  if(horizonDist<horizonMin){
    normal.copy(shipPos).sub(horizon.position).normalize()
    position.addScaledVector(normal,horizonMin-horizonDist)
  }

  // Continuous orbital zone detection with hysteresis (no teleport / no reset).
  let nearestId=-1,nearestDist=Infinity
  for(const w of worlds){
    const d=shipPos.distanceTo(w.position)
    const enter=w.radius*4.8+arm
    const stay=w.radius*5.8+arm
    if(d<(at===w.id?stay:enter)&&d<nearestDist){
      nearestDist=d
      nearestId=w.id
    }
  }
  if(nearestId!==at){
    const prev=at
    at=nearestId
    if(at>=0)selected=at
    else if(prev>=0)selected=(prev+1)%worlds.length
    ui.state(at,flags)
  }
}

let last=performance.now(),elapsed=0
function animate(ms:number) {
  const rawDt=Math.max(0,(ms-last)/1000)
  // Clamped dt <= 0.05 prevents physics spikes on tab switches
  const dt=clamp(rawDt,0,.05)
  last=ms
  elapsed+=dt
  atmosphere.update(dt,renderer.renderer,renderer.lights)
  let intensity=0
  if(jump){
    const phase=clamp((ms-jump.start)/2470,0,1)
    intensity=Math.sin(phase*Math.PI)
    if(phase>.5&&!jump.landed){
      jump.landed=true
      arrive(jump.id)
    }
    if(phase===1){
      jump=undefined
      hud.classList.remove('jumping')
      get('jump').hidden=true
    }
  }else if(!dialog.open){
    const steps=Math.max(1,Math.ceil(dt*90))
    for(let i=0;i<steps;i++)fly(dt/steps)
  }

  const boostingNow=boost>.52
  if(boostingNow&&!wasBoosting)audio.playBoostEngage()
  wasBoosting=boostingNow

  const parked=at>=0&&Math.hypot(speed,vertical)<2&&!keys.size
  const bearing=chase.follow(camera,craft.ship,position,yaw,speed,steer,vertical,boost,intensity,elapsed,dt,parked)
  const power=Math.max(boost,intensity,.36*Math.abs(speed)/112)
  craft.fire(elapsed,Math.min(1,power),steer,atmosphere.overdrive)
  myvi.tick(elapsed,dt)
  if(!eggs.has('space_myvi')&&Math.hypot(speed,vertical)>5&&craft.ship.position.distanceTo(myvi.position)<44)eggs.unlock('space_myvi')
  audio.flight(speed,boost,vertical,parked||dialog.open)
  sky(camera,elapsed,intensity)
  dust(camera,dt,speed,boost,parked)
  for(const world of worlds)world.tick(elapsed)
  tickHorizon(elapsed)
  tickCapital(elapsed)
  // Dialog backdrops hold a static frame so the GPU can idle while reading.
  if(!dialog.open)renderer.draw(camera,craft.ship.position)
  const nextScale=perf.tick(ms,rawDt,renderer.renderer,renderer.lastDrawCalls,renderer.lastTriangles,eggs.getFoundCount(),atmosphere.currentMood,renderer.isSoftware)
  if(nextScale!==null){
    renderScale=nextScale
    renderer.resize(innerWidth,innerHeight,renderScale)
  }
  studioHud.updatePerf(perf.getSnapshot())
  if(!clean&&!jump) {
    showMarkers()
    const km=Math.round((parked?0:1280)+Math.hypot(speed,vertical)*18)
    speedText.textContent=km.toLocaleString('en-US')
    fuel.style.width=(parked?0:Math.min(100,54+Math.abs(speed)*.13))+'%'
    get('boosting').hidden=boost<.52
    ui.compass(-bearing*360/TAU)
  }
  requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
