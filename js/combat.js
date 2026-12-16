/* ============================================================
   CHICKEN INVASION — arsenal, ballistics, explosions
   ============================================================ */
(function(){
  const CI = window.CI = window.CI || {};
  const U = CI.Utils;
  const C = CI.Combat = {};

  // ------------------------------------------------------------
  // weapons
  // ------------------------------------------------------------
  CI.RARITY = {
    starter:0xd8d2bf,
    common:0xe8e2d0,
    rare:0x6fc4ff,
    epic:0xc48bff,
    legendary:0xffb15a
  };

  CI.WEAPONS = {
    pistol: {
      name:'СЛУЖЕБНЫЙ ПИСТОЛЕТ', short:'ПИСТОЛЕТ', rarity:'starter', type:'pistol',
      dmg:27, head:2.1, pellets:1, spread:0.012, rate:0.19, mag:15, reserve:Infinity, reload:1.55,
      range:88, auto:false, recoil:0.04, shake:0.075, zoom:1.45, sfx:'pistol',
      tracer:0xffd18a, desc:'Верный служебный пистолет гнома. Магазин на 15 патронов и бесконечный запас в кармане.'
    },
    shotgun: {
      name:'ДРОБОВИК', short:'ДРОБОВИК', rarity:'common', type:'shotgun',
      dmg:12, head:2.0, pellets:9, spread:0.105, rate:0.78, mag:8, reserve:32, reload:2.2,
      range:30, auto:false, recoil:0.11, shake:0.2, zoom:1.3, sfx:'shotgun',
      tracer:0xffc477, falloff:true, desc:'Девять дробин. Курица становится облаком.'
    },
    double: {
      name:'ДВУХСТВОЛКА «ГРОМОБОЙ»', short:'ДВУХСТВОЛКА', rarity:'rare', type:'double',
      dmg:21, head:2.3, pellets:13, spread:0.085, rate:0.2, mag:2, reserve:30, reload:1.9,
      range:36, auto:false, recoil:0.2, shake:0.38, zoom:1.3, sfx:'double',
      tracer:0xffcf8a, falloff:true, desc:'Два ствола крупной картечи: 13 дробин в залпе. Всё, что ближе десяти шагов, превращается в фарш.'
    },
    minigun: {
      name:'ШЕСТИСТВОЛЬНЫЙ ПУЛЕМЁТ', short:'МИНИГАН', rarity:'rare', type:'minigun',
      dmg:13, head:1.9, pellets:1, spread:0.037, rate:0.06, mag:180, reserve:360, reload:3.4,
      range:75, auto:true, recoil:0.025, shake:0.06, zoom:1.15, sfx:'minigun', spinup:0.5,
      tracer:0xffc06a, desc:'Сначала жужжит. Потом перестаёт быть тихо.'
    },
    gp25: {
      name:'ПОДСТВОЛЬНЫЙ ГРАНАТОМЁТ «ВОГ-25»', short:'ВОГ-25', rarity:'common', type:'gp25',
      dmg:130, splash:115, radius:6.2, pellets:1, spread:0.012, rate:0.3, mag:10, reserve:50, reload:2.7,
      range:110, auto:true, recoil:0.15, shake:0.28, zoom:1.35, sfx:'vog',
      projectile:'vog', speed:46, gravity:10, tracer:0xffb060,
      desc:'Автоматический подствольник: десять 40-мм ВОГов в магазине. Навесная траектория и очень громкий ответ — в радиусе шести метров не остаётся ничего живого.'
    },
    mp40: {
      name:'ПИСТОЛЕТ-ПУЛЕМЁТ MP40', short:'MP40', rarity:'common', type:'mp40',
      dmg:11, head:1.8, pellets:1, spread:0.046, rate:0.055, mag:32, reserve:160, reload:2.0,
      range:58, auto:true, recoil:0.026, shake:0.055, zoom:1.35, sfx:'mp40',
      tracer:0xffcf8a, desc:'Быстрая трещотка: много пуль, мало уважения к дистанции.'
    },
    m1garand: {
      name:'ВИНТОВКА M1 GARAND', short:'M1 GARAND', rarity:'rare', type:'m1garand',
      dmg:58, head:2.45, pellets:1, spread:0.008, rate:0.31, mag:8, reserve:64, reload:1.85,
      range:125, auto:false, recoil:0.09, shake:0.13, zoom:2.7, sfx:'ak',
      tracer:0xffd49a, desc:'Точный полуавтоматический карабин с восьмизарядным обойменным питанием.'
    },
    dshk: {
      name:'ПУЛЕМЁТ MG42', short:'MG42', rarity:'rare', type:'dshk',
      dmg:27, head:2.5, pellets:1, spread:0.018, rate:0.072, mag:50, reserve:150, reload:3.2,
      range:110, auto:true, recoil:0.11, shake:0.2, zoom:1.4, sfx:'dshk', pierce:2, heavy:true,
      tracer:0xffb15a, desc:'Пила: очередь на 50 патронов и ноль сожалений.'
    },
    autolauncher: {
      name:'АВТОМАТИЧЕСКАЯ РАКЕТНИЦА', short:'АВТОРАКЕТНИЦА', rarity:'epic', type:'autolauncher',
      dmg:52, splash:56, radius:4.2, pellets:1, spread:0.01, rate:0.62, mag:6, reserve:12, reload:2.8,
      range:100, auto:true, recoil:0.16, shake:0.24, zoom:1.35, sfx:'autolauncher',
      projectile:'rocket', speed:38, tracer:0xff7a50, desc:'Шесть труб. Одна проблема: кур слишком много.'
    },
    rpg: {
      name:'РПГ-7', short:'РПГ', rarity:'rare', type:'rpg',
      dmg:195, splash:125, radius:8.4, pellets:1, spread:0.006, rate:0.9, mag:1, reserve:5, reload:2.6,
      range:120, auto:false, recoil:0.2, shake:0.3, zoom:1.4, sfx:'rpg',
      projectile:'rocket_heavy', speed:31, tracer:0xff7a50, desc:'Классика. Главное — не стрелять в упор.'
    },
    laser: {
      name:'ЛАЗЕРНАЯ ПУШКА', short:'ЛАЗЕР', rarity:'epic', type:'laser',
      dmg:34, head:2.0, pellets:1, spread:0.006, rate:0.085, mag:100, reserve:Infinity, reload:0,
      range:140, auto:true, recoil:0.02, shake:0.055, zoom:1.5, sfx:'laser', pierce:2, heat:true, heatPerShot:4.2, cool:26,
      tracer:0x6fffe2, desc:'Зелёные лучи, как в кино. Перегревается, если держать слишком долго.'
    },
    naval: {
      name:'КОРАБЕЛЬНАЯ ПУШКА', short:'КОРАБЕЛЬНАЯ', rarity:'legendary', type:'naval',
      dmg:560, splash:340, radius:13, pellets:1, spread:0.004, rate:1.15, mag:1, reserve:3, reload:3.4,
      range:170, auto:false, recoil:0.42, shake:0.78, zoom:1.4, sfx:'naval',
      projectile:'shell', speed:52, gravity:12, tracer:0xffb15a, heavy:true,
      desc:'Самая мощная штука в лесу: чугунное ядро сносит всё в радиусе тринадцати метров. Но ядер всего три — береги каждый выстрел.'
    },
    mortar: {
      name:'МИНОМЁТ M224', short:'МИНОМЁТ', rarity:'rare', type:'mortar',
      dmg:130, splash:115, radius:6.0, pellets:1, spread:0.012, rate:1.15, mag:1, reserve:8, reload:2.1,
      range:120, auto:false, recoil:0.3, shake:0.42, zoom:1.3, sfx:'mortar',
      projectile:'mortar', speed:38, gravity:14, tracer:0xffb15a, heavy:true,
      desc:'Ручной 60-мм миномёт: навесной огонь осколочными минами. Одна мина — и поляна стала тише.'
    },
    grenade: {
      name:'ГРАНАТЫ', short:'ГРАНАТЫ', rarity:'common', type:'throwable',
      dmg:150, radius:9.5, desc:'Осколочная граната с широким радиусом поражения.'
    },
    mine: {
      name:'МИНЫ КЛЕЙМОРА', short:'КЛЕЙМОР', rarity:'rare', type:'mine',
      dmg:190, radius:5.0, desc:'Направленная мина. Куры очень удивляются.'
    }
  };

  // tiered drop tables
  CI.WEAPON_DROPS = {
    common:['shotgun','double','gp25','mp40','grenade','mine'],
    rare:['shotgun','double','gp25','mp40','m1garand','mortar','minigun','dshk','rpg','grenade','mine'],
    epic:['m1garand','minigun','dshk','rpg','mortar','autolauncher','laser'],
    legendary:['autolauncher','laser','naval','rpg','mortar']
  };

  // ------------------------------------------------------------
  // state
  // ------------------------------------------------------------
  let playerState=null;
  const projectiles=[];
  const grenades=[];
  const mines=[];
  const tmpVec=new THREE.Vector3(), tmpVec2=new THREE.Vector3(), tmpVec3=new THREE.Vector3();
  const tmpQ=new THREE.Quaternion();

  C.init = function(){
    // nothing global; projectiles are created on demand
  };

  C.reset = function(){
    for(const p of projectiles) if(p.mesh) p.mesh.parent && p.mesh.parent.remove(p.mesh);
    for(const g of grenades) if(g.mesh) g.mesh.parent && g.mesh.parent.remove(g.mesh);
    for(const m of mines) if(m.mesh) m.mesh.parent && m.mesh.parent.remove(m.mesh);
    projectiles.length=0; grenades.length=0; mines.length=0;
    if(aimMarker) aimMarker.visible=false;
  };
  C.hideAimMarker = function(){ if(aimMarker) aimMarker.visible=false; };

  function state(){ return CI.game.player; }
  function wdef(id){ return CI.WEAPONS[id]; }
  // Toadstool mushroom buff (+15%) and workbench "strong hand" perk (+10%/rank).
  function playerDmgMul(){
    const g=CI.game;
    const mush=(g && g.player && g.player.mushDamage>0)?1.15:1;
    const perk=g && g.player && g.player.perks ? 1+0.1*(g.player.perks.dmg||0) : 1;
    return mush*perk;
  }
  function wstate(){
    const g=CI.game;
    return g.player.weapons[g.player.slot];
  }

  // ------------------------------------------------------------
  // ray helpers
  // ------------------------------------------------------------
  function raySphere(o,d,c,r){
    const ox=o.x-c.x, oy=o.y-c.y, oz=o.z-c.z;
    const b=ox*d.x+oy*d.y+oz*d.z;
    const cc=ox*ox+oy*oy+oz*oz-r*r;
    const disc=b*b-cc;
    if(disc<0) return -1;
    const sq=Math.sqrt(disc);
    let t=-b-sq;
    if(t<0) t=-b+sq;
    return t>0.0001?t:-1;
  }
  function colliderHeight(c){
    if(c.height!==undefined) return c.height;
    if(c.type==='tree') return 14;
    if(c.type==='giant_tree') return 25;
    if(c.type==='sigil') return 3.4;
    if(c.type==='stone') return 1.6;
    if(c.type==='log') return 1.0;
    return 1.2;
  }
  C.raycastWorld = function(o,d,maxDist=150){
    let best=maxDist, type='none', point=null, normal=null;
    // terrain (heightfield marching)
    {
      const step=1.1;
      let prevT=0.25;
      for(let t=0.8;t<maxDist;t+=step){
        const px=o.x+d.x*t, py=o.y+d.y*t, pz=o.z+d.z*t;
        const h=CI.World.height(px,pz);
        if(py<=h){
          let lo=prevT, hi=t;
          for(let k=0;k<7;k++){
            const mid=(lo+hi)*0.5;
            const my=o.y+d.y*mid;
            if(my<=CI.World.height(o.x+d.x*mid,o.z+d.z*mid)) hi=mid; else lo=mid;
          }
          if(hi<best){ best=hi; type='ground'; }
          break;
        }
        prevT=t;
      }
    }
    for(const c of CI.World.colliders){
      const ox=o.x-c.x, oz=o.z-c.z;
      const a=d.x*d.x+d.z*d.z;
      if(a<1e-6) continue;
      const b=2*(ox*d.x+oz*d.z);
      const cc=ox*ox+oz*oz-c.r*c.r;
      const disc=b*b-4*a*cc;
      if(disc<0) continue;
      const sq=Math.sqrt(disc);
      let t=(-b-sq)/(2*a);
      if(t<0.01) t=(-b+sq)/(2*a);
      if(t<0.01 || t>=best) continue;
      const hy=o.y+d.y*t;
      const baseY=c.baseY||0;
      if(hy<baseY || hy>baseY+colliderHeight(c)) continue;
      best=t; type=c.type;
    }
    if(best<maxDist){
      point=o.clone().addScaledVector(d,best);
      if(type==='ground') normal=new THREE.Vector3(0,1,0);
    }
    return {dist:best,type,point,normal};
  };

  C.segmentPointDistSq = function(a,b,p){
    const abx=b.x-a.x, aby=b.y-a.y, abz=b.z-a.z;
    const apx=p.x-a.x, apy=p.y-a.y, apz=p.z-a.z;
    const l2=abx*abx+aby*aby+abz*abz;
    let t = l2>0 ? (apx*abx+apy*aby+apz*abz)/l2 : 0;
    t=U.clamp(t,0,1);
    const dx=a.x+abx*t-p.x, dy=a.y+aby*t-p.y, dz=a.z+abz*t-p.z;
    return dx*dx+dy*dy+dz*dz;
  };

  // ------------------------------------------------------------
  // firing
  // ------------------------------------------------------------
  C.triggerDown = false;
  C.triggerPressed = false;

  C.update = function(dt){
    const g=CI.game, p=g.player;
    // weapon cooldown
    if(p.fireCooldown>0) p.fireCooldown-=dt;
    // reload
    if(p.reloadT>0){
      p.reloadT-=dt;
      if(p.reloadT<=0){ finishReload(); }
    }
    // heat
    const def=wdef(p.weapons[p.slot].id);
    if(def && def.heat){
      if(p.heatDelay>0) p.heatDelay-=dt;
      else p.heat=Math.max(0,p.heat-def.cool*dt);
      if(p.overheated && p.heat<28) p.overheated=false;
    }
    // spin-up
    if(def && def.spinup){
      if(C.triggerDown && !g.paused && !g.ended) p.spin=Math.min(1,p.spin+dt/def.spinup);
      else p.spin=Math.max(0,p.spin-dt*2.2);
    } else p.spin=0;

    if(C.triggerDown && !g.paused && !g.ended){
      if(p.weapons[p.slot]){
        const d=wdef(p.weapons[p.slot].id);
        if(d && (d.auto || C.triggerPressed)) C.tryFire(dt);
      }
    }
    // projectiles
    updateProjectiles(dt);
    updateGrenades(dt);
    updateMines(dt);
    updateAimMarker(dt);
  };

  // ------------------------------------------------------------
  // ballistic aim marker for mortar / VOG / naval cannon
  // ------------------------------------------------------------
  let aimMarker=null, aimMarkerFill=null;
  const AMtmp=new THREE.Vector3();
  function ensureAimMarker(){
    if(aimMarker) return;
    const g=new THREE.Group();
    const ringMat=new THREE.MeshBasicMaterial({color:0xffb15a,transparent:true,opacity:0.7,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,blending:THREE.AdditiveBlending});
    const ring=new THREE.Mesh(new THREE.RingGeometry(0.93,1,56),ringMat);
    ring.rotation.x=-Math.PI/2;
    const fillMat=new THREE.MeshBasicMaterial({color:0xffb15a,transparent:true,opacity:0.09,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
    const fill=new THREE.Mesh(new THREE.CircleGeometry(0.93,40),fillMat);
    fill.rotation.x=-Math.PI/2;
    g.add(fill); g.add(ring);
    const dotMat=new THREE.MeshBasicMaterial({color:0xffe2b0,transparent:true,opacity:0.8,depthWrite:false,toneMapped:false});
    const dot=new THREE.Mesh(new THREE.CircleGeometry(0.07,16),dotMat);
    dot.rotation.x=-Math.PI/2; dot.position.y=0.01; g.add(dot);
    g.visible=false; g.renderOrder=6;
    aimMarker=g; aimMarkerFill=fill; aimMarker.userData={ring,fill,dot,ringMat,fillMat,dotMat};
    CI.game.scene.add(g);
  }
  function updateAimMarker(dt){
    const g=CI.game, p=g.player;
    if(!g || g.state!=='playing' || !p || !p.weapons[p.slot]){
      if(aimMarker) aimMarker.visible=false;
      return;
    }
    const def=wdef(p.weapons[p.slot].id);
    if(!def || !def.projectile || !(def.gravity>0) || p.reloadT>0){
      if(aimMarker) aimMarker.visible=false;
      return;
    }
    ensureAimMarker();
    const cam=g.camera;
    const forward=new THREE.Vector3(); cam.getWorldDirection(forward);
    const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0)).normalize();
    const up=new THREE.Vector3().crossVectors(right,forward).normalize();
    const pos=cam.position.clone().addScaledVector(forward,0.7).addScaledVector(right,0.1).addScaledVector(up,-0.06);
    const vel=forward.clone().multiplyScalar(def.speed||35);
    const grav=def.gravity||0;
    const step=0.028;
    let hit=null;
    for(let i=0;i<220;i++){
      vel.y-=grav*step;
      pos.addScaledVector(vel,step);
      const gh=CI.World.height(pos.x,pos.z);
      if(pos.y<=gh+0.06){ pos.y=gh+0.06; hit=pos; break; }
      if(Math.hypot(pos.x-p.pos.x,pos.z-p.pos.z)>Math.max(def.range||120,160)) break;
    }
    if(!hit){ aimMarker.visible=false; return; }
    aimMarker.visible=true;
    const radius=Math.max(0.8,def.radius||1.2);
    aimMarker.position.copy(hit);
    aimMarker.scale.setScalar(radius);
    const pulse=0.5+0.5*Math.sin(g.time*5.5);
    const aiming=p.aiming;
    const ud=aimMarker.userData;
    ud.ringMat.opacity=aiming?0.65+0.25*pulse:0.35+0.15*pulse;
    ud.fillMat.opacity=aiming?0.08+0.05*pulse:0.04;
    ud.dotMat.opacity=aiming?0.9:0.5;
    const col=def.type==='mortar'?0xffb15a:(def.type==='gp25'?0xffc06a:0xff9a5a);
    ud.ringMat.color.setHex(col); ud.fillMat.color.setHex(col);
    aimMarker.position.y+=0.06;
    if(!aimMarker.parent) g.scene.add(aimMarker);
  }

  C.tryFire = function(dt){
    const g=CI.game, p=g.player;
    const ws=p.weapons[p.slot];
    if(!ws) return;
    const def=wdef(ws.id);
    if(!def) return;
    if(p.fireCooldown>0 || p.reloadT>0) return;
    if(def.heat){
      if(p.overheated) return;
      if(p.heat>=100){ p.overheated=true; p.heatDelay=1.1; CI.Audio.sfx('empty'); return; }
    } else {
      if(ws.mag<=0){
        if(ws.reserve>0) C.startReload();
        else { if(!p.dryClick || p.fireCooldown<=0){ CI.Audio.sfx('empty'); p.dryClick=true; p.fireCooldown=0.3; } }
        return;
      }
    }
    if(def.spinup && p.spin<0.93) return;

    // consume
    if(def.heat){
      p.heat=Math.min(100,p.heat+def.heatPerShot);
      p.heatDelay=0.35;
      if(p.heat>=100){ p.overheated=true; p.heatDelay=1.4; }
    } else {
      ws.mag--;
    }
    p.fireCooldown=def.rate;
    p.shots++;
    p.lastShotTime=g.time;

    const cam=g.camera;
    const origin=cam.position.clone();
    const forward=new THREE.Vector3(); cam.getWorldDirection(forward);
    const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0)).normalize();
    const up=new THREE.Vector3().crossVectors(right,forward).normalize();
    const spread=def.spread*(g.player.aiming?0.42:1);

    if(def.projectile){
      const from=origin.clone().addScaledVector(forward,0.55).addScaledVector(right,0.16).addScaledVector(up,-0.08);
      spawnPlayerProjectile(def,from,forward,right,up,spread);
    } else {
      // hitscan (shotguns many pellets)
      let anyHit=false;
      const pellets=def.pellets||1;
      for(let i=0;i<pellets;i++){
        const dir=applySpread(forward,right,up,spread);
        const hit=fireHitscan(origin,dir,def,g);
        if(hit) anyHit=true;
      }
      if(anyHit) p.hits++;
    }

    // recoil / shake / audio
    const rec=def.recoil*(g.player.aiming?0.65:1);
    g.addRecoil(rec*(0.7+Math.random()*0.6), (Math.random()-0.5)*rec*0.9, def.shake);
    CI.Audio.sfx(def.sfx,{gain:def.type==='naval'?1.2:0.85});
    g.onPlayerShot(def);
    if(def.type!=='minigun' && def.type!=='laser' && def.type!=='naval' && def.type!=='gp25' && def.type!=='mortar') {
      const shellPos=origin.clone().addScaledVector(right,0.22).addScaledVector(up,-0.1).addScaledVector(forward,0.2);
      CI.Effects.shell(shellPos,right.clone().multiplyScalar(-0.3).add(new THREE.Vector3(0,0.2,0)));
    }
    // empty auto reload
    if(!def.heat && ws.mag<=0 && ws.reserve>0){
      setTimeout(()=>{ if(CI.game && CI.game.state==='playing') C.startReload(); },120);
    }
  };

  function applySpread(forward,right,up,spread){
    if(spread<=0.0001) return forward.clone();
    const a=Math.random()*Math.PI*2;
    const r=Math.sqrt(Math.random())*Math.tan(spread);
    const d=forward.clone().addScaledVector(right,Math.cos(a)*r).addScaledVector(up,Math.sin(a)*r);
    return d.normalize();
  }

  function fireHitscan(origin,dir,def,g){
    const maxDist=def.range||100;
    // world obstruction
    const wr=C.raycastWorld(origin,dir,maxDist);
    let limit=wr.dist;
    let hitEnemy=null, hitHead=false, hitDist=limit, hitSigil=null, hitShield=false;
    // enemies
    for(const e of g.enemies){
      if(!e.alive) continue;
      const h=e.rayHit ? e.rayHit(origin,dir,limit) : null;
      if(h && h.dist<hitDist && h.dist<limit){
        hitDist=h.dist; hitEnemy=e; hitHead=h.head;
      }
    }
    // sigils
    for(const s of CI.World.sigils){
      if(s.destroyed) continue;
      const c=new THREE.Vector3(s.x,(s.y||0)+1.6,s.z);
      const rad=s.shielded?3.1:1.35;
      const t=raySphere(origin,dir,c,rad);
      if(t>0 && t<hitDist && t<limit){ hitDist=t; hitSigil=s; hitShield=s.shielded; hitEnemy=null; }
    }
    const end=origin.clone().addScaledVector(dir,Math.min(hitDist,maxDist));
    if(hitSigil){
      if(hitShield){
        const p=origin.clone().addScaledVector(dir,hitDist);
        CI.Effects.sparks(p,6,0xff9a5a,2,0.3,-6,0.08);
        CI.Audio.sfx('hit',{pos:p,gain:0.6});
        g.notify('ПЕЧАТЬ ЗАЩИЩЕНА — УБЕЙТЕ СТРАЖА', true);
      } else {
        g.damageSigil(hitSigil, def.dmg*playerDmgMul());
        const p=origin.clone().addScaledVector(dir,hitDist);
        CI.Effects.sparks(p,8,0xff8a3c,3,0.4,-8,0.1);
        CI.Effects.dust(p,2,0.2);
        CI.Audio.sfx('sigil_hit',{pos:p,gain:0.6});
      }
      g.addDamageNumber(end, Math.round(def.dmg*playerDmgMul()), false, false, true);
      CI.Effects.tracer(origin.clone().addScaledVector(dir,0.4),end,def.tracer||0xffd18a,0.022,0.06);
      return true;
    }
    if(hitEnemy){
      let dmg=def.dmg*playerDmgMul();
      if(def.falloff){
        const t=U.clamp(hitDist/(maxDist*0.8),0,1);
        dmg*=U.lerp(1,0.35,t*t);
      }
      if(hitHead) dmg*=def.head;
      const dmgRounded=Math.round(dmg);
      const p=origin.clone().addScaledVector(dir,hitDist);
      const headPos=hitEnemy.getHeadWorld?hitEnemy.getHeadWorld():p;
      g.addDamageNumber(hitHead?headPos:p, dmgRounded, hitHead, false, false);
      hitEnemy.damage(dmgRounded,{headshot:hitHead,source:'player',weapon:def.type,point:p,dir});
      if(g.stats) g.stats.damageDealt+=dmgRounded;
      g.hitFeedback(hitHead);
      CI.Audio.sfx(hitHead?'headshot':'hitmarker',{pos:p,gain:0.55});
      CI.Effects.tracer(origin.clone().addScaledVector(dir,0.4),p,def.tracer||0xffd18a,0.022,0.055);
      if(def.type==='laser'){
        CI.Effects.tracer(origin.clone().addScaledVector(dir,0.35),p,0x6fffe2,0.075,0.1);
        CI.Effects.sparks(p,4,0x6fffe2,2,0.25,-4,0.08);
      }
      if(def.pierce){
        // limited pierce: find additional targets along the ray after this one
        let pierce=def.pierce-1;
        let lastT=hitDist;
        while(pierce>0){
          let next=null,nextT=limit;
          for(const e2 of g.enemies){
            if(!e2.alive || e2===hitEnemy) continue;
            const h2=e2.rayHit?e2.rayHit(origin,dir,limit):null;
            if(h2 && h2.dist>lastT+0.15 && h2.dist<nextT){ next=e2; nextT=h2.dist; }
          }
          if(!next) break;
          let d2=def.dmg*playerDmgMul()*(def.falloff?0.7:0.75);
          const p2=origin.clone().addScaledVector(dir,nextT);
          next.damage(Math.round(d2),{headshot:false,source:'player',weapon:def.type,point:p2,dir});
          if(g.stats) g.stats.damageDealt+=Math.round(d2);
          CI.Effects.tracer(origin.clone().addScaledVector(dir,0.35),p2,def.tracer||0xffd18a,0.03,0.05);
          lastT=nextT; pierce--;
        }
      }
      return true;
    }
    if(wr.point){
      CI.Effects.impact(wr.point,wr.normal,wr.type==='ground'?0x8b7454:0x7a6a55);
      CI.Effects.tracer(origin.clone().addScaledVector(dir,0.4),end,def.tracer||0xffd18a,0.018,0.05);
      if(wr.type==='ground') CI.Effects.dust(wr.point,2,0.2);
    }
    return false;
  }

  // ------------------------------------------------------------
  // reload
  // ------------------------------------------------------------
  C.startReload = function(){
    const g=CI.game, p=g.player;
    const ws=p.weapons[p.slot];
    if(!ws) return;
    const def=wdef(ws.id);
    if(!def || def.heat || p.reloadT>0) return;
    if(ws.mag>=def.mag) return;
    if(ws.reserve<=0 && ws.reserve!==Infinity) return;
    const reloadMul=Math.max(0.6,1-0.12*((p.perks&&p.perks.reload)||0));
    p.reloadT=def.reload*reloadMul;
    p.reloadTotal=def.reload*reloadMul;
    CI.Audio.sfx('reload');
    g.onReloadStart(def);
  };
  function finishReload(){
    const g=CI.game, p=g.player;
    const ws=p.weapons[p.slot];
    if(!ws) return;
    const def=wdef(ws.id);
    if(!def || def.heat) return;
    let need=def.mag-ws.mag;
    if(ws.reserve===Infinity){
      ws.mag=def.mag;
    } else {
      const take=Math.min(need,ws.reserve);
      ws.mag+=take; ws.reserve-=take;
    }
    p.reloadT=0;
    g.onReloadEnd(def);
  }

  // ------------------------------------------------------------
  // throwables
  // ------------------------------------------------------------
  C.throwGrenade = function(){
    const g=CI.game, p=g.player;
    if(p.grenades<=0) return;
    if(p.throwCooldown>0) return;
    p.grenades--; p.throwCooldown=0.8;
    const cam=g.camera;
    const forward=new THREE.Vector3(); cam.getWorldDirection(forward);
    const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0)).normalize();
    const from=cam.position.clone().addScaledVector(forward,0.4).addScaledVector(right,0.18).addScaledVector(new THREE.Vector3(0,1,0),-0.15);
    const mesh=buildGrenadeMesh();
    mesh.position.copy(from); g.scene.add(mesh);
    const gr={
      mesh, pos:from.clone(),
      vel:forward.clone().multiplyScalar(13).add(new THREE.Vector3(0,4.6,0)).addScaledVector(right,1.2),
      fuse:2.35, spin:new THREE.Vector3(Math.random()*8,Math.random()*8,Math.random()*8)
    };
    grenades.push(gr);
    CI.Audio.sfx('grenade_throw');
    g.onGrenadeThrown();
  };

  // Enemy egg-mine dropped by the miner hen: a small egg-shaped bomb that
  // arms after a moment and detonates when the player gets close.
  C.spawnEnemyMine = function(pos){
    const g=CI.game;
    if(!g || !g.scene) return;
    const mesh=new THREE.Group();
    const eggMat=CI.Models.mat(0xe8dcc6,{roughness:0.62});
    const egg=new THREE.Mesh(new THREE.SphereGeometry(0.17,10,8),eggMat);
    egg.scale.set(1,1.3,1); egg.position.y=0.2; mesh.add(egg);
    for(let i=0;i<5;i++){
      const a=i/5*Math.PI*2;
      const spot=new THREE.Mesh(new THREE.SphereGeometry(0.032,6,4),CI.Models.mat(0x7a5a3a,{roughness:0.8}));
      spot.position.set(Math.cos(a)*0.125,0.22+(i%2)*0.06,Math.sin(a)*0.125);
      mesh.add(spot);
    }
    const light=CI.Models.glowSprite(0xff3a1a,0.55,0.85); light.position.y=0.28; mesh.add(light);
    const y=CI.World.height(pos.x,pos.z)+0.01;
    mesh.position.set(pos.x,y,pos.z);
    g.scene.add(mesh);
    mines.push({mesh,pos:new THREE.Vector3(pos.x,y,pos.z),dir:new THREE.Vector3(0,0,1),enemy:true,armed:1.5,life:32,triggered:false,light});
  };

  C.placeMine = function(){
    const g=CI.game, p=g.player;
    if(p.mines<=0) return;
    if(p.mineCooldown>0) return;
    p.mines--; p.mineCooldown=0.7;
    const yaw=p.yaw;
    const dir=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
    const pos=p.pos.clone().addScaledVector(dir,1.6);
    pos.y=CI.World.height(pos.x,pos.z)+0.02;
    // don't place inside a tree
    const hit=CI.World.resolveCollision(pos,0.2);
    const mesh=buildMineMesh();
    mesh.position.copy(pos); mesh.rotation.y=yaw;
    g.scene.add(mesh);
    const mine={mesh,pos:pos.clone(),dir:dir.clone(),armed:0.75,life:16,triggered:false};
    mines.push(mine);
    CI.Audio.sfx('mine_place');
    g.onMinePlaced();
  };

  function buildGrenadeMesh(){
    const g=new THREE.Group();
    const body=new THREE.Mesh(new THREE.SphereGeometry(0.09,8,6),CI.Models.mat(0x46552f,{roughness:0.85}));
    body.scale.set(1,1.25,1); g.add(body);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.045,0.06,6),CI.Models.M.steel); cap.position.y=0.11; g.add(cap);
    const led=new THREE.Mesh(new THREE.SphereGeometry(0.018,5,4),CI.Models.basic(0xff3a2a)); led.position.set(0,0.13,0.04); g.add(led);
    return g;
  }
  function buildMineMesh(){
    const g=new THREE.Group();
    const body=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.25,0.1,10),CI.Models.mat(0x3f4a2e,{roughness:0.9}));
    body.position.y=0.05; g.add(body);
    const face=new THREE.Mesh(new THREE.BoxGeometry(0.36,0.02,0.12),CI.Models.M.steel); face.position.set(0,0.13,-0.06); g.add(face);
    const led=new THREE.Mesh(new THREE.SphereGeometry(0.025,5,4),CI.Models.basic(0xff3a2a)); led.position.set(0,0.14,0.09); g.add(led);
    const lasMat=new THREE.LineBasicMaterial({color:0xff4a3a,transparent:true,opacity:0.6});
    const pts=[];
    for(const dx of [-0.14,0,0.14]){
      pts.push(dx,0.14,-0.12, dx*2.2,0.14,-3.2);
    }
    const lg=new THREE.BufferGeometry();
    lg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    const lasers=new THREE.LineSegments(lg,lasMat); g.add(lasers);
    g.userData.lasers=lasers;
    return g;
  }

  // ------------------------------------------------------------
  // player projectiles
  // ------------------------------------------------------------
  function buildVogMesh(){
    // 40mm VOG-25: olive-drab body, rounded ogive nose (+Z = flight
    // direction, matching Object3D.lookAt), brass driving band.
    const g=new THREE.Group();
    const olive=new THREE.MeshStandardMaterial({color:0x55603a,roughness:0.62,metalness:0.18});
    const steel=new THREE.MeshStandardMaterial({color:0x9a9f88,roughness:0.4,metalness:0.55});
    const brass=CI.Models.M.brass;
    const body=new THREE.Mesh(new THREE.CylinderGeometry(0.036,0.036,0.12,10),olive);
    body.rotation.x=Math.PI/2; g.add(body);
    const nose=new THREE.Mesh(new THREE.SphereGeometry(0.036,10,7,0,Math.PI*2,0,Math.PI*0.42),steel);
    nose.rotation.x=Math.PI/2; nose.position.z=0.055; nose.scale.set(1,1.35,1); g.add(nose);
    const band=new THREE.Mesh(new THREE.CylinderGeometry(0.0375,0.0375,0.022,10),brass);
    band.rotation.x=Math.PI/2; band.position.z=-0.045; g.add(band);
    const tail=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.034,0.03,10),steel);
    tail.rotation.x=Math.PI/2; tail.position.z=-0.072; g.add(tail);
    return g;
  }
  // Finned mortar shell used by both the player's M224 and the birds' plasma
  // mortars. +Z is the flight direction (Object3D.lookAt convention).
  function buildMortarShellMesh(size, plasma=true){
    const r=size*0.62;
    const g=new THREE.Group();
    const shellMat=CI.Models.mat(plasma?0x3c4531:0x4a5238,{roughness:0.55,metalness:0.35});
    const finMat=CI.Models.M.darkSteel;
    const body=new THREE.Mesh(new THREE.CylinderGeometry(r*0.74,r,r*3.4,10),shellMat);
    body.rotation.x=Math.PI/2; g.add(body);
    const noseMat=plasma
      ?CI.Models.mat(0x7a52b8,{roughness:0.4,metalness:0.2,emissive:0x6a34c8,emissiveIntensity:1.2})
      :CI.Models.mat(0x9a8a5a,{roughness:0.45,metalness:0.4,emissive:0x4a3a1a,emissiveIntensity:0.35});
    const nose=new THREE.Mesh(new THREE.SphereGeometry(r*0.74,10,7,0,Math.PI*2,0,Math.PI*0.5),noseMat);
    nose.rotation.x=Math.PI/2; nose.position.z=r*1.7; nose.scale.set(1,1.7,1); g.add(nose);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+Math.PI/4;
      const fin=new THREE.Mesh(new THREE.BoxGeometry(r*0.16,r*1.35,r*1.7),finMat);
      fin.position.set(Math.cos(a)*r*1.05,Math.sin(a)*r*1.05,-r*1.55);
      fin.rotation.z=a;
      g.add(fin);
    }
    const gc=plasma?0xc48bff:0xffb060;
    const glow=CI.Models.glowSprite(gc,0.6,0.65); glow.position.z=-r*2.3; g.add(glow);
    const tipGlow=CI.Models.glowSprite(gc,0.34,0.8); tipGlow.position.z=r*2.3; g.add(tipGlow);
    return g;
  }
  function spawnPlayerProjectile(def,from,forward,right,up,spread){
    const dir=applySpread(forward,right,up,spread);
    const mesh=new THREE.Group();
    const coreMat=CI.Models.basic(def.projectile==='shell'?0xff5a2a:0xff8a4a);
    const shellMat=CI.Models.M.darkSteel;
    if(def.projectile==='shell'){
      const b=new THREE.Mesh(new THREE.SphereGeometry(0.13,8,6),shellMat); mesh.add(b);
      const glow=CI.Models.glowSprite(0xff5a3a,0.45,0.85); glow.position.z=-0.16; mesh.add(glow);
    } else if(def.projectile==='vog'){
      mesh.add(buildVogMesh());
      const glow=CI.Models.glowSprite(0xffb060,0.36,0.5); glow.position.z=-0.12; mesh.add(glow);
    } else if(def.projectile==='mortar'){
      mesh.add(buildMortarShellMesh(0.18,false));
    } else {
      // auto-rocket: body + brass nose pointing along +Z (flight direction)
      const b=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.07,0.42,7),shellMat); b.rotation.x=Math.PI/2; mesh.add(b);
      const head=new THREE.Mesh(new THREE.ConeGeometry(0.07,0.16,7),CI.Models.M.brass); head.position.z=0.29; head.rotation.x=Math.PI/2; mesh.add(head);
      const glow=CI.Models.glowSprite(0xff7a3a,0.5,0.75); glow.position.z=-0.28; mesh.add(glow);
    }
    mesh.position.copy(from);
    mesh.lookAt(from.clone().add(dir));
    CI.game.scene.add(mesh);
    const dmul=playerDmgMul();
    const proj={
      owner:'player', kind:def.projectile, mesh, pos:from.clone(),
      prev:from.clone(), vel:dir.clone().multiplyScalar(def.speed||35),
      gravity:def.gravity||0, damage:def.dmg*dmul, splash:(def.splash||0)*dmul, radius:def.radius||0,
      life:4, trail:0, weaponId:CI.game.player.weapons[CI.game.player.slot].id, def
    };
    projectiles.push(proj);
  }

  // ------------------------------------------------------------
  // enemy projectiles
  // ------------------------------------------------------------
  C.spawnEnemyProjectile = function(kind, from, dir, opts={}){
    const g=CI.game;
    // Projectile sizes stay close to the real thing: a bullet is a few
    // centimetres, a VOG or egg is ~8-9 cm, a rocket ~30 cm long. The old
    // glowing balls were 2-4x larger than the guns that fired them.
    let color=opts.color||0xff4a2a, speed=opts.speed||32, size=opts.size||0.055;
    if(kind==='laser'){ color=opts.color||0xff4a3a; speed=opts.speed||46; size=0.14; }
    else if(kind==='egg'){ color=0xf0e8d4; speed=opts.speed||22; size=0.085; }
    else if(kind==='plasma'){ color=0xc48bff; speed=opts.speed||20; size=0.13; }
    else if(kind==='rocket'){ color=0xff7a40; speed=opts.speed||24; size=0.11; }
    else if(kind==='shell'){ color=0xffa04a; speed=opts.speed||26; size=0.11; }
    else if(kind==='vog'){ color=0xffb060; speed=opts.speed||27; size=0.085; }
    else if(kind==='feather'){ color=0xd8cdb5; speed=opts.speed||30; size=0.09; }

    const mesh=new THREE.Group();
    if(kind==='vog'){
      const v=buildVogMesh(); v.scale.setScalar(1.1); mesh.add(v);
      const glow=CI.Models.glowSprite(color,0.3,0.5); glow.position.z=-0.1; mesh.add(glow);
    } else if(kind==='laser'){
      const mat=CI.Models.basic(color,{transparent:true,opacity:0.95});
      const b=new THREE.Mesh(new THREE.CylinderGeometry(size*0.3,size*0.3,1.4,5),mat);
      b.rotation.x=Math.PI/2; mesh.add(b);
      const glow=CI.Models.glowSprite(color,0.7,0.9); glow.position.z=-0.5; mesh.add(glow);
    } else if(kind==='plasma'){
      // mortar shell: finned dark body, glowing plasma nose, +Z = flight path
      mesh.add(buildMortarShellMesh(size,true));
    } else if(kind==='shell'){
      // ship cannonball: heavy dark iron sphere with a fiery trail
      const b=new THREE.Mesh(new THREE.SphereGeometry(size*1.9,10,8),CI.Models.M.darkSteel); mesh.add(b);
      const glow=CI.Models.glowSprite(color,0.42,0.6); glow.position.z=-size*2.5; mesh.add(glow);
    } else if(kind==='rocket'){
      const b=new THREE.Mesh(new THREE.CylinderGeometry(size*0.5,size*0.62,0.32,6),CI.Models.M.darkSteel); b.rotation.x=Math.PI/2; mesh.add(b);
      const h=new THREE.Mesh(new THREE.ConeGeometry(size*0.55,0.14,6),CI.Models.M.brass); h.position.z=0.23; h.rotation.x=Math.PI/2; mesh.add(h);
      const glow=CI.Models.glowSprite(color,0.42,0.65); glow.position.z=-0.2; mesh.add(glow);
    } else if(kind==='egg'){
      const b=new THREE.Mesh(new THREE.SphereGeometry(size,7,5),CI.Models.mat(0xf2ead7,{roughness:0.7}));
      b.scale.set(1,1.25,1); mesh.add(b);
    } else if(kind==='feather'){
      const b=new THREE.Mesh(new THREE.PlaneGeometry(0.1,0.28),new THREE.MeshBasicMaterial({map:CI.TEX.feather,transparent:true,alphaTest:0.2,side:THREE.DoubleSide,color}));
      mesh.add(b);
    } else {
      // bullet / shell: brass case + steel tip pointing along the flight path
      const mats=CI.Models.M;
      const body=new THREE.Mesh(new THREE.CylinderGeometry(size*0.62,size*0.62,size*2.4,6),mats.brass||mats.darkSteel);
      body.rotation.x=Math.PI/2; mesh.add(body);
      const tip=new THREE.Mesh(new THREE.ConeGeometry(size*0.62,size*1.5,6),mats.darkSteel);
      tip.rotation.x=Math.PI/2; tip.position.z=size*1.2+size*0.72; mesh.add(tip);
      const glow=CI.Models.glowSprite(color,0.26,0.5); glow.position.z=-size*1.6; mesh.add(glow);
    }
    mesh.position.copy(from);
    mesh.lookAt(from.clone().add(dir));
    g.scene.add(mesh);
    const proj={
      owner:'enemy', kind, mesh, pos:from.clone(), prev:from.clone(),
      vel:dir.clone().multiplyScalar(speed),
      gravity:opts.gravity!==undefined?opts.gravity:(kind==='egg'?9.5:(kind==='vog'?9:(kind==='plasma'?1.5:(kind==='shell'?8:0)))),
      damage:opts.damage||8, splash:opts.splash||0, radius:opts.radius||0,
      life:opts.life||5, trail:0, color, size, source:opts.source||null
    };
    projectiles.push(proj);
  };

  // ------------------------------------------------------------
  // update projectiles
  // ------------------------------------------------------------
  function updateProjectiles(dt){
    const g=CI.game;
    for(let i=projectiles.length-1;i>=0;i--){
      const p=projectiles[i];
      p.life-=dt;
      if(p.life<=0){ removeProjectile(i); continue; }
      p.prev.copy(p.pos);
      p.vel.y-=p.gravity*dt;
      p.pos.addScaledVector(p.vel,dt);
      if(p.mesh){ p.mesh.position.copy(p.pos); }
      if(p.gravity>=0 && p.kind!=='laser'){
        if(p.kind==='rocket' || p.kind==='rocket_heavy' || p.kind==='shell' || p.kind==='plasma' || p.kind==='rocket_enemy' || p.kind==='vog' || p.kind==='mortar'){
          p.mesh && p.mesh.lookAt(p.pos.clone().add(p.vel));
        }
      }
      // trail
      p.trail-=dt;
      if(p.trail<=0 && (p.kind==='rocket'||p.kind==='rocket_heavy'||p.kind==='shell')){
        p.trail=0.045;
        CI.Effects.smoke(p.pos,1,0.25,0x8f8d84,0.8,0.3);
      } else if(p.trail<=0 && p.kind==='vog'){
        p.trail=0.07;
        CI.Effects.smoke(p.pos,1,0.16,0x9a9a8c,0.55,0.22);
      } else if(p.trail<=0 && p.kind==='plasma'){
        p.trail=0.055;
        CI.Effects.smoke(p.pos,1,0.17,0x6f6482,0.55,0.24);
      } else if(p.trail<=0 && p.kind==='mortar'){
        p.trail=0.05;
        CI.Effects.smoke(p.pos,1,0.2,0x8f8a80,0.6,0.28);
      }
      // falling mortar shell: whistle starts once the shell begins descending
      if(((p.kind==='plasma' && p.owner==='enemy') || p.kind==='mortar') && !p.whistled && p.vel.y<0.5){
        p.whistled=true;
        CI.Audio.sfx('shell_whistle',{pos:{x:p.pos.x,y:p.pos.y,z:p.pos.z},gain:p.owner==='player'?0.55:0.85});
      }
      // collisions
      if(p.owner==='player'){
        let hit=false;
        for(const e of g.enemies){
          if(!e.alive) continue;
          const d2=C.segmentPointDistSq(p.prev,p.pos,e.center);
          if(d2 < (e.radiusBody+0.22)*(e.radiusBody+0.22)){
            C.explode(p.pos.clone(), p.radius||2, p.damage, {source:'player', chain:0, projectile:true});
            hit=true; break;
          }
        }
        if(!hit){
          for(const s of CI.World.sigils){
            if(s.destroyed) continue;
            const c=new THREE.Vector3(s.x,(s.y||0)+1.6,s.z);
            const d2=C.segmentPointDistSq(p.prev,p.pos,c);
            if(d2<(s.shielded?3.2:1.6)*(s.shielded?3.2:1.6)){
              if(s.shielded){ CI.Effects.sparks(p.pos,8,0xff9a5a,2,0.3,-6,0.08); }
              else { C.explode(p.pos.clone(), p.radius||3, p.damage, {source:'player', chain:0, projectile:true}); }
              hit=true; break;
            }
          }
        }
        if(!hit){
          const wr=C.raycastWorld(p.prev,p.vel.clone().normalize(),p.prev.distanceTo(p.pos)+0.2);
          if(wr.dist<p.prev.distanceTo(p.pos)+0.1){
            C.explode(wr.point||p.pos, p.radius||2, p.damage, {source:'player', chain:0, projectile:true});
            hit=true;
          }
        }
        if(p.pos.y<=CI.World.height(p.pos.x,p.pos.z)+0.05 && !hit){
          const gp=p.pos.clone(); gp.y=CI.World.height(gp.x,gp.z)+0.05;
          C.explode(gp,p.radius||2,p.damage,{source:'player',chain:0,projectile:true});
          hit=true;
        }
        if(hit){ removeProjectile(i); }
      } else {
        // enemy projectile vs player
        const hitPlayer=playerSphereHit(p.prev,p.pos,0.38);
        if(hitPlayer){
          if(p.splash){
            C.explode(p.pos.clone(),p.radius||3,p.damage,{source:'enemy',chain:0,projectile:true});
          } else {
            g.damagePlayer(p.damage,{source:'projectile',pos:p.pos.clone()});
            CI.Effects.blood(p.pos,new THREE.Vector3(),5);
            CI.Effects.sparks(p.pos,4,p.color||0xff6a3a,2,0.25,-4,0.06);
          }
          removeProjectile(i); continue;
        }
        // world
        const dist=p.prev.distanceTo(p.pos)+0.2;
        const wr=C.raycastWorld(p.prev,p.vel.clone().normalize(),dist);
        if(wr.dist<dist){
          const pt=wr.point||p.pos;
          if(p.splash) C.explode(pt,p.radius||3,p.damage,{source:'enemy',chain:0,projectile:true});
          else { CI.Effects.impact(pt,wr.normal,p.color||0xff7a4a); }
          removeProjectile(i); continue;
        }
        if(p.pos.y<=CI.World.height(p.pos.x,p.pos.z)+0.03){
          const gp=p.pos.clone(); gp.y=CI.World.height(gp.x,gp.z)+0.04;
          if(p.splash) C.explode(gp,p.radius||3,p.damage,{source:'enemy',chain:0,projectile:true});
          else CI.Effects.dust(gp,3,0.3);
          removeProjectile(i); continue;
        }
      }
    }
  }
  function removeProjectile(i){
    const p=projectiles[i];
    if(p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh);
    projectiles.splice(i,1);
  }

  function playerSphereHit(a,b,radius){
    const p=CI.game.player;
    const center=tmpVec.set(p.pos.x,p.pos.y+0.8,p.pos.z);
    const d2=C.segmentPointDistSq(a,b,center);
    if(d2<radius*radius) return true;
    // head
    const head=tmpVec2.set(p.pos.x,p.pos.y+1.45,p.pos.z);
    const d3=C.segmentPointDistSq(a,b,head);
    return d3<radius*radius*0.7;
  }

  // ------------------------------------------------------------
  // grenades
  // ------------------------------------------------------------
  function updateGrenades(dt){
    const g=CI.game;
    for(let i=grenades.length-1;i>=0;i--){
      const gr=grenades[i];
      gr.fuse-=dt;
      gr.vel.y-=14*dt;
      const prev=gr.pos.clone();
      gr.pos.addScaledVector(gr.vel,dt);
      const gh=CI.World.height(gr.pos.x,gr.pos.z);
      if(gr.pos.y<gh+0.1){
        gr.pos.y=gh+0.1;
        if(gr.vel.y<0) gr.vel.y*=-0.42;
        gr.vel.x*=0.7; gr.vel.z*=0.7;
      }
      // tree bounce
      for(const c of CI.World.colliders){
        if(c.type==='tree'||c.type==='giant_tree'){
          const dx=gr.pos.x-c.x, dz=gr.pos.z-c.z;
          const d=Math.hypot(dx,dz);
          if(d<c.r+0.1 && d>0.01){ gr.pos.x=c.x+dx/d*(c.r+0.1); gr.pos.z=c.z+dz/d*(c.r+0.1); gr.vel.x*=-0.4; gr.vel.z*=-0.4; }
        }
      }
      gr.mesh.position.copy(gr.pos);
      gr.mesh.rotation.x+=gr.spin.x*dt; gr.mesh.rotation.y+=gr.spin.y*dt; gr.mesh.rotation.z+=gr.spin.z*dt;
      if(gr.fuse<=0){
        C.explode(gr.pos.clone(),CI.WEAPONS.grenade.radius,CI.WEAPONS.grenade.dmg,{source:'player',chain:0,grenade:true});
        g.scene.remove(gr.mesh); grenades.splice(i,1);
      }
    }
  }

  // ------------------------------------------------------------
  // mines
  // ------------------------------------------------------------
  function updateMines(dt){
    const g=CI.game;
    for(let i=mines.length-1;i>=0;i--){
      const m=mines[i];
      m.armed-=dt; m.life-=dt;
      if(m.enemy){
        if(m.light){
          const on=Math.sin(g.time*(m.armed>0?9:17))>0.2;
          m.light.material.opacity=on?0.9:0.25;
        }
        if(m.life<=0){
          g.scene.remove(m.mesh); mines.splice(i,1); continue;
        }
        if(m.armed>0) continue;
        const dm=Math.hypot(g.player.pos.x-m.pos.x,g.player.pos.z-m.pos.z);
        if(dm<2.35){
          C.explode(m.pos.clone().add(new THREE.Vector3(0,0.4,0)),4.2,24,{source:'enemy',chain:0});
          g.scene.remove(m.mesh); mines.splice(i,1);
        }
        continue;
      }
      if(m.mesh.userData.lasers) m.mesh.userData.lasers.material.opacity = (0.25+0.45*Math.abs(Math.sin(g.time*5)))*(m.armed<=0?1:0.4);
      if(m.life<=0){ g.scene.remove(m.mesh); mines.splice(i,1); continue; }
      if(m.armed>0) continue;
      let boom=false;
      for(const e of g.enemies){
        if(!e.alive) continue;
        const dx=e.pos.x-m.pos.x, dz=e.pos.z-m.pos.z;
        const dist=Math.hypot(dx,dz);
        if(dist<4.2 && dist>0.01){
          const dot=(dx*m.dir.x+dz*m.dir.z)/dist;
          if(dot>0.15){ boom=true; break; }
        }
      }
      if(boom){
        C.explode(m.pos.clone().add(new THREE.Vector3(0,0.5,0)),CI.WEAPONS.mine.radius,CI.WEAPONS.mine.dmg,{source:'player',chain:0});
        g.scene.remove(m.mesh); mines.splice(i,1);
      }
    }
  }

  // ------------------------------------------------------------
  // explosions & damage
  // ------------------------------------------------------------
  C.explode = function(pos, radius, damage, opts={}){
    const g=CI.game;
    if(!g) return;
    const scale=U.clamp(radius/4.5,0.55,2.4);
    CI.Effects.explosion(pos,scale,0xff8a3a,{epic:!!opts.grenade});
    // keep ground effects on the terrain surface
    if(pos.y<CI.World.height(pos.x,pos.z)+0.05) pos.y=CI.World.height(pos.x,pos.z)+0.05;
    // enemies
    for(const e of g.enemies){
      if(!e.alive) continue;
      const d=Math.hypot(e.pos.x-pos.x,(e.pos.y+0.5)-pos.y,e.pos.z-pos.z);
      if(d<radius){
        const falloff=1-Math.pow(d/radius,1.4)*0.75;
        const dmg=Math.round(damage*falloff);
        e.damage(dmg,{source:opts.source||'player',explosion:true,point:pos.clone(),chain:(opts.chain||0)+1});
        if(g.stats && (opts.source||'player')==='player') g.stats.damageDealt+=dmg;
      }
    }
    // sigils
    for(const s of CI.World.sigils){
      if(s.destroyed) continue;
      const d=Math.hypot(s.x-pos.x,s.z-pos.z);
      if(d<radius+1.2 && !s.shielded){
        g.damageSigil(s, Math.round(damage*(1-d/(radius+1.2))*0.8));
      }
    }
    // player
    const p=g.player;
    const pd=Math.hypot(p.pos.x-pos.x,p.pos.y+0.8-pos.y,p.pos.z-pos.z);
    if(pd<radius && opts.source!=='player'){
      const dmg=Math.round(damage*(1-pd/radius)*0.7);
      g.damagePlayer(dmg,{source:'explosion',pos:pos.clone()});
    } else if(pd<radius && opts.source==='player'){
      const dmg=Math.round(damage*(1-pd/radius)*0.18);
      if(dmg>0) g.damagePlayer(dmg,{source:'self',pos:pos.clone()});
    }
  };

  C.spawnEnemyProjectile = C.spawnEnemyProjectile;

  // expose for other systems
  C.getProjectiles = () => projectiles;
  C.getGrenades = () => grenades;
  C.getMines = () => mines;
  C.weaponDef = wdef;
})();
