/* ============================================================
   CHICKEN INVASION — utilities, RNG, procedural textures
   ============================================================ */
(function(){
  const CI = window.CI = window.CI || {};
  const U = CI.Utils = {};

  U.TAU = Math.PI * 2;
  U.clamp = (v,a,b) => v < a ? a : (v > b ? b : v);
  U.lerp = (a,b,t) => a + (b-a) * t;
  U.invLerp = (a,b,v) => (v-a)/(b-a);
  U.smoothstep = (a,b,v) => { const t = U.clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); };
  U.rand = (a=0,b=1) => a + Math.random()*(b-a);
  U.randInt = (a,b) => Math.floor(a + Math.random()*(b-a+1));
  U.choice = arr => arr[Math.floor(Math.random()*arr.length)];
  U.chance = p => Math.random() < p;
  U.sign = v => v < 0 ? -1 : 1;
  U.dist2 = (ax,az,bx,bz) => Math.hypot(ax-bx, az-bz);
  U.angleWrap = a => { while(a > Math.PI) a -= U.TAU; while(a < -Math.PI) a += U.TAU; return a; };
  U.angleLerp = (a,b,t) => a + U.angleWrap(b-a) * t;
  U.expSmooth = (dt, speed) => 1 - Math.exp(-dt*speed);
  U.fmt = n => Math.round(n).toLocaleString('ru-RU').replace(/\u00a0/g,' ');
  U.fmtTime = s => { s = Math.max(0,Math.floor(s)); const m = Math.floor(s/60); const ss = s%60; return m+':'+String(ss).padStart(2,'0'); };

  // Deterministic LCG
  U.makeRng = function(seed){
    let s = (seed >>> 0) || 1;
    const rng = function(){
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    rng.range = (a,b) => a + rng()*(b-a);
    rng.int = (a,b) => Math.floor(a + rng()*(b-a+1));
    rng.pick = arr => arr[Math.floor(rng()*arr.length)];
    rng.chance = p => rng() < p;
    return rng;
  };

  // Shared geometry pool
  U.geo = {};
  U.getGeo = function(key, make){
    if(!U.geo[key]) U.geo[key] = make();
    return U.geo[key];
  };

  // ------------------------------------------------------------
  // Canvas helpers
  // ------------------------------------------------------------
  U.canvas = function(w,h){
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  };

  U.canvasTexture = function(c, repeatX=1, repeatY=1){
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.anisotropy = 4;
    if('encoding' in t) t.encoding = THREE.sRGBEncoding;
    return t;
  };

  // ------------------------------------------------------------
  // Ground: wet leaf litter
  // ------------------------------------------------------------
  U.makeGroundTexture = function(){
    const S = 1024;
    const c = U.canvas(S,S), x = c.getContext('2d');
    const grd = x.createLinearGradient(0,0,S,S);
    grd.addColorStop(0,'#493b2d'); grd.addColorStop(.48,'#382f25'); grd.addColorStop(1,'#51412e');
    x.fillStyle = grd; x.fillRect(0,0,S,S);

    // Soil grain and damp earth. Keep the contrast modest so the floor reads as soil,
    // not as a repeated decorative pattern.
    for(let i=0;i<260;i++){
      const px=Math.random()*S, py=Math.random()*S, r=14+Math.random()*75;
      const g=x.createRadialGradient(px,py,0,px,py,r);
      g.addColorStop(0,Math.random()<0.45
        ?'rgba(21,27,19,'+(0.08+Math.random()*0.12)+')'
        :'rgba(85,62,38,'+(0.04+Math.random()*0.12)+')');
      g.addColorStop(1,'rgba(38,30,22,0)');
      x.fillStyle=g; x.beginPath(); x.arc(px,py,r,0,7); x.fill();
    }
    const palettes=[
      ['#87603b','#a27342','#513d2b'],['#9b682f','#c08a45','#624322'],
      ['#6b6035','#8b793f','#403a26'],['#744437','#9c5e40','#422d25'],
      ['#655338','#8c7043','#393329'],['#a17a4a','#c1985b','#5b4630'],
      ['#5b5934','#767743','#333923'],['#81533b','#a7704f','#4b3329']
    ];
    function leaf(px,py,w,h,pal,angle){
      x.save(); x.translate(px,py); x.rotate(angle);
      x.globalAlpha=0.66+Math.random()*0.27;
      const grad=x.createLinearGradient(0,-h/2,0,h/2);
      grad.addColorStop(0,pal[1]); grad.addColorStop(.46,pal[0]); grad.addColorStop(1,pal[2]);
      x.fillStyle=grad;
      x.beginPath(); x.ellipse(0,0,w,h,0,0,7); x.fill();
      // pointed tip and a faint center vein
      x.globalAlpha*=0.72;
      x.strokeStyle='rgba(35,25,16,.48)'; x.lineWidth=.65;
      x.beginPath(); x.moveTo(0,-h*.44); x.quadraticCurveTo(w*.12,0,0,h*.46); x.stroke();
      x.strokeStyle='rgba(230,197,137,.16)'; x.lineWidth=.45;
      for(let v=0;v<4;v++){
        const yy=-h*.22+v*h*.12;
        x.beginPath(); x.moveTo(0,yy); x.lineTo((v%2?1:-1)*w*.62,yy+h*.1); x.stroke();
      }
      x.restore();
    }
    // Small leaf litter, with varied lengths, species colours and believable overlap.
    for(let i=0;i<6500;i++){
      const px=Math.random()*S, py=Math.random()*S;
      const pal=palettes[(Math.random()*palettes.length)|0];
      const h=4+Math.random()*11, w=1.7+Math.random()*3.4;
      leaf(px,py,w,h,pal,Math.random()*Math.PI);
    }
    // fine twigs and root fibres
    for(let i=0;i<460;i++){
      const px=Math.random()*S, py=Math.random()*S, len=5+Math.random()*35, a=Math.random()*7;
      x.strokeStyle='rgba(37,27,19,'+(0.24+Math.random()*.36)+')';
      x.lineWidth=.45+Math.random()*1.25;
      x.beginPath(); x.moveTo(px,py);
      x.quadraticCurveTo(px+Math.cos(a)*len*.6,py+Math.sin(a)*len*.6,px+Math.cos(a)*len,py+Math.sin(a)*len);
      x.stroke();
    }
    // tiny stones and flecks
    for(let i=0;i<480;i++){
      const px=Math.random()*S, py=Math.random()*S, r=.45+Math.random()*1.9;
      x.fillStyle='rgba('+(96+Math.random()*42|0)+','+(88+Math.random()*38|0)+','+(72+Math.random()*30|0)+','+(0.18+Math.random()*.35)+')';
      x.beginPath(); x.ellipse(px,py,r,r*.65,Math.random()*3,0,7); x.fill();
    }
    for(let i=0;i<11000;i++){
      x.fillStyle='rgba(15,12,8,'+(Math.random()*0.10)+')';
      x.fillRect(Math.random()*S,Math.random()*S,1,1);
    }
    return U.canvasTexture(c, 21, 21);
  };

  U.makePathTexture = function(){
    const S=512, c=U.canvas(S,S), x=c.getContext('2d');
    x.fillStyle='#55412d'; x.fillRect(0,0,S,S);
    for(let i=0;i<420;i++){
      const px=Math.random()*S,py=Math.random()*S,r=2+Math.random()*20;
      x.fillStyle='rgba('+(56+Math.random()*45|0)+','+(44+Math.random()*34|0)+','+(29+Math.random()*24|0)+','+(.12+Math.random()*.28)+')';
      x.beginPath(); x.ellipse(px,py,r,r*.34,Math.random()*7,0,7); x.fill();
    }
    const leafPal=['#754b2d','#99643b','#6d5835','#9d784a','#563c2b'];
    for(let i=0;i<1300;i++){
      const px=Math.random()*S,py=Math.random()*S, h=3+Math.random()*8,w=1.4+Math.random()*2.5;
      const col=leafPal[(Math.random()*leafPal.length)|0];
      x.save(); x.translate(px,py); x.rotate(Math.random()*6.28);
      x.fillStyle=col; x.globalAlpha=.35+Math.random()*.4;
      x.beginPath(); x.moveTo(0,-h*.5); x.quadraticCurveTo(w,h*.1,0,h*.5); x.quadraticCurveTo(-w,h*.1,0,-h*.5); x.fill();
      x.strokeStyle='rgba(35,25,16,.4)'; x.lineWidth=.5; x.beginPath(); x.moveTo(0,-h*.4); x.lineTo(0,h*.4); x.stroke();
      x.restore();
    }
    return U.canvasTexture(c, 1, 6);
  };

  U.makeLeafPatchTexture = function(){
    const S=256, c=U.canvas(S,S), x=c.getContext('2d');
    const pal=['#8b5829','#a2682f','#6d4521','#b57938','#583c20','#c08a45'];
    for(let i=0;i<100;i++){
      const px=S/2+(Math.random()-.5)*170, py=S/2+(Math.random()-.5)*170;
      const w=3+Math.random()*8, h=w*(1.2+Math.random()*.8);
      x.save(); x.translate(px,py); x.rotate(Math.random()*7);
      x.fillStyle=pal[(Math.random()*pal.length)|0];
      x.globalAlpha=.65+Math.random()*.3;
      x.beginPath(); x.moveTo(0,-h); x.quadraticCurveTo(w,-h*.1,w*.45,h*.55); x.quadraticCurveTo(0,h,-w*.45,h*.55); x.quadraticCurveTo(-w,-h*.1,0,-h); x.fill();
      x.strokeStyle='rgba(40,25,12,.45)'; x.lineWidth=.65;
      x.beginPath(); x.moveTo(0,-h*.8); x.lineTo(0,h*.8); x.stroke();
      x.restore();
    }
    return U.canvasTexture(c,1,1);
  };

  U.makeGrassTexture = function(){
    const S=128, c=U.canvas(S,S), x=c.getContext('2d');
    x.clearRect(0,0,S,S);
    const cols=['#6f6336','#857641','#5a522e','#97824a','#4b4628'];
    for(let i=0;i<34;i++){
      const bx=8+Math.random()*(S-16), by=S-4;
      const h=40+Math.random()*80, bend=(Math.random()-.5)*40;
      x.strokeStyle=cols[(Math.random()*cols.length)|0];
      x.lineWidth=1.2+Math.random()*2;
      x.beginPath(); x.moveTo(bx,by);
      x.quadraticCurveTo(bx+bend*.4, by-h*.55, bx+bend, by-h);
      x.stroke();
    }
    return U.canvasTexture(c,1,1);
  };

  U.makeBarkTexture = function(){
    const W=256,H=512,c=U.canvas(W,H),x=c.getContext('2d');
    x.fillStyle='#5b4a39'; x.fillRect(0,0,W,H);
    for(let i=0;i<90;i++){
      const px=Math.random()*W;
      x.strokeStyle='rgba('+(35+Math.random()*30|0)+','+(27+Math.random()*22|0)+','+(20+Math.random()*16|0)+','+(.25+Math.random()*.55)+')';
      x.lineWidth=1+Math.random()*7;
      x.beginPath(); x.moveTo(px,0);
      for(let y=0;y<H;y+=20) x.lineTo(px+Math.sin(y*.03+i)*5+(Math.random()-.5)*3, y);
      x.stroke();
    }
    for(let i=0;i<280;i++){
      const px=Math.random()*W,py=Math.random()*H;
      x.fillStyle='rgba('+(140+Math.random()*50|0)+','+(130+Math.random()*40|0)+','+(110+Math.random()*40|0)+','+(.05+Math.random()*.13)+')';
      x.beginPath(); x.ellipse(px,py,2+Math.random()*7,1+Math.random()*2,Math.random()*7,0,7); x.fill();
    }
    return U.canvasTexture(c,1,3);
  };

  U.makeFeatherTexture = function(){
    const W=128,H=256,c=U.canvas(W,H),x=c.getContext('2d');
    x.clearRect(0,0,W,H);
    // filled feather vane, pointed tip and a softly shaded quill
    const grad=x.createLinearGradient(22,0,106,0);
    grad.addColorStop(0,'rgba(226,216,195,.84)');
    grad.addColorStop(.48,'rgba(255,251,239,1)');
    grad.addColorStop(1,'rgba(209,197,174,.82)');
    x.fillStyle=grad;
    x.beginPath();
    x.moveTo(W/2,5);
    x.bezierCurveTo(W*.8,38,W*.95,118,W*.72,192);
    x.bezierCurveTo(W*.66,220,W*.57,246,W/2,H-4);
    x.bezierCurveTo(W*.43,246,W*.34,220,W*.28,192);
    x.bezierCurveTo(W*.05,118,W*.2,38,W/2,5);
    x.closePath(); x.fill();
    // central shaft and delicate barbs
    x.strokeStyle='rgba(129,105,78,.75)'; x.lineWidth=2.1;
    x.beginPath(); x.moveTo(W/2,H-5); x.quadraticCurveTo(W*.48,H*.45,W/2,8); x.stroke();
    for(let y=24;y<H-18;y+=8){
      const t=(y-24)/(H-42);
      const len=Math.sin(t*Math.PI)*39+4;
      x.strokeStyle='rgba(116,94,69,'+(0.22+Math.random()*.17)+')'; x.lineWidth=.85;
      x.beginPath(); x.moveTo(W/2,y); x.lineTo(W/2-len,y+10); x.stroke();
      x.beginPath(); x.moveTo(W/2,y); x.lineTo(W/2+len,y+10); x.stroke();
    }
    return U.canvasTexture(c,1,1);
  };

  U.makeTurkeyFeatherTexture = function(){
    const W=128,H=384,c=U.canvas(W,H),x=c.getContext('2d');
    x.clearRect(0,0,W,H);
    const g=x.createLinearGradient(10,0,W-10,0);
    g.addColorStop(0,'rgba(72,48,29,0)');
    g.addColorStop(.16,'rgba(116,78,43,.96)');
    g.addColorStop(.5,'rgba(202,167,111,1)');
    g.addColorStop(.84,'rgba(116,78,43,.96)');
    g.addColorStop(1,'rgba(72,48,29,0)');
    x.fillStyle=g;
    x.beginPath();
    x.moveTo(W/2,4);
    x.bezierCurveTo(W*.86,40,W*.94,145,W*.76,280);
    x.quadraticCurveTo(W*.66,350,W/2,H-4);
    x.quadraticCurveTo(W*.34,350,W*.24,280);
    x.bezierCurveTo(W*.06,145,W*.14,40,W/2,4);
    x.closePath(); x.fill();
    // dark bronze band near the rounded fan tip, with a warm pale edge
    x.fillStyle='rgba(52,37,25,.92)';
    x.beginPath();
    x.moveTo(W*.16,H*.73);
    x.quadraticCurveTo(W/2,H*.68,W*.84,H*.73);
    x.quadraticCurveTo(W*.82,H*.83,W/2,H*.81);
    x.quadraticCurveTo(W*.18,H*.83,W*.16,H*.73);
    x.fill();
    x.strokeStyle='rgba(233,213,171,.95)'; x.lineWidth=5;
    x.beginPath(); x.moveTo(W*.2,H*.72); x.quadraticCurveTo(W/2,H*.67,W*.8,H*.72); x.stroke();
    x.strokeStyle='rgba(61,42,27,.75)'; x.lineWidth=2;
    x.beginPath(); x.moveTo(W/2,H-5); x.quadraticCurveTo(W*.48,H*.45,W/2,8); x.stroke();
    for(let y=34;y<H-28;y+=13){
      const t=(y-34)/(H-62), len=Math.sin(t*Math.PI)*43+4;
      x.strokeStyle='rgba(68,46,29,.28)'; x.lineWidth=1;
      x.beginPath(); x.moveTo(W/2,y); x.lineTo(W/2-len,y+13); x.stroke();
      x.beginPath(); x.moveTo(W/2,y); x.lineTo(W/2+len,y+13); x.stroke();
    }
    return U.canvasTexture(c,1,1);
  };

  U.makeAutumnLeafTexture = function(){
    const W=128,H=256,c=U.canvas(W,H),x=c.getContext('2d');
    x.clearRect(0,0,W,H);
    const g=x.createLinearGradient(0,0,W,H);
    g.addColorStop(0,'rgba(192,119,42,0)');
    g.addColorStop(.14,'rgba(202,132,46,1)');
    g.addColorStop(.52,'rgba(157,91,36,1)');
    g.addColorStop(.86,'rgba(121,69,32,1)');
    g.addColorStop(1,'rgba(80,48,28,0)');
    x.fillStyle=g;
    x.beginPath(); x.moveTo(W/2,4);
    x.bezierCurveTo(W*.9,54,W*.92,184,W/2,H-6);
    x.bezierCurveTo(W*.08,184,W*.1,54,W/2,4); x.closePath(); x.fill();
    x.strokeStyle='rgba(67,43,23,.68)'; x.lineWidth=2;
    x.beginPath(); x.moveTo(W/2,H-6); x.lineTo(W/2,5); x.stroke();
    for(let y=30;y<H-20;y+=22){
      const t=(y-30)/(H-50), len=Math.sin(t*Math.PI)*40+3;
      x.strokeStyle='rgba(236,183,103,.35)'; x.lineWidth=1;
      x.beginPath(); x.moveTo(W/2,y); x.lineTo(W/2-len,y-12); x.stroke();
      x.beginPath(); x.moveTo(W/2,y); x.lineTo(W/2+len,y-12); x.stroke();
    }
    return U.canvasTexture(c,1,1);
  };

  U.makeGlowTexture = function(){
    const S=128,c=U.canvas(S,S),x=c.getContext('2d');
    const g=x.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);
    g.addColorStop(0,'rgba(255,255,255,1)');
    g.addColorStop(.18,'rgba(255,255,255,.9)');
    g.addColorStop(.45,'rgba(255,255,255,.35)');
    g.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=g; x.fillRect(0,0,S,S);
    return U.canvasTexture(c,1,1);
  };

  U.makeFlareTexture = function(){
    const S=256,c=U.canvas(S,S),x=c.getContext('2d');
    const g=x.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);
    g.addColorStop(0,'rgba(255,250,230,1)');
    g.addColorStop(.1,'rgba(255,236,190,.95)');
    g.addColorStop(.3,'rgba(255,210,140,.35)');
    g.addColorStop(1,'rgba(255,190,120,0)');
    x.fillStyle=g; x.fillRect(0,0,S,S);
    // star streak
    x.globalCompositeOperation='lighter';
    const lg=x.createLinearGradient(0,S/2,S,S/2);
    lg.addColorStop(0,'rgba(255,220,170,0)'); lg.addColorStop(.5,'rgba(255,240,210,.6)'); lg.addColorStop(1,'rgba(255,220,170,0)');
    x.fillStyle=lg; x.fillRect(0,S/2-2,S,4);
    return U.canvasTexture(c,1,1);
  };

  U.makeSmokeTexture = function(){
    const S=128,c=U.canvas(S,S),x=c.getContext('2d');
    for(let i=0;i<26;i++){
      const px=S/2+(Math.random()-.5)*48, py=S/2+(Math.random()-.5)*48, r=14+Math.random()*32;
      const g=x.createRadialGradient(px,py,0,px,py,r);
      g.addColorStop(0,'rgba(255,255,255,.16)');
      g.addColorStop(.55,'rgba(255,255,255,.07)');
      g.addColorStop(1,'rgba(255,255,255,0)');
      x.fillStyle=g; x.beginPath(); x.arc(px,py,r,0,7); x.fill();
    }
    return U.canvasTexture(c,1,1);
  };

  U.makeCloudTexture = function(){
    const S=256,c=U.canvas(S,S),x=c.getContext('2d');
    for(let i=0;i<34;i++){
      const px=S/2+(Math.random()-.5)*120, py=S/2+(Math.random()-.5)*48, r=16+Math.random()*46;
      const g=x.createRadialGradient(px,py,0,px,py,r);
      g.addColorStop(0,'rgba(255,255,255,.11)');
      g.addColorStop(.5,'rgba(255,255,255,.05)');
      g.addColorStop(1,'rgba(255,255,255,0)');
      x.fillStyle=g; x.beginPath(); x.arc(px,py,r,0,7); x.fill();
    }
    return U.canvasTexture(c,1,1);
  };

  U.makeMistTexture = function(){
    const S=256,c=U.canvas(S,S),x=c.getContext('2d');
    for(let i=0;i<22;i++){
      const px=S/2+(Math.random()-.5)*90, py=S/2+(Math.random()-.5)*70, r=20+Math.random()*56;
      const g=x.createRadialGradient(px,py,0,px,py,r);
      const a=.035+Math.random()*.05;
      g.addColorStop(0,'rgba(225,233,232,'+a+')');
      g.addColorStop(.55,'rgba(215,225,225,'+(a*.55)+')');
      g.addColorStop(1,'rgba(210,220,220,0)');
      x.fillStyle=g; x.beginPath(); x.arc(px,py,r,0,7); x.fill();
    }
    return U.canvasTexture(c,1,1);
  };

  U.makeRuneTexture = function(){
    const S=128,c=U.canvas(S,S),x=c.getContext('2d');
    x.clearRect(0,0,S,S);
    x.strokeStyle='rgba(255,150,70,.95)'; x.lineWidth=3;
    x.beginPath();
    const pts=[[22,20],[94,20],[94,52],[60,64],[94,76],[94,108],[22,108],[22,76],[58,64],[22,52],[22,20]];
    pts.forEach((p,i)=> i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));
    x.stroke();
    x.strokeStyle='rgba(255,220,160,.8)'; x.lineWidth=1.4;
    x.beginPath(); x.arc(58,64,9,0,7); x.stroke();
    return U.canvasTexture(c,1,1);
  };

  // ------------------------------------------------------------
  // Geometry merge (positions / normals / uvs)
  // ------------------------------------------------------------
  U.mergeGeometries = function(geoms){
    let total=0;
    const parts = geoms.map(g => {
      const ng = g.index ? g.toNonIndexed() : g;
      total += ng.attributes.position.count;
      return ng;
    });
    const pos = new Float32Array(total*3);
    const nor = new Float32Array(total*3);
    const uv = new Float32Array(total*2);
    let o=0;
    for(const g of parts){
      const p=g.attributes.position.array, n=g.attributes.normal?g.attributes.normal.array:null, u=g.attributes.uv?g.attributes.uv.array:null;
      pos.set(p,o*3);
      if(n) nor.set(n,o*3);
      if(u) uv.set(u,o*2);
      o += g.attributes.position.count;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos,3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor,3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv,2));
    out.computeBoundingSphere();
    return out;
  };

  // Create a transformed cylinder between two points
  U.branchGeometry = function(start, end, r1, r2, radial=6){
    const dir = new THREE.Vector3().subVectors(end,start);
    const len = dir.length();
    if(len < 0.001) return null;
    const g = new THREE.CylinderGeometry(r2, r1, len, radial, 1, true);
    g.translate(0,len/2,0);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), dir.clone().normalize());
    const m = new THREE.Matrix4().compose(start, q, new THREE.Vector3(1,1,1));
    g.applyMatrix4(m);
    return g;
  };

  // Tube along points
  U.tubeAlong = function(points, radius, radial=6, tubular=12){
    const curve = new THREE.CatmullRomCurve3(points,false,'catmullrom',0.3);
    return new THREE.TubeGeometry(curve, tubular, radius, radial, false);
  };

  // ------------------------------------------------------------
  // Easing / vectors
  // ------------------------------------------------------------
  U.dirTo = function(from, to){ return new THREE.Vector3(to.x-from.x, to.y-from.y, to.z-from.z); };
  U.flatDir = function(from, to){
    const v = new THREE.Vector3(to.x-from.x, 0, to.z-from.z);
    const l = v.length();
    return l > 0.0001 ? v.multiplyScalar(1/l) : v.set(0,0,0);
  };
  U.vec3 = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);

  // project / unproject helpers
  U.projectToScreen = function(pos, camera, w, h){
    const v = pos.clone().project(camera);
    return { x: (v.x*0.5+0.5)*w, y: (-v.y*0.5+0.5)*h, visible: v.z < 1 && v.z > -1 };
  };

  // Simple keyboard display
  U.KEY_LABELS = { KeyW:'W', KeyA:'A', KeyS:'S', KeyD:'D', ShiftLeft:'SHIFT', Space:'SPACE' };
})();
