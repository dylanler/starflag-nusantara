import * as T from 'three'
import { basic, light, mesh, randomStream, TAU, texture, V } from './common'
import planetFragment from './shaders/planet.glsl?raw'

const vert=`
  varying vec3 normalW, eye;
  varying vec2 vUv;
  void main() {
    vUv=uv;
    normalW=mat3(modelMatrix)*normal;
    eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const selat=texture('selat'), ports=texture('ports'), ais=texture('ais')
const malam=texture('malam'),kawah=texture('kawah')
const globe=new T.SphereGeometry(1,128,80)

export function planet(group:T.Group, radius:number, kind=0) {
  const body=new T.Group()
  group.add(body)
  body.scale.setScalar(radius)
  body.rotation.z=kind===1?-.34:.355
  const sunDir=new V(-.87,.35,.016).normalize()
  if(kind===1)sunDir.set(.94,.34,.15).normalize()
  if(kind===2)sunDir.set(.67,.72,-.49).normalize()
  const beltNormal=new V(0,0,1).applyAxisAngle(new V(1,0,0),-1.305).applyQuaternion(body.quaternion)
  const uniforms={
    elapsed:{value:0},relief:{value:kind===1?kawah:ais},beltNormal:{value:beltNormal},
    albedo:{ value:kind===0?selat:ais },night:{value:kind===2?malam:ports},kind:{value:kind},sunDir:{value:sunDir}
  }
  const ball=mesh(body,globe,new T.ShaderMaterial({vertexShader:vert,fragmentShader:planetFragment,uniforms}))
  ball.rotation.y=1.43
  ball.rotation.x=.22
  const sky=mesh(body,globe,new T.ShaderMaterial({
    uniforms,vertexShader:vert,fragmentShader:`
    uniform float kind;
    varying vec3 eye,normalW;
    uniform vec3 sunDir;
    void main(){
      vec3 N=normalize(normalW);
      vec3 tint=kind==2.?vec3(.82,.125,.021):vec3(.006,.49,1.06);
      float d=abs(dot(N,normalize(eye)));
      float lit=smoothstep(-.55,.69,dot(N,sunDir));
      float glow=pow(d*2.06,14.)*.51+pow(d*2.05,3.)*.092;
      gl_FragColor=vec4(tint,glow*(.21+lit*.87));
    }`,
    transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending
  }))
  sky.scale.setScalar(1.14)
  sky.renderOrder=-2
  light(body,kind===2?'#f24652':'#22aeee',4.8,0,0,0,.13)
  const plane=new T.Group()
  if(!kind) {
    body.add(plane)
    plane.rotation.x=-1.305
    crystals(plane,sunDir)
  }
  return (t:number)=> {
    uniforms.elapsed.value=t
    ball.rotation.y=1.43+t*(kind===2?0:.009)
    if(!kind)plane.rotation.z=t*.013
  }
}
function crystals(group:T.Group,sunDir:T.Vector3){
  const rand=randomStream(52332)
  const ring=mesh(group,new T.RingGeometry(1.14,2.03,320),new T.ShaderMaterial({
    uniforms:{sun:{value:sunDir}},
    vertexShader:`
      varying vec3 pt,p;
      void main(){
        p=position;
        pt=mat3(modelMatrix)*position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
    varying vec3 pt,p;
    uniform vec3 sun;
    float hash(float x) {return fract(sin(x*7.063)*289.77);}
    float band(float r,float x,float d){return exp(-abs(r-x)*d);}
    void main(){
      float r=length(p);
      float s=hash(floor(r*260.));
      float shine=hash(floor(r*960.));
      float stripe=band(r,1.426,24.)+band(r,1.535,47.)+.9*band(r,1.372,94.)+
        .8*band(r,1.75,160.)+band(r,1.795,132.)*.55+band(r,1.214,64.)*.53;
      float haze=.5*band(r,1.445,7.)+.26*band(r,1.85,12.);
      float opacity=(.24+.44*s+.33*shine)*(haze+.76*stripe);
      vec3 c=mix(vec3(.015,.29,.54),vec3(.78,1.,1.),stripe*.9+shine*.18);
      float gold=band(r,1.64,105.)+.9*band(r,1.308,114.)+.64*band(r,1.928,135.);
      c=mix(c,vec3(2.2,1.08,.31),min(gold*3.,1.));
      opacity+=gold*(.7+.58*s);
      vec3 dir=normalize(pt)*r;
      float dist=length(dir-sun*min(dot(dir,sun),0.));
      c*=.09+.91*smoothstep(.97,1.06,dist);
      c*=.54+.39*smoothstep(-.2,.8,-dir.x+abs(dir.y));
      gl_FragColor=vec4(c,opacity);
    }`,
    transparent:true,side:T.DoubleSide,depthWrite:false
  }))
  ring.material.forceSinglePass=true
  ring.renderOrder=1
  const crystal=new T.InstancedMesh(new T.OctahedronGeometry(),basic('white'),1800)
  const pivot=new T.Object3D()
  const tint=new T.Color()
  group.add(crystal)
  for(let i=0;i<crystal.count;i++){
    const phi=rand()*TAU
    const r=(rand()>.32?1.47:1.78)+(rand()-.5)*.27
    const h=(rand()-.5)*.085
    pivot.position.set(Math.sin(phi)*r,Math.cos(phi)*r,h)
    const size=rand()**6*.008+.0009
    pivot.scale.set(size*.52,size*(rand()*1.75+.9),size)
    pivot.rotation.set(rand()-.5,rand(),-phi+rand()-.5)
    pivot.updateMatrix()
    crystal.setMatrixAt(i,pivot.matrix)
    crystal.setColorAt(i,tint.set(rand()>.8?'#ffd791':'#69fbff').multiplyScalar(.18+rand()*1.9))
  }
}
