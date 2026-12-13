import * as T from 'three'

export const TAU = Math.PI * 2
export const V = T.Vector3
export const { clamp, damp, lerp, degToRad } = T.MathUtils
export function randomStream(seed: number) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function paint(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
const loader = new T.TextureLoader()
export function texture(url: string) {
  const t = loader.load('/' + url + '.webp')
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
export function mesh<G extends T.BufferGeometry, M extends T.Material>(
  group: T.Object3D, geo: G, mat: M, x=0, y=0, z=0
) {
  const obj = new T.Mesh(geo, mat)
  obj.position.set(x,y,z)
  group.add(obj)
  return obj
}
export function basic(color: T.ColorRepresentation, glow=1) {
  return new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(glow) })
}
export function metal(color: T.ColorRepresentation, metalness=.55, roughness=.36) {
  return new T.MeshStandardMaterial({ color, metalness, roughness })
}
export function bar(group:T.Object3D, a:T.Vector3, b:T.Vector3, r:number, mat:T.Material) {
  const l = b.clone().sub(a)
  const tube = mesh(group,new T.CylinderGeometry(r,r,l.length(),8),mat)
  tube.position.lerpVectors(a,b,.5)
  tube.quaternion.setFromUnitVectors(new V(0,1,0),l.normalize())
  return tube
}
export function ring(group:T.Object3D,r:number,h:number,mat:T.Material,x=0,y=0,z=0) {
  return mesh(group,new T.TorusGeometry(r,h,8,96),mat,x,y,z)
}

const halo = paint(256,256,c=>{
  const g=c.createRadialGradient(128,128,0,128,128,128)
  ;[1,.82,.42,.19,.1,.055,.034,.017,.008,.003,0].forEach((v,i)=>g.addColorStop(i/10,'rgba(255,255,255,'+v+')'))
  c.fillStyle=g
  c.fillRect(0,0,256,256)
})
export function light(group:T.Object3D, color:string, size:number, x:number,y:number,z:number,opacity=1) {
  const sprite = new T.Sprite(new T.SpriteMaterial({
    color,map:halo,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false
  }))
  sprite.scale.setScalar(size)
  sprite.position.set(x,y,z)
  group.add(sprite)
  return sprite
}
export const skyVertex = `
  varying vec2 vUv;
  void main() {
    vUv=uv;
    gl_Position=vec4(position.xy,1.,1.);
  }`
export function quad(scene:T.Scene, material:T.ShaderMaterial, order:number) {
  const m=mesh(scene,new T.PlaneGeometry(2,2),material)
  m.frustumCulled=false
  m.renderOrder=order
  m.material.depthWrite=false
  m.material.depthTest=false
  return m
}
