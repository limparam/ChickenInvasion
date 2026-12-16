/* ============================================================
   CHICKEN INVASION — main game
   ============================================================ */
(function(){
  const CI = window.CI = window.CI || {};
  const U = CI.Utils;

  const game = CI.game = {};
  let scene, camera, renderer, viewScene, viewCamera;
  let canvas;
  let last=0, menuTime=0;
  let pickups=[];
  let mushTimer=10;
  let interactTarget=null;
  let viewRoot=null, viewFlash=null, viewLight=null, viewCache={}, currentView=null, currentViewId=null;
  let menuCamPos=new THREE.Vector3();
  let camRoll=0, camShakeT=0;
  let hintTimer=0;
  const HINT_STEPS=[
    {t:2,   text:'SHIFT — БЕГ · SPACE — ПРЫЖОК · ПКМ — ПРИЦЕЛ'},
    {t:18,  text:'ОРУЖИЕ ПОДБИРАЕТСЯ САМО · H — АПТЕЧКА · R — ПЕРЕЗАРЯДКА · E — ВЕРСТАК/ПОРТАЛ'},
    {t:44,  text:'TAB — ЗАДАЧИ · M — КАРТА · N — ЗВУК'},
    {t:76,  text:'ГРИБЫ ДАЮТ ЭФФЕКТ НА МИНУТУ · ИЗБУШКИ ХРАНЯТ ПРИПАСЫ'},
    {t:115, text:'У КОСТРА И В ИЗБУШКАХ ЕСТЬ ВЕРСТАК: ПЕРЬЯ МЕНЯЮТСЯ НА УЛУЧШЕНИЯ'}
  ];
  let hintStage=0;
  let audioReady=false;
  let ignoreLockLoss=false;
  let hadLock=false;
  let gameStartedOnce=false;
  let finalWaveAt=-1, finalWaveSpawned=false;
  let lastCombatTime=-99;
  let bossClearTimer=0;
  let deathT=0;

  const settingsKey='chickenInvasion.settings.v1';
  const scoresKey='chickenInvasion.scores.v1';

  // ------------------------------------------------------------
  // state
  // ------------------------------------------------------------
  game.state='loading';
  game.time=0; game.menuTime=0; game.score=0; game.combo=0; game.comboTimer=0;
  game.difficulty=0; game.wave=1; game.nextWave=0; game.bossTarget=null;
  game.feathers=0; game.endless=false;
  game.settings=loadSettings();
  game.stats=emptyStats();
  game.paused=false; game.ended=false;
  game.lastName='';
  game.objective={text:'НАЙДИТЕ ТРИ ПЕЧАТИ',sub:'Печати: 0 / 3'};
  game.settingsReturn='menu';
  game.pendingEnd=null;
  game.scoreSaved=false;

  const player = game.player = {
    pos:new THREE.Vector3(0,0,12), velocity:new THREE.Vector3(), yaw:0, pitch:0,
    vy:0, onGround:true, swimming:false, health:100, armor:0, invuln:0,
    weapons:[], slot:0, prevSlot:0, grenades:1, mines:0, medkits:0,
    perks:{dmg:0,reload:0,resist:0,feathers:0,medkits:0},
    reloadT:0, reloadTotal:0, fireCooldown:0, heat:0, heatDelay:0, overheated:false, spin:0,
    aiming:false, moving:false, bobT:0, bobY:0, bobX:0,
    recoilPitch:0, recoilYaw:0, viewKick:0, swayX:0, swayY:0,
    shots:0, hits:0, dryClick:false, lastShotTime:-99,
    throwCooldown:0, mineCooldown:0, sprinting:false, airTime:0,
    mushDrunk:0, mushRegen:0, mushDamage:0,
    waterHintShown:false
  };
  game.player.camera=null;

  function emptyStats(){
    return { kills:0, chickens:0, turkeys:0, geese:0, headshots:0, shots:0, hits:0, bestCombo:1,
      sigils:0, weaponDrops:0, combatScore:0, sigilScore:0, killNoWeapon:0,
      damageDealt:0, damageTaken:0, medkitsUsed:0, feathers:0, perksBought:0 };
  }

  // Workbench upgrades ("перья" are earned from kills during a run)
  const PERKS=[
    {id:'dmg', name:'КРЕПКАЯ РУКА', desc:'+10% урона всего оружия за ранг. Куры начинают уважать дистанцию.', max:3, costs:[70,120,180]},
    {id:'reload', name:'СНОРОВКА', desc:'−12% времени перезарядки за ранг. Магазин меняется быстрее, чем курица думает.', max:2, costs:[80,140]},
    {id:'resist', name:'ТОЛСТАЯ ШКУРА', desc:'−10% получаемого урона за ранг. Гномы не хрупкие, а компактные.', max:2, costs:[90,160]},
    {id:'feathers', name:'ОХОТНИЧИЙ ТРОФЕЙ', desc:'+1 перо с каждой побеждённой птицы за ранг. Трофеи сами идут в карман.', max:2, costs:[80,150]},
    {id:'medkits', name:'ЗАПАСЛИВЫЙ', desc:'+1 место под аптечку в рюкзаке за ранг (база 2).', max:2, costs:[60,110]}
  ];
  game.PERKS=PERKS;
  game.perkCost=function(p){
    const r=player.perks[p.id]||0;
    return r>=p.max?null:p.costs[r];
  };
  game.buyPerk=function(id){
    const p=PERKS.find(x=>x.id===id);
    if(!p) return false;
    const cost=game.perkCost(p);
    if(cost===null) return false;
    if(game.feathers<cost) return false;
    game.feathers-=cost;
    player.perks[p.id]=(player.perks[p.id]||0)+1;
    game.stats.perksBought++;
    return true;
  };
  game.maxMedkits=function(){ return 2+(player.perks?player.perks.medkits||0:0); };
  game.enemyDamageMul=function(){
    const d=game.settings.difficulty||'normal';
    return d==='easy'?0.72:(d==='hard'?1.28:1);
  };
  game.enemyHpMul=function(){
    const d=game.settings.difficulty||'normal';
    return d==='easy'?0.86:(d==='hard'?1.2:1);
  };

  // ------------------------------------------------------------
  // settings / scores
  // ------------------------------------------------------------
  function loadSettings(){
    const def={ sensitivity:1.0, volume:0.8, music:0.65, shake:1, quality:'medium', gore:true, hints:true, invert:false,
      fov:74, difficulty:'normal', aimToggle:false, sway:true, daily:false };
    try{
      const raw=localStorage.getItem(settingsKey);
      if(raw) return Object.assign(def,JSON.parse(raw));
    }catch(e){}
    return def;
  }
  function dailySeed(){
    const d=new Date();
    const n=d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
    return ((n*2654435761)>>>0)||1;
  }
  game.saveSettings=function(){
    try{ localStorage.setItem(settingsKey,JSON.stringify(game.settings)); }catch(e){}
  };
  game.loadScores=function(){
    try{
      const raw=localStorage.getItem(scoresKey);
      if(raw){
        const arr=JSON.parse(raw);
        if(Array.isArray(arr)) return arr.filter(x=>x&&typeof x.score==='number').sort((a,b)=>b.score-a.score).slice(0,10);
      }
    }catch(e){}
    return [];
  };
  function storeScores(arr){
    try{ localStorage.setItem(scoresKey,JSON.stringify(arr)); }catch(e){}
  }
  game.audioClick=function(){ if(CI.Audio) CI.Audio.sfx('ui_click'); };

  // ------------------------------------------------------------
  // boot
  // ------------------------------------------------------------
  function boot(){
    try{
      canvas=document.getElementById('game-canvas');
      renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
      renderer.setSize(window.innerWidth,window.innerHeight,false);
      renderer.autoClear=false;
      renderer.outputEncoding=THREE.sRGBEncoding;
      renderer.toneMapping=THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.02;
      renderer.shadowMap.enabled=true;
      renderer.shadowMap.type=THREE.PCFSoftShadowMap;

      scene=new THREE.Scene();
      camera=new THREE.PerspectiveCamera(74,window.innerWidth/window.innerHeight,0.06,600);
      camera.rotation.order='YXZ';
      game.scene=scene; game.camera=camera; game.renderer=renderer;
      player.camera=camera;

      viewScene=new THREE.Scene();
      viewCamera=new THREE.PerspectiveCamera(64,window.innerWidth/window.innerHeight,0.01,10);
      const vhemi=new THREE.HemisphereLight(0xcfe2ee,0x3c2f22,0.9); viewScene.add(vhemi);
      const vdir=new THREE.DirectionalLight(0xffd7a8,1.7); vdir.position.set(1.2,2,1.4); viewScene.add(vdir);
      const vamb=new THREE.AmbientLight(0x7f8b8c,0.42); viewScene.add(vamb);
      viewLight=new THREE.PointLight(0xffb060,0,3); viewLight.position.set(0.1,0,0.2); viewScene.add(viewLight);
      CI.World.initTextures();
      viewRoot=new THREE.Group(); viewScene.add(viewRoot);
      viewFlash=CI.Models.makeMuzzleFlash(); viewFlash.visible=false; viewRoot.add(viewFlash);

      CI.UI.init(game);
      CI.UI.setScreen('loading');
      CI.UI.loading(12,'ПРОБУЖДАЕМ ЛЕС…');
      game.applyQuality();
      window.addEventListener('resize',onResize);

      setTimeout(()=>{
        CI.UI.loading(28,'ВЫРАЩИВАЕМ ДЕРЕВЬЯ…');
        CI.World.initTextures();
        CI.World.init(scene);
        CI.UI.loading(68,'САЖАЕМ КУР НА ОРУЖИЕ…');
        CI.Effects.init(scene);
        CI.Enemies.init(scene,camera);
        game.enemies=CI.Enemies.getEnemies();
        CI.Combat.init();
        CI.UI.loading(78,'ЗАГРУЖАЕМ НАСТОЯЩИХ КУР…');
        let finished=false;
        const finishBoot=()=>{
          if(finished) return;
          finished=true;
          CI.UI.loading(99,'ЗАТАЧИВАЕМ КЛЮВЫ…');
          resetPlayer();
          resetWorldState();
          setupInput();
          game.state='menu';
          UI_loading_done();
        };
        const timeout=setTimeout(finishBoot,14000);
        CI.HD.load(p=>{ CI.UI.loading(78+p*18,p>0.5?'ПРИВИНЧИВАЕМ ПУШКИ…':'ЗАГРУЖАЕМ НАСТОЯЩИХ КУР…'); })
          .then(()=>{ clearTimeout(timeout); finishBoot(); })
          .catch(err=>{ console.warn('HD assets failed',err); clearTimeout(timeout); finishBoot(); });
      },60);
    }catch(e){
      console.error(e);
      CI.UI.fatal(e && e.stack ? e.stack : String(e));
    }
  }

  function UI_loading_done(){
    CI.UI.loading(100,'ГОТОВО');
    setTimeout(()=>{
      CI.UI.setScreen('menu');
      game.state='menu';
      menuTime=0;
      updateMenuCamera(0);
      CI.UI.refreshScores();
      last=0;
      requestAnimationFrame(animate);
    },220);
  }

  function onResize(){
    if(!renderer) return;
    const w=window.innerWidth,h=window.innerHeight;
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(w,h,false);
    camera.aspect=w/h; camera.updateProjectionMatrix();
    viewCamera.aspect=w/h; viewCamera.updateProjectionMatrix();
  }
  function pixelRatio(){
    const q=game.settings.quality;
    const dpr=window.devicePixelRatio||1;
    if(q==='low') return 0.7;
    if(q==='high') return Math.min(dpr,1.8);
    return Math.min(dpr,1.25);
  }
  game.applyQuality=function(){
    if(!renderer) return;
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(window.innerWidth,window.innerHeight,false);
    const shadows=game.settings.quality!=='low';
    if(renderer.shadowMap.enabled!==shadows){
      renderer.shadowMap.enabled=shadows;
      // Toggling shadows at runtime requires materials to recompile their
      // shader variants; otherwise they keep baking the old light setup.
      const seen=new Set();
      const touch=root=>{ if(!root) return; root.traverse(o=>{
        if(!o.material) return;
        const list=Array.isArray(o.material)?o.material:[o.material];
        for(const m of list) if(m && !seen.has(m)){ seen.add(m); m.needsUpdate=true; }
      }); };
      touch(scene); touch(viewScene);
      if(renderer.shadowMap.needsUpdate!==undefined) renderer.shadowMap.needsUpdate=true;
    }
    CI.UI.syncSettings();
  };

  // ------------------------------------------------------------
  // reset
  // ------------------------------------------------------------
  function resetPlayer(){
    const sy=CI.World&&CI.World.height?CI.World.height(0,25.5):0;
    player.pos.set(0,sy,25.5);
    player.velocity.set(0,0,0);
    player.yaw=0; player.pitch=0; player.vy=0; player.onGround=true; player.swimming=false;
    player.health=100; player.armor=0; player.invuln=0;
    player.weapons=[{id:'pistol',mag:15,reserve:Infinity}];
    player.slot=0; player.prevSlot=0; player.grenades=1; player.mines=0; player.medkits=0;
    player.perks={dmg:0,reload:0,resist:0,feathers:0,medkits:0};
    player.reloadT=0; player.reloadTotal=0; player.fireCooldown=0;
    player.heat=0; player.heatDelay=0; player.overheated=false; player.spin=0;
    player.aiming=false; player.moving=false; player.bobT=0; player.bobY=0; player.bobX=0;
    player.recoilPitch=0; player.recoilYaw=0; player.viewKick=0; player.swayX=0; player.swayY=0;
    player.shots=0; player.hits=0; player.dryClick=false; player.lastShotTime=-99;
    player.throwCooldown=0; player.mineCooldown=0; player.sprinting=false;
    player.mushDrunk=0; player.mushRegen=0; player.mushDamage=0;
    player.waterHintShown=false;
    mushTimer=U.rand(8,16);
    game.feathers=0; game.endless=false; hintStage=0;
    game.score=0; game.combo=0; game.comboTimer=0; game.time=0;
    game.wave=1; game.nextWave=42; game.difficulty=0; game.bossTarget=null;
    game.stats=emptyStats();
    game.paused=false; game.ended=false;
    game.pendingEnd=null; game.scoreSaved=false;
    game.combatMusicUntil=0;
    finalWaveAt=-1; finalWaveSpawned=false;
    lastCombatTime=-99;
  }

  function resetWorldState(){
    for(const s of CI.World.sigils){
      s.hp=s.maxHp; s.destroyed=false; s.triggered=false; s.shielded=true;
      s.elite=null; s.hitTimer=0;
      const d=s.data;
      d.mono.visible=true; d.mono.position.y=1.55; d.mono.rotation.z=0;
      d.shield.visible=true; d.shieldGeo.visible=true;
      d.beam.material.opacity=0.12; d.light.intensity=1.6;
      s.group.visible=true;
    }
    const pr=CI.World.portal;
    if(pr){
      pr.active=false; pr.energy=0; pr.activatedTime=0; pr.charge=0; pr.ready=false; pr.bonusGiven=false;
      if(pr.portal.userData.mat) pr.portal.userData.mat.uniforms.uActive.value=0.12;
    }
    if(CI.UI.resetMap) CI.UI.resetMap();
  }

  function clearPickups(){
    for(const p of pickups){
      if(p.group && p.group.parent) p.group.parent.remove(p.group);
    }
    pickups=[];
    interactTarget=null;
    CI.UI.setInteract(null);
  }

  // ------------------------------------------------------------
  // start / pause / menu / end
  // ------------------------------------------------------------
  game.startGame=function(skipLock){
    if(!renderer) return;
    ensureAudio();
    ensureScoreSaved();
    CI.Enemies.clear();
    clearPickups();
    CI.Combat.reset();
    CI.World.regenerate(game.settings.daily?dailySeed():undefined);
    resetPlayer();
    resetWorldState();
    player.weapons=[{id:'pistol',mag:15,reserve:Infinity}];
    game.time=0; game.state='playing'; game.paused=false; game.ended=false;
    attachViewWeapon('pistol');
    spawnInitialFlock();
    spawnCabinSupplies();
    spawnCampWeapon();
    updateObjective();
    CI.UI.setScreen('game');
    CI.UI.showHUD();
    CI.UI.refreshScores();
    if(CI.game.settings.hints){
      CI.UI.notify('WASD — ИДТИ · ЛКМ — ОГОНЬ · ПКМ — ПРИЦЕЛ', false, false);
      if(CI.World.weather && CI.World.weather!=='dawn') CI.UI.notify('ПОГОДА: '+(CI.World.weatherLabel||CI.World.weather.toUpperCase()), false, false);
      if(game.settings.daily) CI.UI.notify('ЛЕС ДНЯ: СИД '+CI.World.mapSeed, false, false);
      CI.UI.notify('НАЙДИТЕ ТРИ ПЕЧАТИ В ЛЕСУ', true, true);
      hintTimer=16;
    }
    CI.Audio.startMusic();
    CI.Audio.setVolumes({sfx:game.settings.volume,music:game.settings.music});
    CI.Audio.setPaused(false);
    CI.Audio.setCombat(false);
    CI.Audio.sfx('objective',{gain:0.8});
    if(!skipLock) requestLock();
    last=performance.now();
    gameStartedOnce=true;
  };

  function ensureAudio(){
    if(audioReady) return;
    CI.Audio.init();
    CI.Audio.setVolumes({sfx:game.settings.volume,music:game.settings.music});
    audioReady=true;
  }

  function requestLock(){
    if(!canvas) return;
    try{
      const p=canvas.requestPointerLock && canvas.requestPointerLock();
      if(p && p.catch) p.catch(()=>{});
    }catch(e){}
  }

  game.pauseGame=function(){
    if(game.state!=='playing') return;
    game.state='paused'; game.paused=true;
    CI.Combat.triggerDown=false; player.aiming=false;
    if(CI.UI.closeMap) CI.UI.closeMap();
    CI.UI.updatePause();
    CI.UI.setScreen('pause');
    CI.Audio.setPaused(true);
    ignoreLockLoss=true;
    if(document.exitPointerLock) document.exitPointerLock();
    setTimeout(()=>{ ignoreLockLoss=false; },150);
  };

  game.resumeGame=function(){
    if(game.state!=='paused') return;
    game.state='playing'; game.paused=false;
    CI.UI.setScreen('game');
    CI.Audio.setPaused(false);
    requestLock();
    last=performance.now();
  };

  game.toMenu=function(){
    ensureScoreSaved();
    CI.Enemies.clear();
    clearPickups();
    CI.Combat.reset();
    game.state='menu'; game.paused=false; game.ended=false;
    game.bossTarget=null;
    CI.Audio.setCombat(false); CI.Audio.setBoss(false); CI.Audio.setPaused(false);
    CI.UI.setScreen('menu');
    if(CI.UI.closeMap) CI.UI.closeMap();
    if(CI.UI.resetMushOverlays) CI.UI.resetMushOverlays();
    CI.UI.setInteract(null);
    ignoreLockLoss=true;
    if(document.exitPointerLock) document.exitPointerLock();
    setTimeout(()=>{ ignoreLockLoss=false; },200);
    menuTime=0;
    resetWorldState();
    resetPlayer();
    updateMenuCamera(0);
  };

  game.restartGame=function(){
    ensureScoreSaved();
    game.startGame(false);
  };

  function finishGame(win){
    if(game.state!=='playing') return;
    game.state='ended'; game.ended=true; game.paused=false;
    CI.Combat.triggerDown=false; player.aiming=false;
    if(CI.Combat.hideAimMarker) CI.Combat.hideAimMarker();
    if(CI.UI.closeMap) CI.UI.closeMap();
    if(CI.UI.resetMushOverlays) CI.UI.resetMushOverlays();
    CI.Audio.setCombat(false);
    CI.Audio.setBoss(false);
    CI.Enemies.getEnemies().forEach(e=>{ if(e.sightLine) e.sightLine.visible=false; });
    ignoreLockLoss=true;
    if(document.exitPointerLock) document.exitPointerLock();
    setTimeout(()=>{ ignoreLockLoss=false; },200);

    game.stats.shots=player.shots; game.stats.hits=player.hits;
    const timeBonus=win&&!game.endless?Math.max(0,Math.round(2800*(1-Math.min(1,game.time/480)))):0;
    const healthBonus=win?Math.round(player.health*8+player.armor*4):0;
    const total=game.score+timeBonus+healthBonus;
    game.score=total;
    const scores=game.loadScores();
    let rank=-1;
    if(scores.length<10 || total>scores[scores.length-1].score){
      rank=scores.findIndex(s=>total>s.score);
      if(rank<0) rank=scores.length;
    }
    const data={
      win, endless:game.endless, combatScore:game.stats.combatScore, sigilScore:game.stats.sigilScore,
      timeBonus, healthBonus, portalBonus:game.stats.portalBonus||0, total, stats:Object.assign({},game.stats),
      time:game.time, scores, rank, qualifies:rank>=0 && rank<10
    };
    game.pendingEnd=data;
    game.scoreSaved=false;
    CI.UI.showEnd(data);
    CI.Audio.setPaused(false);
    CI.Audio.sfx(win?'victory':'defeat',{gain:0.9});
    CI.UI.setInteract(null);
    deathT=0;
  }

  // After a successful escape the gnome may stay in the same forest for an
  // endless hunt: keeps gear, score and world, closes the portal again.
  game.continueHunt=function(){
    if(!game.pendingEnd || !game.pendingEnd.win) return;
    ensureScoreSaved();
    CI.UI.setScreen('game');
    CI.UI.showHUD();
    game.state='playing'; game.paused=false; game.ended=false; game.endless=true;
    game.pendingEnd=null; game.scoreSaved=true;
    player.health=100; player.armor=Math.max(player.armor,25); player.invuln=2;
    if(player.medkits<game.maxMedkits()) player.medkits++;
    const pr=CI.World.portal;
    if(pr){ pr.active=false; pr.ready=false; pr.charge=0; pr.bonusGiven=false; }
    finalWaveAt=-1; finalWaveSpawned=true;
    game.nextWave=8;
    game.combatMusicUntil=game.time+30;
    game.wave=Math.max(game.wave,5);
    CI.Audio.setPaused(false); CI.Audio.setCombat(true); CI.Audio.startMusic();
    CI.UI.notify('БЕСКОНЕЧНАЯ ОХОТА НАЧАЛАСЬ', true, true);
    CI.UI.notify('КУРЫ БУДУТ ПРИХОДИТЬ ВСЁ ЧАЩЕ. ПОРТАЛ ЗАКРЫТ.', false);
    const yaw=player.yaw;
    const a=Math.atan2(-Math.cos(yaw),-Math.sin(yaw))+Math.PI;
    const cx=player.pos.x+Math.cos(a)*62, cz=player.pos.z+Math.sin(a)*62;
    const center=new THREE.Vector3(CI.World.isInBounds(cx,cz)?cx:player.pos.x,0,CI.World.isInBounds(cx,cz)?cz:player.pos.z);
    CI.Enemies.spawnWave(6,center,14,5,{minDistance:44});
    requestLock();
    last=performance.now();
  };

  function ensureScoreSaved(){
    if(!game.pendingEnd || game.scoreSaved || !game.pendingEnd.qualifies) return;
    doSaveScore(game.pendingEnd, game.lastName || 'ГНОМ', true);
  }

  function doSaveScore(data, name, quiet){
    const scores=game.loadScores();
    const rec={name:name||'ГНОМ',score:data.total,time:data.time,sigils:game.stats.sigils,win:data.win,date:Date.now()};
    scores.push(rec);
    scores.sort((a,b)=>b.score-a.score);
    const top=scores.slice(0,10);
    storeScores(top);
    game.lastName=name||'ГНОМ';
    try{ localStorage.setItem('chickenInvasion.lastName',game.lastName); }catch(e){}
    game.scoreSaved=true;
    data.scores=top;
    data.rank=top.indexOf(rec);
    data.qualifies=data.rank>=0;
    if(!quiet) CI.UI.endScoreSaved(top,data.rank);
    CI.UI.refreshScores();
    return top;
  }

  game.saveScore=function(){
    if(!game.pendingEnd || game.scoreSaved) return;
    const nm=(document.getElementById('player-name').value||'ГНОМ').toUpperCase().replace(/[^\p{L}\p{N} _-]/gu,'').slice(0,12) || 'ГНОМ';
    doSaveScore(game.pendingEnd,nm,false);
    CI.Audio.sfx('pickup_weapon');
  };

  // ------------------------------------------------------------
  // world / camera
  // ------------------------------------------------------------
  function updateMenuCamera(dt){
    menuTime+=dt;
    const t=menuTime;
    const x=Math.cos(t*0.045)*10, z=18+Math.sin(t*0.045)*7;
    const gy=CI.World&&CI.World.height?CI.World.height(x,z):0;
    camera.position.set(x,gy+1.65+Math.sin(t*0.13)*0.08,z);
    const ly=CI.World&&CI.World.height?CI.World.height(0,-30):0;
    camera.lookAt(new THREE.Vector3(0,ly+1.6,-30));
    camera.rotation.order='YXZ';
    const targetFov=70;
    camera.fov+=(targetFov-camera.fov)*Math.min(1,dt*2);
    camera.updateProjectionMatrix();
  }

  function updateCamera(dt){
    const p=player;
    p.recoilPitch*=Math.exp(-9*dt);
    p.recoilYaw*=Math.exp(-9*dt);
    p.viewKick*=Math.exp(-10*dt);
    p.swayX*=Math.exp(-8*dt);
    p.swayY*=Math.exp(-8*dt);

    const eye=p.pos.y+0.86+p.bobY;
    const shake=CI.Effects.getShake()*game.settings.shake;
    camShakeT+=dt*37;
    const sx=Math.sin(camShakeT*1.7)*shake*0.035+Math.sin(camShakeT*3.1)*shake*0.015;
    const sy=Math.cos(camShakeT*2.3)*shake*0.03;
    // Fly agaric: gentle "drunk" sway of the whole view for a minute.
    const swayOn=game.settings.sway!==false?1:0;
    const dk=p.mushDrunk>0?Math.min(1,p.mushDrunk/3)*swayOn:0;
    const gt=game.time;
    const dwx=(Math.sin(gt*1.9)*0.06+Math.sin(gt*0.83+1.3)*0.035)*dk;
    const dwy=Math.sin(gt*1.45+0.6)*0.035*dk;
    const dwr=(Math.sin(gt*1.25)*0.05+Math.sin(gt*2.7+0.7)*0.018)*dk;
    camera.position.set(p.pos.x+p.bobX*0.4+dwx*0.7, eye+sy+dwy*0.55, p.pos.z+Math.cos(gt*1.5)*0.04*dk);
    camera.rotation.set(
      U.clamp(p.pitch+p.recoilPitch,-1.45,1.45) + Math.sin(camShakeT*2.9)*shake*0.012 + Math.sin(gt*1.1+0.4)*0.014*dk,
      p.yaw+p.recoilYaw+sx*0.01 + Math.sin(gt*1.3+0.9)*0.009*dk,
      camRoll + Math.sin(camShakeT*2.2)*shake*0.02 + dwr
    );
    const baseFov=U.clamp(Number(game.settings.fov)||74,60,100);
    let targetFov=baseFov;
    if(p.aiming){
      const ws=p.weapons[p.slot];
      const def=ws?CI.WEAPONS[ws.id]:null;
      const z=def&&def.zoom?def.zoom:1.3;
      targetFov=baseFov/(1+(z-1)*0.82);
    } else if(p.sprinting && p.moving) targetFov=Math.min(112,baseFov+5);
    camera.fov+=(targetFov-camera.fov)*Math.min(1,dt*9);
    camera.updateProjectionMatrix();

    // viewmodel
    updateViewmodel(dt);
  }

  function updateViewmodel(dt){
    if(!currentView) return;
    const p=player;
    const id=currentViewId;
    const def=CI.WEAPONS[id];
    const hip=viewHip(id), ads=viewAds(id);
    const aim=p.aiming?1:0;
    const bobAmp=(p.moving&&p.onGround)?(p.sprinting?0.016:0.009):0.002;
    p.bobT+=dt*(p.sprinting?13:9)*(p.moving?1:0.2);
    const bobX=Math.sin(p.bobT)*bobAmp;
    const bobY=Math.abs(Math.cos(p.bobT))*bobAmp*1.2;
    const kick=p.viewKick;
    const switchT=Math.max(0,p.switchT||0);
    const reloadProg=p.reloadT>0?1-p.reloadT/Math.max(0.001,p.reloadTotal||1):0;
    const rp=p.reloadT>0?Math.sin(reloadProg*Math.PI):0;

    const targetPos=new THREE.Vector3().lerpVectors(hip,ads,aim);
    targetPos.x+=bobX+p.swayX*0.02;
    targetPos.y+=bobY+p.swayY*0.018 - rp*0.13 - switchT*0.22;
    targetPos.z+=kick*0.07;
    currentView.position.lerp(targetPos,Math.min(1,dt*14));

    const rotX=(aim?0:0.02)+kick*0.28+rp*0.6+switchT*0.9 + Math.sin(p.bobT)*0.004;
    const rotY=(aim?0:p.swayX*0.02)+ (aim?0:0.02);
    const rotZ=(aim?0:0.01)+p.swayY*0.02+rp*0.28;
    currentView.rotation.x=U.lerp(currentView.rotation.x,rotX,Math.min(1,dt*14));
    currentView.rotation.y=U.lerp(currentView.rotation.y,rotY,Math.min(1,dt*14));
    currentView.rotation.z=U.lerp(currentView.rotation.z,rotZ,Math.min(1,dt*14));

    if(p.switchT>0) p.switchT=Math.max(0,p.switchT-dt*2.5);

    // spinning barrels
    const spin=currentView.userData.spin;
    if(spin) spin.rotation.z+=dt*(2+p.spin*24);

    // Animate the licensed first-person hands with idle, firing and reload
    // poses whenever an arm rig is attached to the held 3D weapon.
    const arms=currentView.userData.armsMixer;
    if(arms){
      const ud=currentView.userData;
      if(p.flashTime>0) ud.armsShotT=0.24;
      else ud.armsShotT=Math.max(0,(ud.armsShotT||0)-dt);
      const desired=p.reloadT>0?'reload':(ud.armsShotT>0?'shot':'idle');
      if(desired!==ud.armsAction&&ud.armsActions[desired]){
        const next=ud.armsActions[desired],prev=ud.armsActions[ud.armsAction];
        next.reset(); next.enabled=true; next.setEffectiveWeight(1); next.play();
        if(prev) prev.crossFadeTo(next,0.12,false);
        ud.armsAction=desired;
      }
      arms.update(dt);
    }

    // flash
    if(viewFlash && p.flashTime>0){
      p.flashTime-=dt;
      viewFlash.visible=true;
      const s=0.9+Math.random()*0.5;
      viewFlash.scale.set(s,s,s);
      const ud=viewFlash.userData;
      if(ud){ ud.s.material.opacity=1; ud.s2.material.opacity=0.8; }
      viewLight.intensity=8;
    } else {
      if(viewFlash) viewFlash.visible=false;
      viewLight.intensity*=Math.exp(-dt*25);
    }
    // aim crosshair / scope
    CI.UI.showScope(false);
  }

  function viewHip(id){
    if(id==='gp25') return new THREE.Vector3(0.25,-0.25,-0.72);
    if(id==='naval') return new THREE.Vector3(0.36,-0.3,-0.86);
    if(id==='minigun') return new THREE.Vector3(0.3,-0.3,-0.8);
    if(id==='dshk') return new THREE.Vector3(0.27,-0.24,-0.7);
    if(id==='rpg'||id==='autolauncher') return new THREE.Vector3(0.32,-0.22,-0.6);
    if(id==='mortar') return new THREE.Vector3(0.22,-0.3,-0.66);
    if(id==='shotgun'||id==='double') return new THREE.Vector3(0.2,-0.17,-0.48);
    return new THREE.Vector3(0.3,-0.19,-0.58);
  }
  function viewAds(id){
    if(id==='naval') return new THREE.Vector3(0.02,-0.17,-0.5);
    return new THREE.Vector3(0.02,-0.14,-0.44);
  }

  function attachViewWeapon(id){
    if(!viewRoot) return;
    if(currentView && currentView.parent) viewRoot.remove(currentView);
    if(!viewCache[id]) viewCache[id]=CI.Models.buildViewWeapon(id);
    currentView=viewCache[id];
    currentViewId=id;
    const viewScale=id==='naval'?0.6:
      (id==='minigun'?0.62:
      (id==='dshk'?0.82:
      (id==='rpg'||id==='autolauncher'?0.74:
      (id==='gp25'?0.72:
      (id==='mortar'?0.74:
      (id==='shotgun'||id==='double'?0.78:0.84))))));
    currentView.scale.setScalar(viewScale);
    currentView.position.copy(viewHip(id));
    currentView.rotation.set(0.02,0.05,0.01);
    viewRoot.add(currentView);
    player.switchT=0.22;
    if(viewFlash){
      viewFlash.visible=false;
      if(viewFlash.parent) viewFlash.parent.remove(viewFlash);
      const m=currentView.userData.muzzle;
      if(m){ m.add(viewFlash); viewFlash.position.set(0,0,0); }
      else viewRoot.add(viewFlash);
    }
    // reset flash materials
    if(viewFlash && viewFlash.userData){
      viewFlash.userData.s.material.opacity=0;
      viewFlash.userData.s2.material.opacity=0;
    }
  }

  // ------------------------------------------------------------
  // input
  // ------------------------------------------------------------
  const keys={};
  function setupInput(){
    window.addEventListener('keydown',onKeyDown);
    window.addEventListener('keyup',onKeyUp);
    window.addEventListener('mousemove',onMouseMove);
    window.addEventListener('mousedown',onMouseDown);
    window.addEventListener('mouseup',onMouseUp);
    window.addEventListener('wheel',onWheel,{passive:false});
    window.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('click',()=>{
      if(game.state==='playing' && document.pointerLockElement!==canvas) requestLock();
    });
    document.addEventListener('pointerlockchange',()=>{
      const locked=document.pointerLockElement===canvas;
      if(locked){ hadLock=true; return; }
      if(hadLock && game.state==='playing' && !ignoreLockLoss){
        hadLock=false;
        game.pauseGame();
      } else if(!locked) hadLock=false;
    });
    document.addEventListener('pointerlockerror',()=>{
      if(game.state==='playing') CI.UI.notify('КЛИКНИТЕ ПО ЭКРАНУ, ЧТОБЫ ЗАХВАТИТЬ МЫШЬ',true);
    });
    window.addEventListener('blur',()=>{
      CI.Combat.triggerDown=false; player.aiming=false;
    });
  }

  function onKeyDown(e){
    // Never swallow keystrokes meant for text fields (e.g. name entry).
    const tg=e.target;
    if(tg && (tg.tagName==='INPUT'||tg.tagName==='TEXTAREA'||tg.tagName==='SELECT'||tg.isContentEditable)){
      if(e.code==='Escape'){ tg.blur(); }
      return;
    }
    if(e.code==='Tab'){ e.preventDefault(); }
    if(game.state==='playing'){
      if(CI.UI.isMapOpen && CI.UI.isMapOpen()){
        if(e.code==='KeyM' || e.code==='Escape'){ CI.UI.toggleMap(false); }
        return;
      }
      if(e.code==='Tab'){ e.preventDefault(); CI.UI.toggleObjectives(true); }
      if(e.code==='Escape'){ game.pauseGame(); return; }
      if(e.code==='KeyR'){ CI.Combat.startReload(); }
      if(e.code==='KeyG'){ CI.Combat.throwGrenade(); }
      if(e.code==='KeyF'){ CI.Combat.placeMine(); }
      if(e.code==='KeyH'){ useMedkit(); }
      if(e.code==='KeyE'){ tryInteract(); }
      if(e.code==='KeyQ'){ quickSwitch(); }
      if(e.code==='KeyM'){ if(CI.UI.toggleMap) CI.UI.toggleMap(); }
      if(e.code==='KeyN'){
        const v=game.settings.music>0?0:0.65;
        game.settings.music=v; CI.Audio.setVolumes({sfx:game.settings.volume,music:v}); game.saveSettings(); CI.UI.syncSettings();
        CI.UI.notify(v?'МУЗЫКА ВКЛ':'МУЗЫКА ВЫКЛ',false);
      }
      if(e.code==='Space' && player.onGround && !player.swimming){ player.vy=4.3; player.onGround=false; CI.Audio.sfx('jump',{gain:0.4}); }
      const numberKey=/^(?:Digit|Numpad)([0-9])$/.exec(e.code);
      if(numberKey){
        const digit=Number(numberKey[1]);
        if(digit>=1&&digit<=9) switchWeapon(digit-1);
        else if(digit===0) switchWeapon(9);
      }
    } else if(game.state==='paused'){
      if(e.code==='Escape'){
        const open=document.querySelector('.screen:not(.hidden)');
        if(open && open.id!=='pause') CI.UI.setScreen('pause');
        else game.resumeGame();
      }
    } else if(game.state==='menu'||game.state==='ended'){
      if(e.code==='Escape'){
        for(const id of ['settings','scores-panel','bestiary-panel','armory-panel']){
          if(!document.getElementById(id).classList.contains('hidden')){ CI.UI.setScreen('menu'); break; }
        }
      }
    }
    if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Space'].includes(e.code)){
      e.preventDefault();
      keys[e.code]=true;
    }
  }
  function onKeyUp(e){
    if(e.code==='Tab'){ CI.UI.toggleObjectives(false); }
    keys[e.code]=false;
  }
  function onMouseMove(e){
    if(game.state!=='playing') return;
    if(document.pointerLockElement!==canvas) return;
    const sens=0.0021*game.settings.sensitivity;
    const dx=e.movementX||0, dy=e.movementY||0;
    player.yaw-=dx*sens;
    player.pitch-=dy*sens*(game.settings.invert?-1:1);
    player.pitch=U.clamp(player.pitch,-1.44,1.44);
    player.swayX=U.clamp(player.swayX-dx*0.00055,-0.35,0.35);
    player.swayY=U.clamp(player.swayY-dy*0.00055,-0.35,0.35);
  }
  function onMouseDown(e){
    if(game.state!=='playing') return;
    if(CI.UI.isMapOpen && CI.UI.isMapOpen()) return;
    if(document.pointerLockElement!==canvas){ requestLock(); }
    if(e.button===0){
      CI.Combat.triggerDown=true; CI.Combat.triggerPressed=true;
    } else if(e.button===2){
      if(game.settings.aimToggle) player.aiming=!player.aiming;
      else player.aiming=true;
    }
  }
  function onMouseUp(e){
    if(e.button===0) CI.Combat.triggerDown=false;
    if(e.button===2 && !game.settings.aimToggle) player.aiming=false;
  }
  function onWheel(e){
    if(game.state!=='playing') return;
    if(CI.UI.isMapOpen && CI.UI.isMapOpen()) return;
    e.preventDefault();
    const dir=e.deltaY>0?1:-1;
    cycleWeapon(dir);
  }

  function switchWeapon(i){
    if(i<0 || i>=player.weapons.length || i===player.slot) return;
    player.prevSlot=player.slot;
    player.slot=i;
    player.reloadT=0; player.fireCooldown=0.12; player.overheated=false; player.heat=0;
    attachViewWeapon(player.weapons[i].id);
    CI.Audio.sfx('ui',{gain:0.5});
  }
  function quickSwitch(){
    if(player.weapons.length<2) return;
    let i=player.prevSlot;
    if(i<0||i>=player.weapons.length||i===player.slot){
      i=(player.slot+1)%player.weapons.length;
    }
    if(i!==player.slot) switchWeapon(i);
  }
  function cycleWeapon(dir){
    if(player.weapons.length<2) return;
    let i=player.slot;
    for(let n=0;n<player.weapons.length;n++){
      i=(i+dir+player.weapons.length)%player.weapons.length;
      if(i<player.weapons.length){ switchWeapon(i); return; }
    }
  }

  function tryInteract(){
    if(interactTarget){
      if(interactTarget.type==='portal'){ finishGame(true); return; }
      if(interactTarget.type==='workbench'){ game.openWorkbench(); return; }
    }
  }
  function useMedkit(){
    const p=player;
    if(p.medkits<=0){ CI.UI.notify('АПТЕЧЕК НЕТ',false); CI.Audio.sfx('empty',{gain:0.5}); return; }
    if(p.health>=100){ CI.UI.notify('ЗДОРОВЬЕ УЖЕ ПОЛНОЕ',false); return; }
    p.medkits--; game.stats.medkitsUsed++;
    const before=p.health;
    p.health=Math.min(100,p.health+40);
    CI.UI.notify('+'+Math.round(p.health-before)+' ЗДОРОВЬЯ',false);
    CI.UI.damageNumber(new THREE.Vector3(p.pos.x,1.4,p.pos.z),Math.round(p.health-before),false,true);
    CI.Audio.sfx('pickup',{gain:0.9});
  }
  game.openWorkbench=function(){
    if(game.state!=='playing') return;
    game.state='paused'; game.paused=true;
    CI.Combat.triggerDown=false; player.aiming=false;
    CI.Audio.setPaused(true);
    if(CI.UI.closeMap) CI.UI.closeMap();
    ignoreLockLoss=true;
    if(document.exitPointerLock) document.exitPointerLock();
    setTimeout(()=>{ ignoreLockLoss=false; },150);
    CI.UI.openWorkbench();
  };

  // ------------------------------------------------------------
  // player movement
  // ------------------------------------------------------------
  function updatePlayer(dt){
    const p=player;
    p.invuln=Math.max(0,p.invuln-dt);
    p.throwCooldown=Math.max(0,p.throwCooldown-dt);
    p.mineCooldown=Math.max(0,p.mineCooldown-dt);
    // mushroom buff timers
    p.mushDrunk=Math.max(0,p.mushDrunk-dt);
    p.mushRegen=Math.max(0,p.mushRegen-dt);
    p.mushDamage=Math.max(0,p.mushDamage-dt);
    if(p.mushRegen>0 && p.health>0 && p.health<100) p.health=Math.min(100,p.health+dt);
    p.aiming=!!p.aiming || false;

    const fwdX=-Math.sin(p.yaw), fwdZ=-Math.cos(p.yaw);
    const rightX=Math.cos(p.yaw), rightZ=-Math.sin(p.yaw);
    let ix=0, iz=0;
    if(keys.KeyW) iz+=1;
    if(keys.KeyS) iz-=1;
    if(keys.KeyD) ix+=1;
    if(keys.KeyA) ix-=1;
    p.sprinting=!!(keys.ShiftLeft||keys.ShiftRight) && !p.aiming && (ix||iz);
    let speed=p.sprinting?7.4:4.9;
    if(p.aiming) speed=3.1;
    const ws=p.weapons[p.slot];
    const def=ws?CI.WEAPONS[ws.id]:null;
    if(def && def.heavy) speed*=0.82;
    if(iz<0) speed*=0.82;
    const wasInWater=CI.World.isWaterAt(p.pos.x,p.pos.z);
    if(wasInWater) speed=Math.min(speed,p.sprinting?3.5:2.9);
    const groundHere=CI.World.height(p.pos.x,p.pos.z);
    if(!wasInWater && groundHere<CI.World.waterY-0.04) speed*=0.88;
    let tx=(fwdX*iz+rightX*ix), tz=(fwdZ*iz+rightZ*ix);
    const len=Math.hypot(tx,tz);
    if(len>0.001){ tx/=len; tz/=len; }
    const accel=p.onGround?13:4;
    p.velocity.x=U.lerp(p.velocity.x,tx*speed,Math.min(1,dt*accel));
    p.velocity.z=U.lerp(p.velocity.z,tz*speed,Math.min(1,dt*accel));
    p.pos.x+=p.velocity.x*dt;
    p.pos.z+=p.velocity.z*dt;
    const hit=CI.World.resolveCollision(p.pos,0.34);
    const inWater=CI.World.isWaterAt(p.pos.x,p.pos.z);
    p.swimming=inWater;
    if(inWater && !p.waterHintShown){
      p.waterHintShown=true;
      CI.UI.notify('В ВОДЕ ГНОМ ПЛЫВЁТ МЕДЛЕННО — ИЩИ МОСТ ИЛИ ПЕРЕПЛЫВАЙ', false);
    }
    p.moving=Math.hypot(p.velocity.x,p.velocity.z)>0.45;

    // vertical / terrain following
    const gh=CI.World.height(p.pos.x,p.pos.z);
    if(inWater){
      p.vy=0; p.onGround=true;
      const swimY=CI.World.waterY-0.22;
      p.pos.y=U.lerp(p.pos.y,swimY,Math.min(1,dt*7));
      if(p.moving && Math.random()<dt*5){
        CI.Effects.dust(new THREE.Vector3(p.pos.x,CI.World.waterY+0.02,p.pos.z),2,0.22,0x9fc0c0);
      }
    }else if(!p.onGround){
      p.vy-=17*dt;
      p.pos.y+=p.vy*dt;
      if(p.pos.y<=gh){
        p.pos.y=gh; p.vy=0; p.onGround=true;
        CI.Audio.sfx('land',{gain:0.5});
        CI.Effects.dust(new THREE.Vector3(p.pos.x,gh+0.02,p.pos.z),3,0.25);
      }
    } else {
      if(Math.abs(p.pos.y-gh)<1.8) p.pos.y=gh;
      else p.pos.y=gh;
    }
    // bob
    if(p.moving && p.onGround){
      p.bobT+=dt*(p.swimming?5.2:(p.sprinting?12.5:8.6));
      p.bobY=Math.sin(p.bobT*2)*(p.swimming?0.035:0.022);
      p.bobX=Math.sin(p.bobT)*(p.swimming?0.009:0.018);
    } else {
      p.bobY*=Math.exp(-dt*8); p.bobX*=Math.exp(-dt*8);
    }
    if(hit==='boundary'){
      if(!game.boundaryMsg || game.time-game.boundaryMsg>4){
        game.boundaryMsg=game.time;
        CI.UI.notify('ТУМАН СГУЩАЕТСЯ. ДАЛЬШЕ НЕ ПРОЙТИ.',true);
      }
    }
    // keep camera-synced player center
    p.moving=p.moving;
  }

  // ------------------------------------------------------------
  // weapons / pickups
  // ------------------------------------------------------------
  function weaponState(id){ const d=CI.WEAPONS[id]; return {id,mag:d.mag,reserve:d.reserve}; }

  function spawnPickup(kind,pos,weaponId,meta){
    if(!pos) return null;
    const group=CI.Models.buildPickup(kind,weaponId,meta);
    const px=pos.x, pz=pos.z;
    const y=(CI.World&&CI.World.height?CI.World.height(px,pz):0)+0.02;
    const p={kind,weaponId,group,pos:new THREE.Vector3(px,y,pz),baseY:y,age:0,life:kind==='weapon'?150:(kind==='mushroom'?85:90),meta:meta||{},pickup:null};
    p.pickup=p;
    group.position.set(p.pos.x,y,p.pos.z);
    group.rotation.y=Math.random()*6.28;
    CI.World.resolveCollision(p.pos,0.3);
    group.position.x=p.pos.x; group.position.z=p.pos.z;
    scene.add(group);
    pickups.push(p);
    while(pickups.length>28){
      const old=pickups.shift();
      if(old.group.parent) old.group.parent.remove(old.group);
    }
    return p;
  }
  game.spawnPickup=spawnPickup;
  game.getPickups=()=>pickups;

  function canTakeConsumable(p){
    switch(p.kind){
      case 'health': return player.medkits < game.maxMedkits();
      case 'armor': return player.armor < 100;
      case 'ammo': {
        for(const w of player.weapons){
          const d=CI.WEAPONS[w.id];
          if(!d||d.heat||w.reserve===Infinity) continue;
          if(w.reserve < (d.reserve||0)*2) return true;
        }
        return player.grenades<9 || player.mines<9;
      }
      case 'grenade': return player.grenades < 9;
      case 'mine': return player.mines < 9;
      default: return true;
    }
  }

  function updatePickups(dt){
    for(let i=pickups.length-1;i>=0;i--){
      const p=pickups[i];
      p.age+=dt;
      if(p.age>=p.life){ if(p.group.parent) p.group.parent.remove(p.group); pickups.splice(i,1); continue; }
      const grounded=['weapon','health','armor','ammo','grenade','mine','mushroom'].includes(p.kind);
      p.group.position.y=p.baseY+(grounded?0:Math.sin(game.time*2.1+p.pos.x*0.3)*0.07);
      if(!grounded) p.group.rotation.y+=dt*0.65;
      const d=Math.hypot(player.pos.x-p.pos.x,player.pos.z-p.pos.z);
      if(p.kind!=='weapon' && d<1.6 && canTakeConsumable(p)){
        takeConsumable(p);
        if(p.group.parent) p.group.parent.remove(p.group);
        pickups.splice(i,1); continue;
      }
      if(p.kind==='weapon' && d<1.6){
        takeWeaponPickup(p);
        continue;
      }
    }
    // workbench interaction (campfire / cabins)
    let bench=null, benchD=999;
    for(const b of (CI.World.workbenches||[])){
      const bd=Math.hypot(player.pos.x-b.x,player.pos.z-b.z);
      if(bd<(b.r||2.6) && bd<benchD){ bench=b; benchD=bd; }
    }
    // portal interaction: the portal pulls the gnome in once it has charged
    const pr=CI.World.portal;
    const pd=pr?Math.hypot(player.pos.x-pr.pos.x,player.pos.z-pr.pos.z):999;
    if(pr && pr.active && pr.ready && pd<3.1){
      interactTarget={type:'portal'};
      CI.UI.setInteract('ПОРТАЛ ОТКРЫТ · ВХОД');
      finishGame(true);
    } else if(pr && pr.active && !pr.ready && pd<3.6){
      interactTarget=null;
      const left=Math.max(0,Math.ceil((1-(pr.charge||0))*(pr.chargeDur||20)));
      CI.UI.setInteract('ПОРТАЛ КОПИТ СИЛУ: '+left+' с');
    } else if(bench){
      interactTarget={type:'workbench',bench};
      CI.UI.setInteract('ВЕРСТАК · '+bench.label);
    } else {
      interactTarget=null;
      CI.UI.setInteract(null);
    }
  }

  function takeConsumable(p){
    if(p.kind==='health'){
      // Stored in the backpack; press H to heal +40 HP at a convenient moment.
      if(player.medkits>=game.maxMedkits()) return;
      player.medkits++;
      CI.UI.notify('+1 АПТЕЧКА (H)',false);
      CI.Audio.sfx('pickup');
    } else if(p.kind==='armor'){
      const before=player.armor;
      player.armor=Math.min(100,player.armor+50);
      if(player.armor>before){ CI.UI.notify('+'+Math.round(player.armor-before)+' БРОНИ',false); CI.Audio.sfx('armor'); }
    } else if(p.kind==='ammo'){
      let got=false;
      for(const w of player.weapons){
        const d=CI.WEAPONS[w.id];
        if(!d||d.heat) continue;
        if(w.reserve===Infinity) continue;
        const cap=(d.reserve||0)*2;
        if(w.reserve<cap){ w.reserve=Math.min(cap,w.reserve+d.mag); got=true; }
      }
      if(player.grenades<9){ player.grenades=Math.min(9,player.grenades+1); got=true; }
      if(player.mines<9){ player.mines=Math.min(9,player.mines+1); got=true; }
      if(got){ CI.UI.notify('ПАТРОНЫ',false); CI.Audio.sfx('pickup'); }
    } else if(p.kind==='grenade'){
      player.grenades=Math.min(9,player.grenades+2);
      CI.UI.notify('+2 ГРАНАТЫ',false); CI.Audio.sfx('pickup');
    } else if(p.kind==='mine'){
      player.mines=Math.min(9,player.mines+1);
      CI.UI.notify('+1 МИНА',false); CI.Audio.sfx('pickup');
    } else if(p.kind==='mushroom'){
      const kind=(p.meta&&p.meta.mushroom)||'flyAgaric';
      if(kind==='flyAgaric'){
        // restores health to 100, grants a short shield and makes the camera
        // sway like a drunk gnome for a minute
        player.health=100;
        player.invuln=Math.max(player.invuln,10);
        player.mushDrunk=60;
        CI.UI.notify('МУХОМОР: ЗДОРОВЬЕ 100 · ЩИТ 10 с · ЭКРАН ПЛЫВЁТ',false,true);
        CI.Audio.sfx('pickup_weapon',{gain:0.75});
      } else if(kind==='chanterelle'){
        // +1 HP per second for a minute, no screen effects
        player.mushRegen=60;
        CI.UI.notify('ЛИСИЧКА: +1 ЗДОРОВЬЯ В СЕКУНДУ НА 60 с',false,true);
        CI.Audio.sfx('pickup',{gain:1});
      } else {
        // +15% weapon damage for a minute, screen gets a slight tint
        player.mushDamage=60;
        CI.UI.notify('ПОГАНКА: +15% УРОНА ОРУЖИЯ НА 60 с',false,true);
        CI.Audio.sfx('pickup_weapon',{gain:0.65});
      }
    }
  }

  function takeWeaponPickup(p){
    if(!p || !p.weaponId) return false;
    const id=p.weaponId;
    const def=CI.WEAPONS[id];
    if(!def) return false;
    let existing=player.weapons.find(w=>w.id===id);
    if(existing){
      const cap=def.reserve===Infinity?0:(def.reserve||0)*2;
      if(existing.reserve!==Infinity && existing.reserve<cap){
        existing.reserve=Math.min(cap,existing.reserve+def.mag*2);
        CI.UI.notify('ПАТРОНЫ: '+def.short,false);
        CI.Audio.sfx('pickup');
      } else {
        // Everything is picked up: a spare weapon with a full ammo pool is
        // stripped for feathers instead of clogging the ground.
        const bonus=5;
        game.feathers+=bonus; game.stats.feathers+=bonus;
        CI.UI.notify('ДУБЛИКАТ РАЗОБРАН: +'+bonus+' ПЕРЬЕВ',false);
        CI.Audio.sfx('pickup',{gain:0.8});
      }
    } else {
      const st=weaponState(id);
      player.weapons.push(st);
      player.prevSlot=player.slot;
      player.slot=player.weapons.length-1;
      attachViewWeapon(id);
      CI.UI.notify('НОВОЕ ОРУЖИЕ: '+def.name,true,true);
      CI.Audio.sfx('pickup_weapon');
      game.stats.weaponDrops++;
    }
    if(p.group.parent) p.group.parent.remove(p.group);
    const i=pickups.indexOf(p); if(i>=0) pickups.splice(i,1);
    interactTarget=null; CI.UI.setInteract(null);
    return true;
  }

  // ------------------------------------------------------------
  // scoring / kills
  // ------------------------------------------------------------
  game.comboMult=function(){
    if(game.combo<=1) return 1;
    return Math.min(5, 1+(game.combo-1)*0.25);
  };

  function awardScore(points,pos,label){
    game.score+=points;
    if(pos) CI.UI.damageNumber(pos.clone(),points,false,false,true,label||('+'+U.fmt(points)));
  }

  function bumpCombo(){
    game.combo++;
    game.comboTimer=3.2;
    game.stats.bestCombo=Math.max(game.stats.bestCombo,game.comboMult());
  }

  game.onEnemyKilled=function(enemy,opts={}){
    const source=opts.source||'enemy';
    if(source==='player'){
      game.stats.kills++;
       if(enemy.T.kind==='turkey') game.stats.turkeys++;
       else if(enemy.T.kind==='goose') game.stats.geese++;
       else game.stats.chickens++;
      if(opts.headshot) game.stats.headshots++;
      bumpCombo();
      const mult=game.comboMult()*(opts.headshot?1.5:1);
      const pts=Math.round(enemy.T.score*mult);
      game.stats.combatScore+=pts;
      awardScore(pts,new THREE.Vector3(enemy.pos.x,1.1,enemy.pos.z));
      const feat=Math.max(1,Math.round((enemy.T.score/25)*(opts.headshot?1.5:1)*(enemy.T.elite?1.6:1)))+(player.perks.feathers||0);
      game.feathers+=feat; game.stats.feathers+=feat;
       const label = enemy.T.kind==='turkey'?'ИНДЕЙКА':(enemy.T.kind==='goose'?'ГУСЬ':'КУРИЦА');
      CI.UI.killfeed(`<b>${enemy.T.name}</b> ${opts.headshot?'· В ГОЛОВУ':''} · +${U.fmt(pts)}`);
      rollLoot(enemy);
    }
    if(enemy.T.elite){
      const sig=enemy.sigil;
      if(sig && sig.elite===enemy){
        sig.elite=null;
        sig.shielded=false;
        if(sig.data){ sig.data.shield.visible=false; sig.data.shieldGeo.visible=false; }
        CI.UI.notify('СТРАЖ ПАЛ. ПЕЧАТЬ УЯЗВИМА!',true,true);
        CI.Audio.sfx('sigil_break',{pos:{x:sig.x,y:1,z:sig.z},gain:0.8});
        // reward cache
        spawnPickup('health',new THREE.Vector3(sig.x+1.6,(sig.y||0),sig.z+1.2));
        spawnPickup('ammo',new THREE.Vector3(sig.x-1.4,(sig.y||0),sig.z+0.6));
        spawnPickup('armor',new THREE.Vector3(sig.x+0.2,(sig.y||0),sig.z-1.8));
        if(source!=='player') dropWeaponAt(enemy,true);
      }
      if(game.bossTarget===enemy){ game.bossTarget=null; CI.Audio.setBoss(false); }
      if(enemy.T.boss){
        CI.UI.notify('ВЕЛИКИЙ ГОБЛЕР ПАЛ',true,true);
      }
    }
    lastCombatTime=game.time;
  };

  function carriedPlayerWeapon(enemy){
    const map={
      mp40:'mp40',mg:'mp40',gp25:'gp25',ak47:'gp25',m1garand:'m1garand',shotgun:'shotgun',
      minigun:'minigun',dshk:'dshk',mg42:'dshk',rocket:'rpg',rocket_barrage:'autolauncher',
      laser_sniper:'laser',twin_laser:'laser',plasma_mortar:'mortar',naval:'naval',boss:'naval'
    };
    const id=map[enemy.T.weapon];
    return id&&CI.WEAPONS[id]?id:null;
  }

  function rollLoot(enemy){
    const isLargeBird=enemy.T.kind==='turkey'||enemy.T.kind==='goose';
    const carried=carriedPlayerWeapon(enemy);
    game.stats.killNoWeapon++;
    let chance=(isLargeBird?0.3:0.12)+(carried?0.06:0);
    if(game.stats.killNoWeapon>=7) chance=1;
    if(Math.random()<chance || enemy.T.elite){
      game.stats.killNoWeapon=0;
      dropWeaponAt(enemy,!!enemy.T.elite);
    }
    if(Math.random()<(isLargeBird?0.3:0.19)) spawnPickup('ammo',lootPos(enemy));
    if(Math.random()<(player.health<55?0.28:(isLargeBird?0.12:0.07))) spawnPickup('health',lootPos(enemy));
    if(Math.random()<(isLargeBird?0.15:0.08)) spawnPickup('armor',lootPos(enemy));
    if(Math.random()<0.04) spawnPickup('grenade',lootPos(enemy));
    if(Math.random()<0.03) spawnPickup('mine',lootPos(enemy));
  }
  function lootPos(enemy){
    const a=Math.random()*6.28, r=0.5+Math.random()*0.7;
    return new THREE.Vector3(enemy.pos.x+Math.cos(a)*r,0,enemy.pos.z+Math.sin(a)*r);
  }

  function dropWeaponAt(enemy,elite){
    let tier;
    if(enemy.T.boss) tier='legendary';
    else if(elite) tier=Math.random()<0.4?'legendary':'epic';
    else if(enemy.T.kind==='turkey'||enemy.T.kind==='goose') tier=Math.random()<0.35?'epic':'rare';
    else {
      const r=Math.random();
      if(r<0.82) tier='common'; else if(r<0.97) tier='rare'; else if(r<0.998) tier='epic'; else tier='legendary';
    }
    let table=(CI.WEAPON_DROPS[tier]||CI.WEAPON_DROPS.common).slice();
    if(enemy.T.boss){ table=['naval','laser','autolauncher','rpg']; }
    else if(elite){
      if(enemy.typeId==='colonel') table=['minigun','dshk','rpg','autolauncher'];
      else if(enemy.typeId==='mortar') table=['laser','autolauncher','rpg','naval'];
      else table=CI.WEAPON_DROPS.legendary;
    }
    // never drop the starter pistol: it would be a wasted pickup
    table=table.filter(id=>id!=='pistol');
    const carried=carriedPlayerWeapon(enemy);
    if(carried&&carried!=='pistol'&&Math.random()<(elite?0.82:(enemy.T.kind==='turkey'||enemy.T.kind==='goose'?0.78:0.68))){
      table=[carried];
    }
    if(!table.length) return;
    // prefer weapons the player doesn't own yet
    const unowned=table.filter(id=>!player.weapons.some(w=>w.id===id));
    const pickFrom=unowned.length?unowned:table;
    const id=U.choice(pickFrom);
    if(id==='grenade'){ spawnPickup('grenade',enemy.pos); return; }
    if(id==='mine'){ spawnPickup('mine',enemy.pos); return; }
    spawnPickup('weapon',enemy.pos,id,{tier});
  }

  // ------------------------------------------------------------
  // sigils / portal
  // ------------------------------------------------------------
  game.damageSigil=function(sig,amount){
    if(!sig || sig.destroyed) return;
    if(sig.shielded){ CI.UI.notify('ПЕЧАТЬ ЗАЩИЩЕНА — УБЕЙТЕ СТРАЖА',true); return; }
    sig.hp-=amount;
    game.stats.damageDealt+=Math.round(amount);
    sig.hitTimer=0.25;
    CI.UI.damageNumber(new THREE.Vector3(sig.x,(sig.y||0)+2.0,sig.z),Math.round(amount),false,false,false);
    if(sig.hp<=0){
      sig.hp=0; sig.destroyed=true; sig.shielded=false;
      game.stats.sigils++;
      game.stats.sigilScore+=1500;
      awardScore(1500,new THREE.Vector3(sig.x,(sig.y||0)+2,sig.z));
      CI.Effects.explosion(new THREE.Vector3(sig.x,(sig.y||0)+1.5,sig.z),1.7,0xff9a4a);
      CI.Effects.featherBurst(new THREE.Vector3(sig.x,(sig.y||0)+1.5,sig.z),0x8c6a3a,18,1.2);
      CI.Audio.sfx('sigil_break',{pos:{x:sig.x,y:1,z:sig.z},gain:1});
      CI.UI.killfeed(`<b>${sig.name}</b> РАЗРУШЕНА · +1 500`);
       // loot cache
       const lvl=sig.id===0?'rare':(sig.id===1?'epic':'legendary');
       const table=CI.WEAPON_DROPS[lvl]||CI.WEAPON_DROPS.rare;
       const firearms=table.filter(id=>id!=='grenade'&&id!=='mine');
       spawnPickup('weapon',new THREE.Vector3(sig.x+1.5,(sig.y||0),sig.z+1.0),U.choice(firearms),{tier:lvl});
      spawnPickup('health',new THREE.Vector3(sig.x-1.3,(sig.y||0),sig.z+1.3));
      spawnPickup('ammo',new THREE.Vector3(sig.x+0.4,(sig.y||0),sig.z-1.5));
      CI.UI.notify('ПЕЧАТЬ РАЗРУШЕНА ('+game.stats.sigils+'/3)',true,true);
      if(game.stats.sigils>=3){
        activatePortal();
      } else {
        CI.Audio.sfx('objective',{gain:0.8});
      }
    }
  };

  function activatePortal(){
    const pr=CI.World.portal;
    if(!pr || pr.active) return;
    pr.active=true; pr.energy=3;
    pr.activatedTime=0;
    pr.charge=0; pr.chargeDur=20; pr.ready=false; pr.bonusGiven=false;
    CI.UI.notify('ПОРТАЛ ПРОБУЖДЁН',true,true);
    CI.UI.notify('УДЕРЖИВАЙТЕ ПОРТАЛ 20 с — ОН КОПИТ СИЛУ',true,false);
    CI.Audio.sfx('portal_open',{gain:1});
    CI.Effects.portalBurst(new THREE.Vector3(pr.pos.x,1.5,pr.pos.z),0x66ffe0,40);
    finalWaveAt=game.time+2.5;
    finalWaveSpawned=false;
    CI.Audio.setBoss(false);
  }

  function updateObjective(){
    const sigs=CI.World.sigils;
    const pr=CI.World.portal;
    if(pr && pr.active){
      const d=Math.round(Math.hypot(pr.pos.x-player.pos.x,pr.pos.z-player.pos.z));
      if(pr.ready){
        game.objective={text:'ПОРТАЛ ОТКРЫТ — УХОДИТЕ',sub:'Портал под корнями · '+d+' м'+(game.endless?' · бесконечная охота':'')};
      } else {
        const left=Math.max(0,Math.ceil((1-(pr.charge||0))*(pr.chargeDur||20)));
        game.objective={text:'ОБОРОНА ПОРТАЛА',sub:'Открытие через '+left+' с · кур: '+CI.Enemies.countAlive()+(d<90?' · '+d+' м':'')};
      }
      return;
    }
    if(game.endless){
      game.objective={text:'БЕСКОНЕЧНАЯ ОХОТА',sub:'Волна '+game.wave+' · кур: '+CI.Enemies.countAlive()};
      return;
    }
    let near=null, nd=1e9;
    for(const s of sigs){
      if(s.destroyed) continue;
      const d=Math.hypot(s.x-player.pos.x,s.z-player.pos.z);
      if(d<nd){ nd=d; near=s; }
    }
    if(near && nd<30 && near.elite && near.elite.alive){
      game.objective={text:'УБЕЙТЕ СТРАЖА ПЕЧАТИ',sub:near.elite.T.name+' · '+Math.round(nd)+' м'};
    } else if(near && !near.shielded && nd<32){
      game.objective={text:'РАЗРУШЬТЕ ПЕЧАТЬ',sub:near.name+' · '+Math.round(nd)+' м'};
    } else {
      game.objective={text:'НАЙДИТЕ ТРИ ПЕЧАТИ',sub:'Печати: '+game.stats.sigils+' / 3'+(near?' · ближайшая '+Math.round(nd)+' м':'')};
    }
  }

  // ------------------------------------------------------------
  // enemy spawns / waves
  // ------------------------------------------------------------
  function spawnInitialFlock(){
    const flock=['rhode','leghorn','cornish','australorp','silkie','polish','frizzle',
      'rifleman','commando','shotgunner','pistoleer','mp40raider','heavyGunner','bronze','white'];
    const origin=player.pos;
    const forwardAngle=Math.atan2(-Math.cos(player.yaw),-Math.sin(player.yaw));
    for(let i=0;i<flock.length;i++){
      let candidate=null;
      const baseAngle=forwardAngle+(i/(flock.length-1)-0.5)*2.1;
      for(let tries=0;tries<24;tries++){
        const angle=baseAngle+(Math.random()-.5)*0.28;
        const radius=54+Math.random()*14;
        const x=origin.x+Math.cos(angle)*radius, z=origin.z+Math.sin(angle)*radius;
        if(!CI.World.isInBounds(x,z)||CI.World.isWaterAt(x,z)||CI.World.distToPath(x,z)<1.4) continue;
        candidate={x,z}; break;
      }
      if(candidate){
        const {x,z}=candidate;
        CI.Enemies.queueSpawn(flock[i],x,z,{home:new THREE.Vector3(x,CI.World.height(x,z),z)});
      }
    }
  }

  function spawnCabinSupplies(){
    for(const cabin of CI.World.cabins||[]){
      const list=cabin.loots||(cabin.loot?[cabin.loot]:[]);
      for(const l of list){
        const p=spawnPickup(l.kind,new THREE.Vector3(l.x,CI.World.height(l.x,l.z),l.z),l.weaponId,l);
        if(p){
          // Cabin floorboards are slightly raised above the terrain.
          p.baseY=cabin.y+0.29;
          p.pos.y=p.baseY;
          p.group.position.y=p.baseY;
        }
      }
    }
  }

  function spawnCampWeapon(){
    const x=-4.1,z=22.8;
    spawnPickup('weapon',new THREE.Vector3(x,CI.World.height(x,z),z),'shotgun',{tier:'common',source:'camp'});
  }

  // Random wild mushrooms pop up around the gnome from time to time.
  // Walking over one applies its one-minute buff (see takeConsumable).
  function updateMushrooms(dt){
    mushTimer-=dt;
    if(mushTimer>0) return;
    mushTimer=U.rand(20,42);
    let alive=0;
    for(const p of pickups) if(p.kind==='mushroom') alive++;
    if(alive>=4) return;
    for(let tries=0;tries<28;tries++){
      const a=Math.random()*Math.PI*2, r=9+Math.random()*20;
      const x=player.pos.x+Math.cos(a)*r, z=player.pos.z+Math.sin(a)*r;
      if(!CI.World.isInBounds(x,z) || CI.World.isWaterAt(x,z)) continue;
      const kind=U.choice(['flyAgaric','chanterelle','toadstool']);
      spawnPickup('mushroom', new THREE.Vector3(x,0,z), null, {mushroom:kind});
      return;
    }
  }

  function updateWaves(dt){
    if(game.state!=='playing') return;
    game.difficulty=Math.min(game.endless?1.9:1.3,game.time/300+game.wave*0.04);
    const bossActive=!!(game.bossTarget && game.bossTarget.alive);
    if(bossActive){
      // Boss/elite fight: hold the regular wave timer and keep a breather
      // after the guardian falls instead of stacking the whole flock on top.
      game.nextWave=Math.max(game.nextWave||8,8);
    } else if(game.nextWave>0) game.nextWave-=dt;
    const portalNow=CI.World.portal;
    if(game.nextWave<=0 && CI.Enemies.countAlive()<15 && !bossActive && !(portalNow&&portalNow.active)){
      game.wave++;
      game.nextWave=Math.max(game.endless?20:30,47-game.wave*(game.endless?1.9:1.6));
      const n=Math.min(game.endless?11:9,4+Math.floor(game.wave*0.9));
      const forwardAngle=Math.atan2(-Math.cos(player.yaw),-Math.sin(player.yaw));
      const a=forwardAngle+(Math.random()-.5)*1.8, r=58+Math.random()*12;
      const center=new THREE.Vector3(player.pos.x+Math.cos(a)*r,0,player.pos.z+Math.sin(a)*r);
      if(!CI.World.isInBounds(center.x,center.z)) center.set(player.pos.x,0,player.pos.z);
      CI.Enemies.spawnWave(n,center,14,game.wave,{minDistance:48});
      game.combatMusicUntil=game.time+34;
      CI.Audio.waveSwell();
      CI.UI.notify('СТАЯ ПРИБЛИЖАЕТСЯ · ВОЛНА '+game.wave+(game.endless?' · БЕСКОНЕЧНАЯ ОХОТА':''),true,false);
      CI.Audio.sfx('gobble_hurt',{pos:center,gain:0.7,pitch:0.9});
    }
    // portal siege: hold out while the portal gathers power
    const pr=CI.World.portal;
    if(pr && pr.active && !pr.ready){
      pr.charge=Math.min(1,(pr.charge||0)+dt/Math.max(0.1,pr.chargeDur||20));
      if(pr.charge>=1){
        pr.ready=true;
        CI.UI.notify('ПОРТАЛ ОТКРЫТ — МОЖНО УХОДИТЬ',true,true);
        CI.Audio.sfx('portal_open',{gain:1});
        CI.Effects.portalBurst(new THREE.Vector3(pr.pos.x,1.5,pr.pos.z),0x66ffe0,36);
        if(!pr.bonusGiven && CI.Enemies.countAlive()===0){
          pr.bonusGiven=true;
          game.stats.portalBonus=1500;
          game.stats.combatScore+=1500;
          awardScore(1500,new THREE.Vector3(pr.pos.x,2.2,pr.pos.z),'+1500 ЧИСТЫЙ ОТХОД');
          CI.UI.notify('ЧИСТЫЙ ОТХОД: +1500',true,true);
        }
      }
    }
    // sigil proximity
    for(const s of CI.World.sigils){
      if(s.destroyed || s.triggered) continue;
      const d=Math.hypot(s.x-player.pos.x,s.z-player.pos.z);
      if(d<25){
        CI.Enemies.triggerSigil(s);
        CI.Audio.sfx('objective',{gain:0.8});
      }
    }
    if(!finalWaveSpawned && finalWaveAt>0 && game.time>finalWaveAt){
      finalWaveSpawned=true;
      CI.Enemies.triggerFinalWave(player.pos.clone());
      game.combatMusicUntil=game.time+40;
      CI.Audio.waveSwell();
      CI.UI.notify('ПОСЛЕДНИЙ НАЛЁТ',true,true);
      CI.Audio.sfx('gobble_hurt',{pos:player.pos,gain:1,pitch:0.7});
    }
    // boss bar cleanup
    if(game.bossTarget){
      if(!game.bossTarget.alive || Math.hypot(game.bossTarget.pos.x-player.pos.x,game.bossTarget.pos.z-player.pos.z)>58){
        game.bossTarget=null; CI.Audio.setBoss(false);
      }
    }
  }

  // ------------------------------------------------------------
  // damage
  // ------------------------------------------------------------
  game.damagePlayer=function(amount,opts={}){
    if(game.state!=='playing' || player.invuln>0) return;
    const resist=Math.max(0.6,1-0.1*((player.perks&&player.perks.resist)||0));
    amount=Math.max(1,Math.round(amount*resist));
    let dmg=amount;
    if(player.armor>0){
      const absorb=Math.min(player.armor,dmg*0.6);
      player.armor-=absorb; dmg-=absorb;
    }
    player.health-=dmg;
    game.stats.damageTaken+=amount;
    player.invuln=0.1;
    player.recoilPitch+=0.008+amount*0.0005;
    game.combo=Math.max(0,game.combo-2);
    CI.Effects.addShake(0.08+amount*0.004);
    CI.UI.damageFlash();
    if(opts.pos && CI.UI.damageDirection) CI.UI.damageDirection(opts.pos);
    CI.Audio.sfx('hurt',{gain:0.8});
    lastCombatTime=game.time;
    if(player.health<=0){
      player.health=0;
      finishGame(false);
    }
  };

  game.addRecoil=function(pitch,yaw,shake){
    player.recoilPitch+=pitch;
    player.recoilYaw+=yaw;
    if(shake){ CI.Effects.addShake(shake); }
    player.viewKick=Math.min(1.4,player.viewKick+0.8);
  };
  game.addDamageNumber=function(pos,val,head,heal,score,label){
    CI.UI.damageNumber(pos,val,head,heal,score,label);
  };
  game.hitFeedback=function(head){ CI.UI.hit(head); };
  game.notify=function(text,warn,big){ CI.UI.notify(text,warn,big); };
  game.setBoss=function(e){
    if(e===game.bossTarget) return;
    game.bossTarget=e;
    CI.Audio.setBoss(!!e);
    if(e) CI.UI.notify(e.T.name,true,true);
  };
  game.onPlayerShot=function(def){
    player.flashTime=0.055;
    player.swayX+=(Math.random()-.5)*0.04;
    lastCombatTime=game.time;
    if(def.type==='naval') CI.Effects.addShake(0.25);
  };
  game.onReloadStart=function(){};
  game.onReloadEnd=function(){};
  game.onGrenadeThrown=function(){};
  game.onMinePlaced=function(){};

  // ------------------------------------------------------------
  // main loop
  // ------------------------------------------------------------
  function animate(now){
    requestAnimationFrame(animate);
    if(!last) last=now;
    const dt=Math.min(0.05,Math.max(0.0001,(now-last)/1000));
    last=now;
    if(game.state==='loading') return;
    if(game.state==='menu'){
      updateMenuCamera(dt);
      CI.World.update(dt,now/1000,new THREE.Vector3(0,0,12));
      CI.Effects.update(dt*0.6);
      render(1);
      return;
    }
    if(game.state==='paused'){
      render(1);
      return;
    }
    if(game.state==='ended'){
      deathT+=dt;
      // let effects fade, keep scene
      CI.Effects.update(dt);
      CI.World.update(dt,now/1000,player.pos);
      if(deathT<3){
        camera.rotation.x=U.lerp(camera.rotation.x,-0.5,dt*1.6);
        camera.position.y=U.lerp(camera.position.y,0.4,dt*1.2);
      }
      render(1);
      return;
    }
    // playing
    if(CI.UI.isMapOpen && CI.UI.isMapOpen()){
      // reading the map pauses the simulation instead of letting the flock
      // walk up while the player studies the route
      CI.Combat.triggerDown=false;
      CI.UI.update(0);
      render(1);
      return;
    }
    game.time+=dt;
    hintTimer-=dt;
    if(hintTimer<=0){ const hb=document.getElementById('hint-bar'); if(hb && game.settings.hints) hb.style.opacity='0.25'; }
    if(game.comboTimer>0){
      game.comboTimer-=dt;
      if(game.comboTimer<=0){ game.combo=0; }
    }
    updatePlayer(dt);
    updateCamera(dt);
    CI.Combat.update(dt);
    CI.Enemies.update(dt);
    CI.World.update(dt,now/1000,player.pos);
    CI.Effects.update(dt);
    updatePickups(dt);
    updateMushrooms(dt);
    updateWaves(dt);
    updateObjective();
    if(game.settings.hints && hintStage<HINT_STEPS.length && game.time>=HINT_STEPS[hintStage].t){
      CI.UI.notify(HINT_STEPS[hintStage].text,false,false);
      hintStage++;
    }
    // combat music
    let inCombat=game.time-lastCombatTime<5 || game.time<(game.combatMusicUntil||0);
    if(!inCombat){
      for(const e of game.enemies){
        if(e.alive && e.aggro && Math.hypot(e.pos.x-player.pos.x,e.pos.z-player.pos.z)<42){ inCombat=true; break; }
      }
    }
    CI.Audio.setCombat(inCombat);
    CI.UI.update(dt);
    CI.Combat.triggerPressed=false;
    if(game.bossTarget && !game.bossTarget.alive) game.setBoss(null);
    render(1);
  }

  function render(alpha){
    if(!renderer||!scene) return;
    renderer.clear();
    renderer.render(scene,camera);
    if(game.state==='playing'||game.state==='paused'){
      renderer.clearDepth();
      renderer.render(viewScene,viewCamera);
    }
  }

  // ------------------------------------------------------------
  // debug hooks
  // ------------------------------------------------------------
  game.debug={
    start:()=>game.startGame(true),
    spawn:(type,x,z)=>{ const e=CI.Enemies.spawn(type,x??player.pos.x+4,z??player.pos.z-4); return e; },
    spawnAll:()=>{ const types=Object.keys(CI.Enemies.TYPES); types.forEach((t,i)=>CI.Enemies.spawn(t,player.pos.x+Math.cos(i)*8,player.pos.z+Math.sin(i)*8)); },
    give:(id)=>{ const d=CI.WEAPONS[id]; if(!d) return; player.weapons.push({id,mag:d.mag,reserve:d.reserve}); player.slot=player.weapons.length-1; attachViewWeapon(id); },
    teleport:(x,z)=>{ player.pos.set(x,0,z); },
    finish:(win=true)=>finishGame(win),
    damagePlayer:(n)=>game.damagePlayer(n,{}),
    god:()=>{ player.health=100; player.armor=100; },
    heal:()=>{ player.health=100; player.armor=100; },
    setTime:(t)=>{ game.time=t; },
    setView:(yaw,pitch)=>{ player.yaw=yaw; player.pitch=pitch; },
    getState:()=>({state:game.state,score:game.score,time:game.time,health:player.health,enemies:CI.Enemies.countAlive(),sigils:game.stats.sigils,weapons:player.weapons.map(w=>w.id)}),
    skipToPortal:()=>{ player.pos.set(0,0,-72); player.yaw=0; },
    activatePortal:()=>{ for(const s of CI.World.sigils){ s.shielded=false; game.damageSigil(s,9999); } },
    readyPortal:()=>{ const pr=CI.World.portal; if(pr){ if(!pr.active) CI.game.debug.activatePortal(); pr.charge=0.999; } },
    giveFeathers:(n)=>{ game.feathers+=n; },
    killAll:()=>{ for(const e of game.enemies.slice()) if(e.alive) e.damage(99999,{source:'player'}); }
  };

  // ------------------------------------------------------------
  // boot
  // ------------------------------------------------------------
  window.addEventListener('error',(e)=>{
    if(!renderer){ try{ CI.UI.fatal(e.message+'\n'+(e.error&&e.error.stack||'')); }catch(_){} }
  });
  if(document.readyState==='complete' || document.readyState==='interactive'){
    setTimeout(boot,30);
  } else {
    window.addEventListener('DOMContentLoaded',()=>setTimeout(boot,30));
  }
})();
