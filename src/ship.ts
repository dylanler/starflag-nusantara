import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { basic, light, mesh, paint, ring, TAU, V } from './common'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { alloy,project } from './surface'
import plume from './shaders/plume.glsl?raw'

const ivory=alloy('#f2eadb',.42,.34,true),silver=alloy('#aab9ce',.84,.32)
const crimson=alloy('#dd1629',.38,.29,true), blue=alloy('#132450',.50,.35,true)
const carbon=alloy('#141a30',.60,.48,true), gold=alloy('#ffb03a',.88,.26)
const glass=new T.MeshPhysicalMaterial({
  color:'#082751',metalness:.52,roughness:.10,clearcoat:1,clearcoatRoughness:.07,
  iridescence:.38,iridescenceIOR:1.41,envMapIntensity:1.85
})
const neon=basic('#3deaff',6),warm=basic('#ff8127',6),red=basic('#ff1714',5)
export function jalur(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number) {
  c.save()
  c.translate(x,y)
  c.scale(w/28,h/14)
  c.fillStyle='#fafcff'
  c.fillRect(0,0,28,14)
  c.fillStyle='#e72038'
  for(let i=0;i<14;i+=2)c.fillRect(0,i,28,1.04)
  c.fillStyle='#111f64'
  c.fillRect(0,0,14,8)
  c.fillStyle='#ffd449'
  c.beginPath()
  c.arc(5.54,4,3,0,TAU)
  c.fill()
  c.fillStyle='#111f64'
  c.beginPath()
  c.arc(6.19,4,2.65,0,TAU)
  c.fill()
  c.translate(9.6,4)
  c.fillStyle='#ffd449'
  c.beginPath()
  for(let i=0;i<=28;i++) {
    const a=i*TAU/28,r=i%2?1.02:2.51
    c.lineTo(r*Math.sin(a),r*Math.cos(a))
  }
  c.fill()
  c.restore()
}

const livery=new T.MeshPhysicalMaterial({
  metalness:.66,roughness:.27,clearcoat:.46,clearcoatRoughness:.22,
  roughnessMap:gold.roughnessMap,bumpMap:gold.bumpMap,bumpScale:.016,
  map:paint(1024,512,c=>{
    c.fillStyle='#0d204b'
    c.fillRect(0,0,1024,512)
    c.lineCap='round'
    c.strokeStyle=c.fillStyle='#ffce70'
    for(const [y,w] of [[10,17],[35,5],[452,6],[490,30]]) {
      c.fillRect(0,y,1024,w)
    }
    for(let i=0;i<32;i++) {
      c.save()
      c.translate(i*32,406)
      c.beginPath()
      c.moveTo(0,0)
      c.lineTo(16,36)
      c.lineTo(32,0)
      c.closePath()
      c.fill()
      c.restore()
    }
    function flower(x:number,y:number,r:number){
      c.save()
      c.translate(x,y)
      c.scale(r,r)
      for(let i=0;i<8;i++) {
        c.beginPath()
        c.moveTo(0,.095)
        c.quadraticCurveTo(-.35,.56,0,1)
        c.quadraticCurveTo(.35,.56,0,.095)
        c.fill()
        c.rotate(TAU/8)
      }
      c.restore()
    }
    for(let i=-1;i<5;i++) {
      c.save()
      c.translate(i*256,0)
      c.lineWidth=10
      c.stroke(new Path2D('M 0 356 Q 152 343 228 170 C 294 7 73 21 89 149 C 102 235 212 164 151 122'))
      c.lineWidth=5
      c.stroke(new Path2D('M 42 354 Q 162 352 254 171'))
      flower(143,131,46)
      flower(19,209,84)
      c.strokeStyle='#f59a3a'
      c.lineWidth=4
      c.beginPath()
      c.arc(19,209,93,0,TAU)
      c.stroke()
      c.strokeStyle='#ffce70'
      for(let j=0;j<16;j++){
        const a=j*TAU/16
        c.beginPath()
        c.arc(19+106*Math.sin(a),209+106*Math.cos(a),4,0,TAU)
        c.fill()
      }
      flower(206,347,43)
      for(let k=0;k<6;k++) {
        c.beginPath()
        c.arc(82+k*19,301-k*k*1.9,6,0,TAU)
        c.fill()
      }
      c.restore()
    }
  })
})

// Loft pitched armor panels through a sequence of beveled cross sections.
// Each station specifies the longitudinal coordinate, half-width, height and half-thickness.
type Station=[number,number,number,number]
function hull(parent:T.Object3D,rows:Station[],material:T.Material) {
  const shape=[[-.4,1],[.4,1],[.53,.95],[.94,.45],[1,.24],[.97,-.35],[.88,-.55],[.53,-.94],
    [.39,-1],[-.39,-1],[-.53,-.94],[-.88,-.55],[-.97,-.35],[-1,.24],[-.94,.45],[-.53,.95]]
  const n=shape.length
  const points:number[]=[]
  const idx:number[]=[]
  rows.forEach(([z,w,y,h],i)=>{
    shape.forEach(([u,v],j)=>{
      const a=i*n+j,b=i*n+(j+1)%n
      points.push(w*u,y+v*h,z)
      if(i>0)idx.push(a-n,a,b-n,b-n,a,b)
    })
  })
  for(let i=1;i<n-1;i++){
    const end=(rows.length-1)*n
    idx.push(0,i,i+1,end,end+i+1,end+i)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setIndex(idx)
  const flat=geo.toNonIndexed()
  flat.computeVertexNormals()
  return mesh(parent,flat,material)
}

// A closed wing panel can bend upwards at the tip and sweep back in plan.
function panel(group:T.Object3D, rows:Station[],mat:T.Material,thickness=.07) {
  const positions:number[]=[],uv:number[]=[],index:number[]=[]
  rows.forEach(([x,y,z1,z2],i)=>{
    for(const [z,dy] of [[z1,0],[z2,0],[z1,-thickness],[z2,-thickness]]) {
      positions.push(x,y+dy,z)
      uv.push((x-rows[0][0])/(rows[rows.length-1][0]-rows[0][0]),z===z1?1:0)
    }
    const j=i*4
    if(i>0) {
      for(const [a,b] of [[0,1],[1,3],[3,2],[2,0]]) {
        index.push(j-4+a,j-4+b,j+a,j-4+b,j+b,j+a)
      }
    }
    if(i===0)index.push(0,2,1,2,3,1)
    if(i===rows.length-1)index.push(j,j+1,j+2,j+2,j+1,j+3)
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  const flat=geo.toNonIndexed()
  flat.computeVertexNormals()
  return mesh(group,flat,mat)
}

function cylinder(g:T.Group,x:number,z:number,r1:number,r2:number,d:number,mat:T.Material){
  mesh(g,new T.CylinderGeometry(r1,r2,d,32),mat,x,0,z).rotation.x=Math.PI/2
}
function box(g:T.Group,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number) {
  return mesh(g,new RoundedBoxGeometry(w,h,d,1,Math.min(w,h,d)*.21),mat,x,y,z)
}

// Batch the static airframe by material while keeping animated exhaust separate.
function batch(root:T.Group) {
  const groups=new Map<T.Material,T.BufferGeometry[]>()
  root.updateMatrixWorld()
  root.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry
    if(!o.material.map)geo.deleteAttribute('uv')
    geo.applyMatrix4(o.matrixWorld)
    if(o.material.userData.projected)project(geo)
    if(o.matrixWorld.determinant()<0){
      for(const name of Object.keys(geo.attributes)){
        const attribute=geo.getAttribute(name)
        const temp=new T.BufferAttribute(new Float32Array(attribute.itemSize),attribute.itemSize)
        for(let i=0;i<attribute.count;i+=3) {
          temp.copyAt(0,attribute,i)
          attribute.copyAt(i,attribute,i+2)
          attribute.copyAt(i+2,temp,0)
        }
      }
    }
    if(!groups.has(o.material))groups.set(o.material,[])
    groups.get(o.material)!.push(geo)
  })
  root.clear()
  for(const [m,geos] of groups) {
    if(m instanceof T.MeshStandardMaterial) {
      m.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 airframe;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\n airframe=position;'
        )
        // Contact shade at the wing roots and colored light reflected off the nacelles.
        shader.fragmentShader='varying vec3 airframe;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 p=vec3(abs(airframe.x),airframe.yz);
          float ao=smoothstep(1.35,2.75,p.x)*.64+.36;
          float engine=length(p-vec3(1.27,.0,2.82));
          float hull=smoothstep(.0,1.,p.y);
          float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.);
          float tail=abs(p.x-1.66-p.y*.48)+abs(p.y-.16)*.65;
          float shade=1.-.58*(1.-smoothstep(.4,1.69,tail))*smoothstep(-1.,.45,p.z);
          outgoingLight*=shade;
          float recess=smoothstep(.04,.34,abs(p.x-.68)+abs(p.y-.38));
          outgoingLight*=mix(vec3(.32,.35,.48),vec3(1.),max(hull,ao))*(.49+.51*recess);
          outgoingLight*=.49+.51*smoothstep(.4,1.22,engine);
          outgoingLight+=vec3(.006,.18,.99)*exp(-engine*2.8)*1.12;
          outgoingLight+=rim*mix(vec3(.11,.49,.95),vec3(1.,.41,.095),clamp(-airframe.x*.3+.5,0.,1.))*.105;
          #include <opaque_fragment>
        `)
      }
    }
    const part=mesh(root,mergeGeometries(geos),m)
    part.castShadow=part.receiveShadow=m instanceof T.MeshStandardMaterial
  }
}

export function buildShip(){
  const ship=new T.Group()
  const frame=new T.Group()
  // Layered pressure hull, radome, canopy and dorsal heat exchanger.
  hull(frame,[[-5.92,.04,.06,.038],[-3.27,.57,.08,.35],[-.75,1.14,.035,.59],[1.95,1.02,0,.42],[2.82,.39,-.03,.25]],carbon)
  hull(frame,[[-5.84,.045,.09,.06],[-3.21,.55,.2,.31],[-.69,.98,.245,.43],[1.6,.85,.22,.32],[2.63,.38,.15,.13]],ivory)
  hull(frame,[[-5.95,.025,.15,.019],[-3.34,.17,.491,.07],[-2.72,.26,.54,.09]],crimson)
  hull(frame,[[-3.78,.085,.36,.06],[-2.25,.49,.57,.34],[-1.03,.63,.595,.46],[.34,.45,.604,.22],[.71,.36,.53,.12]],gold)
  hull(frame,[[-3.6,.065,.46,.067],[-2.7,.366,.624,.225],[-2.02,.493,.646,.363],[-1.24,.585,.676,.449],[-.74,.566,.661,.412],[.28,.38,.626,.22]],glass)
  for(const z of [-1.75,-.76]){
    const w=z< -1?.547:.586
    hull(frame,[[z,w,.678,.421],[z+.056,w+.008,.678,.436]],gold)
  }
  hull(frame,[[-.69,.18,.925,.14],[.41,.47,.69,.3],[1.84,.38,.475,.28],[2.86,.217,.19,.15]],crimson)
  hull(frame,[[-.31,.059,1,.032],[.44,.09,.98,.036],[1.84,.08,.74,.04],[2.86,.044,.328,.028]],gold)
  for(let i=0;i<6;i++)box(frame,i===0?neon:gold,0,-.105+i*.065,2.833,.46-i*.035,.037,.076)
  const flag=new T.MeshBasicMaterial({map:paint(280,140,c=>jalur(c,0,0,280,140)),side:T.DoubleSide})
  const lightUniforms={elapsed:{value:0},power:{value:0}}
  const plasma=new T.ShaderMaterial({
    uniforms:lightUniforms,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,transparent:true,
    vertexShader:`
      varying vec2 vUv;
      void main() {
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:plume
  })
  const jets: T.Mesh[]=[]
  const flaps:T.Group[]=[]
  const flames:T.Sprite[]=[]
  for(const sign of [-1,1]){
    const g=new T.Group()
    frame.add(g)
    g.scale.x=sign
    // The swept, rising outer edge echoes the crescent of a wau bulan.
    // All skins follow one loft so the inlays trace its changing curvature.
    const wing:Station[]=[
      [.68,.14,-3.18,2.28],[1.42,.075,-2.02,2.22],[2.18,.025,-1.19,2.23],
      [2.97,.01,-.5,2.32],[3.78,.035,.13,2.54],[4.43,.118,.56,2.85],
      [5,.266,.86,3.17],[5.42,.46,1.13,3.42],[5.74,.767,1.51,3.54],[5.91,1.12,2.14,3.61]
    ]
    function skin(start:number,end:number,lift:number,mat:T.Material,depth=.045){
      return panel(g,wing.map(([x,y,f,b])=>[x,y+lift,f+(b-f)*start,f+(b-f)*end]),mat,depth)
    }
    skin(0,1,0,carbon,.23)
    skin(0,.935,.061,ivory,.1)
    skin(.116,.914,.1,crimson)
    skin(.232,.812,.128,gold)
    skin(.25,.791,.142,livery)
    skin(.873,.886,.117,ivory)
    skin(.965,1,.024,gold,.08)
    skin(.045,.072,.076,gold)
    panel(g,[[5.37,.595,1.03,3.48],[5.66,.9,1.29,3.58],[5.87,1.32,1.78,3.69],[5.994,1.58,2.72,3.78]],crimson,.14)
    panel(g,[[5.74,1.095,1.42,3.67],[5.91,1.435,1.85,3.72],[6.03,1.68,2.74,3.82]],gold,.105)
    panel(g,[[5.86,1.36,2.1,3.67],[5.97,1.557,2.59,3.73]],carbon,.05)
    panel(g,[[5.799,1.22,1.68,3.71],[5.823,1.271,1.756,3.72]],blue,.03)
    panel(g,[[5.475,.735,1.173,3.52],[5.505,.786,1.203,3.53]],gold,.029)
    for(let i=0;i<5;i++){
      box(g,carbon,5.66,.967,2.386+i*.155,.298,.023,.069).rotation.z=.995
    }
    light(ship,'#ff3327',1.26,5.97*sign,1.49,3.82,.76)
    box(g,red,5.97,1.49,3.796,.093,.113,.124)
    const flap=new T.Group()
    flap.position.z=2.04
    flap.scale.x=sign
    ship.add(flap)
    flaps.push(flap)
    panel(flap,[[.64,-.28,-.31,.435],[2.15,-.27,-.23,.66],[3.78,-.19,.36,1.12],[4.42,-.07,.75,1.31]],silver,.099)
    panel(flap,[[1.4,-.25,-.15,.43],[2.65,-.23,.11,.697],[4.48,-.042,.805,1.26]],crimson)
    panel(flap,[[2.35,-.233,.52,.631],[4.34,-.047,1.099,1.24]],gold)
    for(let i=0;i<6;i++){
      box(flap,carbon,2.49+i*.212,-.186+i*.034,.40+i*.069,.075,.123,.31).rotation.y=.35
    }
    // Canted twin fins with flag insignia, position lamps and ceramic leading edges.
    panel(g,[[1.72,.15,-1.08,2.13],[2.26,1.265,.44,2.38],[2.62,1.982,1.77,2.691]],blue,.16)
    panel(g,[[1.716,.185,-1.14,-.77],[2.26,1.31,.396,.64],[2.617,2.018,1.7,1.88]],ivory)
    panel(g,[[2.39,1.60,.969,2.52],[2.62,2.057,1.72,2.72]],crimson,.097)
    panel(g,[[2.536,1.895,1.395,2.661],[2.64,2.108,1.77,2.766]],gold,.088)
    panel(g,[[2.021,.842,.455,1.77],[2.31,1.43,.818,2.09]],flag,.014)
    panel(g,[[1.784,.339,1.53,1.94],[1.862,.478,1.67,2.04]],warm)
    panel(g,[[2.337,1.489,.85,2.418],[2.366,1.546,.91,2.46]],gold,.048)
    panel(g,[[1.739,.233,1.98,2.164],[2.61,2.003,2.59,2.733]],gold,.082)
    panel(g,[[1.755,.254,1.9,1.974],[2.286,1.312,2.15,2.249]],neon,.028)
    for(let i=0;i<5;i++){
      box(g,carbon,1.91,.62,.67+i*.159,.351,.05,.068).rotation.z=1.12
    }
    const strip=new T.CatmullRomCurve3(wing.slice(3,9).map(([x,y,,z])=>new V(x,y-.096,z+.006)))
    mesh(g,new T.TubeGeometry(strip,22,.021,6),neon)
    hull(g,[[-2.91,.035,.06,.03],[-1.48,.47,.112,.34],[-.17,.636,.16,.523],[.74,.703,.125,.588],[1.76,.69,.02,.58],[2.36,.58,0,.489]],ivory).position.x=1.265
    hull(g,[[-2.42,.021,.23,.03],[-.94,.14,.497,.071],[.56,.29,.664,.095],[1.68,.33,.534,.1],[2.19,.25,.432,.099]],crimson).position.x=1.262
    for(let i=0;i<7;i++){
      box(g,carbon,1.26,.755-.016*i,.54+.145*i,.389,.091,.092).rotation.x=.24
      box(g,i%3===0?warm:silver,1.26,.792-.016*i,.555+.145*i,.325,.03,.048).rotation.x=.24
    }
    hull(g,[[-1.92,.062,.29,.04],[-.77,.189,.49,.112],[.5,.176,.42,.163],[1.54,.09,.35,.08]],blue).position.x=1.74
    hull(g,[[-1.41,.023,.481,.018],[-.77,.049,.592,.024],[.5,.048,.564,.019],[1.45,.032,.44,.011]],gold).position.x=1.74
    for(let i=0;i<4;i++){
      box(g,i%2?gold:carbon,1.99+i*.17,.179,1.77,.075,.031,.139).rotation.y=.23
    }
    for(let i=0;i<5;i++){
      box(g,i===0?warm:silver,.585,.518-i*.012,.62+i*.152,.176,.048,.051).rotation.z=-.18
    }

    const channel=[new V(.372,.808,-.096),new V(.468,.656,.407),new V(.514,.59,1.037),new V(.467,.447,1.809),new V(.357,.261,2.514)]
    mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(channel),24,.081,8),carbon)
    for(let i=0;i<6;i++)box(g,i%2?gold:ivory,.492,.733-i*.039,.518+i*.212,.218,.069,.105).rotation.y=-.29
    hull(g,[[1.22,.055,.57,.023],[1.74,.186,.499,.114],[2.22,.212,.418,.082],[2.5,.137,.331,.04]],blue).position.x=1.27
    for(let i=0;i<4;i++)box(g,i===1?neon:silver,1.27,.592-i*.041,1.812+i*.138,.328,.057,.054)
    box(g,warm,.537,.084,2.395,.187,.048,.06)
    cylinder(g,1.27,2.16,.54,.631,.73,carbon)
    for(let k=0;k<3;k++)ring(g,.609-k*.022,.032,k===1?crimson:gold,1.27,0,1.81+k*.114)
    cylinder(g,1.27,2.46,.486,.519,.235,silver)
    cylinder(g,1.27,2.58,.409,.481,.23,carbon)
    cylinder(g,1.27,2.7,.33,.335,.028,neon)
    ring(g,.537,.044,gold,1.27,0,2.25)
    ring(g,.476,.038,blue,1.27,0,2.51)
    ring(g,.435,.017,neon,1.27,0,2.61)
    ring(g,.37,.031,gold,1.27,0,2.68)
    for(let i=0;i<16;i++){
      const r=i*TAU/16
      box(g,i%4===0?gold:silver,1.27+.537*Math.sin(r),.537*Math.cos(r),2.36,.078,.086,.31).rotation.z=-r
      box(g,carbon,1.27+.459*Math.sin(r),.459*Math.cos(r),2.548,.112,.073,.161).rotation.z=-r
    }
    for(const angle of [0,Math.PI/2]) {
      const geo=new T.PlaneGeometry(1.48,10).translate(0,-5,0).rotateX(-Math.PI/2).rotateZ(angle)
      jets.push(mesh(ship,geo,plasma,1.27*sign,0,2.723))
    }
    flames.push(light(ship,'#007fff',3.91,1.27*sign,0,2.85,.36))
    light(ship,'#0095ff',2.31,1.27*sign,-.18,3.57,.38)
    light(ship,'#00edff',1.36,1.27*sign,0,2.88,.63)
    light(ship,'#e1ffff',.78,1.27*sign,0,2.87)
    light(ship,'#1eafff',5.37,1.27*sign,0,2.86,.74).scale.y=.092
  }
  batch(frame)
  ship.add(frame)
  const overdriveHalo=light(ship,'#ffbe3b',10.5,0,.35,1.2,0)
  return {ship,fire(time:number,power:number,bank:number,overdrive=0) {
    flaps.forEach((flap,i)=>flap.rotation.x=bank*(i===0?.34:-.34)+.06*power)
    lightUniforms.elapsed.value=time
    lightUniforms.power.value=Math.min(1.4,power+overdrive*.45)
    for(const jet of jets)jet.scale.z=1+1.3*power+overdrive*.55
    for(const f of flames)f.scale.setScalar(4+.18*Math.sin(time*31)+power*1.7+overdrive*.9)
    overdriveHalo.material.opacity=Math.min(.75,overdrive*.48)
    overdriveHalo.scale.setScalar(9.5+overdrive*4.5)
  }}
}
