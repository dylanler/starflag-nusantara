import * as T from 'three'
import { paint, quad, randomStream, skyVertex, TAU, texture, light, V } from './common'
import nebula from './shaders/nebula.glsl?raw'
import jump from './shaders/jump.glsl?raw'

function star(c:CanvasRenderingContext2D,x:number,y:number,r:number,tint:string) {
  c.save()
  c.translate(x,y)
  c.scale(r,r)
  const g = c.createRadialGradient(0,0,0,0,0,9)
  g.addColorStop(0,tint)
  g.addColorStop(.16,tint+'73')
  g.addColorStop(.4,tint+'24')
  g.addColorStop(1,tint+'00')
  c.fillStyle=g
  c.fillRect(-9,-9,18,18)
  c.fillStyle='#fff5d5'
  c.beginPath()
  c.arc(0,0,.69,0,TAU)
  c.fill()
  c.beginPath()
  c.moveTo(0,-4.7)
  for(let i=0;i<4;i++) {
    c.lineTo(.28,-.36); c.lineTo(4.7,0)
    c.rotate(Math.PI*.5)
  }
  c.fill()
  c.restore()
}

type Point = [number,number]
export function wau(c:CanvasRenderingContext2D, lit=true) {
  const dots:Point[]=[]
  const path=(points:Point[],thin=false)=>{
    c.beginPath()
    for (const [x,y] of points){
      c.lineTo(x,y)
      if (!thin && x>=0) dots.push([x,y])
    }
    c.lineWidth=thin?.69:1.42
    c.strokeStyle=thin?'#ffbb5c99':'#ffcf78dc'
    c.stroke()
  }
  for (let i=0;i<2;i++) {
    // Curled bamboo edges, floral inlays and an open crescent tail.
    c.save()
    c.strokeStyle='#ffb437bc'
    c.fillStyle='#ff4c8047'
    c.lineWidth=.75
    const sail=new Path2D('M0 -95 Q9 -71 27 -59 C62 -52 91 -30 106 9 Q40 -20 0 29 M0 29 Q32 63 61 35 Q56 76 0 87')
    c.fill(sail)
    c.stroke(sail)
    c.stroke(new Path2D('M0 -79 Q11 -59 27 -53 Q72 -42 91 -2 M0 37 Q25 61 54 44 Q42 70 0 81 M0 20 Q39 -17 91 -2'))
    c.lineWidth=.62
    for(const [cx,cy,r] of [[37,-27,18],[15,63,12],[11,-49,11],[71,-18,9]]){
      c.save()
      c.translate(cx,cy)
      c.strokeStyle='#ffcd6399'
      c.fillStyle='#ff922e36'
      for(let j=0;j<8;j++){
        c.rotate(TAU/8)
        c.beginPath()
        c.moveTo(0,2)
        c.quadraticCurveTo(-.28*r,.56*r,0,r)
        c.quadraticCurveTo(.28*r,.56*r,0,2)
        c.fill()
        c.stroke()
      }
      c.restore()
    }
    c.restore()
    path([[0,-95],[27,-59],[58,-47],[83,-24],[106,9],[76,-1],[47,-3],[26,5],[0,29]])
    path([[0,29],[21,44],[43,48],[61,35],[55,58],[37,73],[0,87]])
    path([[27,-59],[0,-17],[47,-3],[58,-47],[76,-1],[83,-24]],true)
    path([[0,-17],[26,5],[27,-59],[0,-51]],true)
    path([[0,29],[37,73],[43,48],[55,58]],true)
    path([[0,-95],[0,-17],[0,29],[0,87]],true)
    c.scale(-1,1)
  }
  path([[0,87],[7,105],[-5,120],[-2,135]],true)
  if(!lit)return
  for(const [i,[x,y]] of dots.slice(0,dots.length/2).entries()){
    const r=[0,4,8,12,16].includes(i)?3.25:i%3===0?2.3:1.66
    star(c,x,y,r,'#ffb531')
    if(x)star(c,-x,y,r,'#ffb531')
  }
  star(c,0,-17,4,'#ffbf4a')
}

// A field of woven diamonds follows each ribbon around the sky.
function songket(c:CanvasRenderingContext2D,phase:number,side:number) {
  const rand=randomStream(side+42)
  function point(t:number,n:number) {
    const angle=t*1.75+phase
    const a=.35+.65*Math.pow(Math.cos(2*t-1),2)
    const x=side*(40+1570*t)
    const y=313+134*Math.sin(angle*3.1)-230*t+82*Math.sin(angle*1.36)
    return [x,y+n*a] as Point
  }
  const line=(pts:Point[],w:number,col:string)=>{
    c.beginPath()
    for (const [x,y] of pts)c.lineTo(x,y)
    c.lineWidth=w
    c.strokeStyle=col
    c.stroke()
  }
  for (let j=-8;j<=8;j++) {
    if (Math.abs(j)<3)continue
    const pts:Point[]=[]
    for (let t=.008;t<1;t+=.002) pts.push(point(t,j*11+18*Math.sin(12*t+j*.19)))
    line(pts,rand()*1.8+.7,'#ffbd5175')
  }
  for(let j=0;j<26;j++) {
    const t=j/26
    const P=(u:number,v:number)=>point(t+u/52,30*v+18*Math.sin(12*t))
    for (let s=.4;s<=1.2;s+=.3)line([P(1-s,0),P(1,s),P(1+s,0),P(1,-s),P(1-s,0)],1.7,'#ffcb6099')
    for (const s of [-1,1]) {
      line([P(0,0),P(0,.8*s),P(.5,1.2*s),P(0,1.65*s),P(-.5,1.2*s),P(0,.8*s)],1.5,'#ffcb6090')
      for(let k=0;k<20;k++){
        const [x,y]=P(rand()*2,(1.1+rand()*3.3)*s)
        c.fillStyle='#ffbf56aa'
        c.fillRect(x,y,rand()*3,rand()*3)
      }
    }
    if(rand()>.46)star(c,...P(1,0),rand()*2.4+1.4,'#ffb339')
  }
}
function embroidery() {
  const rand = randomStream(57241)
  const map = paint(4096,2048,c=>{
    c.translate(2048,1024)
    for(let i=0;i<2400;i++) {
      const bright=rand()**7
      c.globalAlpha=.38+rand()*.62
      star(c,(rand()-.5)*4096,(rand()-.5)*2048,.29+bright*1.04,rand()>.55?'#ffa943':'#8ec4ff')
    }
    c.globalAlpha=.135
    songket(c,.55,-1)
    songket(c,-.42,1)
  })
  map.anisotropy=1
  map.colorSpace=T.NoColorSpace
  map.wrapS=T.MirroredRepeatWrapping
  return map
}

export function makeSky(
  scene:T.Scene,
  moodUniforms?:{uNebulaGain:{value:number},uVoidDepth:{value:number},uNebulaTint:{value:T.Color}},
) {
  const sky=texture('angkasa')
  sky.anisotropy=1
  sky.wrapS=T.MirroredRepeatWrapping
  sky.wrapT=T.ClampToEdgeWrapping
  const elapsed={value:0}
  const uniforms={
    sky:{value:sky}, stitching:{value:embroidery()}, elapsed,
    sunlight:{value:new V()},proj:{value:new T.Matrix4()}, orientation:{value:new T.Matrix4()},
    uNebulaGain: moodUniforms?.uNebulaGain ?? { value: 0.84 },
    uVoidDepth: moodUniforms?.uVoidDepth ?? { value: 1.18 },
    uNebulaTint: moodUniforms?.uNebulaTint ?? { value: new T.Color(0.46, 0.16, 0.64) },
  }
  quad(scene,new T.ShaderMaterial({uniforms,vertexShader:skyVertex,fragmentShader:nebula}),-1000)

  const sun = new T.Group()
  scene.add(sun)
  const pos=new V(-.291,-.102,-1).multiplyScalar(4900)
  light(sun,'#ff6224',1900,0,0,0,.31)
  light(sun,'#ff8431',720,0,0,0,.55)
  light(sun,'#fffbe2',121,0,0,0)
  light(sun,'#ffaf4c',4200,0,0,0,.84).scale.y=18
  light(sun,'#ffd378',510,0,0,0,.9).scale.x=11

  const warp={value:0}, aspect={value:1}
  const tunnel=quad(scene,new T.ShaderMaterial({
    transparent:true,uniforms:{elapsed,warp,aspect},vertexShader:skyVertex,fragmentShader:jump
  }),1000)
  return (camera:T.PerspectiveCamera,time:number,intensity:number) => {
    elapsed.value=time
    uniforms.proj.value.copy(camera.projectionMatrixInverse)
    uniforms.orientation.value.copy(camera.matrixWorld)
    pos.x=-Math.min(.291,camera.aspect*.285)*4900
    uniforms.sunlight.value.copy(pos)
    sun.position.copy(camera.position).add(pos)
    aspect.value=camera.aspect
    warp.value=intensity
    tunnel.visible=intensity>.001
  }
}
