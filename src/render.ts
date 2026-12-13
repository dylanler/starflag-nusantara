import * as T from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { V } from './common'

const vertexShader = `
  varying vec2 coord;
  void main(){
    coord=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }`

// Half-float radiance stays in linear space until the final ACES pass. Each
// smaller level gathers a wider footprint of the same high-intensity pixels.
function highlights(renderer:T.WebGLRenderer) {
  const gl=renderer.getContext() as WebGL2RenderingContext
  const samples=gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)
  const hdr=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,samples:Math.min(4,samples[0]||0),resolveDepthBuffer:false
  })
  const levels=Array.from({length:5},()=>new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,depthBuffer:false
  }))
  const reduce=new T.ShaderMaterial({
    uniforms:{source:{value:hdr.texture},texel:{value:new T.Vector2()},first:{value:true}},
    vertexShader,depthTest:false,depthWrite:false,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D source;
      uniform vec2 texel;
      uniform bool first;
      vec3 tap(vec2 d){
        vec3 c=texture2D(source,coord+d*texel).rgb;
        if(!first)return c;
        float peak=max(max(c.r,c.g),c.b);
        return min(c,vec3(12.))*smoothstep(1.05,2.35,peak);
      }
      void main(){
        vec2 d=first ? vec2(.5) : vec2(1.32);
        vec3 sum=tap(d)+tap(-d)+tap(vec2(d.x,-d.y))+tap(vec2(-d.x,d.y));
        gl_FragColor=vec4(first ? sum*.25 : (sum+tap(vec2(0.))*2.)/6.,1.);
      }`
  })
  const finish=new T.ShaderMaterial({
    uniforms:{source:{value:hdr.texture},bloom:{value:levels.map(l=>l.texture)}},
    vertexShader,depthWrite:false,depthTest:false,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D source,bloom[5];
      void main(){
        vec3 color=texture2D(source,coord).rgb;
        vec3 halo=texture2D(bloom[0],coord).rgb*.073+texture2D(bloom[1],coord).rgb*.077
          +texture2D(bloom[2],coord).rgb*.084+texture2D(bloom[3],coord).rgb*.098
          +texture2D(bloom[4],coord).rgb*.12;
        vec2 d=coord-.5;
        gl_FragColor=vec4((color+halo)*(1.-.48*dot(d,d)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        gl_FragColor.rgb+=(grain-.5)*.011;
      }`
  })
  const pass=new FullScreenQuad(reduce)
  return {
    resize(w:number,h:number){
      hdr.setSize(w,h)
      levels.forEach((l,i)=>l.setSize(Math.max(1,w>>(i+1)),Math.max(1,h>>(i+1))))
    },
    render(scene:T.Scene,camera:T.Camera){
      renderer.setRenderTarget(hdr)
      renderer.render(scene,camera)
      let last=hdr
      pass.material=reduce
      for(const level of levels){
        reduce.uniforms.source.value=last.texture
        reduce.uniforms.texel.value.set(1/last.width,1/last.height)
        reduce.uniforms.first.value=last===hdr
        renderer.setRenderTarget(level)
        pass.render(renderer)
        last=level
      }
      renderer.setRenderTarget(null)
      pass.material=finish
      pass.render(renderer)
    }
  }
}

export function flightRenderer(canvas:HTMLCanvasElement,scene:T.Scene){
  const renderer=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance'})
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.04
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const post=renderer.extensions.has('EXT_color_buffer_float') ? highlights(renderer) : null
  const env=new RoomEnvironment()
  const pmrem=new T.PMREMGenerator(renderer)
  scene.environment=pmrem.fromScene(env,.025).texture
  scene.environmentIntensity=.30
  pmrem.dispose()
  env.dispose()

  const sun=new T.DirectionalLight('#ffc077',4.45)
  const offset=new V(-13,7,-11)
  scene.add(sun,sun.target)
  sun.castShadow=true
  sun.shadow.mapSize.set(1536,1536)
  const box=sun.shadow.camera
  Object.assign(box,{left:-7,right:7,top:7,bottom:-7,near:7,far:31})
  box.updateProjectionMatrix()
  sun.shadow.bias=-.00022
  sun.shadow.normalBias=.012
  sun.shadow.radius=2.4
  const edge=new T.DirectionalLight('#47bfff',1.74)
  edge.position.set(4,1,-2)
  const bounce=new T.DirectionalLight('#a679bd',.19)
  bounce.position.set(-1,-.5,2)
  scene.add(edge,bounce,new T.HemisphereLight('#b5dfff','#706ccb',.14))

  return {
    resize(width:number,height:number){
      renderer.setPixelRatio(Math.min(devicePixelRatio,2))
      renderer.setSize(width,height,false)
      post?.resize(canvas.width,canvas.height)
    },
    draw(camera:T.Camera,focus:T.Vector3){
      const texel=14/sun.shadow.mapSize.x
      sun.target.position.copy(focus).divideScalar(texel).round().multiplyScalar(texel)
      sun.position.copy(sun.target.position).add(offset)
      if(post)post.render(scene,camera)
      else renderer.render(scene,camera)
    }
  }
}
