varying vec3 normalW, eye;
varying vec2 vUv;
uniform sampler2D albedo, night, relief;
uniform float kind,elapsed;
uniform vec3 sunDir,beltNormal;

float band(float x,float r,float w){return exp(-abs(x-r)*w);}
void main(){
  vec3 N=normalize(normalW);
  vec3 E=normalize(eye);
  float fres=1.-max(0.,dot(N,E));
  float lambert=dot(N,sunDir);
  float day=smoothstep(-.16,.8,lambert);
  vec3 tex=texture2D(albedo,vUv).rgb;
  vec3 H=normalize(E+sunDir);
  vec3 air=vec3(.017,.48,1.);
  vec3 col;
  if(kind==2.){
    vec3 atlas=texture2D(night,vUv).rgb;
    vec3 detail=texture2D(night,vUv*vec2(4.,5.)).rgb;
    float city=atlas.r*(.28+detail.g)+detail.r*atlas.g*.84;
    float clouds=texture2D(night,vUv+vec2(.00018*elapsed,0.)).b;
    float twilight=pow(fres,3.6);
    col=vec3(.0015,.004,.018)+atlas.g*vec3(.007,.009,.030)+vec3(.024,.018,.038)*clouds;
    // Amber-to-cobalt Rayleigh limb hugging Kuala Lumpur spires
    col+=mix(vec3(.03,.19,.52),vec3(.24,.07,.025),day)*twilight*(.48+.62*day);
    col+=vec3(1.95,.74,.17)*city*(1.-clouds*.76);
    col+=vec3(1.15,.39,.095)*pow(fres,8.5)*(.32+.62*day);
    col+=vec3(2.25,.88,.32)*pow(fres,26.);
  }else{
    float port=texture2D(night,vUv).r;
    vec3 shadow=vec3(.003,.008,.031);
    if(kind==1.){
      vec3 rock=texture2D(relief,vUv).rgb;
      vec2 delta=vec2(.0013,0.);
      float dx=texture2D(relief,vUv+delta).r-rock.r;
      float dy=texture2D(relief,vUv+delta.yx).r-rock.r;
      float ice=tex.r*.84+rock.r*.38;
      day=smoothstep(-.19,.97,lambert-2.1*dx+1.5*dy);
      col=mix(vec3(.011,.063,.115),vec3(.19,.64,.71),ice);
      col=mix(col,vec3(1.,.98,.83),smoothstep(.51,.92,ice))*day+shadow;
      col+=vec3(.13,.45,.48)*pow(fres,4.);
      air=vec3(.06,.41,.84);
    }else{
      float cloud=texture2D(albedo,vUv+vec2(elapsed*.00009,0.)).r;
      float height=texture2D(albedo,vUv+vec2(.0013,-.002)).r;
      float terrain=texture2D(albedo,vUv*3.7).g;
      float land=smoothstep(.07,.27,tex.r);
      float ocean=1.-land;
      float sunlit=smoothstep(-.095,.6,lambert+(cloud-height)*.22);
      col=tex*tex*vec3(.76,1.31,1.13);
      col=mix(col,col*vec3(.21,1.46,1.23),ocean*.72);
      col*=.59+terrain*.58+clamp((cloud-height)*.98,-.43,.47);
      col=col*(.024+day*.75+sunlit*.24)+shadow;
      float wave=texture2D(relief,vUv*6.+elapsed*.0005).b;
      col+=vec3(.67,1.08,1.31)*pow(max(dot(N,H),0.),78.)*ocean*(.28+wave);
      col+=vec3(1.21,.48,.087)*port*port*(1.-sunlit)*1.08;
      // Trace the ray to the tilted belt to cast its bands across the clouds.
      float t=-dot(N,beltNormal)/dot(sunDir,beltNormal);
      float r=length(N+t*sunDir);
      float occlusion=.43*band(r,1.44,9.)+.32*band(r,1.53,25.)+.34*band(r,1.77,24.);
      col*=1.-occlusion*step(0.,t)*sunlit;
    }
    col+=air*pow(fres,2.6)*(.21+.61*day);
    col+=mix(air,vec3(.5,.95,1.),day)*pow(fres,7.)*(.36+day*1.31);
  }
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
