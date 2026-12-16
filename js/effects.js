/* ============================================================
   CHICKEN INVASION — particles, tracers, explosions, gore
   ============================================================ */
(function(){
  const CI = window.CI = window.CI || {};
  const U = CI.Utils;
  const E = CI.Effects = {};

  let scene=null;
  let sparkSys=null, smokeSys=null;
  let additivePool=[], normalPool=[], bloodPool=[];
  let tracers=[];
  let casings=[];
  let scorches=[];
  let bloodStains=[];
  let bloodStainNext=0;
  let shockwaves=[];
  let featherMesh=null, feathers=[];
  let meatParts=[];
  let muzzleLight=null, explosionLight=null;
  let shake=0, flash=0;
  let time=0;
  const dummy=new THREE.Object3D();
  const tmpV=new THREE.Vector3();

  // ------------------------------------------------------------
  // generic GPU points
  // ------------------------------------------------------------
  function makePointSystem(max, map, blending, additive){
    const geo=new THREE.BufferGeometry();
    const pos=new Float32Array(max*3);
    const col=new Float32Array(max*3);
    const size=new Float32Array(max);
    const alpha=new Float32Array(max);
    for(let i=0;i<max;i++) pos[i*3+1]=-999;
    geo.setAttribute('position', new THREE.BufferAttribute(pos,3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col,3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size,1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha,1));
    const mat=new THREE.ShaderMaterial({
      uniforms:{ uMap:{value:map} },
      vertexShader:`
        attribute vec3 aColor; attribute float aSize; attribute float aAlpha;
        varying vec3 vColor; varying float vAlpha;
        void main(){
          vColor=aColor; vAlpha=aAlpha;
          vec4 mv=modelViewMatrix*vec4(position,1.0);
          gl_PointSize=aSize*(320.0/max(0.25,-mv.z));
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        uniform sampler2D uMap; varying vec3 vColor; varying float vAlpha;
        void main(){
          vec4 t=texture2D(uMap,gl_PointCoord);
          if(t.a<0.01) discard;
          gl_FragColor=vec4(vColor*t.rgb, t.a*vAlpha);
        }`,
      transparent:true, depthWrite:false, blending, vertexColors:false
    });
    const points=new THREE.Points(geo,mat);
    points.frustumCulled=false;
    points.userData={max, data:[], cursor:0, pos, col, size, alpha};
    for(let i=0;i<max;i++) points.userData.data.push({life:0});
    scene.add(points);
    return points;
  }

  function emitPoints(sys, opts){
    const d=sys.userData;
    let idx=-1;
    for(let k=0;k<d.max;k++){
      const i=(d.cursor+k)%d.max;
      if(d.data[i].life<=0){ idx=i; d.cursor=(i+1)%d.max; break; }
    }
    if(idx<0){ idx=d.cursor; d.cursor=(d.cursor+1)%d.max; }
    const p=d.data[idx];
    p.life=opts.life||0.5; p.maxLife=p.life;
    p.vx=opts.vx||0; p.vy=opts.vy||0; p.vz=opts.vz||0;
    p.g=(opts.gravity!==undefined)?opts.gravity:-6;
    p.drag=opts.drag!==undefined?opts.drag:1.2;
    p.size=opts.size||0.3; p.size0=p.size; p.size1=opts.sizeEnd!==undefined?opts.sizeEnd:p.size*0.2;
    p.a0=opts.alpha!==undefined?opts.alpha:1;
    p.flutter=opts.flutter||0;
    const c=opts.color||{r:1,g:0.8,b:0.4};
    d.pos[idx*3]=opts.x; d.pos[idx*3+1]=opts.y; d.pos[idx*3+2]=opts.z;
    d.col[idx*3]=c.r; d.col[idx*3+1]=c.g; d.col[idx*3+2]=c.b;
    d.size[idx]=p.size; d.alpha[idx]=p.a0;
    d.data[idx]=p;
  }

  function updatePoints(sys, dt){
    const d=sys.userData;
    let needs=false;
    for(let i=0;i<d.max;i++){
      const p=d.data[i];
      if(p.life>0){
        p.life-=dt;
        const t=1-Math.max(0,p.life)/p.maxLife;
        p.vy+=p.g*dt;
        const dr=Math.exp(-p.drag*dt);
        p.vx*=dr; p.vz*=dr;
        d.pos[i*3]+=p.vx*dt; d.pos[i*3+1]+=p.vy*dt; d.pos[i*3+2]+=p.vz*dt;
        if(p.flutter) d.pos[i*3]+=Math.sin((time+i)*7)*p.flutter*dt;
        d.size[i]=U.lerp(p.size0,p.size1,t);
        d.alpha[i]=p.a0*(1-t)*(1-t*0.2);
        if(p.life<=0){ d.pos[i*3+1]=-999; d.alpha[i]=0; }
        needs=true;
      }
    }
    if(needs){
      sys.geometry.attributes.position.needsUpdate=true;
      sys.geometry.attributes.aSize.needsUpdate=true;
      sys.geometry.attributes.aAlpha.needsUpdate=true;
      sys.geometry.attributes.aColor.needsUpdate=true;
    }
  }

  // ------------------------------------------------------------
  // sprite pools
  // ------------------------------------------------------------
  function makeSpritePool(count, map, blending){
    const arr=[];
    for(let i=0;i<count;i++){
      const mat=new THREE.SpriteMaterial({map, transparent:true, opacity:0, depthWrite:false, blending, toneMapped:false});
      const sp=new THREE.Sprite(mat);
      sp.visible=false; sp.userData={life:0};
      scene.add(sp); arr.push(sp);
    }
    return arr;
  }
  function emitSprite(pool, opts){
    let sp=null;
    for(const s of pool){ if(!s.visible){ sp=s; break; } }
    if(!sp) sp=pool[0];
    sp.visible=true;
    sp.position.set(opts.x,opts.y,opts.z);
    const size=opts.size||1;
    sp.scale.set(size,size*(opts.aspect||1),1);
    sp.material.color.set(opts.color||0xffffff);
    sp.material.opacity=opts.opacity!==undefined?opts.opacity:1;
    sp.material.map=opts.map||mapFor(pool);
    sp.userData={life:opts.life||0.5,maxLife:opts.life||0.5,size0:size,size1:opts.sizeEnd||size*1.6,opacity:opts.opacity!==undefined?opts.opacity:1,vy:opts.vy||0,vx:opts.vx||0,vz:opts.vz||0,spin:opts.spin||0,gravity:opts.gravity||0};
    return sp;
  }
  function mapFor(pool){ return pool===additivePool?CI.TEX.glow:CI.TEX.smoke; }
  function updateSpritePool(pool, dt){
    for(const sp of pool){
      if(!sp.visible) continue;
      const p=sp.userData;
      p.life-=dt;
      if(p.life<=0){ sp.visible=false; continue; }
      const t=1-p.life/p.maxLife;
      sp.position.x+=p.vx*dt; sp.position.y+=p.vy*dt; sp.position.z+=p.vz*dt;
      if(p.gravity) p.vy+=p.gravity*dt;
      const s=U.lerp(p.size0,p.size1,Math.sqrt(t));
      sp.scale.set(s,s*(sp.scale.y/sp.scale.x||1),1);
      sp.material.opacity=p.opacity*(1-t);
      if(p.spin) sp.material.rotation+=p.spin*dt;
    }
  }

  // ------------------------------------------------------------
  // tracers
  // ------------------------------------------------------------
  function makeTracer(){
    const mat=new THREE.MeshBasicMaterial({color:0xffe0a0,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),mat);
    mesh.visible=false; mesh.frustumCulled=false;
    scene.add(mesh);
    return {mesh,life:0,maxLife:0,width:0.02};
  }

  E.tracer = function(from,to,color=0xffd18a,width=0.025,life=0.055){
    let t=null;
    for(const tr of tracers){ if(tr.life<=0){ t=tr; break; } }
    if(!t) t=tracers[0];
    const mid=tmpV.copy(from).add(to).multiplyScalar(0.5);
    t.mesh.position.copy(mid);
    t.mesh.lookAt(to);
    const len=from.distanceTo(to);
    t.mesh.scale.set(width,width,len);
    t.mesh.material.color.set(color);
    t.mesh.material.opacity=0.95;
    t.mesh.visible=true;
    t.life=life; t.maxLife=life; t.width=width;
  };
  E.beam = function(from,to,color=0x66ffe0,width=0.07,life=0.12){
    E.tracer(from,to,color,width,life);
  };

  // ------------------------------------------------------------
  // gore feathers
  // ------------------------------------------------------------
  E.featherBurst = function(pos, colorHex, count=10, force=1){
    const c=new THREE.Color(colorHex);
    for(let i=0;i<count && feathers.length<220;i++){
      const idx=feathers.length;
      const p={
        idx,
        x:pos.x+(Math.random()-.5)*0.5, y:pos.y+Math.random()*0.6, z:pos.z+(Math.random()-.5)*0.5,
        vx:(Math.random()-.5)*3.5*force, vy:1.5+Math.random()*3*force, vz:(Math.random()-.5)*3.5*force,
        rx:Math.random()*6, ry:Math.random()*6, rz:Math.random()*6,
        rvx:(Math.random()-.5)*8, rvy:(Math.random()-.5)*8, rvz:(Math.random()-.5)*8,
        life:3.5+Math.random()*2.5, maxLife:5.5, scale:0.7+Math.random()*0.9,
        settled:false
      };
      featherMesh.setColorAt(idx,c);
      feathers.push(p);
    }
    if(featherMesh.instanceColor) featherMesh.instanceColor.needsUpdate=true;
  };

  E.meatPart = function(pos, kind, colorHex){
    let part=null;
    for(const p of meatParts){ if(!p.mesh.visible && p.kind===kind){ part=p; break; } }
    if(!part) for(const p of meatParts){ if(!p.mesh.visible){ part=p; break; } }
    if(!part) return;
    part.mesh.visible=true;
    part.mesh.position.set(pos.x,pos.y+0.4,pos.z);
    part.mesh.rotation.set(Math.random()*6,Math.random()*6,Math.random()*6);
    part.vx=(Math.random()-.5)*4; part.vy=2+Math.random()*4; part.vz=(Math.random()-.5)*4;
    part.rvx=(Math.random()-.5)*9; part.rvy=(Math.random()-.5)*9; part.rvz=(Math.random()-.5)*9;
    part.life=7+Math.random()*2; part.maxLife=7;
    part.mesh.scale.setScalar(1);
    if(part.tint) part.mesh.traverse(o=>{ if(o.isMesh && o.material && o.material.map===CI.TEX.feather) o.material.color.setHex(colorHex||0xd8ccb4); });
  };

  function makeMeatTexture(){
    const S=256,c=U.canvas(S,S),x=c.getContext('2d');
    const g=x.createLinearGradient(0,0,S,S); g.addColorStop(0,'#a7372b'); g.addColorStop(1,'#79231c');
    x.fillStyle=g; x.fillRect(0,0,S,S);
    for(let i=0;i<260;i++){
      x.strokeStyle='rgba('+(190+Math.random()*45|0)+','+(150+Math.random()*55|0)+','+(120+Math.random()*40|0)+','+(0.06+Math.random()*.2)+')';
      x.lineWidth=0.6+Math.random()*2.2;
      const px=Math.random()*S, py=Math.random()*S;
      x.beginPath(); x.moveTo(px,py); x.quadraticCurveTo(px+Math.random()*30,py+Math.random()*20,px+Math.random()*60,py+Math.random()*40); x.stroke();
    }
    for(let i=0;i<180;i++){
      x.fillStyle='rgba(245,225,200,'+(Math.random()*.14)+')';
      x.beginPath(); x.ellipse(Math.random()*S,Math.random()*S,1+Math.random()*5,1+Math.random()*2,Math.random()*6,0,7); x.fill();
    }
    return U.canvasTexture(c,1,1);
  }
  function makeSkinTexture(){
    const S=256,c=U.canvas(S,S),x=c.getContext('2d');
    x.fillStyle='#c79a68'; x.fillRect(0,0,S,S);
    for(let i=0;i<220;i++){
      x.fillStyle='rgba(150,100,60,'+(0.06+Math.random()*.18)+')';
      x.beginPath(); x.arc(Math.random()*S,Math.random()*S,1+Math.random()*4,0,7); x.fill();
    }
    for(let i=0;i<600;i++){
      x.fillStyle='rgba(240,220,185,'+(Math.random()*.16)+')';
      x.fillRect(Math.random()*S,Math.random()*S,1,1+Math.random()*2);
    }
    return U.canvasTexture(c,1,1);
  }

  function buildMeatPools(){
    const meatTex=makeMeatTexture(), skinTex=makeSkinTexture();
    const meatMat=new THREE.MeshStandardMaterial({map:meatTex,roughness:0.72,bumpMap:meatTex,bumpScale:0.008});
    const skinMat=new THREE.MeshStandardMaterial({map:skinTex,roughness:0.8,bumpMap:skinTex,bumpScale:0.006});
    const boneMat=new THREE.MeshStandardMaterial({color:0xe2d7bd,roughness:0.7});
    for(let i=0;i<16;i++){
      const g=new THREE.Group();
      const meat=new THREE.Mesh(new THREE.SphereGeometry(0.085,10,8),skinMat);
      meat.scale.set(1.05,1.65,1.08); meat.position.y=0.06; g.add(meat);
      const meat2=new THREE.Mesh(new THREE.SphereGeometry(0.06,8,6),meatMat);
      meat2.scale.set(0.9,1.2,0.9); meat2.position.set(0.03,-0.02,0.015); g.add(meat2);
      const joint=new THREE.Mesh(new THREE.SphereGeometry(0.035,8,6),skinMat); joint.position.set(0,-0.09,0); g.add(joint);
      const bone=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.022,0.23,8),boneMat);
      bone.position.y=-0.19; bone.rotation.z=0.08; g.add(bone);
      const cap=new THREE.Mesh(new THREE.SphereGeometry(0.031,8,6),boneMat); cap.position.y=-0.31; g.add(cap);
      const foot=new THREE.Mesh(new THREE.SphereGeometry(0.045,8,6),skinMat); foot.scale.set(1.5,0.5,1.1); foot.position.set(0,-0.32,0.035); g.add(foot);
      for(let toe=0;toe<3;toe++){
        const x=(toe-1)*0.043;
        const digit=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.018,0.105,6),skinMat);
        digit.rotation.x=Math.PI/2.5; digit.position.set(x,-0.34,0.085); g.add(digit);
        const claw=new THREE.Mesh(new THREE.ConeGeometry(0.012,0.045,5),boneMat);
        claw.rotation.x=-Math.PI/2; claw.position.set(x,-0.34,0.14); g.add(claw);
      }
      g.visible=false; scene.add(g);
      meatParts.push({mesh:g,kind:'leg',vx:0,vy:0,vz:0,rx:0,ry:0,rz:0,rvx:0,rvy:0,rvz:0,life:0,maxLife:1,tint:true});
    }
    for(let i=0;i<10;i++){
      const g=new THREE.Group();
      const base=new THREE.Mesh(new THREE.SphereGeometry(0.06,7,5),meatMat);
      base.scale.set(1.35,0.68,1.75); g.add(base);
      const wmat=new THREE.MeshStandardMaterial({map:CI.TEX.feather,alphaTest:0.22,side:THREE.DoubleSide,roughness:0.94,color:0x795b3f});
      for(let k=0;k<7;k++){
        const feather=new THREE.Mesh(new THREE.PlaneGeometry(0.105,0.34,1,5),wmat);
        const fan=(k-3)/3;
        feather.position.set(fan*0.055,0.025,-0.015-Math.abs(fan)*0.018);
        feather.rotation.set(-0.22,fan*0.26,fan*0.22); g.add(feather);
      }
      for(let k=0;k<4;k++){
        const covert=new THREE.Mesh(new THREE.PlaneGeometry(0.075,0.19,1,3),wmat);
        covert.position.set((k-1.5)*0.04,0.055,0.045);
        covert.rotation.set(-0.15,(k-1.5)*0.15,(k-1.5)*0.12); g.add(covert);
      }
      g.visible=false; scene.add(g);
      meatParts.push({mesh:g,kind:'wing',vx:0,vy:0,vz:0,rx:0,ry:0,rz:0,rvx:0,rvy:0,rvz:0,life:0,maxLife:1,tint:true});
    }
    for(let i=0;i<8;i++){
      const g=new THREE.Group();
      const carc=new THREE.Mesh(new THREE.SphereGeometry(0.14,12,9),skinMat);
      carc.scale.set(0.92,0.72,1.28); g.add(carc);
      const breast=new THREE.Mesh(new THREE.SphereGeometry(0.1,10,8),meatMat);
      breast.scale.set(0.82,0.72,1.0); breast.position.set(0,-0.025,0.095); g.add(breast);
      const neck=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.06,0.17,8),skinMat);
      neck.position.set(0,0.075,0.15); neck.rotation.x=0.9; g.add(neck);
      const cut=new THREE.Mesh(new THREE.SphereGeometry(0.035,8,6),meatMat);
      cut.position.set(0,0.14,0.205); g.add(cut);
      const featherMat=new THREE.MeshStandardMaterial({map:CI.TEX.feather,alphaTest:0.22,side:THREE.DoubleSide,roughness:0.94,color:0x765238});
      for(let k=0;k<11;k++){
        const a=(k/10-.5)*1.35;
        const feather=new THREE.Mesh(new THREE.PlaneGeometry(0.11,0.31,1,4),featherMat.clone());
        feather.position.set(Math.sin(a)*0.105,0.1+Math.cos(a)*0.025,-0.065+Math.abs(a)*0.015);
        feather.rotation.set(-0.42,a,Math.sin(a)*0.38);
        g.add(feather);
      }
      for(const sx of [-1,1]){
        const stub=new THREE.Mesh(new THREE.CylinderGeometry(0.026,0.043,0.14,7),skinMat);
        stub.position.set(sx*0.09,-0.13,-0.025); g.add(stub);
        const cutBone=new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.019,0.045,7),boneMat);
        cutBone.position.set(sx*0.09,-0.22,-0.025); g.add(cutBone);
      }
      g.visible=false; scene.add(g);
      meatParts.push({mesh:g,kind:'carcass',vx:0,vy:0,vz:0,rx:0,ry:0,rz:0,rvx:0,rvy:0,rvz:0,life:0,maxLife:1,tint:true});
    }
  }

  // ------------------------------------------------------------
  // init
  // ------------------------------------------------------------
  E.init = function(sc){
    scene=sc;
    sparkSys=makePointSystem(700, CI.TEX.glow, THREE.AdditiveBlending, true);
    smokeSys=makePointSystem(420, CI.TEX.smoke, THREE.NormalBlending, false);
    additivePool=makeSpritePool(70, CI.TEX.glow, THREE.AdditiveBlending);
    normalPool=makeSpritePool(90, CI.TEX.smoke, THREE.NormalBlending);
    bloodPool=makeSpritePool(150, CI.TEX.bloodDrop||CI.TEX.blood, THREE.NormalBlending);
    for(let i=0;i<48;i++) tracers.push(makeTracer());
    for(let i=0;i<24;i++){
      const mat=new THREE.MeshStandardMaterial({color:0xb08a3a,metalness:0.8,roughness:0.3});
      const m=new THREE.Mesh(new THREE.BoxGeometry(0.025,0.025,0.06),mat);
      m.visible=false; scene.add(m);
      casings.push({mesh:m,vx:0,vy:0,vz:0,rx:0,ry:0,rz:0,rvx:0,rvy:0,rvz:0,life:0});
    }
    // feather pool
    featherMesh=CI.Models.createFeatherPool(220);
    scene.add(featherMesh);
    buildMeatPools();
    // scorch decals
    const scorchMatBase=new THREE.MeshBasicMaterial({map:CI.TEX.scorch,transparent:true,opacity:0.55,depthWrite:false,color:0x11100d});
    for(let i=0;i<26;i++){
      const m=new THREE.Mesh(new THREE.CircleGeometry(0.6,16),scorchMatBase.clone());
      m.rotation.x=-Math.PI/2; m.position.y=-999; m.visible=false; scene.add(m);
      scorches.push({mesh:m,life:0,maxLife:1});
    }
    // shockwave rings
    for(let i=0;i<10;i++){
      const mat=new THREE.MeshBasicMaterial({color:0xffc78a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
      const m=new THREE.Mesh(new THREE.RingGeometry(0.9,1,32),mat);
      m.rotation.x=-Math.PI/2; m.visible=false; scene.add(m);
      shockwaves.push({mesh:m,life:0,maxLife:0.5,size:1});
    }
    muzzleLight=new THREE.PointLight(0xffb060,0,12); scene.add(muzzleLight);
    explosionLight=new THREE.PointLight(0xff7a30,0,25); scene.add(explosionLight);
  };

  E.getShake = function(){ return shake; };
  E.addShake = function(n){ shake=Math.min(1.4, shake+n); };
  E.getFlash = function(){ return flash; };
  E.decayShake = function(dt){ shake=Math.max(0,shake*Math.exp(-6*dt)-dt*0.15); flash=Math.max(0,flash*Math.exp(-7*dt)); };

  // ------------------------------------------------------------
  // emitters
  // ------------------------------------------------------------
  E.sparks = function(pos, count=10, color=0xffc070, speed=4, life=0.5, gravity=-9, size=0.2){
    const c=new THREE.Color(color);
    for(let i=0;i<count;i++){
      const a=Math.random()*Math.PI*2, e=Math.random()*Math.PI-Math.PI/2;
      const s=speed*(0.3+Math.random());
      emitPoints(sparkSys,{
        x:pos.x+(Math.random()-.5)*0.1, y:pos.y+(Math.random()-.5)*0.1, z:pos.z+(Math.random()-.5)*0.1,
        vx:Math.cos(a)*Math.cos(e)*s, vy:Math.sin(e)*s+speed*0.4, vz:Math.sin(a)*Math.cos(e)*s,
        gravity, drag:1.4, life:life*(0.5+Math.random()), size:size*(0.5+Math.random()),
        sizeEnd:0.02, alpha:1, color:{r:c.r,g:c.g,b:c.b}
      });
    }
  };
  E.blood = function(pos, dir, count=14){
    const c={r:0.32,g:0.035,b:0.02};
    for(let i=0;i<count;i++){
      emitPoints(sparkSys,{
        x:pos.x,y:pos.y,z:pos.z,
        vx:(dir?dir.x:0)*2+ (Math.random()-.5)*4,
        vy:Math.random()*4, vz:(dir?dir.z:0)*2+(Math.random()-.5)*4,
        gravity:-11,drag:0.8,life:0.4+Math.random()*0.5,size:0.06+Math.random()*0.1,sizeEnd:0.02,alpha:0.9,color:c
      });
    }
  };

  // Red billboard sprites (a burst of droplets + a splash blob at the wound)
  // plus a lasting splatter on the ground.
  E.bloodSpray = function(pos, dir, count=10, scale=1){
    if(!bloodPool.length) return;
    const dx=dir?dir.x:0, dy=dir?dir.y:0, dz=dir?dir.z:0;
    const total=Math.round(count*1.9)+5;
    const dropTex=CI.TEX.bloodDrop||CI.TEX.blood;
    for(let i=0;i<total;i++){
      const a=Math.random()*Math.PI*2, s=1.6+Math.random()*4.2;
      const sp=(0.085+Math.random()*0.11)*scale;
      emitSprite(bloodPool,{
        x:pos.x+(Math.random()-.5)*0.18,
        y:pos.y+(Math.random()-.5)*0.2,
        z:pos.z+(Math.random()-.5)*0.18,
        vx:dx*2.0+Math.cos(a)*s*0.6,
        vy:0.6+Math.random()*3.4+Math.max(0,dy),
        vz:dz*2.0+Math.sin(a)*s*0.6,
        gravity:-12,
        life:0.36+Math.random()*0.5,
        size:sp,
        sizeEnd:sp*0.8,
        opacity:0.98,
        color:0xffffff,
        map:dropTex,
        spin:(Math.random()-.5)*5
      });
    }
    const blobs=scale>1.1?2:1;
    for(let i=0;i<blobs;i++){
      emitSprite(bloodPool,{
        x:pos.x+(Math.random()-.5)*0.1,
        y:pos.y+(Math.random()-.5)*0.1,
        z:pos.z+(Math.random()-.5)*0.1,
        vx:dx*0.8, vy:0.4+Math.random()*0.8, vz:dz*0.8, gravity:-5,
        life:0.22+Math.random()*0.16,
        size:(0.26+Math.random()*0.16)*scale,
        sizeEnd:(0.4+Math.random()*0.2)*scale,
        opacity:0.85,
        color:0xffffff,
        map:CI.TEX.blood,
        spin:(Math.random()-.5)*1.5
      });
    }
    // elongated blood streaks / arcs flying out of the wound
    const streaks=Math.max(2,Math.round(3*scale));
    for(let i=0;i<streaks;i++){
      const ca=Math.random()*Math.PI*2, sp=(0.075+Math.random()*0.07)*scale;
      emitSprite(bloodPool,{
        x:pos.x, y:pos.y+(Math.random()-.5)*0.08, z:pos.z,
        vx:dx*6.5+Math.cos(ca)*1.6,
        vy:1.4+Math.random()*2.2+Math.max(0,dy),
        vz:dz*6.5+Math.sin(ca)*1.6,
        gravity:-11,
        life:0.2+Math.random()*0.16,
        size:sp, sizeEnd:sp,
        aspect:3.4+Math.random()*1.8,
        opacity:0.96,
        color:0xffffff,
        map:CI.TEX.blood,
        spin:(Math.random()-.5)*1.6
      });
    }
  };
  E.bloodStain = function(x,z,size=0.8){
    if(!scene) return;
    const gy=CI.World&&CI.World.height?CI.World.height(x,z):0;
    if(gy<-0.15) return; // don't paint open water
    let s;
    if(bloodStains.length<64){
      const mat=new THREE.MeshBasicMaterial({
        map:CI.TEX.blood,transparent:true,opacity:0.9,depthWrite:false,
        color:0xcf3a2a,toneMapped:false,
        polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4
      });
      const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),mat);
      m.rotation.x=-Math.PI/2;
      m.renderOrder=2;
      scene.add(m);
      s={mesh:m,life:0,maxLife:1};
      bloodStains.push(s);
    } else {
      s=bloodStains[bloodStainNext%bloodStains.length];
      bloodStainNext++;
    }
    s.mesh.visible=true;
    s.mesh.position.set(x,gy+0.02,z);
    s.mesh.rotation.set(-Math.PI/2,0,Math.random()*6.28);
    const k=size*(0.82+Math.random()*0.5);
    s.mesh.scale.set(k,k,1);
    s.maxLife=34+Math.random()*20;
    s.life=s.maxLife;
    s.mesh.material.opacity=0.9;
  };
  E.dust = function(pos, count=6, size=0.35, color=0xb9ad96){
    const c=new THREE.Color(color);
    for(let i=0;i<count;i++){
      emitPoints(smokeSys,{
        x:pos.x+(Math.random()-.5)*0.3,y:pos.y+0.05,z:pos.z+(Math.random()-.5)*0.3,
        vx:(Math.random()-.5)*1.5, vy:0.4+Math.random()*1.2, vz:(Math.random()-.5)*1.5,
        gravity:0.2,drag:1.4,life:0.6+Math.random()*0.8,size:size*(0.6+Math.random()),sizeEnd:size*1.8,alpha:0.35,color:{r:c.r,g:c.g,b:c.b}
      });
    }
  };
  E.smoke = function(pos, count=5, size=0.6, color=0x9aa19c, life=1.4, up=1.2){
    const c=new THREE.Color(color);
    for(let i=0;i<count;i++){
      emitPoints(smokeSys,{
        x:pos.x+(Math.random()-.5)*0.3,y:pos.y+Math.random()*0.4,z:pos.z+(Math.random()-.5)*0.3,
        vx:(Math.random()-.5)*0.8, vy:0.5+Math.random()*up, vz:(Math.random()-.5)*0.8,
        gravity:0.4,drag:0.9,life:life*(0.7+Math.random()*0.6),size:size*(0.7+Math.random()*0.7),sizeEnd:size*2.2,alpha:0.3,color:{r:c.r,g:c.g,b:c.b}
      });
    }
  };
  E.muzzle = function(pos, color=0xffc070, size=0.32, light=1.6){
    emitPoints(sparkSys,{x:pos.x,y:pos.y,z:pos.z,vx:0,vy:0,vz:0,gravity:0,drag:0,life:0.07,size,sizeEnd:size*0.4,alpha:1,color:new THREE.Color(color)});
    for(let i=0;i<4;i++){
      emitPoints(sparkSys,{x:pos.x,y:pos.y,z:pos.z,vx:(Math.random()-.5)*2,vy:(Math.random()-.5)*2,vz:(Math.random()-.5)*2,gravity:0,drag:2,life:0.08,size:0.1,sizeEnd:0.01,alpha:1,color:new THREE.Color(color)});
    }
    if(muzzleLight){ muzzleLight.position.copy(pos); muzzleLight.intensity=Math.max(muzzleLight.intensity,light); }
  };
  E.explosion = function(pos, scale=1, color=0xff8a3a, opts={}){
    const epic=!!opts.epic;
    // fireball
    for(let i=0;i<(epic?13:6);i++){
      emitSprite(additivePool,{
        x:pos.x+(Math.random()-.5)*scale*0.8, y:pos.y+(Math.random()-.5)*scale*0.5, z:pos.z+(Math.random()-.5)*scale*0.8,
        size:scale*(epic?1.7+Math.random()*1.7:1.2+Math.random()*1.5), sizeEnd:scale*(epic?3.2+Math.random()*2.2:2.5+Math.random()*2),
        color: i<2?0xfff3d0:color, opacity:0.95, life:0.3+Math.random()*0.35, map:CI.TEX.flare
      });
    }
    // smoke
    for(let i=0;i<(epic?18:9);i++){
      emitSprite(normalPool,{
        x:pos.x+(Math.random()-.5)*scale, y:pos.y+0.3+Math.random()*scale, z:pos.z+(Math.random()-.5)*scale,
        size:scale*(epic?1.45+Math.random()*1.1:1.2+Math.random()), sizeEnd:scale*(epic?3.2+Math.random()*2:2.6+Math.random()*1.5),
        color:epic?0x514b43:0x5c5a52, opacity:epic?0.57:0.45, life:(epic?1.8:1.2)+Math.random()*(epic?2:1.4), vy:(epic?0.8:0.5)+Math.random()*(epic?1.7:1), vx:(Math.random()-.5)*(epic?0.8:0.5), vz:(Math.random()-.5)*(epic?0.8:0.5)
      });
    }
    E.sparks(pos, Math.round((epic?48:22)*scale), 0xffc070, (epic?9:7)*scale, epic?1.0:0.7, -12, 0.22*scale);
    E.sparks(pos, Math.round((epic?26:10)*scale), 0xff6a30, (epic?6:4)*scale, epic?0.8:0.5, -8, 0.18*scale);
    if(epic) E.sparks(pos,Math.round(14*scale),0xffe6ad,5.5*scale,0.65,-7,0.13*scale);
    E.smoke(pos, epic?10:5, (epic?1.05:0.8)*scale, 0x77746a, epic?3.1:2.2, epic?2.4:1.6);
    // expanding pressure rings
    const ringCount=epic?2:1;
    let ringsAdded=0;
    for(const s of shockwaves){
      if(s.life<=0){
        const outer=ringsAdded>0;
        s.life=epic?0.78:0.55; s.maxLife=s.life; s.size=scale*(outer?1.55:1);
        s.mesh.position.set(pos.x, Math.max(0.05,pos.y-(outer?0.22:0.3)), pos.z);
        s.mesh.visible=true; s.mesh.material.opacity=epic?0.9:0.8;
        s.mesh.material.color.setHex(outer?0xff8e43:0xffe0a1);
        ringsAdded++;
        if(ringsAdded>=ringCount) break;
      }
    }
    // scorch
    for(const s of scorches){
      if(s.life<=0){
        s.life=12; s.maxLife=12; s.mesh.visible=true;
        s.mesh.position.set(pos.x, 0.026, pos.z);
        const sc=scale*(epic?1.1+Math.random()*0.65:0.8+Math.random()*0.5);
        s.mesh.scale.set(sc,sc,sc);
        s.mesh.rotation.z=Math.random()*6;
        s.mesh.material.opacity=0.5;
        break;
      }
    }
    if(explosionLight){
      explosionLight.position.copy(pos); explosionLight.intensity=Math.max(explosionLight.intensity, (epic?26:16)*scale);
    }
    E.addShake((epic?0.38:0.22)*scale);
    flash=Math.min(epic?1:0.8, flash+(epic?0.2:0.12)*scale);
    CI.Audio.sfx('explosion', {pos,gain:U.clamp(scale*(epic?1.25:1),0.6,1.8)});
  };

  E.impact = function(pos, normal, color=0xc9b28a){
    E.sparks(pos,4,0xffcf8a,2.4,0.25,-9,0.05);
    E.dust(pos,2,0.18,color);
  };

  E.shell = function(pos, dir){
    let c=null;
    for(const cs of casings){ if(cs.life<=0){ c=cs; break; } }
    if(!c) return;
    c.mesh.visible=true; c.mesh.position.copy(pos);
    c.vx=dir.x*1.5+(Math.random()-.5)*2; c.vy=2+Math.random()*1.5; c.vz=dir.z*1.5+(Math.random()-.5)*2;
    c.rvx=(Math.random()-.5)*20; c.rvy=(Math.random()-.5)*20; c.rvz=(Math.random()-.5)*20;
    c.life=1.6;
  };

  E.portalBurst = function(pos, color=0x66ffe0, count=24){
    const c=new THREE.Color(color);
    for(let i=0;i<count;i++){
      const a=Math.random()*Math.PI*2;
      emitPoints(sparkSys,{
        x:pos.x+Math.cos(a)*1.4, y:pos.y+(Math.random()-.5)*2.5, z:pos.z+Math.sin(a)*0.3,
        vx:Math.cos(a)*0.8, vy:0.4+Math.random()*1.8, vz:Math.sin(a)*0.5,
        gravity:0.1, drag:0.8, life:0.8+Math.random()*1.2, size:0.08+Math.random()*0.1, sizeEnd:0.02,
        alpha:0.9, color:{r:c.r,g:c.g,b:c.b}
      });
    }
  };

  // ------------------------------------------------------------
  // update
  // ------------------------------------------------------------
  E.update = function(dt){
    time+=dt;
    updatePoints(sparkSys,dt);
    updatePoints(smokeSys,dt);
    updateSpritePool(additivePool,dt);
    updateSpritePool(normalPool,dt);
    updateSpritePool(bloodPool,dt);
    // blood splatters dry out and fade
    for(const s of bloodStains){
      if(!s.mesh.visible) continue;
      s.life-=dt;
      if(s.life<=0){ s.mesh.visible=false; continue; }
      if(s.life<6) s.mesh.material.opacity=0.9*(s.life/6);
    }
    // tracers
    for(const t of tracers){
      if(t.life>0){
        t.life-=dt;
        t.mesh.material.opacity=Math.max(0,t.life/t.maxLife)*0.95;
        if(t.life<=0) t.mesh.visible=false;
      }
    }
    // casings
    for(const c of casings){
      if(c.life>0){
        c.life-=dt;
        c.vy-=18*dt;
        c.mesh.position.x+=c.vx*dt; c.mesh.position.y+=c.vy*dt; c.mesh.position.z+=c.vz*dt;
        if(c.mesh.position.y<0.03){ c.mesh.position.y=0.03; c.vy*=-0.35; c.vx*=0.6; c.vz*=0.6; }
        c.mesh.rotation.x+=c.rvx*dt; c.mesh.rotation.y+=c.rvy*dt; c.mesh.rotation.z+=c.rvz*dt;
        if(c.life<=0) c.mesh.visible=false;
      }
    }
    // feathers
    for(let i=feathers.length-1;i>=0;i--){
      const f=feathers[i];
      f.life-=dt;
      if(f.life<=0 || f.y<-0.1){
        // remove by swapping last
        const last=feathers[feathers.length-1];
        if(last!==f){ feathers[i]=last; last.idx=i; }
        feathers.pop();
        dummy.position.set(0,-999,0); dummy.updateMatrix(); featherMesh.setMatrixAt(i,dummy.matrix);
        continue;
      }
      if(!f.settled){
        f.vy-=4.5*dt;
        f.vx*=Math.exp(-1.2*dt); f.vz*=Math.exp(-1.2*dt);
        f.x+=f.vx*dt+Math.sin(time*4+f.rx)*0.2*dt;
        f.y+=f.vy*dt;
        f.z+=f.vz*dt;
        f.rx+=f.rvx*dt; f.ry+=f.rvy*dt; f.rz+=f.rvz*dt;
        if(f.y<0.02){ f.y=0.02; f.vy=0; f.vx*=0.8; f.vz*=0.8; f.settled=true; f.rz=Math.PI/2; }
      }
      const fade=Math.min(1,f.life/0.7);
      dummy.position.set(f.x,f.y,f.z);
      dummy.rotation.set(f.rx,f.ry,f.rz);
      dummy.scale.setScalar(f.scale*fade);
      dummy.updateMatrix();
      featherMesh.setMatrixAt(f.idx,dummy.matrix);
    }
    if(featherMesh) featherMesh.instanceMatrix.needsUpdate=true;
    // meat
    for(const p of meatParts){
      if(p.life>0){
        p.life-=dt;
        p.vy-=14*dt;
        p.mesh.position.x+=p.vx*dt; p.mesh.position.y+=p.vy*dt; p.mesh.position.z+=p.vz*dt;
        if(p.mesh.position.y<0.12){
          p.mesh.position.y=0.12; p.vy*=-0.3; p.vx*=0.5; p.vz*=0.5;
          p.rvx*=0.5; p.rvy*=0.5; p.rvz*=0.5;
        }
        p.mesh.rotation.x+=p.rvx*dt; p.mesh.rotation.y+=p.rvy*dt; p.mesh.rotation.z+=p.rvz*dt;
        if(p.life<1) p.mesh.scale.setScalar(Math.max(0.01,p.life));
        if(p.life<=0) p.mesh.visible=false;
      }
    }
    // scorch fade
    for(const s of scorches){
      if(s.life>0){
        s.life-=dt; s.mesh.material.opacity=Math.min(0.5,s.life/12*0.55);
        if(s.life<=0) s.mesh.visible=false;
      }
    }
    // shockwaves
    for(const s of shockwaves){
      if(s.life>0){
        s.life-=dt;
        const t=1-s.life/s.maxLife;
        s.mesh.visible=true;
        const sc=s.size*(1+t*3.2);
        s.mesh.scale.set(sc,sc,sc);
        s.mesh.material.opacity=(1-t)*0.55;
        if(s.life<=0) s.mesh.visible=false;
      }
    }
    if(muzzleLight) muzzleLight.intensity=Math.max(0,muzzleLight.intensity-dt*55);
    if(explosionLight) explosionLight.intensity=Math.max(0,explosionLight.intensity-dt*65);
    E.decayShake(dt);
  };
})();
