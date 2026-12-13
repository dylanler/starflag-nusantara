import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { light,mesh,paint,randomStream,TAU,V } from './common'

// A geodesic strip of the capital at the day/night boundary. Local +Y is
// radial, +Z runs towards the approaching ship along the globe's tangent.
export function capital(world:T.Group,radius:number){
  const random=randomStream(8157)
  const y=new V(.21543,.92945,-.29952).normalize()
  const z=world.position.clone().negate().addScaledVector(y,-radius).normalize()
  const x=new V().crossVectors(y,z).normalize()
  const city=new T.Group()
  world.add(city)
  city.setRotationFromMatrix(new T.Matrix4().makeBasis(x,y,z))
  city.scale.setScalar(radius/1000)

  const facade=paint(512,512,c=>{
    c.fillStyle='#17172e'
    c.fillRect(0,0,512,512)
    for(let j=0;j<64;j++){
      for(let i=0;i<32;i++){
        if(random()>.62)continue
        c.fillStyle=random()>.38?'#ffb464':'#9bcfff'
        c.globalAlpha=random()**3
        c.fillRect(i*16,j*8,12,4)
      }
    }
  })
  const glass=new T.MeshBasicMaterial({map:facade,color:new T.Color(1.45,1.05,.96)})
  const steel=new T.MeshStandardMaterial({color:'#37364a',roughness:.36,metalness:.71})
  const copper=new T.MeshStandardMaterial({color:'#ffa567',roughness:.3,metalness:.72})
  const warm=new T.MeshBasicMaterial({color:new T.Color(3,.94,.19)})
  const cool=new T.MeshBasicMaterial({color:new T.Color(.34,1,2.4)})
  const pieces=new Map<T.Material,T.BufferGeometry[]>()
  const local=new T.Object3D()
  function along(a:number,depth=0){
    local.rotation.set(depth,0,-a,'ZXY')
    local.position.set(0,997,0).applyQuaternion(local.quaternion)
    local.updateMatrix()
  }
  function add(shape:T.BufferGeometry,m:T.Material,x:number,y:number,z=0){
    shape.translate(x,y,z).applyMatrix4(local.matrix)
    if(!pieces.has(m))pieces.set(m,[])
    pieces.get(m)!.push(shape)
  }
  function tier(x:number,y:number,h:number,r:number,mat:T.Material,taper=1,segments=12){
    add(new T.CylinderGeometry(r*taper,r,h,segments),mat,x,y+h*.5)
  }
  for(let j=0;j<5;j++){
    for(let i=0;i<80;i++){
      const a=(random()-.63)*.8
      const h=(5+random()**3*33)*(.52+.48*Math.cos(a*4))*(1-j*.14)
      const w=1.8+random()*6
      along(a,(j-1)*.039+random()*.024)
      tier(0,0,h,w,glass,.88,random()>.6?6:4)
      tier(0,h-1,1.8,w*.89,steel,.88,6)
      if(random()>.62){
        tier(0,h,.7,w*.83,random()>.36?warm:cool)
        tier(0,h,5,w*.41,steel,.7,5)
      }
    }
  }
  // Eight-pointed stepped floors, twin pinnacles and two-storey skybridge.
  along(0,.016)
  for(const side of [-1,1]){
    const px=side*19
    let base=0
    for(const [h,r] of [[32,12.5],[25,11.4],[20,10],[13,8.7],[9,7],[6,5],[5,3]]){
      for(const a of [0,Math.PI/4]){
        const floor=new T.CylinderGeometry(r*.98,r,h,4).rotateY(a)
        add(floor,glass,px,base+h/2)
      }
      for(let j=0;j<h;j+=2.7)tier(px,base+j,.85,r*.94,j===0?warm:copper,1,8)
      for(const dx of [-1,1])tier(px+r*.87*dx,base,h,.67,dx>0?warm:steel)
      base+=h
    }
    tier(px,base,8,2.9,copper,.37)
    tier(px,base+8,15,.91,warm,.17)
  }
  add(new T.BoxGeometry(36,4.5,4.5),steel,0,55)
  add(new T.BoxGeometry(36,1.2,4.8),cool,0,56)
  for(const side of [-1,1]){
    add(new T.CylinderGeometry(.73,.85,19,6).rotateZ(-.66*side),steel,-side*9,46)
  }
  along(-.126,.018)
  tier(0,0,66,4.8,steel,.49)
  tier(0,64,9,4,copper,2.8)
  tier(0,72,5,11,glass,.94)
  tier(0,76,1.8,10.7,warm)
  tier(0,78,5,10,steel,.48)
  tier(0,83,21,1.43,copper,.4)
  tier(0,103,2,.8,warm)
  along(.127,.032)
  tier(0,0,61,11,glass,.77,6)
  tier(0,60,24,8.9,steel,.12,6)
  tier(0,81,24,.85,cool,.28)
  add(new T.CylinderGeometry(.73,.74,60,6).rotateZ(.27),warm,0,35)
  for(const [material,geos] of pieces)mesh(city,mergeGeometries(geos),material)
  // Moving navigation lights trace arcs over the harbour.
  for(let i=0;i<17;i++){
    const a=(i-9)*.034
    light(city,'#ff6816',139,Math.sin(a)*987,Math.cos(a)*987,151,.29)
  }
  const flights=Array.from({length:8},(_,i)=>light(city,i%3?'#ffb462':'#63e9ff',i%3?14:9,0,0,0,.88))
  return (time:number)=>{
    flights.forEach((lamp,i)=>{
      const a=((time*.013+i*.143)%1-.5)*.75
      const distance=1034+i*5
      lamp.position.set(Math.sin(a)*distance,Math.cos(a)*distance,130)
      lamp.material.opacity=.53+.35*Math.sin(time*3+i*TAU/7)
    })
  }
}
