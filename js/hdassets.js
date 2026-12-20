/* ============================================================
   CHICKEN INVASION — real authored assets:
   skinned chickens/roosters, Glock/MP40/... weapon models,
   textured pickups, labels and material treatment.
   ============================================================ */
(function(){
  const CI = window.CI = window.CI || {};
  const U = CI.Utils;
  const M = CI.Models;
  const HD = CI.HD = {};
  const loader = new THREE.GLTFLoader();

  HD.ready=false;
  HD.birds={};
  HD.weapons={};
  HD.progress=0;
  let envTex=null;
  const texVariants=new Map();
  const birdMatCache=new Map();
  const turkeySkinMats=new Map();
  const turkeyWattleMats=new Map();
  const fanMatCache=new Map();
  const fanGeoCache=new Map();
  const weaponCloneCache=new Map();

  // per-breed presentation for the authored models
  const STYLE_HD={
    rhode:{realModel:'rooster',recolor:'natural',targetH:1.32},
    leghorn:{realModel:'chicken',recolor:'white',targetH:1.18},
    australorp:{realModel:'rooster',recolor:'black',targetH:1.28},
    brahma:{realModel:'chicken',recolor:'buff',targetH:1.55,widthMul:1.16},
    silkie:{realModel:'chicken',recolor:'cream',targetH:1.06},
    polish:{realModel:'chicken',recolor:'dark',targetH:1.16},
    frizzle:{realModel:'chicken',recolor:'orange',targetH:1.22},
    cornish:{realModel:'chicken',recolor:'cornish',targetH:1.36,widthMul:1.08},
    wyandotte:{realModel:'chicken',recolor:'buff',targetH:1.28},
    speckled:{realModel:'chicken',recolor:'white',targetH:1.24},
    copper:{realModel:'rooster',recolor:'red',targetH:1.31},
    henRealistic:{realModel:'hen',recolor:'natural',targetH:1.28,modelYaw:0},
    // Combat hen model faces +Z like the other authored birds.
    henWalk:{realModel:'hen',recolor:'white',targetH:1.24,modelYaw:0},
    wildTurkey:{realModel:'chicken',recolor:'bronze',targetH:2.0,widthMul:1.08,turkey:true},
    gooseCanada:{realModel:'goose',recolor:'natural',targetH:1.42},
    gooseSnow:{realModel:'goose',recolor:'white',targetH:1.45},
    bronze:{realModel:'chicken',recolor:'bronze',targetH:1.98,turkey:true,fanColor:0x715031,widthMul:1.32,headSkin:0x496777,wattle:0x9f4338},
    white:{realModel:'chicken',recolor:'white_turkey',targetH:2.02,turkey:true,fanColor:0xded5c2,widthMul:1.36,headSkin:0x97737b,wattle:0xb74a43},
    bourbon:{realModel:'chicken',recolor:'red',targetH:1.9,turkey:true,fanColor:0x8c4a31,widthMul:1.32,headSkin:0x92545a,wattle:0xc34236},
    slate:{realModel:'chicken',recolor:'slate',targetH:2.0,turkey:true,fanColor:0x67727b,widthMul:1.34,headSkin:0x506f81,wattle:0xa93c43},
    canonir:{realModel:'chicken',recolor:'buff',targetH:1.34,widthMul:1.05},
    colonel:{realModel:'rooster',recolor:'colonel',targetH:2.15,widthMul:1.12},
    mortar:{realModel:'chicken',recolor:'slate',targetH:2.4,turkey:true,fanColor:0x5c6670,widthMul:1.36,headSkin:0x506f81,wattle:0xb3423d},
    gobbler:{realModel:'chicken',recolor:'boss',targetH:2.9,turkey:true,fanColor:0x755032,widthMul:1.42,headSkin:0x4a6975,wattle:0xc64135}
  };
  for(const [k,v] of Object.entries(STYLE_HD)){ if(M.STYLE[k]) Object.assign(M.STYLE[k],v); }

  const BIRD_FILES={
    chicken:'assets/models/chicken.glb',
    rooster:'assets/models/rooster.glb',
    hen:'assets/models/hen-realistic.glb',
    goose:'assets/models/goose-canada.glb'
  };
  // Only models that the game actually spawns are listed here: every entry
  // is inlined into the portable HTML, so leftovers would bloat the build.
  const WEAPON_FILES={
    laserDetailed:'assets/models/laser-rifle-goyko.glb',
    doubleBarrel:'assets/models/doublebarrel-pieter.glb',
    mp40Detailed:'assets/models/mp40-detailed.glb',
    rpg7Paolo:'assets/models/rpg7-paolinorenzo.glb',
    navalCannon:'assets/models/naval-cannon-kingy.glb',
    m1garandDetailed:'assets/models/m1garand-detailed.glb',
    shotgunDetailed:'assets/models/shotgun-detailed.glb',
    pistolM1911:'assets/models/m1911-pistol.glb',
    gp25Detailed:'assets/models/ak74-gp25.glb',
    minigunM134:'assets/models/minigun-m134.glb',
    mg42Detailed:'assets/models/mg42-detailed.glb',
    mortarM224:'assets/models/mortar-m224.glb',
    timeBomb:'assets/models/time-bomb.glb'
  };

  function b64ToBuffer(b64){
    const bin=atob(b64); const len=bin.length; const bytes=new Uint8Array(len);
    for(let i=0;i<len;i++) bytes[i]=bin.charCodeAt(i);
    return bytes.buffer;
  }
  function loadBuffer(url,key){
    const fileKey=String(url||'').split('/').pop().replace(/\.[^.]+$/,'');
    const embedded=CI.ASSET_B64&&(CI.ASSET_B64[key]||CI.ASSET_B64[fileKey]);
    if(embedded) return Promise.resolve(b64ToBuffer(embedded));
    return fetch(url,{cache:'no-cache'}).then(r=>{ if(!r.ok) throw new Error('HTTP '+r.status+' '+url); return r.arrayBuffer(); });
  }
  function parseGLB(buffer){
    return new Promise((resolve,reject)=>{
      loader.parse(buffer,'',resolve,reject);
    });
  }

  // environment for metals
  function makeEnv(){
    if(envTex) return envTex;
    const c=U.canvas(512,256), x=c.getContext('2d');
    const g=x.createLinearGradient(0,0,0,256);
    g.addColorStop(0,'#9fc6df'); g.addColorStop(.42,'#e6d5bb'); g.addColorStop(.55,'#6d675b'); g.addColorStop(1,'#1a1713');
    x.fillStyle=g; x.fillRect(0,0,512,256);
    const sg=x.createRadialGradient(130,75,2,130,75,70);
    sg.addColorStop(0,'rgba(255,255,240,1)'); sg.addColorStop(.25,'rgba(255,220,160,.8)'); sg.addColorStop(1,'rgba(255,200,130,0)');
    x.fillStyle=sg; x.fillRect(0,0,512,256);
    // broad soft boxes for highlights
    x.fillStyle='rgba(255,255,255,.15)'; x.fillRect(30,30,90,60);
    x.fillStyle='rgba(210,225,235,.1)'; x.fillRect(300,20,160,80);
    const faces=[];
    for(let i=0;i<6;i++){
      const fc=U.canvas(64,64), fx=fc.getContext('2d');
      const gg=fx.createLinearGradient(0,0,0,64);
      if(i===2){ gg.addColorStop(0,'#dce7ea'); gg.addColorStop(1,'#c9d6da'); }
      else if(i===3){ gg.addColorStop(0,'#6d675b'); gg.addColorStop(1,'#1a1713'); }
      else { gg.addColorStop(0,'#b9d1dd'); gg.addColorStop(.6,'#d8cbb6'); gg.addColorStop(1,'#4d493f'); }
      fx.fillStyle=gg; fx.fillRect(0,0,64,64);
      faces.push(fc);
    }
    envTex=new THREE.CubeTexture(faces);
    envTex.needsUpdate=true;
    envTex.encoding=THREE.sRGBEncoding;
    return envTex;
  }

  function fixWeaponMaterial(mat){
    if(!mat) return mat;
    if(mat.isMeshStandardMaterial){
      // FBX exports mark painted gunmetal as fully metallic and tint the
      // albedo almost black. Without a real reflection probe that reads as a
      // black silhouette, so keep metalness low and let the map show.
      mat.metalness=Math.min(mat.metalness!==undefined?mat.metalness:0.1,0.12);
      mat.roughness=U.clamp(mat.roughness!==undefined?mat.roughness:0.6,0.45,0.85);
      mat.envMap=null;
      mat.envMapIntensity=0;
      if(mat.map && mat.color) mat.color.setRGB(1,1,1);
      mat.needsUpdate=true;
    }
    if(mat.map){ mat.map.encoding=THREE.sRGBEncoding; }
    return mat;
  }

  function prepareWeaponScene(scene,noHands,weaponKey){
    const clone=THREE.SkeletonUtils&&scene.getObjectByProperty('isSkinnedMesh',true)
      ? THREE.SkeletonUtils.clone(scene)
      : scene.clone(true);
    const root=clone;
    const toRemove=[];
    root.traverse(o=>{
      if(noHands && /Hand|Glove|Sleeve/i.test(o.name||'')) toRemove.push(o);
      // The naval cannon asset ships with a 4-vertex ground plane.
      if(weaponKey==='navalCannon' && /lambert1/i.test(o.name||'')) toRemove.push(o);
      // The M1911 export contains two complete pistols side by side; keep the
      // first (low001) assembly only and drop tiny internal pins/springs that
      // nobody sees but every clone would pay draw calls for.
      if(weaponKey==='pistolM1911' && o.isMesh){
        const n=o.name||'';
        if(/low002|magazine_empty/.test(n)) toRemove.push(o);
        else if(/low001/.test(n) && /(housing_mainspring|plunger|pin_firing|firing_pin_stop|extractor|magazine_realiser|ejector|follower)/.test(n)) toRemove.push(o);
      }
      if(o.isMesh){
        o.castShadow=false; o.receiveShadow=false;
        if(o.material){
          const mats=Array.isArray(o.material)?o.material:[o.material];
          const fix=m=>{
            // clone: the GLTF clone shares materials, and tinting them in
            // place would compound every time the weapon is built again
            const f=fixWeaponMaterial(m.clone?m.clone():m);
            if(/Glove|Hand/i.test(f.name||'')){ f.color=new THREE.Color(0x382a1d); f.roughness=0.96; f.metalness=0; }
            if(/Sleeve/i.test(f.name||'')){ f.color=new THREE.Color(0x26301f); f.roughness=0.98; f.metalness=0; }
            return f;
          };
          if(mats.length===1) o.material=fix(mats[0]);
          else o.material=mats.map(fix);
        }
      }
    });
    toRemove.forEach(o=>{ if(o.parent) o.parent.remove(o); });
    // Some Sketchfab weapons (the AK is one) are exported as skinned rigs.
    // Baking the bind pose into a plain mesh keeps them intact when the
    // viewmodel wrapper is scaled down; otherwise skinning collapses them.
    bakeSkinnedMeshes(root);
    return root;
  }

  function bakeSkinnedMeshes(root){
    const skins=[];
    root.traverse(o=>{ if(o.isSkinnedMesh && o.skeleton) skins.push(o); });
    if(!skins.length) return;
    root.updateMatrixWorld(true);
    // boneTransform() works in world space; bring the result back into the
    // root's own space and drop the mesh node transform so the baked gun
    // lines up with the barrel axis the rest of the code expects.
    const invRoot=new THREE.Matrix4().copy(root.matrixWorld).invert();
    for(const o of skins){
      try{
        o.skeleton.pose();
        root.updateMatrixWorld(true);
        if(o.skeleton.update) o.skeleton.update();
        const src=o.geometry;
        const pos=src.attributes.position;
        const arr=new Float32Array(pos.count*3);
        const v=new THREE.Vector3();
        for(let i=0;i<pos.count;i++){
          v.fromBufferAttribute(pos,i);
          o.boneTransform(i,v);
          v.applyMatrix4(invRoot);
          arr[i*3]=v.x; arr[i*3+1]=v.y; arr[i*3+2]=v.z;
        }
        const geo=new THREE.BufferGeometry();
        geo.setAttribute('position',new THREE.BufferAttribute(arr,3));
        if(src.attributes.uv) geo.setAttribute('uv',src.attributes.uv.clone());
        if(src.attributes.uv2) geo.setAttribute('uv2',src.attributes.uv2.clone());
        if(src.index) geo.setIndex(src.index.clone());
        for(const g of src.groups||[]) geo.addGroup(g.start,g.count,g.materialIndex);
        geo.computeVertexNormals();
        // The source tangents/normal map were authored for the skeleton and
        // go stale once the bind pose is baked; the result shades pitch black.
        const mats=(Array.isArray(o.material)?o.material:[o.material]).map(m=>{
          const c=m.clone?m.clone():m;
          c.normalMap=null;
          if(c.normalScale) c.normalScale.set(1,1);
          c.vertexTangents=false;
          c.needsUpdate=true;
          return c;
        });
        const mesh=new THREE.Mesh(geo,mats.length>1?mats:mats[0]);
        mesh.name=o.name;
        mesh.castShadow=false; mesh.receiveShadow=false;
        const parent=o.parent;
        if(parent){ parent.add(mesh); parent.remove(o); }
      }catch(e){}
    }
  }

  function findNamed(root,re){
    let found=null;
    root.traverse(o=>{ if(!found && re.test(o.name||'')) found=o; });
    return found;
  }

  // ------------------------------------------------------------
  // realistic recolouring of the chicken texture atlas
  // ------------------------------------------------------------
  const TINTS={
    natural:null,
    white:[0.95,0.91,0.82],
    black:[0.075,0.09,0.10],
    buff:[0.72,0.50,0.29],
    cream:[0.91,0.86,0.75],
    dark:[0.16,0.17,0.21],
    orange:[0.62,0.32,0.15],
    cornish:[0.84,0.82,0.76],
    bronze:[0.38,0.25,0.14],
    white_turkey:[0.95,0.93,0.87],
    red:[0.47,0.19,0.13],
    slate:[0.33,0.37,0.41],
    colonel:[0.34,0.11,0.06],
    boss:[0.28,0.18,0.11]
  };
  function recolorTexture(src,mode,preserveRed=true){
    if(!src || !src.image || mode==='natural') return src;
    const key=(src.uuid||src.image.src||'tex')+'_'+mode+(preserveRed?'r':'');
    if(texVariants.has(key)) return texVariants.get(key);
    const tint=TINTS[mode];
    const size=512;
    const c=U.canvas(size,size), x=c.getContext('2d',{willReadFrequently:true});
    try{ x.drawImage(src.image,0,0,size,size); }catch(e){ return src; }
    let img;
    try{ img=x.getImageData(0,0,size,size); }catch(e){ return src; }
    const d=img.data;
    const tr=tint[0]*255, tg=tint[1]*255, tb=tint[2]*255;
    for(let i=0;i<d.length;i+=4){
      let r=d[i],g=d[i+1],b=d[i+2],a=d[i+3];
      if(a<4) continue;
      const luma=(0.299*r+0.587*g+0.114*b)/255;
      const isRed=(r>168 && g<108 && b<108 && (r-g)>72 && (r-b)>72);
      const isDark=(luma<0.09);
      const redKeep=preserveRed&&isRed;
      if(mode==='white' || mode==='white_turkey' || mode==='cream' || mode==='cornish'){
        if(redKeep){ d[i]=Math.min(255,r*0.92+70); d[i+1]=Math.min(255,g*0.7+18); d[i+2]=Math.min(255,b*0.7+18); }
        else if(isDark){ d[i]=r*0.5; d[i+1]=g*0.5; d[i+2]=b*0.5; }
        else {
          const sh=0.36+luma*0.85;
          d[i]=tr*sh; d[i+1]=tg*sh; d[i+2]=tb*sh;
        }
      } else if(mode==='black'){
        if(redKeep){ d[i]=r*0.85+35; d[i+1]=g*0.6+8; d[i+2]=b*0.6+8; }
        else {
          const sh=0.30+luma*1.2;
          d[i]=tr*sh; d[i+1]=tg*sh + (luma>0.55?13:0); d[i+2]=tb*sh + (luma>0.55?7:0);
        }
      } else if(mode==='buff' || mode==='orange' || mode==='bronze' || mode==='colonel' || mode==='boss' || mode==='red'){
        if(redKeep){ d[i]=Math.min(255,r*0.95+55); d[i+1]=Math.min(255,g*0.65+10); d[i+2]=Math.min(255,b*0.65+10); }
        else {
          const sh=0.32+luma*0.98;
          d[i]=tr*sh; d[i+1]=tg*sh; d[i+2]=tb*sh;
        }
      } else if(mode==='slate' || mode==='dark'){
        if(redKeep){ d[i]=r*0.8+25; d[i+1]=g*0.55+5; d[i+2]=b*0.55+5; }
        else {
          const sh=0.32+luma*1.02;
          d[i]=tr*sh; d[i+1]=tg*sh; d[i+2]=tb*sh;
        }
      }
    }
    x.putImageData(img,0,0);
    const tex=new THREE.CanvasTexture(c);
    tex.flipY=src.flipY;
    tex.wrapS=src.wrapS; tex.wrapT=src.wrapT;
    tex.encoding=THREE.sRGBEncoding;
    tex.anisotropy=8;
    tex.needsUpdate=true;
    texVariants.set(key,tex);
    return tex;
  }

  function birdMaterial(styleId, style, srcMat, atlas){
    const key=styleId+'_'+(srcMat.uuid||srcMat.name);
    if(birdMatCache.has(key)) return birdMatCache.get(key);
    // the tiny comb/wattle faces get a clean red material, so body recolours stay clean
    if(srcMat.name==='Comb'||srcMat.name==='Material'){
      const combColor=style.recolor==='natural'?0xc93224:0xd24a38;
      const cm=new THREE.MeshStandardMaterial({color:combColor,roughness:0.55,metalness:0.02});
      cm.skinning=true;
      birdMatCache.set(key,cm); return cm;
    }
    // goose neck/head and cheek patches: Canada goose stays charcoal+white,
    // snow goose gets a clean white neck instead of being tinted like body feathers
    if(srcMat.name==='Neck'||srcMat.name==='Cheek'){
      const light=['white','white_turkey','cream','cornish'].includes(style.recolor);
      const col=srcMat.name==='Neck' ? (light ? 0xe9e4d8 : 0x242220) : (light ? 0xf3eee4 : 0xe9e3d5);
      const nm=new THREE.MeshStandardMaterial({color:col,roughness:srcMat.name==='Neck'?0.78:0.86,metalness:0.02});
      nm.skinning=true; nm.side=THREE.DoubleSide;
      birdMatCache.set(key,nm); return nm;
    }
    const m=srcMat.clone();
    m.skinning=true;
    m.side=THREE.DoubleSide;
    m.shadowSide=THREE.DoubleSide;
    if(m.map && atlas && srcMat.name!=='Material.001'){
      const preserve=(style.realModel==='rooster' || style.recolor==='natural');
      m.map=recolorTexture(atlas,style.recolor||'natural',preserve);
    }
    if(m.normalMap){ m.normalMap.encoding=THREE.LinearEncoding; }
    m.roughness=Math.min(0.9,m.roughness!==undefined?m.roughness:0.8);
    m.metalness=0;
    m.needsUpdate=true;
    birdMatCache.set(key,m);
    return m;
  }

  // ------------------------------------------------------------
  // fan tail for turkey variants
  // ------------------------------------------------------------
  function addFanTail(parent, style, targetH){
    if(!style.turkey) return null;
    const geoKey=Math.round(targetH*10);
    let geo=fanGeoCache.get(geoKey);
    if(!geo){
      const featherH=targetH*0.68;
      geo=new THREE.PlaneGeometry(targetH*0.19,featherH,2,8);
      const p=geo.attributes.position;
      for(let i=0;i<p.count;i++){
        const y=U.clamp(p.getY(i)/featherH+0.5,0,1);
        const taper=0.16+Math.sin(y*Math.PI*0.82)*0.84;
        p.setX(i,p.getX(i)*taper);
        p.setZ(i,Math.sin(y*Math.PI)*targetH*0.025);
      }
      geo.translate(0,featherH*0.5,0);
      geo.computeVertexNormals();
      fanGeoCache.set(geoKey,geo);
    }
    const matKey=String(style.fanColor||style.body);
    let mat=fanMatCache.get(matKey);
    if(!mat){
      mat=new THREE.MeshStandardMaterial({map:CI.TEX.turkeyFeather||CI.TEX.feather,alphaTest:0.2,side:THREE.DoubleSide,roughness:0.88});
      fanMatCache.set(matKey,mat);
    }
    const im=new THREE.InstancedMesh(geo,mat,15);
    im.frustumCulled=false; im.castShadow=false;
    const dummy=new THREE.Object3D();
    const base=new THREE.Color(style.fanColor||style.body);
    for(let i=0;i<15;i++){
      const a=(i-7)/7;
      const ang=a*0.88;
      dummy.position.set(Math.sin(ang)*targetH*0.28,targetH*(0.39+Math.cos(ang)*0.045),-targetH*0.32-Math.abs(a)*targetH*0.035);
      dummy.rotation.set(-0.12-Math.abs(a)*0.1,0,ang);
      dummy.scale.set(1.0,0.88+Math.cos(ang)*0.12,1);
      dummy.updateMatrix(); im.setMatrixAt(i,dummy.matrix);
      const c=base.clone();
      c.offsetHSL((Math.random()-.5)*0.012,0.02+(Math.random()-.5)*0.04,(Math.random()-.5)*0.12);
      im.setColorAt(i,c);
    }
    if(im.instanceColor) im.instanceColor.needsUpdate=true;
    parent.add(im);
    return im;
  }

  function makeTurkeySkinMaterial(style){
    const key=String(style.headSkin||0x607a83);
    if(turkeySkinMats.has(key)) return turkeySkinMats.get(key);
    const c=U.canvas(128,256),x=c.getContext('2d');
    const base=new THREE.Color(style.headSkin||0x607a83);
    x.fillStyle='#'+base.getHexString(); x.fillRect(0,0,128,256);
    for(let i=0;i<180;i++){
      const shade=(Math.random()-.5)*0.22;
      const cc=base.clone(); cc.offsetHSL((Math.random()-.5)*0.01,0,shade);
      x.fillStyle='#'+cc.getHexString();
      x.globalAlpha=0.15+Math.random()*0.22;
      x.beginPath(); x.ellipse(Math.random()*128,Math.random()*256,1+Math.random()*5,2+Math.random()*11,Math.random()*3,0,Math.PI*2); x.fill();
    }
    x.globalAlpha=1;
    const tex=U.canvasTexture(c,1,1);
    const mat=new THREE.MeshStandardMaterial({map:tex,roughness:0.73,bumpMap:tex,bumpScale:0.012,side:THREE.DoubleSide});
    turkeySkinMats.set(key,mat);
    return mat;
  }

  function makeWattleMaterial(style){
    const key=String(style.wattle||0xb5443c);
    if(turkeyWattleMats.has(key)) return turkeyWattleMats.get(key);
    const c=U.canvas(128,256),x=c.getContext('2d');
    const base=new THREE.Color(style.wattle||0xb5443c);
    const top=base.clone().offsetHSL(0,0,0.12), dark=base.clone().offsetHSL(0,0,-0.18);
    const grad=x.createLinearGradient(0,0,128,256);
    grad.addColorStop(0,'#'+top.getHexString()); grad.addColorStop(.52,'#'+base.getHexString()); grad.addColorStop(1,'#'+dark.getHexString());
    x.fillStyle=grad; x.fillRect(0,0,128,256);
    for(let i=0;i<220;i++){
      x.fillStyle=Math.random()<.5?'rgba(75,20,19,.12)':'rgba(255,195,170,.10)';
      const r=1+Math.random()*4; x.beginPath(); x.ellipse(Math.random()*128,Math.random()*256,r,r*1.6,Math.random()*6,0,Math.PI*2); x.fill();
    }
    const tex=U.canvasTexture(c,1,1);
    const mat=new THREE.MeshStandardMaterial({map:tex,roughness:0.68,bumpMap:tex,bumpScale:0.016,side:THREE.DoubleSide});
    turkeyWattleMats.set(key,mat);
    return mat;
  }

  function addTurkeyHead(outer, headBone, style, targetH){
    const parent=headBone||outer;
    const skin=makeTurkeySkinMaterial(style);
    const wattle=makeWattleMaterial(style);
    const features=new THREE.Group();
    parent.add(features);
    // naked crown patch, placed high enough to read as a turkey head but leave the
    // real eyes and beak visible.
    const crown=new THREE.Mesh(new THREE.SphereGeometry(0.42,16,12),skin);
    crown.scale.set(0.9,1.05,0.74);
    crown.position.set(0,0.29,0.08);
    features.add(crown);
    // snood: a fleshy curved appendage hanging over one side of the beak
    const snoodCurve=new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08,0.28,0.3),
      new THREE.Vector3(0.12,0.1,0.49),
      new THREE.Vector3(0.16,-0.16,0.52),
      new THREE.Vector3(0.18,-0.43,0.4)
    ]);
    const snood=new THREE.Mesh(new THREE.TubeGeometry(snoodCurve,14,0.095,10,false),wattle);
    features.add(snood);
    // two loose wattles under the chin; natural asymmetric lobes
    for(const side of [-1,1]){
      const lobe=new THREE.Mesh(new THREE.SphereGeometry(0.14,14,10),wattle);
      lobe.scale.set(0.76,1.65,0.68);
      lobe.position.set(side*0.11,-0.22,0.24+(side>0?0.045:-0.015));
      lobe.rotation.z=side*0.12;
      features.add(lobe);
    }
    // throat: short skin patch down the front of the feathered neck
    // Sphere stretch instead of CapsuleGeometry keeps compatibility with the
    // project's bundled Three.js build.
    const throat=new THREE.Mesh(new THREE.SphereGeometry(0.16,14,10),skin);
    throat.scale.set(0.82,2.7,0.6);
    throat.position.set(0,-0.62,0.18);
    features.add(throat);
    // little fleshy caruncles around the eye line
    for(let i=0;i<7;i++){
      const a=(i/6-.5)*1.5;
      const bead=new THREE.Mesh(new THREE.SphereGeometry(0.04+(i%3)*0.008,9,7),wattle);
      bead.position.set(Math.sin(a)*0.27,0.28+Math.cos(a)*0.1,0.28);
      features.add(bead);
    }
    // components live in the GLB's unscaled head-bone space; scale by breed only
    features.scale.setScalar(U.clamp(targetH/1.35,1.12,2.1));
    outer.userData.turkeyHead=features;
    return features;
  }

  // Bounds of a skinned bird in its animated pose. The real turkey's bind
  // pose sits at a different offset/orientation than its walk cycles, so a
  // plain Box3 of the static scene thinks the feet are far below the origin
  // and the bird ends up floating above the ground.
  function posedSkinnedBounds(scene, clips){
    let mn=[1e9,1e9,1e9], mx=[-1e9,-1e9,-1e9], ok=false;
    const v=new THREE.Vector3();
    for(const clip of clips||[]){
      const clone=THREE.SkeletonUtils.clone(scene);
      clone.updateMatrixWorld(true);
      const mixer=new THREE.AnimationMixer(clone);
      const act=mixer.clipAction(clip); act.play();
      for(const t of [0, clip.duration*0.5]){
        mixer.update(t===0?0.0001:t);
        clone.updateMatrixWorld(true);
        const inv=new THREE.Matrix4().copy(clone.matrixWorld).invert();
        clone.traverse(o=>{
          if(o.isSkinnedMesh && o.skeleton && o.geometry && o.geometry.attributes.position){
            if(o.skeleton.update) o.skeleton.update();
            const p=o.geometry.attributes.position;
            for(let i=0;i<p.count;i+=6){
              v.fromBufferAttribute(p,i); o.boneTransform(i,v); v.applyMatrix4(o.matrixWorld).applyMatrix4(inv);
              for(let k=0;k<3;k++){ mn[k]=Math.min(mn[k],v.getComponent(k)); mx[k]=Math.max(mx[k],v.getComponent(k)); }
            }
            ok=true;
          }
        });
      }
      act.stop();
    }
    if(!ok) return null;
    return {
      minY:mn[1],
      center:new THREE.Vector3((mn[0]+mx[0])/2,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2),
      size:new THREE.Vector3(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])
    };
  }

  // ------------------------------------------------------------
  // load
  // ------------------------------------------------------------
  HD.load=function(onProgress){
    const jobs=[];
    let done=0;
    const total=Object.keys(BIRD_FILES).length+Object.keys(WEAPON_FILES).length;
    function tick(){ done++; HD.progress=done/total; if(onProgress) onProgress(HD.progress); }
    for(const [key,url] of Object.entries(BIRD_FILES)){
      jobs.push(loadBuffer(url,key).then(parseGLB).then(gltf=>{
        const scene=gltf.scene;
        if(key==='turkey'){
          const scenery=[];
          scene.traverse(o=>{if(o.isMesh&&/sphere_background|ground_ground|fence/i.test(o.name||'')) scenery.push(o);});
          for(const o of scenery) if(o.parent) o.parent.remove(o);
        }
        const box=new THREE.Box3().setFromObject(scene);
        const size=box.getSize(new THREE.Vector3());
        let center=box.getCenter(new THREE.Vector3());
        let rawHeight=size.y, minY=box.min.y;
        if(key==='turkey' && gltf.animations && gltf.animations.length){
          const pb=posedSkinnedBounds(scene, gltf.animations);
          if(pb){ rawHeight=pb.size.y; center=pb.center; minY=pb.minY; }
        }
        let atlas=null, normal=null;
        scene.traverse(o=>{ if(o.isMesh && o.material){ const m=o.material; if(m.map && !atlas) atlas=m.map; if(m.normalMap && !normal) normal=m.normalMap; } });
        HD.birds[key]={scene,clips:gltf.animations,rawHeight,center,minY,atlas,normal};
        tick();
      }).catch(e=>{ console.warn('bird load failed',key,e); tick(); }));
    }
    for(const [key,url] of Object.entries(WEAPON_FILES)){
      jobs.push(loadBuffer(url,key).then(parseGLB).then(gltf=>{
        const scene=gltf.scene;
        if(key==='doubleBarrel'){
          // The model file contains two presentation/loading variants of the
          // complete gun. Keep the clean, closed shotgun only.
          const variants=[];
          scene.traverse(o=>{
            if(/double[_\s]*barrel[_\s]*shotgun01|doubl[_\s]*barrel[_\s]*load/i.test(o.name||''))
              variants.push(o);
          });
          for(const variant of variants) if(variant.parent) variant.parent.remove(variant);
        }
        const box=new THREE.Box3().setFromObject(scene);
        HD.weapons[key]={scene,clips:gltf.animations,size:box.getSize(new THREE.Vector3()),center:box.getCenter(new THREE.Vector3())};
        tick();
      }).catch(e=>{ console.warn('weapon load failed',key,e); tick(); }));
    }
    return Promise.all(jobs).then(()=>{
      HD.ready=!!(HD.birds.chicken||HD.birds.rooster);
      // Resolve colour atlases once on the loading screen to avoid doing canvas
      // pixel work the first time a breed appears in a combat wave.
      for(const [styleId,style] of Object.entries(M.STYLE)){
        const tpl=HD.birds[style.realModel||'chicken']||HD.birds.chicken;
        if(!tpl) continue;
        tpl.scene.traverse(o=>{
          if(!o.isMesh||!o.material) return;
          const mats=Array.isArray(o.material)?o.material:[o.material];
          for(const mat of mats) birdMaterial(styleId,style,mat,tpl.atlas);
        });
        if(style.turkey){ makeTurkeySkinMaterial(style); makeWattleMaterial(style); }
      }
      return HD;
    });
  };

  // ------------------------------------------------------------
  // weapon clones
  // ------------------------------------------------------------
  HD.getWeapon=function(id){
    const key={
       shotgun:'shotgunDetailed',double:'doubleBarrel',laser:'laserDetailed',
      minigun:'minigunM134',pistol:'pistolM1911',
      gp25:'gp25Detailed',ak47:'gp25Detailed',
      mp40:'mp40Detailed',m1garand:'m1garandDetailed',
      dshk:'mg42Detailed',mg42:'mg42Detailed',
      rpg:'rpg7Paolo',autolauncher:'rpg7Paolo',naval:'navalCannon',
      mortar:'mortarM224'
    }[id]||id;
    return HD.weapons[key]?Object.assign({key},HD.weapons[key]):null;
  };

  function normalizeWeaponClone(id, targetLength, noHands){
    const src=HD.getWeapon(id);
    if(!src) return null;
    const root=prepareWeaponScene(src.scene,noHands,src.key);
    // Several game-ready Sketchfab exports use +X as their barrel axis,
    // while the Chicken Hunt models are already aligned to Z.
    const axisFix={
      // These exports have their barrel along +X, rather than the game's -Z.
      mp40Detailed:{y:-Math.PI/2},
      m1garandDetailed:{y:Math.PI/2},
      shotgunDetailed:{y:-Math.PI/2},
      mg42Detailed:{y:Math.PI},
      doubleBarrel:{y:Math.PI/2},
      // The Sci-Fi Laser Rifle asset is authored muzzle-first along +Z;
      // turn it around so the game's viewmodel fires down -Z.
      laserDetailed:{y:Math.PI},
      // The AK is exported upright (muzzle +Y in its bind pose); tip it
      // forward so the barrel points down the game's -Z muzzle axis.
      ak47Wburton:{x:-Math.PI/2},
      rpg7Paolo:{y:-Math.PI/2},
      navalCannon:{y:-Math.PI/2},
      // AK-74 + GP-25: authored muzzle +X with the magazine toward +Z. Swing
      // the muzzle to -Z, then roll around the barrel axis so the magazine
      // hangs down instead of sticking up.
      gp25Detailed:{x:-Math.PI/2,y:Math.PI/2,z:Math.PI,order:'ZYX'},
      // Minigun M-134 is rigged upright (barrels along +Y) with the ammo feed
      // on +Z; tip it forward and roll 180° so the belt hangs underneath.
      minigunM134:{x:-Math.PI/2,y:0,z:Math.PI,order:'ZYX'},
      // The M224 mortar stands upright (tube +Y); lean the tube forward
      // toward -Z so it reads as a handheld mortar aimed at the forest.
      mortarM224:{x:-1.15}
    };
    const fix=axisFix[src.key];
    if(fix) root.rotation.set(fix.x||0,fix.y||0,fix.z||0,fix.order||'XYZ');
    root.updateMatrixWorld(true);
    const box=new THREE.Box3();
    root.traverse(o=>{
      if(!o.isMesh || (noHands && /Hand|Glove|Sleeve/i.test(o.name||''))) return;
      if(!noHands && /Hand|Glove|Sleeve/i.test(o.name||'')) return;
      box.union(new THREE.Box3().setFromObject(o));
    });
    const size=box.getSize(new THREE.Vector3());
    const center=box.getCenter(new THREE.Vector3());
    const len=Math.max(size.z,0.001);
    const scale=targetLength/len;
    const wrapper=new THREE.Group();
    root.scale.setScalar(scale);
    root.position.set(-center.x*scale, -center.y*scale, -center.z*scale);
    wrapper.add(root);
    // muzzle
    let muzzle=findNamed(root,/_Muzzle$/i) || findNamed(root,/Muzzle/i);
    if(!muzzle){ muzzle=new THREE.Object3D(); muzzle.position.set(0,0,-targetLength); wrapper.add(muzzle); }
    const spin=findNamed(root,/Barrels/i);
    const pump=findNamed(root,/Pump/i), slide=findNamed(root,/Slide/i), bolt=findNamed(root,/Bolt/i), mag=findNamed(root,/Mag$/i), crank=findNamed(root,/Crank/i), cover=findNamed(root,/Cover/i), rocket=findNamed(root,/Rocket/i);
    wrapper.userData={muzzle,spin,pump,slide,bolt,mag,crank,cover,rocket,source:src.key,targetLength,scale};
    return wrapper;
  }

  let armsViewMat=null;
  function makeArmsViewMaterial(src){
    if(armsViewMat) return armsViewMat;
    const m=src.clone();
    // The source atlas is almost entirely black leather; in the dim forest
    // the arms disappear. Use a readable worn-leather glove instead.
    m.map=null;
    m.color=new THREE.Color(0x8a6748);
    m.roughness=0.9; m.metalness=0.02;
    m.emissive=new THREE.Color(0x2a1c12); m.emissiveIntensity=0.55;
    m.envMap=makeEnv(); m.envMapIntensity=0.22;
    m.needsUpdate=true;
    armsViewMat=m;
    return m;
  }

  function addPistolArms(parent,targetLength,singleHand=false){
    const fps=HD.weapons&&HD.weapons.fpsArms;
    if(fps&&fps.scene){
      const source=THREE.SkeletonUtils.clone(fps.scene);
      const remove=[];
      source.traverse(o=>{
        if(o.isMesh){
          const mats=Array.isArray(o.material)?o.material:[o.material];
          const armsOnly=o.isSkinnedMesh&&mats.some(m=>m&&m.name==='material');
          if(!armsOnly) remove.push(o);
          else {
            o.castShadow=false; o.receiveShadow=false; o.frustumCulled=false;
            o.material=makeArmsViewMaterial(mats.find(m=>m&&m.name==='material'));
          }
        }
      });
      for(const o of remove) if(o.parent) o.parent.remove(o);
      // The reference animation asset points its held shotgun up the Y axis.
      // Rotate the rig to the game's forward -Z axis, then align it to the
      // source weapon's center before applying a consistent human-scale size.
      const pose=new THREE.Group();
      pose.rotation.x=-Math.PI/2;
      const center=fps.center.clone().applyEuler(pose.rotation);
      // Match the arm rig to the held weapon: the reference asset is a
      // shotgun about 121 units long, so a fixed scale makes hands giant
      // around a pistol and tiny around a cannon.
      const armScale=(targetLength/(fps.size.y||1))*1.12;
      pose.scale.setScalar(armScale);
      pose.position.copy(center).multiplyScalar(-armScale);
      // Short sidearms sit deeper in the hands; nudge the rig toward the
      // camera so fingers are not buried inside a compact frame.
      pose.position.z+=U.clamp(0.11-targetLength*0.15,0,0.09);
      pose.add(source);
      parent.add(pose);

      const mixer=new THREE.AnimationMixer(source);
      const actions={};
      for(const clip of fps.clips||[]){
        const n=clip.name.toLowerCase();
        const key=n.includes('reload')?'reload':(n.includes('shot')?'shot':(n.includes('idle')?'idle':(n.includes('walk')?'walk':null)));
        if(!key||actions[key]) continue;
        const action=mixer.clipAction(clip);
        if(key==='reload'||key==='shot'){ action.setLoop(THREE.LoopOnce,1); action.clampWhenFinished=true; }
        actions[key]=action;
      }
      if(actions.idle) actions.idle.play();
      parent.userData.armsMixer=mixer;
      parent.userData.armsActions=actions;
      parent.userData.armsAction=actions.idle?'idle':null;
      return true;
    }

    // Soft, anatomically-shaped first-person arms; the former low-poly
    // pistol reference mesh used blocky mitten-shaped hands.
    const sleeve=new THREE.MeshStandardMaterial({color:0x080d07,roughness:0.96});
    const glove=new THREE.MeshStandardMaterial({color:0x0d0906,roughness:0.92});
    const cuff=new THREE.MeshStandardMaterial({color:0x080a08,roughness:0.95});
    const unit=new THREE.Vector3(0,1,0);
    function segment(group,a,b,r1,r2,mat){
      const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);
      const delta=end.clone().sub(start);
      const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,delta.length(),10,1),mat);
      mesh.position.copy(start).add(end).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(unit,delta.normalize());
      group.add(mesh);
      return mesh;
    }
    function joint(group,p,r,mat,scale){
      const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,8),mat);
      m.position.set(p[0],p[1],p[2]);
      if(scale) m.scale.set(scale[0],scale[1],scale[2]);
      group.add(m);
      return m;
    }
    const arm=new THREE.Group();
    const leftEnd=-Math.max(0.14,targetLength*0.34);
    // Forearms enter from the lower corners and meet a natural curved grip.
    for(const side of (singleHand?[1]:[-1,1])){
      const wristZ=side<0?leftEnd:targetLength*0.16;
      const shoulder=[side*(singleHand?0.25:0.29),singleHand?-0.28:-0.34,singleHand?0.06:0.12];
      const wrist=[side*0.075,singleHand?-0.035:-0.085,wristZ];
      segment(arm,shoulder,wrist,0.044,0.032,sleeve);
      joint(arm,shoulder,0.042,sleeve,[1,1,1.1]);
      segment(arm,[wrist[0],wrist[1],wrist[2]+0.035],wrist,0.038,0.033,cuff);
      joint(arm,wrist,0.036,glove,[1.1,0.78,1.2]);
      const palm=[wrist[0],wrist[1]-0.008,wrist[2]-0.025];
      joint(arm,palm,0.052,glove,[0.82,0.68,1.12]);
      // Four curved fingers follow the underside of the receiver/fore-end.
      for(let i=0;i<4;i++){
        const x=palm[0]+(i-1.5)*0.022;
        const z=palm[2]-0.034;
        const y=palm[1]-0.022-Math.abs(i-1.5)*0.004;
        segment(arm,[x,y,z],[x+side*0.004,y-0.018,z-0.035],0.0095,0.008,glove);
        joint(arm,[x+side*0.004,y-0.018,z-0.035],0.008,glove);
      }
      const thumbA=[palm[0]+side*0.045,palm[1]+0.005,palm[2]+0.012];
      const thumbB=[palm[0]+side*0.066,palm[1]-0.018,palm[2]-0.02];
      segment(arm,thumbA,thumbB,0.013,0.010,glove);
      joint(arm,thumbB,0.010,glove);
    }
    arm.scale.setScalar(0.9);
    arm.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
    parent.add(arm);
    return true;
  }

  const supportGloveMat=new THREE.MeshStandardMaterial({color:0x493a28,roughness:0.93});
  const supportSleeveMat=new THREE.MeshStandardMaterial({color:0x30382a,roughness:0.98});
  function addSupportHand(parent,side,targetLength){
    const s=U.clamp(targetLength/0.62,0.7,1.25);
    const g=new THREE.Group();
    g.position.set(side*0.115*s,-0.075*s,side<0?-targetLength*0.17:targetLength*0.18);
    g.rotation.y=side<0?0.12:-0.12;
    const palm=new THREE.Mesh(new THREE.BoxGeometry(0.095*s,0.065*s,0.105*s),supportGloveMat);
    palm.position.z=-0.015*s; g.add(palm);
    for(let i=0;i<4;i++){
      const finger=new THREE.Mesh(new THREE.CylinderGeometry(0.011*s,0.013*s,0.075*s,6),supportGloveMat);
      finger.rotation.x=Math.PI/2.2;
      finger.position.set((i-1.5)*0.021*s,-0.012*s,-0.075*s);
      g.add(finger);
    }
    const thumb=new THREE.Mesh(new THREE.CylinderGeometry(0.012*s,0.016*s,0.065*s,6),supportGloveMat);
    thumb.rotation.set(Math.PI/2,0,side*0.7);
    thumb.position.set(side*0.052*s,0.005*s,-0.018*s); g.add(thumb);
    const cuff=new THREE.Mesh(new THREE.CylinderGeometry(0.055*s,0.065*s,0.13*s,8),supportSleeveMat);
    cuff.rotation.x=Math.PI/2.3; cuff.position.z=0.085*s; g.add(cuff);
    g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
    parent.add(g);
  }

  // override player viewmodel builder
  const oldBuildViewWeapon=M.buildViewWeapon;
  M.buildViewWeapon=function(id){
    if(!HD.ready || !HD.weapons) return oldBuildViewWeapon(id);
    let target=0.36;
    if(id==='shotgun') target=0.62;
    else if(id==='double') target=0.55;
    else if(id==='minigun') target=0.9;
    else if(id==='gp25') target=0.8;
    else if(id==='mortar') target=0.72;
    else if(id==='dshk') target=0.64;
    else if(id==='mp40') target=0.58;
    else if(id==='m1garand') target=0.74;
    else if(id==='laser') target=0.55;
    else if(id==='rpg'||id==='autolauncher') target=0.76;
    else if(id==='naval') target=1.9;
    const wrap=normalizeWeaponClone(id,target,true);
    if(!wrap) return oldBuildViewWeapon(id);
    const ud=wrap.userData;
    wrap.traverse(o=>{ if(o.isMesh){o.castShadow=false;o.receiveShadow=false;} });
    // Weapon-only viewmodels: the arm rig is intentionally not attached.
    // the naval cannon is huge and needs its own hold; game reads this
    wrap.userData.isNaval=(id==='naval');
    return wrap;
  };

  // clone a weapon for a chicken's back
  function mountedWeapon(kind, style, targetH, mountParent, styleId){
    let id=null, targetLen=0.72;
    if(kind==='mg'){ id='mp40'; targetLen=0.66; }
    else if(kind==='minigun'){ id='minigun'; targetLen=0.86; }
    else if(kind==='gp25'||kind==='ak47'){ id='gp25'; targetLen=0.92; }
    else if(kind==='m1garand'){ id='m1garand'; targetLen=0.94; }
    else if(kind==='shotgun'){ id='shotgun'; targetLen=0.86; }
    else if(kind==='pistol'){ id='pistol'; targetLen=0.56; }
    else if(kind==='mp40'){ id='mp40'; targetLen=0.74; }
    else if(kind==='mg42'){ id='mg42'; targetLen=1.0; }
    else if(kind==='laser_sniper'){ id='laser'; targetLen=0.72; }
    else if(kind==='rocket'){ id='rpg7Paolo'; targetLen=0.88; }
    else if(kind==='egg'){ id='mp40'; targetLen=0.38; }
    else if(kind==='dshk'){ id='mg42'; targetLen=1.08; }
    else if(kind==='twin_laser'){ id='laser'; targetLen=0.84; }
    else if(kind==='rocket_barrage'){ id='rpg7Paolo'; targetLen=1.0; }
    else if(kind==='plasma_mortar'){
      // Both mortar users get a real M224 mortar standing beside them.
      return null;
    }
    else if(kind==='naval'){ id='naval'; targetLen=0.6; }
    else if(kind==='boss'){ id='laser'; targetLen=1.05; }
    if(!id || !HD.getWeapon(id)) return null;
    targetLen*=1.5*U.clamp(targetH/1.25,0.95,1.7);
    const w=normalizeWeaponClone(id,targetLen,true);
    if(!w) return null;
    // Bird guns sit in the shaded forest, so lift the shared PBR materials
    // per instance: gunmetal stays readable instead of going silhouette-black.
    w.traverse(o=>{
      if(!o.isMesh || !o.material) return;
      const m=o.material.clone();
      if(m.color) m.color.setRGB(1,1,1);
      if(m.roughness!==undefined) m.roughness=Math.min(m.roughness,0.7);
      if(m.metalness!==undefined) m.metalness=Math.min(m.metalness,0.12);
      m.envMap=null;
      m.needsUpdate=true;
      o.material=m;
    });
    w.rotation.y=Math.PI; // muzzle +Z, creature forward
    w.rotation.x=-0.08;
    mountParent.add(w);
    const ud=w.userData;
    return {group:w,muzzle:ud.muzzle,spin:ud.spin,pump:ud.pump};
  }

  // Butcher's cleaver for the unarmed melee rooster so every bird visibly
  // carries something. Blade points along +Z (the mount's forward axis).
  function makeCleaver(s){
    const g=new THREE.Group();
    const wood=M.mat(0x5b3a21,{roughness:0.82});
    const steel=M.mat(0xb9c3c6,{metalness:0.5,roughness:0.32});
    const dark=M.mat(0x4a5256,{metalness:0.45,roughness:0.42});
    const handle=new THREE.Mesh(new THREE.CylinderGeometry(0.026,0.03,0.26,8),wood);
    handle.rotation.x=Math.PI/2; handle.position.z=0.14; handle.castShadow=true; g.add(handle);
    const knob=new THREE.Mesh(new THREE.SphereGeometry(0.034,8,6),dark); knob.position.z=0.28; knob.castShadow=true; g.add(knob);
    const bolster=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.09,0.04),dark); bolster.position.z=0.0; bolster.castShadow=true; g.add(bolster);
    const blade=new THREE.Mesh(new THREE.BoxGeometry(0.02,0.25,0.38),steel);
    blade.position.set(0,0.045,-0.21); blade.castShadow=true; g.add(blade);
    const spine=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.055,0.38),dark);
    spine.position.set(0,0.145,-0.21); spine.castShadow=true; g.add(spine);
    for(const z of [-0.06,-0.33]){
      const rivet=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,0.03,10),dark);
      rivet.rotation.z=Math.PI/2; rivet.position.set(0,0.125,z); g.add(rivet);
    }
    g.scale.setScalar(s);
    return g;
  }

  // Dynamite bundle with a ticking digital clock (Time Bomb by barism09,
  // CC BY 4.0), sized to `len` across its long axis and centred.
  function makeTimeBomb(len){
    const src=HD.getWeapon('timeBomb');
    if(!src) return null;
    const root=prepareWeaponScene(src.scene,true,'timeBomb');
    root.updateMatrixWorld(true);
    const box=new THREE.Box3();
    root.traverse(o=>{ if(o.isMesh) box.union(new THREE.Box3().setFromObject(o)); });
    const size=box.getSize(new THREE.Vector3()), center=box.getCenter(new THREE.Vector3());
    if(!isFinite(size.x) || size.x<=0) return null;
    const k=len/size.x;
    root.scale.setScalar(k);
    root.position.set(-center.x*k,-center.y*k,-center.z*k);
    const wrap=new THREE.Group();
    wrap.add(root);
    wrap.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=false; } });
    return wrap;
  }

  // A real M224 60mm mortar (Mortar - M224 by Jan Češnjevar, CC BY 4.0) set
  // up on the ground next to the slate turkey, tube leaning at the player.
  function makeMountedMortar(targetH, parent, heavy){
    const src=HD.getWeapon('mortarM224');
    if(!src) return null;
    const root=prepareWeaponScene(src.scene,true,'mortarM224');
    root.updateMatrixWorld(true);
    const box=new THREE.Box3();
    root.traverse(o=>{ if(o.isMesh) box.union(new THREE.Box3().setFromObject(o)); });
    const size=box.getSize(new THREE.Vector3()), center=box.getCenter(new THREE.Vector3());
    if(!isFinite(size.y) || size.y<=0) return null;
    let tubeBox=null;
    root.traverse(o=>{ if(!tubeBox && o.isMesh && /cannon_low/i.test(o.name||'')) tubeBox=new THREE.Box3().setFromObject(o); });
    const k=(targetH*(heavy?0.76:0.6))/size.y;
    root.scale.setScalar(k);
    root.position.set(-center.x*k, -box.min.y*k, -center.z*k);
    const g=new THREE.Group();
    g.add(root);
    g.position.set(-targetH*(heavy?0.56:0.47), 0.02, targetH*0.08);
    g.rotation.set(heavy?0.42:0.36, -0.28, 0.0);
    parent.add(g);
    g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=false; } });
    const muzzle=new THREE.Object3D();
    if(tubeBox){
      const tc=tubeBox.getCenter(new THREE.Vector3());
      muzzle.position.set((tc.x-center.x)*k, (tubeBox.max.y-box.min.y)*k, (tc.z-center.z)*k);
    } else {
      muzzle.position.set(0, size.y*k*0.95, 0);
    }
    g.add(muzzle);
    return {group:g, muzzle};
  }

  // ------------------------------------------------------------
  // real enemy model
  // ------------------------------------------------------------
  const oldBuildEnemy=M.buildEnemy;
  M.buildEnemy=function(styleId,weaponKind){
    if(!HD.ready) return oldBuildEnemy(styleId,weaponKind);
    const st=M.STYLE[styleId]||M.STYLE.rhode;
    const birdKey=st.realModel||'chicken';
    const tpl=HD.birds[birdKey]||HD.birds.chicken||HD.birds.rooster;
    if(!tpl) return oldBuildEnemy(styleId,weaponKind);

    const outer=new THREE.Group();
    const inner=THREE.SkeletonUtils.clone(tpl.scene);
    const targetH=st.targetH||1.25;
    const s=targetH/tpl.rawHeight;
    inner.scale.setScalar(s);
    const innerBaseY=-tpl.minY*s;
    inner.position.set(-tpl.center.x*s,innerBaseY,-tpl.center.z*s);
    // Some authored birds face +X instead of the game's +Z (the realistic
    // brown hen does), which made it walk sideways; wrap it in a pose group.
    const modelYaw=st.modelYaw!==undefined?st.modelYaw:(birdKey==='hen'?-Math.PI/2:0);
    if(modelYaw){
      const pose=new THREE.Group();
      pose.rotation.y=modelYaw;
      pose.add(inner);
      outer.add(pose);
    } else outer.add(inner);
    // Broad turkey bodies; the imported natural turkey already has its own
    // head and fan, while chicken-based turkey variants get overlays below.
    if(st.kind==='turkey'&&st.widthMul){ inner.scale.x*=st.widthMul; inner.scale.z*=st.widthMul; }

    inner.traverse(o=>{
      if(o.isMesh){
        o.castShadow=true; o.receiveShadow=true; o.frustumCulled=false;
        if(o.material){
          const mats=Array.isArray(o.material)?o.material:[o.material];
          const mapped=mats.map(m=>birdMaterial(styleId,st,m,tpl.atlas));
          o.material=Array.isArray(o.material)?mapped:mapped[0];
        }
      }
    });

    const headBone=inner.getObjectByName('Head')||inner.getObjectByName('Skull')||
      inner.getObjectByName('head')||inner.getObjectByName('Head_020')||
      inner.getObjectByName('Bone.003_3')||null;
    const mixer=new THREE.AnimationMixer(inner);
    const clipMap={};
    for(const clip of tpl.clips||[]){
      const n=clip.name.toLowerCase();
      if(n==='run'||n.startsWith('run_')||n.includes('sprint')) clipMap.run=clip;
      else if(n==='shoot'||n.startsWith('shoot')||n.includes('fire')||n.includes('attack')) clipMap.shoot=clip;
      else if(n==='flap'||n.includes('flap')) clipMap.flap=clip;
      else if(n==='taunt'||n.includes('taunt')||n.includes('strut')||n.includes('crow')) clipMap.taunt=clip;
      else if(n==='walk'||n.includes('walkcycle')||n.includes('armatureaction')||(n.includes('walking')&&n.includes('spread'))) clipMap.walk=clip;
      else if(n==='idle'||n.includes('idle')||(n.includes('walking')&&n.includes('down'))||n.includes('head turn')) clipMap.idle=clip;
      else if(n==='idle2' && !clipMap.idle) clipMap.idle=clip;
      else if(n==='peck'||n==='peck2'||n==='peck3'){ if(!clipMap.peck) clipMap.peck=clip; }
      else if(n==='eat' && !clipMap.eat) clipMap.eat=clip;
      else if(n==='death') clipMap.death=clip;
      else if(n==='scream') clipMap.scream=clip;
    }
    const actions={};
    for(const [k,clip] of Object.entries(clipMap)){
      const a=mixer.clipAction(clip);
      if(k==='peck'||k==='eat'||k==='death'||k==='scream'||k==='shoot'||k==='taunt'){ a.setLoop(THREE.LoopOnce,1); a.clampWhenFinished=true; }
      actions[k]=a;
    }
    let current=null,proceduralClock=0,proceduralWalking=false,proceduralDead=false;
    function play(name,fade=0.2,speed=1,restart=false){
      const a=actions[name];
      if(!a) return;
      if(current===a){
        if(restart){ a.reset(); a.enabled=true; a.setEffectiveWeight(1); a.play(); }
        a.timeScale=speed; return;
      }
      a.paused=false; a.reset(); a.timeScale=speed; a.enabled=true; a.setEffectiveWeight(1); a.play();
      if(current) current.crossFadeTo(a,fade,false);
      current=a;
    }
    play('idle',0);
    // New hand-authored combat birds already have their own comb, wattle,
    // fan tail and harness, so the old synthetic turkey overlays (authored for
    // the Sketchfab chicken skeleton) are skipped for those templates.
    const combatTemplate=!!(tpl.clips&&tpl.clips.some(c=>{
      const n=(c.name||'').toLowerCase();
      return n==='shoot'||n==='run'||n==='taunt';
    }));
    const model={
      root:outer, body:null, bodyMesh:null, head:headBone||inner, neck:inner, tail:null,
      legs:{'-1':new THREE.Object3D(),'1':new THREE.Object3D()}, wings:{'-1':new THREE.Object3D(),'1':new THREE.Object3D()},
      weapon:null,muzzle:null,bomb:null,style:st,styleId,isReal:true,inner,mixer,actions,play,
      headBone,headHeight:targetH*0.9,bodyRadius:targetH*0.34,headRadius:targetH*0.115,
      combatTemplate,
      // Only legacy chicken-derived turkey variants need the synthetic fan tail.
      targetH,fanTail:(st.turkey&&birdKey==='chicken'&&!combatTemplate)?addFanTail(outer,st,targetH):null
    };
    model.playIdle=()=>{
      proceduralWalking=false;
      if(actions.idle) play('idle',.25);
      else if(actions.walk) actions.walk.paused=true;
    };
    model.playWalk=(speed=1)=>{
      proceduralWalking=true;
      if(actions.walk) actions.walk.paused=false;
      play('walk',.2,speed);
    };
    model.playRun=(speed=1)=>{
      proceduralWalking=true;
      if(actions.run){ if(actions.walk) actions.walk.paused=true; play('run',.14,speed); }
      else model.playWalk(speed);
    };
    model.playPeck=()=>{ if(actions.peck){ play('peck',.12,1); } };
    model.playScream=()=>{ if(actions.scream) play('scream',.12,1); else if(actions.peck) play('peck',.12,1); };
    model.playShoot=()=>{
      if(actions.shoot) play('shoot',.05,1,true);
      else if(actions.scream) play('scream',.08,1,true);
      else if(actions.peck) play('peck',.06,1,true);
    };
    model.playFlap=()=>{ if(actions.flap) play('flap',.10,1); };
    model.playTaunt=()=>{
      if(actions.taunt) play('taunt',.10,1,true);
      else if(actions.scream) play('scream',.10,1,true);
    };
    model.playDeath=()=>{ if(actions.death) play('death',.10,1,true); else proceduralDead=true; };
    model.update=(dt)=>{
      mixer.update(dt);
      if(!actions.walk){
        proceduralClock+=dt*(proceduralWalking?8:1.6);
        const bob=proceduralWalking?Math.abs(Math.sin(proceduralClock))*0.028*targetH:Math.sin(proceduralClock)*0.008*targetH;
        inner.position.y=innerBaseY+bob;
        if(proceduralDead) inner.rotation.z+=(Math.PI*0.42-inner.rotation.z)*Math.min(1,dt*4);
        else inner.rotation.z=Math.sin(proceduralClock*0.55)*(proceduralWalking?0.022:0.006);
      }
    };
    if(st.turkey&&!combatTemplate) addTurkeyHead(outer,headBone,st,targetH);

    // Guns ride at chest height on a shoulder harness, yawed slightly
    // outboard: the muzzle still points at the player, but the side profile
    // of the weapon reads from across the clearing.
    const mountY=targetH*0.5;
    const spread=weaponKind==='twin_laser'?0.34:0.32;
    const yaw=weaponKind==='twin_laser'?0.46:0.5;
    const mountL=new THREE.Group();
    mountL.position.set(-targetH*spread,mountY,targetH*0.1);
    mountL.rotation.set(-0.05,-yaw,0.02);
    const mountR=new THREE.Group();
    mountR.position.set(targetH*spread,mountY,targetH*0.1);
    mountR.rotation.set(-0.05,yaw,-0.02);
    outer.add(mountL); outer.add(mountR);
    model.mounts=[mountL,mountR];
    const bracketMat=M.mat(0x2b2e2a,{metalness:0.65,roughness:0.45});
    const strapMat=M.mat(0x1b1109,{roughness:0.95});
    for(const [m,side] of [[mountL,-1],[mountR,1]]){
      // visible wing cuff and support arm: the gun is strapped to the wing, not floating
      const cuff=new THREE.Mesh(new THREE.TorusGeometry(targetH*0.072,0.01,5,18),strapMat);
      cuff.position.set(-side*targetH*0.055,0.0,0); cuff.rotation.y=Math.PI/2; cuff.castShadow=true; m.add(cuff);
      const arm=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.012,targetH*0.16,6),bracketMat);
      arm.position.set(-side*targetH*0.075,0.0,-0.01); arm.rotation.z=Math.PI/2; arm.castShadow=true; m.add(arm);
      const bracket=new THREE.Mesh(new THREE.BoxGeometry(0.024,targetH*0.045,targetH*0.08),bracketMat);
      bracket.position.set(0,-targetH*0.015,0); bracket.castShadow=true; m.add(bracket);
      for(const z of [-targetH*0.02,targetH*0.1]){
        const band=new THREE.Mesh(new THREE.TorusGeometry(targetH*0.033,0.008,5,14),strapMat);
        band.position.set(0,0.0,z); band.castShadow=true; m.add(band);
      }
    }
    const wm=mountedWeapon(weaponKind,st,targetH,mountL,styleId);
    if(wm){
      wm.group.scale.multiplyScalar(1.12);
      wm.group.position.set(0,0,-targetH*0.05);
      wm.group.rotation.z=0.04;
      model.weapon=wm.group; model.muzzle=wm.muzzle; model.spin=wm.spin;
      // one narrow strap over the gun
      const hold=new THREE.Mesh(new THREE.BoxGeometry(0.012,targetH*0.05,0.03),strapMat);
      hold.position.set(0,targetH*0.015,-targetH*0.02); hold.rotation.z=0.08; mountL.add(hold);
      // secondary tube / ammo canister on the opposite flank for heavy breeds
      if(weaponKind==='twin_laser'||weaponKind==='rocket_barrage'||weaponKind==='boss'){
        const second=mountedWeapon(weaponKind==='boss'?'laser':weaponKind,st,targetH,mountR);
        if(second){ second.group.scale.multiplyScalar(1.12); second.group.position.set(0,0,-targetH*0.05); second.group.rotation.z=-0.04; }
      } else {
        const canister=new THREE.Mesh(new THREE.CylinderGeometry(targetH*0.045,targetH*0.045,targetH*0.16,10),M.mat(0x343a26,{roughness:0.8}));
        canister.rotation.x=Math.PI/2; canister.position.set(0,-targetH*0.02,targetH*0.04); canister.castShadow=true; mountR.add(canister);
        for(let i=0;i<3;i++){
          const round=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,0.04,5),M.mat(0xb08a3a,{metalness:0.8,roughness:0.3}));
          round.rotation.x=Math.PI/2; round.position.set((i-1)*0.018,targetH*0.035,targetH*0.11); mountR.add(round);
        }
      }
    } else {
      // procedural special weapons
      if(weaponKind==='egg'||weaponKind==='melee'||weaponKind==='bomb'){
        if(weaponKind==='melee'){
          const cl=makeCleaver(U.clamp(targetH/1.25,0.8,1.4));
          cl.position.set(0,0,0.0);
          mountL.add(cl); model.weapon=cl;
        } else if(weaponKind!=='bomb'){
          const g=M.buildGunMount('egg',U.clamp(targetH/1.25,0.8,1.3));
          g.group.position.set(0,0.05,0); g.group.rotation.x=-0.08; g.group.rotation.y=0;
          mountL.add(g.group); model.weapon=g.group; model.muzzle=g.muzzle;
        }
      }
    }
    // Plasma mortar birds (slate turkey and Mortar Goblin): a real M224
    // mortar stands on the ground beside the bird instead of a chest harness.
    // The Goblin's is a bigger "heavy" piece.
    if(weaponKind==='plasma_mortar'){
      mountL.visible=false; mountR.visible=false;
      const mo=makeMountedMortar(targetH,outer,styleId==='mortar');
      if(mo){ model.weapon=mo.group; model.muzzle=mo.muzzle; model.mounts=[mo.group]; }
    }
    // bomb pack: a real dynamite bundle with a ticking clock strapped to the
    // silkie's back (Time Bomb by barism09, CC BY 4.0)
    if(weaponKind==='bomb'){
      const bg=new THREE.Group(); bg.position.set(0,targetH*0.66,-targetH*0.05); outer.add(bg);
      const bomb=makeTimeBomb(targetH*0.56);
      if(bomb){
        bomb.rotation.x=-0.14;
        bg.add(bomb);
        const strapMat=M.mat(0x241710,{roughness:0.92});
        for(const x of [-targetH*0.13,targetH*0.13]){
          const strap=new THREE.Mesh(new THREE.TorusGeometry(targetH*0.105,0.018,6,18),strapMat);
          strap.rotation.y=Math.PI/2; strap.position.set(x,0,0); strap.castShadow=true; bg.add(strap);
        }
      } else {
        const packMat=new THREE.MeshStandardMaterial({color:0x33362e,roughness:0.95});
        const pack=new THREE.Mesh(new THREE.BoxGeometry(targetH*0.3,targetH*0.2,targetH*0.25),packMat); pack.castShadow=true; bg.add(pack);
      }
      const lightMat=new THREE.MeshBasicMaterial({color:0xff3a22,toneMapped:false});
      const light=new THREE.Mesh(new THREE.SphereGeometry(0.05,8,6),lightMat);
      light.position.set(0,targetH*0.15,targetH*0.04); bg.add(light);
      const pl=new THREE.PointLight(0xff3a1a,0,3.5); pl.position.set(0,targetH*0.15,targetH*0.08); bg.add(pl);
      model.bomb={group:bg,light,light3d:pl};
    }
    // elite armour
    if(st.armor){
      const steel=new THREE.MeshStandardMaterial({color:0x24282a,metalness:0.7,roughness:0.4});
      const brass=new THREE.MeshStandardMaterial({color:0xa47b39,metalness:0.85,roughness:0.3});
      const plate=new THREE.Mesh(new THREE.BoxGeometry(targetH*0.48,0.05,targetH*0.4),steel);
      plate.position.set(0,targetH*0.62,0.02); plate.castShadow=true; outer.add(plate);
      for(const side of [-1,1]){
        const sidePlate=new THREE.Mesh(new THREE.BoxGeometry(0.06,targetH*0.22,targetH*0.32),steel);
        sidePlate.position.set(side*targetH*0.31,0.0,0.04); sidePlate.rotation.z=side*0.08; sidePlate.castShadow=true; outer.add(sidePlate);
        const trim=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.035,targetH*0.2),brass);
        trim.position.set(side*targetH*0.32,targetH*0.1,0.08); outer.add(trim);
      }
      for(let i=0;i<4;i++){
        const r=new THREE.Mesh(new THREE.SphereGeometry(0.018,5,4),M.basic(0xff5a3c));
        r.position.set((i-1.5)*0.06,targetH*0.67,targetH*0.2); outer.add(r);
      }
      if(st.boss){
        for(let i=0;i<7;i++){
          const a=(i-3)*0.28;
          const spike=new THREE.Mesh(new THREE.ConeGeometry(0.04,0.26,5),steel);
          spike.position.set(Math.sin(a)*0.12,targetH*0.93,-0.02);
          spike.rotation.z=a*0.6; outer.add(spike);
        }
        const l=new THREE.PointLight(0xff4a2a,1.1,5); l.position.set(0,targetH*0.6,targetH*0.2); outer.add(l);
      }
    }
    return model;
  };

  // ------------------------------------------------------------
  // realistic pickup models
  // ------------------------------------------------------------
  function metalTexture(base,accent){
    const c=U.canvas(256,256),x=c.getContext('2d');
    x.fillStyle=base; x.fillRect(0,0,256,256);
    for(let i=0;i<500;i++){
      x.strokeStyle='rgba(255,255,255,'+(Math.random()*0.06)+')';
      x.beginPath(); const a=Math.random()*6.28,r=Math.random()*150;
      x.moveTo(128+Math.cos(a)*r,128+Math.sin(a)*r); x.lineTo(128+Math.cos(a)*(r+20),128+Math.sin(a)*(r+20)); x.stroke();
    }
    for(let i=0;i<120;i++){
      x.fillStyle='rgba(0,0,0,'+(Math.random()*0.12)+')';
      x.fillRect(Math.random()*256,Math.random()*256,1+Math.random()*3,1+Math.random()*2);
    }
    if(accent){ x.fillStyle=accent; x.fillRect(0,0,256,7); }
    return U.canvasTexture(c,1,1);
  }
  function textTexture(text,bg,fg,sub){
    const c=U.canvas(512,160),x=c.getContext('2d');
    x.fillStyle=bg; x.fillRect(0,0,512,160);
    x.strokeStyle='rgba(255,255,255,.18)'; x.lineWidth=3; x.strokeRect(4,4,504,152);
    x.fillStyle=fg; x.textAlign='center'; x.textBaseline='middle';
    x.font='700 52px Bahnschrift, Segoe UI, sans-serif';
    x.fillText(text,256,sub?64:80);
    if(sub){ x.font='500 24px Bahnschrift, Segoe UI, sans-serif'; x.fillStyle='rgba(255,255,255,.65)'; x.fillText(sub,256,114); }
    return U.canvasTexture(c,1,1);
  }
  function canvasFabric(base,accent){
    const c=U.canvas(256,256),x=c.getContext('2d');
    x.fillStyle=base; x.fillRect(0,0,256,256);
    for(let i=0;i<1800;i++){
      const shade=Math.random()<0.5?'rgba(15,18,12,':'rgba(220,210,180,';
      x.strokeStyle=shade+(0.025+Math.random()*0.055)+')';
      x.lineWidth=0.5+Math.random()*1.1;
      const px=Math.random()*256,py=Math.random()*256;
      x.beginPath(); x.moveTo(px,py); x.lineTo(px+2+Math.random()*7,py+(Math.random()-.5)*2); x.stroke();
    }
    for(let i=0;i<95;i++){
      x.fillStyle='rgba(25,22,16,'+(0.025+Math.random()*0.07)+')';
      x.beginPath(); x.ellipse(Math.random()*256,Math.random()*256,2+Math.random()*8,1+Math.random()*4,Math.random()*3,0,Math.PI*2); x.fill();
    }
    x.strokeStyle=accent||'rgba(220,210,180,.45)';
    x.lineWidth=3; x.setLineDash([3,5]); x.strokeRect(12,12,232,232);
    return U.canvasTexture(c,1,1);
  }
  function pickupLabel(text,color,sub){
    const tex=textTexture(text,'rgba(8,13,11,.82)',color,sub);
    const mat=new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,depthTest:true,toneMapped:false,fog:false});
    const s=new THREE.Sprite(mat); s.scale.set(0.85,0.27,1); s.position.y=0.92;
    return s;
  }

  function medkit(){
    const g=new THREE.Group();
    const fabricTex=canvasFabric('#77745f','rgba(216,207,179,.5)');
    const fabric=new THREE.MeshStandardMaterial({map:fabricTex,bumpMap:fabricTex,bumpScale:0.025,roughness:0.98});
    const leather=new THREE.MeshStandardMaterial({color:0x463d2c,roughness:0.94});
    const dullMetal=new THREE.MeshStandardMaterial({color:0x77766b,metalness:0.22,roughness:0.74});
    const body=new THREE.Mesh(new THREE.BoxGeometry(0.48,0.29,0.3),fabric); body.position.y=0.19; body.castShadow=true; g.add(body);
    const flap=new THREE.Mesh(new THREE.BoxGeometry(0.49,0.09,0.31),fabric); flap.position.set(0,0.37,0); flap.castShadow=true; g.add(flap);
    const piping=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.018,0.318),leather); piping.position.y=0.32; g.add(piping);
    const markCanvas=U.canvas(128,96),mx=markCanvas.getContext('2d');
    mx.fillStyle='#d5cfbb'; mx.fillRect(24,12,80,72);
    mx.fillStyle='#a2392c'; mx.fillRect(57,21,14,54); mx.fillRect(38,41,52,14);
    mx.strokeStyle='#796f5b'; mx.lineWidth=2; mx.strokeRect(24,12,80,72);
    const markTex=U.canvasTexture(markCanvas,1,1);
    const mark=new THREE.Mesh(new THREE.PlaneGeometry(0.2,0.15),new THREE.MeshStandardMaterial({map:markTex,roughness:0.9,transparent:true}));
    mark.position.set(0,0.2,0.153); g.add(mark);
    const handle=new THREE.Mesh(new THREE.TorusGeometry(0.09,0.014,5,14,Math.PI),leather);
    handle.position.set(0,0.43,0); handle.rotation.x=Math.PI/2; g.add(handle);
    for(const sx of [-1,1]){
      const strap=new THREE.Mesh(new THREE.BoxGeometry(0.045,0.26,0.025),leather);
      strap.position.set(sx*0.15,0.2,0.165); g.add(strap);
      const buckle=new THREE.Mesh(new THREE.BoxGeometry(0.052,0.045,0.025),dullMetal);
      buckle.position.set(sx*0.15,0.16,0.183); g.add(buckle);
    }
    return g;
  }
  function armorVest(){
    const g=new THREE.Group();
    const tex=canvasFabric('#4d513e','rgba(194,184,147,.42)');
    const fabric=new THREE.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:0.022,roughness:0.98});
    const plateMat=new THREE.MeshStandardMaterial({map:metalTexture('#45473e','#35372f'),color:0x99998d,metalness:0.12,roughness:0.82});
    const webbing=new THREE.MeshStandardMaterial({color:0x383a2d,roughness:0.96});
    const buckleMat=new THREE.MeshStandardMaterial({color:0x817b62,metalness:0.34,roughness:0.68});
    const vest=new THREE.Mesh(new THREE.BoxGeometry(0.44,0.48,0.22),fabric); vest.position.y=0.3; vest.castShadow=true; g.add(vest);
    const plate=new THREE.Mesh(new THREE.BoxGeometry(0.32,0.31,0.065),plateMat); plate.position.set(0,0.33,0.145); plate.castShadow=true; g.add(plate);
    const backPlate=new THREE.Mesh(new THREE.BoxGeometry(0.3,0.29,0.05),plateMat); backPlate.position.set(0,0.32,-0.13); g.add(backPlate);
    const collar=new THREE.Mesh(new THREE.TorusGeometry(0.14,0.035,5,14,Math.PI),fabric); collar.position.set(0,0.53,0); collar.rotation.x=Math.PI/2; g.add(collar);
    for(const sx of [-1,1]){
      const strap=new THREE.Mesh(new THREE.BoxGeometry(0.065,0.44,0.035),webbing); strap.position.set(sx*0.15,0.32,-0.1); strap.rotation.z=sx*0.15; g.add(strap);
      const shoulder=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.24,0.07),fabric); shoulder.position.set(sx*0.17,0.56,0); shoulder.rotation.z=sx*0.3; g.add(shoulder);
      const side=new THREE.Mesh(new THREE.BoxGeometry(0.045,0.31,0.28),webbing); side.position.set(sx*0.22,0.28,0); g.add(side);
      const buckle=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.05,0.04),buckleMat); buckle.position.set(sx*0.14,0.18,0.17); g.add(buckle);
      const pouch=new THREE.Mesh(new THREE.BoxGeometry(0.115,0.13,0.075),fabric); pouch.position.set(sx*0.16,0.22,0.205); pouch.castShadow=true; g.add(pouch);
      const pouchFlap=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.035,0.08),webbing); pouchFlap.position.set(sx*0.16,0.29,0.205); g.add(pouchFlap);
    }
    const centerStrap=new THREE.Mesh(new THREE.BoxGeometry(0.045,0.38,0.035),webbing); centerStrap.position.set(0,0.31,0.185); g.add(centerStrap);
    return g;
  }
  function ammoCrate(){
    const g=new THREE.Group();
    const tex=metalTexture('#4f5237','#2e3022');
    const mat=new THREE.MeshStandardMaterial({map:tex,roughness:0.8,metalness:0.15});
    const box=new THREE.Mesh(new THREE.BoxGeometry(0.48,0.28,0.32),mat); box.position.y=0.19; box.castShadow=true; g.add(box);
    const lid=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.035,0.34),new THREE.MeshStandardMaterial({color:0x3c3e2a,roughness:0.8})); lid.position.y=0.34; g.add(lid);
    const label=new THREE.Mesh(new THREE.PlaneGeometry(0.28,0.12),new THREE.MeshBasicMaterial({map:textTexture('7.62','#4f5237','#e7ddc5'),toneMapped:false}));
    label.position.set(0,0.22,0.165); g.add(label);
    for(let i=0;i<3;i++){
      const b=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.08,6),new THREE.MeshStandardMaterial({color:0xc49a3a,metalness:0.8,roughness:0.3}));
      b.rotation.x=Math.PI/2; b.position.set((i-1)*0.07,0.36,0.03); g.add(b);
    }
    return g;
  }
  function grenadePickup(){
    const g=new THREE.Group();
    const body=new THREE.Mesh(new THREE.SphereGeometry(0.11,10,8),new THREE.MeshStandardMaterial({color:0x3f4e2e,roughness:0.8})); body.scale.y=1.25; body.position.y=0.2; g.add(body);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.045,0.07,8),new THREE.MeshStandardMaterial({color:0x6b6b60,metalness:0.6,roughness:0.4})); cap.position.y=0.34; g.add(cap);
    const pin=new THREE.Mesh(new THREE.TorusGeometry(0.04,0.007,4,10),new THREE.MeshStandardMaterial({color:0xb08a3a,metalness:0.8,roughness:0.3})); pin.position.set(0.04,0.38,0); pin.rotation.x=Math.PI/2; g.add(pin);
    return g;
  }
  function minePickup(){
    const g=new THREE.Group();
    const body=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.24,0.1,12),new THREE.MeshStandardMaterial({color:0x3d442b,roughness:0.9})); body.position.y=0.1; g.add(body);
    for(let i=0;i<3;i++){
      const a=i/3*Math.PI*2;
      const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.015,0.12,4),new THREE.MeshStandardMaterial({color:0x2b2b27,metalness:0.6,roughness:0.5}));
      leg.position.set(Math.cos(a)*0.12,0.17,Math.sin(a)*0.12); leg.rotation.z=Math.cos(a)*0.4; g.add(leg);
    }
    const led=new THREE.Mesh(new THREE.SphereGeometry(0.026,8,6),new THREE.MeshStandardMaterial({color:0x9a4932,emissive:0x1d0805,roughness:0.72,metalness:0.08})); led.position.set(0,0.17,0); g.add(led);
    return g;
  }

  // ------------------------------------------------------------
  // wild mushrooms: glow slightly so they are spotted in the dusk
  // ------------------------------------------------------------
  function makeMushroom(type){
    const g=new THREE.Group();
    const addMesh=(geo,mat,pos,rot,scale)=>{
      const m=new THREE.Mesh(geo,mat);
      if(pos) m.position.set(pos[0],pos[1],pos[2]);
      if(rot) m.rotation.set(rot[0],rot[1],rot[2]);
      if(scale) m.scale.set(scale[0],scale[1],scale[2]);
      g.add(m); return m;
    };
    if(type==='flyAgaric'){
      // Мухомор: красная шляпка в белых крапинах, белая ножка с юбочкой
      const stemMat=M.mat(0xe9e2d0,{roughness:0.82});
      const capMat=M.mat(0xd2261a,{roughness:0.5,emissive:0x5a0a06,emissiveIntensity:0.6});
      const spotMat=M.mat(0xf8f3e4,{roughness:0.7,emissive:0x4a4640,emissiveIntensity:0.4});
      const gillMat=M.mat(0xddd3bb,{roughness:0.85,side:THREE.DoubleSide});
      addMesh(new THREE.SphereGeometry(0.105,10,7),stemMat,[0,0.075,0],[0,0,0],[1,0.72,1]);
      addMesh(new THREE.CylinderGeometry(0.05,0.078,0.36,10),stemMat,[0,0.26,0]);
      addMesh(new THREE.ConeGeometry(0.13,0.085,12,1,true),stemMat,[0,0.35,0]);
      addMesh(new THREE.SphereGeometry(0.25,18,12,0,Math.PI*2,0,Math.PI*0.56),capMat,[0,0.45,0],[0,0,0],[1,0.74,1]);
      addMesh(new THREE.CircleGeometry(0.235,18),gillMat,[0,0.452,0],[Math.PI/2,0,0]);
      const spotGeo=new THREE.SphereGeometry(1,8,6);
      for(let i=0;i<13;i++){
        const th=0.2+((i*0.137)%1)*0.95, ph=i*2.399;
        const rr=0.25*Math.sin(th), yy=0.45+0.25*0.74*Math.cos(th);
        const s=0.03+((i*0.37)%1)*0.018;
        addMesh(spotGeo,spotMat,[Math.cos(ph)*rr,yy+0.004,Math.sin(ph)*rr],[0,0,0],[s,s*0.55,s]);
      }
      const glow=CI.Models.glowSprite(0xff5a44,1.15,0.26); glow.position.set(0,0.46,0); g.add(glow);
    } else if(type==='chanterelle'){
      // Лисичка: золотисто-жёлтая воронка на толстой ножке
      const capMat=M.mat(0xf2a51e,{roughness:0.58,side:THREE.DoubleSide,emissive:0x6a3e04,emissiveIntensity:0.55});
      const stemMat=M.mat(0xe8b13c,{roughness:0.72,emissive:0x4a2e04,emissiveIntensity:0.4});
      addMesh(new THREE.CylinderGeometry(0.05,0.105,0.32,10),stemMat,[0,0.16,0]);
      const pts=[[0.03,0.3],[0.1,0.315],[0.17,0.35],[0.235,0.42],[0.275,0.5],[0.255,0.5],[0.195,0.415],[0.115,0.34],[0.04,0.31]];
      addMesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),20),capMat,[0,0,0]);
      const rim=addMesh(new THREE.TorusGeometry(0.268,0.012,6,20),M.mat(0xffc44a,{roughness:0.5,emissive:0x6a4208,emissiveIntensity:0.6}),[0,0.5,0],[Math.PI/2,0,0]);
      rim.scale.y=1;
      const glow=CI.Models.glowSprite(0xffc24a,1.05,0.25); glow.position.set(0,0.42,0); g.add(glow);
    } else {
      // Поганка: бледная серо-зелёная шляпка с бородавками, кольцо на ножке
      const stemMat=M.mat(0xd9d4c2,{roughness:0.85});
      const capMat=M.mat(0x8b9872,{roughness:0.58,emissive:0x243018,emissiveIntensity:0.6});
      const spotMat=M.mat(0xdcd6c2,{roughness:0.75,emissive:0x3a3a30,emissiveIntensity:0.3});
      const gillMat=M.mat(0xb8b196,{roughness:0.85,side:THREE.DoubleSide});
      addMesh(new THREE.SphereGeometry(0.095,10,7),stemMat,[0,0.07,0],[0,0,0],[1,0.75,1]);
      addMesh(new THREE.CylinderGeometry(0.045,0.07,0.42,10),stemMat,[0,0.28,0]);
      addMesh(new THREE.TorusGeometry(0.088,0.022,6,14),stemMat,[0,0.39,0],[Math.PI/2,0,0]);
      addMesh(new THREE.SphereGeometry(0.255,18,10,0,Math.PI*2,0,Math.PI*0.5),capMat,[0,0.46,0],[0,0,0],[1,0.5,1]);
      addMesh(new THREE.CircleGeometry(0.25,18),gillMat,[0,0.462,0],[Math.PI/2,0,0]);
      const spotGeo=new THREE.SphereGeometry(1,7,5);
      for(let i=0;i<9;i++){
        const th=0.28+((i*0.23)%1)*0.62, ph=i*2.399;
        const rr=0.255*Math.sin(th), yy=0.46+0.255*0.5*Math.cos(th);
        const s=0.028+((i*0.41)%1)*0.014;
        addMesh(spotGeo,spotMat,[Math.cos(ph)*rr,yy+0.004,Math.sin(ph)*rr],[0,0,0],[s,s*0.5,s]);
      }
      const glow=CI.Models.glowSprite(0x9be06a,1.1,0.24); glow.position.set(0,0.46,0); g.add(glow);
    }
    return g;
  }

  const oldBuildPickup=M.buildPickup;
  M.buildPickup=function(kind,weaponId,meta){
    if(!HD.ready) return oldBuildPickup(kind,weaponId);
    const g=new THREE.Group();
    if(kind==='health') g.add(medkit());
    else if(kind==='armor') g.add(armorVest());
    else if(kind==='ammo') g.add(ammoCrate());
    else if(kind==='grenade') g.add(grenadePickup());
    else if(kind==='mine') g.add(minePickup());
    else if(kind==='mushroom') g.add(makeMushroom((meta&&meta.mushroom)||'flyAgaric'));
    else if(kind==='weapon' && weaponId){
      const def=CI.WEAPONS[weaponId]||{short:'ОРУЖИЕ',rarity:'common'};
      const w=normalizeWeaponClone(weaponId,0.62,true);
      if(w){
        w.rotation.set(0.2,-0.5,0.1); w.position.set(0,0.23,0.02); g.add(w);
      } else {
        const fallback=oldBuildPickup(kind,weaponId); g.add(fallback);
      }
      g.add(pickupLabel(def.short,'#d7c7a6',def.name));
    } else return oldBuildPickup(kind,weaponId);
    g.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
    return g;
  };

  // ------------------------------------------------------------
  // HD enemy death props (handled in effects)
  // ------------------------------------------------------------
  HD.recolorTexture=recolorTexture;

  HD.attachMuzzleGlow=function(root,muzzle){
    if(!muzzle) return null;
    const s=CI.Models.glowSprite(0xffb15a,0.22,0.5);
    muzzle.add(s); return s;
  };
})();
