varying vec2 vUv;
uniform mat4 proj, orientation;
uniform sampler2D sky, stitching;
uniform float elapsed, uNebulaGain, uVoidDepth;
uniform vec3 sunlight, uNebulaTint;
void main(){
  vec3 dir=normalize(mat3(orientation)*(proj*vec4(vUv*2.-1.,1.,1.)).xyz);
  vec2 uv=vec2(.5+atan(dir.x,-dir.z)/3.14159265,.5+asin(dir.y)/1.57079633);
  vec2 drift=.0015*vec2(sin(elapsed*.036),cos(elapsed*.052));
  vec3 dust=texture2D(sky,uv+drift).rgb;
  float depth=texture2D(sky,uv+drift*2.+.017*(uv-.5)).b;
  vec2 p=uv-vec2(.41,.437);
  float warmth=exp(-dot(p*vec2(10.,9.),p*vec2(10.,9.)));
  float shade=smoothstep(.36,.74,uv.x);
  vec3 tint=mix(uNebulaTint,vec3(.042,.048,.22),shade);
  vec3 col=pow(max(dust*dust,vec3(0.0001)),vec3(uVoidDepth))*mix(tint,vec3(1.,.29,.046),warmth)*uNebulaGain+vec3(.0015,.002,.008);
  col+=depth*depth*vec3(.011,.006,.038)*uNebulaGain;
  vec4 thread=texture2D(stitching,uv);
  col+=thread.rgb*thread.rgb*pow(thread.a,1.34)*(1.55+.44*sin(dot(uv,vec2(200.,270.))+elapsed*1.4));
  vec3 ray=normalize(sunlight);
  float r=length(dir-ray);
  float phi=atan(dir.y-ray.y,dir.x-ray.x);
  float rays=.61+.075*sin(47.*phi)+.085*sin(21.*phi+.2*elapsed);
  col+=vec3(1.,.24,.025)*(.0042/(r+.004)+rays*exp(-r*26.)*1.64);
  col+=vec3(11.,5.4,1.8)*(1.-smoothstep(.012,.014,r));
  gl_FragColor=vec4(mix(col,vec3(.0015,.0025,.012),smoothstep(.415,.5,abs(uv.y-.5))),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
