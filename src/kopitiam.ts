import * as T from 'three'
import { bar,basic,light,mesh,paint,randomStream,ring,TAU,V } from './common'
import { alloy } from './surface'

type Profile=[number,number][]
function turned(root:T.Group,profile:Profile,m:T.Material) {
  const section=profile.map(([r,y])=>new T.Vector2(r,y))
  return mesh(root,new T.LatheGeometry(section,64),m)
}

function shopfront(){
  const map=paint(4096,256,c=>{
    c.fillStyle='#120e23'
    c.fillRect(0,0,4096,256)
    c.textAlign='center'
    c.textBaseline='middle'
    for(let i=0;i<4;i++){
      const start=i*1024
      c.fillStyle='#05565d'
      c.fillRect(start+4,12,1016,232)
      c.strokeStyle='#ffd489'
      c.lineWidth=5
      c.beginPath()
      c.roundRect(start+16,20,992,216,33)
      c.fillStyle='#340f23'
      c.fill()
      c.stroke()
      c.font=i%2?'bold 128px sans-serif':'bold 160px sans-serif'
      c.fillStyle=c.shadowColor=i%2?'#ffca62':'#ff5970'
      c.shadowBlur=17
      c.fillText(i%2?'TEH TARIK':'KOPI–9',start+512,140)
      c.shadowBlur=0
      for(const dx of [101,923]){
        c.save()
        c.translate(start+dx,128)
        for(let j=0;j<8;j++){
          c.fillStyle=j%2?'#fed778':'#20c7bb'
          c.beginPath()
          c.moveTo(0,8)
          c.quadraticCurveTo(18,24,0,48)
          c.quadraticCurveTo(-18,24,0,8)
          c.fill()
          c.rotate(TAU/8)
        }
        c.restore()
      }
    }
  })
  map.anisotropy=8
  map.generateMipmaps=true
  return new T.MeshBasicMaterial({map,color:new T.Color(2.6,2.5,2)})
}

function lanterns(base:T.Group,gold:T.Material){
  const map=paint(256,256,c=>{
    const g=c.createLinearGradient(0,0,0,256)
    g.addColorStop(0,'#7a0412')
    g.addColorStop(.43,'#ff5733')
    g.addColorStop(.55,'#ff7720')
    g.addColorStop(1,'#850418')
    c.fillStyle=g
    c.fillRect(0,0,256,256)
    c.fillStyle='#6204128f'
    for(let i=0;i<16;i++)c.fillRect(i*16,0,2,256)
    c.fillStyle='#ffb43c'
    for(const y of [33,41,210,218])c.fillRect(0,y,256,4)
  })
  const shade=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:'#ffce8d',emissiveIntensity:2.7})
  const tassel=basic('#ff4a22',1.9)
  const lantern=new T.Group()
  mesh(lantern,new T.CylinderGeometry(.004,.004,.087,6),gold,0,-.04)
  mesh(lantern,new T.SphereGeometry(.062,20,14),shade,0,-.136).scale.y=1.16
  for(const y of [-.072,-.2])mesh(lantern,new T.CylinderGeometry(.03,.03,.017,12),gold,0,y)
  mesh(lantern,new T.CylinderGeometry(.005,.012,.057,8),tassel,0,-.238)
  light(lantern,'#ff310a',.41,0,-.14,0,.57)
  const lamps=Array.from({length:12},(_,i)=>{
    const a=i*TAU/12
    const hanging=lantern.clone()
    hanging.position.set(Math.cos(a)*.92,-.335,Math.sin(a)*.92)
    base.add(hanging)
    return hanging
  })
  return (t:number)=>lamps.forEach((l,i)=>{
    l.rotation.z=.14*Math.sin(1.87*t+i*.73)
    l.rotation.x=.18*Math.sin(1.36*t+i*1.11)
  })
}

// Vapour expands from the lip. Each wisp uses an independently phased spiral.
function vapour(cup:T.Group){
  const rand=randomStream(2157)
  const mist=paint(128,128,c=>{
    for(let i=0;i<90;i++){
      const x=42+rand()*44,y=34+rand()*60
      const g=c.createRadialGradient(x,y,1,x,y,26)
      g.addColorStop(0,'#ffe3b414')
      g.addColorStop(1,'#ffe3b400')
      c.fillStyle=g
      c.fillRect(0,0,128,128)
    }
  })
  const puffs=Array.from({length:17},()=>{
    const p=new T.Sprite(new T.SpriteMaterial({map:mist,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    cup.add(p)
    return p
  })
  return (t:number)=>puffs.forEach((p,i)=>{
    const age=(i/puffs.length+t*.31)%1
    const u=i*2.4+age*4
    p.position.set(-.075+.12*Math.cos(u)-age*.1,.436+age*.404,.104*Math.sin(u))
    p.material.rotation=u*.6
    p.material.opacity=.23*Math.sin(age*Math.PI)
    p.scale.setScalar(.17+.33*age)
  })
}

export function kopi(root:T.Group) {
  const base=new T.Group()
  root.add(base)
  const ink=alloy('#162138',.6,.42,true),gold=alloy('#ffac46',.64,.34)
  const bronze=alloy('#96402a',.6,.41,true),jade=alloy('#15988a',.33,.42)
  const amber=basic('#ff8522',3),cyan=basic('#29e6ff',2.8)
  function hoop(g:T.Group,r:number,w:number,y:number,m:T.Material){
    ring(g,r,w,m,0,y).rotation.x=Math.PI*.5
  }
  base.rotation.z=-.07
  base.rotation.x=.183
  turned(base,[[.02,-.765],[.093,-.72],[.113,-.6],[.29,-.47],[.67,-.36],[.9,-.32],[.9,-.1],[.83,-.036],[.74,.005],[.01,.005]],ink)
  for(const [r,y] of [[.093,-.72],[.116,-.62],[.238,-.5],[.385,-.44],[.569,-.39],[.919,-.336],[.916,-.077],[.815,-.01]]){
    hoop(base,r,.013,y,gold)
  }
  for(const [r,y] of [[.102,-.661],[.308,-.461],[.89,-.354],[.913,-.098],[.73,.006]])hoop(base,r,.008,y,r>.8?amber:cyan)
  const sign=mesh(base,new T.CylinderGeometry(.907,.907,.201,128,1,true),shopfront(),0,-.211)
  const swing=lanterns(base,gold)
  const tiles=paint(1024,128,c=>{
    for(let i=0;i<16;i++){
      c.save()
      c.translate(i*64+32,64)
      c.fillStyle=i%2?'#004964':'#227970'
      c.fillRect(-32,-64,64,128)
      c.fillStyle='#fff3bb'
      for(let j=0;j<4;j++){
        c.beginPath()
        c.ellipse(0,19,8,16,0,0,TAU)
        c.fill()
        c.rotate(Math.PI/2)
      }
      c.restore()
    }
  })
  tiles.wrapS=T.RepeatWrapping
  tiles.repeat.x=6
  mesh(base,new T.CylinderGeometry(.81,.906,.069,96,1,true),new T.MeshStandardMaterial({
    map:tiles,emissiveMap:tiles,emissive:'#8ffcfa',emissiveIntensity:.54
  }),0,-.047)
  // Recessed brass ridges on the saucer and soft grounding at the mug foot.
  turned(base,[[.033,.011],[.38,.012],[.47,.034],[.49,.043],[.52,.043],[.6,.008]],jade)
  hoop(base,.482,.012,.042,gold)
  const shade=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,15,64,64,64)
    g.addColorStop(0,'#080918')
    g.addColorStop(1,'#08091800')
    c.fillStyle=g
    c.fillRect(0,0,128,128)
  })
  mesh(base,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),-.08,.025).rotation.x=-Math.PI/2
  const cup=new T.Group()
  base.add(cup)
  cup.position.set(-.094,.033,0)
  const glass=new T.MeshPhysicalMaterial({
    color:'#77cfef',clearcoat:1,transparent:true,opacity:.29,roughness:.09,envMapIntensity:1.7,depthWrite:false
  })
  turned(cup,[[.005,0],[.204,0],[.243,.023],[.261,.073],[.306,.414],[.31,.486],[.294,.499],[.287,.481]],glass)
  const tea=new T.MeshStandardMaterial({
    color:'#9d3a0d',emissive:'#e75208',emissiveIntensity:.56,roughness:.21
  })
  turned(cup,[[.016,.032],[.225,.035],[.281,.38],[.282,.417],[0,.417]],tea)
  const froth=mesh(cup,new T.CircleGeometry(.285,64,0,TAU),new T.ShaderMaterial({
    uniforms:{time:{value:0}},
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      uniform float time;
      void main(){
        float d=length(p-vec2(-.075,0.));
        float foam=.5+.5*sin(145.*d-time*11.);
        vec3 tea=mix(vec3(.47,.134,.024),vec3(1.66,.88,.32),foam*exp(-d*4.)+smoothstep(.245,.29,length(p)));
        gl_FragColor=vec4(tea,1.);
      }`
  }),0,.424)
  froth.rotation.x=-Math.PI*.5
  hoop(cup,.31,.012,.487,cyan)
  hoop(cup,.245,.019,.032,gold)
  hoop(cup,.289,.015,.407,amber)
  const handle=new T.CatmullRomCurve3([new V(-.27,.4,0),new V(-.446,.38,0),new V(-.478,.251,0),new V(-.381,.12,0),new V(-.247,.106,0)])
  mesh(cup,new T.TubeGeometry(handle,42,.037,12),gold)
  mesh(cup,new T.TubeGeometry(handle,42,.014,8),cyan,0,0,.029)
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    bar(cup,new V(.252*Math.cos(a),.045,.252*Math.sin(a)),new V(.298*Math.cos(a),.365,.298*Math.sin(a)),.0065,gold)
  }
  const steam=vapour(cup)
  const pitcher=new T.Group()
  pitcher.position.set(.404,.832,0)
  base.add(pitcher)
  pitcher.rotation.z=1.92
  turned(pitcher,[[.001,-.171],[.133,-.171],[.156,-.13],[.174,.104],[.192,.161],[.177,.171],[.155,.141],[.001,.141]],bronze)
  for(const y of [-.152,-.102,.093,.16])hoop(pitcher,.16+(y+.16)*.09,.011,y,gold)
  ring(pitcher,.106,.024,gold,0,.02,-.18).rotation.y=Math.PI/2
  const pour=new T.CatmullRomCurve3([new V(.33,.811,0),new V(.13,.787,0),new V(-.085,.676,0),new V(-.17,.455,0)])
  mesh(base,new T.TubeGeometry(pour,42,.037,14),tea)
  mesh(base,new T.TubeGeometry(pour,42,.012,8),amber,0,.013,.028)
  light(base,'#ff641b',1.75,0,.27,.24,.33)
  light(base,'#ff1966',2.72,0,-.24,-.29,.21)
  const drops=Array.from({length:15},(_,i)=>mesh(base,new T.SphereGeometry(.008+(i%4)*.004,8,6),amber))
  return (t:number)=>{
    swing(t)
    steam(t)
    froth.material.uniforms.time.value=t
    sign.rotation.y=-.77+t*.106
    base.rotation.y=-.92+.25*Math.sin(t*.48)
    base.position.y=.023*Math.sin(t*1.2)
    drops.forEach((d,i)=>{
      const age=(t*.67+i/15)%1
      const a=i*2.4
      d.position.set(-.169+.19*age*Math.cos(a),.442+.14*4*age*(1-age),.16*age*Math.sin(a))
    })
  }
}
