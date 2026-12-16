/* ============================================================
   CHICKEN INVASION — procedural models
   ============================================================ */
(function(){
  const CI = window.CI = window.CI || {};
  const U = CI.Utils;
  const M = CI.Models = {};

  // ------------------------------------------------------------
  // materials
  // ------------------------------------------------------------
  const matCache = new Map();
  M.mat = function(color, opts={}){
    const key = color+'|'+JSON.stringify(opts);
    if(matCache.has(key)) return matCache.get(key);
    const m = new THREE.MeshStandardMaterial(Object.assign({
      color, roughness:0.85, metalness:0.0, flatShading:true
    }, opts));
    m.userData.cached=true;
    matCache.set(key,m);
    return m;
  };
  M.basic = function(color, opts={}){
    const key='b'+color+'|'+JSON.stringify(opts);
    if(matCache.has(key)) return matCache.get(key);
    const m=new THREE.MeshBasicMaterial(Object.assign({color, toneMapped:false},opts));
    m.userData.cached=true;
    matCache.set(key,m);
    return m;
  };
  M.M = {
    steel: M.mat(0x373d3e,{metalness:0.75,roughness:0.34}),
    steelLight: M.mat(0x6a7070,{metalness:0.85,roughness:0.25}),
    darkSteel: M.mat(0x191d1e,{metalness:0.8,roughness:0.38}),
    gunmetal: M.mat(0x252b2c,{metalness:0.8,roughness:0.3}),
    brass: M.mat(0xa87a35,{metalness:0.9,roughness:0.3}),
    brassLight: M.mat(0xd0a24c,{metalness:0.9,roughness:0.25}),
    wood: M.mat(0x6b4528,{roughness:0.86}),
    woodDark: M.mat(0x402917,{roughness:0.9}),
    woodLight: M.mat(0x8a5d34,{roughness:0.82}),
    rubber: M.mat(0x1c1e1c,{roughness:1}),
    bone: M.mat(0xded5bd,{roughness:0.9}),
    boneDark: M.mat(0xbfb49b,{roughness:0.9}),
    leaf: M.mat(0x6b4b27,{roughness:1}),
    stone: M.mat(0x6a6a62,{roughness:0.95}),
    stoneDark: M.mat(0x42443f,{roughness:1}),
    earth: M.mat(0x342519,{roughness:1}),
    metalGlow: M.basic(0xffb15a),
    tealGlow: M.basic(0x6fffe2),
    redGlow: M.basic(0xff5a3c),
    greenGlow: M.basic(0x8dff72),
    blueGlow: M.basic(0x6fbcff),
    purpleGlow: M.basic(0xc48bff),
    whiteGlow: M.basic(0xfff4dc)
  };

  // helpers
  function add(parent, geo, mat, p, r, s){
    const m=new THREE.Mesh(geo,mat);
    if(p) m.position.set(p[0],p[1],p[2]);
    if(r) m.rotation.set(r[0],r[1],r[2]);
    if(s){ if(typeof s==='number') m.scale.setScalar(s); else m.scale.set(s[0],s[1],s[2]); }
    m.castShadow=true; m.receiveShadow=true;
    parent.add(m);
    return m;
  }
  function box(parent,w,h,d,mat,p,r){
    return add(parent,new THREE.BoxGeometry(w,h,d),mat,p,r);
  }
  function cyl(parent,r1,r2,h,seg,mat,p,r){
    return add(parent,new THREE.CylinderGeometry(r1,r2,h,seg),mat,p,r);
  }
  function sph(parent,r,seg,mat,p,s){
    return add(parent,new THREE.SphereGeometry(r,seg,Math.max(4,seg-2)),mat,p,null,s);
  }
  function glowSprite(color, size, opacity=1){
    const s=new THREE.Sprite(new THREE.SpriteMaterial({
      map:CI.TEX.glow, color, transparent:true, opacity,
      blending:THREE.AdditiveBlending, depthWrite:false, toneMapped:false
    }));
    s.scale.set(size,size,1);
    return s;
  }
  M.glowSprite = glowSprite;

  // Role props for special flock members (shield, healer satchel, egg basket,
  // berserker aura). Shared by live enemies and their bestiary thumbnails.
  M.buildRoleProp = function(T, h, r){
    if(!T || (!T.shield && !T.healer && !T.miner && !T.berserk)) return null;
    h=h||1.2; r=r||0.5;
    const g=new THREE.Group(); g.name='roleProp';
    const out={group:g, shieldPlate:null, healGlow:null, mineGlow:null, rageGlow:null};
    if(T.shield){
      const steel=M.mat(0x2b3234,{metalness:0.65,roughness:0.42}).clone();
      const rim=M.mat(0x6b5228,{metalness:0.72,roughness:0.36});
      const w=r*0.66;
      const plate=new THREE.Mesh(new THREE.CylinderGeometry(w*0.92,w,0.07,18),steel);
      plate.rotation.x=Math.PI/2;
      plate.position.set(0,h*0.46,r*0.96); plate.castShadow=true; g.add(plate);
      const rimMesh=new THREE.Mesh(new THREE.TorusGeometry(w*0.98,0.045,8,20),rim);
      rimMesh.position.set(0,h*0.46,r*1.0); g.add(rimMesh);
      const boss=new THREE.Mesh(new THREE.SphereGeometry(w*0.3,10,6),rim);
      boss.scale.z=0.55; boss.position.set(0,h*0.46,r*1.02); g.add(boss);
      out.shieldPlate=plate;
    }
    if(T.healer){
      const bag=new THREE.Mesh(new THREE.BoxGeometry(r*0.9,h*0.28,0.2),M.mat(0x3a3024,{roughness:0.92}));
      bag.position.set(0,h*0.52,-r*0.85); bag.castShadow=true; g.add(bag);
      const crossMat=M.mat(0xd9e9c8,{emissive:0x2d5a1e,emissiveIntensity:0.8,roughness:0.6});
      const c1=new THREE.Mesh(new THREE.BoxGeometry(r*0.3,r*0.08,0.03),crossMat); c1.position.set(0,h*0.5,r*0.82); g.add(c1);
      const c2=new THREE.Mesh(new THREE.BoxGeometry(r*0.08,r*0.25,0.03),crossMat); c2.position.set(0,h*0.5,r*0.82); g.add(c2);
      const glow=glowSprite(0x8dff72,0.5*r,0.3); glow.position.set(0,h*0.5,r*0.86); g.add(glow);
      out.healGlow=glow;
    }
    if(T.miner){
      const basket=new THREE.Mesh(new THREE.CylinderGeometry(r*0.45,r*0.36,h*0.28,8,1,false),M.mat(0x4a3820,{roughness:0.95}));
      basket.position.set(r*0.62,h*0.48,-r*0.62); basket.rotation.x=0.25; g.add(basket);
      for(let i=0;i<3;i++){
        const egg=new THREE.Mesh(new THREE.SphereGeometry(r*0.14,7,5),M.mat(0xe8dcc6,{roughness:0.68}));
        egg.scale.set(1,1.25,1);
        egg.position.set(r*0.62+(i-1)*r*0.2,h*0.58,-r*0.62); g.add(egg);
      }
      const gl=glowSprite(0xff5a2a,0.34*r,0.3); gl.position.set(0,h*0.48,r*0.8); g.add(gl);
      out.mineGlow=gl;
    }
    if(T.berserk){
      const aura=glowSprite(0xff3a1a,1.25*h,0.0); aura.position.set(0,h*0.55,0); g.add(aura);
      out.rageGlow=aura;
    }
    return out;
  };

  // ------------------------------------------------------------
  // weapon visual builders (used by enemies and player)
  // ------------------------------------------------------------
  function addMuzzle(parent, x,y,z, color=0xffc072, size=0.16){
    const o=new THREE.Object3D(); o.position.set(x,y,z);
    const s=glowSprite(color,size,0.85); o.add(s);
    parent.add(o); return o;
  }

  M.buildGunMount = function(kind, scale=1){
    const g=new THREE.Group();
    const st=M.M;
    let muzzle=null;
    if(kind==='melee' || !kind){
      // spurs
      const sp=cyl(g,0.02,0.05,0.18,4,st.bone,[0,0.2,0.35],[Math.PI/2,0,0]);
      return {group:g,muzzle:null};
    }
    if(kind==='egg'){
      box(g,0.4,0.16,0.34,st.woodDark,[0,0.05,0]);
      const tube=cyl(g,0.075,0.1,0.5,6,st.gunmetal,[0,0.2,0.06],[Math.PI/2.6,0,0]);
      const rim=cyl(g,0.1,0.1,0.05,8,st.brass,[0,0.34,0.22],[Math.PI/2.6,0,0]);
      for(let i=0;i<3;i++) sph(g,0.085,7,st.bone,[-0.12+i*0.12,0.18,-0.02]);
      for(let i=0;i<3;i++) sph(g,0.05,6,st.greenGlow,[-0.12+i*0.12,0.19,0.0]);
      muzzle=addMuzzle(g,0,0.43,0.28,0x9dff7a,0.2);
    } else if(kind==='mg'){
      box(g,0.26,0.2,0.55,st.darkSteel,[0,0.12,0]);
      cyl(g,0.045,0.055,0.72,6,st.gunmetal,[0,0.2,0.52],[Math.PI/2,0,0]);
      cyl(g,0.075,0.075,0.1,6,st.brass,[0,0.2,0.86],[Math.PI/2,0,0]);
      box(g,0.14,0.12,0.16,st.steel,[0,0.02,0.06]);
      // ammo belt
      for(let i=0;i<5;i++) box(g,0.035,0.09,0.025,st.brass,[0.14-i*0.018,0.15,-0.12-i*0.05]);
      muzzle=addMuzzle(g,0,0.2,0.92,0xffb15a,0.17);
    } else if(kind==='minigun'){
      box(g,0.3,0.22,0.48,st.darkSteel,[0,0.14,0]);
      const barrels=new THREE.Group(); barrels.position.set(0,0.22,0.18);
      for(let i=0;i<6;i++){
        const a=i/6*Math.PI*2;
        const b=cyl(barrels,0.028,0.028,0.75,5,st.steel,[Math.cos(a)*0.075,0,0.36],[Math.PI/2,0,0]);
      }
      const hub=cyl(barrels,0.11,0.11,0.14,8,st.gunmetal,[0,0,0.02],[Math.PI/2,0,0]);
      g.add(barrels); g.userData.spin=barrels;
      box(g,0.16,0.15,0.2,st.steel,[0.16,0.1,-0.05]);
      for(let i=0;i<4;i++) box(g,0.03,0.08,0.03,st.brass,[0.21,0.12-i*0.04,-0.2-i*0.02]);
      muzzle=addMuzzle(g,0,0.22,0.78,0xffc06a,0.2);
    } else if(kind==='dshk'){
      box(g,0.34,0.26,0.6,st.darkSteel,[0,0.14,0]);
      cyl(g,0.1,0.11,0.9,7,st.gunmetal,[0,0.23,0.6],[Math.PI/2,0,0]);
      cyl(g,0.065,0.075,0.45,6,st.steel,[0,0.23,1.18],[Math.PI/2,0,0]);
      cyl(g,0.13,0.13,0.12,8,st.steel,[0,0.23,1.4],[Math.PI/2,0,0]);
      box(g,0.16,0.18,0.22,st.brass,[0.22,0.08,0.05]);
      // shield
      box(g,0.5,0.34,0.03,st.steel,[0,0.2,0.34]);
      muzzle=addMuzzle(g,0,0.23,1.48,0xffb15a,0.22);
    } else if(kind==='laser_sniper'){
      box(g,0.22,0.16,0.7,st.steel,[0,0.13,0]);
      cyl(g,0.05,0.065,0.75,6,st.gunmetal,[0,0.2,0.6],[Math.PI/2,0,0]);
      for(let i=0;i<4;i++) cyl(g,0.075,0.075,0.04,8,st.blueGlow,[0,0.2,0.32+i*0.14],[Math.PI/2,0,0]);
      box(g,0.06,0.08,0.2,st.darkSteel,[0,0.32,0.15]);
      sph(g,0.05,6,st.blueGlow,[0,0.2,0.2]);
      muzzle=addMuzzle(g,0,0.2,0.98,0x78d6ff,0.2);
    } else if(kind==='rocket'){
      box(g,0.34,0.22,0.52,st.woodDark,[0,0.12,0]);
      for(let ix=0;ix<2;ix++) for(let iy=0;iy<2;iy++){
        cyl(g,0.06,0.06,0.5,6,st.gunmetal,[(ix-.5)*0.14,0.18+iy*0.13,0.18],[Math.PI/2,0,0]);
        cyl(g,0.035,0.06,0.1,6,st.redGlow,[(ix-.5)*0.14,0.18+iy*0.13,0.48],[Math.PI/2,0,0]);
      }
      muzzle=addMuzzle(g,0,0.25,0.54,0xff7a50,0.2);
    } else if(kind==='twin_laser'){
      box(g,0.34,0.2,0.5,st.darkSteel,[0,0.14,0]);
      for(const dx of [-0.1,0.1]){
        cyl(g,0.055,0.065,0.78,6,st.gunmetal,[dx,0.24,0.48],[Math.PI/2,0,0]);
        for(let i=0;i<3;i++) cyl(g,0.072,0.072,0.035,8,i%2?st.redGlow:st.whiteGlow,[dx,0.24,0.2+i*0.16],[Math.PI/2,0,0]);
      }
      muzzle=addMuzzle(g,0,0.24,0.9,0xff6a5a,0.28);
    } else if(kind==='plasma_mortar'){
      box(g,0.42,0.26,0.55,st.darkSteel,[0,0.14,0]);
      const tube=cyl(g,0.14,0.17,0.7,8,st.gunmetal,[0,0.34,0.15],[Math.PI/2.8,0,0]);
      const ring=cyl(g,0.18,0.18,0.06,8,st.purpleGlow,[0,0.48,0.42],[Math.PI/2.8,0,0]);
      sph(g,0.09,7,st.purpleGlow,[0,0.52,0.46]);
      muzzle=addMuzzle(g,0,0.55,0.5,0xc48bff,0.28);
    } else if(kind==='rocket_barrage'){
      box(g,0.4,0.3,0.5,st.woodDark,[0,0.15,0]);
      for(let ix=0;ix<3;ix++) for(let iy=0;iy<2;iy++){
        cyl(g,0.055,0.055,0.48,6,st.gunmetal,[(ix-1)*0.12,0.14+iy*0.14,0.2],[Math.PI/2,0,0]);
        cyl(g,0.035,0.055,0.08,6,st.redGlow,[(ix-1)*0.12,0.14+iy*0.14,0.47],[Math.PI/2,0,0]);
      }
      muzzle=addMuzzle(g,0,0.25,0.52,0xff7450,0.25);
    } else if(kind==='boss'){
      box(g,0.5,0.3,0.6,st.darkSteel,[0,0.2,0]);
      // two shoulder cannons
      for(const dx of [-0.2,0.2]){
        cyl(g,0.065,0.08,0.8,6,st.gunmetal,[dx,0.38,0.32],[Math.PI/2,0,0]);
        for(let i=0;i<3;i++) cyl(g,0.085,0.085,0.04,8,st.redGlow,[dx,0.38,0.06+i*0.18],[Math.PI/2,0,0]);
      }
      box(g,0.2,0.2,0.35,st.brass,[0,0.1,0.1]);
      sph(g,0.14,8,st.redGlow,[0,0.34,0.1]);
      muzzle=addMuzzle(g,0,0.38,0.74,0xff5a3c,0.34);
    } else {
      box(g,0.2,0.12,0.3,st.darkSteel,[0,0.1,0]);
    }
    g.scale.setScalar(scale);
    g.traverse(o=>{ if(o.isMesh){o.castShadow=false;} });
    return {group:g,muzzle};
  };

  // ------------------------------------------------------------
  // Chicken & turkey models
  // ------------------------------------------------------------
  M.STYLE = {
    rhode:   { kind:'chicken', body:0x8f3b22, dark:0x6a2a16, wing:0x7b301a, comb:0xc52e1b, beak:0xd9a23f, leg:0xb07a32, tail:0x5d2412, scale:1.0, headScale:1.0, fluff:false },
    leghorn: { kind:'chicken', body:0xe9e1cf, dark:0xcdc4b0, wing:0xdfd6c2, comb:0xd84a32, beak:0xd9a23f, leg:0xc89a4a, tail:0xc7bfa9, scale:0.94, headScale:1.0, fluff:false },
    australorp:{kind:'chicken', body:0x242a31, dark:0x151a1f, wing:0x1c2229, comb:0xc52e1b, beak:0xc79a43, leg:0x9c8458, tail:0x171c21, scale:1.03, headScale:1.0, fluff:false },
    brahma:  { kind:'chicken', body:0xb98f5c, dark:0x98713f, wing:0xa97d4b, comb:0xb93723, beak:0xd2a24b, leg:0xd7c8a8, tail:0x86602f, scale:1.34, headScale:0.92, fluff:true },
    silkie:  { kind:'chicken', body:0xe7dcc8, dark:0xd4c6ae, wing:0xded0ba, comb:0x6f4f74, beak:0x9c9480, leg:0x8d7f6e, tail:0xcfc2aa, scale:0.86, headScale:0.9, fluff:true },
    polish:  { kind:'chicken', body:0x3b3d47, dark:0x26272e, wing:0x30323a, comb:0x9c3428, beak:0xc9a057, leg:0x9c8458, tail:0x1f2026, scale:0.96, headScale:0.9, fluff:false, crest:0xe8dfc8 },
    frizzle: { kind:'chicken', body:0xa65f30, dark:0x7f4521, wing:0x8e4f27, comb:0xbf3b25, beak:0xd0a04a, leg:0xb98a42, tail:0x74401f, scale:1.0, headScale:1.0, fluff:true, curly:true },
    cornish: { kind:'chicken', body:0xd8d1c1, dark:0xb8ae9a, wing:0xc8bfad, comb:0xc13925, beak:0xd4a146, leg:0xb98b45, tail:0xb0a691, scale:1.13, headScale:0.9, fluff:false, broad:true },
    wyandotte:{kind:'chicken', body:0x9a7757,dark:0x644735,wing:0x826348,comb:0xc63828,beak:0xd1a04a,leg:0xb8874b,tail:0x624a38,scale:1.04,headScale:0.98,fluff:false},
    speckled:{kind:'chicken', body:0xb9b2a1,dark:0x514b43,wing:0x817b6e,comb:0xb93226,beak:0xc59b52,leg:0x988262,tail:0x3e3a34,scale:1.02,headScale:0.98,fluff:false},
    copper:{kind:'chicken', body:0x8c4b2c,dark:0x4b2a1e,wing:0x6d3925,comb:0xc93b27,beak:0xd8a24a,leg:0xad8041,tail:0x39251d,scale:1.08,headScale:1.02,fluff:false},
    henRealistic:{kind:'chicken',body:0x735038,dark:0x4b3224,wing:0x66442f,comb:0xb63b2d,beak:0xc89b58,leg:0x9a7648,tail:0x402b20,scale:1.12,headScale:1.0,fluff:false},
    henWalk:{kind:'chicken',body:0xe6ded0,dark:0x9b8d7a,wing:0xd4c5ad,comb:0xc63b2b,beak:0xc99c50,leg:0xb38a51,tail:0xb6a48b,scale:1.08,headScale:1.0,fluff:false},
    canonir:{kind:'chicken',body:0xc9a66f,dark:0x8d6a3f,wing:0xb28b55,comb:0xd23b28,beak:0xd6a34a,leg:0xc39a54,tail:0x7a5a34,scale:1.1,headScale:1.0,fluff:false},
    wildTurkey:{kind:'turkey',body:0x66452d,dark:0x3c2a1d,wing:0x503824,skin:0x66808a,wattle:0xb54237,beak:0xd4aa61,leg:0x9b7a4d,tail:0x62452b,scale:1.52},
    gooseCanada:{kind:'goose',body:0x554b40,dark:0x312c27,wing:0x5c5145,beak:0xc09639,leg:0x96602e,tail:0x37332d,scale:1.15},
    gooseSnow:{kind:'goose',body:0xd7d1c5,dark:0x514d47,wing:0xb9b3a8,beak:0xc49b4b,leg:0x946034,tail:0x55514b,scale:1.16},

    bronze:  { kind:'turkey', body:0x5b3a24, dark:0x3b2416, wing:0x4b2f1d, skin:0x4f7f8f, wattle:0xb93d32, beak:0xc9a05a, leg:0x9c7a4a, tail:0x6a452a, scale:1.52 },
    white:   { kind:'turkey', body:0xece5d6, dark:0xd0c7b3, wing:0xdcd3c1, skin:0xd4a0a0, wattle:0xd85a4a, beak:0xd2a45a, leg:0xd0b27c, tail:0xded5c2, scale:1.58 },
    bourbon: { kind:'turkey', body:0x7d3524, dark:0x572215, wing:0x6b2b1b, skin:0xbb6655, wattle:0xd1503d, beak:0xd0a45a, leg:0xb08a52, tail:0x8e422c, scale:1.48 },
    slate:   { kind:'turkey', body:0x5a6068, dark:0x3d4249, wing:0x4a5057, skin:0x6d8f9d, wattle:0xb93d45, beak:0xbda06a, leg:0x8f8f8f, tail:0x50565d, scale:1.6 },

    colonel: { kind:'chicken', body:0x792d18, dark:0x541b0d, wing:0x682312, comb:0xe0371f, beak:0xdfb04f, leg:0xb58237, tail:0x47150a, scale:1.7, headScale:1.05, fluff:false, elite:true, armor:true },
    mortar:  { kind:'turkey', body:0x4e555f, dark:0x343941, wing:0x424850, skin:0x6d8f9d, wattle:0xc84a3c, beak:0xbda06a, leg:0x8f8f8f, tail:0x454b52, scale:2.0, elite:true, armor:true },
    gobbler: { kind:'turkey', body:0x4b2f1d, dark:0x2f1b10, wing:0x3e2617, skin:0x4f7f8f, wattle:0xd04a32, beak:0xd9ae5c, leg:0x9c7a4a, tail:0x5c3a24, scale:2.65, elite:true, armor:true, boss:true }
  };

  function buildBird(styleId){
    const st=M.STYLE[styleId] || M.STYLE.rhode;
    const s=st.scale;
    const root=new THREE.Group();
    const bodyMat=M.mat(st.body);
    const darkMat=M.mat(st.dark);
    const wingMat=M.mat(st.wing);
    const combMat=M.mat(st.comb||0xc52e1b,{roughness:0.75});
    const beakMat=M.mat(st.beak||0xd9a23f,{roughness:0.6,metalness:0.1});
    const legMat=M.mat(st.leg||0xb07a32,{roughness:0.8});
    const tailMat=M.mat(st.tail||st.dark);
    const skinMat=M.mat(st.skin||0xc98a76,{roughness:0.8});

    const bodyGroup=new THREE.Group(); bodyGroup.position.y=0.62; root.add(bodyGroup);
    const isTurkey=st.kind==='turkey';
    const bodyW=isTurkey?0.5:0.42, bodyH=isTurkey?0.58:0.48, bodyD=isTurkey?0.68:0.58;
    const body=sph(bodyGroup,1,10,bodyMat,[0,0,0],[bodyW,bodyH,bodyD]);
    if(st.broad) body.scale.set(bodyW*1.12,bodyH*1.03,bodyD*1.04);
    // chest highlight
    sph(bodyGroup,1,8,M.mat(st.body,{roughness:0.9}),[0,-0.02,0.42],[bodyW*0.72,bodyH*0.7,0.12]);

    // wings
    const wings={};
    for(const side of [-1,1]){
      const w=sph(bodyGroup,1,7,wingMat,[side*(bodyW*0.95),0.05,-0.02],[0.09,0.3,0.36]);
      w.rotation.z=side*0.24;
      wings[side]=w;
      // feather tips
      for(let i=0;i<3;i++) add(w,new THREE.ConeGeometry(0.055,0.32,4),wingMat,[side*0.06,0.1-i*0.03,-0.25-i*0.06],[1.4,0,side*0.2]);
    }

    // tail
    const tail=new THREE.Group(); tail.position.set(0,0.12,-bodyD*0.86); bodyGroup.add(tail);
    if(isTurkey){
      for(let i=0;i<7;i++){
        const a=(i-3)*0.26;
        const f=add(tail,new THREE.PlaneGeometry(0.24,0.85),M.mat(st.tail,{side:THREE.DoubleSide,roughness:0.9}),[Math.sin(a)*0.24,0.38,Math.cos(a)*-0.18],[0.45,a,0]);
        f.material.side=THREE.DoubleSide;
        // banding
        add(f,new THREE.PlaneGeometry(0.23,0.15),M.mat(0x2b1a10,{side:THREE.DoubleSide}),[0,-0.18,0.002]);
      }
    } else {
      for(let i=0;i<5;i++){
        const a=(i-2)*0.22;
        add(tail,new THREE.ConeGeometry(0.1,0.62,4),tailMat,[Math.sin(a)*0.14,0.27,-0.1+Math.abs(a)*0.1],[0.62,a,0], [1,1,0.45]);
      }
    }

    // neck + head
    const neck=new THREE.Group(); neck.position.set(0,0.22,bodyD*0.45); bodyGroup.add(neck);
    const neckH=isTurkey?0.46:0.32;
    cyl(neck,isTurkey?0.1:0.09,isTurkey?0.14:0.15,neckH,7,isTurkey?skinMat:M.mat(st.body), [0,neckH*0.5,0.02],[-0.12,0,0]);
    const head=new THREE.Group(); head.position.set(0,neckH+0.07,isTurkey?0.1:0.1); neck.add(head);
    const hs=isTurkey?1.35:1.0*(st.headScale||1);
    const headMesh=sph(head,isTurkey?0.16:0.17,9,isTurkey?skinMat:bodyMat,[0,0,0],[hs,hs,hs*1.05]);
    if(st.kind==='turkey'){
      // bare head, snood, wattle
      cyl(head,0.04,0.045,0.18,5,skinMat,[0.06,0.02,0.12],[Math.PI/2.2,0,0]);
      sph(head,0.06,6,M.mat(st.wattle),[-0.02,-0.11,0.05],[1,1.6,0.8]);
      add(head,new THREE.ConeGeometry(0.065,0.18,5),beakMat,[0,-0.005,0.2],[Math.PI/2,0,0]);
      sph(head,0.028,5,M.M.whiteGlow,[0.105,0.055,0.1]);
      sph(head,0.028,5,M.M.whiteGlow,[-0.105,0.055,0.1]);
      sph(head,0.017,5,M.M.darkSteel,[0.115,0.055,0.13]);
      sph(head,0.017,5,M.M.darkSteel,[-0.115,0.055,0.13]);
      // red crown lump
      sph(head,0.075,6,M.mat(st.wattle), [0,0.13,0],[1.2,0.5,0.9]);
    } else {
      add(head,new THREE.ConeGeometry(0.06,0.17,5),beakMat,[0,0,0.21],[Math.PI/2,0,0]);
      // comb
      for(let i=0;i<3;i++) sph(head,0.062,6,combMat,[0,0.17,-0.02+i*0.055],[1.1,1.35-i*0.12,0.7]);
      // wattle
      sph(head,0.05,6,combMat,[0,-0.12,0.1],[0.8,1.5,0.7]);
      // eyes
      for(const side of [-1,1]){
        sph(head,0.032,6,M.M.whiteGlow,[side*0.12,0.055,0.075],[1,1,0.6]);
        sph(head,0.018,6,M.M.darkSteel,[side*0.128,0.06,0.095]);
      }
      if(st.crest){
        for(let i=0;i<5;i++) sph(head,0.09,6,M.mat(st.crest,{roughness:1}),[(i-2)*0.035,0.22+Math.sin(i)*0.03,-0.02+(i%2)*0.06],[1.2,0.8,1.1]);
      }
      // ear lobes
      for(const side of [-1,1]) sph(head,0.035,5,M.M.whiteGlow,[side*0.145,-0.01,0.02],[0.7,1,0.6]);
    }

    // legs
    const legs={};
    for(const side of [-1,1]){
      const hip=new THREE.Group(); hip.position.set(side*bodyW*0.45,0.46,0.02); root.add(hip);
      cyl(hip,0.026,0.034,0.46,5,legMat,[0,-0.23,0]);
      const foot=new THREE.Group(); foot.position.set(0,-0.46,0.01); hip.add(foot);
      for(let t=-1;t<=1;t++){
        add(foot,new THREE.ConeGeometry(0.025,0.14,4),legMat,[t*0.045,0.0,0.06],[Math.PI/2,0,t*0.35]);
      }
      legs[side]=hip;
      if(st.fluff){
        for(let i=0;i<3;i++) sph(hip,0.075,6,M.mat(st.dark,{roughness:1}),[0,-0.08-i*0.08,0],[1.2,0.8,1.2]);
      }
    }

    // fluff / feathers
    if(st.curly || st.fluff){
      const n=st.curly?18:12;
      for(let i=0;i<n;i++){
        const a=Math.random()*Math.PI*2, b=Math.random()*Math.PI;
        const r=st.curly?0.42:0.3;
        sph(bodyGroup,r*0.22+Math.random()*0.07,5,M.mat(st.wing,{roughness:1}),
          [Math.cos(a)*Math.sin(b)*(bodyW+0.04), Math.cos(b)*(bodyH+0.02), Math.sin(a)*Math.sin(b)*(bodyD+0.04)],
          [1.4,1,1.4]);
      }
      if(st.curly) for(let i=0;i<6;i++) sph(head,0.05,5,M.mat(st.wing),[Math.random()-.5,0.14+Math.random()*.1,Math.random()*.08]);
    }

    // armor for elites
    if(st.armor){
      box(bodyGroup,bodyW*1.7,0.09,bodyD*1.35,M.M.darkSteel,[0,bodyH*0.62,0]);
      for(const side of [-1,1]){
        box(bodyGroup,0.14,0.32,0.5,M.M.gunmetal,[side*bodyW*1.02,0.02,0],[0.2,0,side*0.16]);
        add(bodyGroup,new THREE.ConeGeometry(0.045,0.18,4),M.M.steelLight,[side*bodyW*1.22,0.16,0.12],[0,0,side*-1.1]);
      }
      box(bodyGroup,0.42,0.08,0.32,M.M.brass,[0,bodyH*0.7,0.1]);
      for(let i=0;i<3;i++) sph(bodyGroup,0.035,5,M.M.redGlow,[-0.12+i*0.12,bodyH*0.74,0.26]);
    }
    if(st.boss){
      // crown of bone spikes
      for(let i=0;i<7;i++){
        const a=(i-3)*0.3;
        add(head,new THREE.ConeGeometry(0.05,0.42-i*0.015,5),M.M.bone,[Math.sin(a)*0.12,0.3,Math.cos(a)*0.03],[0,0,a*0.5]);
      }
      // chest reactor
      sph(bodyGroup,0.15,8,M.M.redGlow,[0,0.08,bodyD*0.92]);
      const l=new THREE.PointLight(0xff4a2a,1.2,5); l.position.set(0,0.08,bodyD); bodyGroup.add(l);
    }

    root.scale.setScalar(s);

    return {root, body:bodyGroup, bodyMesh:body, head, neck, tail, wings, legs, style:st};
  }

  M.buildEnemy = function(styleId, weaponKind){
    const bird=buildBird(styleId);
    const st=bird.style;
    const mount=new THREE.Group();
    mount.position.set(0, st.kind==='turkey'?0.62:0.56, -0.07);
    bird.body.add(mount);
    const wm=M.buildGunMount(weaponKind, st.kind==='turkey'?1.05:0.9);
    mount.add(wm.group);
    // straps
    const strapMat=M.M.leather||M.mat(0x3a2517,{roughness:0.9});
    box(bird.body,0.7,0.05,0.09,strapMat,[0,0.03,-0.02],[0,0,0.1]);
    box(bird.body,0.7,0.05,0.09,strapMat,[0,-0.02,0.22],[0,0,-0.1]);

    let bomb=null;
    if(weaponKind==='bomb'){
      const bg=new THREE.Group(); bg.position.set(0,0.42,-0.12); bird.body.add(bg);
      // backpack
      box(bg,0.42,0.4,0.26,M.mat(0x3c3a33,{roughness:0.95}),[0,0,0]);
      for(let i=0;i<3;i++){
        cyl(bg,0.07,0.07,0.42,7,M.mat(0x9c3222,{roughness:0.9}),[-0.12+i*0.12,0.02,0.06],[Math.PI/2,0,0]);
        cyl(bg,0.075,0.075,0.04,7,M.M.brass,[-0.12+i*0.12,0.02,0.27],[Math.PI/2,0,0]);
      }
      const light=sph(bg,0.06,6,M.M.redGlow,[0,0.2,0.16]);
      const fuse=add(bg,new THREE.ConeGeometry(0.03,0.16,4),M.M.bone,[0.12,0.24,0.1],[0,0,0.4]);
      const wire=add(bg,new THREE.TorusGeometry(0.13,0.012,4,10,Math.PI),M.mat(0x222222),[0,0.2,0.08],[0,0,0]);
      bomb={group:bg, light, fuse};
      const pl=new THREE.PointLight(0xff3a1a,0,3); bg.add(pl); bomb.light3d=pl;
    }

    return {root:bird.root, body:bird.body, bodyMesh:bird.bodyMesh, head:bird.head, neck:bird.neck,
      tail:bird.tail, wings:bird.wings, legs:bird.legs, weapon:wm.group, muzzle:wm.muzzle,
      bomb, style:st, styleId};
  };

  // ------------------------------------------------------------
  // Player viewmodels
  // ------------------------------------------------------------
  const gloveMat=M.mat(0x4b3826,{roughness:0.9});
  const sleeveMat=M.mat(0x2f3a2b,{roughness:1});
  const cuffMat=M.mat(0x6e5536,{roughness:0.9});

  function hand(parent, x,y,z, side, rotZ=0){
    const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.z=rotZ;
    // glove
    const palm=add(g,new THREE.BoxGeometry(0.09,0.07,0.13),gloveMat,[0,0,0],[0.2,0,0]);
    palm.castShadow=false;
    for(let i=0;i<4;i++) add(g,new THREE.CylinderGeometry(0.011,0.013,0.075,4),gloveMat,[-0.032+i*0.021,-0.005,-0.09],[Math.PI/2.2,0,0]);
    // thumb
    add(g,new THREE.CylinderGeometry(0.012,0.015,0.07,4),gloveMat,[side*0.045,0.005,-0.035],[Math.PI/2,0,side*0.6]);
    // cuff + sleeve
    cyl(g,0.06,0.07,0.12,6,cuffMat,[0,0.02,0.12],[Math.PI/2.6,0,0]);
    cyl(g,0.055,0.075,0.42,6,sleeveMat,[0,-0.02,0.35],[Math.PI/2.4,0,0]);
    parent.add(g);
    return g;
  }

  function buildViewWeapon(id){
    const g=new THREE.Group();
    const st=M.M;
    let muzzle, spin=null, mag=null, pump=null, bolt=null, sight=null;
    const wt=CI.WEAPONS[id]||{};
    switch(id){
      case 'shotgun': {
        cyl(g,0.035,0.04,0.78,8,st.gunmetal,[0,0.02,-0.18],[Math.PI/2,0,0]);
        cyl(g,0.055,0.055,0.55,8,st.darkSteel,[0,-0.03,-0.13],[Math.PI/2,0,0]);
        box(g,0.1,0.11,0.34,st.steel,[0,0,0.09]);
        box(g,0.085,0.1,0.12,st.woodLight,[0,-0.045,0.0]); // pump
        box(g,0.1,0.13,0.28,st.wood,[0,-0.04,0.25],[0.08,0,0]);
        cyl(g,0.07,0.075,0.05,8,st.rubber,[0,-0.06,0.38],[Math.PI/2,0,0]);
        sight=box(g,0.012,0.022,0.02,st.brassLight,[0,0.055,-0.5]);
        muzzle=new THREE.Object3D(); muzzle.position.set(0,0.02,-0.58); g.add(muzzle);
        pump=box(g,0.09,0.06,0.2,st.woodDark,[0,-0.045,-0.28]);
        hand(g,0.0,-0.09,0.18,1,0.1);
        hand(g,-0.01,-0.02,0.42,-1,0.2);
        break;
      }
      case 'double': {
        for(const dx of [-0.026,0.026]){
          cyl(g,0.026,0.035,0.82,7,st.steel,[dx,0.02,-0.2],[Math.PI/2,0,0]);
          cyl(g,0.04,0.04,0.035,7,st.darkSteel,[dx,0.02,-0.61],[Math.PI/2,0,0]);
        }
        box(g,0.11,0.1,0.26,st.steel,[0,0,0.06]);
        box(g,0.1,0.13,0.32,st.wood,[0,-0.05,0.3],[0.12,0,0]);
        box(g,0.075,0.06,0.18,st.woodLight,[0,-0.05,0.02]);
        // hammers
        for(const dx of [-0.026,0.026]) add(g,new THREE.ConeGeometry(0.018,0.06,4),st.brass,[dx,0.07,0.07],[0.5,0,0]);
        sight=box(g,0.012,0.02,0.02,st.brassLight,[0,0.07,-0.55]);
        muzzle=new THREE.Object3D(); muzzle.position.set(0,0.02,-0.63); g.add(muzzle);
        hand(g,0.0,-0.1,0.25,1,0.1);
        hand(g,-0.04,-0.04,0.1,-1,0.25);
        break;
      }
      case 'minigun': {
        box(g,0.2,0.18,0.34,st.darkSteel,[0,0,-0.03]);
        const barrels=new THREE.Group(); barrels.position.set(0,0.01,-0.27); g.add(barrels);
        for(let i=0;i<6;i++){
          const a=i/6*Math.PI*2;
          cyl(barrels,0.022,0.022,0.7,5,st.steel,[Math.cos(a)*0.055,Math.sin(a)*0.055,-0.35],[Math.PI/2,0,0]);
        }
        cyl(barrels,0.09,0.09,0.1,8,st.gunmetal,[0,0,0.02],[Math.PI/2,0,0]);
        cyl(barrels,0.095,0.095,0.06,8,st.brass,[0,0,-0.7],[Math.PI/2,0,0]);
        // ammo backpack hose
        for(let i=0;i<7;i++) box(g,0.035,0.06,0.03,st.brass,[0.11,0.02-i*0.012,0.13+i*0.02]);
        muzzle=new THREE.Object3D(); muzzle.position.set(0,0.01,-0.77); g.add(muzzle);
        spin=barrels;
        hand(g,0.02,-0.08,0.15,1,0.15);
        hand(g,-0.06,-0.05,-0.1,-1,0.25);
        break;
      }
      case 'gp25':
      case 'ak': {
        box(g,0.08,0.1,0.36,st.gunmetal,[0,0,-0.03]);
        cyl(g,0.025,0.03,0.48,7,st.darkSteel,[0,0.02,-0.4],[Math.PI/2,0,0]);
        box(g,0.07,0.07,0.3,st.wood,[0,-0.015,-0.28]);
        box(g,0.06,0.07,0.16,st.woodLight,[0,0.02,-0.52]);
        // curved mag
        const mg=new THREE.Group(); mg.position.set(0,-0.09,-0.04); g.add(mg);
        for(let i=0;i<3;i++) box(mg,0.055,0.09,0.075,st.steel,[0,-i*0.075,Math.sin(i*0.6)*0.035],[0.16*i,0,0]);
        mag=mg;
        box(g,0.05,0.1,0.24,st.wood,[0,-0.045,0.2],[0.15,0,0]);
        cyl(g,0.02,0.02,0.05,6,st.steel,[0,0.01,-0.65],[Math.PI/2,0,0]);
        sight=box(g,0.012,0.03,0.02,st.steel,[0,0.065,-0.56]);
        muzzle=new THREE.Object3D(); muzzle.position.set(0,0.02,-0.66); g.add(muzzle);
        hand(g,0.0,-0.09,0.1,1,0.1);
        hand(g,-0.01,-0.06,-0.3,-1,0.2);
        break;
      }
      case 'dshk': {
        box(g,0.18,0.16,0.4,st.darkSteel,[0,0,0]);
        cyl(g,0.06,0.07,0.85,8,st.gunmetal,[0,0.03,-0.38],[Math.PI/2,0,0]);
        // perforated shroud
        for(let i=0;i<6;i++) cyl(g,0.09,0.09,0.025,8,st.steel,[0,0.03,-0.12-i*0.09],[Math.PI/2,0,0]);
        cyl(g,0.1,0.1,0.16,8,st.steel,[0,0.03,-0.82],[Math.PI/2,0,0]);
        box(g,0.2,0.16,0.16,st.brass,[0.18,-0.05,0.08]);
        box(g,0.08,0.14,0.3,st.woodDark,[0,-0.08,0.2],[0.1,0,0]);
        sight=box(g,0.02,0.04,0.03,st.steelLight,[0,0.1,-0.7]);
        muzzle=new THREE.Object3D(); muzzle.position.set(0,0.03,-0.92); g.add(muzzle);
        hand(g,0.0,-0.11,0.1,1,0.15);
        hand(g,-0.1,-0.02,-0.32,-1,0.4);
        break;
      }
      case 'autolauncher': {
        box(g,0.15,0.14,0.42,st.woodDark,[0,0,-0.05]);
        for(let ix=0;ix<2;ix++) for(let iy=0;iy<2;iy++){
          cyl(g,0.045,0.045,0.56,6,st.gunmetal,[(ix-.5)*0.075,0.01+(iy-.5)*0.075,-0.35],[Math.PI/2,0,0]);
          cyl(g,0.028,0.045,0.06,6,st.redGlow,[(ix-.5)*0.075,0.01+(iy-.5)*0.075,-0.64],[Math.PI/2,0,0]);
        }
        box(g,0.1,0.12,0.12,st.darkSteel,[0,-0.1,0.02],[0.2,0,0]);
        box(g,0.05,0.06,0.17,st.wood,[0,0.08,0.1]);
        muzzle=new THREE.Object3D(); muzzle.position.set(0,0.01,-0.68); g.add(muzzle);
        hand(g,0.01,-0.11,0.13,1,0.1);
        hand(g,-0.06,-0.03,-0.2,-1,0.3);
        break;
      }
      case 'rpg': {
        cyl(g,0.07,0.08,0.9,8,st.woodDark,[0,0,-0.2],[Math.PI/2,0,0]);
        cyl(g,0.09,0.09,0.22,8,st.wood,[0,0,-0.25],[Math.PI/2,0,0]);
        // warhead
        cyl(g,0.09,0.04,0.28,8,st.olive||M.mat(0x4b5a34,{roughness:0.8}),[0,0,-0.78],[Math.PI/2,0,0]);
        add(g,new THREE.ConeGeometry(0.07,0.18,8),st.brass,[0,0,-0.98],[Math.PI/2,0,0]);
        box(g,0.06,0.14,0.1,st.rubber,[0,-0.1,-0.05]);
        box(g,0.06,0.14,0.1,st.rubber,[0,-0.1,-0.28]);
        sight=box(g,0.03,0.08,0.05,st.darkSteel,[0.08,0.09,-0.3]);
        muzzle=new THREE.Object3D(); muzzle.position.set(0,0,-1.02); g.add(muzzle);
        hand(g,0.0,-0.12,0.06,1,0.1);
        hand(g,-0.01,-0.1,-0.24,-1,0.25);
        break;
      }
      case 'laser': {
        box(g,0.12,0.12,0.46,st.darkSteel,[0,0,-0.03]);
        box(g,0.08,0.08,0.3,st.gunmetal,[0,0.02,-0.35]);
        cyl(g,0.045,0.06,0.62,7,st.steel,[0,0.06,-0.45],[Math.PI/2,0,0]);
        for(let i=0;i<5;i++) cyl(g,0.08,0.08,0.045,8,i%2?st.tealGlow:st.blueGlow,[0,0.06,-0.25-i*0.12],[Math.PI/2,0,0]);
        add(g,new THREE.TorusGeometry(0.1,0.02,5,12),st.tealGlow,[0,0.06,-0.78],[Math.PI/2,0,0]);
        box(g,0.06,0.06,0.18,st.gunmetal,[0,0.15,-0.25]);
        sph(g,0.045,6,st.tealGlow,[0,0.15,-0.36]);
        box(g,0.06,0.12,0.2,st.steel,[0,-0.1,0.05],[0.2,0,0]);
        muzzle=new THREE.Object3D(); muzzle.position.set(0,0.06,-0.82); g.add(muzzle);
        hand(g,0.0,-0.11,0.1,1,0.05);
        hand(g,-0.04,-0.06,-0.22,-1,0.2);
        break;
      }
      case 'naval': {
        // comically large iron cannon
        cyl(g,0.16,0.2,1.05,10,st.darkSteel,[0,0.02,-0.38],[Math.PI/2,0,0]);
        for(let i=0;i<4;i++) cyl(g,0.2,0.2,0.05,12,st.brass,[0,0.02,-0.18-i*0.22],[Math.PI/2,0,0]);
        cyl(g,0.14,0.22,0.22,10,st.steel,[0,0.02,-0.9],[Math.PI/2,0,0]);
        box(g,0.34,0.12,0.4,st.wood,[0,-0.13,-0.05]);
        for(const dx of [-0.13,0.13]) add(g,new THREE.TorusGeometry(0.11,0.03,5,10),st.brass,[dx,-0.16,0.02]);
        box(g,0.08,0.16,0.22,st.woodDark,[0,-0.1,0.3],[0.2,0,0]);
        sight=box(g,0.02,0.06,0.03,st.brassLight,[0,0.21,-0.7]);
        muzzle=new THREE.Object3D(); muzzle.position.set(0,0.02,-1.05); g.add(muzzle);
        hand(g,0.16,-0.18,0.08,1,0.2);
        hand(g,-0.16,-0.16,-0.18,-1,-0.2);
        break;
      }
      default: {
        box(g,0.1,0.1,0.3,st.steel,[0,0,0]);
        muzzle=new THREE.Object3D(); muzzle.position.set(0,0,-0.2); g.add(muzzle);
        hand(g,0,-0.08,0.08,1);
      }
    }
    g.userData={muzzle, spin, mag, pump, bolt, sight, id};
    g.traverse(o=>{ if(o.isMesh){ o.castShadow=false; o.receiveShadow=false; } });
    return g;
  }
  M.buildViewWeapon=buildViewWeapon;

  // muzzle flash
  M.makeMuzzleFlash=function(){
    const g=new THREE.Group();
    const mat=new THREE.SpriteMaterial({map:CI.TEX.flare,color:0xffd08a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,toneMapped:false});
    const s=new THREE.Sprite(mat); s.scale.set(0.6,0.6,1); g.add(s);
    const mat2=new THREE.SpriteMaterial({map:CI.TEX.glow,color:0xff9a4a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,toneMapped:false});
    const s2=new THREE.Sprite(mat2); s2.scale.set(1.1,1.1,1); g.add(s2);
    g.userData={s,s2};
    return g;
  };

  // ------------------------------------------------------------
  // Pickups
  // ------------------------------------------------------------
  M.buildPickup = function(kind, weaponId){
    const g=new THREE.Group();
    const st=M.M;
    if(kind==='health'){
      const canvas=M.mat(0x88785f,{roughness:0.98});
      const binding=M.mat(0x4c4334,{roughness:0.95});
      const patch=M.mat(0xd9d0ba,{roughness:0.92});
      const cross=M.mat(0x8e3026,{roughness:0.9});
      box(g,0.34,0.22,0.25,canvas,[0,0.16,0]);
      box(g,0.36,0.035,0.265,binding,[0,0.29,0]);
      box(g,0.16,0.145,0.012,patch,[0,0.17,0.132]);
      box(g,0.035,0.105,0.014,cross,[0,0.17,0.141]);
      box(g,0.085,0.035,0.014,cross,[0,0.17,0.141]);
      box(g,0.035,0.23,0.035,binding,[0,0.2,-0.01]);
      cyl(g,0.045,0.045,0.22,8,binding,[-0.11,0.16,0]);
      cyl(g,0.045,0.045,0.22,8,binding,[0.11,0.16,0]);
    } else if(kind==='armor'){
      const vest=new THREE.Shape();
      vest.moveTo(-0.12,0.02); vest.lineTo(-0.18,0.22); vest.lineTo(-0.13,0.33);
      vest.lineTo(-0.07,0.29); vest.lineTo(0,0.31); vest.lineTo(0.07,0.29);
      vest.lineTo(0.13,0.33); vest.lineTo(0.18,0.22); vest.lineTo(0.12,0.02); vest.closePath();
      const vestGeo=new THREE.ExtrudeGeometry(vest,{depth:0.085,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:0.012,bevelThickness:0.012});
      const vestMesh=new THREE.Mesh(vestGeo,M.mat(0x55533d,{roughness:0.94})); vestMesh.position.set(0,0.03,-0.05); g.add(vestMesh);
      box(g,0.19,0.16,0.035,M.mat(0x474943,{metalness:0.22,roughness:0.72}),[0,0.22,0.048]);
      box(g,0.035,0.26,0.025,M.mat(0x393a2d,{roughness:0.92}),[-0.105,0.19,0.015]);
      box(g,0.035,0.26,0.025,M.mat(0x393a2d,{roughness:0.92}),[0.105,0.19,0.015]);
      box(g,0.22,0.04,0.11,M.mat(0x413b2b,{roughness:0.94}),[0,0.07,0.01]);
      for(const x of [-0.07,0,0.07]) cyl(g,0.018,0.018,0.012,8,st.darkSteel,[x,0.22,0.071],[Math.PI/2,0,0]);
    } else if(kind==='ammo'){
      const tin=M.mat(0x4d5238,{roughness:0.95});
      const strap=M.mat(0x39372b,{roughness:0.94});
      box(g,0.4,0.22,0.26,tin,[0,0.16,0]);
      box(g,0.42,0.04,0.28,M.mat(0x5b5c48,{roughness:0.9}),[0,0.28,0]);
      box(g,0.06,0.24,0.29,strap,[0,0.17,0]);
      box(g,0.08,0.035,0.018,st.darkSteel,[0,0.18,0.151]);
      for(let i=0;i<4;i++) cyl(g,0.021,0.023,0.105,7,st.brass,[-0.105+i*0.07,0.19,0.15],[Math.PI/2,0,0]);
    } else if(kind==='grenade'){
      sph(g,0.09,10,M.mat(0x3a432f,{roughness:0.92}),[0,0.17,0],[1,1.3,1]);
      box(g,0.06,0.06,0.05,st.darkSteel,[0,0.28,0]);
      add(g,new THREE.TorusGeometry(0.04,0.008,5,10),st.darkSteel,[0,0.33,0],[Math.PI/2,0,0]);
    } else if(kind==='mine'){
      cyl(g,0.16,0.18,0.09,12,M.mat(0x343b2b,{roughness:0.94}),[0,0.1,0]);
      for(let i=0;i<3;i++){
        const a=i/3*Math.PI*2;
        cyl(g,0.015,0.015,0.12,4,st.darkSteel,[Math.cos(a)*0.1,0.17,Math.sin(a)*0.1],[0,0,a]);
      }
      sph(g,0.022,8,M.mat(0x63362b,{roughness:0.8}),[0,0.17,0]);
    } else if(kind==='weapon' && weaponId){
      const w=buildViewWeapon(weaponId);
      w.scale.setScalar(0.62);
      w.rotation.set(0.25,-0.4,0.12);
      w.position.set(0,0.18,0.05);
      g.add(w);
      const def=CI.WEAPONS[weaponId]||{};
      const color=CI.RARITY[def.rarity]||0xffffff;
      const ring=add(g,new THREE.TorusGeometry(0.32,0.012,5,24),M.basic(color), [0,0.16,0],[Math.PI/2,0,0]);
      ring.material.toneMapped=false;
      const gl=glowSprite(color,1.6,0.5); gl.position.y=0.2; g.add(gl);
    }
    g.traverse(o=>{ if(o.isMesh) o.castShadow=false; });
    return g;
  };

  // ------------------------------------------------------------
  // Trees, forest props
  // ------------------------------------------------------------
  M.buildTreeGeometry = function(seed, style=0){
    const rng=U.makeRng(seed);
    const parts=[];
    function branch(start, dir, len, rad, depth){
      const end=start.clone().add(dir.clone().multiplyScalar(len));
      const geo=U.branchGeometry(start,end,rad,rad*(depth===0?0.18:0.62),depth>2?7:5);
      if(geo) parts.push(geo);
      if(depth<=0) return;
      const childCount = depth>=3?3:(rng.chance(0.7)?2:1);
      for(let i=0;i<childCount;i++){
        const nd=dir.clone();
        const angle=(rng.range(0.35,0.9))*(i%2?1:-1);
        const axis=new THREE.Vector3(0,0,1).applyAxisAngle(new THREE.Vector3(1,0,0),rng.range(-.3,.3));
        nd.applyAxisAngle(axis,angle);
        nd.applyAxisAngle(new THREE.Vector3(0,1,0),rng.range(0,Math.PI*2));
        if(nd.y<0.18) nd.y=0.18+rng.range(0,.2);
        nd.normalize();
        const tip=end.clone().add(new THREE.Vector3(rng.range(-.2,.2),0,rng.range(-.2,.2)));
        branch(tip,nd,len*rng.range(0.55,0.76),rad*rng.range(0.46,0.62),depth-1);
      }
      // occasional forks
      if(depth>=3 && rng.chance(0.5)){
        const nd=dir.clone().applyAxisAngle(new THREE.Vector3(1,0,0),rng.range(-.7,.7)).applyAxisAngle(new THREE.Vector3(0,0,1),rng.range(-.7,.7));
        nd.y=Math.max(0.3,nd.y);
        branch(end,nd.normalize(),len*rng.range(0.5,0.7),rad*0.4,depth-1);
      }
    }
    const height=9+rng.range(0,6)+style*1.5;
    const base=new THREE.Vector3(0,0,0);
    // root flare
    for(let i=0;i<3;i++){
      const a=i/3*Math.PI*2+rng.range(0,1);
      const p0=new THREE.Vector3(Math.cos(a)*0.1,0.2,Math.sin(a)*0.1);
      const p1=new THREE.Vector3(Math.cos(a)*0.55,0.0,Math.sin(a)*0.55);
      const g=U.branchGeometry(p0,p1,0.28,0.12,5); if(g) parts.push(g);
    }
    branch(base,new THREE.Vector3(rng.range(-.08,.08),1,rng.range(-.08,.08)).normalize(),height*0.42,0.34+rng.range(0,0.12),4);
    return U.mergeGeometries(parts);
  };

  M.buildGiantTree = function(){
    const g=new THREE.Group();
    const barkMat=M.mat(0x69594a,{map:CI.TEX.bark,roughness:1});
    // trunk
    const trunk=cyl(g,2.2,3.5,17,10,barkMat,[0,8.5,0]);
    trunk.castShadow=true;
    // buttress roots around entrance
    for(let i=0;i<7;i++){
      const a=-Math.PI*0.5 + (i-3)*0.4;
      const start=new THREE.Vector3(Math.cos(a)*2.5,3.2,Math.sin(a)*2.5);
      const mid=new THREE.Vector3(Math.cos(a)*4.8,1.0,Math.sin(a)*4.8);
      const end=new THREE.Vector3(Math.cos(a)*7.5,0.05,Math.sin(a)*7.5);
      const pts=[start,mid,end];
      const tube=new THREE.Mesh(U.tubeAlong(pts,0.75,7,14),barkMat);
      tube.castShadow=true; tube.receiveShadow=true; g.add(tube);
    }
    // overhead arch root
    const archPts=[new THREE.Vector3(-5.2,1.4,2.8),new THREE.Vector3(-2.6,4.2,1.5),new THREE.Vector3(0,4.6,0.8),new THREE.Vector3(2.6,4.2,1.5),new THREE.Vector3(5.2,1.4,2.8)];
    const arch=new THREE.Mesh(U.tubeAlong(archPts,0.55,7,18),barkMat);
    arch.castShadow=true; g.add(arch);
    // small twigs/roots
    for(let i=0;i<14;i++){
      const side=i%2?1:-1;
      const a=side*(0.7+Math.random()*1.4);
      const s=new THREE.Vector3(Math.cos(a)*3.2,2+Math.random()*1.2,Math.sin(a)*3.2);
      const e=new THREE.Vector3(Math.cos(a)*5.5,0.1,Math.sin(a)*5.5);
      const r=new THREE.Mesh(U.tubeAlong([s,new THREE.Vector3((s.x+e.x)/2,0.7,(s.z+e.z)/2),e],0.18+Math.random()*0.15,5,8),barkMat);
      g.add(r);
    }
    // huge ancient crown: twisted bare branches
    const parts=[];
    function limb(start, dir, len, rad, depth){
      const end=start.clone().addScaledVector(dir,len);
      const geo=U.branchGeometry(start,end,rad,rad*(depth?0.55:0.12),depth>1?7:5);
      if(geo) parts.push(geo);
      if(depth<=0) return;
      const n=depth>=2?3:2;
      for(let i=0;i<n;i++){
        const nd=dir.clone();
        nd.x+=(Math.random()-.5)*0.9; nd.z+=(Math.random()-.5)*0.9; nd.y=Math.max(0.2,nd.y+Math.random()*0.35);
        nd.normalize();
        limb(end.clone(),nd,len*(0.58+Math.random()*0.16),rad*(0.45+Math.random()*0.12),depth-1);
      }
    }
    for(let i=0;i<12;i++){
      const a=i/12*Math.PI*2+Math.random()*0.3;
      const y=7.5+Math.random()*7.5;
      const start=new THREE.Vector3(Math.cos(a)*1.5,y,Math.sin(a)*1.5);
      const dir=new THREE.Vector3(Math.cos(a)*(0.55+Math.random()*0.35),0.45+Math.random()*0.35,Math.sin(a)*(0.55+Math.random()*0.35)).normalize();
      limb(start,dir,5.5+Math.random()*4,0.55+Math.random()*0.3,3);
    }
    const crown=new THREE.Mesh(U.mergeGeometries(parts),barkMat);
    crown.castShadow=true; crown.receiveShadow=true; g.add(crown);
    return g;
  };

  M.buildSigil = function(){
    const g=new THREE.Group();
    const stone=M.mat(0x5b5b52,{roughness:0.95});
    const stoneD=M.mat(0x3f423b,{roughness:1});
    // base ring
    for(let i=0;i<7;i++){
      const a=i/7*Math.PI*2;
      const r=2.2+Math.random()*0.5;
      const rock=add(g,new THREE.DodecahedronGeometry(0.2+Math.random()*0.2,0),stone,[Math.cos(a)*r,0.1,Math.sin(a)*r],[Math.random(),Math.random(),Math.random()]);
    }
    // monolith
    const mono=add(g,new THREE.CylinderGeometry(0.26,0.64,3.1,4,3),stone,[0,1.55,0],[0,Math.PI/4,0]);
    mono.castShadow=true;
    add(g,new THREE.CylinderGeometry(0.08,0.3,0.5,4),stoneD,[0,3.28,0],[0,Math.PI/4,0]);
    // rune glows
    const runeMat=M.M.metalGlow;
    for(let i=0;i<3;i++){
      const rune=add(g,new THREE.PlaneGeometry(0.34,0.5),runeMat,[0,1.4+i*0.45,0.44-i*0.03],[-0.06,0,0]);
      rune.material=M.basic(0xff8a3c);
      rune.rotation.x=-0.06;
    }
    const runeSide=add(g,new THREE.PlaneGeometry(0.3,0.7),M.basic(0xff8a3c),[0.46,1.7,0],[0,Math.PI/2,0]);
    // shield sphere
    const shieldMat=new THREE.MeshBasicMaterial({color:0xff7a3c,transparent:true,opacity:0.1,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});
    const shield=new THREE.Mesh(new THREE.SphereGeometry(3.1,18,12),shieldMat);
    shield.position.y=1.6; g.add(shield);
    const shieldGeo=new THREE.Mesh(new THREE.SphereGeometry(3.12,12,8),new THREE.MeshBasicMaterial({color:0xff9a5a,wireframe:true,transparent:true,opacity:0.12,depthWrite:false}));
    shieldGeo.position.y=1.6; g.add(shieldGeo);
    // beam
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.55,42,8,1,true),new THREE.MeshBasicMaterial({color:0xff7a3c,transparent:true,opacity:0.12,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
    beam.position.y=22; g.add(beam);
    const light=new THREE.PointLight(0xff6a30,2.2,16); light.position.y=2.2; g.add(light);
    const glow=glowSprite(0xff7a3c,4.5,0.35); glow.position.y=1.9; g.add(glow);
    // nest, eggs, bones
    for(let i=0;i<8;i++){
      const a=Math.random()*7, r=1.2+Math.random()*1.4;
      add(g,new THREE.CylinderGeometry(0.02,0.03,0.4,4),M.M.boneDark,[Math.cos(a)*r,0.1,Math.sin(a)*r],[Math.PI/2,Math.random()*3,Math.random()]);
    }
    for(let i=0;i<4;i++){
      sph(g,0.11,7,M.M.bone,[0.8+Math.random()*0.7,0.12,-0.8+Math.random()*1.2]);
    }
    g.userData={shield,shieldGeo,beam,light,glow,mono};
    return g;
  };

  M.buildPortal = function(){
    const g=new THREE.Group();
    // stone ring
    const ringMat=M.mat(0x4b4f48,{roughness:0.9});
    const ring=add(g,new THREE.TorusGeometry(1.55,0.13,6,32),ringMat,[0,1.55,0]);
    ring.rotation.y=0;
    // rune studs (shared material so the whole ring can light up on open)
    const runeMat=M.basic(0x5fe3c6);
    for(let i=0;i<12;i++){
      const a=i/12*Math.PI*2;
      add(g,new THREE.BoxGeometry(0.1,0.18,0.08),runeMat,[Math.cos(a)*1.55,1.55+Math.sin(a)*1.55,0.03],[0,0,-a]);
    }
    // portal surface shader
    const geo=new THREE.CircleGeometry(1.42,48);
    const mat=new THREE.ShaderMaterial({
      uniforms:{
        uTime:{value:0},
        uActive:{value:0},
        uColorA:{value:new THREE.Color(0x0a3a3a)},
        uColorB:{value:new THREE.Color(0x66ffe0)},
        uColorC:{value:new THREE.Color(0xdffcf4)}
      },
      vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader:`
        varying vec2 vUv; uniform float uTime; uniform float uActive; uniform vec3 uColorA,uColorB,uColorC;
        void main(){
          vec2 p=vUv*2.0-1.0; float r=length(p); if(r>1.0) discard;
          float a=atan(p.y,p.x);
          float sw=sin(a*5.0 + r*16.0 - uTime*1.5 + sin(a*3.0+uTime*0.7)*1.6);
          float sw2=sin(a*7.0 - r*11.0 + uTime*2.1);
          float core=smoothstep(1.0,0.0,r);
          float rings=smoothstep(0.02,0.0,abs(fract(r*3.2 - uTime*0.13)-0.5)-0.44)*core;
          vec3 col=mix(uColorA,uColorB,core*0.7+0.3*sw*0.5+0.2);
          col=mix(col,uColorC,pow(core,4.0)*0.9);
          col+=uColorB*(0.12+0.1*sw2)*core;
          col*=0.72+0.7*uActive;
          float alpha=clamp((0.44+0.22*sw+0.16*sw2)*core*(0.4+1.0*uActive)+rings*0.22*uActive,0.0,1.0);
          gl_FragColor=vec4(col,alpha);
        }`,
      transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending
    });
    const disc=new THREE.Mesh(geo,mat); disc.position.set(0,1.55,0.02); g.add(disc);
    // inner dark disc for contrast
    const dark=new THREE.Mesh(new THREE.CircleGeometry(1.38,32),new THREE.MeshBasicMaterial({color:0x03100e,transparent:true,opacity:0.55,depthWrite:false}));
    dark.position.set(0,1.55,-0.01); g.add(dark);
    // glow + light
    const glow=glowSprite(0x5fe3c6,7,0.3); glow.position.set(0,1.55,0.3); g.add(glow);
    const halo=glowSprite(0x66ffe0,9.5,0.05); halo.position.set(0,1.55,0.22); g.add(halo);
    const light=new THREE.PointLight(0x5fe3c6,1.2,24); light.position.set(0,1.55,1.2); g.add(light);
    // additive energy ring that spins up when the portal opens
    const ringGlowMat=new THREE.MeshBasicMaterial({color:0x8ffff0,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
    const ringGlow=new THREE.Mesh(new THREE.TorusGeometry(1.72,0.075,6,40),ringGlowMat);
    ringGlow.position.set(0,1.55,0.04); g.add(ringGlow);
    // beam
    const beamMat=new THREE.MeshBasicMaterial({color:0x66ffe0,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.5,1.3,38,10,1,true),beamMat);
    beam.position.y=20; g.add(beam);
    // particles (small sprites pooled by effects system instead)
    g.userData={disc,mat,dark,glow,halo,light,beam,beamMat,ring,ringGlow,runesMat:runeMat};
    return g;
  };

  // feather pool for gore
  M.createFeatherPool = function(count=220){
    const geo=new THREE.PlaneGeometry(0.14,0.32);
    const mat=new THREE.MeshStandardMaterial({map:CI.TEX.feather,transparent:true,alphaTest:0.28,side:THREE.DoubleSide,roughness:0.9,color:0xffffff});
    const mesh=new THREE.InstancedMesh(geo,mat,count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled=false;
    mesh.castShadow=false; mesh.receiveShadow=false;
    mesh.count=count;
    const dummy=new THREE.Object3D();
    for(let i=0;i<count;i++){ dummy.position.set(0,-999,0); dummy.updateMatrix(); mesh.setMatrixAt(i,dummy.matrix); }
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count*3),3);
    return mesh;
  };

  // simple sign / marker for portal entrance
  M.buildMarkerBeam = function(color){
    const g=new THREE.Group();
    const mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:0.22,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.45,50,6,1,true),mat);
    beam.position.y=25; g.add(beam);
    const glow=glowSprite(color,3,0.4); glow.position.y=0.5; g.add(glow);
    g.userData={beam,mat,glow};
    return g;
  };
})();
