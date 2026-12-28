/* Star trails, luminous pollen and the rippled, mirrored surface of the lake. */
(() => {
  'use strict';
  const PI=Math.PI,TAU=2*PI,abs=Math.abs,cos=Math.cos,sin=Math.sin;
  const unit=v=>Math.max(0,Math.min(1,v)), fract=v=>v-Math.floor(v);
  const rgba=(rgb,a)=>'rgba('+rgb.map(Math.round).join(',')+','+unit(a)+')';
  const white=[248,252,255], honey=[255,211,158], powder=[159,210,255];
  let seed=8933202;
  const rnd=()=>((seed=Math.imul(16807,seed)>>>0)/4294967296);
  const seeds=Array.from({length:980},()=>Array.from({length:8},rnd));
  function halo(ctx,x,y,rx,ry,color,strength){
    if(rx<.01||ry<.01||strength<.002)return;
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,rgba(color,strength));g.addColorStop(.29,rgba(color,strength*.52));
    g.addColorStop(.61,rgba(color,strength*.155));g.addColorStop(1,rgba(color,0));
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  function star(ctx,x,y,n,color,power,angle=0){
    if(power<.01)return;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    halo(ctx,0,0,n*3.75,n*3.75,color,power*.53);
    ctx.fillStyle=rgba(color,power);
    ctx.beginPath();ctx.moveTo(0,-n*1.3);
    ctx.quadraticCurveTo(n*.065,-n*.064,n,0);
    ctx.quadraticCurveTo(n*.065,n*.064,0,n*1.30);
    ctx.quadraticCurveTo(-n*.065,n*.064,-n,0);
    ctx.quadraticCurveTo(-n*.065,-n*.064,0,-n*1.3);ctx.fill();
    ctx.fillStyle=rgba(white,power);ctx.beginPath();ctx.arc(0,0,n*.118,0,TAU);ctx.fill();
    ctx.restore();
  }
  const makeSpark=rgb=>{
    const c=document.createElement('canvas');c.width=c.height=48;
    const d=c.getContext('2d'),g=d.createRadialGradient(24,24,0,24,24,24);
    g.addColorStop(0,rgba(white,1));g.addColorStop(.12,rgba(rgb,.95));g.addColorStop(.26,rgba(rgb,.38));
    g.addColorStop(.5,rgba(rgb,.08));g.addColorStop(1,rgba(rgb,0));d.fillStyle=g;d.fillRect(0,0,48,48);return c;
  };
  function spark(c,sprite,x,y,r,p){
    if(p<.03)return;
    c.globalAlpha=unit(p);c.drawImage(sprite,x-r,y-r,r*2,r*2);c.globalAlpha=1;
  }
  const ice=makeSpark([124,196,255]),gold=makeSpark([255,195,119]);
  function ring(ctx,x,y,r,squash,t,strength,col){
    if(r<1||strength<.012)return;
    ctx.save();ctx.translate(x,y);
    // A broken ellipse: each tiny wave has a different angle of reflection.
    ctx.beginPath();
    const N=Math.max(50,Math.ceil(r*1.4));
    for(let i=0;i<=N;i++){
      const a=i*TAU/N;
      const off=(.45*sin(a*13+t*1.45)+.3*cos(a*15-1.28*t)+.35*sin(27*a-t*1.3));
      const px=cos(a)*(r+off*1.7),py=sin(a)*(r*squash+off*.48);
      if(!i)ctx.moveTo(px,py);else ctx.lineTo(px,py);
    }
    ctx.closePath();
    ctx.lineWidth=4;ctx.strokeStyle=rgba(col,strength*.078);ctx.stroke();
    ctx.lineWidth=1.05;ctx.strokeStyle=rgba(col,.32*strength);ctx.stroke();
    ctx.lineWidth=.78;
    for(let i=0;i<13;i++){
      const [m,a,b,f,g,h]=seeds[i+32];
      ctx.beginPath();
      const start=m*TAU+t*(.011+.05*a);
      ctx.ellipse(0,(h-.5)*4,r*(.987+b*.04),r*squash,0,start,start+.03+.41*f);
      ctx.strokeStyle=rgba(i%4?col:white,strength*(.25+.65*g)*(.6+.39*sin(t*m+a*24)));ctx.stroke();
    }
    ctx.restore();
  }
  function shimmer(ctx,x,y,size,t,strength,col){
    ctx.save();ctx.translate(x,y);
    for(let i=0;i<170;i++){
      const [a,b,c,d,e,f,g]=seeds[i+110],l=b*b;
      const dx=(a-.5)*(.08+l*.42)*size,dy=l*size*.23;
      const q=unit(.4+sin(c*80+t*(.6+f))*.55)*(.17+.26*g)*(1-l)*strength;
      ctx.fillStyle=rgba(i%4?col:honey,q);
      ctx.fillRect(dx+2*sin(d*13+t),dy,(1+9*e*g),.4+f*1.1);
    }
    ctx.restore();
  }
  function dustPath(c,s,x,y,r,t){
    const angle=-.29+.016*sin(t*.3);
    const k=s.look.stars/55*(.84+s.charge*.32)*s.budScale;
    if(k<.01)return;
    c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);
    const path=(a,j)=>[Math.cos(a)*(.97+.009*j),Math.sin(a)*(.322+.016*j)+.0025*cos(5*a+j+t*.2)];
    for(let j=-1;j<=1;j++){
      c.beginPath();
      for(let i=0;i<=240;i++){
        const a=i*TAU/240,[u,v]=path(a,j);
        if(!i)c.moveTo(u,v);else c.lineTo(u,v);
      }
      const g=c.createLinearGradient(-1,0,1,.05);
      g.addColorStop(0,rgba(honey,k*(j?.16:.64)));
      g.addColorStop(.34,rgba(powder,k*.04));
      g.addColorStop(.72,rgba(powder,k*.09));
      g.addColorStop(1,rgba(honey,k*(j?.15:.63)));
      c.strokeStyle=g;c.lineWidth=(j?.47:.86)/r;c.stroke();
    }
    c.restore();
    const ca=cos(angle),sa=sin(angle);
    for(let i=0;i<528;i++){
      const [a,b,d,e,f,g,h,j]=seeds[i];
      const p=a*TAU+t*(.017+.038*d),[u,v]=path(p,(b-.5)*3);
      const size=.45+Math.pow(g,4)*1.55;
      const ox=(f-.5)*.13*e*e,oy=(h-.5)*.16*e*e;
      const px=x+r*(ca*(u+ox)-sa*(v+oy)),py=y+r*(sa*(u+ox)+ca*(v+oy));
      const q=(.42+.38*sin(t*(.72+e)+f*37))*k*(.36+.66*abs(u));
      if(j>.93)spark(c,b>.7?ice:gold,px,py,3+4*g,q*1.3);
      else{c.fillStyle=rgba(b>.6?powder:honey,q);c.fillRect(px,py,size,size)}
    }
    for(const p of [.26-.035*t,PI+.18-.035*t]){
      const [u,v]=path(p,0);
      star(c,x+r*(ca*u-sa*v),y+r*(sa*u+ca*v),6+r*.012,honey,k*1.08,-.18);
    }
  }
  function shootingStar(c,w,h,t,power) {
    const dt=(t+1.7)%14;
    if(dt>1.45)return;
    const p=dt/1.45,n=Math.floor((t+1.7)/14),dx=Math.min(w*.32,h*.47);
    const x=w*(n%2?.95:.41)-dx*p,y=h*(n%2?.135:.012)+p*dx*.53;
    const f=Math.sin(Math.PI*p)**1.4*power;
    const g=c.createLinearGradient(x,y,x+dx*.41,y-dx*.212);
    g.addColorStop(0,rgba(white,f*.92));g.addColorStop(.32,rgba(powder,f*.38));g.addColorStop(1,rgba(powder,0));
    c.strokeStyle=g;c.lineWidth=1.2;c.beginPath();c.moveTo(x,y);c.lineTo(x+dx*.41,y-dx*.212);c.stroke();
    spark(c,ice,x,y,9,f);
  }
  window.atmosphere=(rear,front,glass) => {
    const bg=rear.getContext('2d'),fx=front.getContext('2d');
    const reflected=document.createElement('canvas'),mirror=reflected.getContext('2d');
    const splashes=[],flares=[];
    function ripple(x,y,t){splashes.push({x,y,t});if(splashes.length>8)splashes.shift()}
    function sparkle(x,y,t,n=1){flares.push({x,y,t,n});if(flares.length>5)flares.shift()}
    function resize(s){
      const scale=Math.min(devicePixelRatio||1,1.55,Math.sqrt(3200000/(s.w*s.h)));
      for(const c of [front,rear]){c.width=Math.ceil(s.w*scale);c.height=Math.ceil(s.h*scale);
        c.getContext('2d').setTransform(scale,0,0,scale,0,0)}
    }
    // Cache a small, live crop of the lower sculpture and ripple it in horizontal strips.
    function reflect(s){
      const src=glass;const W=src.width,H=src.height;
      if(!W||!H||s.waterY>1.04||s.waterY<.36||!s.look.lake)return;
      const width=Math.round(Math.min(1,s.h*.52/s.w)*W),height=Math.max(1,Math.floor(H*.31));
      if(width!==reflected.width||height!==reflected.height){reflected.width=width;reflected.height=height}
      mirror.clearRect(0,0,width,height);
      mirror.drawImage(src,(.5+s.offsetX)*W-width*.5,H*s.waterY-height,width,height,0,0,width,height);
    }
    function draw(s){
      const {w,h,look}=s,t=s.time;
      bg.clearRect(0,0,w,h);fx.clearRect(0,0,w,h);
      const x=(.5+s.offsetX)*w,y=s.waterY*h;
      const u=14.6*h/s.distance*s.zoom,cx=s.cx*w,cy=s.cy*h;
      const amount=look.stars/55,glow=look.glow/50,water=look.lake/55,mist=look.mist/45;
      const horizon=s.horizon||.65;
      const sky=look.ice;
      if(amount<1){bg.fillStyle=rgba([0,3,14],(1-amount)*.78);bg.fillRect(0,0,w,h)}
      const haze=bg.createLinearGradient(0,0,0,h);
      haze.addColorStop(0,'#03071b16');haze.addColorStop(.4,'#080d2900');
      haze.addColorStop(.62,rgba(look.base,.044*mist));haze.addColorStop(.75,'#020b2100');
      haze.addColorStop(1,'#01071930');bg.fillStyle=haze;bg.fillRect(0,0,w,h);
      bg.globalCompositeOperation='lighter';
      halo(bg,x,y-.245*u,.37*u,.42*u,look.base,.12*glow);
      halo(bg,cx,cy+.032*u,.41*u,.29*u,look.base,(.28+.1*s.peak)*glow*s.budScale);
      halo(bg,cx,cy,.32*u,.26*u,sky,.18*glow*s.budScale);
      halo(bg,x,h*horizon,.6*h,h*.096,sky,.09*mist);
      halo(bg,x,h*horizon,.24*h,h*.045,honey,.05*mist);
      for(let i=0;i<210;i++){
        const [a,b,d,e,f,g]=seeds[i+52],k=.48+.5*sin(18*a+t*(.25+f));
        const px=w*a+s.dx*8*e,py=h*(.018+(horizon-.01)*b)+s.dy*9*d;
        if(g>.969)star(bg,px,py,3+5*d,d>.47?powder:honey,amount*(.29+k*.55),-.13);
        else if(g>.73)spark(bg,d>.64?gold:ice,px,py,3+e*5,k*amount*.71);
        else{bg.fillStyle=rgba(white,k*amount*.82);bg.fillRect(px,py,.7+f,.7+f)}
      }
      shootingStar(bg,w,h,t,amount);
      if(s.budScale>.1){
        bg.globalAlpha=s.budScale;
        dustPath(bg,s,x-.012*u,cy+.116*u,Math.min(w*.485,.36*u),t);
        bg.globalAlpha=1;
      }
      bg.globalCompositeOperation='source-over';
      if(y<h+12&&water>.001){
        const wid=Math.min(w,h*.52),r=Math.min(.4*h,w*.66);
        // Reflected highlights lag behind the water's forward wave.
        bg.save();bg.globalCompositeOperation='lighter';
        halo(bg,x,y,.34*h,.052*h,sky,.23*water);
        halo(bg,x,y+.055*h,.11*h,.26*h,look.base,.21*water);
        for(let i=0;i<h*.245&&i+y<h;i+=2){
          const n=i/h,dh=reflected.height/.31/h;
          const dx=(sin(i*.37-1.5*t)*.43+sin(i*1.64+t*.83)*.47+cos(i*.052-t*2.7))*(1.25+45*n);
          bg.globalAlpha=unit((.57-2.29*n)*(.8+.25*cos(32*i+t))*water);
          bg.drawImage(reflected,0,reflected.height-(i+2)*dh,reflected.width,2*dh,x-wid*.5+dx,y+i,wid,2.12);
        }
        bg.globalAlpha=1;
        shimmer(bg,x,y,h,t,water,sky);
        for(let j=0;j<5;j++){
          const q=fract(.046*t+j*.2);
          ring(bg,x,y,r*(.066+q*.94),.174,t+j,water*.86*sin(q*PI)**.72,j%2?sky:powder);
        }
        ring(bg,x,y,r*(.17+.015*sin(t)),.17,t,1.04*water,honey);
        halo(bg,x,y,.143*h,.025*h,sky,.47*water);
        halo(bg,x,y,h*.092,h*.008,white,.52*water);
        bg.restore();
      }
      for(let j=splashes.length-1;j>=0;j--){
        const p=splashes[j],a=unit((t-p.t)/2.6);
        if(a>=1){splashes.splice(j,1);continue}
        ring(fx,p.x,p.y,h*(.004+.163*a**.72),.193,t,1.72*(1-a),honey);
        if(a>.16)ring(fx,p.x,p.y,h*.142*(a-.16)**.75,.194,t,1.22*(1-a),sky);
      }
      // A few near-field motes and drifting ember points. They move independently of the camera.
      for(let i=0;i<148;i++){
        const [a,b,d,e,f,g,j]=seeds[i+510];
        const p=fract(a+.023*t*(.36+d));
        const px=x+(g-.5)*u*(.22+1.04*e)+11*sin(t*.42+f*32)+s.dx*(d-.5)*17;
        const py=y-(p*.81-.09)*u;
        const k=(.44+.52*sin(28*f+t*(.71+b)))*sin(PI*p)*amount;
        if(i<17)spark(fx,i%2?gold:ice,px,py,5+20*e,k*.29);
        else spark(fx,b>.48?ice:gold,px,py,2.1+6*d,k*.94);
      }
      if(y<h+10){
        halo(fx,x,y,h*.068,h*.025,honey,.47*water);
        halo(fx,x,y,h*.035,h*.028,sky,.71*water);
        halo(fx,x,y,h*.08,h*.003,white,.86*water);
        star(fx,x,y,8,honey,.92*water);
      }
      const b=s.budScale;
      if(b>.03){
        halo(fx,cx,cy,.165*u*b,.145*u*b,sky,b*glow*(.115+.04*sin(t*.89)+.23*s.peak+.48*s.charge));
        halo(fx,cx,cy,.052*u*b,.05*u*b,honey,b*glow*(.12+.05*sin(t*.93)+.28*s.peak));
        for(let i=0;i<7;i++){
          const [a,bb,d,e]=seeds[35+i];
          const stretch=.12+.08*s.open;
          const px=cx+u*b*(a-.5)*stretch*1.84;
          const py=cy+u*b*((e-.45)*stretch+.09);
          const k=Math.max(0,sin(t*.94+12*bb))**7;
          star(fx,px,py,3+4*d,i%2?honey:white,k*b*glow*.88,-.19);
        }
      }
      if(s.birth<3.9){
        const q=1-unit((s.birth-2.89)/1.01);
        const px=s.tx*w,py=s.ty*h;
        star(fx,px,py,16,sky,q);halo(fx,px,py,u*.095,u*.095,look.base,q*.83);
        for(let i=0;i<95;i++){
          const [a,b,c,d]=seeds[224+i],j=fract(a+t*(.48+b));
          spark(fx,b>.6?gold:ice,px+sin(c*TAU+3*j)*u*.046*j,py+.13*u*j*c,2+6*d,(1-j)*q);
        }
      }
      for(let i=flares.length-1;i>=0;i--){
        const f=flares[i],a=(t-f.t)/(f.n>1?2.1:1.24);
        if(a>1){flares.splice(i,1);continue}
        const r=(.02+.115*a**.63)*u*f.n;
        halo(fx,f.x,f.y,r*.96,r*.92,sky,.29*(1-a)**2);
        for(let j=0;j<Math.floor(f.n*52);j++){
          const [m,l,b,d,k]=seeds[j+95],len=r*(.23+.83*b);
          spark(fx,d>.55?ice:gold,f.x+len*cos(m*TAU),f.y+len*sin(m*TAU)+.047*a*a*u,2+9*k,unit(1-a)*(.74+.28*l));
        }
      }
    }
    return {draw,resize,reflect,ripple,sparkle};
  };
})();
