import * as T from 'three'
import { clamp,lerp,TAU,V } from './common'

// Exact critically damped solution, keeping position and velocity continuous
// when an input changes direction or a frame takes longer than expected.
class Spring {
  private velocity=0
  value=0
  reset(value=0){
    this.velocity=0
    this.value=value
  }
  step(target:number,rate:number,dt:number){
    const delta=this.value-target
    const tail=(this.velocity+rate*delta)*dt
    const decay=Math.exp(-rate*dt)
    this.value=target+(delta+tail)*decay
    this.velocity=(this.velocity-rate*tail)*decay
    return this.value
  }
}

export class Chase {
  private heading=new Spring()
  private climb=new Spring()
  private roll=new Spring()
  private throttle=new Spring()
  private distance=new Spring()
  private pan=new Spring()
  private tilt=new Spring()
  private pose=new T.Euler(0,0,0,'YXZ')
  private offset=new V()
  targetX=0
  targetY=0
  arm=21
  elevation=4
  baseFov=54

  resize(aspect:number){
    this.arm=Math.max(20.7,13.9/aspect)
    this.elevation=this.arm*(aspect<1.12?.203:.193)
    this.baseFov=aspect<1.12?62:54
  }
  center(){
    this.pan.value-=Math.round(this.pan.value/TAU)*TAU
    this.targetX=this.targetY=0
  }
  reset(yaw:number,parked:boolean){
    this.distance.reset(parked?1:0)
    this.heading.reset(yaw)
    this.pan.reset()
    this.tilt.reset()
    this.roll.reset()
    this.climb.reset()
    this.throttle.reset()
    this.center()
  }
  follow(camera:T.PerspectiveCamera,ship:T.Group,position:T.Vector3,yaw:number,
      speed:number,steer:number,lift:number,boost:number,warp:number,t:number,dt:number,parked:boolean){
    const dock=this.distance.step(parked?1:0,9,dt)
    const flying=this.throttle.step(clamp(Math.abs(speed)/106,0,1),9,dt)
    const pitch=this.climb.step(lift/84,11,dt)
    const bank=this.roll.step(steer,14,dt)
    const bearing=this.heading.step(yaw,16,dt)+this.pan.step(this.targetX,22,dt)
    const orbit=this.tilt.step(this.targetY,22,dt)
    const power=Math.max(boost,warp)
    const idle=1-Math.max(flying,power)
    this.offset.set(0,-this.elevation,-this.arm).applyAxisAngle(T.Object3D.DEFAULT_UP,yaw)
    ship.position.copy(position).add(this.offset)
    ship.position.y+=.068*Math.sin(t*1.17)
    ship.rotation.set(
      .36+.024*Math.sin(t*.56)*idle+.231*pitch-.13*flying,
      yaw-(.365+.022*Math.sin(t*.34))*idle-.144*steer,
      (.097+.032*Math.sin(t*.68))*idle-.56*steer,'YXZ'
    )
    const shake=power*.0018
    this.pose.set(orbit+.091*pitch+shake*Math.sin(32*t),bearing+shake*Math.sin(23*t),-.071*bank)
    camera.quaternion.setFromEuler(this.pose)
    const arm=this.arm*(1+.063*power+.16*dock)
    const shift=lerp(.62,camera.aspect<1.12?.28:-.97,dock)
    const height=this.elevation*(1+.34*dock)+.71*power
    this.offset.set(shift*idle-.69*bank,-height,-arm).applyQuaternion(camera.quaternion)
    camera.position.copy(ship.position).sub(this.offset)
    camera.position.y-=.068*Math.sin(t*1.17)
    camera.fov=lerp(this.baseFov+flying*3,72,power)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    return bearing
  }
}
