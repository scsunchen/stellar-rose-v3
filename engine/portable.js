/* Same 3D meshes for browsers with slow WebGL or no WebGL2. Rasterize visible
   surfaces into a compact depth buffer; shade once per visible pixel, then re-use
   the geometry when a palette changes. */
(() => {
  'use strict';
  const {ni:Camera,Wi:Group,F:V3}=Rose3D;
  const {abs,sin,cos,floor,sqrt,min,max,pow,PI}=Math;
  const sat=x=>x<0?0:x>1?1:x;
  const smooth=(a,b,x)=>(x=sat((x-a)/(b-a)),x*x*(3-2*x));
  const lerp=(a,b,x)=>a+(b-a)*x;
  const lobe=(v,width)=>1/(1+(v/width)*(v/width));
  const vec=(x,y,z)=>new V3(x,y,z);
  const point=()=>new V3();
  const tone=x=>x>183?183+(x-183)/(1+(x-183)*.0125):x;
  function makeSurface(mesh,isStem){
    const a=mesh.geometry.attributes;
    const count=isStem?a.position.count:a.position.count/2;
    const grid=Math.round(sqrt(count))-1;
    let full,coarse;
    function triangles(stride){
      if(isStem)return mesh.geometry.index.array;
      const tri=[];
      for(let j=0;j<grid;j+=stride){
        for(let i=0;i<grid;i+=stride){
          const p=j*(grid+1)+i,q=p+stride,r=p+stride*(grid+1),s=r+stride;
          tri.push(p,q,r,r,q,s)
        }
      }
      return new Uint16Array(tri);
    }
    full=triangles(1);coarse=triangles(3);
    const blade=mesh.material.uniforms.blade?.value;
    return {mesh,isStem,count,grid,full,coarse,blade,
      data:new Float32Array(count*8),
      pos:a.position.array,n:a.normal.array,uv:a.uv.array,bud:a.bud?.array,bnormal:a.budN?.array,
      spine:a.spine?.array,pivot:a.pivot?.array};
  }
  function pose(mesh,s,cam,sw,sh,coarse){
    const {isStem,count,grid,data,pos,n,uv,bud,bnormal,spine,pivot,blade}=mesh;
    const M=mesh.mesh.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,mesh.mesh.matrixWorld);
    const A=M.elements;
    const B=mesh.mesh.normalMatrix.getNormalMatrix(M).elements;
    const P=cam.projectionMatrix.elements;
    const xx=P[0]*sw*.5,yy=-P[5]*sh*.5,x0=(1-P[8])*sw*.5,y0=(1+P[9])*sh*.5;
    const sparse=coarse&&!isStem,inc=sparse?3:1;
    const stem=s.stemProgress,birth=s.birth,bloom=s.budScale,open=s.open;
    const progress=isStem?0:.038+.165*blade.x+.018*blade.y;
    let weight=1;
    for(let i=0;i<count;i+=inc){
      if(sparse&&i%(grid+1)===0&&i>0)i+=(grid+1)*2;
      if(i>=count)break;
      const j=i*3,b=i*2,d=i*8;
      const u=uv[b],v=uv[b+1];
      let x=pos[j],y=pos[j+1],z=pos[j+2],nx=n[j],ny=n[j+1],nz=n[j+2];
      if(!isStem){
        if(i%(grid+1)===0)weight=smooth(progress+.027*v,.745+.052*blade.x,open)*(1-.075*blade.x);
        x=lerp(bud[j],x,weight);y=lerp(bud[j+1],y,weight);z=lerp(bud[j+2],z,weight);
        y+=.13*weight*(1-weight)*v+.017*v*v*sin(s.time*.57+blade.y*4)*weight;
        nx=lerp(bnormal[j],nx,weight);
        ny=lerp(bnormal[j+1],ny,weight);
        nz=lerp(bnormal[j+2],nz,weight);
      }else if(birth<3.84){
        let q=1,f=1;
        if(u>5.5)q=f=bloom;
        else if(u>1.5&&u<3.5){
          f=smooth(0,.042,stem-v+.052*smooth(2.88,3.13,birth));
        }else{
          const r=pivot[i*4+3],t=(birth-1.95-.28*r)/(1.07+.12*r);
          q=u>3.5?smooth(0,.23,t):smooth(.23,.92,t);
          f=u>3.5?q:q*(.14+.86*smooth(.26+.17*v,.76+.24*v,t));
        }
        x=pivot[i*4]*(1-q)+spine[j]*(q-f)+x*f;
        y=pivot[i*4+1]*(1-q)+spine[j+1]*(q-f)+y*f;
        z=pivot[i*4+2]*(1-q)+spine[j+2]*(q-f)+z*f;
      }
      const w=-1/(A[2]*x+A[6]*y+A[10]*z+A[14]);
      data[d]=x0+(A[0]*x+A[4]*y+A[8]*z+A[12])*xx*w;
      data[d+1]=y0+(A[1]*x+A[5]*y+A[9]*z+A[13])*yy*w;
      data[d+2]=w;
      data[d+3]=B[0]*nx+B[3]*ny+B[6]*nz;
      data[d+4]=B[1]*nx+B[4]*ny+B[7]*nz;
      data[d+5]=B[2]*nx+B[5]*ny+B[8]*nz;
      data[d+6]=u;data[d+7]=v;
      if(sparse&&i%(grid+1)===grid)i-=2;
    }
  }
  function scan(m,id,buf,coarse,sw,sh){
    const {zbuf,face,attrs}=buf;
    const idx=coarse?m.coarse:m.full,L=idx.length,v=m.data;
    for(let i=0;i<L;i+=3){
      const a=idx[i]*8,b=idx[i+1]*8,c=idx[i+2]*8;
      const ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1];
      const left=max(0,Math.ceil(min(ax,bx,cx))),right=min(sw-1,floor(max(ax,bx,cx)));
      const low=max(0,Math.ceil(min(ay,by,cy))),high=min(sh-1,floor(max(ay,by,cy)));
      if(right<left||high<low)continue;
      const x1=bx-ax,x2=cx-ax,y1=by-ay,y2=cy-ay;
      const area=x1*y2-y1*x2;
      if(abs(area)<.001)continue;
      const upx=y2/area,upy=-x2/area,vpx=-y1/area,vpy=x1/area;
      const za=v[a+2],zb=v[b+2]-za,zc=v[c+2]-za;
      let u0=(left-ax)*upx+(low-ay)*upy,v0=(left-ax)*vpx+(low-ay)*vpy;
      for(let y=low;y<=high;y++,u0+=upy,v0+=vpy){
        let u=u0,t=v0,px=y*sw+left;
        for(let x=left;x<=right;x++,px++,u+=upx,t+=vpx){
          if(u<-.00001||t<-.00001||u+t>1.00001)continue;
          const z=za+zb*u+zc*t;
          if(z<=zbuf[px])continue;
          zbuf[px]=z;face[px]=id;
          const k=px*5,r=1-u-t;
          for(let j=0;j<5;j++)attrs[k+j]=v[a+3+j]*r+v[b+3+j]*u+v[c+3+j]*t;
        }
      }
    }
  }
  function surfaceColors(buf,out,meshes,s,sw,sh,tx,ty,mineral,fast){
    const {attrs,face}=buf;
    const {look,time}=s;
    const {base,ice,gold}=look;
    const rim=look.rim/47,clear=look.clear/78,light=(.56+look.exposure*.009)*(.98+s.peak*.055);
    const shine=sin(.36*time)*.08+.32*s.dx;
    const zoom=s.zoom*14.55/s.distance;
    const s0=1/(zoom*sh),ii=1/255;
    const normalizedX=(.5+s.offsetX)*sw;
    let index=0;
    for(let y=ty;y<sh;y++){
      for(let x=tx;x<sw;x++,index++){
        const px=sw*y+x,id=face[px];if(!id)continue;
        const m=meshes[id-1],j=px*5;
        let nx=attrs[j],ny=attrs[j+1],nz=attrs[j+2];
        const uv=attrs[j+3],v=attrs[j+4],u=2*uv-1;
        const inv=1/sqrt(nx*nx+ny*ny+nz*nz+.000001);
        nx*=inv;ny*=inv;nz*=inv;
        const viewX=(normalizedX-x)*.53/sh,viewY=(y-.5*sh)*.53/sh;
        let nv=nz+viewX*nx+viewY*ny;
        if(nv<0){nx=-nx;ny=-ny;nz=-nz;nv=-nv}
        nv=min(1,nv);
        const rx=2*nx*nv-viewX,ry=2*ny*nv-viewY,rz=2*nz*nv-1;
        let body,ref,edge,white=0;
        if(id===1){
          if(s.dissolve>.18+.5*sat((y/sh-.405)*2.63)+((x*439^y*223)%49)*.001)continue;
          const leaf=uv<1.5||uv>5.5;
          let angular=lobe(.56*ry+.58*rz+.22,.125);
          if(leaf){
            const lx=abs(u-(uv>5.5?12:0));
            const vein=7.4*(v-(.21*lx+.047*lx*lx)*sin(2.8*v+.13))+.17*sin(8*v)+.19*Math.sign(u);
            const mid=lobe(lx,.026+18*s0);
            const veinLight=lobe(vein-Math.round(vein),.035+10*s0)*(1-lx);
            const border=lobe(lx-1,.026+17*s0);
            body=.19+.11*ry+.12*angular;
            ref=.068+.09*(1-nv)+.16*angular+.15*veinLight+.21*mid+.25*border;
            edge=(.26*border+.19*mid+.028*veinLight)*(.6+.4*nx)*rim;
            white=10+35*mid+52*border;
            edge+=rim*(.13*angular+.21*veinLight+.08*lobe(ry+.6,.12));
            ref+=.11*lobe(rx+.2,.15);
            body+=.07*sin(12*v+ny*4);
          }else{
            const stripe=sin(31.416*uv+6*v+ry*4);
          angular+=.65*lobe(ry+.12,.2);
            body=.17+.11*ry;
            ref=.21+.20*angular+.25*(1-nv)+.11*stripe;
            edge=(.39*lobe(.66*rx-.41*ry+.5*rz-.37,.16)+.13*stripe+.09)*rim;
            white=21;
          }
        }else{
          const t=m.blade.x,seed=m.blade.y;
          if(s.dissolve>.025+.31*(1-v)+.06*((x*439^y*223)%101)/101)continue;
          const g=smooth(0,.89,v),dist=min(1-v,(1-abs(u))*.58);
          const r=lobe(dist,.007+1.88*s0),rimWide=lobe(dist,.046);
          const wave=u+.07*sin(4.6*v+seed*5+u*2.2)+.09*sin(3.1*u)*v;
          const tex0=(((v*.71+.135-.09*seed)*1024|0)&1023)*1024+(((wave*.337+.5+seed*.099)*1024|0)&1023);
          const mineral0=tex0*4;
          const crystal=mineral[mineral0]*ii+.63*mineral[mineral0+1]*ii+1.65*mineral[mineral0+2]*ii;
          const f=1-nv;
          const side=sat((x/sw-s.cx)*sw/sh/zoom*1.5+.42*nx+.17*ny+.33+shine);
          const phase=.4+.25*ry+.23*sin(7*u+6*seed+time*.29);
          const h=-.40*rx+.805*ry+.45*rz-.51,i=.88*rx+.13*ry-.45*rz+.19;
          const stripe=lobe(h,.024)+.43*lobe(h-.064,.01)+.63*lobe(i,.028)+.21*lobe(i+.058,.012);
          const spec=pow(sat(-.53*nx+.39*ny+.74*nz),7);
          const k=sin(5.1*rx+3.1*v+seed*3+.4*time)+.68*cos(6*wave-3.7*ry-time*.22);
          const caustic=lobe(k,.046+3*s0);
          const glint=lobe(sin(13*wave+2*v*v+seed*3.7),.109);
          const lit=1-smooth(t-.05,t+.2,s.holdGlow*1.23);
          const occlusion=(.35+.65*g)*(.83+.16*sin(7*nx+5*ny+seed));
          const thin=.41+.59*nv;
          body=(.28+.069*phase+.11*t+.096*spec+.13*clear*rimWide)*occlusion;
          ref=(.016+.165*spec+.078*nv+.14*t*t+.15*f*f+.19*caustic+.08*glint+.22*stripe+.22*crystal*clear)*occlusion;
          ref+=.04*g*(r+rimWide)+(.06+.19*t)*g*t+.24*(1-lit)+.15*s.charge+.16*s.ignite;


          ref+=.12*smooth(.85,1,v)*(.47+t)*(.55+.22*phase);
          const env=sat(.49+.60*(x-sw*.49)*5/sh/zoom+.29*nx+.12*ny+shine);
          const ev=env*env;
          const reflection=lobe(ry+.72,.052)*.31+.48*lobe(.85*rx+.42*ry-.64,.038);
          const crest=.54+.46*cos(7*v+seed*4+time*.41+u*2);
          const lightBand=.29*reflection+.11*spec+.20*rimWide+1.23*r+.055*phase;
          const highlight=.72*ev*lightBand+.59*side*crest*(.14*reflection+.42*r+.18*rimWide);
          edge=rim*(.054*crystal+1.32*highlight+.31*r+.054*rimWide)*g;
          ref*=.99-.49*sat(rim*(ev*1.8+side*.73));
          body*=1-.21*sat(ev*1.95*rim);
          white=5+(.24*stripe+.076*crystal+.13*caustic+.26*r+.052*rimWide+.028*f*f+.04*t*t)*255*occlusion;
          body*=.88+.28*thin;
        }
        const R=base[0]*body+ice[0]*ref+gold[0]*edge+white;
        const G=base[1]*body+ice[1]*ref+gold[1]*edge*(id===1?1:.80)+white;
        const B=base[2]*body+ice[2]*ref+gold[2]*edge*(id===1?1:.61)+white;
        const o=px*4;
        out[o]=tone(R*light);out[o+1]=tone(G*light);out[o+2]=tone(B*light);out[o+3]=255;
      }
    }
  }
  window.portableRose=(canvas) => {
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const model=assembleRose(roseGlass);
    const crown=model.petals({}),stem=model.stem({},.92,.837);
    const petals=crown.children.filter(p=>p.isMesh);
    const meshes=[makeSurface(stem,true),...petals.map(p=>makeSurface(p,false))];
    const group=new Group(),cam=new Camera(31.4,1,.12,60);
    group.add(crown,stem);
    const mineral=model.veins().image.getContext('2d').getImageData(0,0,1024,1024).data;
    const center=point(),tip=point(),root=vec(0,-2.48,0),bottom=point();
    let buf,prev='',pixels;
    function paint(s,q=1){
      const fast=q<.93;
      const dpr=min(fast?1.1:2.15,(fast?495:1330)/s.h,sqrt((fast?420000:2600000)/(s.w*s.h)));
      const h=max(2,Math.round(s.h*dpr)),w=max(2,Math.round(s.w*dpr));
      if(!buf||w!==canvas.width||h!==canvas.height){
        canvas.width=w;canvas.height=h;pixels=ctx.createImageData(w,h);
        buf={zbuf:new Float32Array(w*h),face:new Uint8Array(w*h),attrs:new Float32Array(w*h*5)};
        prev='';
      }
      const key=[w,h,s.open,s.yaw,s.pitch,s.zoom,s.distance,s.offsetX,s.offsetY,s.baseY,s.birth].join(',');
      if(prev!==key){
        prev=key;
        const pitch=min(1.27,max(.035,.228+s.pitch)),dist=s.distance/s.zoom;
        const focus=.05+sat((s.zoom-1)/1.04)*1.65;
        cam.aspect=s.w/s.h;cam.updateProjectionMatrix();
        cam.position.set(0,sin(pitch)*dist+focus,cos(pitch)*dist);
        cam.lookAt(0,focus,0);cam.updateMatrixWorld();
        bottom.copy(root).project(cam);
        const portal=s.zoom<=1?1:max(0,1-(s.zoom-1)*1.62);
        cam.projectionMatrix.elements[9]=(bottom.y-1+2*s.baseY)*portal+2*s.offsetY;
        cam.projectionMatrix.elements[8]=-2*s.offsetX;
        crown.rotation.order='XZY';crown.rotation.set(.567,.54,.142,'XZY');
        crown.scale.set(.94,.9,.94).multiplyScalar(.837*max(.001,s.budScale));
        crown.position.set(-.106,.92,0);
        group.rotation.y=s.yaw;
        group.updateMatrixWorld(true);
        bottom.copy(root).project(cam);crown.localToWorld(center.set(0,1.95,0)).project(cam);
        stem.o(s.stemProgress,tip);group.localToWorld(tip);tip.project(cam);
        s.waterY=(1-bottom.y)*.5;
        s.cx=(center.x+1)*.5;s.cy=(1-center.y)*.5;
        s.tx=(tip.x+1)*.5;s.ty=(1-tip.y)*.5;
        buf.zbuf.fill(0);buf.face.fill(0);
        for(let i=0;i<meshes.length;i++){
          if(i&&s.budScale<.001)continue;
          const part=meshes[i];pose(part,s,cam,w,h,fast);scan(part,i+1,buf,fast,w,h);
        }
      }
      pixels.data.fill(0);
      surfaceColors(buf,pixels.data,meshes,s,w,h,0,0,mineral,fast);
      ctx.putImageData(pixels,0,0);
    }
    return {paint,software:true}
  }
})();
