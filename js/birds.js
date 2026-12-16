/* ============================================================
   CHICKEN INVASION — high-detail birds (overrides base models)
   ============================================================ */
(function(){
  const CI = window.CI = window.CI || {};
  const U = CI.Utils;
  const M = CI.Models = CI.Models;

  // ------------------------------------------------------------
  // styles — realistic breed palettes
  // ------------------------------------------------------------
  M.STYLE = {
    rhode:   { kind:'chicken', body:0x7c3621, dark:0x4d1e11, wing:0x662917, tail:0x211d1b, comb:0xd23b28, beak:0xd6a34a, leg:0xc39a54, hackle:0xb86c34, scale:1.02, build:'rooster', pattern:'solid', sheen:0x17412c, rooster:true },
    leghorn: { kind:'chicken', body:0xe6dfcf, dark:0xc7bda9, wing:0xd8d0bf, tail:0xd3cbb8, comb:0xd8422d, beak:0xd7a247, leg:0xcaa05b, hackle:0xf2ead9, scale:0.96, build:'slim', pattern:'solid', rooster:false },
    australorp:{kind:'chicken', body:0x23282e, dark:0x12171b, wing:0x1b2127, tail:0x101417, comb:0xc93626, beak:0xc49a4a, leg:0xa68a5d, hackle:0x2f3940, scale:1.05, build:'round', pattern:'sheen', sheen:0x1d5a44, rooster:true },
    brahma:  { kind:'chicken', body:0xb98d58, dark:0x8b6639, wing:0xa87b47, tail:0x6f522f, comb:0xb93b28, beak:0xcea050, leg:0xd3c3a2, hackle:0xd0a66c, scale:1.36, build:'heavy', pattern:'laced', darkbar:0x5f4226, featheredLegs:true, rooster:false },
    silkie:  { kind:'chicken', body:0xe9dfcd, dark:0xd2c5b1, wing:0xddd1bd, tail:0xe2d7c3, comb:0x6f4d72, beak:0x9a907d, leg:0x8d7f6d, hackle:0xf2e9d7, scale:0.86, build:'fluff', pattern:'silkie', fluff:true, rooster:false },
    polish:  { kind:'chicken', body:0x3b3d46, dark:0x23252c, wing:0x2f323a, tail:0x1e2025, comb:0x9f3628, beak:0xc9a058, leg:0x9d875d, hackle:0x51545e, scale:0.98, build:'slim', pattern:'sheen', sheen:0x283f5b, crest:0xeee6d4, rooster:false },
    frizzle: { kind:'chicken', body:0xa86132, dark:0x7c4220, wing:0x8e4f28, tail:0x74401f, comb:0xbd3b27, beak:0xcfa04b, leg:0xb98a44, hackle:0xc98448, scale:1.0, build:'frizzle', pattern:'frizzle', curly:true, rooster:false },
    cornish: { kind:'chicken', body:0xd8d2c4, dark:0xb4aa96, wing:0xc8bfad, tail:0xb8ae9b, comb:0xc13a26, beak:0xd4a247, leg:0xbb8d4b, hackle:0xe7dfd0, scale:1.16, build:'broad', pattern:'solid', broad:true, rooster:false },
    wyandotte:{kind:'chicken',body:0x9a7757,dark:0x644735,wing:0x826348,tail:0x624a38,comb:0xc63828,beak:0xd1a04a,leg:0xb8874b,hackle:0xc69b71,scale:1.04,build:'round',pattern:'laced',darkbar:0x624735,rooster:false},
    speckled:{kind:'chicken',body:0xb9b2a1,dark:0x514b43,wing:0x817b6e,tail:0x3e3a34,comb:0xb93226,beak:0xc59b52,leg:0x988262,hackle:0xd4c9b2,scale:1.02,build:'slim',pattern:'barred',darkbar:0x514b43,rooster:false},
    copper:{kind:'chicken',body:0x8c4b2c,dark:0x4b2a1e,wing:0x6d3925,tail:0x39251d,comb:0xc93b27,beak:0xd8a24a,leg:0xad8041,hackle:0xb4774c,scale:1.08,build:'rooster',pattern:'sheen',sheen:0x55391f,rooster:true},
    henRealistic:{kind:'chicken',body:0x735038,dark:0x4b3224,wing:0x66442f,tail:0x402b20,comb:0xb63b2d,beak:0xc89b58,leg:0x9a7648,hackle:0xb88454,scale:1.12,build:'broad',pattern:'solid',rooster:false},
    henWalk:{kind:'chicken',body:0xe6ded0,dark:0x9b8d7a,wing:0xd4c5ad,tail:0xb6a48b,comb:0xc63b2b,beak:0xc99c50,leg:0xb38a51,hackle:0xe9dfca,scale:1.08,build:'slim',pattern:'solid',rooster:false},
    canonir:{kind:'chicken',body:0xc9a66f,dark:0x8d6a3f,wing:0xb28b55,tail:0x7a5a34,comb:0xd23b28,beak:0xd6a34a,leg:0xc39a54,hackle:0xe0c48f,scale:1.08,build:'round',pattern:'laced',darkbar:0x7a5a34,rooster:false},
    wildTurkey:{kind:'turkey',body:0x66452d,dark:0x3c2a1d,wing:0x503824,tail:0x62452b,skin:0x66808a,wattle:0xb54237,beak:0xd4aa61,leg:0x9b7a4d,scale:1.52,build:'turkey',banded:false,rooster:false},
    gooseCanada:{kind:'goose',body:0x554b40,dark:0x312c27,wing:0x5c5145,tail:0x37332d,beak:0xc09639,leg:0x96602e,scale:1.15,build:'turkey',pattern:'solid',rooster:false},
    gooseSnow:{kind:'goose',body:0xd7d1c5,dark:0x514d47,wing:0xb9b3a8,tail:0x55514b,beak:0xc49b4b,leg:0x946034,scale:1.16,build:'turkey',pattern:'solid',rooster:false},

    bronze:  { kind:'turkey', body:0x51351f, dark:0x301d10, wing:0x432a19, tail:0x50331e, skin:0x4b7480, skinDark:0x2d4650, wattle:0xb93b31, beak:0xcba15b, leg:0x9a774c, scale:1.52, build:'turkey', banded:true, sheen:0x5c3f1f, rooster:false },
    white:   { kind:'turkey', body:0xece5d6, dark:0xc9c0ad, wing:0xded5c3, tail:0xe3dac8, skin:0xc79a9b, skinDark:0x94666a, wattle:0xd45a49, beak:0xd3a55b, leg:0xd0b27c, scale:1.58, build:'turkey', banded:false, rooster:false },
    bourbon: { kind:'turkey', body:0x783424, dark:0x4f2014, wing:0x672b1b, tail:0x7e3c29, skin:0xb36b5e, skinDark:0x7d4038, wattle:0xd2503c, beak:0xd0a45a, leg:0xb08a52, scale:1.5, build:'turkey', banded:true, rooster:false },
    slate:   { kind:'turkey', body:0x585e66, dark:0x383d44, wing:0x4a5057, tail:0x50575f, skin:0x6a8b99, skinDark:0x415a65, wattle:0xba3f47, beak:0xbda06a, leg:0x909090, scale:1.6, build:'turkey', banded:true, rooster:false },

    colonel: { kind:'chicken', body:0x6c2917, dark:0x42170c, wing:0x5b2111, tail:0x1a1614, comb:0xe13b24, beak:0xdfb04f, leg:0xb58237, hackle:0xc17a3b, scale:1.72, build:'rooster', pattern:'solid', sheen:0x1d4b34, rooster:true, elite:true, armor:true },
    mortar:  { kind:'turkey', body:0x4d545d, dark:0x32373e, wing:0x424850, tail:0x464d55, skin:0x6a8b99, skinDark:0x415a65, wattle:0xc84a3c, beak:0xbda06a, leg:0x909090, scale:2.0, build:'turkey', banded:true, elite:true, armor:true },
    gobbler: { kind:'turkey', body:0x4a2e1c, dark:0x2b180d, wing:0x3d2516, tail:0x573520, skin:0x4b7480, skinDark:0x2d4650, wattle:0xd04a32, beak:0xd9ae5c, leg:0x9c7a4a, scale:2.65, build:'turkey', banded:true, sheen:0x6b4a25, elite:true, armor:true, boss:true }
  };

  // ------------------------------------------------------------
  // procedural materials
  // ------------------------------------------------------------
  const texCache=new Map();
  function hx(n){ return '#'+((n>>>0)&0xffffff).toString(16).padStart(6,'0'); }
  function shade(n,f,target){
    const c=new THREE.Color(n);
    const t=new THREE.Color(target);
    c.lerp(t,U.clamp(f,0,1));
    return '#'+c.getHexString();
  }
  function randCol(base, dark, light, t){
    const c=new THREE.Color(base);
    if(t<0.4) c.lerp(new THREE.Color(dark),U.rand(0.06,0.26));
    else if(t>0.62) c.lerp(new THREE.Color(light),U.rand(0.04,0.18));
    else c.offsetHSL((Math.random()-.5)*0.008,0,(Math.random()-.5)*0.035);
    return '#'+c.getHexString();
  }

  function plumageTexture(styleId, st){
    const key='plum_'+styleId;
    if(texCache.has(key)) return texCache.get(key);
    const S=512, c=U.canvas(S,S), x=c.getContext('2d');
    const base=hx(st.body), dark=shade(st.body,0.18,0x000000), light=shade(st.body,0.16,0xffffff);
    x.fillStyle=base; x.fillRect(0,0,S,S);
    // soft, overlapping feather scallops
    const rows=38, cols=32;
    const cell=S/cols;
    for(let r=0;r<rows;r++){
      for(let k=0;k<cols;k++){
        const px=(k+0.5)*cell+(r%2)*cell*0.5;
        const py=(r+0.55)*cell;
        const w=cell*(0.46+Math.random()*0.16);
        const h=cell*(0.6+Math.random()*0.22);
        x.save(); x.translate(px,py); x.rotate((Math.random()-.5)*0.18);
        x.globalAlpha=0.10+Math.random()*0.18;
        x.fillStyle=randCol(st.body,st.dark,0xffffff,Math.random());
        x.beginPath();
        x.moveTo(0,-h);
        x.quadraticCurveTo(w, -h*0.15, w*0.5, h*0.6);
        x.quadraticCurveTo(0,h*0.9,-w*0.5,h*0.6);
        x.quadraticCurveTo(-w,-h*0.15,0,-h);
        x.fill();
        x.globalAlpha=0.07;
        x.strokeStyle=light; x.lineWidth=0.7;
        x.beginPath(); x.moveTo(0,-h*0.85); x.lineTo(0,h*0.55); x.stroke();
        x.restore();
      }
    }
    if(st.pattern==='laced'){
      x.globalAlpha=0.24;
      for(let r=0;r<rows;r++) for(let k=0;k<cols;k++){
        const px=(k+0.5)*cell+(r%2)*cell*0.5, py=(r+0.55)*cell;
        x.strokeStyle=st.darkbar?hx(st.darkbar):dark; x.lineWidth=2.2;
        x.beginPath(); x.ellipse(px,py,cell*0.42,cell*0.46,0,0,7); x.stroke();
      }
    }
    if(st.pattern==='barred'){
      x.globalAlpha=0.18; x.strokeStyle=dark; x.lineWidth=cell*0.5;
      for(let y=0;y<S;y+=cell*2.2){ x.beginPath(); x.moveTo(0,y); x.lineTo(S,y); x.stroke(); }
    }
    if(st.pattern==='sheen' && st.sheen){
      x.globalAlpha=0.10; x.strokeStyle=hx(st.sheen); x.lineWidth=3;
      for(let i=0;i<90;i++){
        const px=Math.random()*S, py=Math.random()*S;
        x.beginPath(); x.moveTo(px,py); x.quadraticCurveTo(px+12,py-8,px+26,py-2); x.stroke();
      }
    }
    if(st.pattern==='frizzle' || st.curly){
      x.globalAlpha=0.18; x.strokeStyle=light; x.lineWidth=3;
      for(let i=0;i<140;i++){
        const px=Math.random()*S, py=Math.random()*S, rr=3+Math.random()*7;
        x.beginPath(); x.arc(px,py,rr,0,Math.PI*1.5); x.stroke();
      }
    }
    if(st.pattern==='silkie'){
      x.globalAlpha=0.12; x.strokeStyle=light; x.lineWidth=1.4;
      for(let i=0;i<900;i++){
        const px=Math.random()*S,py=Math.random()*S;
        x.beginPath(); x.moveTo(px,py); x.quadraticCurveTo(px+4,py-6,px+2,py-12); x.stroke();
      }
    }
    // fine noise
    x.globalAlpha=1;
    for(let i=0;i<7000;i++){
      x.fillStyle='rgba(0,0,0,'+(Math.random()*0.06)+')';
      x.fillRect(Math.random()*S,Math.random()*S,1,1);
    }
    const tex=U.canvasTexture(c,2,2);
    tex.anisotropy=8;
    texCache.set(key,tex);
    return tex;
  }

  function skinTexture(styleId, st){
    const key='skin_'+styleId;
    if(texCache.has(key)) return texCache.get(key);
    const S=256,c=U.canvas(S,S),x=c.getContext('2d');
    const base=hx(st.skin||0x7d8c90), dark=hx(st.skinDark||0x46555a);
    x.fillStyle=base; x.fillRect(0,0,S,S);
    for(let i=0;i<80;i++){
      x.globalAlpha=0.14+Math.random()*0.22;
      x.strokeStyle=dark; x.lineWidth=1+Math.random()*3;
      const py=Math.random()*S;
      x.beginPath(); x.moveTo(0,py); x.bezierCurveTo(S*.3,py+Math.random()*18-9,S*.7,py+Math.random()*18-9,S,py); x.stroke();
    }
    for(let i=0;i<90;i++){
      const px=Math.random()*S,py=Math.random()*S,r=1+Math.random()*4;
      x.globalAlpha=0.25+Math.random()*0.35;
      x.fillStyle=Math.random()<0.5?hx(st.wattle||0xc65a45):dark;
      x.beginPath(); x.arc(px,py,r,0,7); x.fill();
    }
    x.globalAlpha=1;
    return texCache.set(key,U.canvasTexture(c,1.5,2)).get(key);
  }

  function scaleTexture(legHex){
    const key='scale_'+legHex;
    if(texCache.has(key)) return texCache.get(key);
    const S=128,c=U.canvas(S,S),x=c.getContext('2d');
    const base=hx(legHex);
    x.fillStyle=base; x.fillRect(0,0,S,S);
    x.globalAlpha=0.35; x.strokeStyle='#3a2c1a'; x.lineWidth=1.2;
    for(let y=0;y<S;y+=9){
      for(let xx=(y/9%2)*5;xx<S;xx+=10){
        x.beginPath(); x.arc(xx,y,4.4,0,Math.PI); x.stroke();
      }
    }
    x.globalAlpha=1;
    return texCache.set(key,U.canvasTexture(c,1,3)).get(key);
  }

  function bandedFeatherTexture(){
    if(texCache.has('bandedFeather')) return texCache.get('bandedFeather');
    const W=96,H=220,c=U.canvas(W,H),x=c.getContext('2d');
    const src=CI.TEX.feather.image;
    x.drawImage(src,0,0,W,H);
    x.globalCompositeOperation='source-atop';
    x.globalAlpha=0.7; x.fillStyle='#2b1b10';
    for(let y=55;y<H-10;y+=34) x.fillRect(0,y,W,8);
    x.globalAlpha=0.35; x.fillStyle='#d8c29b';
    for(let y=48;y<H-10;y+=34) x.fillRect(0,y,W,3);
    x.globalCompositeOperation='source-over'; x.globalAlpha=1;
    return texCache.set('bandedFeather',U.canvasTexture(c,1,1)).get('bandedFeather');
  }

  const matCache=new Map();
  function bodyMaterial(styleId, st){
    const key='bm_'+styleId;
    if(matCache.has(key)) return matCache.get(key);
    const map=plumageTexture(styleId,st);
    const m=new THREE.MeshStandardMaterial({map, roughness:0.88, metalness:st.pattern==='sheen'?0.16:0.02, bumpMap:map, bumpScale:0.012});
    matCache.set(key,m); return m;
  }
  function skinMaterial(styleId, st){
    const key='sm_'+styleId;
    if(matCache.has(key)) return matCache.get(key);
    const map=skinTexture(styleId,st);
    const m=new THREE.MeshStandardMaterial({map, roughness:0.72, metalness:0.02, bumpMap:map, bumpScale:0.02});
    matCache.set(key,m); return m;
  }
  function legMaterial(st){
    const key='lm_'+(st.leg||0xc39a54)+'_'+(st.kind);
    if(matCache.has(key)) return matCache.get(key);
    const map=scaleTexture(st.leg||0xc39a54);
    const m=new THREE.MeshStandardMaterial({map, roughness:0.85, bumpMap:map, bumpScale:0.01});
    matCache.set(key,m); return m;
  }
  function featherMaterial(banded){
    const key=banded?'fm_banded':'fm_plain';
    if(matCache.has(key)) return matCache.get(key);
    const map=banded?bandedFeatherTexture():CI.TEX.feather;
    const m=new THREE.MeshStandardMaterial({map, alphaTest:0.25, side:THREE.DoubleSide, roughness:0.93, metalness:0.02});
    matCache.set(key,m); return m;
  }

  // ------------------------------------------------------------
  // helpers
  // ------------------------------------------------------------
  const dummy=new THREE.Object3D();
  const tmpM=new THREE.Matrix4();
  const tmpQ=new THREE.Quaternion();
  const tmpV=new THREE.Vector3();
  const Y_AXIS=new THREE.Vector3(0,1,0);

  function mesh(parent,geo,mat,pos,rot,scale,cast=true){
    const m=new THREE.Mesh(geo,mat);
    if(pos) m.position.set(pos[0],pos[1],pos[2]);
    if(rot) m.rotation.set(rot[0],rot[1],rot[2]);
    if(scale){ if(typeof scale==='number') m.scale.setScalar(scale); else m.scale.set(scale[0],scale[1],scale[2]); }
    m.castShadow=cast; m.receiveShadow=true;
    parent.add(m); return m;
  }
  function sphereGeo(rx,ry,rz,seg=20){
    const g=new THREE.SphereGeometry(1,seg,Math.max(8,Math.round(seg*0.7)));
    g.scale(rx,ry,rz);
    return g;
  }
  function mergeMesh(parent,geoms,mat,cast=true){
    const g=U.mergeGeometries(geoms);
    const m=new THREE.Mesh(g,mat);
    m.castShadow=cast; m.receiveShadow=true;
    parent.add(m); return m;
  }
  function cylGeo(r1,r2,h,seg=12){
    return new THREE.CylinderGeometry(r1,r2,h,seg,1,false);
  }

  let FEATHER_GEO=null;
  function featherGeo(){
    if(FEATHER_GEO) return FEATHER_GEO;
    const g=new THREE.PlaneGeometry(0.2,0.9,2,10);
    g.translate(0,0.45,0);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const y=p.getY(i);
      const t=U.clamp(y/0.9,0,1);
      p.setZ(i,Math.sin(t*Math.PI*0.92)*0.055);
      p.setX(i,p.getX(i)*(1-0.14*t));
    }
    g.computeVertexNormals();
    FEATHER_GEO=g;
    return g;
  }

  function featherInstances(parent, mat, list){
    const im=new THREE.InstancedMesh(featherGeo(),mat,Math.max(1,list.length));
    im.castShadow=false; im.receiveShadow=true; im.frustumCulled=false;
    list.forEach((f,i)=>{
      dummy.position.set(f.p[0],f.p[1],f.p[2]);
      dummy.rotation.set(f.r[0],f.r[1],f.r[2]);
      dummy.scale.set(f.s[0],f.s[1],f.s[2]);
      dummy.updateMatrix();
      im.setMatrixAt(i,dummy.matrix);
      im.setColorAt(i,new THREE.Color(f.c));
    });
    im.instanceMatrix.needsUpdate=true;
    if(im.instanceColor) im.instanceColor.needsUpdate=true;
    parent.add(im);
    return im;
  }

  function tint(hex,amt,dir=1){
    const c=new THREE.Color(hex);
    c.offsetHSL((Math.random()-.5)*0.008, (Math.random()-.5)*0.04, (Math.random()-.5)*amt*dir);
    return c.getHex();
  }

  // ------------------------------------------------------------
  // bird
  // ------------------------------------------------------------
  function buildBird(styleId){
    const st=M.STYLE[styleId]||M.STYLE.rhode;
    const root=new THREE.Group();
    const isTurkey=st.kind==='turkey';
    const bodyMat=bodyMaterial(styleId,st);
    const wingMat=bodyMat;
    const skinMat=skinMaterial(styleId,st);
    const combMat=M.mat(st.comb||0xc23a28,{roughness:0.55,metalness:0.03});
    const beakMat=M.mat(st.beak||0xd6a34a,{roughness:0.45,metalness:0.12});
    const legMat=legMaterial(st);
    const eyeWhite=M.mat(0xd9b466,{roughness:0.3});
    const pupil=M.mat(0x090b0a,{roughness:0.2});
    const shine=M.basic(0xfff6e0);

    const bodyGroup=new THREE.Group(); bodyGroup.position.y=0.63; root.add(bodyGroup);

    const bodyW=isTurkey?0.56:(st.build==='broad'?0.52:(st.build==='heavy'?0.5:0.45));
    const bodyH=isTurkey?0.55:(st.build==='broad'?0.52:0.46);
    const bodyD=isTurkey?0.74:(st.build==='broad'?0.66:0.64);

    const core=sphereGeo(bodyW,bodyH,bodyD,28);
    const breast=sphereGeo(bodyW*0.84,bodyH*0.92,bodyD*0.5,22);
    breast.translate(0,-bodyH*0.08,bodyD*0.4);
    const rump=sphereGeo(bodyW*0.78,bodyH*0.72,bodyD*0.46,20);
    rump.translate(0,bodyH*0.05,-bodyD*0.3);
    const bodyMesh=mergeMesh(bodyGroup,[core,breast,rump],bodyMat);

    // tail
    const tail=new THREE.Group();
    tail.position.set(0,bodyH*0.1,-bodyD*0.78); bodyGroup.add(tail);
    const tailBase=mesh(tail,sphereGeo(bodyW*0.42,bodyH*0.35,0.16,14),bodyMat,[0,0.03,0.02],null,null,false);
    const tailList=[];
    const tailMat=featherMaterial(isTurkey&&st.banded);
    if(isTurkey){
      for(let i=0;i<13;i++){
        const a=(i-6)/6;
        const len=0.9+Math.random()*0.18;
        tailList.push({
          p:[a*0.3,0.08,Math.abs(a)*-0.05],
          r:[-0.18-Math.abs(a)*0.22, a*0.12, a*0.62],
          s:[1.25, len*(0.92+Math.random()*0.12), 1],
          c:tint(st.tail,0.08)
        });
      }
      for(let i=0;i<5;i++){
        const a=(i-2)/2;
        tailList.push({p:[a*0.16,0.05,0.06],r:[-0.5,a*0.08,a*0.55],s:[0.8,0.55,1],c:tint(st.dark,0.1)});
      }
    } else {
      for(let i=0;i<9;i++){
        const a=(i-4)/4;
        const len=(st.rooster?1.18:0.95)*(0.85+Math.random()*0.2);
        tailList.push({
          p:[a*0.12,0.1,0],
          r:[-0.58-Math.abs(a)*0.16, a*0.16, a*(st.rooster?0.5:0.4)],
          s:[0.95, len, 1],
          c:tint(st.tail,0.1)
        });
      }
      for(let i=0;i<5;i++){
        const a=(i-2)/2;
        tailList.push({
          p:[a*0.16,0.02,0.09],
          r:[-0.95,a*0.2,a*0.42],
          s:[0.9,0.6,1],
          c:tint(st.tail===0x211d1b?0x3b3026:st.wing,0.1)
        });
      }
    }
    featherInstances(tail,tailMat,tailList);

    // neck
    const neck=new THREE.Group(); bodyGroup.add(neck);
    const neckPts=isTurkey?[
      new THREE.Vector3(0,0.02,0.44),new THREE.Vector3(0,0.22,0.52),
      new THREE.Vector3(0,0.46,0.5),new THREE.Vector3(0,0.57,0.45)
    ]:[
      new THREE.Vector3(0,0.02,0.4),new THREE.Vector3(0,0.14,0.48),
      new THREE.Vector3(0,0.32,0.49),new THREE.Vector3(0,0.44,0.44)
    ];
    const curve=new THREE.CatmullRomCurve3(neckPts,false,'catmullrom',0.5);
    const neckGeo=new THREE.TubeGeometry(curve,10,isTurkey?0.125:0.1,10,false);
    const neckMesh=mesh(neck,neckGeo,isTurkey?skinMat:bodyMat,null,null,null,true);

    const head=new THREE.Group();
    const headPos=neckPts[neckPts.length-1].clone().add(new THREE.Vector3(0,0.035,0.02));
    head.position.copy(headPos); neck.add(head);
    const headR=isTurkey?0.17:0.155;
    const headMesh=mesh(head,sphereGeo(headR,headR*1.06,headR*1.08,20),isTurkey?skinMat:bodyMat);
    // cheeks
    if(!isTurkey){ mesh(head,sphereGeo(headR*0.85,headR*0.7,headR*0.65,14),bodyMat,[0,-0.01,0.025]); }

    if(isTurkey){
      // bare head details
      const snood=mesh(head,new THREE.CylinderGeometry(0.025,0.035,0.2,7),skinMat,[0.01,0.06,0.13],[1.15,0,0],null,false);
      const wattle1=mesh(head,sphereGeo(0.055,0.11,0.045,12),combMat,[0,-0.13,0.06],null,null,false);
      const wattle2=mesh(head,sphereGeo(0.042,0.085,0.04,12),combMat,[0.035,-0.11,0.03],null,null,false);
      for(let i=0;i<6;i++){
        mesh(head,sphereGeo(0.018,0.018,0.018,6),skinMat,[(Math.random()-.5)*0.12,0.09+Math.random()*0.06,-0.02+Math.random()*0.07],null,null,false);
      }
      // crown lump
      mesh(head,sphereGeo(0.07,0.045,0.06,12),combMat,[0,0.13,0.02],null,null,false);
    } else {
      // comb lobes
      const combGeos=[];
      const n=st.rooster?6:4;
      for(let i=0;i<n;i++){
        const g=sphereGeo(0.052+Math.sin(i/n*Math.PI)*0.018,0.085+Math.sin(i/n*Math.PI)*0.03,0.062,10);
        g.translate(0,headR*0.88+Math.sin(i/n*Math.PI)*0.035,-0.08+i*0.036);
        combGeos.push(g);
      }
      mergeMesh(head,combGeos,combMat,false);
      // wattle: two lobes
      mesh(head,sphereGeo(0.045,0.1,0.038,10),combMat,[0,-headR*0.82,0.065],null,null,false);
      mesh(head,sphereGeo(0.03,0.065,0.03,10),combMat,[0.032,-headR*0.75,0.045],null,null,false);
      // ear lobes
      for(const side of [-1,1]) mesh(head,sphereGeo(0.026,0.04,0.02,8),M.mat(0xe9e2d1,{roughness:0.6}),[side*headR*0.9,-0.015,0.02],null,null,false);
      // crest
      if(st.crest){
        const crestMat=bodyMat;
        const crestList=[];
        for(let i=0;i<16;i++){
          const a=Math.random()*Math.PI*2,r=0.02+Math.random()*0.1;
          crestList.push({p:[Math.cos(a)*r,headR*0.65+Math.random()*0.08,Math.sin(a)*r*0.6],r:[U.rand(-0.9,0.2),a,U.rand(-0.5,0.5)],s:[0.55,0.55+Math.random()*0.4,1],c:tint(st.crest||0xeee6d4,0.08)});
        }
        featherInstances(head,featherMaterial(false),crestList);
      }
    }

    // eyes
    for(const side of [-1,1]){
      const ex=side*headR*0.78, ey=headR*0.2, ez=headR*0.6;
      mesh(head,sphereGeo(headR*0.28,headR*0.29,headR*0.17,12),eyeWhite,[ex,ey,ez],null,null,false);
      mesh(head,sphereGeo(headR*0.135,headR*0.16,headR*0.08,10),pupil,[ex+side*0.006,ey,ez+headR*0.11],null,null,false);
      mesh(head,sphereGeo(headR*0.045,headR*0.045,0.008,6),shine,[ex+side*0.012,ey+headR*0.08,ez+headR*0.145],null,null,false);
    }
    // beak
    const beakLen=isTurkey?0.2:0.15;
    mesh(head,new THREE.ConeGeometry(isTurkey?0.05:0.045,beakLen,10),beakMat,[0,-headR*0.05,headR*0.82+beakLen*0.35],[Math.PI/2,0,0],[1,0.7,1],false);
    mesh(head,new THREE.ConeGeometry(isTurkey?0.034:0.03,beakLen*0.62,8),beakMat,[0,-headR*0.22,headR*0.78+beakLen*0.2],[Math.PI/2,0,0],[1,0.5,1],false);
    for(const side of [-1,1]) mesh(head,sphereGeo(0.009,0.009,0.008,5),pupil,[side*0.026,0.02,headR*0.86],null,null,false);

    // hackle feathers around neck base (roosters)
    if(st.rooster){
      const hs=[];
      for(let i=0;i<16;i++){
        const a=(i/16)*Math.PI*2;
        hs.push({
          p:[Math.cos(a)*0.2,0.18+Math.random()*0.12,0.32+Math.sin(a)*0.1],
          r:[U.rand(-1.4,-0.8),a,U.rand(-0.35,0.35)],
          s:[0.55,0.45+Math.random()*0.2,1],
          c:tint(st.hackle||st.body,0.1)
        });
      }
      featherInstances(bodyGroup,featherMaterial(false),hs);
    }

    // wings
    const wings={};
    for(const side of [-1,1]){
      const wg=new THREE.Group();
      wg.position.set(side*bodyW*0.93,bodyH*0.05,0.02);
      wg.rotation.z=side*0.1;
      bodyGroup.add(wg);
      mesh(wg,sphereGeo(0.075,bodyH*0.62,bodyD*0.5,16),bodyMat,[0,0,0],[0.1,0,side*0.12],null,true);
      const fl=[];
      for(let i=0;i<5;i++){
        const a=0.2+i*0.13;
        fl.push({
          p:[0,0.06-i*0.025,-0.02-i*0.03],
          r:[-1.18-a*0.4,side*(0.18+ i*0.05),side*(0.12+i*0.05)],
          s:[0.75,0.75+ i*0.08,1],
          c:tint(st.wing,0.1)
        });
      }
      for(let i=0;i<3;i++){
        fl.push({
          p:[0,0.1,-0.05-i*0.05],
          r:[-1.5,side*0.1,side*0.08],
          s:[0.65,0.45,1],
          c:tint(st.dark,0.1)
        });
      }
      featherInstances(wg,featherMaterial(isTurkey&&st.banded),fl);
      wings[side]=wg;
    }

    // legs
    const legs={};
    const hipY=0.46;
    const legLen=0.46;
    for(const side of [-1,1]){
      const hip=new THREE.Group();
      hip.position.set(side*bodyW*0.38,hipY,0.02);
      root.add(hip);
      mesh(hip,cylGeo(isTurkey?0.045:0.032,isTurkey?0.06:0.045,legLen,10),legMat,[0,-legLen/2,0],null,null,true);
      // thigh feathers
      mesh(hip,sphereGeo(0.1,0.16,0.13,12),bodyMat,[0,-0.08,0],null,null,false);
      const foot=new THREE.Group(); foot.position.set(0,-legLen,0); hip.add(foot);
      // toes
      const toeGeos=[];
      const toeMat=legMat;
      for(let t=-1;t<=1;t++){
        const a=t*0.42;
        const g=cylGeo(0.011,0.018,0.18,6);
        g.rotateX(Math.PI/2); g.rotateY(a*0.5);
        g.translate(Math.sin(a)*0.055,0.012,0.09*Math.cos(a));
        toeGeos.push(g);
      }
      const backToe=cylGeo(0.011,0.016,0.11,6);
      backToe.rotateX(Math.PI/2); backToe.translate(0,0.012,-0.055);
      toeGeos.push(backToe);
      mergeMesh(foot,toeGeos,toeMat,true);
      // claws
      const clawGeos=[];
      for(let t=-1;t<=1;t++){
        const a=t*0.42;
        const g=new THREE.ConeGeometry(0.012,0.05,5);
        g.rotateX(Math.PI/2); g.rotateY(a*0.5);
        g.translate(Math.sin(a)*0.09,0.012,0.18*Math.cos(a));
        clawGeos.push(g);
      }
      mergeMesh(foot,clawGeos,M.mat(0x3b3227,{roughness:0.8}),false);
      legs[side]=hip;
      if(st.featheredLegs){
        for(let i=0;i<4;i++) mesh(hip,sphereGeo(0.08,0.07,0.08,8),bodyMat,[(Math.random()-.5)*0.06,-0.1-i*0.07,(Math.random()-.5)*0.04],null,null,false);
      }
    }

    // fluffy silhouette for silkies / frizzles
    if(st.fluff || st.curly){
      const geos=[];
      const n=st.curly?22:28;
      for(let i=0;i<n;i++){
        const a=Math.random()*Math.PI*2, b=Math.random()*Math.PI;
        const r=0.1+Math.random()*0.14;
        const g=sphereGeo(r,r,r,8);
        g.translate(Math.cos(a)*Math.sin(b)*(bodyW+0.04),Math.cos(b)*(bodyH+0.03),Math.sin(a)*Math.sin(b)*(bodyD+0.04));
        geos.push(g);
      }
      mergeMesh(bodyGroup,geos,bodyMat,false);
      // head tuft
      const hg=[];
      for(let i=0;i<10;i++){
        const g=sphereGeo(0.045+Math.random()*0.03,0.045+Math.random()*0.03,0.045+Math.random()*0.03,7);
        g.translate((Math.random()-.5)*0.16,headR*0.7+Math.random()*0.13,(Math.random()-.5)*0.12);
        hg.push(g);
      }
      mergeMesh(head,hg,bodyMat,false);
    }

    // elite armor — visible, but doesn't hide plumage
    if(st.armor){
      const plateMat=M.mat(0x23282a,{metalness:0.8,roughness:0.36});
      const trimMat=M.mat(0x9c7a38,{metalness:0.9,roughness:0.28});
      mesh(bodyGroup,new THREE.BoxGeometry(bodyW*1.45,0.08,bodyD*0.95),plateMat,[0,bodyH*0.9,-0.02],[-0.1,0,0],null,true);
      for(const side of [-1,1]){
        mesh(bodyGroup,new THREE.BoxGeometry(0.11,0.3,bodyD*0.52),plateMat,[side*bodyW*0.95,0.02,0.06],[0.1,0,side*0.1],null,true);
        mesh(bodyGroup,new THREE.BoxGeometry(0.13,0.05,0.22),trimMat,[side*bodyW*0.98,0.18,0.12],null,null,true);
        for(let i=0;i<3;i++) mesh(bodyGroup,new THREE.SphereGeometry(0.016,5,4),trimMat,[side*bodyW*1.01,0.11-i*0.08,0.22],null,null,false);
      }
      mesh(bodyGroup,new THREE.BoxGeometry(bodyW*1.1,0.06,0.12),trimMat,[0,bodyH*0.92,bodyD*0.55],null,null,true);
      for(let i=0;i<4;i++) mesh(bodyGroup,new THREE.SphereGeometry(0.018,5,4),M.M.redGlow,[-0.14+i*0.09,bodyH*0.96,bodyD*0.6],null,null,false);
    }
    if(st.boss){
      const spikeMat=M.mat(0x2b2b28,{metalness:0.7,roughness:0.4});
      for(let i=0;i<7;i++){
        const a=(i-3)*0.28;
        mesh(head,new THREE.ConeGeometry(0.05,0.32-i*0.012,6),spikeMat,[Math.sin(a)*0.12,0.26,Math.cos(a)*0.03],[0.1,0,a*0.6],null,true);
      }
      mesh(bodyGroup,sphereGeo(0.14,0.14,0.1,16),M.M.redGlow,[0,0.12,bodyD*0.9],null,null,false);
      const l=new THREE.PointLight(0xff4a2a,1.3,6); l.position.set(0,0.15,bodyD*0.95); bodyGroup.add(l);
      // scarred collar
      mesh(bodyGroup,new THREE.TorusGeometry(bodyW*0.9,0.035,6,20),M.mat(0x5b3a1c,{roughness:0.8}),[0,bodyH*0.72,0.05],[1.2,0,0],null,true);
    }

    // harness + mount
    const mount=new THREE.Group();
    mount.position.set(0,bodyH*0.88+0.06,-0.02);
    bodyGroup.add(mount);
    const strapMat=M.mat(0x2f2116,{roughness:0.86});
    mesh(bodyGroup,new THREE.TorusGeometry(bodyW*1.04,0.022,5,26),strapMat,[0,0.02,0.02],[Math.PI/2,0,0],[1,1,bodyD/bodyW*0.9],true);
    mesh(bodyGroup,new THREE.TorusGeometry(bodyW*0.92,0.02,5,26),strapMat,[0,0.02,bodyD*0.27],[Math.PI/2,0,0],[1,1,bodyD/bodyW*0.7],true);
    mesh(bodyGroup,new THREE.BoxGeometry(bodyW*1.15,0.1,bodyD*0.5),M.mat(0x3b2c1c,{roughness:0.9}),[0,bodyH*0.76,-0.05],[-0.15,0,0],null,true);
    mesh(mount,new THREE.BoxGeometry(bodyW*0.75,0.045,bodyD*0.35),M.mat(0x5c4b33,{metalness:0.3,roughness:0.7}),[0,0,0],null,null,true);
    for(const sx of [-1,1]) for(const sz of [-1,1]) mesh(mount,new THREE.CylinderGeometry(0.012,0.012,0.05,5),M.M.brass,[sx*bodyW*0.28,0.02,sz*bodyD*0.12],null,null,false);

    root.scale.setScalar(st.scale);
    return {
      root, body:bodyGroup, bodyMesh, head, neck, tail, wings, legs,
      style:st, styleId, mount, bodyW, bodyH, bodyD,
      base:{headY:head.position.y,headZ:head.position.z,neckY:neck.position.y,neckZ:neck.position.z,tailRot:tail.rotation.y}
    };
  }

  // ------------------------------------------------------------
  // build enemy with visible weapons
  // ------------------------------------------------------------
  M.buildEnemy=function(styleId, weaponKind){
    const bird=buildBird(styleId);
    const st=bird.style;
    const mount=bird.mount;
    const wm=M.buildGunMount(weaponKind, st.kind==='turkey'?1.0:0.82);
    wm.group.position.set(0,0.03,0);
    wm.group.rotation.set(-0.06,0.05,0);
    mount.add(wm.group);
    if(weaponKind==='minigun'||weaponKind==='boss'){
      if(wm.group.userData) wm.group.userData.spin=wm.group.userData.spin||null;
    }
    // ammo pack / belts
    if(['mg','minigun','dshk','twin_laser','rocket','rocket_barrage','boss'].includes(weaponKind)){
      const boxMat=M.mat(0x3d4130,{roughness:0.85});
      const ammo=new THREE.Group();
      ammo.position.set(st.kind==='turkey'?0.24:0.18,0.02,-0.05);
      mount.add(ammo);
      mesh(ammo,new THREE.BoxGeometry(0.18,0.14,0.22),boxMat,[0,0,0],null,null,true);
      for(let i=0;i<4;i++) mesh(ammo,new THREE.CylinderGeometry(0.014,0.014,0.07,5),M.M.brass,[-0.05+i*0.033,0.08,0.02],[Math.PI/2,0,0],null,false);
      for(let i=0;i<5;i++) mesh(mount,new THREE.BoxGeometry(0.025,0.012,0.055),M.M.brass,[-0.07+i*0.035,0.02,-0.12-i*0.012],null,null,false);
    }
    // bomb
    let bomb=null;
    if(weaponKind==='bomb'){
      wm.group.visible=false;
      const bg=new THREE.Group();
      bg.position.set(0,0.16,0.02); mount.add(bg);
      mesh(bg,new THREE.BoxGeometry(0.4,0.28,0.24),M.mat(0x3a3830,{roughness:0.95}),[0,0,0],null,null,true);
      for(let i=0;i<3;i++){
        mesh(bg,new THREE.CylinderGeometry(0.055,0.055,0.34,8),M.mat(0x9d3423,{roughness:0.82}),[-0.12+i*0.12,0.03,0.02],[Math.PI/2,0,0],null,true);
        mesh(bg,new THREE.CylinderGeometry(0.06,0.06,0.035,8),M.M.brass,[-0.12+i*0.12,0.03,0.19],[Math.PI/2,0,0],null,false);
      }
      const lightMat=new THREE.MeshBasicMaterial({color:0xff3a22,toneMapped:false});
      const light=mesh(bg,new THREE.SphereGeometry(0.055,8,6),lightMat,[0,0.18,0.14],null,null,false);
      const fuse=mesh(bg,new THREE.ConeGeometry(0.025,0.13,5),M.M.bone,[0.14,0.2,0.1],[0,0,0.35],null,false);
      const pl=new THREE.PointLight(0xff3a1a,0,3); pl.position.set(0,0.18,0.15); bg.add(pl);
      bomb={group:bg,light,fuse,light3d:pl};
    }
    // elite banner
    if(st.elite){
      const bmat=M.mat(st.boss?0x7a1e12:0x5d1710,{roughness:0.9,side:THREE.DoubleSide});
      const banner=mesh(bird.body,new THREE.PlaneGeometry(0.34,0.7,1,3),bmat,[0,0.56,-0.46],[0.15,0,0],null,false);
      banner.material.side=THREE.DoubleSide;
      for(let i=0;i<3;i++) mesh(banner,new THREE.PlaneGeometry(0.3,0.07),M.mat(0xc7a45c,{roughness:0.8,side:THREE.DoubleSide}),[0,0.22-i*0.17,0.002],null,null,false);
    }

    return {
      root:bird.root, body:bird.body, bodyMesh:bird.bodyMesh, head:bird.head, neck:bird.neck,
      tail:bird.tail, wings:bird.wings, legs:bird.legs, weapon:wm.group, muzzle:wm.muzzle,
      bomb, style:st, styleId, base:bird.base, bodyW:bird.bodyW, bodyH:bird.bodyH
    };
  };
})();
