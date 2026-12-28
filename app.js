(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const main=$('stage'),art=$('artwork'),bloom=$('bloom');
  let glass=$('glass');
  const mm=matchMedia('(prefers-reduced-motion: reduce)');
  const tactile=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0;
  if(tactile)$('zoomHint').textContent='双击推近';
  const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
  const mix=(v,w,t)=>v+(w-v)*t;
  const ease=x=>(x=clamp(x),x*x*(3-2*x));
  const smooth=(a,b,x)=>ease((x-a)/(b-a));
  const TAU=Math.PI*2,OPEN=.604,HOME=-.13;
  const hex=rgb=>'#'+rgb.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');
  const rgb=str=>str.replace('#','').match(/../g).map(x=>parseInt(x,16));
  const make=(name,base,ice,gold,rim=42,clear=79,exposure=53,glow=49,stars=55,mist=45,lake=55)=>({
    name,base:rgb(base),ice:rgb(ice),gold:rgb(gold),rim,clear,exposure,glow,stars,mist,lake
  });
  const presets=[
    make('星河冰蓝','2063e6','69d6ff','ffc79c'),
    make('紫晶幻梦','7943ef','d4a3ff','ffd0ab',43,76,51),
    make('粉晶蔷薇','f264a1','ffbddb','ffe1bb',44,78,48),
    make('绯红之心','d00e3e','ff5866','ffc38f',48,76,47),
    make('琥珀星辰','e87918','ffcf67','fff3c4',51,81,44),
    make('翡翠秘境','00ac8a','6bf5df','ffe4af',46,71,47),
    make('月光流银','adc5ee','d7fbff','e1e7ff',24,85,44),
    make('星河蓝金','212bc6','689bff','ffd383',89,77,54)
  ];
  const colors={base:'花瓣',ice:'折射',gold:'边缘'};
  const ranges={rim:'边缘光',clear:'通透度',glow:'辉光',exposure:'曝光',stars:'星河亮度',mist:'湖面薄雾',lake:'水波强度'};
  const cKeys=Object.keys(colors),rKeys=Object.keys(ranges),keys=cKeys.concat(rKeys);
  const storageKey='rose.nocturne.v1';
  function encode(l) {
    return cKeys.map(k=>hex(l[k]).slice(1)).join('')+'-'+rKeys.map(k=>Math.round(l[k]).toString(16).padStart(2,'0')).join('');
  }
  function decode(str){
    if(!str||str.length>1200)return null;
    try{
      let look={name:'自定义'};
      if(/^[a-f0-9]{18}-[a-f0-9]{14}$/i.test(str)){
        cKeys.forEach((k,i)=>look[k]=rgb(str.slice(i*6,i*6+6)));
        rKeys.forEach((k,i)=>look[k]=clamp(parseInt(str.slice(19+i*2,21+i*2),16),0,100));
      }else{
        // Continue to accept the original page's encoded color links.
        const old=JSON.parse(atob(str.replaceAll('-','+').replaceAll('_','/')));
        const cc=[old.petalTint,old.refractionTint,old.edgeTint],levels=[old.goldStrength,old.clarity,old.glowLevel,old.exposureLevel,old.galaxyLevel,old.mistLevel,old.floorLevel];
        if(!cc.every(c=>/^#[a-f0-9]{6}$/i.test(c))||!levels.every(Number.isFinite))return null;
        cKeys.forEach((k,i)=>look[k]=rgb(cc[i]));rKeys.forEach((k,i)=>look[k]=clamp(Math.round(levels[i]),0,100));
      }
      return presets.find(p=>encode(p)===encode(look))||look;
    }catch{return null}
  }
  let saved=null;
  try{saved=decode(localStorage.getItem(storageKey))}catch{}
  const linkLook=decode(new URLSearchParams(location.search).get('look'));
  let chosen=linkLook||saved||presets[0],transition=null;
  let world=atmosphere($('heavens'),$('lights'),glass);
  const S={
    w:innerWidth,h:innerHeight,time:0,open:OPEN,birth:6.5,stemProgress:1,budScale:1,sweep:1,pulse:1,
    holdGlow:0,ignite:0,dissolve:0,charge:0,peak:0,mouseX:0,mouseY:0,hover:0,dx:0,dy:0,
    look:chosen,zoom:1,yaw:HOME,pitch:0,distance:14.55,baseY:.78,waterY:.78,offsetX:0,offsetY:0,
    cx:.5,cy:.25,tx:.5,ty:.45
  };
  const targets={zoom:1,yaw:HOME,pitch:0,offsetX:0,offsetY:0,dx:0,dy:0,hover:0,distance:14.55};
  let engine=null,slow=false,invalid=true,spin=false,clean=false;
  let clock=0,last=0,lastGlass=-1000,lastSky=-1000,afterMotion=false;
  let mode='idle',modeAt=0,releaseFrom=0,phaseStart=0,didFlash=false;
  let toastTimer;
  const notify=(msg,delay=2100)=>{
    clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').classList.add('show');
    toastTimer=setTimeout(()=>$('toast').classList.remove('show'),delay);
  };
  function label(button,text,active){
    button.setAttribute('aria-label',text);button.dataset.tip=text;
    if(active!==undefined)button.setAttribute('aria-pressed',String(active));
  }
  document.querySelectorAll('.tools .icon,#tune').forEach(b=>label(b,b.getAttribute('aria-label')));
  const portrait=matchMedia('(max-aspect-ratio: 1/1), (max-width:680px) and (min-height:571px)');
  function layout(resized=false){
    const w=main.clientWidth,h=main.clientHeight;
    if(resized){S.w=w;S.h=h;world.resize(S)}
    const editing=!$('studio').hidden,vertical=portrait.matches;
    S.portrait=vertical;
    $('zoomHint').textContent=(tactile||vertical)?'双击推近':'滚轮缩放';
    let dist=14.88;
    if(vertical){
      S.baseY=Math.min(.746,1-(document.querySelector('footer').offsetHeight+Math.max(46,h*.084))/h);
      dist=Math.max(14.75,9.72*h/w,10.04/(S.baseY-.168));
    }else{S.baseY=h<550?.79:.78}
    targets.offsetX=editing&&!vertical? -Math.min(.244,($('studio').offsetWidth+24)/(2*w)):0;
    targets.offsetY=editing&&vertical?-.203:0;
    targets.distance=dist*(editing&&vertical?1.24:1);
    if(resized||slow||mm.matches){
      S.offsetX=targets.offsetX;S.offsetY=targets.offsetY;S.distance=targets.distance;
    }
    const horizon=vertical?Math.min(.632,S.baseY-.114)+(editing?-.187:0):.647;
    S.horizon=horizon;
    const lakeH=h*horizon/.682;
    const img=$('lake');
    img.style.height=Math.round(lakeH)+'px';img.style.width=Math.round(Math.max(w,lakeH*(vertical?1.14:1.50)))+'px';
    invalid=true;
  }
  // Palette drawer and local favorites.
  const chips=[],controls={};
  let adjusting=false,settle;
  for(const item of presets){
    const b=document.createElement('button');
    b.type='button';b.className='chip';label(b,item.name,false);b.append(document.createElement('span'));
    b.style.setProperty('--stone',hex(item.base));b.style.setProperty('--edge',hex(item.ice));
    b.style.setProperty('--shadow',hex(item.base.map(v=>v*.39)));
    b.style.setProperty('--fog',hex(item.base)+'42');
    b.onclick=()=>{apply(item);if(S.portrait)notify(item.name,1250)};
    $('swatches').append(b);chips.push(b);
  }
  for(const k of keys){
    const color=k in colors,l=document.createElement('label'),input=document.createElement('input');
    l.append(colors[k]||ranges[k]);input.type=color?'color':'range';input.setAttribute('aria-label',colors[k]||ranges[k]);
    controls[k]=input;
    if(color){l.prepend(input);$('colors').append(l)}
    else{
      l.className='slider';input.min=0;input.max=100;input.step=1;
      l.append(input,document.createElement('output'));
      $(['stars','lake','mist'].includes(k)?'environment':'controls').append(l);
    }
    input.oninput=()=>{
      adjusting=true;clearTimeout(settle);settle=setTimeout(()=>{adjusting=false;invalid=true},200);
      const value=color?rgb(input.value):Number(input.value);
      apply({...chosen,[k]:value,name:'自定义'},true)
    };
  }
  function syncPalette(){
    const spec=encode(chosen);
    $('mine').hidden=!saved;
    $('currentName').textContent=chosen.name;
    chips.forEach((b,i)=>b.setAttribute('aria-pressed',String(encode(presets[i])===spec)));
    for(const k of keys){
      const el=controls[k];
      if(k in colors)el.value=hex(chosen[k]);
      else{
        el.value=chosen[k];el.nextElementSibling.value=chosen[k];
        el.style.setProperty('--level',chosen[k]+'%');
      }
    }
  }
  function apply(item,instant=false){
    chosen=item;
    if(instant||slow||mm.matches){transition=null;S.look=item}
    else transition={from:S.look,at:clock};
    invalid=true;syncPalette();
  }
  function updateLook(){
    if(!transition)return;
    const {from,at}=transition,k=ease((clock-at)/.84),out={};
    for(const key of keys)out[key]=key in colors?from[key].map((v,i)=>mix(v,chosen[key][i],k)):mix(from[key],chosen[key],k);
    S.look=out;
    if(k>=1){transition=null;S.look=chosen;invalid=true}
  }
  function panel(id,show,focus=false){
    const el=$(id),button=$(id==='studio'?'tune':'share');
    if(mode==='hold'){cancel()}
    if(show){
      const other=id==='studio'?'gifts':'studio';
      if(!$(other).hidden)panel(other,false);
      if(clean)setClean(false);
    }
    el.hidden=!show;button.setAttribute('aria-expanded',String(show));
    if(id==='studio'){main.classList.toggle('grading',show);layout()}
    else $('manualLink').hidden=true;
    if(show)el.querySelector('.close').focus({preventScroll:true});
    else if(focus)button.focus({preventScroll:true});
  }
  for(const [toggle,id] of [['tune','studio'],['share','gifts']]){
    $(toggle).onclick=()=>panel(id,$(id).hidden);
    $(id).querySelector('.close').onclick=()=>panel(id,false,true);
  }
  $('restore').onclick=()=>apply(presets[0]);
  $('mine').onclick=()=>saved&&apply(saved);
  $('remember').onclick=()=>{
    try{
      localStorage.setItem(storageKey,encode(chosen));saved=chosen;syncPalette();notify('配色已保存在此设备');
    }catch{notify('浏览器未允许本地保存')}
  };
  function setSpin(on){
    spin=on;label($('spin'),spin?'停止旋转':'自动旋转',spin);invalid=true
  }
  function home(){
    setSpin(false);targets.yaw=HOME+TAU*Math.round((S.yaw-HOME)/TAU);targets.pitch=0;targets.zoom=1;
    targets.dx=targets.dy=targets.hover=0;invalid=true
  }
  $('spin').onclick=()=>setSpin(!spin);
  $('reset').onclick=()=>{home();if(slow)notify('视角已重置',1050)};
  function setClean(on){
    if(on){if(!$('studio').hidden)panel('studio',false);if(!$('gifts').hidden)panel('gifts',false)}
    clean=on;main.classList.toggle('clean',on);document.querySelector('.hud').inert=on;
    if(on)notify('轻点画面恢复界面',1550);
  }
  $('clean').onclick=()=>setClean(true);
  // Bloom timing uses real time even if a device skips a frame.
  function setMode(name){
    mode=name;modeAt=clock;invalid=true;didFlash=false;
    const text=({grow:'跳过生长',hold:'松开绽放',unfurl:'跳过绽放'})[mode]||'重新绽放';
    bloom.querySelector('span').textContent=text;
    bloom.setAttribute('aria-label',text);
    bloom.style.setProperty('--progress',0);
  }
  function finish(){
    Object.assign(S,{dissolve:0,open:OPEN,budScale:1,stemProgress:1,holdGlow:0,
      charge:0,peak:0,ignite:0,birth:6.5,sweep:1,pulse:1});
    $('charge').hidden=true;setMode('idle');
  }
  // Opening shot: a seed of light on the water, the stem rises, the bud forms, then unfolds.
  function seedState(){
    Object.assign(S,{dissolve:0,open:.038,budScale:0,stemProgress:0,holdGlow:0,charge:0,
      peak:0,ignite:0,birth:1.14,sweep:0,pulse:0});
    didFlash=false;
  }
  function beginGrowth(){
    home();
    seedState();
    setMode('grow');
    world.sparkle(S.cx*S.w,S.waterY*S.h,S.time,1.42);
    world.ripple((.5+S.offsetX)*S.w,S.waterY*S.h,S.time);
  }
  function replay(){
    if(mode==='grow'||mode==='unfurl'){finish();return}
    beginGrowth();
  }
  function updateBloom(){
    const t=clock-modeAt;
    if(mode==='idle')return;
    if(mode==='intro'){
      S.open=mix(.495,OPEN,1-Math.pow(1-clamp(t/2.1),3));
      S.sweep=smooth(0,1.92,t);
      if(t>=2.1)finish()
    }else if(mode==='grow'){
      const span=mm.matches?2.4:(slow?3.6:7.6);
      const p=clamp(t/span);
      bloom.style.setProperty('--progress',p);
      // 头一小段只亮着水面那点星光，之后茎叶才抽出来。
      const q=clamp((p-.08)/.92);
      S.dissolve=0;
      S.birth=1.14+5.36*q;
      S.stemProgress=smooth(1.18,2.88,S.birth);
      S.budScale=smooth(2.77,3.83,S.birth);
      S.open=.038+(OPEN-.038)*(1-Math.pow(1-clamp((S.birth-3.78)/2.36),1.74));
      S.charge=.7*smooth(2.68,3.79,S.birth)*(1-smooth(3.9,5.17,S.birth));
      S.ignite=.66*smooth(2.89,3.81,S.birth)*(1-smooth(4,5.56,S.birth));
      S.sweep=smooth(4.14,6.1,S.birth);S.pulse=smooth(4.47,6.28,S.birth);
      S.peak=Math.sin(Math.PI*S.pulse)*.92;
      if(!didFlash&&S.birth>5.05){sweepStars();didFlash=true}
      if(p>=1)finish();
    }else if(mode==='hold'){
      const a=clamp(t/1.64);S.open=mix(phaseStart,.037,ease(a));
      S.holdGlow=S.charge=a;$('charge').style.setProperty('--fill',a*100+'%');
      bloom.style.setProperty('--progress',a);
    }else if(mode==='unfurl'){
      const p=clamp(t/(mm.matches?.82:3.6)),q=1-(1-p)**2.1;
      S.open=mix(phaseStart,OPEN,q);
      S.holdGlow=releaseFrom*(1-smooth(0,.5,p));S.charge=releaseFrom*(1-q);
      S.peak=Math.sin(Math.PI*p);S.pulse=p;S.sweep=smooth(.08,.87,p);S.ignite=1-q;
      if(p>=1)finish()
    }
  }
  function sweepStars(){
    world.sparkle(S.cx*S.w,S.cy*S.h,S.time,2.06);
    world.ripple((.5+S.offsetX)*S.w,S.waterY*S.h,S.time)
  }
  function closer(){
    targets.zoom=targets.zoom>1.2?1:S.portrait?1.34:1.76;invalid=true
  }
  function setZoom(z){targets.zoom=clamp(z,.74,2.46);invalid=true}

  // Single touch, trackpad, pen and two-finger gestures share one camera.
  const points=new Map();
  let down=null,lastTap=null,longTimer=0,pinched=0,viaKey=false;
  function distance(){
    const [p,q]=points.values();return p&&q?Math.hypot(p.x-q.x,p.y-q.y):0
  }
  function prepareHold(x,y,button){
    clearTimeout(longTimer);
    longTimer=setTimeout(()=>{
      if(mode==='grow'&&!button)return;
      if(mode==='grow')finish();
      phaseStart=S.open;setMode('hold');setSpin(false);
      if(!button){
        const r=$('charge');r.style.left=x+'px';r.style.top=y+'px';r.style.setProperty('--fill','0%');r.hidden=false
      }
    },410)
  }
  function release(){
    clearTimeout(longTimer);
    if(mode!=='hold')return false;
    phaseStart=S.open;releaseFrom=S.charge;setMode('unfurl');$('charge').hidden=true;sweepStars();
    return true;
  }
  function cancel(){
    clearTimeout(longTimer);points.clear();down=null;viaKey=false;invalid=true;
    if(mode==='hold')finish();
  }
  art.onpointerdown=e=>{
    if(e.button!==0)return;
    if(!$('gifts').hidden){panel('gifts',false);return}
    if(!$('studio').hidden&&S.portrait){panel('studio',false);return}
    art.setPointerCapture(e.pointerId);
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(points.size===1){
      down={x:e.clientX,y:e.clientY,at:e.timeStamp,moved:false};
      const overWater=e.clientY>S.h*S.waterY-.034*S.h;
      if(!overWater&&Math.hypot(e.clientX-S.cx*S.w,e.clientY-S.cy*S.h)<Math.min(.5*S.w,.36*S.h*S.zoom))prepareHold(e.clientX,e.clientY,false)
    }else{
      clearTimeout(longTimer);if(mode==='hold')finish();
      if(down)down.moved=true;
      pinched=distance();setSpin(false)
    }
  };
  art.onpointermove=e=>{
    const p=points.get(e.pointerId);
    if(!p){
      if(!slow&&!mm.matches&&e.pointerType==='mouse'){
        S.mouseX=e.clientX/S.w;S.mouseY=1-e.clientY/S.h;
        targets.dx=S.mouseX*2-1;targets.dy=S.mouseY*2-1;targets.hover=.62;
      }
      return
    }
    const x=e.clientX,y=e.clientY;
    if(!down||!down.moved&&Math.hypot(x-down.x,y-down.y)<6)return;
    down.moved=true;clearTimeout(longTimer);
    if(mode==='hold')finish();
    const dx=x-p.x,dy=y-p.y;p.x=x;p.y=y;
    if(spin)setSpin(false);
    if(points.size>1){
      const now=distance();if(pinched>0)setZoom(targets.zoom*now/pinched);pinched=now
    }else{
      targets.yaw+=dx*.0092;targets.pitch=clamp(targets.pitch+dy*.0051,-.17,.98);invalid=true;
    }
  };
  art.onpointerup=e=>{
    if(!points.has(e.pointerId))return;
    points.delete(e.pointerId);invalid=true;
    if(points.size)return;
    const held=release(),x=e.clientX,y=e.clientY;
    if(!held&&down&&!down.moved){
      if(clean){setClean(false);lastTap=null}
      else if(lastTap&&e.timeStamp-lastTap.at<359&&Math.hypot(x-lastTap.x,y-lastTap.y)<38){
        closer();lastTap=null
      }else{
        lastTap={at:e.timeStamp,x,y};
        if(y>S.h*(S.waterY-.052))world.ripple(x,y,S.time);
        else world.sparkle(x,y,S.time,.89);
      }
    }
    down=null;
  };
  art.onpointercancel=cancel;
  art.onpointerleave=()=>{targets.dx=targets.dy=targets.hover=0};
  art.oncontextmenu=e=>e.preventDefault();
  art.addEventListener('wheel',e=>{
    e.preventDefault();setZoom(targets.zoom*Math.exp(-e.deltaY*(e.deltaMode?.038:.0014)));
  },{passive:false});
  bloom.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    bloom.setPointerCapture(e.pointerId);prepareHold(0,0,true)
  };
  bloom.onpointerup=e=>{if(e.isPrimary&&e.button===0&&!release())replay()};
  bloom.onpointercancel=cancel;bloom.oncontextmenu=e=>e.preventDefault();
  bloom.onclick=e=>{if(!e.detail&&!viaKey&&e.clientX===0&&e.clientY===0)replay()};
  window.addEventListener('blur',cancel);
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(!$('gifts').hidden)panel('gifts',false,true);
      else if(!$('studio').hidden)panel('studio',false,true);
      else if(clean)setClean(false);
      else home();
      return
    }
    if(e.target.closest('input,summary,textarea,select,button:not(#bloom)')||e.metaKey||e.altKey||e.ctrlKey)return;
    switch(e.code){
      case 'Space':e.preventDefault();if(!e.repeat){viaKey=true;prepareHold(0,0,true)}break;
      case 'KeyZ':if(!e.repeat)closer();break;
      case 'KeyH':if(!e.repeat)setClean(!clean);break;
      case 'KeyR':home();break;
      case 'ArrowLeft':targets.yaw-=.11;break;
      case 'ArrowRight':targets.yaw+=.11;break;
      case 'ArrowUp':targets.pitch=clamp(targets.pitch-.065,-.17,.98);break;
      case 'ArrowDown':targets.pitch=clamp(targets.pitch+.065,-.17,.98);break;
      case 'Equal':case 'NumpadAdd':setZoom(targets.zoom*1.1);break;
      case 'Minus':case 'NumpadSubtract':setZoom(targets.zoom/1.1);break;
    }
    invalid=true;
  });
  window.addEventListener('keyup',e=>{
    if(e.code==='Space'&&viaKey){e.preventDefault();viaKey=false;if(!release())replay()}
  });
  // Sound is strictly opt-in. Pause it along with the render loop when the page is hidden.
  const music=$('music');
  let musicWanted=false;
  music.volume=.84;
  async function audioPlayback(){
    try{
      if(musicWanted&&!document.hidden)await music.play();else music.pause()
    }catch{musicWanted=false;notify('暂时无法播放音乐')}
    label($('sound'),musicWanted?'关闭音乐':'开启音乐',musicWanted)
  }
  $('sound').onclick=()=>{musicWanted=!musicWanted;audioPlayback()};
  const full=$('screen');
  function fullState(){
    const yes=!!document.fullscreenElement;
    full.querySelector('use').setAttribute('href',yes?'#i-exit':'#i-screen');
    label(full,yes?'退出全屏':'全屏');
  }
  full.onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else if(document.fullscreenEnabled)await document.documentElement.requestFullscreen();
      else setClean(true)
    }catch{setClean(true)}
  };
  document.addEventListener('fullscreenchange',fullState);
  if(!document.fullscreenEnabled)full.hidden=true;

  async function getPicture(){
    const out=document.createElement('canvas'),scale=Math.min(2.5,Math.max(1,2200/Math.max(S.w,S.h)));
    out.width=Math.round(S.w*scale);out.height=Math.round(S.h*scale);
    const c=out.getContext('2d'),img=$('lake');
    // 截图前立刻用最高质量重绘一次（渲染缓冲不保留，必须同帧取像素）
    engine.paint(S,1);world.reflect(S);world.draw(S);
    if(!img.complete)await img.decode();
    c.scale(scale,scale);c.fillStyle='#020718';c.fillRect(0,0,S.w,S.h);
    const w=parseFloat(img.style.width),h=parseFloat(img.style.height);
    const base=c.createLinearGradient(0,0,0,S.h);base.addColorStop(0,'#091730');base.addColorStop(1,'#020616');
    c.fillStyle=base;c.fillRect(0,0,S.w,S.h);
    c.drawImage(img,(S.w-w)/2,0,w,h);
    const lower=c.createLinearGradient(0,h*.92,0,h);
    lower.addColorStop(0,'rgba(2,6,22,0)');lower.addColorStop(1,'#020616');
    c.fillStyle=lower;c.fillRect(0,h*.92,S.w,S.h-h*.92);
    c.drawImage($('heavens'),0,0,S.w,S.h);
    c.drawImage(glass,0,0,S.w,S.h);
    c.globalCompositeOperation='screen';c.drawImage($('lights'),0,0,S.w,S.h);
    return new Promise((res,rej)=>out.toBlob(b=>b?res(b):rej(Error('PNG')),'image/png'))
  }
  function saveBlob(blob){
    const a=document.createElement('a');a.download='星河玫瑰-'+chosen.name+'.png';
    const url=URL.createObjectURL(blob);a.href=url;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  let nativeShare=false;
  try{nativeShare=!!navigator.canShare&&navigator.canShare({files:[new File(['a'],'rose.png',{type:'image/png'})]})}catch{}
  $('sendImage').querySelector('span').textContent=nativeShare?'分享图片':'保存图片';
  async function save(share){
    try{
      const pic=await getPicture();
      if(share&&nativeShare){
        await navigator.share({title:'星河玫瑰',files:[new File([pic],'stellar-rose.png',{type:'image/png'})]})
      }else{saveBlob(pic);notify('已生成无界面的玫瑰图片')}
      panel('gifts',false)
    }catch(e){if(e.name!=='AbortError')notify('图片导出失败，请重试')}
  }
  $('capture').onclick=()=>save(false);
  $('sendImage').onclick=()=>save(true);
  const localPage=!/^https?:$/.test(location.protocol);
  if(localPage){
    $('sendLink').querySelector('span').textContent='复制配色色值';
    $('manualLink').setAttribute('aria-label','配色色值');
    $('shareNote').textContent='色值依次为花瓣、折射和边缘。';
  }
  $('sendLink').onclick=async()=>{
    const link=new URL(location.href);link.hash='';link.search='';
    link.searchParams.set('look',encode(chosen));
    const value=localPage?cKeys.map(k=>colors[k]+' '+hex(chosen[k])).join('  '):link.href;
    try{await navigator.clipboard.writeText(value);panel('gifts',false);notify(localPage?'已复制配色色值':'配色链接已复制')}
    catch{
      const box=$('manualLink');box.value=value;box.hidden=false;
      box.focus();box.select();notify('请复制选中的内容')
    }
  };
  // Update changes on demand when WebGL is being provided by a software renderer.
  function stepCamera(dt){
    let moving=false;
    if(spin)targets.yaw+=dt*.21;
    const rate=slow||mm.matches?1:1-Math.exp(-dt*9.2);
    for(const key in targets){
      if(Math.abs(S[key]-targets[key])>1e-4){
        S[key]=mix(S[key],targets[key],rate);moving=true
      }else S[key]=targets[key]
    }
    return moving
  }
  let raf=0,lastReflection=-1000,slowFrames=0;
  // 自适应渲染分辨率：先按 0.82 起步（填充率省一半），稳定后再决定升/降。
  let quality=.82,costEma=0,lastQualityAt=0;
  function schedule(){cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
  function loop(now){
    if(document.hidden)return;
    raf=requestAnimationFrame(loop);
    const dt=last?Math.min((now-last)/1000,.42):0;
    last=now;clock+=dt;S.time+=dt;
    const moving=stepCamera(dt);
    updateLook();updateBloom();
    const motion=!!(moving||spin||transition||mode!=='idle');
    const paint=invalid||motion||afterMotion||(!slow&&!mm.matches&&now-lastGlass>=32);
    if(paint&&(invalid||now-lastGlass>=(slow?32:14))){
      const reduced=slow&&(motion||points.size>0||adjusting),st=performance.now();
      try{
        engine.paint(S,slow?(reduced?.59:.86):quality);
        if(slow||now-lastReflection>83||invalid){world.reflect(S);lastReflection=now}
        if(!slow&&lastGlass>=0){
          const cost=performance.now()-st;
          costEma=costEma?costEma*.82+cost*.18:cost;
          // 每半秒最多动一档，避免来回抖
          if(now-lastQualityAt>520){
            if(costEma>26&&quality>.6){quality=Math.max(.6,quality-.14);lastQualityAt=now;invalid=true}
            else if(costEma<8&&quality<1&&now-lastQualityAt>2400){quality=Math.min(1,quality+.1);lastQualityAt=now;invalid=true}
          }
          // 只有降到最低档还慢到离谱才退回 2D 兜底，避免真机被误降级后画面变糊
          if(cost>200&&quality<=.62)slowFrames++;else slowFrames=0;
          if(slowFrames>=6){usePortable();return}
        }
      }catch(err){
        if(!slow){usePortable();return}
        throw err
      }
      lastGlass=now;afterMotion=motion;invalid=false
    }
    if(lastGlass===now||now-lastSky>=(mm.matches&&!motion?520:slow?60:38)){
      world.draw(S);lastSky=now
    }
  }
  // Measure actual fragment throughput, not the vendor string. Shader compilation
  // and the initial sync are intentionally excluded from the timed sample.
  function readyForGlass(){
    try{
      const test=document.createElement('canvas');test.width=320;test.height=192;
      const gl=test.getContext('webgl2',{failIfMajorPerformanceCaveat:true,antialias:false,depth:false});
      if(!gl)return false;
      const program=gl.createProgram();
      const add=(type,source)=>{
        const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
        gl.attachShader(program,shader)
      };
      add(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){gl_Position=vec4((gl_VertexID==1)?3.:-1.,(gl_VertexID==2)?3.:-1.,0.,1.);}');
      add(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;out vec4 col;void main(){vec3 a=gl_FragCoord.xyz*.018;for(int j=0;j<21;++j){a+=.19*sin(a.zxy*4.16+float(j)*.35);a=normalize(a+.02);}col=vec4(a,1.);}');
      gl.linkProgram(program);gl.useProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))return false;
      const pixel=new Uint8Array(4);
      function frame(){gl.drawArrays(gl.TRIANGLES,0,3);gl.readPixels(2,2,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)}
      frame();const start=performance.now();frame();frame();
      const ms=performance.now()-start;
      gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();
      return ms<7;
    }catch{return false}
  }
  function usePortable(){
    if(slow)return;
    const c=glass.cloneNode(false);glass.replaceWith(c);glass=c;
    world=atmosphere($('heavens'),$('lights'),glass);world.resize(S);
    slow=true;engine=portableRose(glass);invalid=true;
    targets.hover=targets.dx=targets.dy=0;
  }
  async function start(){
    const veil=$('veil'),fill=$('veilFill'),pct=$('veilPct'),text=$('veilText'),track=$('veilTrack');
    let loaded=4;
    // 百分比只在真实阶段完成后推进，不跑假计时器。
    const progress=(value,label)=>{
      loaded=Math.max(loaded,value);
      fill.style.transform=`scaleX(${loaded/100})`;
      pct.textContent=Math.round(loaded)+'%';
      track.setAttribute('aria-valuenow',String(Math.round(loaded)));
      if(label)text.textContent=label;
    };
    const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(resolve,24))));
    const wait=(promise,ms)=>Promise.race([
      Promise.resolve(promise).catch(()=>{}),
      new Promise(resolve=>setTimeout(resolve,ms))
    ]);
    progress(8,'正在唤醒湖面');
    layout(true);syncPalette();seedState();
    const lake=$('lake');
    await wait(lake.complete?lake.decode?.():new Promise(resolve=>{lake.onload=resolve;lake.onerror=resolve}),4000);
    await wait(document.fonts?.ready,2600);
    await frame();
    progress(24,'正在铺开星河');
    try{world.draw(S)}catch{}
    await frame();
    progress(42,'正在准备星光');
    const useGlass=readyForGlass();
    await frame();
    progress(62,'正在雕琢玻璃花瓣');
    if(useGlass){
      try{
        engine=crystalRose(glass);
        glass.addEventListener('webglcontextlost',e=>{
          e.preventDefault();usePortable()
        },{once:true})
      }catch{usePortable()}
    }else usePortable();
    layout(true);
    await frame();
    progress(82,'正在点亮玫瑰');
    // 真正画完第一帧才算加载完成，避免进度走完却仍是空白。
    try{engine.paint(S,quality)}catch{}
    await frame();
    progress(96,'湖面即将泛起涟漪');
    try{world.reflect(S);world.draw(S)}catch{}
    schedule();
    await frame();
    progress(100,'星光已就绪');
    if(mm.matches){finish();veil.classList.add('out');return}
    setTimeout(()=>{
      veil.classList.add('out');
      setTimeout(()=>beginGrowth(),380);
    },180);
  }
  document.addEventListener('visibilitychange',()=>{
    last=0;
    if(!document.hidden){invalid=true;schedule()}else{cancel();cancelAnimationFrame(raf)}
    if(musicWanted)audioPlayback()
  });
  let resizing;
  window.addEventListener('resize',()=>{
    cancelAnimationFrame(resizing);
    resizing=requestAnimationFrame(()=>layout(true))
  });
  start();
})();
