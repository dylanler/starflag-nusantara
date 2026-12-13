// Integrate the glowing gas in a spherical envelope around the constellation.
uniform highp sampler3D volume;
uniform float elapsed;
varying vec3 surface, cameraLocal;
void main(){
  vec3 ray=normalize(surface-cameraLocal);
  float proj=dot(surface,ray);
  float hit=proj*proj+1.-dot(surface,surface);
  if(hit<=0.)discard;
  float path=sqrt(hit);
  float stepSize=path*2./14.;
  vec3 p=surface-ray*(proj+path-.5*stepSize);
  vec3 col=vec3(0.);
  float through=1.;
  for(int i=0;i<14;i++){
    vec3 flow=p*vec3(.37,.51,.46)+vec3(.0,.007,.011)*elapsed;
    float field=.7*texture(volume,flow).r+.3*texture(volume,flow*2.66).r;
    float density=smoothstep(.48,.78,field)*smoothstep(.0,.62,1.-dot(p,p));
    vec3 tint=mix(vec3(.1,.17,.65),vec3(1.,.12,.37),smoothstep(-.52,.5,p.y+.48*p.x));
    col+=through*tint*density*stepSize;
    through*=exp(-density*stepSize*1.5);
    p+=ray*stepSize;
  }
  gl_FragColor=vec4(col,.87);
}
