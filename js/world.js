/* ============================================================
   CHICKEN INVASION — the dawn forest, portal and sigils
   ============================================================ */
(function(){
  const CI = window.CI = window.CI || {};
  const U = CI.Utils;
  const W = CI.World = {};

  let scene=null, rootScene=null, sun=null, sunTarget=null, hemi=null, ambient=null;
  let portal=null, portalMesh=null;
  let giantTree=null;
  let mistSprites=[], motes=null, moteData=[], leaves=null, leafData=[];
  let grassMeshes=[], grassShaders=[], grassMats=[];
  let sunSprite=null, sunCore=null;
  let updateTime=0, campfire=null;
  let rainGeo=null, rainMesh=null, rainDrops=[];
  // 1 m water coverage grid built from the actual river mesh ribbon, so
  // "is water" never depends on low-lying dry terrain far from rivers.
  const WGRID_MIN=-240, WGRID_STEP=1, WGRID_N=480;
  let waterGrid=new Uint8Array(WGRID_N*WGRID_N);
  function riverCurve(riv){
    if(!riv._curve) riv._curve=new THREE.CatmullRomCurve3(riv.p.map(p=>new THREE.Vector3(p[0],0,p[1])),false,'catmullrom',0.3);
    return riv._curve;
  }
  const tmpV=new THREE.Vector3();
  const tmpV2=new THREE.Vector3();

  W.colliders=[];
  W.sigils=[];
  W.paths=[];
  W.boundsRadius=210;
  W.waterY=-0.18;
  W.rivers=[];
  W.bridges=[];
  W.workbenches=[];
  W.weather='dawn';
  W.spawnPos=new THREE.Vector3(0,0,25.5);
  W.clearings=[];
  W.rivers=[
    {p:[[-225,-74],[-160,-70],[-100,-72],[-50,-77],[0,-75],[62,-82],[118,-74],[174,-78],[225,-73]],width:8.2},
    {p:[[92,220],[88,160],[98,105],[90,50],[97,-4],[91,-58],[98,-112],[92,-164],[96,-220]],width:7.0}
  ];
  W.cabins=[];
  W.mapSeed=1;
  W.generation=0;
  W.terrainOffsetX=0;
  W.terrainOffsetZ=0;
  W.sigilPositions=[{x:-145,z:-71},{x:145,z:-98},{x:-48,z:154}];
  W.portalX=0;
  W.portalZ=-177;
  let generation=0;

  function rawHeight(x,z){
    const ox=W.terrainOffsetX||0, oz=W.terrainOffsetZ||0;
    x+=ox; z+=oz;
    let h=3.6
      +1.75*Math.sin(x*0.028)
      +2.35*Math.cos(z*0.024)
      +1.15*Math.sin((x+z)*0.016)
      +0.62*Math.sin(x*0.077+z*0.051)
      +0.38*Math.cos(x*0.14-z*0.11);
    h+=4.6*Math.exp(-(((x+62)*(x+62))+((z-58)*(z-58)))/4600);
    h+=5.2*Math.exp(-(((x-68)*(x-68))+((z-72)*(z-72)))/6200);
    h+=3.4*Math.exp(-(((x+98)*(x+98))+((z+88)*(z+88)))/5200);
    h+=2.4*Math.exp(-(((x-104)*(x-104))+((z+82)*(z+82)))/4200);
    h+=1.8*Math.exp(-((x*x)+((z+128)*(z+128)))/900);
    return h;
  }
  W.rawHeight=rawHeight;

  for(const c of W.clearings) c.y=rawHeight(c.x,c.z);

  function riverDistance(x,z,riv){
    let best=1e9;
    for(let i=1;i<riv.p.length;i++){
      best=Math.min(best,distToSegment(x,z,riv.p[i-1][0],riv.p[i-1][1],riv.p[i][0],riv.p[i][1]));
    }
    return best;
  }
  function carveRivers(x,z,h){
    for(const riv of W.rivers){
      const d=riverDistance(x,z,riv);
      const core=riv.width*0.55;
      const blend=blendFn(core,core+4.5,d);
      if(blend>0) h=U.lerp(h,-0.92,blend);
    }
    return h;
  }
  function blendFn(edge0,edge1,x){ const t=U.clamp((x-edge0)/(edge1-edge0),0,1); return 1-t*t*(3-2*t); }
  function baseHeight(x,z){
    let h=rawHeight(x,z);
    for(const c of W.clearings){
      const d=Math.hypot(x-c.x,z-c.z);
      if(d<c.r+10){
        const t=U.smoothstep(c.r,c.r+10,d);
        h=U.lerp(c.y,h,t);
      }
    }
    // Carve rivers after flattening clearings so rivers always stay real
    // water channels near sigils/camp instead of being filled by a clearing.
    return carveRivers(x,z,h);
  }
  W.baseHeight=baseHeight;
  function bridgeLocal(b,x,z){
    const dx=x-b.x, dz=z-b.z;
    const c=b.c!==undefined?b.c:Math.cos(-b.angle);
    const s=b.s!==undefined?b.s:Math.sin(-b.angle);
    return [dx*c-dz*s, dx*s+dz*c];
  }
  function bridgeProfileY(b,lz){
    const t=U.clamp(lz/b.length+0.5,0,1);
    return b.yMinus+(b.yPlus-b.yMinus)*t+b.arch*Math.sin(Math.PI*t);
  }
  W.bridgeProfileY=bridgeProfileY;
  W.height=function(x,z){
    for(const b of W.bridges){
      const q=bridgeLocal(b,x,z);
      if(Math.abs(q[0])<b.width*0.5 && Math.abs(q[1])<b.length*0.5) return bridgeProfileY(b,q[1]);
    }
    return baseHeight(x,z);
  };
  W.inWater=function(x,z){ return W.isWaterAt(x,z); };
  W.getBridgeAt=function(x,z){
    for(const b of W.bridges){
      const q=bridgeLocal(b,x,z);
      if(Math.abs(q[0])<b.width*0.5 && Math.abs(q[1])<b.length*0.5) return b;
    }
    return null;
  };
  W.isWaterAt=function(x,z){
    if(W.getBridgeAt(x,z)) return false;
    const gi=Math.floor((x-WGRID_MIN)/WGRID_STEP);
    const gj=Math.floor((z-WGRID_MIN)/WGRID_STEP);
    if(gi<0||gj<0||gi>=WGRID_N||gj>=WGRID_N) return false;
    if(!waterGrid[gj*WGRID_N+gi]) return false;
    return baseHeight(x,z) < W.waterY - 0.02;
  };
  W.waterGrid=waterGrid;
  W.nearestBridge=function(x,z){
    let best=null,bd=1e9;
    for(const b of W.bridges){
      const d=Math.hypot(x-b.x,z-b.z);
      if(d<bd){ bd=d; best=b; }
    }
    return {b:best,dist:bd};
  };
  function inBridge(x,z,pad=0){
    for(const b of W.bridges){
      const q=bridgeLocal(b,x,z);
      if(Math.abs(q[0])<b.width*0.5+pad && Math.abs(q[1])<b.length*0.5+pad) return true;
    }
    return false;
  }

  // ------------------------------------------------------------
  // Textures
  // ------------------------------------------------------------
  function makeScorchTexture(){
    const S=128,c=U.canvas(S,S),x=c.getContext('2d');
    x.clearRect(0,0,S,S);
    const g=x.createRadialGradient(S/2,S/2,4,S/2,S/2,S/2);
    g.addColorStop(0,'rgba(10,8,6,.95)');
    g.addColorStop(.5,'rgba(18,14,10,.65)');
    g.addColorStop(1,'rgba(20,15,10,0)');
    x.fillStyle=g; x.beginPath(); x.arc(S/2,S/2,S/2,0,7); x.fill();
    for(let i=0;i<45;i++){
      const a=Math.random()*7,r=Math.random()*S/2;
      x.fillStyle='rgba(10,8,6,'+(Math.random()*.35)+')';
      x.beginPath(); x.arc(S/2+Math.cos(a)*r,S/2+Math.sin(a)*r,1+Math.random()*5,0,7); x.fill();
    }
    return U.canvasTexture(c,1,1);
  }

  function makeBloodDropTexture(){
    // Bright spray sprites for hits: a cluster of separate drops, not a puff.
    const S=64,c=U.canvas(S,S),x=c.getContext('2d');
    x.clearRect(0,0,S,S);
    const drops=[[32,32,12,9,0.3],[17,18,6,4.5,-0.6],[46,16,5,4,0.8],[48,44,7,5.5,0.2],[15,44,4.5,3.5,-0.9],[30,50,4,3,0.1],[51,31,3.5,3,-0.2],[12,30,3,2.6,0.5]];
    for(const [dx,dy,rx,ry,rot] of drops){
      const g=x.createRadialGradient(dx-rx*0.3,dy-ry*0.3,0.5,dx,dy,rx);
      g.addColorStop(0,'rgba(244,38,28,1)');
      g.addColorStop(.55,'rgba(200,20,14,0.98)');
      g.addColorStop(1,'rgba(126,8,6,0.86)');
      x.fillStyle=g;
      x.beginPath(); x.ellipse(dx,dy,rx,ry,rot,0,7); x.fill();
    }
    return U.canvasTexture(c,1,1);
  }

  function makeBloodTexture(){
    const S=128,c=U.canvas(S,S),x=c.getContext('2d');
    x.clearRect(0,0,S,S);
    const g=x.createRadialGradient(S/2,S/2,2,S/2,S/2,S*0.46);
    g.addColorStop(0,'rgba(148,12,8,.98)');
    g.addColorStop(.5,'rgba(128,10,7,.94)');
    g.addColorStop(.8,'rgba(82,5,4,.62)');
    g.addColorStop(1,'rgba(60,2,2,0)');
    x.fillStyle=g; x.beginPath(); x.arc(S/2,S/2,S*0.46,0,7); x.fill();
    for(let i=0;i<30;i++){
      const a=Math.random()*7, r=S*(0.16+Math.random()*0.34);
      const rx=1+Math.random()*6;
      x.fillStyle='rgba('+((70+Math.random()*55)|0)+',5,4,'+(0.3+Math.random()*0.62)+')';
      x.beginPath();
      x.ellipse(S/2+Math.cos(a)*r,S/2+Math.sin(a)*r,rx,rx*(0.45+Math.random()*0.7),a,0,7);
      x.fill();
    }
    for(let i=0;i<9;i++){
      const a=Math.random()*7, r=S*(0.18+Math.random()*0.22);
      x.strokeStyle='rgba(82,4,3,'+(0.22+Math.random()*0.4)+')';
      x.lineWidth=1+Math.random()*2.6;
      x.beginPath();
      x.moveTo(S/2+Math.cos(a)*r*0.5,S/2+Math.sin(a)*r*0.5);
      x.lineTo(S/2+Math.cos(a)*r*1.45,S/2+Math.sin(a)*r*1.45);
      x.stroke();
    }
    return U.canvasTexture(c,1,1);
  }

  function makeShadowTexture(){
    const S=128,c=U.canvas(S,S),x=c.getContext('2d');
    const g=x.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);
    g.addColorStop(0,'rgba(6,8,6,.5)'); g.addColorStop(.55,'rgba(6,8,6,.22)'); g.addColorStop(1,'rgba(6,8,6,0)');
    x.fillStyle=g; x.fillRect(0,0,S,S);
    return U.canvasTexture(c,1,1);
  }

  function makeWaterTexture(){
    const S=512,c=U.canvas(S,S),x=c.getContext('2d');
    x.fillStyle='#1f3438'; x.fillRect(0,0,S,S);
    for(let i=0;i<180;i++){
      const y=Math.random()*S;
      x.strokeStyle='rgba(155,205,210,'+(0.02+Math.random()*0.09)+')';
      x.lineWidth=0.7+Math.random()*2;
      x.beginPath();
      for(let px=0;px<=S;px+=16){ x.lineTo(px,y+Math.sin(px*0.04+i)*3+Math.sin(px*0.011+i*2)*7); }
      x.stroke();
    }
    for(let i=0;i<90;i++){
      x.fillStyle='rgba(200,235,235,'+(Math.random()*0.05)+')';
      x.fillRect(Math.random()*S,Math.random()*S,2+Math.random()*18,1);
    }
    return U.canvasTexture(c,4,10);
  }

  function makeSunTexture(){
    const S=256,c=U.canvas(S,S),x=c.getContext('2d');
    const g=x.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);
    g.addColorStop(0,'rgba(255,248,225,1)');
    g.addColorStop(.08,'rgba(255,235,190,.98)');
    g.addColorStop(.25,'rgba(255,205,145,.4)');
    g.addColorStop(.6,'rgba(255,180,120,.08)');
    g.addColorStop(1,'rgba(255,170,100,0)');
    x.fillStyle=g; x.fillRect(0,0,S,S);
    return U.canvasTexture(c,1,1);
  }

  function makeSignTexture(lines, big){
    const Wd=512,Ht=256,c=U.canvas(Wd,Ht),x=c.getContext('2d');
    x.fillStyle='#4a3522'; x.fillRect(0,0,Wd,Ht);
    for(let i=0;i<160;i++){
      x.strokeStyle='rgba(30,20,12,'+(.1+Math.random()*.25)+')';
      x.lineWidth=1+Math.random()*4;
      const y=Math.random()*Ht; x.beginPath(); x.moveTo(0,y); x.bezierCurveTo(Wd*.3,y+Math.random()*8,Wd*.7,y-8,Wd,y); x.stroke();
    }
    x.strokeStyle='rgba(215,204,178,.55)'; x.lineWidth=4; x.strokeRect(12,12,Wd-24,Ht-24);
    x.fillStyle='#e9dfc6'; x.textAlign='center'; x.textBaseline='middle';
    x.font='700 '+(big?56:42)+'px Bahnschrift, Segoe UI, sans-serif';
    lines.forEach((l,i)=> x.fillText(l, Wd/2, Ht/2 + (i-(lines.length-1)/2)*(big?66:52)));
    x.globalAlpha=.35; x.fillStyle='#2a1a0c';
    for(let i=0;i<300;i++) x.fillRect(Math.random()*Wd,Math.random()*Ht,1,1);
    return U.canvasTexture(c,1,1);
  }

  function makeCampFlameTexture(){
    const c=U.canvas(128,256),x=c.getContext('2d');
    x.clearRect(0,0,128,256);
    const g=x.createLinearGradient(0,256,0,12);
    g.addColorStop(0,'rgba(118,22,4,0.94)');
    g.addColorStop(0.25,'rgba(230,68,8,0.92)');
    g.addColorStop(0.62,'rgba(255,154,28,0.78)');
    g.addColorStop(1,'rgba(255,220,117,0.03)');
    x.fillStyle=g;
    x.beginPath();
    x.moveTo(64,254);
    x.bezierCurveTo(22,218,49,185,39,153);
    x.bezierCurveTo(31,128,49,108,58,87);
    x.bezierCurveTo(67,63,54,38,77,8);
    x.bezierCurveTo(79,48,115,68,99,117);
    x.bezierCurveTo(126,157,107,218,64,254);
    x.closePath(); x.fill();
    const core=x.createLinearGradient(64,240,64,48);
    core.addColorStop(0,'rgba(255,111,12,0.78)');
    core.addColorStop(0.55,'rgba(255,205,74,0.68)');
    core.addColorStop(1,'rgba(255,244,181,0)');
    x.fillStyle=core;
    x.beginPath(); x.moveTo(64,239);
    x.bezierCurveTo(46,197,72,177,62,149);
    x.bezierCurveTo(56,128,76,108,75,77);
    x.bezierCurveTo(101,123,91,153,100,177);
    x.bezierCurveTo(100,204,82,229,64,239); x.closePath(); x.fill();
    return U.canvasTexture(c,1,1);
  }

  W.initTextures = function(){
    if(CI.TEX) return;
    CI.TEX = {
      ground: U.makeGroundTexture(),
      path: U.makePathTexture(),
      leaf: U.makeLeafPatchTexture(),
      autumnLeaf: U.makeAutumnLeafTexture(),
      turkeyFeather: U.makeTurkeyFeatherTexture(),
      grass: U.makeGrassTexture(),
      bark: U.makeBarkTexture(),
      feather: U.makeFeatherTexture(),
      glow: U.makeGlowTexture(),
      flare: U.makeFlareTexture(),
      smoke: U.makeSmokeTexture(),
      mist: U.makeMistTexture(),
      cloud: U.makeCloudTexture(),
      rune: U.makeRuneTexture(),
      scorch: makeScorchTexture(),
      blood: makeBloodTexture(),
      bloodDrop: makeBloodDropTexture(),
      shadow: makeShadowTexture(),
      water: makeWaterTexture(),
      sun: makeSunTexture()
    };
  };

  // ------------------------------------------------------------
  // Paths
  // ------------------------------------------------------------
  function distToSegment(px,pz,ax,az,bx,bz){
    const dx=bx-ax, dz=bz-az;
    const l2=dx*dx+dz*dz;
    let t=l2?((px-ax)*dx+(pz-az)*dz)/l2:0;
    t=U.clamp(t,0,1);
    return Math.hypot(px-(ax+dx*t), pz-(az+dz*t));
  }
  W.distToPath = function(x,z){
    let d=1e9;
    for(const path of W.paths){
      for(let i=1;i<path.length;i++){
        d=Math.min(d,distToSegment(x,z,path[i-1][0],path[i-1][1],path[i][0],path[i][1]));
        if(d<1e-4) return 0;
      }
    }
    return d;
  };
  function inClearing(x,z,pad=0){
    for(const c of W.clearings){
      if(Math.hypot(x-c.x,z-c.z) < c.r+pad) return true;
    }
    return false;
  }

  function buildPathRibbon(points, width){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p[0],0,p[1])),false,'catmullrom',0.3);
    const N=Math.max(30,Math.floor(curve.getLength()/1.2));
    const pos=[], uv=[], idx=[];
    let dist=0;
    let prev=null;
    for(let i=0;i<=N;i++){
      const t=i/N;
      const p=curve.getPoint(t);
      const tan=curve.getTangent(t);
      const nx=-tan.z, nz=tan.x;
      const w=width*(0.82+0.18*Math.sin(t*17))*0.5;
      if(prev) dist+=p.distanceTo(prev);
      prev=p;
      const yy=W.height(p.x,p.z)+0.035;
      pos.push(p.x+nx*w,yy,p.z+nz*w, p.x-nx*w,yy,p.z-nz*w);
      uv.push(0,dist/4, 1,dist/4);
      if(i<N){
        const a=i*2;
        idx.push(a,a+1,a+2, a+1,a+3,a+2);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat=new THREE.MeshStandardMaterial({map:CI.TEX.path, roughness:1, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1, transparent:true, opacity:0.92, depthWrite:false});
    const mesh=new THREE.Mesh(geo,mat);
    mesh.receiveShadow=true;
    scene.add(mesh);
  }

  // ------------------------------------------------------------
  // Sky
  // ------------------------------------------------------------
  function buildSky(){
    const sunDir=new THREE.Vector3(0.58,0.2,-0.79).normalize();
    W.sunDir=sunDir;
    const skyMat=new THREE.ShaderMaterial({
      uniforms:{
        topColor:{value:new THREE.Color(0x5a86a6)},
        midColor:{value:new THREE.Color(0x9eb5bf)},
        horizonColor:{value:new THREE.Color(0xe0c5a4)},
        groundColor:{value:new THREE.Color(0x9aa39c)},
        sunColor:{value:new THREE.Color(0xffd7a0)},
        sunDir:{value:sunDir}
      },
      vertexShader:`varying vec3 vDir; void main(){ vDir=normalize((modelMatrix*vec4(position,1.0)).xyz); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader:`
        varying vec3 vDir; uniform vec3 topColor,midColor,horizonColor,groundColor,sunColor,sunDir;
        void main(){
          float h=vDir.y;
          vec3 col=horizonColor;
          col=mix(col,midColor,smoothstep(0.0,0.24,h));
          col=mix(col,topColor,smoothstep(0.22,0.72,h));
          float below=1.0-smoothstep(-0.32,0.0,h);
          col=mix(col,groundColor,below);
          float sd=max(dot(vDir,sunDir),0.0);
          col+=(sunColor*0.9)*pow(sd,12.0)*0.35;
          col+=(sunColor*1.6)*pow(sd,90.0)*0.9;
          col+=(sunColor*2.5)*pow(sd,700.0);
          // subtle vertical haze
          col=mix(col,horizonColor,exp(-abs(h)*12.0)*0.18);
          gl_FragColor=vec4(col,1.0);
        }`,
      side:THREE.BackSide, depthWrite:false, depthTest:false, fog:false, toneMapped:false
    });
    const sky=new THREE.Mesh(new THREE.SphereGeometry(450,32,20),skyMat);
    sky.frustumCulled=false; sky.renderOrder=-100;
    W.skyMat=skyMat;
    scene.add(sky);

    // sun sprites
    const sunPos=sunDir.clone().multiplyScalar(380);
    const sunMat=new THREE.SpriteMaterial({map:CI.TEX.sun,transparent:true,opacity:0.9,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,fog:false,toneMapped:false});
    sunSprite=new THREE.Sprite(sunMat); sunSprite.position.copy(sunPos); sunSprite.scale.set(95,95,1); sunSprite.renderOrder=-90; scene.add(sunSprite);
    const coreMat=new THREE.SpriteMaterial({map:CI.TEX.flare,transparent:true,opacity:0.95,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,fog:false,toneMapped:false});
    sunCore=new THREE.Sprite(coreMat); sunCore.position.copy(sunDir.clone().multiplyScalar(375)); sunCore.scale.set(26,26,1); sunCore.renderOrder=-89; scene.add(sunCore);

    // thin clouds near horizon
    const cloudMat=new THREE.SpriteMaterial({map:CI.TEX.cloud,transparent:true,opacity:0.34,depthWrite:false,fog:false,toneMapped:false,color:0xd5cfc4});
    for(let i=0;i<12;i++){
      const s=new THREE.Sprite(cloudMat.clone());
      const a=U.rand(-Math.PI,Math.PI);
      const r=U.rand(250,380);
      s.position.set(Math.cos(a)*r, U.rand(28,85), Math.sin(a)*r);
      s.scale.set(U.rand(90,190),U.rand(16,34),1);
      s.material.opacity=U.rand(0.08,0.22);
      scene.add(s);
    }
  }

  function buildLights(){
    const sunDir=W.sunDir;
    hemi=new THREE.HemisphereLight(0xc0d8e5,0x493728,0.78);
    scene.add(hemi);
    ambient=new THREE.AmbientLight(0x9aada9,0.24); scene.add(ambient);
    sun=new THREE.DirectionalLight(0xffd4a0,1.42);
    sun.position.copy(sunDir).multiplyScalar(70);
    sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);
    sun.shadow.camera.near=1;
    sun.shadow.camera.far=180;
    sun.shadow.camera.left=-46;
    sun.shadow.camera.right=46;
    sun.shadow.camera.top=46;
    sun.shadow.camera.bottom=-46;
    sun.shadow.bias=-0.0005;
    sun.shadow.normalBias=0.02;
    sunTarget=new THREE.Object3D(); scene.add(sunTarget);
    sun.target=sunTarget;
    scene.add(sun);
  }

  // ------------------------------------------------------------
  // Weather / time-of-day presets (chosen from the map seed)
  // ------------------------------------------------------------
  function applyWeather(){
    const P={
      dawn: {fog:0xb6c4c2, density:0.0118, bg:0xa9bbc0, sun:0xffd4a0, sunI:1.42, hemi:0.78, amb:0.24, top:0x5a86a6, mid:0x9eb5bf, hor:0xe0c5a4, sunOp:0.9, coreOp:0.95},
      fog:  {fog:0xb7c2bb, density:0.0205, bg:0xa9b4b2, sun:0xffd8b0, sunI:0.98, hemi:0.86, amb:0.27, top:0x6d8792, mid:0xa9b7ba, hor:0xcdc6b4, sunOp:0.48, coreOp:0.52},
      dusk: {fog:0x8f7f8c, density:0.0132, bg:0x9a8b9a, sun:0xff9a6a, sunI:1.06, hemi:0.64, amb:0.19, top:0x2f3f66, mid:0x7d6a80, hor:0xe08a64, sunOp:0.85, coreOp:0.90},
      storm:{fog:0x7f8c88, density:0.0162, bg:0x849391, sun:0xc7d6de, sunI:0.74, hemi:0.62, amb:0.20, top:0x3f515c, mid:0x6f8087, hor:0x99a49f, sunOp:0.2, coreOp:0.22}
    };
    const p=P[W.weather]||P.dawn;
    if(rootScene){
      rootScene.fog.color.setHex(p.fog); rootScene.fog.density=p.density;
      rootScene.background.setHex(p.bg);
    }
    const sky=W.skyMat;
    if(sky&&sky.uniforms){
      sky.uniforms.topColor.value.setHex(p.top);
      sky.uniforms.midColor.value.setHex(p.mid);
      sky.uniforms.horizonColor.value.setHex(p.hor);
    }
    if(sun){ sun.color.setHex(p.sun); sun.intensity=p.sunI; }
    if(hemi) hemi.intensity=p.hemi;
    if(ambient) ambient.intensity=p.amb;
    if(sunSprite) sunSprite.material.opacity=p.sunOp;
    if(sunCore) sunCore.material.opacity=p.coreOp;
    W.weatherLabel={dawn:'РАССВЕТ',fog:'ТУМАН',dusk:'СУМЕРКИ',storm:'ГРОЗА'}[W.weather]||'РАССВЕТ';
    // rain streaks for the storm preset
    rainGeo=null; rainMesh=null; rainDrops=[];
    if(W.weather==='storm' && scene){
      const N=420, pos=new Float32Array(N*6);
      for(let i=0;i<N;i++){
        rainDrops.push({x:(Math.random()-.5)*80, z:(Math.random()-.5)*80, y:Math.random()*18, len:0.5+Math.random()*0.7});
      }
      rainGeo=new THREE.BufferGeometry();
      rainGeo.setAttribute('position',new THREE.BufferAttribute(pos,3));
      const mat=new THREE.LineBasicMaterial({color:0xb8d2de,transparent:true,opacity:0.26,depthWrite:false,toneMapped:false});
      rainMesh=new THREE.LineSegments(rainGeo,mat); rainMesh.frustumCulled=false; scene.add(rainMesh);
    }
  }

  // ------------------------------------------------------------
  // Ground + props
  // ------------------------------------------------------------
  function buildGround(){
    const geo=new THREE.PlaneGeometry(480,480,260,260);
    geo.rotateX(-Math.PI/2);
    const pos=geo.attributes.position;
    const colors=new Float32Array(pos.count*3);
    const col=new THREE.Color();
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i), z=pos.getZ(i);
      const y=baseHeight(x,z);
      pos.setY(i,y);
      const wet=U.clamp((1.5-y)/2.2,0,1);
      const high=U.clamp((y-6)/5,0,1);
      col.setRGB(0.78+high*0.1,0.72+high*0.09,0.62+high*0.07);
      col.lerp(new THREE.Color(0.42,0.47,0.40),wet*0.55);
      col.lerp(new THREE.Color(0.56,0.58,0.42),high*0.28);
      colors[i*3]=col.r; colors[i*3+1]=col.g; colors[i*3+2]=col.b;
    }
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
    geo.computeVertexNormals();
    const mat=new THREE.MeshStandardMaterial({map:CI.TEX.ground,roughness:1,metalness:0,vertexColors:true});
    const ground=new THREE.Mesh(geo,mat);
    ground.receiveShadow=true;
    scene.add(ground);

    // large soft shadows under tree clusters
    const shadowGeo=new THREE.PlaneGeometry(1,1); shadowGeo.rotateX(-Math.PI/2);
    const shadowMat=new THREE.MeshBasicMaterial({map:CI.TEX.shadow,transparent:true,opacity:0.55,depthWrite:false,color:0x0a0d09});
    const shadows=new THREE.InstancedMesh(shadowGeo,shadowMat,180);
    const dummy=new THREE.Object3D();
    for(let i=0;i<180;i++){
      dummy.position.set(0,-999,0); dummy.updateMatrix(); shadows.setMatrixAt(i,dummy.matrix);
    }
    shadows.userData.dummy=dummy;
    shadows.frustumCulled=false;
    scene.add(shadows);
    W.shadowMesh=shadows;
  }

  function buildWater(){
    W.waterMats=[];
    waterGrid.fill(0);
    const surf=W.waterY+0.02;
    function pointInTri(px,pz,ax,az,bx,bz,cx,cz){
      const d1=(px-bx)*(az-bz)-(ax-bx)*(pz-bz);
      const d2=(px-cx)*(bz-cz)-(bx-cx)*(pz-cz);
      const d3=(px-ax)*(cz-az)-(cx-ax)*(pz-az);
      const hasNeg=(d1<0)||(d2<0)||(d3<0), hasPos=(d1>0)||(d2>0)||(d3>0);
      return !(hasNeg&&hasPos);
    }
    function markWaterQuad(p0,p1,p2,p3){
      const minX=Math.min(p0[0],p1[0],p2[0],p3[0]), maxX=Math.max(p0[0],p1[0],p2[0],p3[0]);
      const minZ=Math.min(p0[1],p1[1],p2[1],p3[1]), maxZ=Math.max(p0[1],p1[1],p2[1],p3[1]);
      const i0=Math.max(0,Math.floor((minX-WGRID_MIN)/WGRID_STEP));
      const i1=Math.min(WGRID_N-1,Math.floor((maxX-WGRID_MIN)/WGRID_STEP));
      const j0=Math.max(0,Math.floor((minZ-WGRID_MIN)/WGRID_STEP));
      const j1=Math.min(WGRID_N-1,Math.floor((maxZ-WGRID_MIN)/WGRID_STEP));
      for(let j=j0;j<=j1;j++){
        const pz=WGRID_MIN+(j+0.5)*WGRID_STEP;
        for(let i=i0;i<=i1;i++){
          const px=WGRID_MIN+(i+0.5)*WGRID_STEP;
          if(pointInTri(px,pz,p0[0],p0[1],p1[0],p1[1],p2[0],p2[1]) ||
             pointInTri(px,pz,p0[0],p0[1],p2[0],p2[1],p3[0],p3[1])){
            waterGrid[j*WGRID_N+i]=1;
          }
        }
      }
    }
    for(let r=0;r<W.rivers.length;r++){
      const riv=W.rivers[r];
      const curve=riverCurve(riv);
      const N=Math.max(40,Math.floor(curve.getLength()/3));
      const pos=[],uv=[],idx=[];
      const sections=[];
      const maxBank=riv.width*0.5+3.4;
      function bankWidth(p,nx,nz,side){
        let lo=0,hi=maxBank;
        const heightAt=d=>baseHeight(p.x+nx*d*side,p.z+nz*d*side);
        if(heightAt(hi)<surf) return hi;
        for(let k=0;k<11;k++){
          const mid=(lo+hi)*0.5;
          if(heightAt(mid)<surf) lo=mid; else hi=mid;
        }
        return U.clamp((lo+hi)*0.5,riv.width*0.3,hi);
      }
      for(let i=0;i<=N;i++){
        const t=i/N, p=curve.getPoint(t), tan=curve.getTangent(t);
        const nx=-tan.z, nz=tan.x;
        sections.push({p,nx,nz,left:bankWidth(p,nx,nz,1),right:bankWidth(p,nx,nz,-1),dist:i?sections[i-1].dist+p.distanceTo(sections[i-1].p):0});
      }
      for(let i=0;i<=N;i++){
        const s=sections[i],prev=sections[Math.max(0,i-1)],next=sections[Math.min(N,i+1)];
        const left=(prev.left+2*s.left+next.left)*0.25;
        const right=(prev.right+2*s.right+next.right)*0.25;
        pos.push(s.p.x+s.nx*left,surf,s.p.z+s.nz*left, s.p.x-s.nx*right,surf,s.p.z-s.nz*right);
        uv.push(0,s.dist/8, 1,s.dist/8);
        if(i<N){ const a=i*2; idx.push(a,a+1,a+2,a+1,a+3,a+2); }
      }
      for(let i=0;i<N;i++){
        const o=i*6, o2=(i+1)*6;
        const L0=[pos[o],pos[o+2]], R0=[pos[o+3],pos[o+5]];
        const L1=[pos[o2],pos[o2+2]], R1=[pos[o2+3],pos[o2+5]];
        markWaterQuad(L0,R0,R1,L1);
      }
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(idx); geo.computeVertexNormals();
      const mat=new THREE.MeshStandardMaterial({map:CI.TEX.water,transparent:true,opacity:0.74,roughness:0.52,metalness:0.06,color:0x829e9a,depthWrite:false,side:THREE.DoubleSide});
      const mesh=new THREE.Mesh(geo,mat); mesh.renderOrder=1; scene.add(mesh);
      W.waterMats.push({mat,mesh});
      // dark riverbed overlay
      const bed=new THREE.Mesh(geo.clone(),new THREE.MeshStandardMaterial({color:0x1c2a28,roughness:1,transparent:true,opacity:0.5,depthWrite:false,side:THREE.DoubleSide}));
      bed.position.y=-0.94; bed.renderOrder=0; scene.add(bed);
    }
  }

  // ------------------------------------------------------------
  // Bridges: placed automatically across the river curves, perpendicular
  // to the flow, with landings on dry banks and a gentle arched profile.
  // ------------------------------------------------------------
  function planBridge(rivIdx,param,jitter,width,kind){
    const riv=W.rivers[rivIdx];
    const curve=riverCurve(riv);
    const target=param+jitter;
    const sampleT=t=>{
      const p=curve.getPoint(t);
      const tan=curve.getTangent(t);
      let tx=tan.x, tz=tan.z;
      const tl=Math.hypot(tx,tz)||1; tx/=tl; tz/=tl;
      let ax=-tz, az=tx;
      if(rivIdx===0){ if(az<0){ ax=-ax; az=-az; } }
      else { if(ax<0){ ax=-ax; az=-az; } }
      const bankDist=sign=>{
        const maxSpan=riv.width*0.5+3.4+4; // river ribbon half-width + a little landing
        let dry=0;
        for(let d=0.5;d<=maxSpan;d+=0.5){
          const h=baseHeight(p.x+ax*sign*d, p.z+az*sign*d);
          if(h>W.waterY+0.4){ dry+=0.5; if(dry>=1.5) return d; }
          else dry=0;
        }
        return maxSpan;
      };
      const dPlus=bankDist(1), dMinus=bankDist(-1);
      const margin=2.2;
      const eP={x:p.x+ax*(dPlus+margin), z:p.z+az*(dPlus+margin)};
      const eM={x:p.x-ax*(dMinus+margin), z:p.z-az*(dMinus+margin)};
      const length=Math.hypot(eP.x-eM.x,eP.z-eM.z);
      const cx=(eP.x+eM.x)/2, cz=(eP.z+eM.z)/2;
      const ux=(eP.x-eM.x)/length, uz=(eP.z-eM.z)/length;
      const angle=Math.atan2(-ux,uz);
      const yPlus=Math.max(baseHeight(eP.x,eP.z)+0.14, W.waterY+0.06);
      const yMinus=Math.max(baseHeight(eM.x,eM.z)+0.14, W.waterY+0.06);
      const avg=(yPlus+yMinus)/2;
      const arch=0.26+Math.max(0,W.waterY+0.7-avg);
      return {
        x:cx, z:cz, angle, length, width, kind:kind||null,
        ax:ux, az:uz, c:Math.cos(-angle), s:Math.sin(-angle),
        yPlus, yMinus, arch, deckY:Math.max(yPlus,yMinus)+arch, group:null,
        _valid: baseHeight(p.x,p.z)<W.waterY-0.14 && length>7 &&
          Math.hypot(eP.x,eP.z)<W.boundsRadius-1 && Math.hypot(eM.x,eM.z)<W.boundsRadius-1
      };
    };
    // Pick the nearest point on the river to the target parameter; if the
    // channel is shallow/dry there, slide along the river by a few metres.
    const shifts=[0,16,-16,32,-32,48,-48];
    let chosen=null;
    for(const sh of shifts){
      const want=target+sh;
      const N=260;
      let bestT=0, bestDiff=1e9;
      for(let i=0;i<=N;i++){
        const t=i/N, p=curve.getPoint(t);
        const val=rivIdx===0?p.x:p.z;
        const diff=Math.abs(val-want);
        if(diff<bestDiff){ bestDiff=diff; bestT=t; }
      }
      const cand=sampleT(bestT);
      if(cand._valid){ chosen=cand; break; }
      if(!chosen) chosen=cand;
    }
    delete chosen._valid;
    const b=chosen;
    W.bridges.push(b);
    if(kind){
      if(kind==='main') W.mainBridge=b;
      else if(kind==='left') W.leftBridge=b;
      else if(kind==='rightSouth') W.rightSouthBridge=b;
      else if(kind==='rightNorth') W.rightNorthBridge=b;
    }
    return b;
  }

  function buildBridgeVisual(b){
    const g=new THREE.Group();
    g.position.set(b.x,0,b.z); g.rotation.y=-b.angle;
    const wood=new THREE.MeshStandardMaterial({map:CI.TEX.bark,color:0x4a301b,roughness:0.95,metalness:0});
    const darkWood=new THREE.MeshStandardMaterial({color:0x24170d,roughness:0.95});
    const deckTopY=t=>b.yMinus+(b.yPlus-b.yMinus)*t+b.arch*Math.sin(Math.PI*t);
    const segs=Math.max(8,Math.round(b.length/1.5));
    const dz=b.length/segs;
    for(let i=0;i<segs;i++){
      const z=-b.length/2+(i+0.5)*dz;
      const t=(i+0.5)/segs;
      const y=deckTopY(t);
      const deck=new THREE.Mesh(new THREE.BoxGeometry(b.width,0.14,dz+0.06),wood);
      deck.position.set(0,y-0.02,z); deck.castShadow=true; deck.receiveShadow=true; g.add(deck);
      const seam=new THREE.Mesh(new THREE.BoxGeometry(b.width*0.98,0.025,0.07),darkWood);
      seam.position.set(0,y+0.055,z-dz*0.5); g.add(seam);
      for(const side of [-1,1]){
        const rx=side*(b.width*0.5-0.13);
        const rail=new THREE.Mesh(new THREE.BoxGeometry(0.11,0.13,dz+0.08),darkWood);
        rail.position.set(rx,y+0.94,z); rail.castShadow=true; g.add(rail);
        const mid=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.07,dz+0.08),darkWood);
        mid.position.set(rx,y+0.55,z); g.add(mid);
        if(i%2===0){
          const post=new THREE.Mesh(new THREE.BoxGeometry(0.13,1.02,0.13),darkWood);
          post.position.set(rx,y+0.48,z-dz*0.3); post.castShadow=true; g.add(post);
        }
      }
    }
    for(const t of [0.24,0.5,0.76]){
      const z=-b.length/2+b.length*t;
      const y=deckTopY(t);
      const len=Math.max(1.2,y+2.2);
      for(const side of [-1,1]){
        const post=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.23,len,7),darkWood);
        post.position.set(side*(b.width*0.32),y-len*0.5-0.05,z); post.castShadow=true; g.add(post);
      }
    }
    for(const end of [-1,1]){
      const t=end>0?1-0.45/b.length:0.45/b.length;
      const y=deckTopY(t)+0.03;
      const z=end*(b.length*0.5-0.45);
      for(const side of [-1,1]){
        const px=side*(b.width*0.5-0.34);
        const post=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.075,1.35,6),darkWood);
        post.position.set(px,y+0.67,z); post.castShadow=true; g.add(post);
        const lamp=new THREE.Mesh(new THREE.BoxGeometry(0.17,0.21,0.17),CI.Models.basic(0xffb15a));
        lamp.position.set(px,y+1.42,z); g.add(lamp);
        const cap=new THREE.Mesh(new THREE.ConeGeometry(0.12,0.09,6),darkWood);
        cap.position.set(px,y+1.57,z); g.add(cap);
        const gl=CI.Models.glowSprite(0xffb15a,1.35,0.45);
        gl.position.set(px,y+1.42,z); g.add(gl);
      }
    }
    mergeStaticGroup(g);
    scene.add(g);
    b.group=g;
  }

  function buildBridges(){
    W.bridges.length=0;
    W.mainBridge=null; W.leftBridge=null; W.rightSouthBridge=null; W.rightNorthBridge=null;
    const rng=U.makeRng((W.mapSeed+4242)>>>0);
    // river 0 flows west-east around z≈-75
    const river0=[
      {param:W.bridgeMainX||0, jitter:0, width:6.1, kind:'main'},
      {param:W.bridgeLeftX||-98, jitter:0, width:5.8, kind:'left'},
      {param:-182, jitter:4, width:5.5},
      {param:-140, jitter:4, width:5.6},
      {param:-48, jitter:5, width:5.7},
      {param:46, jitter:5, width:5.7},
      {param:138, jitter:5, width:5.9, kind:'rightNorth'},
      {param:184, jitter:3, width:5.5}
    ];
    // river 1 flows north-south around x≈93
    const river1=[
      {param:168, jitter:4, width:5.5},
      {param:112, jitter:5, width:5.7},
      {param:58, jitter:4, width:5.7},
      {param:6, jitter:3, width:6.0, kind:'rightSouth'},
      {param:-42, jitter:4, width:5.7},
      {param:-122, jitter:5, width:5.8},
      {param:-174, jitter:3, width:5.5}
    ];
    for(const s of river0) planBridge(0,s.param,(rng()*2-1)*s.jitter,s.width,s.kind);
    for(const s of river1) planBridge(1,s.param,(rng()*2-1)*s.jitter,s.width,s.kind);
    W.bridgeSpecs=W.bridges.map(b=>[b.x,b.z,b.angle,b.length,b.width]);
    for(const b of W.bridges) buildBridgeVisual(b);
  }

  function bridgePathPoints(b,fromX,fromZ){
    const ext=1.6;
    const eP={x:b.x+b.ax*(b.length*0.5+ext), z:b.z+b.az*(b.length*0.5+ext)};
    const eM={x:b.x-b.ax*(b.length*0.5+ext), z:b.z-b.az*(b.length*0.5+ext)};
    const cP={x:b.x+b.ax*(b.length*0.28), z:b.z+b.az*(b.length*0.28)};
    const cM={x:b.x-b.ax*(b.length*0.28), z:b.z-b.az*(b.length*0.28)};
    const dP=Math.hypot(eP.x-fromX,eP.z-fromZ), dM=Math.hypot(eM.x-fromX,eM.z-fromZ);
    if(dP<=dM) return [[eP.x,eP.z],[cP.x,cP.z],[cM.x,cM.z],[eM.x,eM.z]];
    return [[eM.x,eM.z],[cM.x,cM.z],[cP.x,cP.z],[eP.x,eP.z]];
  }

  function buildPaths(){
    const sig0=W.sigilPositions[0]||{x:-145,z:-60};
    const sig1=W.sigilPositions[1]||{x:145,z:-104};
    const sig2=W.sigilPositions[2]||{x:-48,z:154};
    const main=[[0,26],[7,12],[-4,-4],[4,-19],[-2,-35],[-4,-52]];
    if(W.mainBridge){
      const prev=main[main.length-1];
      main.push(...bridgePathPoints(W.mainBridge,prev[0],prev[1]));
    }
    main.push([-5,-104],[2,-133],[-3,-158],[W.portalX||0,W.portalZ||-177]);
    // west trail to sigil 0 stays on the camp side of the horizontal river
    const left=[[-2,-34],[-26,-43],[-58,-52],[-88,-56],[-112,-55],[sig0.x,sig0.z]];
    // east trail to sigil 1: south bridge over the vertical river, then
    // the north-east bridge over the horizontal river
    const right=[[2,10],[26,16],[56,11]];
    if(W.rightSouthBridge){
      const prev=right[right.length-1];
      right.push(...bridgePathPoints(W.rightSouthBridge,prev[0],prev[1]));
    }
    right.push([118,4],[130,-22],[134,-48]);
    if(W.rightNorthBridge){
      const prev=right[right.length-1];
      right.push(...bridgePathPoints(W.rightNorthBridge,prev[0],prev[1]));
    }
    right.push([143,-92],[sig1.x,sig1.z]);
    const back=[[0,24],[-14,48],[-26,82],[-39,119],[sig2.x,sig2.z]];
    W.paths.push(main,left,right,back);
    buildPathRibbon(main,3.1);
    buildPathRibbon(left,2.4);
    buildPathRibbon(right,2.4);
    buildPathRibbon(back,2.3);
  }

  function buildClearings(){
    // waystones at forks / bridge approaches
    const stoneMat=CI.Models.M.stone;
    for(const [x,z,rot] of [[-9,7,0.4],[5,-25,-0.3],[-7,-92,0.6],[8,-144,-0.4]]){
      const g=new THREE.Group(); g.position.set(x,W.height(x,z),z); g.rotation.y=rot; scene.add(g);
      const m=new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.3,1.5,5),stoneMat); m.position.y=0.75; m.castShadow=true; g.add(m);
      const rune=new THREE.Mesh(new THREE.PlaneGeometry(0.16,0.4),CI.Models.basic(0xff8a3c)); rune.position.set(0,1.05,0.2); g.add(rune);
    }
  }

  // ------------------------------------------------------------
  // Trees
  // ------------------------------------------------------------
  function buildForest(){
    const rng=U.makeRng((W.mapSeed+20261213)>>>0);
    const variants=[];
    for(let i=0;i<6;i++) variants.push({geo:CI.Models.buildTreeGeometry(W.mapSeed+6100+i*97,i), list:[]});
    const barkMat=CI.Models.mat(0x756047,{map:CI.TEX.bark,bumpMap:CI.TEX.bark,bumpScale:0.065,roughness:0.96,metalness:0});
    const treePositions=[];
    let tries=0;
    while(treePositions.length<1080 && tries<48000){
      tries++;
      const a=rng()*Math.PI*2;
      const r=18+Math.pow(rng(),0.7)*192;
      const x=Math.cos(a)*r, z=Math.sin(a)*r;
      if(inClearing(x,z,0.5)) continue;
      if(W.distToPath(x,z)<3.1 || inBridge(x,z,2.5)) continue;
      let wet=false;
      for(const riv of W.rivers){ if(riverDistance(x,z,riv)<riv.width*0.6+3){wet=true;break;} }
      if(wet) continue;
      let tooClose=false;
      for(const t of treePositions){ if(Math.hypot(t.x-x,t.z-z)<2.7){tooClose=true;break;} }
      if(tooClose) continue;
      treePositions.push({x,z,y:baseHeight(x,z),scale:0.68+rng()*0.92,rot:rng()*Math.PI*2,variant:Math.floor(rng()*variants.length)});
      W.colliders.push({x,z,r:0.36*0.9+0.24,type:'tree'});
    }
    // boundary thicket
    for(let i=0;i<240;i++){
      const a=rng()*Math.PI*2;
      const r=210+rng()*28;
      const x=Math.cos(a)*r, z=Math.sin(a)*r;
      treePositions.push({x,z,y:baseHeight(x,z),scale:1.0+rng()*0.9,rot:rng()*Math.PI*2,variant:Math.floor(rng()*variants.length),far:true});
    }
    for(const p of treePositions) variants[p.variant].list.push(p);
    const dummy=new THREE.Object3D();
    for(const v of variants){
      if(!v.list.length) continue;
      const im=new THREE.InstancedMesh(v.geo,barkMat,v.list.length);
      im.castShadow=true; im.receiveShadow=true; im.frustumCulled=false;
      v.list.forEach((p,i)=>{
        dummy.position.set(p.x,p.y||0,p.z);
        dummy.rotation.set(0,p.rot,0);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        im.setMatrixAt(i,dummy.matrix);
      });
      scene.add(im);
    }
    W.treePositions=treePositions;
    buildCanopyLeaves(treePositions,rng);

    // tree shadow decals on ground for nearby trees
    const dummy2=new THREE.Object3D();
    const sm=W.shadowMesh;
    if(sm){
      let idx=0;
      for(const p of treePositions){
        if(idx>=180) break;
        if(p.far) continue;
        dummy2.position.set(p.x,baseHeight(p.x,p.z)+0.03,p.z);
        dummy2.rotation.set(-Math.PI/2,0,p.rot);
        dummy2.scale.set(3.2*p.scale,3.2*p.scale,1);
        dummy2.updateMatrix(); sm.setMatrixAt(idx++,dummy2.matrix);
      }
      sm.instanceMatrix.needsUpdate=true;
    }
  }

  function buildCanopyLeaves(treePositions,rng){
    // Sparse golden/olive leaf clusters give the bare dawn forest a warmer
    // Serious-Sam-like silhouette without hiding the mist or tree trunks.
    const geo=new THREE.PlaneGeometry(0.42,0.82,2,6);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const y=U.clamp(p.getY(i)+0.41,0,0.82);
      const taper=Math.sin((y/0.82)*Math.PI*0.88)*0.82+0.12;
      p.setX(i,p.getX(i)*taper);
      p.setZ(i,Math.sin(y*3.1)*0.025);
    }
    geo.translate(0,0.41,0);
    geo.computeVertexNormals();
    const mat=new THREE.MeshStandardMaterial({
      map:CI.TEX.autumnLeaf, alphaTest:0.18, side:THREE.DoubleSide,
      roughness:0.93, metalness:0, vertexColors:true
    });
    const leaves=new THREE.InstancedMesh(geo,mat,2600);
    const dummy=new THREE.Object3D();
    const colors=[
      new THREE.Color(0x9a6a37), new THREE.Color(0xb07d3f),
      new THREE.Color(0x7d7542), new THREE.Color(0x935438),
      new THREE.Color(0xb08a4d)
    ];
    let idx=0;
    for(const tree of treePositions){
      if(tree.far || rng()>0.68) continue;
      const n=7+rng.int(0,8), sc=tree.scale;
      for(let j=0;j<n && idx<2600;j++){
        const a=rng()*Math.PI*2;
        const h=(6.1+rng()*4.6)*sc;
        const spread=(1.1+rng()*2.2)*sc;
        dummy.position.set(
          tree.x+Math.cos(a)*spread,
          tree.y+h,
          tree.z+Math.sin(a)*spread
        );
        dummy.rotation.set(
          (rng()-0.5)*0.55,
          rng()*Math.PI*2,
          (rng()-0.5)*1.0
        );
        const k=0.48+rng()*0.72;
        dummy.scale.set(k,k,k);
        dummy.updateMatrix();
        leaves.setMatrixAt(idx,dummy.matrix);
        const color=colors[rng.int(0,colors.length-1)].clone();
        color.offsetHSL((rng()-0.5)*0.018,0,(rng()-0.5)*0.08);
        leaves.setColorAt(idx,color);
        idx++;
      }
    }
    leaves.count=idx;
    leaves.instanceMatrix.needsUpdate=true;
    if(leaves.instanceColor) leaves.instanceColor.needsUpdate=true;
    leaves.castShadow=false; leaves.receiveShadow=true; leaves.frustumCulled=false;
    scene.add(leaves);
    W.canopyLeaves=leaves;
  }

  function buildGrass(){
    const rng=U.makeRng((W.mapSeed+777)>>>0);
    const geo=(function(){
      const g1=new THREE.PlaneGeometry(1,1); g1.translate(0,0.5,0);
      const g2=new THREE.PlaneGeometry(1,1); g2.rotateY(Math.PI/2); g2.translate(0,0.5,0);
      return U.mergeGeometries([g1,g2]);
    })();
    const mat=new THREE.MeshStandardMaterial({map:CI.TEX.grass,alphaTest:0.36,side:THREE.DoubleSide,roughness:1,transparent:false});
    mat.onBeforeCompile=(shader)=>{
      shader.uniforms.uTime={value:0};
      shader.vertexShader='uniform float uTime;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float wpos = instanceMatrix[3].x*0.35 + instanceMatrix[3].z*0.27;
        transformed.x += sin(uTime*1.35 + wpos)*0.11*uv.y*uv.y;
        transformed.z += cos(uTime*1.1 + wpos*1.7)*0.07*uv.y*uv.y;
      `);
      mat.userData.shader=shader;
    };
    grassMats.push(mat);
    const COUNT=2500;
    const im=new THREE.InstancedMesh(geo,mat,COUNT);
    const dummy=new THREE.Object3D();
    const color=new THREE.Color();
    let idx=0, tries=0;
    while(idx<COUNT && tries<26000){
      tries++;
      const a=rng()*Math.PI*2, r=4+Math.pow(rng(),.7)*198;
      const x=Math.cos(a)*r, z=Math.sin(a)*r;
      if(W.distToPath(x,z)<1.4 || inBridge(x,z,1.5)) continue;
      let wet=false;
      for(const riv of W.rivers){ if(riverDistance(x,z,riv)<riv.width*0.62+1){wet=true;break;} }
      if(wet) continue;
      dummy.position.set(x,baseHeight(x,z),z);
      dummy.rotation.set(0,rng()*6.28,0);
      const s=0.28+rng()*0.55;
      dummy.scale.set(s*(0.6+rng()*.8),s,s*(0.6+rng()*.8));
      dummy.updateMatrix(); im.setMatrixAt(idx,dummy.matrix);
      color.setHSL(0.1+rng()*0.06,0.2+rng()*0.2,0.35+rng()*0.2);
      im.setColorAt(idx,color);
      idx++;
    }
    im.count=idx; im.castShadow=false; im.receiveShadow=true; im.frustumCulled=false;
    scene.add(im);
    grassMeshes.push(im);

    // leaf litter patches
    const leafGeo=new THREE.PlaneGeometry(1,1);
    const leafMat=new THREE.MeshStandardMaterial({map:CI.TEX.leaf,alphaTest:0.3,side:THREE.DoubleSide,roughness:1,transparent:true,opacity:0.9});
    const COUNT2=1200;
    const im2=new THREE.InstancedMesh(leafGeo,leafMat,COUNT2);
    let idx2=0; tries=0;
    while(idx2<COUNT2 && tries<14000){
      tries++;
      const a=rng()*Math.PI*2,r=2+Math.pow(rng(),.6)*196;
      const x=Math.cos(a)*r,z=Math.sin(a)*r;
      let wet=false;
      for(const riv of W.rivers){ if(riverDistance(x,z,riv)<riv.width*0.58){wet=true;break;} }
      if(wet) continue;
      dummy.position.set(x,W.height(x,z)+0.03,z);
      dummy.rotation.set(-Math.PI/2,0,rng()*6.28);
      const s=0.25+rng()*0.75;
      dummy.scale.set(s,s,s);
      dummy.updateMatrix(); im2.setMatrixAt(idx2,dummy.matrix);
      idx2++;
    }
    im2.count=idx2; im2.receiveShadow=true; im2.frustumCulled=false;
    scene.add(im2);
  }

  function buildRocksAndLogs(){
    const rng=U.makeRng((W.mapSeed+4545)>>>0);
    const rockMat=CI.Models.mat(0x6b6a61,{roughness:0.95,flatShading:true});
    const mossMat=CI.Models.mat(0x54603c,{roughness:1});
    const geo=new THREE.DodecahedronGeometry(1,0);
    const count=220;
    const im=new THREE.InstancedMesh(geo,rockMat,count);
    const dummy=new THREE.Object3D();
    let idx=0,tries=0;
    while(idx<count && tries<12000){
      tries++;
      const a=rng()*Math.PI*2,r=12+Math.pow(rng(),.8)*192;
      const x=Math.cos(a)*r,z=Math.sin(a)*r;
      if(W.distToPath(x,z)<2.2 || inBridge(x,z,1.8)) continue;
      let wet=false;
      for(const riv of W.rivers){ if(riverDistance(x,z,riv)<riv.width*0.62){wet=true;break;} }
      if(wet) continue;
      dummy.position.set(x,baseHeight(x,z)+0.06,z);
      const s=0.2+rng()*1.1;
      dummy.scale.set(s*(0.8+rng()*.6),s*(0.5+rng()*.5),s*(0.8+rng()*.6));
      dummy.rotation.set(rng()*0.4,rng()*6.28,rng()*0.4);
      dummy.updateMatrix(); im.setMatrixAt(idx,dummy.matrix);
      if(s>0.55) W.colliders.push({x,z,r:s*0.55,type:'rock'});
      idx++;
    }
    im.count=idx; im.castShadow=true; im.receiveShadow=true; im.frustumCulled=false; scene.add(im);

    // fallen logs
    const logMat=CI.Models.mat(0x544334,{map:CI.TEX.bark,roughness:1});
    for(let i=0;i<18;i++){
      const a=rng()*Math.PI*2,r=24+rng()*155;
      const x=Math.cos(a)*r,z=Math.sin(a)*r;
      if(W.distToPath(x,z)<3 || inClearing(x,z,2) || inBridge(x,z,2)) continue;
      let wet=false;
      for(const riv of W.rivers){ if(riverDistance(x,z,riv)<riv.width*0.7+1){wet=true;break;} }
      if(wet) continue;
      const len=4+rng()*5, rad=0.25+rng()*0.3;
      const m=new THREE.Mesh(new THREE.CylinderGeometry(rad,rad*1.1,len,7),logMat);
      m.rotation.z=Math.PI/2; m.rotation.y=rng()*6.28; m.position.set(x,baseHeight(x,z)+rad*0.9,z);
      m.castShadow=true; m.receiveShadow=true; scene.add(m);
      W.colliders.push({x:x+Math.cos(m.rotation.y)*len*0.25,z:z-Math.sin(m.rotation.y)*len*0.25,r:rad+0.15,type:'log'});
      W.colliders.push({x:x-Math.cos(m.rotation.y)*len*0.25,z:z+Math.sin(m.rotation.y)*len*0.25,r:rad+0.15,type:'log'});
    }

    // puddles
    for(let i=0;i<18;i++){
      const a=rng()*Math.PI*2,r=20+rng()*160;
      const x=Math.cos(a)*r,z=Math.sin(a)*r;
      if(W.distToPath(x,z)<2.4 || inClearing(x,z,1) || inBridge(x,z,1.5)) continue;
      let wet=false;
      for(const riv of W.rivers){ if(riverDistance(x,z,riv)<riv.width*0.8+2){wet=true;break;} }
      if(wet) continue;
      const p=new THREE.Mesh(new THREE.CircleGeometry(1.1+rng()*1.6,20),new THREE.MeshStandardMaterial({color:0x24302e,roughness:0.12,metalness:0.55,transparent:true,opacity:0.8}));
      p.rotation.x=-Math.PI/2; p.position.set(x,baseHeight(x,z)+0.03,z); p.receiveShadow=false; scene.add(p);
    }

    // dead bushes
    const bushParts=[];
    for(let i=0;i<9;i++){
      const a=i/9*Math.PI*2;
      const g=U.branchGeometry(new THREE.Vector3(0,0.1,0),new THREE.Vector3(Math.cos(a)*0.45,0.7+Math.random()*0.5,Math.sin(a)*0.45),0.03,0.008,4);
      if(g) bushParts.push(g);
    }
    const bushGeo=U.mergeGeometries(bushParts);
    const bushMat=CI.Models.mat(0x4c3e2f,{roughness:1});
    const bushes=new THREE.InstancedMesh(bushGeo,bushMat,320);
    let bi=0; tries=0;
    while(bi<320 && tries<12000){
      tries++;
      const a=rng()*Math.PI*2,r=14+rng()*192;
      const x=Math.cos(a)*r,z=Math.sin(a)*r;
      if(W.distToPath(x,z)<1.8 || inClearing(x,z,0) || inBridge(x,z,1.5)) continue;
      let wet=false;
      for(const riv of W.rivers){ if(riverDistance(x,z,riv)<riv.width*0.65){wet=true;break;} }
      if(wet) continue;
      dummy.position.set(x,baseHeight(x,z),z); dummy.rotation.set(0,rng()*6.28,0); dummy.scale.setScalar(0.6+rng()*1.3); dummy.updateMatrix();
      bushes.setMatrixAt(bi++,dummy.matrix);
    }
    bushes.count=bi; bushes.castShadow=true; bushes.frustumCulled=false; scene.add(bushes);
  }

  // Collapse a group's static meshes into one mesh per material. Detailed
  // cabins have 150+ small parts; merging keeps them cheap to draw.
  function mergeStaticGroup(root){
    try{
      root.updateMatrixWorld(true);
      const inv=new THREE.Matrix4().copy(root.matrixWorld).invert();
      const meshes=[];
      root.traverse(o=>{ if(o.isMesh && !o.isInstancedMesh && o.geometry && o.material && !Array.isArray(o.material)) meshes.push(o); });
      if(!meshes.length) return;
      const buckets=new Map();
      for(const o of meshes){
        const key=o.material.uuid;
        if(!buckets.has(key)) buckets.set(key,{mat:o.material,items:[]});
        buckets.get(key).items.push({o,m:new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld)});
      }
      const merged=[];
      for(const {mat,items} of buckets.values()){
        let vCount=0,iCount=0;
        const hasUv=items.every(it=>!!it.o.geometry.attributes.uv);
        for(const it of items){
          const geo=it.o.geometry, n=geo.attributes.position.count;
          vCount+=n; iCount+=geo.index?geo.index.count:n;
        }
        const pos=new Float32Array(vCount*3), nor=new Float32Array(vCount*3);
        const uv=hasUv?new Float32Array(vCount*2):null;
        const idx=vCount>65535?new Uint32Array(iCount):new Uint16Array(iCount);
        let vo=0,io=0;
        const v=new THREE.Vector3(), nm=new THREE.Matrix3();
        for(const it of items){
          const geo=it.o.geometry, p=geo.attributes.position, nn=geo.attributes.normal, u=geo.attributes.uv;
          nm.getNormalMatrix(it.m);
          for(let i=0;i<p.count;i++){
            v.fromBufferAttribute(p,i).applyMatrix4(it.m);
            pos[(vo+i)*3]=v.x; pos[(vo+i)*3+1]=v.y; pos[(vo+i)*3+2]=v.z;
            if(nn){ v.fromBufferAttribute(nn,i).applyMatrix3(nm).normalize(); nor[(vo+i)*3]=v.x; nor[(vo+i)*3+1]=v.y; nor[(vo+i)*3+2]=v.z; }
            else { nor[(vo+i)*3+1]=1; }
            if(hasUv && u){ uv[(vo+i)*2]=u.getX(i); uv[(vo+i)*2+1]=u.getY(i); }
          }
          if(geo.index){ for(let k=0;k<geo.index.count;k++) idx[io+k]=geo.index.getX(k)+vo; io+=geo.index.count; }
          else { for(let k=0;k<p.count;k++) idx[io+k]=vo+k; io+=p.count; }
          vo+=p.count;
        }
        const geo=new THREE.BufferGeometry();
        geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
        geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));
        if(hasUv) geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
        geo.setIndex(new THREE.BufferAttribute(idx,1));
        const mesh=new THREE.Mesh(geo,mat);
        mesh.castShadow=true; mesh.receiveShadow=true;
        merged.push(mesh);
      }
      for(const o of meshes){ if(o.parent) o.parent.remove(o); }
      for(const m of merged) root.add(m);
    }catch(e){ /* keep unmerged geometry on any unexpected failure */ }
  }

  function buildCabins(rng){
    const zones=[
      {x:-58,z:18},{x:58,z:28},{x:-152,z:22},{x:152,z:18},
      {x:-165,z:-126},{x:158,z:-145},{x:36,z:128},{x:-118,z:132}
    ];
    const logMat=CI.Models.mat(0x84613d,{map:CI.TEX.bark,bumpMap:CI.TEX.bark,bumpScale:0.028,roughness:0.94});
    // untinted hex colours render brighter than expected in linear space, so
    // keep the bare-wood tones dark enough to read as weathered timber
    const beamMat=CI.Models.mat(0x140d08,{roughness:0.94});
    const roofMatA=CI.Models.mat(0x0f0a06,{roughness:0.94});
    const roofMatB=CI.Models.mat(0x18100a,{roughness:0.93});
    const iron=CI.Models.mat(0x383c3b,{metalness:0.58,roughness:0.52});
    const placed=[];
    function worldPoint(x,z,a,cx,cz){
      return {x:cx+x*Math.cos(a)+z*Math.sin(a),z:cz-x*Math.sin(a)+z*Math.cos(a)};
    }
    function addColliderSegment(cx,cz,a,x1,z1,x2,z2,r=0.28){
      const length=Math.hypot(x2-x1,z2-z1);
      if(length<0.001){
        const p=worldPoint(x1,z1,a,cx,cz);
        W.colliders.push({x:p.x,z:p.z,r,type:'cabinWall',baseY:baseHeight(cx,cz),height:2.7});
        return;
      }
      const n=Math.max(1,Math.ceil(length/0.55));
      for(let j=0;j<=n;j++){
        const t=j/n, p=worldPoint(U.lerp(x1,x2,t),U.lerp(z1,z2,t),a,cx,cz);
        W.colliders.push({x:p.x,z:p.z,r,type:'cabinWall',baseY:baseHeight(cx,cz),height:2.7});
      }
    }
    function makeCabin(cx,cz,angle,index){
      const floorY=baseHeight(cx,cz);
      const g=new THREE.Group();
      g.position.set(cx,floorY,cz); g.rotation.y=angle;
      const width=5.1, depth=4.8, wallH=2.55, r=0.17, doorW=2.3;
      const trimMat=CI.Models.mat(0x2e2114,{roughness:0.9});
      const trimDark=CI.Models.mat(0x1b130b,{roughness:0.92});
      const stone=CI.Models.M.stone, stoneDark=CI.Models.M.stoneDark;
      const moss=CI.Models.mat(0x141c0b,{roughness:1});
      const plankMat=CI.Models.mat(0x6c4d2e,{map:CI.TEX.bark,roughness:0.95});
      const glassGlow=new THREE.MeshStandardMaterial({color:0x4a3418,emissive:0xffa04a,emissiveIntensity:0.9,roughness:0.4,side:THREE.DoubleSide});
      const addBox=(w,h,d,mat,x,y,z,rx,ry,rz)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); if(rx||ry||rz)m.rotation.set(rx||0,ry||0,rz||0); g.add(m); return m; };
      const addCyl=(rt,rb,h,mat,x,y,z,rx,ry,rz,seg)=>{ const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||8),mat); m.position.set(x,y,z); if(rx||ry||rz)m.rotation.set(rx||0,ry||0,rz||0); g.add(m); return m; };

      // low log foundation
      for(const sx of [-1,1]) addCyl(0.13,0.16,width+0.4,beamMat,0,0.16,sx*(depth/2-0.18),0,0,Math.PI/2);
      for(const sx of [-1,1]) addCyl(0.13,0.16,depth,beamMat,sx*(width/2-0.18),0.16,0,Math.PI/2,0,0);
      // Four short stone footings keep the floor level on gently uneven ground.
      for(const sx of [-1,1]) for(const sz of [-1,1]){
        const lx=sx*(width/2-0.18), lz=sz*(depth/2-0.18);
        const wp=worldPoint(lx,lz,angle,cx,cz);
        const ground=baseHeight(wp.x,wp.z)-floorY;
        const top=0.22, h=Math.max(0.08,top-ground);
        addBox(0.38,h,0.38,stoneDark,lx,ground+h/2,lz);
      }
      // Stone plinth blocks around the outside of the walls
      const plinth=[[-2.15,depth/2+0.07],[-1.6,depth/2+0.07],[1.6,depth/2+0.07],[2.15,depth/2+0.07],
        [-width/2-0.07,-1.9],[-width/2-0.07,-1.3],[-width/2-0.07,-0.7],[-width/2-0.07,-0.1],[-width/2-0.07,0.5],[-width/2-0.07,1.1],[-width/2-0.07,1.7],
        [width/2+0.07,-1.9],[width/2+0.07,-1.3],[width/2+0.07,-0.7],[width/2+0.07,-0.1],[width/2+0.07,0.5],[width/2+0.07,1.1],[width/2+0.07,1.7],
        [-1.9,-depth/2-0.07],[-1.2,-depth/2-0.07],[-0.4,-depth/2-0.07],[0.4,-depth/2-0.07],[1.2,-depth/2-0.07],[1.9,-depth/2-0.07]];
      for(const [px,pz] of plinth){
        addBox(0.54+rng()*0.12,0.3+rng()*0.08,0.17, rng()<0.5?stone:stoneDark, px, 0.15, pz, 0, 0, (rng()-.5)*0.08);
      }

      // horizontal log walls with a centered open doorway on the near side
      const rows=6;
      for(let row=0;row<rows;row++){
        const y=0.36+row*0.36;
        const corner=0.2;
        const logs=[
          {a:[-width/2-corner,y,-depth/2],b:[width/2+corner,y,-depth/2],axis:'x'},
          {a:[-width/2,y,-depth/2-corner],b:[-width/2,y,depth/2+corner],axis:'z'},
          {a:[width/2,y,-depth/2-corner],b:[width/2,y,depth/2+corner],axis:'z'}
        ];
        for(const L of logs){
          const len=Math.hypot(L.b[0]-L.a[0],L.b[2]-L.a[2]);
          const m=new THREE.Mesh(new THREE.CylinderGeometry(r*0.92,r,len,9),logMat);
          m.position.set((L.a[0]+L.b[0])/2,y,(L.a[2]+L.b[2])/2);
          if(L.axis==='x') m.rotation.z=Math.PI/2; else m.rotation.x=Math.PI/2;
          g.add(m);
        }
        // protruding log ends at the front/back corners on alternating rows
        if(row%2===0){
          for(const sx of [-1,1]) for(const sz of [-1,1]){
            addCyl(r*0.88,r*0.88,0.3,logMat,sx*width/2,y,sz*(depth/2+0.26),Math.PI/2,0,0,9);
          }
        }
        for(const side of [-1,1]){
          const x1=side<0?-width/2-0.2:doorW/2;
          const x2=side<0?-doorW/2:width/2+0.2;
          const len=x2-x1;
          const m=new THREE.Mesh(new THREE.CylinderGeometry(r*0.92,r,len,9),logMat);
          m.position.set((x1+x2)/2,y,depth/2);
          m.rotation.z=Math.PI/2;
          g.add(m);
        }
      }

      // Warm glowing side windows with carved frames and shutters.
      for(const side of [-1,1]){
        const wx=side*(width/2+0.02), wz=-0.2;
        addBox(0.045,0.62,0.72,glassGlow,wx,1.55,wz);
        for(const zoff of [-0.39,0.39]){
          addBox(0.17,0.84,0.12,trimMat,wx,1.55,wz+zoff);
        }
        for(const yoff of [-0.39,0.39]){
          addBox(0.17,0.12,0.9,trimMat,wx,1.55+yoff,wz);
        }
        addBox(0.2,0.07,0.55,trimMat,wx,2.02,wz-0.2,0.42,0,0);
        addBox(0.2,0.07,0.55,trimMat,wx,2.02,wz+0.2,-0.42,0,0);
        addBox(0.24,0.08,1.02,trimDark,wx,1.1,wz);
        addBox(0.16,0.64,0.055,trimMat,wx,1.55,wz);
        for(const zoff of [-0.66,0.66]){
          addBox(0.06,0.66,0.36,plankMat,wx,1.55,wz+zoff);
          addBox(0.08,0.06,0.36,iron,wx+0,1.78,wz+zoff);
        }
      }

      // door jambs, lintel, threshold and carved kokoshnik above the lintel
      for(const side of [-1,1]){
        addBox(0.18,2.4,0.18,beamMat,side*doorW/2,1.3,depth/2);
        addBox(0.12,2.36,0.1,trimMat,side*(doorW/2-0.1),1.3,depth/2+0.12);
      }
      addBox(doorW+0.18,0.22,0.22,beamMat,0,2.48,depth/2);
      addBox(doorW+0.4,0.12,0.12,trimMat,0,2.6,depth/2+0.08);
      addBox(doorW+0.08,0.12,0.28,beamMat,0,0.18,depth/2+0.08);
      const kok=new THREE.Shape();
      kok.moveTo(-doorW/2-0.2,0); kok.lineTo(doorW/2+0.2,0); kok.lineTo(0,0.52); kok.closePath();
      const kokMesh=new THREE.Mesh(new THREE.ExtrudeGeometry(kok,{depth:0.12,bevelEnabled:false}),trimDark);
      kokMesh.position.set(0,2.66,depth/2+0.01); g.add(kokMesh);
      addCyl(0.1,0.1,0.06,trimMat,0,2.84,depth/2+0.15,Math.PI/2,0,0,12);
      addCyl(0.045,0.045,0.07,iron,0,2.84,depth/2+0.17,Math.PI/2,0,0,8);

      // Two plank door leaves swung open into the cabin
      for(const side of [-1,1]){
        const leaf=new THREE.Group();
        leaf.position.set(side*(doorW/2-0.12),0.2,depth/2-0.04);
        leaf.rotation.y=-side*1.9;
        const lw=(doorW/2-0.18);
        for(let i=0;i<4;i++){
          const pw=lw/4;
          const p=new THREE.Mesh(new THREE.BoxGeometry(pw-0.012,1.86,0.055),i%2?plankMat:trimDark);
          p.position.set(-side*(0.03+pw*i+pw/2),0.97,0); leaf.add(p);
        }
        for(const yy of [0.5,1.5]){
          const led=new THREE.Mesh(new THREE.BoxGeometry(lw-0.06,0.11,0.04),trimMat);
          led.position.set(-side*(0.03+(lw-0.06)/2),yy,0.05); leaf.add(led);
          const hin=new THREE.Mesh(new THREE.BoxGeometry(0.3,0.055,0.025),iron);
          hin.position.set(-side*0.19,yy,0.075); leaf.add(hin);
        }
        const ring=new THREE.Mesh(new THREE.TorusGeometry(0.07,0.015,6,12),iron);
        ring.position.set(-side*(lw-0.18),0.98,0.055); leaf.add(ring);
        g.add(leaf);
      }

      // stone hearth, iron stove and tall stone chimney
      addBox(0.9,0.25,0.75,stoneDark,-1.25,0.22,-0.65);
      addBox(0.58,0.8,0.55,iron,-1.25,0.72,-0.65);
      addBox(0.31,0.35,0.035,CI.Models.mat(0x171816,{metalness:0.5,roughness:0.6}),-1.25,0.68,-0.355);
      addCyl(0.08,0.08,1.7,iron,-1.25,2.0,-0.65,0,0,0,8);
      addBox(0.46,1.5,0.46,stoneDark,-1.25,3.6,-0.65);
      addBox(0.58,0.15,0.58,stone,-1.25,4.2,-0.65);
      addBox(0.54,0.26,0.54,iron,-1.25,4.33,-0.65);
      for(const yy of [3.15,3.7,4.05]) addBox(0.5,0.07,0.5,stone,-1.25,yy,-0.65);

      // rough floorboards
      for(let i=0;i<7;i++){
        addBox(width-0.5,0.04,0.55,i%2?roofMatA:roofMatB,0,0.24,-depth/2+0.45+i*0.58);
      }

      // symmetrical pitched roof with shingles, ridge log and crossed gable poles
      const roofAngle=0.46;
      const roofHalf=width*0.62;
      const ridgeY=wallH+1.43;
      const roofCenterY=ridgeY-(roofHalf*0.5)*Math.sin(roofAngle);
      for(const side of [-1,1]){
        const roofRot=-side*roofAngle;
        const centerX=side*roofHalf*0.5;
        const slope=new THREE.Mesh(new THREE.BoxGeometry(roofHalf,0.12,depth+0.68),side<0?roofMatA:roofMatB);
        slope.position.set(centerX,roofCenterY,0);
        slope.rotation.z=roofRot; g.add(slope);
        for(const z of [-depth*0.36,0,depth*0.36]){
          addBox(roofHalf+0.08,0.12,0.14,beamMat,centerX,roofCenterY-0.06,z,0,0,roofRot);
        }
        const nSh=7;
        for(let rr=0;rr<nSh;rr++){
          const run=(rr+0.5)*roofHalf/nSh;
          addBox(roofHalf/nSh+0.06,0.045,depth+0.75,rr%2?roofMatA:roofMatB,side*run,ridgeY-run*Math.sin(roofAngle)-0.02,0,0,0,roofRot);
        }
        // carved eave boards along the front and back slopes
        for(const ez of [depth/2+0.36,-(depth/2+0.36)]){
          addBox(roofHalf+0.06,0.15,0.07,trimDark,centerX,roofCenterY-0.12,ez,0,0,roofRot);
        }
        // moss patches on the shingles
        for(let k=0;k<2;k++){
          const run=roofHalf*(0.25+rng()*0.55);
          addBox(0.42+rng()*0.34,0.026,0.38+rng()*0.3,moss,side*run,ridgeY-run*Math.sin(roofAngle)+0.055,-depth*0.32+rng()*depth*0.64,0,0,roofRot);
        }
      }
      addCyl(0.1,0.1,depth+0.92,beamMat,0,ridgeY+0.09,0,Math.PI/2,0,0,9);
      for(const ez of [depth/2+0.42,-(depth/2+0.42)]){
        addCyl(0.042,0.052,0.98,trimDark,-0.22,ridgeY+0.22,ez,0,0,0.58,7);
        addCyl(0.042,0.052,0.98,trimDark,0.22,ridgeY+0.22,ez,0,0,-0.58,7);
        addBox(0.86,0.06,0.09,trimDark,0,ridgeY+0.18,ez);
      }
      // triangular timber gables + glowing attic windows
      const gableShape=new THREE.Shape();
      gableShape.moveTo(-width/2,0); gableShape.lineTo(width/2,0); gableShape.lineTo(0,1.43); gableShape.closePath();
      const gableGeo=new THREE.ExtrudeGeometry(gableShape,{depth:0.14,bevelEnabled:false});
      for(const gz of [-depth/2-0.07,depth/2-0.07]){
        const gable=new THREE.Mesh(gableGeo,logMat);
        gable.position.set(0,wallH,gz); g.add(gable);
      }
      for(const gz of [depth/2+0.085,-depth/2-0.085]){
        addBox(0.48,0.48,0.05,trimDark,0,wallH+0.56,gz,0,0,Math.PI/4);
        addBox(0.31,0.31,0.055,glassGlow,0,wallH+0.56,gz+(gz>0?0.02:-0.02),0,0,Math.PI/4);
      }

      // porch: deck, step, posts with braces and a lean-to shingle canopy
      addBox(doorW+0.6,0.12,0.95,roofMatA,0,0.32,depth/2+0.55);
      addBox(doorW+0.5,0.12,0.42,roofMatB,0,0.2,depth/2+1.2);
      for(const side of [-1,1]){
        addCyl(0.07,0.085,2.5,beamMat,side*(doorW/2+0.22),1.25,depth/2+0.86,0,0,0,8);
        addBox(0.07,0.07,0.52,beamMat,side*(doorW/2+0.22),2.2,depth/2+0.62,-0.7,0,0);
      }
      addBox(doorW+1.05,0.08,1.4,roofMatB,0,2.8,depth/2+0.5,0.42,0,0);
      addBox(doorW+1.08,0.035,0.3,roofMatA,0,2.63,depth/2+0.93,0.42,0,0);
      addBox(doorW+1.08,0.035,0.3,roofMatA,0,2.8,depth/2+0.52,0.42,0,0);
      // weathered sign
      addBox(0.76,0.34,0.06,roofMatB,0,2.13,depth/2+0.18);
      const rune=new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.15),new THREE.MeshBasicMaterial({map:makeSignTexture(['СХРОН'],false),transparent:true,side:THREE.DoubleSide,toneMapped:false}));
      rune.position.set(0,2.14,depth/2+0.215); g.add(rune);
      // hanging lantern by the door
      addBox(0.05,0.05,0.3,iron,doorW/2+0.2,2.32,depth/2+0.24);
      addBox(0.14,0.21,0.14,glassGlow,doorW/2+0.2,2.13,depth/2+0.4);
      addBox(0.18,0.05,0.18,iron,doorW/2+0.2,2.26,depth/2+0.4);
      addBox(0.17,0.04,0.17,iron,doorW/2+0.2,2.0,depth/2+0.4);

      // exterior props: barrel, firewood stack, bench, chopping block with axe
      addCyl(0.24,0.27,0.62,plankMat,1.95,0.33,depth/2+0.52,0,0,0,12);
      addCyl(0.256,0.256,0.045,iron,1.95,0.2,depth/2+0.52,0,0,0,12);
      addCyl(0.25,0.25,0.045,iron,1.95,0.46,depth/2+0.52,0,0,0,12);
      addCyl(0.21,0.21,0.03,trimDark,1.95,0.645,depth/2+0.52,0,0,0,12);
      for(let i=0;i<5;i++){
        addCyl(0.07,0.075,0.56,logMat,width/2+0.34,0.1,-1.55+i*0.26,0,0,Math.PI/2,7);
        if(i<4) addCyl(0.07,0.075,0.56,logMat,width/2+0.34,0.24,-1.42+i*0.26,0,0,Math.PI/2,7);
      }
      addBox(0.98,0.07,0.3,plankMat,-1.77,0.42,depth/2+0.28);
      addBox(0.07,0.4,0.28,beamMat,-2.18,0.2,depth/2+0.28);
      addBox(0.07,0.4,0.28,beamMat,-1.36,0.2,depth/2+0.28);
      addBox(0.98,0.3,0.05,plankMat,-1.77,0.69,depth/2+0.13,-0.16,0,0);
      addCyl(0.2,0.24,0.36,logMat,width/2+0.56,0.18,1.55,0,0,0,9);
      addCyl(0.026,0.032,0.62,trimMat,width/2+0.57,0.55,1.6,0.36,0,0.36,6);
      addBox(0.05,0.17,0.3,iron,width/2+0.7,0.73,1.66,0.2,0.4,0.3);

      // interior dressing: table with jar, shelf, crate and cartridges
      addBox(0.92,0.06,0.56,plankMat,0.35,0.86,-1.42);
      for(const dx of [-0.36,0.36]) for(const dz of [-0.2,0.2]) addBox(0.06,0.58,0.06,beamMat,0.35+dx,0.57,-1.42+dz);
      addCyl(0.05,0.06,0.15,trimDark,0.2,0.965,-1.42,0,0,0,8);
      addCyl(0.045,0.05,0.11,glassGlow,0.5,0.945,-1.36,0,0,0,8);
      addBox(1.05,0.05,0.22,plankMat,0.3,1.52,-depth/2+0.18);
      addBox(0.06,0.16,0.2,beamMat,0.02,1.42,-depth/2+0.18);
      addBox(0.06,0.16,0.2,beamMat,0.78,1.42,-depth/2+0.18);
      addBox(0.62,0.5,0.52,CI.Models.mat(0x5b4127,{map:CI.TEX.bark,roughness:0.95}),1.48,0.5,-1.25);
      for(let i=0;i<3;i++) addCyl(0.035,0.04,0.22,CI.Models.M.brass,1.3+i*0.16,0.78,-1.1,Math.PI/2,0,0,7);
      const light=new THREE.PointLight(0xffad5f,0.42,5.5); light.position.set(0,2.1,0); g.add(light);

      // collapse all static geometry into one mesh per material to keep draw calls low
      mergeStaticGroup(g);
      scene.add(g);

      // round log collisions; leave a real doorway open on the front wall
      for(let row=0;row<1;row++){
        const zBack=-depth/2, zSide=depth/2;
        for(let x=-width/2+0.1;x<=width/2;x+=0.34){
          addColliderSegment(cx,cz,angle,x,zBack,x,zBack,0.32);
        }
        for(const side of [-1,1]){
          for(let z=-depth/2+0.12;z<=depth/2;z+=0.34){
            addColliderSegment(cx,cz,angle,side*width/2,z,side*width/2,z,0.32);
          }
        }
        for(const [x0,x1] of [[-width/2-0.2,-doorW/2],[doorW/2,width/2+0.2]]){
          for(let x=x0;x<=x1;x+=0.34){
            addColliderSegment(cx,cz,angle,x,zSide,x,zSide,0.32);
          }
        }
      }
      const door=worldPoint(0,depth/2+0.5,angle,cx,cz);
      // Loot: weapons and ammo boxes appear inside from time to time.
      const loots=[];
      const lootSpot=()=>{ const lp=worldPoint(rng.range(-1.5,1.5),rng.range(-1.5,1.15),angle,cx,cz); return {x:lp.x,z:lp.z}; };
      if(rng()<0.55){
        const tier=rng()<0.15?'rare':'common';
        const table=tier==='rare'?['m1garand','minigun','dshk','rpg','laser','gp25','mortar','naval']:['shotgun','double','mp40','gp25','mortar'];
        loots.push(Object.assign({kind:'weapon',weaponId:rng.pick(table),tier},lootSpot()));
      }
      if(rng()<0.75) loots.push(Object.assign({kind:'ammo'},lootSpot()));
      if(rng()<0.22) loots.push(Object.assign({kind:'health'},lootSpot()));
      if(rng()<0.12) loots.push(Object.assign({kind:'armor'},lootSpot()));
      W.cabins.push({x:cx,z:cz,y:floorY,angle,door,group:g,index,loot:loots[0]||null,loots});
    }

    const candidates=zones.map(p=>({x:p.x+rng.range(-13,13),z:p.z+rng.range(-13,13)}));
    for(let i=0;i<candidates.length;i++){
      const p=candidates[i];
      let x=p.x,z=p.z;
      if(Math.hypot(x,z)>W.boundsRadius-18 || W.distToPath(x,z)<7 || inClearing(x,z,4) || inBridge(x,z,5)) continue;
      let nearWater=false;
      for(const riv of W.rivers) if(riverDistance(x,z,riv)<riv.width+6){nearWater=true;break;}
      if(nearWater) continue;
      let tooClose=false;
      for(const q of placed) if(Math.hypot(q.x-x,q.z-z)<23){tooClose=true;break;}
      if(tooClose) continue;
      // Reject steep foundations so the interior and door sit naturally on the ground.
      const h=baseHeight(x,z);
      const slope=Math.max(
        Math.abs(baseHeight(x+2,z)-h),Math.abs(baseHeight(x-2,z)-h),
        Math.abs(baseHeight(x,z+2)-h),Math.abs(baseHeight(x,z-2)-h)
      );
      if(slope>0.72) continue;
      const cabin={x,z};
      placed.push(cabin);
      makeCabin(x,z,rng()*Math.PI*2,i);
    }
  }

  // ------------------------------------------------------------
  // Spawn camp
  // ------------------------------------------------------------
  function buildCamp(){
    const g=new THREE.Group();
    g.position.set(0,baseHeight(0,22),22);
    const wood=CI.Models.M.woodDark;
    const stone=CI.Models.M.stone;
    // Ash bed, an irregular ring of real-looking stones, crossed split logs,
    // and restrained flame light instead of the old bright toy-like sphere.
    const ash=new THREE.Mesh(new THREE.CircleGeometry(0.82,32),CI.Models.mat(0x30271e,{map:CI.TEX.scorch,transparent:true,opacity:0.82,roughness:1,depthWrite:false}));
    ash.rotation.x=-Math.PI/2; ash.position.y=0.012; g.add(ash);
    for(let i=0;i<9;i++){
      const a=(i/9)*Math.PI*2+0.12;
      const radius=0.68+(i%3)*0.045;
      const rock=new THREE.Mesh(new THREE.SphereGeometry(0.17+(i%2)*0.025,10,7),stone);
      rock.position.set(Math.cos(a)*radius,0.105,Math.sin(a)*radius);
      rock.scale.set(1.25,0.68,0.92);
      rock.rotation.set(0.16*(i%3),a,0.11*(i%2)); rock.castShadow=true; rock.receiveShadow=true; g.add(rock);
    }
    const logMat=CI.Models.mat(0x382a1d,{map:CI.TEX.bark,roughness:1});
    const charMat=CI.Models.mat(0x17130f,{roughness:1});
    for(const [x,z,rot] of [[0,0,0],[0,0,Math.PI/2]]){
      const log=new THREE.Mesh(new THREE.CylinderGeometry(0.075,0.09,0.95,9),logMat);
      log.rotation.set(0,rot,Math.PI/2); log.position.set(x,0.095,z); log.castShadow=true; g.add(log);
      for(const side of [-1,1]){
        const end=new THREE.Mesh(new THREE.CylinderGeometry(0.077,0.086,0.014,9),charMat);
        end.rotation.set(0,rot,Math.PI/2);
        end.position.set(Math.cos(rot)*side*0.47,0.095,Math.sin(rot)*side*0.47); g.add(end);
      }
    }
    const emberBed=new THREE.Mesh(new THREE.CircleGeometry(0.34,18),CI.Models.mat(0x4c1c0c,{emissive:0x5d1807,emissiveIntensity:0.28,roughness:1}));
    emberBed.rotation.x=-Math.PI/2; emberBed.position.y=0.045; g.add(emberBed);
    const flameMap=makeCampFlameTexture();
    const flameMat=new THREE.MeshBasicMaterial({map:flameMap,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,color:0xff9a42,opacity:0.74});
    const flameA=new THREE.Mesh(new THREE.PlaneGeometry(0.32,0.72),flameMat);
    flameA.position.set(0,0.39,0); g.add(flameA);
    const flameB=new THREE.Mesh(new THREE.PlaneGeometry(0.27,0.56),flameMat);
    flameB.position.set(0.03,0.32,0.015); flameB.rotation.y=Math.PI/2; flameB.scale.set(0.8,1,1); g.add(flameB);
    const light=new THREE.PointLight(0xff8a45,0.52,5.5); light.position.set(0,0.54,0); g.add(light);
    campfire={light,flames:[flameA,flameB]};
    // backpack
    const backpack=new THREE.Group(); backpack.position.set(-1.6,0.18,0.7); backpack.rotation.y=-0.5;
    const bp=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.55,0.3),CI.Models.mat(0x231911,{roughness:0.9})); bp.position.y=0.28; backpack.add(bp);
    const flap=new THREE.Mesh(new THREE.BoxGeometry(0.52,0.2,0.34),CI.Models.mat(0x18110b,{roughness:0.9})); flap.position.set(0,0.48,0.01); flap.rotation.x=0.2; backpack.add(flap);
    g.add(backpack);
    // Lantern post and a small framed, glass-sided oil lamp.
    const post=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.065,1.8,8),wood); post.position.set(1.6,0.9,-0.4); g.add(post);
    const metal=CI.Models.mat(0x292a24,{metalness:0.68,roughness:0.42});
    const glass=CI.Models.mat(0x806344,{color:0x9a7045,emissive:0x48210b,emissiveIntensity:0.35,transparent:true,opacity:0.58,roughness:0.28});
    const lamp=new THREE.Mesh(new THREE.CylinderGeometry(0.085,0.075,0.2,8),glass); lamp.position.set(1.6,1.72,-0.4); g.add(lamp);
    const lampTop=new THREE.Mesh(new THREE.ConeGeometry(0.11,0.09,8),metal); lampTop.position.set(1.6,1.88,-0.4); g.add(lampTop);
    const lampBase=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.1,0.045,8),metal); lampBase.position.set(1.6,1.59,-0.4); g.add(lampBase);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      const bar=new THREE.Mesh(new THREE.CylinderGeometry(0.009,0.009,0.24,6),metal);
      bar.position.set(1.6+Math.cos(a)*0.076,1.72+0.005,-0.4+Math.sin(a)*0.076); g.add(bar);
    }
    const ll=new THREE.PointLight(0xffa45f,0.34,4); ll.position.set(1.6,1.7,-0.4); g.add(ll);
    // stump seat
    const stump=new THREE.Mesh(new THREE.CylinderGeometry(0.4,0.46,0.55,8),CI.Models.mat(0x5b4632,{map:CI.TEX.bark,roughness:1}));
    stump.position.set(1.1,0.27,1.1); g.add(stump);
    // gnomish workbench: rough plank top, anvil and a hammer
    const benchWood=CI.Models.mat(0x140d08,{roughness:0.94});
    const bench=new THREE.Group(); bench.position.set(2.5,W.height(2.5,22.4)-baseHeight(0,22),0.9); bench.rotation.y=-0.4; bench.scale.setScalar(0.9);
    const top=new THREE.Mesh(new THREE.BoxGeometry(1.2,0.08,0.62),benchWood); top.position.y=0.82; bench.add(top);
    for(const [lx,lz] of [[-0.5,-0.22],[0.5,-0.22],[-0.5,0.22],[0.5,0.22]]){
      const leg=new THREE.Mesh(new THREE.BoxGeometry(0.09,0.82,0.09),benchWood); leg.position.set(lx,0.41,lz); bench.add(leg);
    }
    const anvil=new THREE.Mesh(new THREE.BoxGeometry(0.36,0.15,0.2),CI.Models.M.darkSteel); anvil.position.set(-0.2,0.94,0); bench.add(anvil);
    const horn=new THREE.Mesh(new THREE.ConeGeometry(0.07,0.22,6),CI.Models.M.darkSteel); horn.rotation.z=-Math.PI/2; horn.position.set(-0.47,0.96,0); bench.add(horn);
    const hammerH=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.026,0.44,6),CI.Models.mat(0x6b4a2b,{roughness:0.9})); hammerH.rotation.z=1.1; hammerH.position.set(0.25,0.9,0.06); bench.add(hammerH);
    const hammerHead=new THREE.Mesh(new THREE.BoxGeometry(0.13,0.08,0.08),CI.Models.M.steel); hammerHead.position.set(0.42,0.99,0.06); bench.add(hammerHead);
    g.add(bench);
    g.traverse(o=>{ if(o.isMesh){o.castShadow=true;o.receiveShadow=true;} });
    scene.add(g);

    // portal path mushrooms
    const stemGeo=new THREE.CylinderGeometry(0.025,0.035,0.2,5);
    const capGeo=new THREE.SphereGeometry(0.09,7,4);
    const stemMat=CI.Models.mat(0xb9b09a,{roughness:1});
    const capMat=CI.Models.basic(0x5fe3c6);
    const stems=new THREE.InstancedMesh(stemGeo,stemMat,60);
    const caps=new THREE.InstancedMesh(capGeo,capMat,60);
    const d=new THREE.Object3D();
    let mi=0;
    const portalPath=W.paths[0];
    for(let p=1;p<portalPath.length;p++){
      const [ax,az]=portalPath[p-1],[bx,bz]=portalPath[p];
      const segLen=Math.hypot(bx-ax,bz-az);
      for(let k=0;k<5 && mi<60;k++){
        const t=(k+0.5)/5;
        const side=Math.random()<.5?-1:1;
        const off=1.6+Math.random()*1.2;
        const nx=-(bz-az)/segLen, nz=(bx-ax)/segLen;
        const x=ax+(bx-ax)*t+nx*off*side, z=az+(bz-az)*t+nz*off*side;
        d.position.set(x,baseHeight(x,z)+0.08,z); d.scale.setScalar(0.7+Math.random()*0.8); d.rotation.set(0,Math.random()*6,0); d.updateMatrix();
        stems.setMatrixAt(mi,d.matrix);
        d.position.y=baseHeight(x,z)+0.18; d.updateMatrix();
        caps.setMatrixAt(mi,d.matrix);
        mi++;
      }
    }
    stems.count=mi; caps.count=mi;
    stems.castShadow=false; caps.castShadow=false;
    scene.add(stems); scene.add(caps);
  }

  // ------------------------------------------------------------
  // Portal
  // ------------------------------------------------------------
  function buildPortalArea(){
    const g=new THREE.Group();
    const portalY=baseHeight(W.portalX,W.portalZ);
    g.position.set(W.portalX,portalY,W.portalZ);
    const tree=CI.Models.buildGiantTree();
    tree.castShadow=true;
    g.add(tree);
    giantTree=tree;
    // earth mound / burrow
    const mound=new THREE.Mesh(new THREE.SphereGeometry(1,18,12),CI.Models.mat(0x332417,{roughness:1}));
    mound.scale.set(5.4,3.2,4.2);
    mound.position.set(0,0.1,-2.2);
    mound.castShadow=true; mound.receiveShadow=true; g.add(mound);
    // dark entrance
    const mouth=new THREE.Mesh(new THREE.CircleGeometry(2.0,24),new THREE.MeshBasicMaterial({color:0x040806,transparent:true,opacity:0.94,depthWrite:false}));
    mouth.position.set(0,1.5,2.55); g.add(mouth);
    // portal group
    const p=CI.Models.buildPortal();
    p.position.set(0,0,2.98);
    g.add(p);
    portal=p; portalMesh=p;
    // roots framing entrance (extra)
    for(const side of [-1,1]){
      const pts=[new THREE.Vector3(side*3.0,0.05,4.8),new THREE.Vector3(side*2.2,2.2,4.0),new THREE.Vector3(side*1.9,4.3,2.4)];
      const root=new THREE.Mesh(U.tubeAlong(pts,0.38,6,10),CI.Models.mat(0x5d4c3d,{map:CI.TEX.bark,roughness:1}));
      root.castShadow=true; g.add(root);
    }
    scene.add(g);
    W.colliders.push({x:W.portalX,z:W.portalZ,r:3.05,type:'giant_tree'});
    W.portal={
      group:g, portal:p, pos:new THREE.Vector3(W.portalX,portalY,W.portalZ+2.98), interactPos:new THREE.Vector3(W.portalX,portalY,W.portalZ+4.0),
      active:false, energy:0, activatedTime:0
    };
    // fireflies
    const N=46, pos=new Float32Array(N*3);
    for(let i=0;i<N;i++){
      const a=Math.random()*Math.PI*2, r=1.2+Math.random()*2.4;
      pos[i*3]=Math.cos(a)*r; pos[i*3+1]=0.4+Math.random()*4.5; pos[i*3+2]=Math.sin(a)*r*0.5+2.6;
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const mat=new THREE.PointsMaterial({map:CI.TEX.glow,color:0x7fffe4,size:0.13,transparent:true,opacity:0.7,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true,toneMapped:false});
    const fireflies=new THREE.Points(geo,mat); fireflies.position.y=0.2; g.add(fireflies);
    p.userData.fireflies=fireflies;
  }

  // ------------------------------------------------------------
  // Sigils
  // ------------------------------------------------------------
  function buildSigils(){
    const defs=[
      {id:0,name:'ПЕЧАТЬ КЛЮВА',x:W.sigilPositions[0].x,z:W.sigilPositions[0].z,guardian:'colonel',color:0xff7a3c},
      {id:1,name:'ПЕЧАТЬ ГОБЛЕРА',x:W.sigilPositions[1].x,z:W.sigilPositions[1].z,guardian:'mortar',color:0xff9a4a},
      {id:2,name:'ПЕЧАТЬ МОРТИРЫ',x:W.sigilPositions[2].x,z:W.sigilPositions[2].z,guardian:'gobbler',color:0xff5a3c}
    ];
    for(const def of defs){
      const g=CI.Models.buildSigil();
      const sy=baseHeight(def.x,def.z);
      g.position.set(def.x,sy,def.z);
      g.rotation.y=Math.random()*Math.PI*2;
      scene.add(g);
      const sig={
        id:def.id,name:def.name,x:def.x,y:sy,z:def.z,guardian:def.guardian,color:def.color,
        group:g,data:g.userData,
        hp:420,maxHp:420,shielded:true,guardianAlive:false,guardianSpawned:false,
        destroyed:false,triggered:false,hitTimer:0,activated:false,
        interactPos:new THREE.Vector3(def.x,0,def.z)
      };
      W.sigils.push(sig);
      W.colliders.push({x:def.x,z:def.z,r:0.8,type:'sigil'});
    }
  }

  // ------------------------------------------------------------
  // Atmosphere
  // ------------------------------------------------------------
  function buildAtmosphere(){
    // ground mist
    const rng=U.makeRng((W.mapSeed+9090)>>>0);
    for(let i=0;i<30;i++){
      const wf=W.weather==='fog'?1.75:(W.weather==='storm'?1.4:(W.weather==='dusk'?0.95:1));
      const op=U.clamp((0.16+rng()*0.12)*wf,0.05,0.5);
      const mat=new THREE.SpriteMaterial({map:CI.TEX.mist,transparent:true,opacity:op,depthWrite:false,fog:true,color:W.weather==='dusk'?0xd9c9d0:(W.weather==='storm'?0xb8c4c8:0xdfe8e5),toneMapped:false});
      const s=new THREE.Sprite(mat);
      const a=rng()*Math.PI*2,r=8+Math.sqrt(rng())*136;
      const bx=Math.cos(a)*r, bz=Math.sin(a)*r;
      s.position.set(bx, baseHeight(bx,bz)+0.45+rng()*1.3, bz);
      const sc=12+rng()*26;
      s.scale.set(sc,sc*0.42,1);
      s.userData={baseX:bx,baseZ:bz,baseY:baseHeight(bx,bz),phase:rng()*6.28,speed:0.1+rng()*0.25,bob:rng()*6.28};
      scene.add(s); mistSprites.push(s);
    }

    // dust motes
    const N=520;
    const pos=new Float32Array(N*3);
    const colors=new Float32Array(N*3);
    for(let i=0;i<N;i++){
      const mx=(Math.random()-.5)*70, mz=(Math.random()-.5)*70;
      pos[i*3]=mx;
      pos[i*3+1]=W.height(mx,mz)+Math.random()*9;
      pos[i*3+2]=mz;
      const c=0.75+Math.random()*0.25;
      colors[i*3]=c; colors[i*3+1]=c*0.95; colors[i*3+2]=c*0.78;
      moteData.push({phase:Math.random()*6.28,vy:0.02+Math.random()*0.06});
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
    const mat=new THREE.PointsMaterial({map:CI.TEX.glow,size:0.075,transparent:true,opacity:0.5,vertexColors:true,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true,toneMapped:false});
    motes=new THREE.Points(geo,mat); motes.frustumCulled=false; scene.add(motes);

    // falling leaves
    const leafGeo=new THREE.PlaneGeometry(0.16,0.24);
    const leafMat=new THREE.MeshStandardMaterial({map:CI.TEX.feather,transparent:true,alphaTest:0.3,side:THREE.DoubleSide,roughness:0.9});
    const N2=85;
    leaves=new THREE.InstancedMesh(leafGeo,leafMat,N2);
    leaves.frustumCulled=false; leaves.castShadow=false;
    const dummy=new THREE.Object3D();
    const color=new THREE.Color();
    for(let i=0;i<N2;i++){
      const lx=(Math.random()-.5)*140, lz=(Math.random()-.5)*140;
      const p={x:lx,y:baseHeight(lx,lz)+Math.random()*12,z:lz,rx:Math.random()*6,ry:Math.random()*6,rz:Math.random()*6,vx:(Math.random()-.5)*0.3,vy:-0.25-Math.random()*0.4,vz:(Math.random()-.5)*0.3,rvx:(Math.random()-.5)*2,rvy:(Math.random()-.5)*2,rvz:(Math.random()-.5)*2,scale:0.8+Math.random()*1.3};
      leafData.push(p);
      color.setHSL(0.05+Math.random()*0.07,0.4+Math.random()*0.3,0.35+Math.random()*0.2);
      leaves.setColorAt(i,color);
      dummy.position.set(p.x,p.y,p.z); dummy.scale.setScalar(p.scale); dummy.updateMatrix();
      leaves.setMatrixAt(i,dummy.matrix);
    }
    if(leaves.instanceColor) leaves.instanceColor.needsUpdate=true;
    scene.add(leaves);
  }

  // ------------------------------------------------------------
  // Init / update
  // ------------------------------------------------------------
  W.init = function(sc){
    rootScene=sc;
    W.initTextures();
    W.regenerate();
  };

  W.regenerate=function(seed){
    if(!rootScene) return;
    if(scene && scene.parent){
      // Geometry cached for the procedural tree library is shared between runs.
      // Dispose other geometries when unloading the previous random layout.
      const shared=new Set(Object.values(U.geo));
      const mats=new Set();
      scene.traverse(o=>{
        if(o.geometry && !shared.has(o.geometry)) o.geometry.dispose();
        if(o.material){
          const list=Array.isArray(o.material)?o.material:[o.material];
          for(const m of list) if(m && !m.userData.cached) mats.add(m);
        }
      });
      for(const m of mats){ try{ m.dispose(); }catch(e){} }
      rootScene.remove(scene);
    }
    scene=new THREE.Group();
    scene.name='ChickenInvasion_ProceduralForest';
    rootScene.add(scene);
    W.mapSeed=(seed===undefined?((Math.random()*0xffffffff)>>>0):(seed>>>0))||1;
    const rng=U.makeRng(W.mapSeed);
    W.terrainOffsetX=rng.range(-230,230);
    W.terrainOffsetZ=rng.range(-230,230);
    W.portalX=rng.range(-12,12);
    W.portalZ=-177+rng.range(-8,8);
    W.bridgeMainX=rng.range(-4,4); W.bridgeMainZ=-75;
    W.bridgeLeftX=-98+rng.range(-7,7); W.bridgeLeftZ=-72;
    W.sigilPositions=[
      {x:-145+rng.range(-9,9),z:-53+rng.range(-7,7)},
      {x:145+rng.range(-9,9),z:-104+rng.range(-8,8)},
      {x:-48+rng.range(-12,12),z:154+rng.range(-10,10)}
    ];
    W.clearings=[
      {x:0,z:22,r:11},
      {x:W.portalX,z:W.portalZ,r:17},
      {x:W.sigilPositions[0].x,z:W.sigilPositions[0].z,r:12},
      {x:W.sigilPositions[1].x,z:W.sigilPositions[1].z,r:12},
      {x:W.sigilPositions[2].x,z:W.sigilPositions[2].z,r:12}
    ];
    for(const c of W.clearings) c.y=rawHeight(c.x,c.z);
    W.colliders=[]; W.sigils=[]; W.paths=[]; W.bridges=[]; W.cabins=[];
    W.mainBridge=null; W.leftBridge=null; W.rightSouthBridge=null; W.rightNorthBridge=null;
    waterGrid.fill(0);
    W.waterMats=[]; W.shadowMesh=null; W.treePositions=[];
    campfire=null;
    mistSprites=[]; moteData=[]; leafData=[]; grassMeshes=[]; grassShaders=[]; grassMats=[];
    rainGeo=null; rainMesh=null; rainDrops=[]; W.workbenches=[];
    portal=null; portalMesh=null; giantTree=null;
    rootScene.fog=new THREE.FogExp2(0xb6c4c2,0.0118);
    rootScene.background=new THREE.Color(0xa9bbc0);
    W.weather=['dawn','dawn','fog','dusk','storm'][Math.floor(rng()*5)];
    buildSky();
    buildLights();
    applyWeather();
    buildBridges();
    buildGround();
    buildClearings();
    buildPaths();
    buildWater();
    buildForest();
    buildGrass();
    buildRocksAndLogs();
    buildCabins(rng);
    buildCamp();
    buildPortalArea();
    buildSigils();
    buildAtmosphere();
    W.workbenches=[{x:2.5,z:23.2,r:2.1,label:'ЛАГЕРЬ'}];
    for(const c of W.cabins) W.workbenches.push({x:c.x,z:c.z,r:2.2,label:'ИЗБУШКА'});
    W.ready=true;
    W.generation++;
    return W.mapSeed;
  };

  W.update = function(dt, time, playerPos){
    updateTime=time;
    if(campfire){
      const flicker=0.88+0.12*Math.sin(time*8.4)+0.07*Math.sin(time*14.7+1.3);
      campfire.light.intensity=0.48*flicker;
      campfire.flames[0].scale.y=0.94+0.08*Math.sin(time*9.2);
      campfire.flames[1].scale.y=0.9+0.1*Math.sin(time*11.3+0.8);
      campfire.flames[0].material.opacity=0.69+0.05*Math.sin(time*12.1);
      campfire.flames[1].material.opacity=0.64+0.06*Math.sin(time*10.4+0.9);
    }
    // keep sun shadow centered on player
    if(sun && playerPos){
      sun.position.copy(playerPos).add(tmpV.copy(W.sunDir).multiplyScalar(70));
      sunTarget.position.copy(playerPos);
      sun.target.updateMatrixWorld();
    }
    // grass sway
    for(const m of grassMats){ if(m.userData.shader) m.userData.shader.uniforms.uTime.value=time; }
    // mist
    for(const s of mistSprites){
      const d=s.userData;
      s.position.x=d.baseX+Math.sin(time*d.speed+d.phase)*5.5;
      s.position.z=d.baseZ+Math.cos(time*d.speed*0.8+d.phase)*5.5;
      s.position.y=(d.baseY||0)+0.5+Math.sin(time*0.12+d.bob)*0.25;
    }
    for(const wm of W.waterMats||[]){
      if(wm.mat.map){ wm.mat.map.offset.y-=dt*0.015; wm.mat.map.offset.x+=dt*0.004; }
    }
    // motes
    if(motes && playerPos){
      const pos=motes.geometry.attributes.position.array;
      for(let i=0;i<moteData.length;i++){
        const d=moteData[i];
        pos[i*3+1]+=d.vy*dt;
        pos[i*3]+=Math.sin(time*0.3+d.phase)*0.004;
        const gh=W.height(pos[i*3],pos[i*3+2]);
        if(pos[i*3+1]>gh+11 || pos[i*3+1]<gh+0.1) pos[i*3+1]=gh+0.3+Math.random()*8;
        // wrap around player
        const dx=pos[i*3]-playerPos.x, dz=pos[i*3+2]-playerPos.z;
        if(dx>38) pos[i*3]-=76; else if(dx<-38) pos[i*3]+=76;
        if(dz>38) pos[i*3+2]-=76; else if(dz<-38) pos[i*3+2]+=76;
      }
      motes.geometry.attributes.position.needsUpdate=true;
    }
    // leaves
    if(leaves && playerPos){
      const dummy=new THREE.Object3D();
      for(let i=0;i<leafData.length;i++){
        const p=leafData[i];
        p.x+=p.vx*dt+Math.sin(time*1.2+i)*0.01;
        p.y+=p.vy*dt;
        p.z+=p.vz*dt;
        p.rx+=p.rvx*dt; p.ry+=p.rvy*dt; p.rz+=p.rvz*dt;
        if(p.y<baseHeight(p.x,p.z)-0.2){
          p.y=baseHeight(p.x,p.z)+9+Math.random()*5;
          p.x=playerPos.x+(Math.random()-.5)*90;
          p.z=playerPos.z+(Math.random()-.5)*90;
        }
        const dx=p.x-playerPos.x, dz=p.z-playerPos.z;
        if(dx>30) p.x-=60; else if(dx<-30) p.x+=60;
        if(dz>30) p.z-=60; else if(dz<-30) p.z+=60;
        dummy.position.set(p.x,p.y,p.z);
        dummy.rotation.set(p.rx,p.ry,p.rz);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        leaves.setMatrixAt(i,dummy.matrix);
      }
      leaves.instanceMatrix.needsUpdate=true;
    }
    // rainfall streaks around the player (storm preset)
    if(rainGeo && rainMesh && playerPos){
      const arr=rainGeo.attributes.position.array;
      for(let i=0;i<rainDrops.length;i++){
        const p=rainDrops[i];
        p.y-=26*dt;
        if(p.y<-4){
          p.y=16+Math.random()*7;
          p.x=playerPos.x+(Math.random()-.5)*70;
          p.z=playerPos.z+(Math.random()-.5)*70;
        } else {
          const dx=p.x-playerPos.x, dz=p.z-playerPos.z;
          if(dx>40) p.x-=80; else if(dx<-40) p.x+=80;
          if(dz>40) p.z-=80; else if(dz<-40) p.z+=80;
        }
        const baseY=playerPos.y+p.y;
        const o=i*6;
        arr[o]=p.x; arr[o+1]=baseY+0.25; arr[o+2]=p.z;
        arr[o+3]=p.x+0.08; arr[o+4]=baseY-p.len; arr[o+5]=p.z+0.04;
      }
      rainGeo.attributes.position.needsUpdate=true;
    }
    // portal (open state lives on W.portal, not on the mesh group)
    if(portal){
      const ud=portal.userData;
      const open=!!(W.portal && W.portal.active);
      const ready=!!(W.portal && W.portal.ready);
      const charge=W.portal?(ready?1:U.clamp(W.portal.charge||0,0,1)):0;
      const target=open?0.12+0.88*charge:0.12;
      const ua=ud.mat.uniforms.uActive;
      ua.value += (target-ua.value)*Math.min(1,dt*(open?3.5:2));
      ud.mat.uniforms.uTime.value=time;
      const pulse=0.5+0.5*Math.sin(time*2.6);
      const a=ua.value;
      ud.glow.material.opacity=0.14+0.42*a*(0.6+0.4*pulse);
      if(ud.halo){
        ud.halo.material.opacity=0.04+0.46*a*(0.55+0.45*pulse);
        ud.halo.scale.setScalar(9.5+1.4*pulse);
      }
      ud.light.intensity=0.35+7.5*a*(0.72+0.28*pulse);
      ud.beamMat.opacity=open?(0.2*charge+0.16*pulse*charge):a*0.08;
      ud.beam.rotation.y+=dt*(open?0.4:0.05);
      if(ud.runesMat){
        const k=0.55+0.45*a+(open?0.45*charge+0.45*pulse*charge:0);
        ud.runesMat.color.setRGB(0x5f/255*k,0xe3/255*k,0xc6/255*k);
      }
      if(ud.ringGlow){
        ud.ringGlow.material.opacity=a*(0.16+0.3*(open?pulse*charge:0.2));
        ud.ringGlow.rotation.z+=dt*(open?0.9:0.12);
      }
      if(ud.fireflies){ ud.fireflies.rotation.y+=dt*(open?0.55:0.16); ud.fireflies.material.opacity=0.2+0.65*a; }
      if(open && charge>0.25){
        W.portal.activatedTime+=dt;
        if(Math.random()<dt*9*charge*(ready?1.2:0.5)){
          const bp=W.portal.pos;
          CI.Effects.portalBurst(new THREE.Vector3(bp.x,bp.y+1.55,bp.z), ready?0x66ffe0:0x9fffe8, 1);
        }
      }
    }
    // sigils
    for(const s of W.sigils){
      const d=s.data;
      const pulse=0.5+0.5*Math.sin(time*1.7+s.id*2.1);
      d.light.intensity=(s.destroyed?0.3:1.7)*(0.75+0.25*pulse);
      d.beam.material.opacity=s.destroyed?0.0:0.1+0.07*pulse;
      d.glow.material.opacity=s.destroyed?0.15:0.25+0.12*pulse;
      if(!s.destroyed){
        d.shield.rotation.y+=dt*0.14;
        d.shieldGeo.rotation.y-=dt*0.09;
        const sh=s.shielded?0.1:0.015;
        d.shield.material.opacity=sh*(0.7+0.3*pulse);
        d.shieldGeo.material.opacity=(s.shielded?0.12:0.02);
        if(s.hitTimer>0){
          s.hitTimer-=dt;
          d.mono.rotation.z=Math.sin(s.hitTimer*40)*0.03*Math.min(1,s.hitTimer*4);
        } else d.mono.rotation.z*=0.85;
      } else {
        d.beam.material.opacity=0;
        d.shield.visible=false; d.shieldGeo.visible=false;
        d.mono.rotation.z = Math.min(Math.PI*0.42, d.mono.rotation.z + dt*0.5);
        d.mono.position.y -= dt*0.1;
        if(d.mono.position.y<-0.8) d.mono.visible=false;
      }
    }
  };

  W.getSigil = function(i){ return W.sigils[i]; };
  W.getActiveSigils = function(){ return W.sigils.filter(s=>!s.destroyed); };

  W.resolveCollision = function(pos, radius=0.32){
    let collided=false;
    for(const c of W.colliders){
      const dx=pos.x-c.x, dz=pos.z-c.z;
      const min=c.r+radius;
      const d2=dx*dx+dz*dz;
      if(d2<min*min && d2>0.000001){
        const d=Math.sqrt(d2);
        const push=(min-d)/d;
        pos.x+=dx*push; pos.z+=dz*push;
        collided=true;
      }
    }
    const r=Math.hypot(pos.x,pos.z);
    if(r>W.boundsRadius){
      pos.x*=W.boundsRadius/r; pos.z*=W.boundsRadius/r;
      collided='boundary';
    }
    return collided;
  };

  W.isInBounds = function(x,z){ return Math.hypot(x,z)<W.boundsRadius; };
})();
