import * as T from 'three'
import { paint,randomStream } from './common'

// The height field also drives dirt in the joints and satin wear on the edges.
// Use one shared set per finish across the airframe and orbital structures.
function finish(plated:boolean) {
  const random=randomStream(plated?477:93)
  const n=512
  const height=paint(n,n,c=>{
    c.fillStyle='#969696'
    c.fillRect(0,0,n,n)
    function panel(x:number,y:number,w:number,h:number){
      c.beginPath()
      c.roundRect(x+2,y+2,w-4,h-4,9)
      const level=Math.round(175+random()*42)
      c.fillStyle='rgb('+[level,level,level].join(',')+')'
      c.fill()
      c.strokeStyle='#242424'
      c.lineWidth=3
      c.stroke()
      for(const i of [x+11,x+w-11])for(const j of [y+11,y+h-11]){
        c.beginPath()
        c.arc(i,j,2.8,0,Math.PI*2)
        c.fillStyle='#545454'
        c.fill()
      }
    }
    if(plated){
      panel(0,0,164,320)
      panel(0,320,164,192)
      panel(164,0,348,104)
      panel(164,104,348,408)
      panel(194,134,120,84)
      for(let i=0;i<6;i++){
        c.fillStyle='#777'
        c.fillRect(360,450-i*10,96,5)
      }
    }
    for(let i=0;i<1350;i++){
      c.fillStyle=random()>.5?'#fff2':'#02020226'
      c.fillRect(random()*n,random()*n,.5+random()*random()*64,.7)
    }
  })
  const values=(height.image as HTMLCanvasElement).getContext('2d')!.getImageData(0,0,n,n).data
  function channel(rough:boolean){
    const map=paint(n,n,c=>{
      const pixels=c.createImageData(n,n)
      for(let k=0;k<values.length;k+=4){
        const depth=(values[k]-160)/255
        const grain=(random()-.5)*22
        const v=rough?192-depth*124+grain*3:229+depth*86+grain
        pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=v
        pixels.data[k+3]=255
      }
      c.putImageData(pixels,0,0)
    })
    return map
  }
  const map=channel(false), roughnessMap=channel(true)
  height.colorSpace=roughnessMap.colorSpace=T.NoColorSpace
  for(const t of [height,map,roughnessMap]){
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=8
  }
  return {map,roughnessMap,bumpMap:height,bumpScale:plated?.029:.009}
}
const plate=finish(true),brushed=finish(false)
export function alloy(color:string,metalness=.6,roughness=.42,panels=false) {
  const m=new T.MeshStandardMaterial({color,metalness,roughness,...(panels?plate:brushed)})
  m.userData.projected=true
  return m
}

// Box projection in craft space keeps the size of panels independent of mesh scale.
export function project(geo:T.BufferGeometry) {
  const p=geo.attributes.position,n=geo.attributes.normal
  const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
  for(let i=0;i<p.count;i++){
    const x=Math.abs(n.getX(i)), y=Math.abs(n.getY(i)), z=Math.abs(n.getZ(i))
    const u=x>y&&x>z?p.getY(i):Math.abs(p.getX(i))
    const v=z>x&&z>y?p.getY(i):p.getZ(i)
    uv.setXY(i,u*.58+.31,v*.58+.13)
  }
  geo.setAttribute('uv',uv)
}
