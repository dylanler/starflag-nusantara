import * as T from 'three'
import { randomStream } from './common'

// A camera-relative cloud of ionized dust. The ends of each line move apart
// under thrust, so points stretch in the direction of travel during a boost.
export function flightDust(scene:T.Scene) {
  const random=randomStream(852)
  const vertices:number[]=[],tail:number[]=[]
  for(let i=0;i<750;i++){
    const x=100*(random()-.5),y=86*(random()-.5),z=100*random()
    vertices.push(x,y,z,x,y,z)
    tail.push(0,1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('tail',new T.Float32BufferAttribute(tail,1))
  const uniforms={travel:{value:0},boost:{value:0},opacity:{value:0}}
  const streaks=new T.LineSegments(geo,new T.ShaderMaterial({
    uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      uniform float travel,boost;
      attribute float tail;
      varying float fade;
      varying vec3 tint;
      void main(){
        vec3 p=position;
        p.z=mod(p.z+travel,100.)-102.;
        fade=(1.-tail*.76)*smoothstep(-98.,-41.,p.z)*smoothstep(1.,13.,-p.z);
        tint=mix(vec3(.25,.85,1.),vec3(1.,.75,.39),fract(p.x*33.));
        p.z-=tail*(.21+7.*boost);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying float fade;
      varying vec3 tint;
      uniform float opacity;
      void main(){gl_FragColor=vec4(tint,opacity*fade);}`
  }))
  streaks.frustumCulled=false
  scene.add(streaks)
  return (camera:T.PerspectiveCamera,dt:number,speed:number,boost:number,parked:boolean)=>{
    streaks.position.copy(camera.position)
    streaks.quaternion.copy(camera.quaternion)
    uniforms.travel.value=(uniforms.travel.value+dt*((parked?0:4)+speed*.44))%100
    uniforms.boost.value=boost+.18*Math.min(1,Math.abs(speed)/110)
    uniforms.opacity.value=parked?0:.6+boost*.4
  }
}
