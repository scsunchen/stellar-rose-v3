/* Render only the glass sculpture here. The sky, particles and water have separate clocks. */
(() => {
  'use strict';
  const {Av:Renderer, Au:Scene, ni:Camera, Ae:V2, F:V3, ut:V4,
    Wi:Group, Vt:Target, or:DepthTexture, St:Nearest, mt:Shader}=Rose3D;

  const clamp=(x,a,b)=> Math.min(b,Math.max(a,x));
  const v = (x) => ({value:x});
  const setColor=(uniform,rgb)=>uniform.value.set(rgb[0]/255,rgb[1]/255,rgb[2]/255);

  window.crystalRose = (canvas) => {
    const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,
      preserveDrawingBuffer:false,powerPreference:'high-performance'});
    if(!gl) throw Error("WebGL2 unavailable");
    const renderer=new Renderer({canvas,context:gl,alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:false});

    renderer.setClearColor(0x000000,0);
    const scene=new Scene(), group=new Group(), cam=new Camera(31.4,1,.12,60);
    const model=assembleRose(roseGlass);
    const u={
      time:v(0), open:v(.57), peak:v(0), charge:v(0), light:v(1), capture:v(false),
      resolution:v(new V2()), pointer:v(new V3(-1,-1,0)), lamp:v(new V3()), warmLamp:v(new V3()),
      backplate:v(null), maskPass:v(false), frontId:v(null), behindDepth:v(null),
      clipPlanes:v(new V2(cam.near,cam.far)), mineral:v(model.veins()), pulse:v(0),
      gather:v(0), sweep:v(0), ignite:v(0), holdGlow:v(0),backlight:v(new V3()),breath:v(new V4()),
      birth:v(6.5), stemProgress:v(1), budScale:v(1), dissolve:v(0),
      grade:v(.52),petalTint:v(new V3()),refractionTint:v(new V3()),edgeTint:v(new V3()),
      goldStrength:v(.83),clarity:v(1.06),exposureLevel:v(1)
    };
    const scale=.837, anchor=.92;
    const crown=model.petals(u),stem=model.stem(u,anchor,scale);
    crown.rotation.order='XZY';
    crown.rotation.y=.54;
    crown.rotation.z=.142;
    crown.children.filter(p=>p.isPoints).forEach(p=>crown.remove(p));
    group.add(crown,stem); scene.add(group);
    // A small back layer provides real depth for glass refraction, without rendering a second sky.
    const back=new Target(1,1,{depthTexture:new DepthTexture(1,1)});
    const ids=new Target(1,1,{minFilter:Nearest,magFilter:Nearest});
    const root=new V3(0,-2.48,0),center=new V3(),tip=new V3(),bottom=new V3();
    const idMaterial=new Shader({vertexShader:roseGlass.vertex,
      fragmentShader:'uniform float petalId; void main(){gl_FragColor=vec4(petalId/255.,0.,0.,1.);}',uniforms:u});
    const backFragment=`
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
      }`;
    const petals=crown.children.filter(p=>p.isMesh);
    for(const p of petals){
      p.original=p.material;
      p.idPass=new Shader({vertexShader:roseGlass.vertex,fragmentShader:idMaterial.fragmentShader,uniforms:p.material.uniforms});
      p.backPass=new Shader({vertexShader:roseGlass.vertex,fragmentShader:backFragment,uniforms:p.material.uniforms});
    }
    idMaterial.dispose();
    let width,height,dpr,px=0;
    function size(W,H,quality=1) {
      width=W; height=H;
      dpr=Math.min(2.35,Math.max(devicePixelRatio||1,1.25),Math.sqrt(3000000/(W*H)))*quality;

      let w=Math.max(2,Math.round(W*dpr)),h=Math.max(2,Math.round(H*dpr));
      if(px!==w||canvas.height!==h){
        px=w;
        renderer.setSize(w,h,false);
        u.resolution.value.set(w,h);
        const ratio=.56;
        for(const fb of [ids,back]) fb.setSize(Math.ceil(w*ratio),Math.ceil(h*ratio));
      }
      cam.aspect=W/H; cam.updateProjectionMatrix();
    }
    function paint(s,q=1) {
      if(width!==s.w||height!==s.h||s.quality!==q) {size(s.w,s.h,q);s.quality=q;}
      const t=s.time,a=s.yaw,pitch=clamp(.228+s.pitch,.035,1.27);
      const look=s.look;
      setColor(u.petalTint,look.base);setColor(u.refractionTint,look.ice);setColor(u.edgeTint,look.gold);
      u.goldStrength.value=look.rim/87;u.clarity.value=look.clear/78;
      u.exposureLevel.value=.56+look.exposure*.009;
      const phase=t*.82;
      u.breath.value.set(phase,1,Math.cos(phase),Math.pow(Math.max(0,Math.sin(phase)),2));
      for(const name of ['time','open','birth','stemProgress','budScale','holdGlow','peak','ignite','dissolve','sweep','pulse','charge'])
        u[name].value=s[name];
      u.light.value=.98+s.peak*.065;u.gather.value=s.charge*.38;
      u.pointer.value.set(s.mouseX,s.mouseY,s.hover);
      const lp=.17*t+.65*s.dx;
      u.lamp.value.set(.74*Math.cos(lp),.63+.22*s.dy,.69*Math.sin(lp)-.14).normalize();
      const wp=.34*Math.sin(.31*t)+.68*s.dx-.43;
      u.warmLamp.value.set(Math.cos(wp),.47+.15*Math.cos(2*wp)+.23*s.dy,-Math.sin(wp)).normalize();
      u.backlight.value.set(-.65,.73,-.80).normalize();
      group.rotation.y=a+.027*Math.sin(t*.32);
      crown.scale.set(.94,.90,.94).multiplyScalar(scale*Math.max(.001,s.budScale));
      crown.visible=s.budScale>.001 && s.dissolve<.48;
      crown.rotation.y=.54; crown.rotation.x=.567+.013*Math.sin(.52*t);
      crown.position.set(-.106,anchor+.012*Math.sin(t*.85),0);
  
      const dist=s.distance/s.zoom;
      const focus=.05+clamp((s.zoom-1)/1.04,0,1)*1.65;
      cam.position.set(0,Math.sin(pitch)*dist+focus,Math.cos(pitch)*dist);
      cam.lookAt(0,focus,0);
      cam.updateMatrixWorld();
      cam.projectionMatrix.elements[8]=cam.projectionMatrix.elements[9]=0;
      bottom.copy(root).project(cam);
      const portal=s.zoom<=1 ? 1 : Math.max(0,1-(s.zoom-1)*1.62);
      cam.projectionMatrix.elements[9]=(bottom.y-1+2*s.baseY)*portal+2*s.offsetY;
      cam.projectionMatrix.elements[8]=-2*s.offsetX;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      bottom.copy(root).project(cam);
      crown.localToWorld(center.set(0,1.95,0)).project(cam);
      stem.o(s.stemProgress,tip);group.localToWorld(tip);tip.project(cam);
      s.waterY=(1-bottom.y)*.5;
      s.cx=(center.x+1)*.5;s.cy=(1-center.y)*.5;
      s.tx=(tip.x+1)*.5;s.ty=(1-tip.y)*.5;
      if(crown.visible){
        u.frontId.value=null;u.backplate.value=null;u.behindDepth.value=null;
        cam.layers.set(1);
        for(const p of petals)p.material=p.idPass;
        renderer.setRenderTarget(ids); renderer.render(scene,cam);
        u.frontId.value=ids.texture;
        for(const p of petals)p.material=p.backPass;
        renderer.setRenderTarget(back); renderer.render(scene,cam);
        cam.layers.set(0);
        for(const p of petals)p.material=p.original;
      }
      u.backplate.value=back.texture;u.behindDepth.value=back.depthTexture;
      renderer.setRenderTarget(null);renderer.render(scene,cam);
    }
    return {paint};
  };
})();
