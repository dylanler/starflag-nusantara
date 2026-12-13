varying vec2 vUv;
uniform float elapsed,power;
void main(){
  float z=1.-vUv.y;
  float x=abs(vUv.x-.5)*2.;
  float pulse=.93+.07*sin(z*86.-elapsed*16.);
  float w=(.388-.23*z+.044*sin(24.*z)*exp(-z*5.))*pulse;
  float core=exp(-x*x/(w*w)*2.);
  float rim=exp(-abs(x-w*.77)*26.);
  vec3 col=mix(vec3(.001,.115,2.4),vec3(.001,.69,2.96),exp(-z*3.));
  col+=exp(-z*18.)*vec3(.21,.38,1.);
  col+=vec3(.06,.19,.92)*power;
  float alpha=(core+rim*.37+.06*exp(-x*x*4.))*pow(1.-z,3.2)*pulse;
  gl_FragColor=vec4(col,alpha);
}
