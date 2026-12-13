varying vec2 vUv;
uniform mat4 proj, orientation;
uniform sampler2D sky, stitching;
uniform float elapsed;
uniform vec3 sunlight;
void main(){
  vec3 dir=normalize(mat3(orientation)*(proj*vec4(vUv*2.-1.,1.,1.)).xyz);
  vec2 uv=vec2(.5+atan(dir.x,-dir.z)/3.14159265,.5+asin(dir.y)/1.57079633);
  vec2 drift=.0015*vec2(sin(elapsed*.036),cos(elapsed*.052));
  vec3 dust=texture2D(sky,uv+drift).rgb;
  float depth=texture2D(sky,uv+drift*2.+.017*(uv-.5)).b;
  vec2 p=uv-vec2(.41,.437);
  float warmth=exp(-dot(p*vec2(10.,9.),p*vec2(10.,9.)));
  float shade=smoothstep(.38,.72,uv.x);
  vec3 tint=mix(vec3(.43,.15,.6),vec3(.055,.056,.26),shade);
  vec3 col=dust*dust*mix(tint,vec3(1.,.29,.046),warmth)+vec3(.002,.002,.009);
  col+=depth*depth*vec3(.012,.006,.04);
  vec4 thread=texture2D(stitching,uv);
  col+=thread.rgb*thread.rgb*pow(thread.a,1.34)*(1.6+.44*sin(dot(uv,vec2(200.,270.))+elapsed*1.4));
  vec3 ray=normalize(sunlight);
  float r=length(dir-ray);
  float phi=atan(dir.y-ray.y,dir.x-ray.x);
  float rays=.61+.075*sin(47.*phi)+.085*sin(21.*phi+.2*elapsed);
  col+=vec3(1.,.21,.015)*(.004/(r+.004)+rays*exp(-r*27.)*1.58);
  col+=vec3(11.,5.,1.5)*(1.-smoothstep(.012,.014,r));
  gl_FragColor=vec4(mix(col,vec3(.002,.003,.014),smoothstep(.415,.5,abs(uv.y-.5))),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
