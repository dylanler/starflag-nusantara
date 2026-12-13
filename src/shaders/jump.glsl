varying vec2 vUv;
uniform float elapsed, warp, aspect;
float hash(float x){return fract(sin(mod(x,337.17)*301.84)*528.73);}
void main() {
  vec2 p=(vUv-.5)*vec2(aspect,1.);
  float r=length(p)+.001;
  float a=atan(p.y,p.x)/6.283185+.5;
  float t=elapsed*1.75;
  vec3 col=vec3(.032,.012,.12);
  float z=log(r)*.95-t;
  for(int i=1;i<=3;i++){
    float n=96.*float(i);
    float id=floor(a*n);
    float h=hash(id+float(i));
    float phase=fract(z*(.55+.6*h)+h*52.);
    float streak=(1.-smoothstep(.0,.48,abs(fract(a*n)-.5)))*pow(phase,5.)*h;
    col+=mix(vec3(.04,.82,1.),vec3(1.,.28,.56),step(.48,h))*streak*2.;
  }
  vec2 st=vec2(a*24.,z*2.);
  vec2 tile=abs(fract(st)-.5);
  float rhombus=tile.x+tile.y;
  float edge=abs(rhombus-.39);
  float petals=abs(length(tile)-.21-.07*cos(4.*atan(tile.x,tile.y)));
  col+=vec3(1.,.69,.25)*(.66*(1.-smoothstep(.0,.035,min(edge,petals)))+.13*exp(-edge*12.));
  col+=vec3(.37,.27,.51)*(.1/r)+.61*pow(warp,26.);
  gl_FragColor=vec4(col,smoothstep(.0,.8,warp));
}
