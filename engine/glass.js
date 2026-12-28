/* Adapted petal and leaf light transport from Stellar Rose V2. */
window.roseGlass={
vertex:`uniform float time,open;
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
`,
petal:`uniform vec2 resolution,blade,clipPlanes;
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
`,
leaf:`varying vec3 gaze,N;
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
`
};
