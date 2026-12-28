window.roseGlass={vertex:`uniform float time,open;
uniform vec4 breath;
attribute vec3 bud,budN;
uniform vec3 warmLamp;
#ifdef SPARK
attribute vec2 blade;
uniform bool capture;
uniform vec2 resolution;
uniform float peak,light,dissolve;
varying vec3 gleam;
#else
uniform vec2 blade;
attribute float sideCode;
varying vec3 normalV,eye,local,fromCenter;
varying vec2 coords;
varying float edgeCode;
#endif
void main(){
  float b=.038+.165*blade.x+.018*blade.y+.027*uv.y;
  float c=breath.x-.524*blade.x-.064*blade.y;
  float d=.5-.5*cos(c-.16*sin(c));
  float e=.0053*(1.-.92*blade.x)*uv.y*uv.y;
  float a=smoothstep(b,.745+.052*blade.x,open-e*breath.y*d);
  float f=a*(1.-.075*blade.x);
  vec3 p=mix(bud,position,f);
  p.y+=.13*a*(1.-a)*uv.y+.017*uv.y*uv.y*sin(time*.57+blade.y*4.)*a;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  vec3 g=mat3(modelViewMatrix)*(p-vec3(0.,1.32,0.));
#ifdef SPARK
  float h=float(GLINT_COUNT);
  float i=mod(float(gl_VertexID)*5.,h);
  float j=abs(mod(time*.87-i+.5*h,h)-.5*h);
  vec3 k=normalize(normalMatrix*mix(budN,normal,f));
  vec3 l=normalize(-mv.xyz);
  float m=abs(dot(k,l));
  float o=smoothstep(.06,.94,dot(normalize(g),warmLamp));
  float q=max(dot(reflect(-l,k),warmLamp),1.-m);
  float r=(1.-smoothstep(.03,.67,j))*smoothstep(.15,.81,q+.28*o);
  r*=1.-smoothstep(0.,.16,dissolve);
  gl_PointSize=clamp((.009+.023*r)*min(resolution.x,resolution.y),2.,76.);
  gleam=mix(vec3(.57,.91,1.),vec3(1.,.72,.44),o)*r*light*(.92+.36*o+.28*peak);
  mv.z+=.006;
  if(capture||r<.002){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
#else
  vec3 n=mix(budN,normal,f);
  normalV=normalMatrix*n;
  eye= -mv.xyz;
  local=p;
  fromCenter=g;
  coords=uv;
  edgeCode=sideCode;
#endif
  gl_Position=projectionMatrix*mv;
}
`,petal:`uniform vec2 resolution,blade,clipPlanes;
uniform vec3 lamp,warmLamp,pointer,backlight;
uniform vec3 petalTint,refractionTint,edgeTint;
uniform float grade,goldStrength,clarity,dissolve;
uniform float holdGlow, exposureLevel;
uniform vec4 breath;
uniform float time,peak,charge,light,petalId,sweep,pulse,ignite,gather;
uniform bool maskPass,capture;
uniform sampler2D frontId,backplate,mineral,behindDepth;
varying vec3 normalV,eye,local,fromCenter;
varying vec2 coords;
varying float edgeCode;
float e(float d,float w){
  float a=d/w;
  return 1./(1.+a*a);
}
const vec3 ice=vec3(.42,.86,1.);
const vec3 gold=vec3(1.,.54,.27);
vec3 f(vec3 ray,float exposed){
  exposed*=goldStrength;
  float h=dot(ray,normalize(vec3(-.38,.77,.43)))-.51;
  float i=dot(ray,vec3(.88,.13,-.45))+.19;
  float j=dot(ray,warmLamp);
  float k=dot(ray,normalize(vec3(-warmLamp.y,warmLamp.x,.18)));
  float l=ray.y+.78;
  vec3 c=vec3(.09,.24,.51)*(.43*e(h,.23)+.44*e(i,.13));
  c+=vec3(.74,.90,1.)*(1.18*e(h,.021)+.51*e(h-.064,.009));
  c+=ice*(.85*e(i,.025)+.49*e(i+.058,.007));
  c+=vec3(.33,.66,1.)*(1.32*e(1.-dot(ray,lamp),.032)+.36*e(ray.y-.41,.053));
  c+=gold*exposed*(1.19*e(l,.042)+1.38*e(l+.098,.012));
  c+=gold*exposed*smoothstep(.32,.86,j)*(.71*e(k,.12)+2.9*e(k,.033)+1.19*e(k-.092,.011));
  c+=vec3(1.,.84,.67)*exposed*3.2*e(1.-j,.016);
  return c;
}
void main(){
  float m=0.;
  if(dissolve>0.){
    vec2 uv=coords*vec2(87.,122.)+blade.y*17.;
    vec2 o=vec2(sin(uv.y*.39),cos(uv.x*.56));
    float q=fract(sin(dot(floor(uv*1.57+o),vec2(12.13,71.37)))*1731.4);
    float s=.5+.25*sin(uv.x*.20+uv.y*.18)+.25*sin(uv.y*.32-uv.x*.11);
    float A=.01+.35*clamp(1.-local.y/2.65,0.,1.)+.071*mix(s,q,.42);
    m=smoothstep(A-.022,A+.039,dissolve);
    if(m>.995||(capture&&m>.66))discard;
  }
  if(maskPass){
    gl_FragColor=vec4(petalId/255.,0.,0.,1.);
    return;
  }
  if(capture&&abs(texelFetch(frontId,ivec2(gl_FragCoord.xy),0).r*255.-petalId)<.5)discard;
  float x=coords.x*2.-1.,t=coords.y,seed=blade.y;
  float B=mix(1.15,1.75,grade);
  float C=min(1.-t,(1.-abs(x))*.58);
  float D=1.-smoothstep(.0,.0018+fwidth(C),C);
  float E=1.-smoothstep(0.,.016,C);
  float F=step(.0001,edgeCode)*step(edgeCode,.9999);
  float G=smoothstep(.0,.87,t);
  vec3 v=normalize(eye);
  vec3 H=faceforward(normalize(normalV),-v,normalize(normalV));
  vec3 I=normalize(cross(dFdx(-eye),dFdy(-eye)));
  vec3 J=normalize(dFdy(eye)*dFdx(coords.y)-dFdx(eye)*dFdy(coords.y)+vec3(1.e-10));
  vec3 K=normalize(cross(H,J));
  float u=x+.042*sin(4.6*t+seed*5.+x*2.2)+.09*sin(3.1*x)*t;
  vec2 L=vec2(u*.337,t*.71)+vec2(.5+seed*.099,.135-.09*seed);
  vec2 M=vec2(dot(v,J),dot(v,K));
  vec3 N=texture2D(mineral,L).rgb;
  vec3 O=texture2D(mineral,vec2(1.-L.y,L.x)+.047*M).rgb;
  float P=sin(13.*u+2.*t)+.37*sin(37.*u-t)+.16*sin(81.*u+6.*t);
  float q=sin(227.*u+2.*sin(8.*x+5.*t));
  float Q=.27+.62*smoothstep(.22,.92,abs(x))+.12*smoothstep(.73,.96,t);
  float R=(N.g-.82*O.g)*Q;
  vec3 n=normalize(mix(H,I,.13+.74*F));
  n=normalize(n+J*(.014*P+.001*q+.12*R+.024*Q*N.r)+K*(.08*O.g-.041*N.g)*Q);
  vec3 S=mix(sign(x)*J,K,step(1.-t,(1.-abs(x))*.58));
  n=normalize(n+.51*E*E*S);
  n=faceforward(n,-v,n);
  float nv=clamp(dot(n,v),0.,1.);
  float T=.047+.953*pow(1.-nv,4.5);
  vec3 ray=reflect(-v,n),through=refract(-v,n,.655);
  vec3 U=normalize(mix(H,I,.32)+J*(.081*sin(6.*t+3.*x)+.19*R));
  vec3 V=reflect(through,U);
  float W=(.013+.072*(1.-t*t)*(.98-.74*x*x))/(.39+.61*nv);
  float X=1.-smoothstep(.13,1.76,length(local.xz));
  float Y=smoothstep(.12,.88,warmLamp.z);
  vec3 Z=normalize(fromCenter);
  float a0=smoothstep(-.04,.89,dot(Z,warmLamp));
  float b0=smoothstep(-.06,.88,dot(Z,backlight));
  float c0=smoothstep(.24,.87,t)*(.16+.84*(1.-X))*(.33+.67*a0);
  c0*=1.-Y*(.23+.57*X);
  vec3 d0=exp(-vec3(4.7,1.76,.55)*W*(.69+X*1.51)*(2.-clarity));
  float e0=clamp(.5+.5*dot(n,warmLamp),0.,1.);
  float f0=pow(1.-nv,1.44);
  vec3 g0=f(ray,c0),secondary=f(V,c0)*d0;
  float h0=pow(max(dot(n,normalize(vec3(-.47,.29,.69))),0.),6.);
  vec3 i0=vec3(.012,.039,.115)*(.37+.58*G+.71*h0);
  i0+=g0*(.22+.57*T+.17*E)*(.65+.35*d0);
  i0+=secondary*(.094+.098*nv+.022*P);
  i0+=vec3(.015,.28,.83)*(.089+.22*h0+.20*X)*(.17+.83*G);
  if(!capture){
    vec2 uv=gl_FragCoord.xy/resolution;
    vec2 j0=vec2(resolution.y/resolution.x,1.);
    float z=texture2D(behindDepth,uv).r;
    float k0=clipPlanes.x*clipPlanes.y/mix(clipPlanes.y,clipPlanes.x,z);
    float l0=max(0.,k0-eye.z);
    float m0=1.-smoothstep(.006,.145,l0);
    vec2 n0=(through.xy+v.xy)*j0*W*(.51+.28*R);
    vec2 o0=n0*(.042+.055*f0+.055*E+.039*b0);
    vec3 p0=vec3(texture2D(backplate,uv+n0-o0).r,texture2D(backplate,uv+n0).g,texture2D(backplate,uv+n0+o0).b);
    i0+=p0*d0*(.59+.26*nv)*(1.-T)*clarity;
    i0*=1.-vec3(.47,.41,.26)*m0*(.41+.59*X)*(1.-E);
    vec2 p=(uv-pointer.xy)/j0;
    i0+=pointer.z*exp(-dot(p,p)*66.)*(ice*(.054+.19*E)+.21*g0);
  }
  float q0=dot(ray,warmLamp);
  float r0=pow(.5+.5*sin(7.*x+6.*seed+ray.y*2.+time*.29),4.);
  float s0=e(q0-.63,.065)*c0;
  float t0=pow(max(dot(reflect(-v,I),warmLamp),0.),7.);
  float u0=clamp(.62*s0+.56*e0*e0+.42*f0+.18*r0,0.,1.);
  vec3 v0=mix(ice,vec3(1.,.78,.58),smoothstep(.18,.72,u0*c0));
  float w0=sin(4.75*local.x+3.7*local.z+4.1*V.x+time*.19)+.81*cos(local.y*3.4+V.y*2.8-time*.16);
  float x0=w0+.32*sin(5.1*through.y+3.7*u+time*.37+seed)+.23*sin(8.*t+4.8*V.y-time*.32);
  float y0=max(.038,.64*fwidth(x0));
  float z0=e(x0,y0);
  vec3 A0=vec3(e(x0-.036,y0),z0,e(x0+.048,y0));
  i0+=A0*ice*(.11+.39*r0+.24*E)*(.038/y0);
  float B0=u+.11*sin(3.8*t+seed*6.1+2.*x)+.047*x0+.06*M.x;
  float C0=sin(12.8*B0+seed*3.7+2.1*t*t);
  float D0=max(.098,.74*fwidth(C0));
  float E0=e(C0,D0)*(.098/D0);
  float F0=6.283185*(t+.094*B0+.17*seed)-1.28*time+.26*x0;
  float G0=pow(.5+.5*cos(F0),5.);
  float H0=(.14+.86*G0)*(.73+.27*r0)*smoothstep(.04,.47,t);
  float I0=.66+.14*breath.z+.79*ignite+.45*gather+.39*peak;
  vec3 J0=mix(vec3(.03,.42,1.),vec3(.29,.94,1.),G0);
  i0+=J0*H0*I0*(.51*E0+.64*N.r+.22*O.r+.12*z0);
  i0+=v0*(D*(.066+.28*r0)+F*(.067+.35*u0)+.052*E);
  i0+=v0*Q*(N.r*(.18+.64*u0)+O.r*.30+N.g*.45+O.g*.21);
  i0+=v0*(N.b+O.b*.58)*(.58+1.32*r0);
  i0+=ice*e(sin(u*64.+sin(7.*x+5.*t)),.055)*(.032+.10*r0)*(.6+.4*P);
  i0*=.36+.66*G;
  i0*=.71+.19*nv+.14*sin(7.*n.x+5.*n.y+seed);
  i0+=vec3(.06,.55,1.)*X*G*(.036+.095*peak+.17*charge);
  i0+=ice*e(dot(V,normalize(vec3(.70,.5,-.52)))-.55,.045)*(.19+.36*X)*G;
  i0.gb*=1.+.05*breath.z*X*G;
  float K0=smoothstep(.30,.95,dot(n,warmLamp)+.42*f0);
  float j=smoothstep(-.24,.95,dot(through,warmLamp)+.61*f0);
  float L0=c0*(.18*K0+.74*t0+.21*s0+.19*r0*f0);
  vec3 M0=gold*L0*(.24+.49*a0);
  M0+=B*vec3(1.,.74,.45)*E*c0*u0*(.29+1.34*K0);
  float N0=j*a0*c0*G;
  M0+=gold*N0*(.18+B*(1.92*E+.80*e(C,.010))+.89*N.g);
  M0+=vec3(1.,.74,.49)*N0*pow(r0,4.)*(.35+1.42*D);
  float O0=pow(max(0.,dot(n,normalize(vec3(.36,-.23,.84)))),8.);
  i0+=vec3(.054,.65,1.)*O0*(.04+.43*X)*G;
  float P0=e(dot(ray,normalize(vec3(-.53,.26,.83)))-.93,.032);
  i0+=vec3(.04,.58,1.)*P0*(.22+.58*X)*G;
  float Q0=dot(ray,normalize(vec3(warmLamp.x,warmLamp.y,-.22)));
  float R0=pow(max(0.,Q0),4.)+e(dot(n,warmLamp)-.44,.094);
  float S0=a0*c0*smoothstep(.67,1.,t);
  M0+=gold*S0*R0*(.25+B*(E*2.2+D*.87));
  M0+=vec3(1.,.63,.35)*t0*c0*(.18+.38*N.g);
  float T0=e(C,.017)+.28*e(C,.067);
  float U0=a0*a0*G*(1.-.75*X);
  M0+=B*gold*U0*T0*(.48+.43*K0+.26*r0);
  i0+=vec3(.13,.72,1.)*X*G*(.15*T0+.24*e(x0,.12));
  vec3 V0=reflect(-v,H);
  vec3 W0=normalize(vec3(-warmLamp.y,warmLamp.x,.26));
  float X0=dot(fromCenter,W0)+.14*dot(V0,W0)-.31*sin(time*.57+seed*.36);
  float Y0=e(X0,.155)*(.24+.76*a0);
  float Z0=e(C,.009+min(.012,.55*fwidth(C)))+.24*e(C,.046);
  float a1=pow(max(dot(ray,backlight),0.),12.);
  float b1=b0*G*(1.-.59*a0)*(.74+.26*r0);
  float c1=dot(through,backlight)+.47*f0-.89;
  vec3 d1=vec3(e(c1+.024,.032),e(c1,.032),e(c1-.036,.032));
  i0+=b1*(vec3(.36,.86,1.)*(.51*Z0+.28*f0+.15*a1)+d1*vec3(.19,.27,.46)*(.25+.75*E));
  float e1=smoothstep(-.25,.95,dot(V0,warmLamp));
  float f1=Y0*G*(.53+.86*e1+.22*f0);
  vec3 g1=mix(vec3(.56,.83,1.),vec3(1.,.71,.37),.26+.74*a0);
  M0+=g1*f1*(.96*Z0+.19*E+.095*K0)*mix(1.,B,a0);
  i0+=M0*goldStrength;
  float holdLit=smoothstep(blade.x-.02,blade.x+.21,holdGlow*1.24);
  i0+=vec3(.38,.82,1.)*holdLit*G*(.24+.78*Z0)*(.42+.58*a0);
  vec3 h1=vec3(1.,.66,.31)*goldStrength;
  float i1=X*G*(.17+.83*a0)*(.40+.60*e1);
  float j1=e(dot(V,warmLamp)-.64,.076);
  float k1=i1*(.34+.66*K0)+U0*E;
  i0.b*=1.-.23*min(1.,k1*Z0);
  i0+=h1*i1*(.32*Z0+.083*j1*d0);
  float l1=e(X0+.69*cos(breath.x),.19);
  i0+=h1*breath.w*G*l1*(.25+.75*a0)*(.47*Z0+.055*f0);
  float m1=e(length(local-vec3(0.,2.13,0.))*.58-pulse*2.5,.21);
  i0+=vec3(.13,.47,.62)*m1*peak*G*(.19+.76*Z0+.27*z0);
  i0+=vec3(.05,.29,.55)*X*G*(.44*ignite+.18*gather)*(.56+.44*z0);
  float n1=.27+.31*(1.-blade.x)+.17*fromCenter.x+.08*fromCenter.y+.06*seed;
  float o1=e(sweep-n1,.062)*smoothstep(0.,.12,sweep)*(1.-smoothstep(.83,1.,sweep));
  i0+=goldStrength*vec3(1.,.55,.21)*o1*G*(B*1.31*Z0+.12*f0+.065*K0)*(1.-.48*X);
  float p1=G*(.38+.62*u0)*(.51+.49*K0);
  float q1=p1*(1.18*Z0+.48*e(C,.028)+.17*z0)*goldStrength;
  vec3 r1=i0*vec3(1.,.81,.76)+vec3(.07,.012,.041)*max(i0.b-i0.r,0.);
  r1+=vec3(1.,.54,.14)*q1;
  r1.gb*=1.-vec2(.17,.52)*min(1.,q1+o1*G*.53*goldStrength);
  float s1=smoothstep(-.06,.12,r1.b-r1.r)*(1.-smoothstep(.055,.46,q1))*(1.-smoothstep(.45,.98,r1.r))*(1.-.73*charge);
  r1+=s1*vec3(-.07*r1.r,.05*r1.g,.155*r1.b+.032*G);
  i0=mix(i0,r1,grade);
  float t1=max(0.,i0.b-i0.r);
  float u1=max(0.,i0.r-i0.b);
  float v1=clamp(.21+.34*z0+.25*G0+.23*f0+.28*X,0.,.82);
  float w1=t1*(1.34-.69*v1)+.17*min(i0.r,i0.b);
  float x1=t1*.61*v1+min(i0.b,i0.g)*(.09+.29*z0+.21*X);
  float y1=u1*1.24+min(i0.r,i0.b)*min(.68,q1+E*.32);
  i0+=w1*(petalTint-vec3(40.,91.,218.)/255.)+x1*(refractionTint-vec3(87.,206.,255.)/255.)+y1*(edgeTint-vec3(255.,210.,150.)/255.);
  i0=max(i0,vec3(0.));
  i0=i0/(1.+.70*max(i0-.51,vec3(0.)));
  i0*=light;
  if(dissolve>0.){
    float z1=smoothstep(.04,.32,dissolve);
    i0+=mix(petalTint,refractionTint,.68)*z1*(.29+.26*z0+.46*Z0);
    i0+=mix(refractionTint,edgeTint,.54)*sin(3.14159*m)*(.63+.36*Z0);
    if(!capture)i0=mix(i0,texture2D(backplate,gl_FragCoord.xy/resolution).rgb,m);
  }
  float lip=1.-smoothstep(0.,.011+1.4*fwidth(C),C);
  vec3 halo=mix(refractionTint,edgeTint,smoothstep(-.6,.95,dot(normalize(fromCenter),warmLamp)));
  i0+=halo*(.10*Z0+.15*lip)*G;
  i0+=mix(edgeTint,vec3(1.),.37)*goldStrength*.19*lip*G;
  i0+=.065*G*X*refractionTint;
  i0+=.075*refractionTint*G*G*nv;
  i0=pow(max(i0,vec3(0.)),vec3(1.09,.97,.90));
  gl_FragColor=vec4(i0*exposureLevel,1.);
}
`,leaf:`varying vec3 gaze,N;
varying vec2 tex;
varying float height,front;
uniform float exposureLevel;
uniform float light,time,peak,charge,grade,birth,dissolve;
uniform vec3 lamp,warmLamp,petalTint,refractionTint,edgeTint;
uniform vec2 resolution;
uniform sampler2D backplate,mineral;
uniform bool capture;
float a(float d,float thickness){
  float aa=max(.0001,.75*fwidth(d));
  return 1.-smoothstep(0.,aa+thickness,abs(d));
}
float e(vec2 q){
  vec2 f=floor(q);
  float h=fract(sin(dot(f,vec2(21.37,57.84)))*157.61);
  vec2 i=fract(q)-.25-.5*fract(h*vec2(7.,39.));
  float j=pow(.5+.5*sin(31.*h+1.5*time),4.);
  return smoothstep(.73,.99,h)*exp(-50.*dot(i,i))*(.31+j);
}
void main(){
  vec3 k=vec3(1.,.72,.52)+.65*(edgeTint-vec3(255.,210.,150.)/255.);
  vec3 l=vec3(.52,.84,1.)+.53*(refractionTint-vec3(87.,206.,255.)/255.);
  vec3 m=petalTint-vec3(40.,91.,218.)/255.;
  vec3 v=normalize(gaze);
  vec3 o=normalize(cross(dFdx(-gaze),dFdy(-gaze)));
  vec3 p=faceforward(normalize(N),-v,normalize(N));
  bool w=tex.x>5.5;
  bool A=tex.x<1.5||w;
  bool B= !A&&tex.x<3.5;
  if(B&&front<0.)discard;
  float C=0.;
  if(dissolve>0.){
    vec2 f=floor(tex*vec2(46.,B?155.:69.));
    float D=fract(sin(dot(f,vec2(31.71,57.21)))*1652.4);
    float E=.20+.46*clamp(1.-height/3.48,0.,1.)+.06*D;
    C=smoothstep(E-.016,E+.046,dissolve);
    if(C>.995||(capture&&C>.55))discard;
  }
  if(capture&& !w&&A)discard;
  vec3 n=normalize(mix(o,p,A?.91:.18));
  vec3 r=reflect(-v,n);
  float F=pow(max(dot(r,lamp),0.),36.);
  float G=pow(1.-clamp(dot(n,v),0.,1.),2.);
  float H=exp(-46.*pow(abs(.66*r.x-.41*r.y+.5*r.z-.37),2.));
  float I=exp(-52.*pow(abs(.56*r.y+.58*r.z+.22),2.));
  float t=tex.y;
  vec3 c=vec3(.04,.067,.16)+vec3(.11,.17,.23)*(.5+.5*r.y);
  if(A){
    float u=(tex.x-(w?6.:0.))*2.-1.,x=abs(u);
    float J=a(u,.022*(1.-t));
    float K=a(1.-x,.014);
    float L=7.4*(t-(.21*x+.047*x*x)*sin(2.8*t+.13))+.17*sin(8.*t)+.19*sign(u);
    float M=a(sin(3.14159*L),.052)*(1.-smoothstep(.19,.54,fwidth(L)));
    float O=a(sin(3.14159*(L*2.+1.67*x)),.048)*smoothstep(.26,.74,x);
    float P=(M+.31*O)*smoothstep(.04,.15,x)*(1.-smoothstep(.79,1.,x));
    float Q=pow(max(dot(r,warmLamp),0.),9.);
    float R=smoothstep(.04,.86,.52+.42*r.x+.23*sin(9.*t+time*.42));
    vec3 S=mix(l,k,R);
    vec3 T=texture2D(mineral,vec2(.51+.28*u,.16+.66*t)+.026*r.xy).rgb;
    float U=dot(r,vec3(.74,.54,-.4))+.22*lamp.x-.17;
    float V=smoothstep(.32,.94,dot(n,warmLamp)+.4*G);
    c=vec3(.018,.067,.16)+vec3(.053,.21,.36)*(.49+.46*r.y+.32*I);
    c+=.72*c.b*m;
    c+=l*(.14*I+.16*G+.19*F+.14*P+.28*J+.18*a(U,.044));
    c+=S*(.36*K+.12*P+.15*J+.38*T.r+.17*T.g);
    c+=k*(.13*H+.32*Q+.25*K*R+.5*T.b);
    c+=k*V*(.53*K+.2*J+.17*smoothstep(.74,1.,t));
    c*=w?.79:1.;
    if(birth<3.84){
      float W=front-.18*x;
      c+=mix(l,edgeTint,.36)*exp(-48.*W*W)*(.11+.52*J+.37*P+.2*K);
    }
  }
  else{
    c+=.55*c.b*m;
    float s=tex.x-(B?2.:4.);
    float X=a(sin(3.14159*s*(B?10.:7.)),.034);
    float Y=sin(31.416*s+6.*t+r.y*4.);
    c+=l*(.11+.24*I+.24*G+.14*X+.08*Y);
    c+=k*(.32*H+.49*F+.25*X*H);
    c+=k*e(vec2(s,t)*(B?vec2(11.,34.):vec2(5.,10.)));
    c+=vec3(.45,.29,.19)*exp(-abs(height)*7.4);
    if(birth<3.12){
      float d=front*(B?24.:4.);
      float Z=exp(-d*d)*(1.-smoothstep(2.81,3.12,birth));
      c+=mix(refractionTint,edgeTint,.27)*Z*(.38+.32*G+.18*X);
    }
  }
  if(!capture){
    vec2 a0=n.xy*(A?.017:.022)*vec2(resolution.y/resolution.x,1.);
    vec3 b0=texture2D(backplate,gl_FragCoord.xy/resolution+a0).rgb;
    c+=b0*(A?.24:.21)*(.64+G);
    if(height<.25){
      vec3 c0=texture2D(backplate,gl_FragCoord.xy/resolution).rgb;
      c=mix(c,c0+vec3(.11,.06,.018),grade*(1.-smoothstep(.015,.23,height)));
    }
  }
  if(birth<1.94&&B){
    float d0=1.-smoothstep(1.52,1.94,birth);
    c*=1.-d0*vec3(.4,.32,.21);
  }
  c*=light*(1.+.19*peak+.11*charge);
  if(C>0.){
    c+=mix(refractionTint,edgeTint,.5)*sin(3.14159*C)*.47;
    if(!capture)c=mix(c,texture2D(backplate,gl_FragCoord.xy/resolution).rgb,C);
  }
  gl_FragColor=vec4((1.08*c+.06*refractionTint)*exposureLevel,1.);
}
`},window.assembleRose=function(z){const{Ae:Ee,F:Ge,Ki:pe,mt:q,Ut:ye,Wi:Ie,Yt:O,Ti:he,At:ce,Je:de,gi:Xe,ra:Z,zu:ue,Fl:te,td:ae,Mt:be,Hi:we}=window.Rose3D,ge=z.vertex,ie=z.petal;var{sin:fe,cos:ne,abs:Re,PI:U}=Math,a=2*U,X=[[6,2.3,1.57,1.08,.21,1.9],[6,1.88,1.95,1.1,.89,1.8],[5,1.34,2.32,1.42,.07,1.62],[5,1.04,2.51,1.51,1.04,1.37],[4,.76,2.61,1.64,.15,1.13],[3,.45,2.69,2.26,1.44,.81],[2,.23,2.76,3.48,.21,.5]],G=36,s=36,y=G+1,T=y*(s+1),F=(u,M,h,N,m)=>u*(1-m)**3+3*M*m*(1-m)**2+3*h*m*m*(1-m)+N*m**3;function t(u,M,h){let[,N,m,S,,H]=X[u],k=u/(X.length-1),p=1+.06*h(),w=(.144-.105*k)*h(),r=.13*h(),n=.16*h(),c=U*h(),l=Math.max(0,ne(M+.14+n)),f=.19+.09*h(),v=new ce,Y=[],W=[];for(let R=0;R<=s;R++)for(let ee=0;ee<=G;ee++){let re=R===0||ee===0||R===s||ee===G,$=(ee+(re?0:.24*h()))/G,oe=(R+(re?0:.24*h()))/s;if(Y.push($,oe),R===s||ee===G)continue;let D=R*y+ee,xe=D+1,ve=D+y,Se=ve+1;h()>.03?W.push(D,xe,ve,ve,xe,Se):W.push(D,xe,Se,D,Se,ve)}v.setIndex(W),v.setAttribute("uv",new de(Y.concat(Y),2));function J(R){let ee=new Xe(new Float32Array(6*T),3);for(let $=0;$<T;$++){let oe=2*Y[2*$]-1,D=Y[2*$+1],xe=Re(oe),ve=D**5,Se=k**1.4,Le=1-(.68-.67*k)*D**2.82,Ce=S*oe*(.74+.35*fe(U*.73*D))*Le+(k*.91+.19+n)*D+.19*fe(D*U)+r*ve,ze=(.031*fe(oe*5+c)*D*D+.028*fe(11*D+3*oe+c)*D)*(1-.55*k),Ae=.079*Re(oe-.26*fe(D*5+c))*fe(U*D),Be=fe(U*D)*xe**3,Me,ke;if(R===0){let Pe=1-k*.87;Me=F(.11*Pe,1.24*Pe,1.17*Pe,.035+Pe*.033,D),ke=F(.05*k,.42,1.84,2.77+w-.28*k,D),Me+=ze*.5+oe*.19*Pe*fe(U*D)}else{let Pe=N*p,Ue=m+w-l*.084*(1-Se),Fe=Re(oe-.14*r),We=D**3*xe**2;Me=F(.052+.086*(1-k),H*.62,H*1.14,Pe,D),Me+=oe*D*(.32-.12*k)*Le+ze+f*(1-k)*ve,Me-=xe**2*D*(.32-.24*k)*Le,Me+=.062*fe(U*D)*(1-k)*fe(oe*3+c)+.12*Be*fe(oe*2.3+c),Me+=Ae+.092*We*(1-k),ke=F(.04*k,.14+k*.67,Ue*(.56+.24*k),Ue,D),ke+=ve*(.14+.07*fe(c))*(1-Se),ke-=D*D*(.24*xe*xe+.2*Fe)*Le*(1-.84*Se),ke+=(.28-.4*k)*oe*D*D*Le+ze,ke+=.1*ve*(1-k)*fe(c)+.048*fe(4*oe+c)*D*D,ke+=.05*Be*ne(c+8*D)+.066*We*(1-Se);let je=(1-Math.min(1,4*k))*ve;ke+=je*(.066-.35*xe**2-.065*fe(4*oe+c)),Me+=je*(.19-.36*xe**2)}ee.setXYZ($,Me*fe(Ce),ke,Me*ne(Ce))}v.setAttribute("position",ee),v.computeVertexNormals();let re=v.getAttribute("normal");for(let $=0;$<T;$++){let oe=Y[2*$+1],D=Y[2*$]*2-1,xe=(.004+.051*(1-oe**2)*(.96-.72*D*D))*(1-.52*k);ee.setXYZ($+T,ee.getX($)-xe*re.getX($),ee.getY($)-xe*re.getY($),ee.getZ($)-xe*re.getZ($)),re.setXYZ($+T,-re.getX($),-re.getY($),-re.getZ($))}return v.deleteAttribute("normal"),[ee,re]}for(let[R,ee,re]of[[0,"bud","budN"],[1,"position","normal"]]){let[$,oe]=J(R);v.setAttribute(ee,$),v.setAttribute(re,oe)}let j=W.concat(W.map(R=>R+T).reverse()),K=(R,ee)=>j.push(R,R+T,ee,ee,R+T,ee+T);for(let R=0;R<G;R++)K(R,R+1),K(s*y+R+1,s*y+R);for(let R=0;R<s;R++)K((R+1)*y,R*y),K(R*y+G,(R+1)*y+G);return v.setIndex(j),v.setAttribute("sideCode",new Xe(new Float32Array(2*T).fill(1,T),1)),v}function b(u){let M=new Ie,h={position:[],bud:[],normal:[],budN:[],uv:[],blade:[]},N=new Ge,m=631,S=()=>(m=m*16807%2147483647)/1073741824-1;X.forEach(([p,,,,w],r)=>{for(let n=0;n<p;n++){let c={...u,blade:{value:new Ee(r/(X.length-1),S())},petalId:{value:M.children.length+1}},l=new q({uniforms:c,vertexShader:ge,fragmentShader:ie}),f=w+(n+.048*S())*a/p,v=new ye(t(r,f,S),l);if(v.layers.enable(1),v.rotation.y=f,v.frustumCulled=!1,M.add(v),r<3||r===3&&n===0){let Y=v.geometry.attributes,W=s*y+Math.round(G*(.5+.23*fe(7*n+4*r)));for(let J of["position","bud","normal","budN"])N.fromBufferAttribute(Y[J],W).applyQuaternion(v.quaternion),h[J].push(N.x,N.y,N.z);h.uv.push(Y.uv.getX(W),Y.uv.getY(W)),h.blade.push(...c.blade.value)}}});let H=new ce;for(let[p,w]of Object.entries(h))H.setAttribute(p,new de(w,["uv","blade"].includes(p)?2:3));let k=new Z(H,new q({vertexShader:ge,defines:{SPARK:1,GLINT_COUNT:H.attributes.position.count},uniforms:u,fragmentShader:"varying vec3 gleam;void main(){vec2 p=gl_PointCoord-.5;vec2 a=abs(mat2(.951,.309,-.309,.951)*p);float b=(exp(-a.y*90.)+.32*exp(-a.x*105.))*(1.-smoothstep(.01,.46,length(p)));gl_FragColor=vec4(gleam*(.65*b+.42*exp(-length(p)*10.)+1.7*exp(-dot(p,p)*510.)),1.);}",transparent:!0,depthWrite:!1,blending:he}));return k.frustumCulled=!1,k.renderOrder=4,M.add(k),M}function V(){let u=document.createElement("canvas"),M=1024;u.width=u.height=M;let h=u.getContext("2d"),N=809,m=()=>(N=N*16807%2147483647)/2147483647,S=()=>2*m()-1;h.fillStyle="#000",h.fillRect(0,0,M,M),h.globalCompositeOperation="lighter";function H(p,w,r,n,c,l,f){let v=[[p,w]],Y=f?10:6;for(let W=0;W<Y;W++){let J=r+S()*.32,j=n*(1+S()*.59)/Y;p+=Math.cos(J)*j,w+=Math.sin(J)*j,v.push([p,w]),f&&m()<.22&&H(p,w,r+Math.sign(S())*(.21+.64*m()),n*(.06+.38*m()),c*.62,l*.81,f-1)}for(let W=1;W<=Y;W++){let[J,j]=v[W-1],[K,R]=v[W],ee=Math.sin(Math.PI*(W-.45)/Y)**.5,re=c*(.4+m())*ee;if(h.beginPath(),h.moveTo(J,j),h.lineTo(K,R),h.lineWidth=.48+re,h.strokeStyle=`rgba(255,0,0,${l*ee*(.42+.58*m())})`,h.stroke(),W<Y&&f>0){let $=re*(.6+m()*4)*Math.sign(S());h.beginPath(),h.moveTo(J,j),h.lineTo(K,R),h.lineTo(K-$*Math.sin(r),R+$*Math.cos(r)),h.fillStyle=`rgba(0,255,0,${l*.5})`,h.fill()}}}for(let p=0;p<70;p++){let w=m()*M,r=m()*M,n=1.57+S()*1.08,c=55+385*m()**2;H(w,r,n,c,.8+1.38*m(),.56+.4*m(),2);for(let l=0;l<9;l++){let f=m()*c,v=w+Math.cos(n)*f+S()*22,Y=r+Math.sin(n)*f+S()*22;H(v,Y,n+S()*.14,m()*c*.37,.47,.37,0)}for(let l=0;l<64;l++){let f=m()*c,v=S()*S()*68,Y=w+f*Math.cos(n)-v*Math.sin(n),W=r+f*Math.sin(n)+v*Math.cos(n);h.beginPath(),h.ellipse(Y,W,.43+m()**3*2.18,.51+m()**3*1.17,n,0,2*Math.PI),h.fillStyle=`rgba(0,0,255,${.18+.82*m()})`,h.fill()}}for(let p=0;p<250;p++){let w=m()*Math.PI,r=m()*M,n=m()*M,c=22+220*m()**2,l=c*(.062+.38*m()),f=Math.cos(w),v=Math.sin(w);h.beginPath(),h.moveTo(r,n),h.lineTo(r+c*f,n+c*v),h.lineTo(r+c*.6*f-l*v,n+c*.6*v+l*f);let Y=h.createLinearGradient(r,n,r-l*v,n+l*f);Y.addColorStop(0,`rgba(0,255,0,${.12+.64*m()**3})`),Y.addColorStop(1,"rgba(0,0,0,0)"),h.fillStyle=Y,h.fill()}let k=new ue(u);return k.anisotropy=4,k}function P(u,M=!1){let h=u[0].index!==null,N=new Set(Object.keys(u[0].attributes)),m=new Set(Object.keys(u[0].morphAttributes)),S={},H={},k=u[0].morphTargetsRelative,p=new ce;p.morphTargetsRelative=k;let w=0;for(let r=0;r<u.length;++r){let n=u[r],c=0,l=0;if(h!==(n.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+r+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(let f in n.attributes){if(!N.has(f))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+r+'. All geometries must have compatible attributes; make sure "'+f+'" attribute exists among all geometries, or in none of them.'),null;S[f]===void 0&&(S[f]=[]),S[f].push(n.attributes[f]),c++}if(c!==N.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+r+". Make sure all geometries have the same number of attributes."),null;if(k!==n.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+r+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(let f in n.morphAttributes){if(!m.has(f))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+r+".  .morphAttributes must be consistent throughout all geometries."),null;if(n.morphAttributes[f].length!==u[0].morphAttributes[f].length)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+r+'. All geometries must have the same number of morph targets for the "'+f+'" morph attribute.'),null;H[f]===void 0&&(H[f]=[]),H[f].push(n.morphAttributes[f]),l++}if(l!==m.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+r+". Make sure all geometries have the same number of morph attributes."),null;if(M){let f;if(h)f=n.index.count;else if(n.attributes.position!==void 0)f=n.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+r+". The geometry must have either an index or a position attribute"),null;p.addGroup(w,f,r),w+=f}}if(h){let r=0,n=[];for(let c=0;c<u.length;++c){let l=u[c].index;for(let f=0;f<l.count;++f)n.push(l.getX(f)+r);r+=u[c].attributes.position.count}p.setIndex(n)}for(let r in S){let n=C(S[r]);if(!n)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+r+" attribute."),null;p.setAttribute(r,n)}for(let r in H){let n=H[r][0].length;if(n!==0){p.morphAttributes=p.morphAttributes||{},p.morphAttributes[r]=[];for(let c=0;c<n;++c){let l=[];for(let v=0;v<H[r].length;++v)l.push(H[r][v][c]);let f=C(l);if(!f)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+r+" morphAttribute."),null;p.morphAttributes[r].push(f)}}}return p}function C(u){let M,h,N,m=-1,S=0;for(let w=0;w<u.length;++w){let r=u[w];if(M===void 0&&(M=r.array.constructor),M!==r.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(h===void 0&&(h=r.itemSize),h!==r.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(N===void 0&&(N=r.normalized),N!==r.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(m===-1&&(m=r.gpuType),m!==r.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;S+=r.count*h}let H=new M(S),k=new Xe(H,h,N),p=0;for(let w=0;w<u.length;++w){let r=u[w];if(r.isInterleavedBufferAttribute){let n=p/h;for(let c=0,l=r.count;c<l;c++)for(let f=0;f<h;f++){let v=r.getComponent(c,f);k.setComponent(c+n,f,v)}}else H.set(r.array,p);p+=r.count*h}return m!==void 0&&(k.gpuType=m),k}var B=-2.48,_=(...u)=>new Ge(...u),x=u=>new te(u.map(M=>_(...M)));function E(u,M,h=0,N){let{position:m,uv:S}=u.attributes,H=new de(new Float32Array(m.count*3),3),k=new de(new Float32Array(m.count*4),4),p=M,w=-1;for(let r=0;r<m.count;r++){let n=S.getY(r);N&&n!==w&&(p=N(n)),w=n,H.setXYZ(r,p.x,p.y,p.z),k.setXYZW(r,M.x,M.y,M.z,h)}return u.setAttribute("spine",H),u.setAttribute("pivot",k),u}function g(u,M,h){let N=M>.05,m=new ae(u,N?52:14,1,N?10:7),{position:S,normal:H,uv:k}=m.attributes,p=new Ge;for(let w=0;w<S.count;w++){let r=k.getX(w),n=k.getY(w),c=(N?2.15:.84)*r+.17*Math.sin(9*r),l=1+.052*Math.sin(6*Math.PI*n+15*r)+.04*Math.cos(14*Math.PI*n-9*r),f=N?.038*be.smoothstep(r,.88,.98):0,v=(M*(1-r)+h*r+f)*l;p.fromBufferAttribute(H,w).applyAxisAngle(u.getTangentAt(r),c),H.setXYZ(w,p.x,p.y,p.z),p.multiplyScalar(v).add(u.getPointAt(r)),S.setXYZ(w,p.x,p.y,p.z),k.setXY(w,n+(N?2:4),r)}return m}function i(u,M,h,N,m=!1){let S=new pe(1,1,m?10:20,m?24:74),{position:H,uv:k}=S.attributes;for(let p=0;p<H.count;p++){let w=k.getX(p)*2-1,r=k.getY(p),n=u.getPoint(r),c=u.getTangent(r),l=(.002+Math.sin(r*Math.PI)**.83)*M*(m?1.55-1.35*r:1.43-.89*r),f=m?.32*r:.16+.49*r-.26*Math.sin(5.8*r),v=N.clone().cross(c).normalize().applyAxisAngle(c,h*f),Y=c.clone().cross(v),W=2*Math.PI*(13*r+.24*Math.sin(7*r)+.11*w),J=m?0:w**4*(.029*Math.sin(W)-.012*Math.sin(2*W)),j=.28*Math.abs(w)-.11*w*w+.125*w**4*Math.sin(9*r+h);n.addScaledVector(v,w*l*(1+J+.09*w*Math.sin(7*r+h))),n.addScaledVector(Y,l*(j+.04*w*w*Math.sin(17*r+h*w))),H.setXYZ(p,n.x,n.y,n.z),m&&k.setX(p,k.getX(p)+6)}return S.computeVertexNormals(),S}var I=`attribute vec3 spine;attribute vec4 pivot;uniform float birth,stemProgress,budScale;varying vec3 gaze,N;varying vec2 tex;varying float height,front;void main(){vec3 p=position;float t=uv.y;front=0.;if(birth<3.84){if(uv.x>5.5){p=pivot.xyz+(position-pivot.xyz)*budScale;front=budScale*1.94-.22-t;}else if(uv.x>1.5&&uv.x<3.5){float a=stemProgress-t;float b=smoothstep(0.,.042,a+.052*smoothstep(2.88,3.13,birth));p=mix(spine,position,b);front=a;}else{float c=(birth-mix(1.95,2.23,pivot.w))/mix(1.07,1.19,pivot.w);if(uv.x>3.5){float d=smoothstep(0.,.23,c);p=pivot.xyz+(position-pivot.xyz)*d;front=c/.23-t;}else{float d=smoothstep(.23,.92,c);float e=smoothstep(.26+.17*t,.76+.24*t,c);vec3 f=position-spine;p=pivot.xyz+d*(spine-pivot.xyz+f*(.14+.86*e));p.y+=1.04*d*(1.-d)*t*t+1.08*d*(1.-e)*length(f);front=(c-.25)*1.78-t;}}}vec4 mv=modelViewMatrix*vec4(p,1.);gaze= -mv.xyz;N=normalMatrix*normal;tex=uv;height=p.y-(${B});gl_Position=projectionMatrix*mv;}`;const A=z.leaf;function Q(u,M,h){let N=x([[.016,B,.01],[-.106,-1.87,-.072],[.21,-.9,.062],[-.04,M-.49,-.022],[-.14,M+.09,0]]),m=[E(g(N,.069,.046),N.getPointAt(0),0,p=>N.getPointAt(p))],S=1.02;for(let[p,w,r]of[[.19,-1,.42],[.36,1,.45],[.505,-1,1.23],[.621,1,.61],[.683,-1,.56]]){let n=N.getPointAt(p),c=new we().setFromAxisAngle(_(0,1,0),-w*r),l=(K,R,ee)=>n.clone().add(_(K*w,R,ee).applyQuaternion(c)).toArray(),f=w<0,v=l(.34,f?.24:.3,-.045),Y=x([l(0,0,0),l(.14,.15,-.01),v]);m.push(E(g(Y,.032,.016),n,f?0:1));let W=x(f?[v,l(.65,.34,-.09),l(1.02,.31,-.02),l(1.29,.23,.04),l(1.52,.26,.08)]:[v,l(.63,.5,-.07),l(.96,.64,-.06),l(1.22,.7,.01),l(1.43,.84,.07)]),J=i(W,f?.228:.207,f?-1.04:.72,_(0,0,1).applyQuaternion(c)),j=_(...v);J.translate(-j.x,-j.y,-j.z).scale(S,S,S).translate(...v),m.push(E(J,j,f?0:1,K=>W.getPoint(K).lerp(j,1-S)))}for(let p=0;p<5;p++){let w=2*Math.PI*p/5+.17,r=(l,f)=>[Math.cos(w)*l*h,M+(f-.43*Math.sin(w)*l)*h,Math.sin(w)*l*h],n=1.03+.11*Math.sin(3*w),c=x([r(.035,-.21),r(.22,-.097),r(.62,.004),r(n,.27+.08*Math.cos(w))]);m.push(E(i(c,.126*h,.86,_(0,1,0),!0),_(0,M,0)))}let H=new q({side:O,uniforms:u,vertexShader:I,fragmentShader:A}),k=new ye(P(m),H);return k.o=(p,w)=>N.getPointAt(p,w),k}return{petals:b,stem:Q,veins:V}},(()=>{"use strict";const{Av:z,Au:Ee,ni:Ge,Ae:pe,F:q,ut:ye,Wi:Ie,Vt:O,or:he,St:ce,mt:de}=Rose3D,Xe=(te,ae,be)=>Math.min(be,Math.max(ae,te)),Z=te=>({value:te}),ue=(te,ae)=>te.value.set(ae[0]/255,ae[1]/255,ae[2]/255);window.crystalRose=te=>{const ae=te.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,preserveDrawingBuffer:!1,powerPreference:"high-performance"});if(!ae)throw Error("WebGL2 unavailable");const be=new z({canvas:te,context:ae,alpha:!0,premultipliedAlpha:!0,antialias:!1,preserveDrawingBuffer:!1});be.setClearColor(0,0);const we=new Ee,ge=new Ie,ie=new Ge(31.4,1,.12,60),fe=assembleRose(roseGlass),ne={time:Z(0),open:Z(.57),peak:Z(0),charge:Z(0),light:Z(1),capture:Z(!1),resolution:Z(new pe),pointer:Z(new q(-1,-1,0)),lamp:Z(new q),warmLamp:Z(new q),backplate:Z(null),maskPass:Z(!1),frontId:Z(null),behindDepth:Z(null),clipPlanes:Z(new pe(ie.near,ie.far)),mineral:Z(fe.veins()),pulse:Z(0),gather:Z(0),sweep:Z(0),ignite:Z(0),holdGlow:Z(0),backlight:Z(new q),breath:Z(new ye),birth:Z(6.5),stemProgress:Z(1),budScale:Z(1),dissolve:Z(0),grade:Z(.52),petalTint:Z(new q),refractionTint:Z(new q),edgeTint:Z(new q),goldStrength:Z(.83),clarity:Z(1.06),exposureLevel:Z(1)},Re=.837,U=.92,a=fe.petals(ne),X=fe.stem(ne,U,Re);a.rotation.order="XZY",a.rotation.y=.54,a.rotation.z=.142,a.children.filter(i=>i.isPoints).forEach(i=>a.remove(i)),ge.add(a,X),we.add(ge);const G=new O(1,1,{depthTexture:new he(1,1)}),s=new O(1,1,{minFilter:ce,magFilter:ce}),y=new q(0,-2.48,0),T=new q,F=new q,t=new q,b=new de({vertexShader:roseGlass.vertex,fragmentShader:"uniform float petalId; void main(){gl_FragColor=vec4(petalId/255.,0.,0.,1.);}",uniforms:ne}),V=`
      varying vec3 normalV,eye,local,fromCenter;
      varying vec2 coords;
      uniform float petalId;
      uniform sampler2D frontId;
      uniform vec3 petalTint,refractionTint,edgeTint,warmLamp;
      void main(){
        if(abs(texelFetch(frontId,ivec2(gl_FragCoord.xy),0).r*255.-petalId)<.5)discard;
        vec3 n=normalize(normalV), eyeDir=normalize(eye);
        float rim=pow(max(0.,1.-abs(dot(n,eyeDir))),2.);
        float edge=1.-smoothstep(.0,.04,min(min(coords.x,1.-coords.x),1.-coords.y));
        float r=dot(reflect(-eyeDir,n),warmLamp);
        vec3 c=(.04+.25*coords.y)*petalTint+(.32*rim+.065*max(r,0.))*refractionTint;
        c+=edgeTint*(.28*edge+.19*smoothstep(.87,1.,r));
        gl_FragColor=vec4(c,1.);
      }`,P=a.children.filter(i=>i.isMesh);for(const i of P)i.original=i.material,i.idPass=new de({vertexShader:roseGlass.vertex,fragmentShader:b.fragmentShader,uniforms:i.material.uniforms}),i.backPass=new de({vertexShader:roseGlass.vertex,fragmentShader:V,uniforms:i.material.uniforms});b.dispose();let C,B,_,x=0;function E(i,I,A=1){C=i,B=I,_=Math.min(2.35,Math.max(devicePixelRatio||1,1.25),Math.sqrt(3e6/(i*I)))*A;let Q=Math.max(2,Math.round(i*_)),u=Math.max(2,Math.round(I*_));if(x!==Q||te.height!==u){x=Q,be.setSize(Q,u,!1),ne.resolution.value.set(Q,u);const M=.56;for(const h of[s,G])h.setSize(Math.ceil(Q*M),Math.ceil(u*M))}ie.aspect=i/I,ie.updateProjectionMatrix()}function g(i,I=1){(C!==i.w||B!==i.h||i.quality!==I)&&(E(i.w,i.h,I),i.quality=I);const A=i.time,Q=i.yaw,u=Xe(.228+i.pitch,.035,1.27),M=i.look;ue(ne.petalTint,M.base),ue(ne.refractionTint,M.ice),ue(ne.edgeTint,M.gold),ne.goldStrength.value=M.rim/87,ne.clarity.value=M.clear/78,ne.exposureLevel.value=.56+M.exposure*.009;const h=A*.82;ne.breath.value.set(h,1,Math.cos(h),Math.pow(Math.max(0,Math.sin(h)),2));for(const p of["time","open","birth","stemProgress","budScale","holdGlow","peak","ignite","dissolve","sweep","pulse","charge"])ne[p].value=i[p];ne.light.value=.98+i.peak*.065,ne.gather.value=i.charge*.38,ne.pointer.value.set(i.mouseX,i.mouseY,i.hover);const N=.17*A+.65*i.dx;ne.lamp.value.set(.74*Math.cos(N),.63+.22*i.dy,.69*Math.sin(N)-.14).normalize();const m=.34*Math.sin(.31*A)+.68*i.dx-.43;ne.warmLamp.value.set(Math.cos(m),.47+.15*Math.cos(2*m)+.23*i.dy,-Math.sin(m)).normalize(),ne.backlight.value.set(-.65,.73,-.8).normalize(),ge.rotation.y=Q+.027*Math.sin(A*.32),a.scale.set(.94,.9,.94).multiplyScalar(Re*Math.max(.001,i.budScale)),a.visible=i.budScale>.001&&i.dissolve<.48,a.rotation.y=.54,a.rotation.x=.567+.013*Math.sin(.52*A),a.position.set(-.106,U+.012*Math.sin(A*.85),0);const S=i.distance/i.zoom,H=.05+Xe((i.zoom-1)/1.04,0,1)*1.65;ie.position.set(0,Math.sin(u)*S+H,Math.cos(u)*S),ie.lookAt(0,H,0),ie.updateMatrixWorld(),ie.projectionMatrix.elements[8]=ie.projectionMatrix.elements[9]=0,t.copy(y).project(ie);const k=i.zoom<=1?1:Math.max(0,1-(i.zoom-1)*1.62);if(ie.projectionMatrix.elements[9]=(t.y-1+2*i.baseY)*k+2*i.offsetY,ie.projectionMatrix.elements[8]=-2*i.offsetX,ie.projectionMatrixInverse.copy(ie.projectionMatrix).invert(),t.copy(y).project(ie),a.localToWorld(T.set(0,1.95,0)).project(ie),X.o(i.stemProgress,F),ge.localToWorld(F),F.project(ie),i.waterY=(1-t.y)*.5,i.cx=(T.x+1)*.5,i.cy=(1-T.y)*.5,i.tx=(F.x+1)*.5,i.ty=(1-F.y)*.5,a.visible){ne.frontId.value=null,ne.backplate.value=null,ne.behindDepth.value=null,ie.layers.set(1);for(const p of P)p.material=p.idPass;be.setRenderTarget(s),be.render(we,ie),ne.frontId.value=s.texture;for(const p of P)p.material=p.backPass;be.setRenderTarget(G),be.render(we,ie),ie.layers.set(0);for(const p of P)p.material=p.original}ne.backplate.value=G.texture,ne.behindDepth.value=G.depthTexture,be.setRenderTarget(null),be.render(we,ie)}return{paint:g}}})(),(()=>{"use strict";const{ni:z,Wi:Ee,F:Ge}=Rose3D,{abs:pe,sin:q,cos:ye,floor:Ie,sqrt:O,min:he,max:ce,pow:de,PI:Xe}=Math,Z=U=>U<0?0:U>1?1:U,ue=(U,a,X)=>(X=Z((X-U)/(a-U)),X*X*(3-2*X)),te=(U,a,X)=>U+(a-U)*X,ae=(U,a)=>1/(1+U/a*(U/a)),be=(U,a,X)=>new Ge(U,a,X),we=()=>new Ge,ge=U=>U>183?183+(U-183)/(1+(U-183)*.0125):U;function ie(U,a){const X=U.geometry.attributes,G=a?X.position.count:X.position.count/2,s=Math.round(O(G))-1;let y,T;function F(b){if(a)return U.geometry.index.array;const V=[];for(let P=0;P<s;P+=b)for(let C=0;C<s;C+=b){const B=P*(s+1)+C,_=B+b,x=B+b*(s+1),E=x+b;V.push(B,_,x,x,_,E)}return new Uint16Array(V)}y=F(1),T=F(3);const t=U.material.uniforms.blade?.value;return{mesh:U,isStem:a,count:G,grid:s,full:y,coarse:T,blade:t,data:new Float32Array(G*8),pos:X.position.array,n:X.normal.array,uv:X.uv.array,bud:X.bud?.array,bnormal:X.budN?.array,spine:X.spine?.array,pivot:X.pivot?.array}}function fe(U,a,X,G,s,y){const{isStem:T,count:F,grid:t,data:b,pos:V,n:P,uv:C,bud:B,bnormal:_,spine:x,pivot:E,blade:g}=U,i=U.mesh.modelViewMatrix.multiplyMatrices(X.matrixWorldInverse,U.mesh.matrixWorld),I=i.elements,A=U.mesh.normalMatrix.getNormalMatrix(i).elements,Q=X.projectionMatrix.elements,u=Q[0]*G*.5,M=-Q[5]*s*.5,h=(1-Q[8])*G*.5,N=(1+Q[9])*s*.5,m=y&&!T,S=m?3:1,H=a.stemProgress,k=a.birth,p=a.budScale,w=a.open,r=T?0:.038+.165*g.x+.018*g.y;let n=1;for(let c=0;c<F&&(m&&c%(t+1)===0&&c>0&&(c+=(t+1)*2),!(c>=F));c+=S){const l=c*3,f=c*2,v=c*8,Y=C[f],W=C[f+1];let J=V[l],j=V[l+1],K=V[l+2],R=P[l],ee=P[l+1],re=P[l+2];if(!T)c%(t+1)===0&&(n=ue(r+.027*W,.745+.052*g.x,w)*(1-.075*g.x)),J=te(B[l],J,n),j=te(B[l+1],j,n),K=te(B[l+2],K,n),j+=.13*n*(1-n)*W+.017*W*W*q(a.time*.57+g.y*4)*n,R=te(_[l],R,n),ee=te(_[l+1],ee,n),re=te(_[l+2],re,n);else if(k<3.84){let oe=1,D=1;if(Y>5.5)oe=D=p;else if(Y>1.5&&Y<3.5)D=ue(0,.042,H-W+.052*ue(2.88,3.13,k));else{const xe=E[c*4+3],ve=(k-1.95-.28*xe)/(1.07+.12*xe);oe=Y>3.5?ue(0,.23,ve):ue(.23,.92,ve),D=Y>3.5?oe:oe*(.14+.86*ue(.26+.17*W,.76+.24*W,ve))}J=E[c*4]*(1-oe)+x[l]*(oe-D)+J*D,j=E[c*4+1]*(1-oe)+x[l+1]*(oe-D)+j*D,K=E[c*4+2]*(1-oe)+x[l+2]*(oe-D)+K*D}const $=-1/(I[2]*J+I[6]*j+I[10]*K+I[14]);b[v]=h+(I[0]*J+I[4]*j+I[8]*K+I[12])*u*$,b[v+1]=N+(I[1]*J+I[5]*j+I[9]*K+I[13])*M*$,b[v+2]=$,b[v+3]=A[0]*R+A[3]*ee+A[6]*re,b[v+4]=A[1]*R+A[4]*ee+A[7]*re,b[v+5]=A[2]*R+A[5]*ee+A[8]*re,b[v+6]=Y,b[v+7]=W,m&&c%(t+1)===t&&(c-=2)}}function ne(U,a,X,G,s,y){const{zbuf:T,face:F,attrs:t}=X,b=G?U.coarse:U.full,V=b.length,P=U.data;for(let C=0;C<V;C+=3){const B=b[C]*8,_=b[C+1]*8,x=b[C+2]*8,E=P[B],g=P[B+1],i=P[_],I=P[_+1],A=P[x],Q=P[x+1],u=ce(0,Math.ceil(he(E,i,A))),M=he(s-1,Ie(ce(E,i,A))),h=ce(0,Math.ceil(he(g,I,Q))),N=he(y-1,Ie(ce(g,I,Q)));if(M<u||N<h)continue;const m=i-E,S=A-E,H=I-g,k=Q-g,p=m*k-H*S;if(pe(p)<.001)continue;const w=k/p,r=-S/p,n=-H/p,c=m/p,l=P[B+2],f=P[_+2]-l,v=P[x+2]-l;let Y=(u-E)*w+(h-g)*r,W=(u-E)*n+(h-g)*c;for(let J=h;J<=N;J++,Y+=r,W+=c){let j=Y,K=W,R=J*s+u;for(let ee=u;ee<=M;ee++,R++,j+=w,K+=n){if(j<-1e-5||K<-1e-5||j+K>1.00001)continue;const re=l+f*j+v*K;if(re<=T[R])continue;T[R]=re,F[R]=a;const $=R*5,oe=1-j-K;for(let D=0;D<5;D++)t[$+D]=P[B+3+D]*oe+P[_+3+D]*j+P[x+3+D]*K}}}}function Re(U,a,X,G,s,y,T,F,t,b){const{attrs:V,face:P}=U,{look:C,time:B}=G,{base:_,ice:x,gold:E}=C,g=C.rim/47,i=C.clear/78,I=(.56+C.exposure*.009)*(.98+G.peak*.055),A=q(.36*B)*.08+.32*G.dx,Q=G.zoom*14.55/G.distance,u=1/(Q*y),M=1/255,h=(.5+G.offsetX)*s;let N=0;for(let m=F;m<y;m++)for(let S=T;S<s;S++,N++){const H=s*m+S,k=P[H];if(!k)continue;const p=X[k-1],w=H*5;let r=V[w],n=V[w+1],c=V[w+2];const l=V[w+3],f=V[w+4],v=2*l-1,Y=1/O(r*r+n*n+c*c+1e-6);r*=Y,n*=Y,c*=Y;const W=(h-S)*.53/y,J=(m-.5*y)*.53/y;let j=c+W*r+J*n;j<0&&(r=-r,n=-n,c=-c,j=-j),j=he(1,j);const K=2*r*j-W,R=2*n*j-J,ee=2*c*j-1;let re,$,oe,D=0;if(k===1){if(G.dissolve>.18+.5*Z((m/y-.405)*2.63)+(S*439^m*223)%49*.001)continue;const Ce=l<1.5||l>5.5;let ze=ae(.56*R+.58*ee+.22,.125);if(Ce){const Ae=pe(v-(l>5.5?12:0)),Be=7.4*(f-(.21*Ae+.047*Ae*Ae)*q(2.8*f+.13))+.17*q(8*f)+.19*Math.sign(v),Me=ae(Ae,.026+18*u),ke=ae(Be-Math.round(Be),.035+10*u)*(1-Ae),Pe=ae(Ae-1,.026+17*u);re=.19+.11*R+.12*ze,$=.068+.09*(1-j)+.16*ze+.15*ke+.21*Me+.25*Pe,oe=(.26*Pe+.19*Me+.028*ke)*(.6+.4*r)*g,D=10+35*Me+52*Pe,oe+=g*(.13*ze+.21*ke+.08*ae(R+.6,.12)),$+=.11*ae(K+.2,.15),re+=.07*q(12*f+n*4)}else{const Ae=q(31.416*l+6*f+R*4);ze+=.65*ae(R+.12,.2),re=.17+.11*R,$=.21+.2*ze+.25*(1-j)+.11*Ae,oe=(.39*ae(.66*K-.41*R+.5*ee-.37,.16)+.13*Ae+.09)*g,D=21}}else{const Ce=p.blade.x,ze=p.blade.y;if(G.dissolve>.025+.31*(1-f)+.06*((S*439^m*223)%101)/101)continue;const Ae=ue(0,.89,f),Be=he(1-f,(1-pe(v))*.58),Me=ae(Be,.007+1.88*u),ke=ae(Be,.046),Pe=v+.07*q(4.6*f+ze*5+v*2.2)+.09*q(3.1*v)*f,Fe=((((f*.71+.135-.09*ze)*1024|0)&1023)*1024+(((Pe*.337+.5+ze*.099)*1024|0)&1023))*4,We=t[Fe]*M+.63*t[Fe+1]*M+1.65*t[Fe+2]*M,je=1-j,at=Z((S/s-G.cx)*s/y/Q*1.5+.42*r+.17*n+.33+A),$e=.4+.25*R+.23*q(7*v+6*ze+B*.29),rt=-.4*K+.805*R+.45*ee-.51,Je=.88*K+.13*R-.45*ee+.19,et=ae(rt,.024)+.43*ae(rt-.064,.01)+.63*ae(Je,.028)+.21*ae(Je+.058,.012),He=de(Z(-.53*r+.39*n+.74*c),7),lt=q(5.1*K+3.1*f+ze*3+.4*B)+.68*ye(6*Pe-3.7*R-B*.22),Ve=ae(lt,.046+3*u),it=ae(q(13*Pe+2*f*f+ze*3.7),.109),tt=1-ue(Ce-.05,Ce+.2,G.holdGlow*1.23),Ye=(.35+.65*Ae)*(.83+.16*q(7*r+5*n+ze)),Ze=.41+.59*j;re=(.28+.069*$e+.11*Ce+.096*He+.13*i*ke)*Ye,$=(.016+.165*He+.078*j+.14*Ce*Ce+.15*je*je+.19*Ve+.08*it+.22*et+.22*We*i)*Ye,$+=.04*Ae*(Me+ke)+(.06+.19*Ce)*Ae*Ce+.24*(1-tt)+.15*G.charge+.16*G.ignite,$+=.12*ue(.85,1,f)*(.47+Ce)*(.55+.22*$e);const Ke=Z(.49+.6*(S-s*.49)*5/y/Q+.29*r+.12*n+A),Qe=Ke*Ke,ot=ae(R+.72,.052)*.31+.48*ae(.85*K+.42*R-.64,.038),st=.54+.46*ye(7*f+ze*4+B*.41+v*2),Oe=.29*ot+.11*He+.2*ke+1.23*Me+.055*$e,ct=.72*Qe*Oe+.59*at*st*(.14*ot+.42*Me+.18*ke);oe=g*(.054*We+1.32*ct+.31*Me+.054*ke)*Ae,$*=.99-.49*Z(g*(Qe*1.8+at*.73)),re*=1-.21*Z(Qe*1.95*g),D=5+(.24*et+.076*We+.13*Ve+.26*Me+.052*ke+.028*je*je+.04*Ce*Ce)*255*Ye,re*=.88+.28*Ze}const xe=_[0]*re+x[0]*$+E[0]*oe+D,ve=_[1]*re+x[1]*$+E[1]*oe*(k===1?1:.8)+D,Se=_[2]*re+x[2]*$+E[2]*oe*(k===1?1:.61)+D,Le=H*4;a[Le]=ge(xe*I),a[Le+1]=ge(ve*I),a[Le+2]=ge(Se*I),a[Le+3]=255}}window.portableRose=U=>{const a=U.getContext("2d",{willReadFrequently:!0}),X=assembleRose(roseGlass),G=X.petals({}),s=X.stem({},.92,.837),y=G.children.filter(i=>i.isMesh),T=[ie(s,!0),...y.map(i=>ie(i,!1))],F=new Ee,t=new z(31.4,1,.12,60);F.add(G,s);const b=X.veins().image.getContext("2d").getImageData(0,0,1024,1024).data,V=we(),P=we(),C=be(0,-2.48,0),B=we();let _,x="",E;function g(i,I=1){const A=I<.93,Q=he(A?1.1:2.15,(A?495:1330)/i.h,O((A?42e4:26e5)/(i.w*i.h))),u=ce(2,Math.round(i.h*Q)),M=ce(2,Math.round(i.w*Q));(!_||M!==U.width||u!==U.height)&&(U.width=M,U.height=u,E=a.createImageData(M,u),_={zbuf:new Float32Array(M*u),face:new Uint8Array(M*u),attrs:new Float32Array(M*u*5)},x="");const h=[M,u,i.open,i.yaw,i.pitch,i.zoom,i.distance,i.offsetX,i.offsetY,i.baseY,i.birth].join(",");if(x!==h){x=h;const N=he(1.27,ce(.035,.228+i.pitch)),m=i.distance/i.zoom,S=.05+Z((i.zoom-1)/1.04)*1.65;t.aspect=i.w/i.h,t.updateProjectionMatrix(),t.position.set(0,q(N)*m+S,ye(N)*m),t.lookAt(0,S,0),t.updateMatrixWorld(),B.copy(C).project(t);const H=i.zoom<=1?1:ce(0,1-(i.zoom-1)*1.62);t.projectionMatrix.elements[9]=(B.y-1+2*i.baseY)*H+2*i.offsetY,t.projectionMatrix.elements[8]=-2*i.offsetX,G.rotation.order="XZY",G.rotation.set(.567,.54,.142,"XZY"),G.scale.set(.94,.9,.94).multiplyScalar(.837*ce(.001,i.budScale)),G.position.set(-.106,.92,0),F.rotation.y=i.yaw,F.updateMatrixWorld(!0),B.copy(C).project(t),G.localToWorld(V.set(0,1.95,0)).project(t),s.o(i.stemProgress,P),F.localToWorld(P),P.project(t),i.waterY=(1-B.y)*.5,i.cx=(V.x+1)*.5,i.cy=(1-V.y)*.5,i.tx=(P.x+1)*.5,i.ty=(1-P.y)*.5,_.zbuf.fill(0),_.face.fill(0);for(let k=0;k<T.length;k++){if(k&&i.budScale<.001)continue;const p=T[k];fe(p,i,t,M,u,A),ne(p,k+1,_,A,M,u)}}E.data.fill(0),Re(_,E.data,T,i,M,u,0,0,b,A),a.putImageData(E,0,0)}return{paint:g,software:!0}}})(),(()=>{"use strict";const z=Math.PI,Ee=2*z,Ge=Math.abs,pe=Math.cos,q=Math.sin,ye=a=>Math.max(0,Math.min(1,a)),Ie=a=>a-Math.floor(a),O=(a,X)=>"rgba("+a.map(Math.round).join(",")+","+ye(X)+")",he=[248,252,255],ce=[255,211,158],de=[159,210,255];let Xe=8933202;const Z=()=>(Xe=Math.imul(16807,Xe)>>>0)/4294967296,ue=Array.from({length:980},()=>Array.from({length:8},Z));function te(a,X,G,s,y,T,F){if(s<.01||y<.01||F<.002)return;a.save(),a.translate(X,G),a.scale(s,y);const t=a.createRadialGradient(0,0,0,0,0,1);t.addColorStop(0,O(T,F)),t.addColorStop(.29,O(T,F*.52)),t.addColorStop(.61,O(T,F*.155)),t.addColorStop(1,O(T,0)),a.fillStyle=t,a.fillRect(-1,-1,2,2),a.restore()}function ae(a,X,G,s,y,T,F=0){T<.01||(a.save(),a.translate(X,G),a.rotate(F),te(a,0,0,s*3.75,s*3.75,y,T*.53),a.fillStyle=O(y,T),a.beginPath(),a.moveTo(0,-s*1.3),a.quadraticCurveTo(s*.065,-s*.064,s,0),a.quadraticCurveTo(s*.065,s*.064,0,s*1.3),a.quadraticCurveTo(-s*.065,s*.064,-s,0),a.quadraticCurveTo(-s*.065,-s*.064,0,-s*1.3),a.fill(),a.fillStyle=O(he,T),a.beginPath(),a.arc(0,0,s*.118,0,Ee),a.fill(),a.restore())}const be=a=>{const X=document.createElement("canvas");X.width=X.height=48;const G=X.getContext("2d"),s=G.createRadialGradient(24,24,0,24,24,24);return s.addColorStop(0,O(he,1)),s.addColorStop(.12,O(a,.95)),s.addColorStop(.26,O(a,.38)),s.addColorStop(.5,O(a,.08)),s.addColorStop(1,O(a,0)),G.fillStyle=s,G.fillRect(0,0,48,48),X};function we(a,X,G,s,y,T){T<.03||(a.globalAlpha=ye(T),a.drawImage(X,G-y,s-y,y*2,y*2),a.globalAlpha=1)}const ge=be([124,196,255]),ie=be([255,195,119]);function fe(a,X,G,s,y,T,F,t){if(s<1||F<.012)return;a.save(),a.translate(X,G),a.beginPath();const b=Math.max(50,Math.ceil(s*1.4));for(let V=0;V<=b;V++){const P=V*Ee/b,C=.45*q(P*13+T*1.45)+.3*pe(P*15-1.28*T)+.35*q(27*P-T*1.3),B=pe(P)*(s+C*1.7),_=q(P)*(s*y+C*.48);V?a.lineTo(B,_):a.moveTo(B,_)}a.closePath(),a.lineWidth=4,a.strokeStyle=O(t,F*.078),a.stroke(),a.lineWidth=1.05,a.strokeStyle=O(t,.32*F),a.stroke(),a.lineWidth=.78;for(let V=0;V<13;V++){const[P,C,B,_,x,E]=ue[V+32];a.beginPath();const g=P*Ee+T*(.011+.05*C);a.ellipse(0,(E-.5)*4,s*(.987+B*.04),s*y,0,g,g+.03+.41*_),a.strokeStyle=O(V%4?t:he,F*(.25+.65*x)*(.6+.39*q(T*P+C*24))),a.stroke()}a.restore()}function ne(a,X,G,s,y,T,F){a.save(),a.translate(X,G);for(let t=0;t<170;t++){const[b,V,P,C,B,_,x]=ue[t+110],E=V*V,g=(b-.5)*(.08+E*.42)*s,i=E*s*.23,I=ye(.4+q(P*80+y*(.6+_))*.55)*(.17+.26*x)*(1-E)*T;a.fillStyle=O(t%4?F:ce,I),a.fillRect(g+2*q(C*13+y),i,1+9*B*x,.4+_*1.1)}a.restore()}function Re(a,X,G,s,y,T){const F=-.29+.016*q(T*.3),t=X.look.stars/55*(.84+X.charge*.32)*X.budScale;if(t<.01)return;a.save(),a.translate(G,s),a.rotate(F),a.scale(y,y);const b=(C,B)=>[Math.cos(C)*(.97+.009*B),Math.sin(C)*(.322+.016*B)+.0025*pe(5*C+B+T*.2)];for(let C=-1;C<=1;C++){a.beginPath();for(let _=0;_<=240;_++){const x=_*Ee/240,[E,g]=b(x,C);_?a.lineTo(E,g):a.moveTo(E,g)}const B=a.createLinearGradient(-1,0,1,.05);B.addColorStop(0,O(ce,t*(C?.16:.64))),B.addColorStop(.34,O(de,t*.04)),B.addColorStop(.72,O(de,t*.09)),B.addColorStop(1,O(ce,t*(C?.15:.63))),a.strokeStyle=B,a.lineWidth=(C?.47:.86)/y,a.stroke()}a.restore();const V=pe(F),P=q(F);for(let C=0;C<528;C++){const[B,_,x,E,g,i,I,A]=ue[C],Q=B*Ee+T*(.017+.038*x),[u,M]=b(Q,(_-.5)*3),h=.45+Math.pow(i,4)*1.55,N=(g-.5)*.13*E*E,m=(I-.5)*.16*E*E,S=G+y*(V*(u+N)-P*(M+m)),H=s+y*(P*(u+N)+V*(M+m)),k=(.42+.38*q(T*(.72+E)+g*37))*t*(.36+.66*Ge(u));A>.93?we(a,_>.7?ge:ie,S,H,3+4*i,k*1.3):(a.fillStyle=O(_>.6?de:ce,k),a.fillRect(S,H,h,h))}for(const C of[.26-.035*T,z+.18-.035*T]){const[B,_]=b(C,0);ae(a,G+y*(V*B-P*_),s+y*(P*B+V*_),6+y*.012,ce,t*1.08,-.18)}}function U(a,X,G,s,y){const T=(s+1.7)%14;if(T>1.45)return;const F=T/1.45,t=Math.floor((s+1.7)/14),b=Math.min(X*.32,G*.47),V=X*(t%2?.95:.41)-b*F,P=G*(t%2?.135:.012)+F*b*.53,C=Math.sin(Math.PI*F)**1.4*y,B=a.createLinearGradient(V,P,V+b*.41,P-b*.212);B.addColorStop(0,O(he,C*.92)),B.addColorStop(.32,O(de,C*.38)),B.addColorStop(1,O(de,0)),a.strokeStyle=B,a.lineWidth=1.2,a.beginPath(),a.moveTo(V,P),a.lineTo(V+b*.41,P-b*.212),a.stroke(),we(a,ge,V,P,9,C)}window.atmosphere=(a,X,G)=>{const s=a.getContext("2d"),y=X.getContext("2d"),T=document.createElement("canvas"),F=T.getContext("2d"),t=[],b=[];function V(x,E,g){t.push({x,y:E,t:g}),t.length>8&&t.shift()}function P(x,E,g,i=1){b.push({x,y:E,t:g,n:i}),b.length>5&&b.shift()}function C(x){const E=Math.min(devicePixelRatio||1,1.55,Math.sqrt(32e5/(x.w*x.h)));for(const g of[X,a])g.width=Math.ceil(x.w*E),g.height=Math.ceil(x.h*E),g.getContext("2d").setTransform(E,0,0,E,0,0)}function B(x){const E=G,g=E.width,i=E.height;if(!g||!i||x.waterY>1.04||x.waterY<.36||!x.look.lake)return;const I=Math.round(Math.min(1,x.h*.52/x.w)*g),A=Math.max(1,Math.floor(i*.31));(I!==T.width||A!==T.height)&&(T.width=I,T.height=A),F.clearRect(0,0,I,A),F.drawImage(E,(.5+x.offsetX)*g-I*.5,i*x.waterY-A,I,A,0,0,I,A)}function _(x){const{w:E,h:g,look:i}=x,I=x.time;s.clearRect(0,0,E,g),y.clearRect(0,0,E,g);const A=(.5+x.offsetX)*E,Q=x.waterY*g,u=14.6*g/x.distance*x.zoom,M=x.cx*E,h=x.cy*g,N=i.stars/55,m=i.glow/50,S=i.lake/55,H=i.mist/45,k=x.horizon||.65,p=i.ice;N<1&&(s.fillStyle=O([0,3,14],(1-N)*.78),s.fillRect(0,0,E,g));const w=s.createLinearGradient(0,0,0,g);w.addColorStop(0,"#03071b16"),w.addColorStop(.4,"#080d2900"),w.addColorStop(.62,O(i.base,.044*H)),w.addColorStop(.75,"#020b2100"),w.addColorStop(1,"#01071930"),s.fillStyle=w,s.fillRect(0,0,E,g),s.globalCompositeOperation="lighter",te(s,A,Q-.245*u,.37*u,.42*u,i.base,.12*m),te(s,M,h+.032*u,.41*u,.29*u,i.base,(.28+.1*x.peak)*m*x.budScale),te(s,M,h,.32*u,.26*u,p,.18*m*x.budScale),te(s,A,g*k,.6*g,g*.096,p,.09*H),te(s,A,g*k,.24*g,g*.045,ce,.05*H);for(let n=0;n<210;n++){const[c,l,f,v,Y,W]=ue[n+52],J=.48+.5*q(18*c+I*(.25+Y)),j=E*c+x.dx*8*v,K=g*(.018+(k-.01)*l)+x.dy*9*f;W>.969?ae(s,j,K,3+5*f,f>.47?de:ce,N*(.29+J*.55),-.13):W>.73?we(s,f>.64?ie:ge,j,K,3+v*5,J*N*.71):(s.fillStyle=O(he,J*N*.82),s.fillRect(j,K,.7+Y,.7+Y))}if(U(s,E,g,I,N),x.budScale>.1&&(s.globalAlpha=x.budScale,Re(s,x,A-.012*u,h+.116*u,Math.min(E*.485,.36*u),I),s.globalAlpha=1),s.globalCompositeOperation="source-over",Q<g+12&&S>.001){const n=Math.min(E,g*.52),c=Math.min(.4*g,E*.66);s.save(),s.globalCompositeOperation="lighter",te(s,A,Q,.34*g,.052*g,p,.23*S),te(s,A,Q+.055*g,.11*g,.26*g,i.base,.21*S);for(let l=0;l<g*.245&&l+Q<g;l+=2){const f=l/g,v=T.height/.31/g,Y=(q(l*.37-1.5*I)*.43+q(l*1.64+I*.83)*.47+pe(l*.052-I*2.7))*(1.25+45*f);s.globalAlpha=ye((.57-2.29*f)*(.8+.25*pe(32*l+I))*S),s.drawImage(T,0,T.height-(l+2)*v,T.width,2*v,A-n*.5+Y,Q+l,n,2.12)}s.globalAlpha=1,ne(s,A,Q,g,I,S,p);for(let l=0;l<5;l++){const f=Ie(.046*I+l*.2);fe(s,A,Q,c*(.066+f*.94),.174,I+l,S*.86*q(f*z)**.72,l%2?p:de)}fe(s,A,Q,c*(.17+.015*q(I)),.17,I,1.04*S,ce),te(s,A,Q,.143*g,.025*g,p,.47*S),te(s,A,Q,g*.092,g*.008,he,.52*S),s.restore()}for(let n=t.length-1;n>=0;n--){const c=t[n],l=ye((I-c.t)/2.6);if(l>=1){t.splice(n,1);continue}fe(y,c.x,c.y,g*(.004+.163*l**.72),.193,I,1.72*(1-l),ce),l>.16&&fe(y,c.x,c.y,g*.142*(l-.16)**.75,.194,I,1.22*(1-l),p)}for(let n=0;n<148;n++){const[c,l,f,v,Y,W,J]=ue[n+510],j=Ie(c+.023*I*(.36+f)),K=A+(W-.5)*u*(.22+1.04*v)+11*q(I*.42+Y*32)+x.dx*(f-.5)*17,R=Q-(j*.81-.09)*u,ee=(.44+.52*q(28*Y+I*(.71+l)))*q(z*j)*N;n<17?we(y,n%2?ie:ge,K,R,5+20*v,ee*.29):we(y,l>.48?ge:ie,K,R,2.1+6*f,ee*.94)}Q<g+10&&(te(y,A,Q,g*.068,g*.025,ce,.47*S),te(y,A,Q,g*.035,g*.028,p,.71*S),te(y,A,Q,g*.08,g*.003,he,.86*S),ae(y,A,Q,8,ce,.92*S));const r=x.budScale;if(r>.03){te(y,M,h,.165*u*r,.145*u*r,p,r*m*(.115+.04*q(I*.89)+.23*x.peak+.48*x.charge)),te(y,M,h,.052*u*r,.05*u*r,ce,r*m*(.12+.05*q(I*.93)+.28*x.peak));for(let n=0;n<7;n++){const[c,l,f,v]=ue[35+n],Y=.12+.08*x.open,W=M+u*r*(c-.5)*Y*1.84,J=h+u*r*((v-.45)*Y+.09),j=Math.max(0,q(I*.94+12*l))**7;ae(y,W,J,3+4*f,n%2?ce:he,j*r*m*.88,-.19)}}if(x.birth<3.9){const n=1-ye((x.birth-2.89)/1.01),c=x.tx*E,l=x.ty*g;ae(y,c,l,16,p,n),te(y,c,l,u*.095,u*.095,i.base,n*.83);for(let f=0;f<95;f++){const[v,Y,W,J]=ue[224+f],j=Ie(v+I*(.48+Y));we(y,Y>.6?ie:ge,c+q(W*Ee+3*j)*u*.046*j,l+.13*u*j*W,2+6*J,(1-j)*n)}}for(let n=b.length-1;n>=0;n--){const c=b[n],l=(I-c.t)/(c.n>1?2.1:1.24);if(l>1){b.splice(n,1);continue}const f=(.02+.115*l**.63)*u*c.n;te(y,c.x,c.y,f*.96,f*.92,p,.29*(1-l)**2);for(let v=0;v<Math.floor(c.n*52);v++){const[Y,W,J,j,K]=ue[v+95],R=f*(.23+.83*J);we(y,j>.55?ge:ie,c.x+R*pe(Y*Ee),c.y+R*q(Y*Ee)+.047*l*l*u,2+9*K,ye(1-l)*(.74+.28*W))}}}return{draw:_,resize:C,reflect:B,ripple:V,sparkle:P}}})(),(()=>{"use strict";const z=e=>document.getElementById(e),Ee=z("stage"),Ge=z("artwork"),pe=z("bloom");let q=z("glass");const ye=matchMedia("(prefers-reduced-motion: reduce)"),Ie=matchMedia("(pointer: coarse)").matches||navigator.maxTouchPoints>0;Ie&&(z("zoomHint").textContent="\u53CC\u51FB\u63A8\u8FD1");const O=(e,o=0,d=1)=>Math.min(d,Math.max(o,e)),he=(e,o,d)=>e+(o-e)*d,ce=e=>(e=O(e),e*e*(3-2*e)),de=(e,o,d)=>ce((d-e)/(o-e)),Xe=Math.PI*2,Z=.604,ue=-.13,te=e=>"#"+e.map(o=>Math.round(o).toString(16).padStart(2,"0")).join(""),ae=e=>e.replace("#","").match(/../g).map(o=>parseInt(o,16)),be=(e,o,d,L,le=42,se=79,me=53,Te=49,De=55,Ne=45,qe=55)=>({name:e,base:ae(o),ice:ae(d),gold:ae(L),rim:le,clear:se,exposure:me,glow:Te,stars:De,mist:Ne,lake:qe}),we=[be("\u661F\u6CB3\u51B0\u84DD","2063e6","69d6ff","ffc79c"),be("\u7D2B\u6676\u5E7B\u68A6","7943ef","d4a3ff","ffd0ab",43,76,51),be("\u7C89\u6676\u8537\u8587","f264a1","ffbddb","ffe1bb",44,78,48),be("\u7EEF\u7EA2\u4E4B\u5FC3","d00e3e","ff5866","ffc38f",48,76,47),be("\u7425\u73C0\u661F\u8FB0","e87918","ffcf67","fff3c4",51,81,44),be("\u7FE1\u7FE0\u79D8\u5883","00ac8a","6bf5df","ffe4af",46,71,47),be("\u6708\u5149\u6D41\u94F6","adc5ee","d7fbff","e1e7ff",24,85,44),be("\u661F\u6CB3\u84DD\u91D1","212bc6","689bff","ffd383",89,77,54)],ge={base:"\u82B1\u74E3",ice:"\u6298\u5C04",gold:"\u8FB9\u7F18"},ie={rim:"\u8FB9\u7F18\u5149",clear:"\u901A\u900F\u5EA6",glow:"\u8F89\u5149",exposure:"\u66DD\u5149",stars:"\u661F\u6CB3\u4EAE\u5EA6",mist:"\u6E56\u9762\u8584\u96FE",lake:"\u6C34\u6CE2\u5F3A\u5EA6"},fe=Object.keys(ge),ne=Object.keys(ie),Re=fe.concat(ne),U="rose.nocturne.v1";function a(e){return fe.map(o=>te(e[o]).slice(1)).join("")+"-"+ne.map(o=>Math.round(e[o]).toString(16).padStart(2,"0")).join("")}function X(e){if(!e||e.length>1200)return null;try{let o={name:"\u81EA\u5B9A\u4E49"};if(/^[a-f0-9]{18}-[a-f0-9]{14}$/i.test(e))fe.forEach((d,L)=>o[d]=ae(e.slice(L*6,L*6+6))),ne.forEach((d,L)=>o[d]=O(parseInt(e.slice(19+L*2,21+L*2),16),0,100));else{const d=JSON.parse(atob(e.replaceAll("-","+").replaceAll("_","/"))),L=[d.petalTint,d.refractionTint,d.edgeTint],le=[d.goldStrength,d.clarity,d.glowLevel,d.exposureLevel,d.galaxyLevel,d.mistLevel,d.floorLevel];if(!L.every(se=>/^#[a-f0-9]{6}$/i.test(se))||!le.every(Number.isFinite))return null;fe.forEach((se,me)=>o[se]=ae(L[me])),ne.forEach((se,me)=>o[se]=O(Math.round(le[me]),0,100))}return we.find(d=>a(d)===a(o))||o}catch{return null}}let G=null;try{G=X(localStorage.getItem(U))}catch{}let y=X(new URLSearchParams(location.search).get("look"))||G||we[0],T=null,F=atmosphere(z("heavens"),z("lights"),q);const t={w:innerWidth,h:innerHeight,time:0,open:Z,birth:6.5,stemProgress:1,budScale:1,sweep:1,pulse:1,holdGlow:0,ignite:0,dissolve:0,charge:0,peak:0,mouseX:0,mouseY:0,hover:0,dx:0,dy:0,look:y,zoom:1,yaw:ue,pitch:0,distance:14.55,baseY:.78,waterY:.78,offsetX:0,offsetY:0,cx:.5,cy:.25,tx:.5,ty:.45},b={zoom:1,yaw:ue,pitch:0,offsetX:0,offsetY:0,dx:0,dy:0,hover:0,distance:14.55};let V=null,P=!1,C=!0,B=!1,_=!1,x=0,E=0,g=-1e3,i=-1e3,I=!1,A="idle",Q=0,u=0,M=0,h=!1,N;const m=(e,o=2100)=>{clearTimeout(N),z("toast").textContent=e,z("toast").classList.add("show"),N=setTimeout(()=>z("toast").classList.remove("show"),o)};function S(e,o,d){e.setAttribute("aria-label",o),e.dataset.tip=o,d!==void 0&&e.setAttribute("aria-pressed",String(d))}document.querySelectorAll(".tools .icon,#tune").forEach(e=>S(e,e.getAttribute("aria-label")));const H=matchMedia("(max-aspect-ratio: 1/1), (max-width:680px) and (min-height:571px)");function k(e=!1){const o=Ee.clientWidth,d=Ee.clientHeight;e&&(t.w=o,t.h=d,F.resize(t));const L=!z("studio").hidden,le=H.matches;t.portrait=le,z("zoomHint").textContent=Ie||le?"\u53CC\u51FB\u63A8\u8FD1":"\u6EDA\u8F6E\u7F29\u653E";let se=14.88;le?(t.baseY=Math.min(.746,1-(document.querySelector("footer").offsetHeight+Math.max(46,d*.084))/d),se=Math.max(14.75,9.72*d/o,10.04/(t.baseY-.168))):t.baseY=d<550?.79:.78,b.offsetX=L&&!le?-Math.min(.244,(z("studio").offsetWidth+24)/(2*o)):0,b.offsetY=L&&le?-.203:0,b.distance=se*(L&&le?1.24:1),(e||P||ye.matches)&&(t.offsetX=b.offsetX,t.offsetY=b.offsetY,t.distance=b.distance);const me=le?Math.min(.632,t.baseY-.114)+(L?-.187:0):.647;t.horizon=me;const Te=d*me/.682,De=z("lake");De.style.height=Math.round(Te)+"px",De.style.width=Math.round(Math.max(o,Te*(le?1.14:1.5)))+"px",C=!0}const p=[],w={};let r=!1,n;for(const e of we){const o=document.createElement("button");o.type="button",o.className="chip",S(o,e.name,!1),o.append(document.createElement("span")),o.style.setProperty("--stone",te(e.base)),o.style.setProperty("--edge",te(e.ice)),o.style.setProperty("--shadow",te(e.base.map(d=>d*.39))),o.style.setProperty("--fog",te(e.base)+"42"),o.onclick=()=>{l(e),t.portrait&&m(e.name,1250)},z("swatches").append(o),p.push(o)}for(const e of Re){const o=e in ge,d=document.createElement("label"),L=document.createElement("input");d.append(ge[e]||ie[e]),L.type=o?"color":"range",L.setAttribute("aria-label",ge[e]||ie[e]),w[e]=L,o?(d.prepend(L),z("colors").append(d)):(d.className="slider",L.min=0,L.max=100,L.step=1,d.append(L,document.createElement("output")),z(["stars","lake","mist"].includes(e)?"environment":"controls").append(d)),L.oninput=()=>{r=!0,clearTimeout(n),n=setTimeout(()=>{r=!1,C=!0},200);const le=o?ae(L.value):Number(L.value);l({...y,[e]:le,name:"\u81EA\u5B9A\u4E49"},!0)}}function c(){const e=a(y);z("mine").hidden=!G,z("currentName").textContent=y.name,p.forEach((o,d)=>o.setAttribute("aria-pressed",String(a(we[d])===e)));for(const o of Re){const d=w[o];o in ge?d.value=te(y[o]):(d.value=y[o],d.nextElementSibling.value=y[o],d.style.setProperty("--level",y[o]+"%"))}}function l(e,o=!1){y=e,o||P||ye.matches?(T=null,t.look=e):T={from:t.look,at:x},C=!0,c()}function f(){if(!T)return;const{from:e,at:o}=T,d=ce((x-o)/.84),L={};for(const le of Re)L[le]=le in ge?e[le].map((se,me)=>he(se,y[le][me],d)):he(e[le],y[le],d);t.look=L,d>=1&&(T=null,t.look=y,C=!0)}function v(e,o,d=!1){const L=z(e),le=z(e==="studio"?"tune":"share");if(A==="hold"&&Pe(),o){const se=e==="studio"?"gifts":"studio";z(se).hidden||v(se,!1),_&&J(!1)}L.hidden=!o,le.setAttribute("aria-expanded",String(o)),e==="studio"?(Ee.classList.toggle("grading",o),k()):z("manualLink").hidden=!0,o?L.querySelector(".close").focus({preventScroll:!0}):d&&le.focus({preventScroll:!0})}for(const[e,o]of[["tune","studio"],["share","gifts"]])z(e).onclick=()=>v(o,z(o).hidden),z(o).querySelector(".close").onclick=()=>v(o,!1,!0);z("restore").onclick=()=>l(we[0]),z("mine").onclick=()=>G&&l(G),z("remember").onclick=()=>{try{localStorage.setItem(U,a(y)),G=y,c(),m("\u914D\u8272\u5DF2\u4FDD\u5B58\u5728\u6B64\u8BBE\u5907")}catch{m("\u6D4F\u89C8\u5668\u672A\u5141\u8BB8\u672C\u5730\u4FDD\u5B58")}};function Y(e){B=e,S(z("spin"),B?"\u505C\u6B62\u65CB\u8F6C":"\u81EA\u52A8\u65CB\u8F6C",B),C=!0}function W(){Y(!1),b.yaw=ue+Xe*Math.round((t.yaw-ue)/Xe),b.pitch=0,b.zoom=1,b.dx=b.dy=b.hover=0,C=!0}z("spin").onclick=()=>Y(!B),z("reset").onclick=()=>{W(),P&&m("\u89C6\u89D2\u5DF2\u91CD\u7F6E",1050)};function J(e){e&&(z("studio").hidden||v("studio",!1),z("gifts").hidden||v("gifts",!1)),_=e,Ee.classList.toggle("clean",e),document.querySelector(".hud").inert=e,e&&m("\u8F7B\u70B9\u753B\u9762\u6062\u590D\u754C\u9762",1550)}z("clean").onclick=()=>J(!0);function j(e){A=e,Q=x,C=!0,h=!1;const o={grow:"\u8DF3\u8FC7\u751F\u957F",hold:"\u677E\u5F00\u7EFD\u653E",unfurl:"\u8DF3\u8FC7\u7EFD\u653E"}[A]||"\u91CD\u65B0\u7EFD\u653E";pe.querySelector("span").textContent=o,pe.setAttribute("aria-label",o),pe.style.setProperty("--progress",0)}function K(){Object.assign(t,{dissolve:0,open:Z,budScale:1,stemProgress:1,holdGlow:0,charge:0,peak:0,ignite:0,birth:6.5,sweep:1,pulse:1}),z("charge").hidden=!0,j("idle")}function R(){Object.assign(t,{dissolve:0,open:.038,budScale:0,stemProgress:0,holdGlow:0,charge:0,peak:0,ignite:0,birth:1.14,sweep:0,pulse:0}),h=!1}function ee(){W(),R(),j("grow"),F.sparkle(t.cx*t.w,t.waterY*t.h,t.time,1.42),F.ripple((.5+t.offsetX)*t.w,t.waterY*t.h,t.time)}function re(){if(A==="grow"||A==="unfurl"){K();return}ee()}function $(){const e=x-Q;if(A!=="idle"){if(A==="intro")t.open=he(.495,Z,1-Math.pow(1-O(e/2.1),3)),t.sweep=de(0,1.92,e),e>=2.1&&K();else if(A==="grow"){const o=ye.matches?2.4:P?3.6:7.6,d=O(e/o);pe.style.setProperty("--progress",d);const L=O((d-.08)/.92);t.dissolve=0,t.birth=1.14+5.36*L,t.stemProgress=de(1.18,2.88,t.birth),t.budScale=de(2.77,3.83,t.birth),t.open=.038+(Z-.038)*(1-Math.pow(1-O((t.birth-3.78)/2.36),1.74)),t.charge=.7*de(2.68,3.79,t.birth)*(1-de(3.9,5.17,t.birth)),t.ignite=.66*de(2.89,3.81,t.birth)*(1-de(4,5.56,t.birth)),t.sweep=de(4.14,6.1,t.birth),t.pulse=de(4.47,6.28,t.birth),t.peak=Math.sin(Math.PI*t.pulse)*.92,!h&&t.birth>5.05&&(oe(),h=!0),d>=1&&K()}else if(A==="hold"){const o=O(e/1.64);t.open=he(M,.037,ce(o)),t.holdGlow=t.charge=o,z("charge").style.setProperty("--fill",o*100+"%"),pe.style.setProperty("--progress",o)}else if(A==="unfurl"){const o=O(e/(ye.matches?.82:3.6)),d=1-(1-o)**2.1;t.open=he(M,Z,d),t.holdGlow=u*(1-de(0,.5,o)),t.charge=u*(1-d),t.peak=Math.sin(Math.PI*o),t.pulse=o,t.sweep=de(.08,.87,o),t.ignite=1-d,o>=1&&K()}}}function oe(){F.sparkle(t.cx*t.w,t.cy*t.h,t.time,2.06),F.ripple((.5+t.offsetX)*t.w,t.waterY*t.h,t.time)}function D(){b.zoom=b.zoom>1.2?1:t.portrait?1.34:1.76,C=!0}function xe(e){b.zoom=O(e,.74,2.46),C=!0}const ve=new Map;let Se=null,Le=null,Ce=0,ze=0,Ae=!1;function Be(){const[e,o]=ve.values();return e&&o?Math.hypot(e.x-o.x,e.y-o.y):0}function Me(e,o,d){clearTimeout(Ce),Ce=setTimeout(()=>{if(!(A==="grow"&&!d)&&(A==="grow"&&K(),M=t.open,j("hold"),Y(!1),!d)){const L=z("charge");L.style.left=e+"px",L.style.top=o+"px",L.style.setProperty("--fill","0%"),L.hidden=!1}},410)}function ke(){return clearTimeout(Ce),A!=="hold"?!1:(M=t.open,u=t.charge,j("unfurl"),z("charge").hidden=!0,oe(),!0)}function Pe(){clearTimeout(Ce),ve.clear(),Se=null,Ae=!1,C=!0,A==="hold"&&K()}Ge.onpointerdown=e=>{if(e.button===0){if(!z("gifts").hidden){v("gifts",!1);return}if(!z("studio").hidden&&t.portrait){v("studio",!1);return}Ge.setPointerCapture(e.pointerId),ve.set(e.pointerId,{x:e.clientX,y:e.clientY}),ve.size===1?(Se={x:e.clientX,y:e.clientY,at:e.timeStamp,moved:!1},!(e.clientY>t.h*t.waterY-.034*t.h)&&Math.hypot(e.clientX-t.cx*t.w,e.clientY-t.cy*t.h)<Math.min(.5*t.w,.36*t.h*t.zoom)&&Me(e.clientX,e.clientY,!1)):(clearTimeout(Ce),A==="hold"&&K(),Se&&(Se.moved=!0),ze=Be(),Y(!1))}},Ge.onpointermove=e=>{const o=ve.get(e.pointerId);if(!o){!P&&!ye.matches&&e.pointerType==="mouse"&&(t.mouseX=e.clientX/t.w,t.mouseY=1-e.clientY/t.h,b.dx=t.mouseX*2-1,b.dy=t.mouseY*2-1,b.hover=.62);return}const d=e.clientX,L=e.clientY;if(!Se||!Se.moved&&Math.hypot(d-Se.x,L-Se.y)<6)return;Se.moved=!0,clearTimeout(Ce),A==="hold"&&K();const le=d-o.x,se=L-o.y;if(o.x=d,o.y=L,B&&Y(!1),ve.size>1){const me=Be();ze>0&&xe(b.zoom*me/ze),ze=me}else b.yaw+=le*.0092,b.pitch=O(b.pitch+se*.0051,-.17,.98),C=!0},Ge.onpointerup=e=>{if(!ve.has(e.pointerId)||(ve.delete(e.pointerId),C=!0,ve.size))return;const o=ke(),d=e.clientX,L=e.clientY;!o&&Se&&!Se.moved&&(_?(J(!1),Le=null):Le&&e.timeStamp-Le.at<359&&Math.hypot(d-Le.x,L-Le.y)<38?(D(),Le=null):(Le={at:e.timeStamp,x:d,y:L},L>t.h*(t.waterY-.052)?F.ripple(d,L,t.time):F.sparkle(d,L,t.time,.89))),Se=null},Ge.onpointercancel=Pe,Ge.onpointerleave=()=>{b.dx=b.dy=b.hover=0},Ge.oncontextmenu=e=>e.preventDefault(),Ge.addEventListener("wheel",e=>{e.preventDefault(),xe(b.zoom*Math.exp(-e.deltaY*(e.deltaMode?.038:.0014)))},{passive:!1}),pe.onpointerdown=e=>{e.button!==0||!e.isPrimary||(pe.setPointerCapture(e.pointerId),Me(0,0,!0))},pe.onpointerup=e=>{e.isPrimary&&e.button===0&&!ke()&&re()},pe.onpointercancel=Pe,pe.oncontextmenu=e=>e.preventDefault(),pe.onclick=e=>{!e.detail&&!Ae&&e.clientX===0&&e.clientY===0&&re()},window.addEventListener("blur",Pe),window.addEventListener("keydown",e=>{if(e.key==="Escape"){z("gifts").hidden?z("studio").hidden?_?J(!1):W():v("studio",!1,!0):v("gifts",!1,!0);return}if(!(e.target.closest("input,summary,textarea,select,button:not(#bloom)")||e.metaKey||e.altKey||e.ctrlKey)){switch(e.code){case"Space":e.preventDefault(),e.repeat||(Ae=!0,Me(0,0,!0));break;case"KeyZ":e.repeat||D();break;case"KeyH":e.repeat||J(!_);break;case"KeyR":W();break;case"ArrowLeft":b.yaw-=.11;break;case"ArrowRight":b.yaw+=.11;break;case"ArrowUp":b.pitch=O(b.pitch-.065,-.17,.98);break;case"ArrowDown":b.pitch=O(b.pitch+.065,-.17,.98);break;case"Equal":case"NumpadAdd":xe(b.zoom*1.1);break;case"Minus":case"NumpadSubtract":xe(b.zoom/1.1);break}C=!0}}),window.addEventListener("keyup",e=>{e.code==="Space"&&Ae&&(e.preventDefault(),Ae=!1,ke()||re())});const Ue=z("music");let Fe=!1;Ue.volume=.84;async function We(){try{Fe&&!document.hidden?await Ue.play():Ue.pause()}catch{Fe=!1,m("\u6682\u65F6\u65E0\u6CD5\u64AD\u653E\u97F3\u4E50")}S(z("sound"),Fe?"\u5173\u95ED\u97F3\u4E50":"\u5F00\u542F\u97F3\u4E50",Fe)}z("sound").onclick=()=>{Fe=!Fe,We()};const je=z("screen");function at(){const e=!!document.fullscreenElement;je.querySelector("use").setAttribute("href",e?"#i-exit":"#i-screen"),S(je,e?"\u9000\u51FA\u5168\u5C4F":"\u5168\u5C4F")}je.onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():document.fullscreenEnabled?await document.documentElement.requestFullscreen():J(!0)}catch{J(!0)}},document.addEventListener("fullscreenchange",at),document.fullscreenEnabled||(je.hidden=!0);async function $e(){const e=document.createElement("canvas"),o=Math.min(2.5,Math.max(1,2200/Math.max(t.w,t.h)));e.width=Math.round(t.w*o),e.height=Math.round(t.h*o);const d=e.getContext("2d"),L=z("lake");V.paint(t,1),F.reflect(t),F.draw(t),L.complete||await L.decode(),d.scale(o,o),d.fillStyle="#020718",d.fillRect(0,0,t.w,t.h);const le=parseFloat(L.style.width),se=parseFloat(L.style.height),me=d.createLinearGradient(0,0,0,t.h);me.addColorStop(0,"#091730"),me.addColorStop(1,"#020616"),d.fillStyle=me,d.fillRect(0,0,t.w,t.h),d.drawImage(L,(t.w-le)/2,0,le,se);const Te=d.createLinearGradient(0,se*.92,0,se);return Te.addColorStop(0,"rgba(2,6,22,0)"),Te.addColorStop(1,"#020616"),d.fillStyle=Te,d.fillRect(0,se*.92,t.w,t.h-se*.92),d.drawImage(z("heavens"),0,0,t.w,t.h),d.drawImage(q,0,0,t.w,t.h),d.globalCompositeOperation="screen",d.drawImage(z("lights"),0,0,t.w,t.h),new Promise((De,Ne)=>e.toBlob(qe=>qe?De(qe):Ne(Error("PNG")),"image/png"))}function rt(e){const o=document.createElement("a");o.download="\u661F\u6CB3\u73AB\u7470-"+y.name+".png";const d=URL.createObjectURL(e);o.href=d,document.body.append(o),o.click(),o.remove(),setTimeout(()=>URL.revokeObjectURL(d),3e4)}let Je=!1;try{Je=!!navigator.canShare&&navigator.canShare({files:[new File(["a"],"rose.png",{type:"image/png"})]})}catch{}z("sendImage").querySelector("span").textContent=Je?"\u5206\u4EAB\u56FE\u7247":"\u4FDD\u5B58\u56FE\u7247";async function et(e){try{const o=await $e();e&&Je?await navigator.share({title:"\u661F\u6CB3\u73AB\u7470",files:[new File([o],"stellar-rose.png",{type:"image/png"})]}):(rt(o),m("\u5DF2\u751F\u6210\u65E0\u754C\u9762\u7684\u73AB\u7470\u56FE\u7247")),v("gifts",!1)}catch(o){o.name!=="AbortError"&&m("\u56FE\u7247\u5BFC\u51FA\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5")}}z("capture").onclick=()=>et(!1),z("sendImage").onclick=()=>et(!0);const He=!/^https?:$/.test(location.protocol);He&&(z("sendLink").querySelector("span").textContent="\u590D\u5236\u914D\u8272\u8272\u503C",z("manualLink").setAttribute("aria-label","\u914D\u8272\u8272\u503C"),z("shareNote").textContent="\u8272\u503C\u4F9D\u6B21\u4E3A\u82B1\u74E3\u3001\u6298\u5C04\u548C\u8FB9\u7F18\u3002"),z("sendLink").onclick=async()=>{const e=new URL(location.href);e.hash="",e.search="",e.searchParams.set("look",a(y));const o=He?fe.map(d=>ge[d]+" "+te(y[d])).join("  "):e.href;try{await navigator.clipboard.writeText(o),v("gifts",!1),m(He?"\u5DF2\u590D\u5236\u914D\u8272\u8272\u503C":"\u914D\u8272\u94FE\u63A5\u5DF2\u590D\u5236")}catch{const d=z("manualLink");d.value=o,d.hidden=!1,d.focus(),d.select(),m("\u8BF7\u590D\u5236\u9009\u4E2D\u7684\u5185\u5BB9")}};function lt(e){let o=!1;B&&(b.yaw+=e*.21);const d=P||ye.matches?1:1-Math.exp(-e*9.2);for(const L in b)Math.abs(t[L]-b[L])>1e-4?(t[L]=he(t[L],b[L],d),o=!0):t[L]=b[L];return o}let Ve=0,it=-1e3,tt=0,Ye=.82,Ze=0,Ke=0;function Qe(){cancelAnimationFrame(Ve),Ve=requestAnimationFrame(ot)}function ot(e){if(document.hidden)return;Ve=requestAnimationFrame(ot);const o=E?Math.min((e-E)/1e3,.42):0;E=e,x+=o,t.time+=o;const d=lt(o);f(),$();const L=!!(d||B||T||A!=="idle");if((C||L||I||!P&&!ye.matches&&e-g>=32)&&(C||e-g>=(P?32:14))){const se=P&&(L||ve.size>0||r),me=performance.now();try{if(V.paint(t,P?se?.59:.86:Ye),(P||e-it>83||C)&&(F.reflect(t),it=e),!P&&g>=0){const Te=performance.now()-me;if(Ze=Ze?Ze*.82+Te*.18:Te,e-Ke>520&&(Ze>26&&Ye>.6?(Ye=Math.max(.6,Ye-.14),Ke=e,C=!0):Ze<8&&Ye<1&&e-Ke>2400&&(Ye=Math.min(1,Ye+.1),Ke=e,C=!0)),Te>200&&Ye<=.62?tt++:tt=0,tt>=6){Oe();return}}}catch(Te){if(!P){Oe();return}throw Te}g=e,I=L,C=!1}(g===e||e-i>=(ye.matches&&!L?520:P?60:38))&&(F.draw(t),i=e)}function st(){try{let se=function(){o.drawArrays(o.TRIANGLES,0,3),o.readPixels(2,2,1,1,o.RGBA,o.UNSIGNED_BYTE,le)};const e=document.createElement("canvas");e.width=320,e.height=192;const o=e.getContext("webgl2",{failIfMajorPerformanceCaveat:!0,antialias:!1,depth:!1});if(!o)return!1;const d=o.createProgram(),L=(De,Ne)=>{const qe=o.createShader(De);o.shaderSource(qe,Ne),o.compileShader(qe),o.attachShader(d,qe)};if(L(o.VERTEX_SHADER,`#version 300 es
void main(){gl_Position=vec4((gl_VertexID==1)?3.:-1.,(gl_VertexID==2)?3.:-1.,0.,1.);}`),L(o.FRAGMENT_SHADER,`#version 300 es
precision highp float;out vec4 col;void main(){vec3 a=gl_FragCoord.xyz*.018;for(int j=0;j<21;++j){a+=.19*sin(a.zxy*4.16+float(j)*.35);a=normalize(a+.02);}col=vec4(a,1.);}`),o.linkProgram(d),o.useProgram(d),!o.getProgramParameter(d,o.LINK_STATUS))return!1;const le=new Uint8Array(4);se();const me=performance.now();se(),se();const Te=performance.now()-me;return o.deleteProgram(d),o.getExtension("WEBGL_lose_context")?.loseContext(),Te<7}catch{return!1}}function Oe(){if(P)return;const e=q.cloneNode(!1);q.replaceWith(e),q=e,F=atmosphere(z("heavens"),z("lights"),q),F.resize(t),P=!0,V=portableRose(q),C=!0,b.hover=b.dx=b.dy=0}async function ct(){const e=z("veil"),o=z("veilFill"),d=z("veilPct"),L=z("veilText"),le=z("veilTrack");let se=4;const me=(_e,nt)=>{se=Math.max(se,_e),o.style.transform=`scaleX(${se/100})`,d.textContent=Math.round(se)+"%",le.setAttribute("aria-valuenow",String(Math.round(se))),nt&&(L.textContent=nt)},Te=()=>new Promise(_e=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(_e,24)))),De=(_e,nt)=>Promise.race([Promise.resolve(_e).catch(()=>{}),new Promise(dt=>setTimeout(dt,nt))]);me(8,"\u6B63\u5728\u5524\u9192\u6E56\u9762"),k(!0),c(),R();const Ne=z("lake");await De(Ne.complete?Ne.decode?.():new Promise(_e=>{Ne.onload=_e,Ne.onerror=_e}),4e3),await De(document.fonts?.ready,2600),await Te(),me(24,"\u6B63\u5728\u94FA\u5F00\u661F\u6CB3");try{F.draw(t)}catch{}await Te(),me(42,"\u6B63\u5728\u51C6\u5907\u661F\u5149");const qe=st();if(await Te(),me(62,"\u6B63\u5728\u96D5\u7422\u73BB\u7483\u82B1\u74E3"),qe)try{V=crystalRose(q),q.addEventListener("webglcontextlost",_e=>{_e.preventDefault(),Oe()},{once:!0})}catch{Oe()}else Oe();k(!0),await Te(),me(82,"\u6B63\u5728\u70B9\u4EAE\u73AB\u7470");try{V.paint(t,Ye)}catch{}await Te(),me(96,"\u6E56\u9762\u5373\u5C06\u6CDB\u8D77\u6D9F\u6F2A");try{F.reflect(t),F.draw(t)}catch{}if(Qe(),await Te(),me(100,"\u661F\u5149\u5DF2\u5C31\u7EEA"),ye.matches){K(),e.classList.add("out");return}setTimeout(()=>{e.classList.add("out"),setTimeout(()=>ee(),380)},180)}document.addEventListener("visibilitychange",()=>{E=0,document.hidden?(Pe(),cancelAnimationFrame(Ve)):(C=!0,Qe()),Fe&&We()});let ft;window.addEventListener("resize",()=>{cancelAnimationFrame(ft),ft=requestAnimationFrame(()=>k(!0))}),ct()})();
