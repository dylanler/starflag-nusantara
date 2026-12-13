import * as T from 'three'
import { bar, basic, light, mesh, paint, randomStream, ring, TAU, V } from './common'
import { kopi } from './kopitiam'
import { alloy } from './surface'
import { planet } from './planet'
import wauCloud from './shaders/wau.glsl?raw'
import { wau } from './sky'
import { jalur } from './ship'

export const routes=[
  {name:'Bintang Peranakan', type:'Crystal planet', color:'#70efe8', x:.368,y:.15,z:-1, d:830,r:.186,
    story:'Turquoise crystals chime in the rings above a sea of porcelain islands.'},
  {name:'Kopi-9 Orbital Kopitiam', type:'Orbital station', color:'#ff965c', x:1.27,y:-.12,z:.36,d:720,r:.155,
    story:'Teh tarik, kurang manis. The longest pour in the galaxy never touches the ground.'},
  {name:'Cendol Ice Moon',type:'Frozen moon', color:'#a0e9fc', x:-.589,y:.037,z:-1,d:1520,r:.052,
    story:'Pandan glaciers drift through clouds of coconut mist over rivers of gula Melaka.'},
  {name:'Merdeka Beacon Dyson Spire',type:'Solar array', color:'#ffce72',x:-.76,y:.17,z:1.25,d:982,r:.198,
    story:'A needle of sunlight marks the bicentenary of Merdeka, 1957–2157.'},
  {name:'Wau Nebula',type:'Stellar nursery',color:'#fda0e1',x:-.442,y:.241,z:-1,d:1130,r:.104,
    story:'A celestial wau bulan rides the magnetic winds over a nursery of newborn stars.'}
]
export type Flag='jalur'|'wau'
const ink=alloy('#142153',.55,.4,true),gold=alloy('#fcac41',.64,.31)
const amber=basic('#ff973e',3),cyan=basic('#27eaff',4)
function disk(g:T.Group,rt:number,rb:number,h:number,y:number,m:T.Material) {
  return mesh(g,new T.CylinderGeometry(rt,rb,h,64),m,0,y)
}
function hoop(g:T.Group,r:number,w:number,y:number,m:T.Material) {
  const torus=ring(g,r,w,m,0,y)
  torus.rotation.x=Math.PI*.5
  return torus
}
function spire(g:T.Group) {
  // Interlocking eight-pointed terraces house the solar collectors.
  const sunCell=alloy('#1a415d',.68,.3,true)
  const accent=basic('#ff6028',2.1)
  function levels(height:number,width:number){
    const section=new T.Shape()
    for(let j=0;j<=16;j++){
      const a=j*TAU/16,r=width*(j%2?.72:1)
      if(j===0)section.moveTo(0,r)
      else section.lineTo(Math.sin(a)*r,Math.cos(a)*r)
    }
    return new T.ExtrudeGeometry(section,{depth:height,bevelSize:.004,bevelThickness:.006,bevelSegments:2}).rotateX(-Math.PI/2)
  }
  const core=mesh(g,new T.IcosahedronGeometry(.203,2),amber)
  light(g,'#ffac24',1.22,0,0,.27,.87)
  light(g,'#ffed83',1.9,0,0,.27,.5).scale.y=.025
  light(g,'#ff9c25',2.8,0,0,.018)
  bar(g,new V(0,-1.25,0),new V(0,1.25,0),.005,cyan)
  const cage=new T.Group()
  g.add(cage)
  for(const i of [-1,1]){
    for(let k=0;k<7;k++){
      const w=.241-k*.03
      const y=i*(.245+k*.123)
      mesh(g,levels(.109,w),k%2?ink:sunCell,0,y-.054)
      mesh(g,levels(.008,w+.004),gold,0,y+.051)
      hoop(g,w*.888,.006,y,k%2?cyan:accent)
    }
    disk(g,.032,.032,.185,i*1.083,gold)
    for(let k=1;k<=9;k++)hoop(cage,.212-k*.016,.008,i*(.18+k*.071),k%3?gold:cyan)
    for(let k=0;k<8;k++){
      const a=k/8*TAU
      const pos=new V(.42*Math.cos(a),0,.42*Math.sin(a))
      const tip=pos.clone().multiplyScalar(.3)
      tip.y=i*.797
      bar(cage,pos,tip,.024,gold)
      bar(cage,tip,new V(0,i*1.012,0),.01,amber)
      bar(cage,pos,tip,.007,k%2?cyan:accent).position.x+=.021
    }
  }
  const orbits=[.51,.68,.91].map((r,i)=>{
    const orbit=ring(g,r,.009,i===1?amber:gold)
    ring(orbit,r-.038,.003,i===2?cyan:accent)
    for(let j=0;j<12;j++){
      const a=j*TAU/12
      const panel=mesh(orbit,new T.CylinderGeometry(.049,.049,.024,8),j%2?gold:ink,r*Math.sin(a),r*Math.cos(a))
      panel.rotation.z=-a+.39
      mesh(panel,new T.OctahedronGeometry(.027),j%2?cyan:amber,0,0,.044)
    }
    return orbit
  })
  g.rotation.z=-.12
  return (t:number)=>{
    core.rotation.y=t
    core.scale.setScalar(.95+.061*Math.sin(t*1.95))
    cage.rotation.y=t*.35
    orbits.forEach((o,i)=>o.rotation.set(1.05+.39*Math.sin(t*.4+i),.35*Math.sin(t*.35+i),t*.25))
  }
}

function kite(g:T.Group) {
  const field=new Uint8Array(32**3)
  const noise=randomStream(214)
  for(let i=0;i<field.length;i++)field[i]=noise()*256
  const volume=new T.Data3DTexture(field,32,32,32)
  volume.format=T.RedFormat
  volume.minFilter=volume.magFilter=T.LinearFilter
  volume.wrapS=volume.wrapT=volume.wrapR=T.RepeatWrapping
  volume.needsUpdate=true
  const elapsed={value:0}
  const cloud=mesh(g,new T.SphereGeometry(1,36,24),new T.ShaderMaterial({
    uniforms:{elapsed,volume:{value:volume}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec3 surface,cameraLocal;
      void main(){
        surface=position;
        cameraLocal=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:wauCloud
  }))
  cloud.scale.set(1.64,1.48,1.13)
  const lines=paint(1024,1024,c=>{
    c.translate(512,481)
    c.scale(3.85,3.85)
    wau(c)
  })
  const face=mesh(g,new T.PlaneGeometry(2.44,2.44,32,32),new T.MeshBasicMaterial({
    map:lines,color:new T.Color(1.9,1.44,1.14),transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,side:T.DoubleSide
  }))
  face.material.onBeforeCompile=shader=>{
    shader.uniforms.time=elapsed
    shader.vertexShader='uniform float time;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float bow=abs(position.x);
      transformed.z-=.23*bow*bow+.035*bow*sin(position.y*6.+time*2.);
      float tail=max(.0,-position.y-.79);
      transformed.x+=tail*.35*sin(position.y*7.+time*2.);
    `)
  }
  face.rotation.z=.22
  face.rotation.y=.23
  face.rotation.x=.18
  const core=new T.Group()
  face.add(core)
  const lights=[[-.55,0],[.55,0],[0,-.6],[0,.56]].map(([x,y],i)=>
    light(core,i%2?'#ff3bab':'#8e5aff',2,x,y,-.06,.16))
  const rand=randomStream(129)
  const motes=new T.InstancedMesh(new T.OctahedronGeometry(),basic('#ffae53',2),200)
  const p=new T.Object3D()
  for(let i=0;i<motes.count;i++){
    const a=rand()*TAU
    const d=.64+.66*rand()
    p.position.set(d*Math.sin(a),d*Math.cos(a),(rand()-.5)*.47)
    p.scale.setScalar(rand()*.009)
    p.updateMatrix()
    motes.setMatrixAt(i,p.matrix)
  }
  core.add(motes)
  return (t:number)=>{
    elapsed.value=t
    motes.rotation.z=t*.058
    face.rotation.z=.22+.037*Math.sin(t*.89)
    face.rotation.y=.23+.13*Math.sin(t*.6)
    lights.forEach((l,i)=>l.material.opacity=.21+.1*Math.sin(t*.7+i*2))
  }
}

export function makeOutposts(scene:T.Scene){
  return routes.map((info,id)=>{
    const root=new T.Group()
    scene.add(root)
    const {x,y,z,d,r}=info
    root.position.set(x,y,z).multiplyScalar(d)
    root.scale.setScalar(r*d)
    const tick=[()=>planet(root,1),kopi,()=>planet(root,1,1),spire,kite][id](root)
    const signal=new T.Group()
    root.add(signal)
    signal.position.set(.235,.124,id===4?.3:1.008)
    signal.visible=false
    const halo=light(signal,'#41ffff',.84,0,.08,0,.63)
    hoop(signal,.116,.005,0,cyan)
    hoop(signal,.082,.003,.023,cyan)
    bar(signal,new V(0,-.056,0),new V(0,.424,0),.006,cyan)
    light(signal,'#48edff',.39,0,.431,0,.81)
    const banner=mesh(signal,new T.PlaneGeometry(.371,.19,24,4),new T.MeshBasicMaterial({
      transparent:true,side:T.DoubleSide,toneMapped:false,opacity:.94
    }),.187,.312,0)
    banner.renderOrder=3
    banner.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        float line=sin(vMapUv.y*273.7);
        diffuseColor.rgb+=vec3(.03,.15,.22)*(.45+.5*line);
        diffuseColor.rgb+=vec3(.06,.7,1.)*smoothstep(.46,.50,abs(vMapUv.y-.5));
      `)
    }
    function raise(flag:Flag){
      signal.visible=true
      banner.material.map?.dispose()
      banner.material.map=paint(512,256,c=>{
        if(flag==='jalur')jalur(c,0,0,512,256)
        else {
          c.fillStyle='#271865'
          c.fillRect(0,0,512,256)
          c.translate(256,120)
          c.scale(1.09,1.09)
          wau(c)
        }
      })
      banner.material.needsUpdate=true
    }
    return {id,info,root,signal,radius:d*r,position:root.position,raise,tick(t:number){
      tick(t)
      if(!signal.visible)return
      halo.material.opacity=.45+.085*Math.sin(t*3.1)
      const {position,uv}=banner.geometry.attributes
      for(let i=0;i<position.count;i++) {
        const u=uv.getX(i)
        position.setZ(i,u*.048*Math.sin(u*7-t*3.7))
      }
      position.needsUpdate=true
    }}
  })
}
