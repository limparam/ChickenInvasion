/* ============================================================
   CHICKEN INVASION — HUD, compass, menus, score tables
   ============================================================ */
(function(){
  const CI = window.CI = window.CI || {};
  const U = CI.Utils;
  const UI = CI.UI = {};

  let g=null;
  const el={};
  const markers=[];
  let lastWeaponSig='';
  let lastBuffsSig='';
  let mapOpen=false, mapTrackT=0;
  const MAP_SIZE=64, MAP_RANGE=220;
  let mapExplored=new Uint8Array(MAP_SIZE*MAP_SIZE);
  let compassBuilt=false;
  let objectivesOpen=false;
  let scoreSaveIndex=-1;
  const BESTIARY_JOKES={
    rhode:'Считает мясницкий тесак универсальным инструментом. В споре ставит точку — обычно тесаком.',
    leghorn:'Дробовик заряжен яйцами. Завтрак отменяется, особенно если он летит в тебя.',
    australorp:'Пулемётчик с чёрным оперением. Любит короткие очереди и длинные претензии.',
    brahma:'Очень крупная и очень серьёзная. Миниган не делает её быстрее — только убедительнее.',
    brahmaLaser:'Вместила две пушки, три очереди и ни капли сомнений. Диетологу не звонила.',
    silkie:'Маленькая, пушистая и с бомбой. Не гладить, особенно если пищит.',
    polish:'Причёска закрывает обзор, поэтому она целится лазером на слух.',
    frizzle:'Ракетница портит причёску, но Фриззл считает это приемлемой ценой.',
    cornish:'Дробь из перьев. Технически это всё ещё птица, практически — облако боли.',
    rifleman:'Егерь с M1 Garand. Перезарядку уважает, предупреждать о ней не будет.',
    commando:'Лесной спецназ с подствольником. Маскировка отличная, а вот чувство меры по части взрывчатки — нет.',
    shotgunner:'Подходит ближе, чем хотелось бы, и объясняет это дробовиком.',
    pistoleer:'Небольшой пистолет, большие амбиции. Стреляет чаще, чем попадает.',
    mp40raider:'MP40 и план отхода. Обычно план заканчивается у ближайшего дерева.',
    heavyGunner:'MG42 тяжёлый. Курица тоже. Совпадение? Она говорит, что нет.',
    henGunner:'Боевая несушка с MP40. Яйца оставила дома, патроны — нет.',
    henRifleman:'Белая курица с M1 Garand. Снеговая маскировка работает даже летом.',
    canonir:'Курица-канонир с настоящей корабельной пушкой. Корабль остался в порту, зато пушка при ней — и она очень хочет ею поделиться.',
    shieldbearer:'Щит есть, совести нет. Обходи с фланга или бей взрывом за спину — броня спереди держит почти всё.',
    medicHen:'Наседка-знахарка лечит стаю отваром из трав и искренней заботы. Убирай первой, пока все снова не стали здоровыми.',
    minerHen:'Курица-минёрша несёт на спине корзину с яйцами-ловушками. Яйца взрываются, если подойти поближе.',
    berserker:'Петух-берсерк впадает в ярость на низком здоровье. В ярости он быстрее, злее и гораздо менее разговорчив.',
    sharpshooter:'Снайпер на насесте почти не двигается с места, зато ведёт прицел долго и стреляет очень больно.',
    wildTurkey:'Дикая индейка с винтовкой. В лесу теперь охотник — это ты.',
    gooseRusher:'Гусь предпочитает ближний бой. Переговоры обычно заканчиваются шипением.',
    gooseMarksman:'Снежный гусь-снайпер. Белый камуфляж и абсолютное отсутствие скромности.',
    gooseRaider:'Налётчик с MP40. При виде добычи забывает, что умеет летать.',
    bronze:'Бронзовая индейка с MG42. Перья парадные, очередь совсем не парадная.',
    white:'Широкогрудая и двухлазерная. Считает один луч дурным тоном.',
    bourbon:'Ракетный залп с бурбонским характером. Не предлагай ей вести машину.',
    slate:'Плазменный миномётчик. Если услышал залп — не стой и не любуйся.',
    colonel:'Полковник Клюв. Звание настоящее, штаб — ближайшая куриная стая.',
    mortar:'Мортирщик Гобл. Навесная траектория — потому что прямой путь слишком прост.',
    gobbler:'Великий Гоблер. У него несколько фаз и ни одной фазы раскаяния.'
  };
  const BESTIARY_WEAPONS={
    melee:'Мясницкий тесак и клюв',shotgun:'Дробовик / яйца',mg:'Пулемёт',
    minigun:'Миниган M134',bomb:'Бомба на спине',laser_sniper:'Лазерная винтовка',
    rocket:'Ракетница',m1garand:'M1 Garand',ak47:'Подствольный гранатомёт «ВОГ-25»',
    gp25:'Подствольный гранатомёт «ВОГ-25»',pistol:'Пистолет',
    mp40:'MP40',mg42:'MG42',dshk:'MG42',twin_laser:'Двойной лазер',
    rocket_barrage:'Ракетный залп',plasma_mortar:'Миномёт M224 (плазменные мины)',boss:'Босс-арсенал',
    naval:'Корабельная пушка',healer:'Пистолет и лечебный отвар',miner:'Пистолет и яйца-ловушки'
  };
  const ARMORY_ORDER=['pistol','shotgun','double','mp40','m1garand','minigun','dshk','gp25','rpg','autolauncher','mortar','laser','naval','grenade','mine'];
  const ARMORY_NOTES=[
    {glyph:'✚', title:'АПТЕЧКА В РЮКЗАКЕ', type:'СНАРЯЖЕНИЕ', tag:'КЛАВИША H',
     text:'Аптечки больше не тратятся на полном здоровье: они лежат в рюкзаке (2 места, до 4 на верстаке). H — выпить и восстановить 40 здоровья в удобный момент.'},
    {glyph:'▣', title:'БРОНЯ И ПАТРОНЫ', type:'СНАРЯЖЕНИЕ', tag:'БЕЗ ПОТЕРЬ',
     text:'Броня принимает на себя 60% урона, пока не кончится. Броня, патроны и гранаты подбираются только при реальной пользе — полный запас остаётся лежать на земле.'},
    {glyph:'✦', title:'ПЕРЬЯ И ВЕРСТАК', type:'ПРОГРЕССИЯ', tag:'УЛУЧШЕНИЯ',
     text:'Каждая побеждённая птица роняет перья. На верстаке у костра в лагере и в избушках покупаются улучшения: урон, перезарядка, стойкость, слоты оружия и места под аптечки.'},
    {glyph:'◎', title:'АВТОПОДБОР ОРУЖИЯ', type:'ПРАВИЛА', tag:'ВЕСЬ АРСЕНАЛ',
     text:'Любое оружие подбирается автоматически при приближении — E нужен только для верстака и портала. Ограничения слотов нет: весь арсенал всегда с собой, а внизу экрана видны все стволы. Дубликат пополняет боезапас, а при полном запасе разбирается на перья. Q — вернуться к прошлому стволу.'},
    {glyph:'⌖', title:'МАРКЕР ПАДЕНИЯ', type:'ПРИЦЕЛ', tag:'МИНОМЁТЫ',
     text:'У миномёта M224, ВОГ-25 и корабельной пушки при прицеливании появляется круг на земле: точка падения снаряда и радиус взрыва. Прицел ПКМ делает маркер ярче.'},
    {glyph:'☄', title:'БОЛЬШИЕ ВЗРЫВЫ', type:'ТАКТИКА', tag:'ОСКОЛКИ',
     text:'Свои гранаты, мины и тяжёлые снаряды бьют и по гному — на 18% урона в эпицентре. Вражеские взрывы задевают и кур: бомбисты отлично прореживают свою же стаю.'}
  ];
  const ARMORY_TYPE={
    pistol:'ПИСТОЛЕТ',shotgun:'ДРОБОВИК',double:'ДРОБОВИК',
    mp40:'ПИСТОЛЕТ-ПУЛЕМЁТ',m1garand:'ВИНТОВКА',minigun:'ПУЛЕМЁТ',dshk:'ПУЛЕМЁТ',
    gp25:'ГРАНАТОМЁТ',rpg:'ГРАНАТОМЁТ',autolauncher:'РАКЕТНИЦА',mortar:'МИНОМЁТ',
    laser:'ЛАЗЕР',naval:'ПУШКА',grenade:'ГРАНАТА',mine:'МИНА'
  };
  const ARMORY_RARITY={starter:'СТАРТОВОЕ',common:'ОБЫЧНОЕ',rare:'РЕДКОЕ',epic:'ЭПИЧЕСКОЕ',legendary:'ЛЕГЕНДАРНОЕ'};
  const ARMORY_JOKES={
    pistol:'Верный M1911. Патроны в нём заканчиваются только в теории: гном просто не умеет считать до конца.',
    shotgun:'Девять дробин в упор. После выстрела от курицы остаётся облако, перо и лёгкий запах супа.',
    double:'Два ствола, тринадцать картечин в залпе. Перезарядка долгая, зато результат в ней не нуждается.',
    mp40:'Трещотка на 32 патрона. Точно не попадает, зато делает это очень убедительно и очень часто.',
    m1garand:'Восемь патронов, точный выстрел и пафосный «пинг» на весь лес. Куры слышат его и начинают нервничать.',
    minigun:'Сначала жужжит, потом перестаёт быть тихо. Куры называют это «шоу, которое нельзя пропустить».',
    dshk:'MG42, она же «пила». Пятьдесят патронов в ленте и ноль сожалений: пробивает двух кур и одну берёзу за раз.',
    gp25:'Десять 40-мм ВОГов под стволом. Радиус поражения — шесть метров, радиус уважения — сто двадцать. Маркер на земле покажет, куда именно прилетит ВОГ.',
    rpg:'Классика жанра. Главное — не стрелять в упор. Второе главное — тоже не стрелять в упор.',
    autolauncher:'Шесть труб и одна проблема: кур слишком много. Решение тоже есть, и его шесть — ракет.',
    mortar:'Ручной 60-мм миномёт. Одна мина — и поляна стала тише. Навесная траектория: за ёлкой не спрячешься. Круг на земле показывает точку падения и радиус — останется только нажать курок.',
    laser:'Зелёные лучи, как в кино. Перегревается, если держать долго, и остывает быстрее, чем куры придумывают новый план.',
    naval:'Чугунное ядро и три выстрела на всё. Радиус — тринадцать метров. Гномы уверяют, что это «компактненько». Маркер падения покажет, кого накроет.',
    grenade:'Осколочная граната. Широкий радиус поражения, узкий круг друзей. Бросай и не заглядывай.',
    mine:'Направленная мина «Клеймор». Куры очень удивляются. Один раз. Потом удивляются соседние куры.'
  };

  function $(id){ return document.getElementById(id); }

  UI.init=function(game){
    g=game;
    el.hud=$('hud');
    el.menu=$('menu');
    el.pause=$('pause');
    el.settings=$('settings');
    el.bestiary=$('bestiary-panel');
    el.bestiaryGrid=$('bestiary-grid');
    el.armory=$('armory-panel');
    el.armoryGrid=$('armory-grid');
    el.workbench=$('workbench-panel');
    el.workbenchList=$('workbench-list');
    el.workbenchFeathers=$('workbench-feathers');
    el.endlessBtn=$('btn-endless');
    el.scores=$('scores-panel');
    el.end=$('end');
    el.loading=$('loading');
    el.score=$('score');
    el.combo=$('combo');
    el.comboFill=$('combo-fill');
    el.objective=$('objective');
    el.objectiveSub=$('objective-sub');
    el.bossBar=$('boss-bar');
    el.bossName=$('boss-name');
    el.bossFill=$('boss-fill');
    el.healthFill=$('health-fill');
    el.healthText=$('health-text');
    el.armorFill=$('armor-fill');
    el.armorText=$('armor-text');
    el.weaponName=$('weapon-name');
    el.ammoMag=$('ammo-mag');
    el.ammoReserve=$('ammo-reserve');
    el.ammoSep=$('ammo-sep');
    el.weaponSlots=$('weapon-slots');
    el.grenadeCount=$('grenade-count');
    el.mineCount=$('mine-count');
    el.medkitCount=$('medkit-count');
    el.feathers=$('feathers');
    el.damageDirs=$('damage-directions');
    el.mapOverlay=$('map-overlay');
    el.mapCanvas=$('map-canvas');
    el.mapStats=$('map-stats');
    el.crosshair=$('crosshair');
    el.hitmarker=$('hitmarker');
    el.reloadRing=$('reload-ring');
    el.reloadArc=$('reload-arc');
    el.notifications=$('notifications');
    el.killfeed=$('killfeed');
    el.interact=$('interact-prompt');
    el.interactText=$('interact-text');
    el.objectives=$('objectives-list');
    el.hitNumbers=$('hit-numbers');
    el.damageFlash=$('damage-flash');
    el.lowHealth=$('low-health');
    el.mushTint=$('mush-tint');
    el.buffs=$('buffs');
    el.compassStrip=$('compass-strip');
    el.compass=$('compass');
    el.scope=$('scope-overlay');
    el.hint=$('hint-bar');
    el.endKicker=$('end-kicker');
    el.endTitle=$('end-title');
    el.endQuote=$('end-quote');
    el.endCombat=$('end-combat');
    el.endSigils=$('end-sigils');
    el.endTimebonus=$('end-timebonus');
    el.endHealthbonus=$('end-healthbonus');
    el.endScore=$('end-score');
    el.endStats=$('end-stats');
    el.newRecord=$('new-record');
    el.nameEntry=$('name-entry');
    el.playerName=$('player-name');
    el.endScores=$('end-scores');
    el.scoresTableWrap=$('scores-table-wrap');
    el.scoresEmpty=$('scores-empty');
    el.pauseStats=$('pause-stats');
    el.loadingFill=$('loading-fill');
    el.loadingText=$('loading-text');

    buildCompass();
    bindSettings();
    bindButtons();
    UI.refreshScores();
    return UI;
  };

  // ------------------------------------------------------------
  // screens
  // ------------------------------------------------------------
  UI.setScreen=function(name){
    for(const s of [el.menu,el.pause,el.settings,el.bestiary,el.armory,el.workbench,el.scores,el.end,el.loading]){
      if(s) s.classList.add('hidden');
    }
    if(name==='menu') el.menu.classList.remove('hidden');
    else if(name==='pause') el.pause.classList.remove('hidden');
    else if(name==='settings') el.settings.classList.remove('hidden');
    else if(name==='bestiary') el.bestiary.classList.remove('hidden');
    else if(name==='armory') el.armory.classList.remove('hidden');
    else if(name==='workbench') el.workbench.classList.remove('hidden');
    else if(name==='scores') el.scores.classList.remove('hidden');
    else if(name==='end') el.end.classList.remove('hidden');
    else if(name==='loading') el.loading.classList.remove('hidden');
    if(name!=='game' && mapOpen) closeMap();
    el.hud.classList.toggle('hidden', name!=='game');
  };

  UI.renderBestiary=function(){
    const kinds={chicken:'КУРИЦА',turkey:'ИНДЕЙКА',goose:'ГУСЬ'};
    const rows=Object.entries(CI.Enemies.TYPES).map(([id,t])=>{
      let behavior;
      if(t.boss) behavior='Главарь стаи: несколько фаз и очень плохой характер.';
      else if(t.shield) behavior='Щит спереди держит почти весь урон: обходи с фланга или бей взрывом за спину.';
      else if(t.healer) behavior='Лечит и подбадривает стаю в радиусе десяти метров. Убирай первой.';
      else if(t.miner) behavior='Разбрасывает яйца-ловушки, которые взрываются при приближении.';
      else if(t.berserk) behavior='На низком здоровье впадает в ярость: ускоряется и бьёт сильнее.';
      else if(t.bomber) behavior='Несётся к тебе и взрывается вблизи. Отойди, пока не запищала.';
      else if(t.charge) behavior='Сокращает дистанцию рывком и атакует в упор.';
      else if(t.weapon==='melee') behavior='Подбегает и атакует клювом. Держи дистанцию.';
      else if(t.proj==='egg') behavior='Держится на средней дистанции и швыряет взрывные яйца.';
      else if(t.proj==='rocket') behavior='Целится ракетами; уклоняйся, когда начинает готовить выстрел.';
      else if(t.proj==='plasma') behavior='Стреляет плазмой по навесной траектории.';
      else if(t.weapon==='laser_sniper'||t.weapon==='twin_laser') behavior='Целится лазером и атакует серией лучей.';
      else if(t.sight) behavior='Долго ведёт прицел лазером. Не стой на линии.';
      else if(t.burst>1) behavior='Стреляет очередями; укрытие полезнее ответного кудахтанья.';
      else behavior='Держит дистанцию и стреляет при чистой линии обзора.';
      const tier=t.boss?'БОСС':(t.elite?'ЭЛИТА':(t.kind==='goose'?'РЕДКИЙ ГОСТЬ':(t.kind==='turkey'?'КРУПНАЯ ПТИЦА':'СТАЯ')));
      const role=t.shield?'ЩИТОНОСЕЦ':(t.healer?'ЗНАХАРКА':(t.miner?'МИНЁРША':(t.berserk?'БЕРСЕРК':(t.sight?'СНАЙПЕР':(t.bomber?'ПОДРЫВНИЦА':(t.charge?'ШТУРМОВИК':''))))));
      const weapon=BESTIARY_WEAPONS[t.weapon]||'Неизвестный куриный арсенал';
      const joke=BESTIARY_JOKES[id]||'У этой птицы план есть. Он почти наверняка про тебя.';
      return `<article class="bestiary-card">
        <div class="bestiary-thumb" data-thumb="${id}"><span class="bestiary-thumb-empty">${escapeHtml((t.name||'?').slice(0,1))}</span></div>
        <div class="bestiary-body">
          <div class="bestiary-card-head"><span class="bestiary-kind">${kinds[t.kind]||'ПТИЦА'}</span><span class="bestiary-tier">${tier}</span></div>
          <h3>${escapeHtml(t.name)}</h3>
          <p class="bestiary-joke">${escapeHtml(joke)}</p>
          <p class="bestiary-role-line">${role?`<b>Роль:</b> ${escapeHtml(role)} · `:''}<b>Оружие:</b> ${escapeHtml(weapon)}</p>
          <p class="bestiary-behavior">${escapeHtml(behavior)}</p>
        </div>
      </article>`;
    }).join('');
    el.bestiaryGrid.innerHTML=rows;
    el.bestiaryGrid.scrollTop=0;
    scheduleBestiaryThumbs();
  };

  // ------------------------------------------------------------
  // bestiary bird renders: each card gets a live 3D snapshot of the
  // same model the flock uses in game (bird + its weapon)
  // ------------------------------------------------------------
  const thumbCache={};
  let thumbRenderer=null, thumbScene=null, thumbCam=null;
  function initThumbRenderer(){
    if(thumbRenderer) return true;
    if(!window.THREE || !CI.Models || !CI.Models.buildEnemy) return false;
    try{
      const canvas=document.createElement('canvas');
      thumbRenderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
      thumbRenderer.setPixelRatio(1);
      thumbRenderer.setSize(280,210,false);
      thumbRenderer.setClearColor(0x000000,0);
      thumbRenderer.outputEncoding=THREE.sRGBEncoding;
      thumbScene=new THREE.Scene();
      thumbCam=new THREE.PerspectiveCamera(26,280/210,0.05,80);
      thumbScene.add(new THREE.HemisphereLight(0xfff4e2,0x3a322a,1.3));
      const key=new THREE.DirectionalLight(0xffe7c4,1.4); key.position.set(2.6,3.4,4.2); thumbScene.add(key);
      const rim=new THREE.DirectionalLight(0x9fc4e6,0.9); rim.position.set(-3.4,2.2,-2.4); thumbScene.add(rim);
      const fill=new THREE.DirectionalLight(0xfff2dd,0.35); fill.position.set(0,1.2,-4); thumbScene.add(fill);
    }catch(e){ thumbRenderer=null; return false; }
    return true;
  }
  function buildBestiaryThumb(id,t){
    if(thumbCache[id]!==undefined) return thumbCache[id];
    if(!initThumbRenderer()){ thumbCache[id]=null; return null; }
    let model=null;
    try{ model=CI.Models.buildEnemy(t.style||id, t.weapon); }catch(e){ model=null; }
    if(!model || !model.root){ thumbCache[id]=null; return null; }
    const root=model.root;
    root.position.set(0,0,0);
    root.updateMatrixWorld(true);
    try{ if(model.update) model.update(0.016); }catch(e){}
    const st=(CI.Models.STYLE&&CI.Models.STYLE[t.style])||{};
    const h=model.targetH||st.targetH||t.headY||1.4;
    const propR=model.bodyRadius||((t.radius||0.5)*0.7);
    try{
      const props=CI.Models.buildRoleProp&&CI.Models.buildRoleProp(t,h,propR);
      if(props){
        root.add(props.group);
        if(props.rageGlow) props.rageGlow.material.opacity=0.22;
      }
    }catch(e){}
    const dist=h*2.6*(t.kind==='turkey'?1.06:1);
    // three-quarter view from the weapon side so the gun reads clearly
    thumbCam.position.set(-dist*0.44, h*0.66, dist*0.88);
    thumbCam.lookAt(0, h*0.5, 0);
    thumbCam.aspect=280/210;
    thumbCam.updateProjectionMatrix();
    thumbScene.add(root);
    thumbRenderer.render(thumbScene, thumbCam);
    let url=null;
    try{ url=thumbRenderer.domElement.toDataURL('image/png'); }catch(e){}
    thumbScene.remove(root);
    thumbCache[id]=url;
    return url;
  }
  function scheduleBestiaryThumbs(){
    const grid=el.bestiaryGrid;
    if(!grid) return;
    const cells=Array.from(grid.querySelectorAll('[data-thumb]'));
    let i=0, tries=0;
    function step(){
      if(i>=cells.length) return;
      if(!CI.HD || !CI.HD.ready){
        // assets still streaming in (portable build); retry shortly
        if(tries++<60){ setTimeout(step,350); }
        return;
      }
      const cell=cells[i++];
      const id=cell.getAttribute('data-thumb');
      const t=CI.Enemies.TYPES[id];
      if(!t) return step();
      const url=buildBestiaryThumb(id,t);
      if(url){
        const img=document.createElement('img');
        img.alt=t.name||id;
        img.draggable=false;
        img.src=url;
        cell.innerHTML='';
        cell.appendChild(img);
      }
      requestAnimationFrame(step);
    }
    step();
  }

  // ------------------------------------------------------------
  // armory: catalogue of every weapon with 3D snaps
  // ------------------------------------------------------------
  UI.renderArmory=function(){
    const order=ARMORY_ORDER.filter(id=>CI.WEAPONS[id]);
    for(const id of Object.keys(CI.WEAPONS)) if(!order.includes(id)) order.push(id);
    const rows=order.map(id=>{
      const def=CI.WEAPONS[id];
      const rarity=def.rarity||'common';
      const typeLabel=ARMORY_TYPE[id]||String(def.type||'').toUpperCase();
      const rarityLabel=ARMORY_RARITY[rarity]||rarity.toUpperCase();
      const joke=ARMORY_JOKES[id]||def.desc||'';
      const chips=[];
      if(def.dmg!==undefined) chips.push(['УРОН', def.pellets>1?def.dmg+'×'+def.pellets:def.dmg]);
      if(def.head!==undefined) chips.push(['В ГОЛОВУ', '×'+def.head]);
      if(def.mag!==undefined) chips.push(['МАГАЗИН', def.mag+(def.reserve!==undefined?(' / '+(def.reserve===Infinity?'∞':def.reserve)):'')]);
      if(def.rate) chips.push(['ТЕМП', (1/def.rate).toFixed(1).replace('.0','')+' в/с']);
      if(def.range!==undefined) chips.push(['ДАЛЬНОСТЬ', def.range+' м']);
      if(def.splash!==undefined) chips.push(['ОСКОЛКИ', def.splash+(def.radius!==undefined?' • '+def.radius+' м':'')]);
      else if(def.radius!==undefined) chips.push(['РАДИУС', def.radius+' м']);
      if(def.projectile && def.gravity>0) chips.push(['МАРКЕР', 'ПАДЕНИЯ + КРУГ ВЗРЫВА']);
      if(def.reload) chips.push(['ПЕРЕЗАРЯДКА', def.reload+' с']);
      const stats=chips.map(([k,v])=>`<span>${escapeHtml(k)}<b>${escapeHtml(String(v))}</b></span>`).join('');
      return `<article class="armory-card" data-rarity="${rarity}">
        <div class="armory-thumb" data-wthumb="${id}"><span class="armory-thumb-empty">${escapeHtml((def.short||def.name||'?').slice(0,1))}</span></div>
        <div class="armory-body">
          <div class="armory-card-head"><span>${escapeHtml(typeLabel)}</span><span class="armory-rarity ${rarity}">${escapeHtml(rarityLabel)}</span></div>
          <h3>${escapeHtml(def.name||id)}</h3>
          <p class="armory-joke">${escapeHtml(joke)}</p>
          <div class="armory-stats">${stats}</div>
        </div>
      </article>`;
    }).join('');
    const notes=ARMORY_NOTES.map(n=>`<article class="armory-card armory-note-card" data-rarity="note">
      <div class="armory-thumb armory-note-thumb"><span>${escapeHtml(n.glyph)}</span></div>
      <div class="armory-body">
        <div class="armory-card-head"><span>${escapeHtml(n.type)}</span><span class="armory-note-tag">${escapeHtml(n.tag)}</span></div>
        <h3>${escapeHtml(n.title)}</h3>
        <p class="armory-joke">${escapeHtml(n.text)}</p>
      </div>
    </article>`).join('');
    el.armoryGrid.innerHTML=rows+notes;
    el.armoryGrid.scrollTop=0;
    scheduleArmoryThumbs();
  };
  const weaponThumbCache={};
  function armorySource(id){
    try{
      if(id==='grenade'||id==='mine') return CI.Models.buildPickup?CI.Models.buildPickup(id):null;
      return CI.Models.buildViewWeapon(id);
    }catch(e){ return null; }
  }
  function buildArmoryThumb(id){
    if(weaponThumbCache[id]!==undefined) return weaponThumbCache[id];
    if(!initThumbRenderer()){ weaponThumbCache[id]=null; return null; }
    const model=armorySource(id);
    if(!model){ weaponThumbCache[id]=null; return null; }
    model.traverse(o=>{ if(o.isMesh){ o.castShadow=false; o.receiveShadow=false; } });
    const throwable=(id==='grenade'||id==='mine');
    const inner=new THREE.Group(); inner.add(model);
    if(!throwable) inner.rotation.y=-Math.PI/2+0.28;
    const holder=new THREE.Group(); holder.add(inner);
    if(!throwable) holder.rotation.z=0.13;
    holder.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(holder);
    const size=box.getSize(new THREE.Vector3());
    const center=box.getCenter(new THREE.Vector3());
    inner.position.sub(center);
    const maxDim=Math.max(size.x,size.y,size.z*0.4,0.12);
    const dist=Math.max(0.34, maxDim*2.05);
    const fov=26;
    thumbCam.fov=fov;
    thumbCam.position.set(dist*0.28,dist*0.34,dist*0.9);
    thumbCam.lookAt(0,0,0);
    thumbCam.aspect=280/210;
    thumbCam.updateProjectionMatrix();
    thumbScene.add(holder);
    thumbRenderer.render(thumbScene,thumbCam);
    let url=null;
    try{ url=thumbRenderer.domElement.toDataURL('image/png'); }catch(e){}
    thumbScene.remove(holder);
    weaponThumbCache[id]=url;
    return url;
  }
  function scheduleArmoryThumbs(){
    const grid=el.armoryGrid;
    if(!grid) return;
    const cells=Array.from(grid.querySelectorAll('[data-wthumb]'));
    let i=0, tries=0;
    function step(){
      if(i>=cells.length) return;
      if(!CI.HD || !CI.HD.ready){
        if(tries++<60){ setTimeout(step,350); }
        return;
      }
      const cell=cells[i++];
      const id=cell.getAttribute('data-wthumb');
      const def=CI.WEAPONS[id];
      if(!def) return step();
      const url=buildArmoryThumb(id);
      if(url){
        const img=document.createElement('img');
        img.alt=def.name||id;
        img.draggable=false;
        img.src=url;
        cell.innerHTML='';
        cell.appendChild(img);
      }
      requestAnimationFrame(step);
    }
    step();
  }

  UI.hideScreens=function(){ UI.setScreen(null); };
  UI.showHUD=function(){ el.hud.classList.remove('hidden'); };

  // ------------------------------------------------------------
  // compass
  // ------------------------------------------------------------
  const CARD_W=52, CARDS=24, BLOCK_W=CARD_W*CARDS;
  function buildCompass(){
    if(compassBuilt) return;
    compassBuilt=true;
    const chars={0:'С',90:'В',180:'Ю',270:'З'};
    let html='';
    for(let copy=0;copy<3;copy++){
      for(let i=0;i<CARDS;i++){
        const deg=i*15;
        const major=deg%90===0;
        const label=chars[deg]!==undefined?chars[deg]:(deg%45===0?(deg+'°'):'·');
        html+=`<span class="cmp-card ${major?'major':''}">${label}</span>`;
      }
    }
    el.compassStrip.innerHTML=html;

    // markers for sigils + portal
    for(let i=0;i<3;i++){
      const m=document.createElement('div');
      m.className='cmp-marker sigil';
      m.innerHTML=`<div class="diamond"></div><div class="name">ПЕЧАТЬ ${['I','II','III'][i]}</div><div class="dist">—</div>`;
      $('compass-markers').appendChild(m);
      markers.push({el:m,type:'sigil',i});
    }
    const p=document.createElement('div');
    p.className='cmp-marker portal hidden';
    p.innerHTML=`<div class="diamond"></div><div class="name">ПОРТАЛ</div><div class="dist">—</div>`;
    $('compass-markers').appendChild(p);
    markers.push({el:p,type:'portal'});
    const br=document.createElement('div');
    br.className='cmp-marker bridge hidden';
    br.innerHTML=`<div class="diamond"></div><div class="name">МОСТ</div><div class="dist">—</div>`;
    $('compass-markers').appendChild(br);
    markers.push({el:br,type:'bridge'});
  }

  function placeCompassMarker(mk,rel,dist,label,done,lane){
    const width=el.compass.clientWidth||260;
    const center=width*0.5, edgePad=42, maxRel=1.18;
    const maxOffset=Math.max(24,center-edgePad);
    const clamped=U.clamp(rel,-maxRel,maxRel);
    const x=center+clamped*(maxOffset/maxRel);
    const offscreen=Math.abs(rel)>maxRel;
    mk.el.classList.remove('hidden');
    mk.el.classList.toggle('done',!!done);
    mk.el.classList.toggle('offscreen',offscreen);
    mk.el.classList.toggle('offscreen-left',offscreen&&rel<0);
    mk.el.classList.toggle('offscreen-right',offscreen&&rel>0);
    mk.el.style.left=x+'px';
    mk.el.style.top=(2+lane*26)+'px';
    mk.el.querySelector('.name').textContent=(offscreen?(rel<0?'◀ ':'▶ '):'')+label;
    mk.el.querySelector('.dist').textContent=Math.round(dist)+'м';
  }

  function updateCompass(){
    const p=g.player;
    const heading=(-p.yaw*180/Math.PI+360)%360;
    const width=el.compass.clientWidth||260;
    const x=width*0.5 - BLOCK_W*(1+heading/360);
    el.compassStrip.style.transform=`translateX(${x}px)`;
    const lanes={left:0,center:0,right:0};
    for(const mk of markers){
      let x=0,z=0,dist=0,label='',done=false,limit=68;
      if(mk.type==='sigil'){
        const s=CI.World.sigils[mk.i];
        if(!s){ mk.el.classList.add('hidden'); continue; }
        if(s.destroyed&&CI.World.portal&&CI.World.portal.active){mk.el.classList.add('hidden');continue;}
        x=s.x; z=s.z; done=s.destroyed;
        label=done?'ПЕЧАТЬ ✓':('ПЕЧАТЬ '+['I','II','III'][mk.i]);
      }else if(mk.type==='bridge'){
        const nb=CI.World.nearestBridge(p.pos.x,p.pos.z);
        if(!nb.b||nb.dist>limit){mk.el.classList.add('hidden');continue;}
        x=nb.b.x; z=nb.b.z; label='МОСТ';
      }else{
        const portal=CI.World.portal;
        if(!portal||!portal.active){mk.el.classList.add('hidden');continue;}
        x=portal.pos.x; z=portal.pos.z; label='ПОРТАЛ';
      }
      const dx=x-p.pos.x,dz=z-p.pos.z;
      dist=Math.hypot(dx,dz);
      const rel=U.angleWrap(Math.atan2(dx,-dz)-p.yaw);
      const laneKey=rel<-0.72?'left':(rel>0.72?'right':'center');
      const lane=lanes[laneKey]++;
      placeCompassMarker(mk,rel,dist,label,done,lane);
    }
    const maxLane=Math.max(lanes.left,lanes.center,lanes.right);
    el.compass.style.height=Math.max(68,4+(maxLane-1)*26+30)+'px';
  }

  // ------------------------------------------------------------
  // HUD update
  // ------------------------------------------------------------
  UI.update=function(dt){
    if(!g) return;
    const p=g.player;
    el.score.textContent=U.fmt(g.score);
    if(el.feathers) el.feathers.textContent=U.fmt(g.feathers||0);
    const comboMult=g.comboMult();
    el.combo.textContent='x'+comboMult.toFixed(comboMult%1?1:0);
    el.comboFill.style.width=U.clamp(g.comboTimer/3.2,0,1)*100+'%';

    el.healthFill.style.width=U.clamp(p.health/100,0,1)*100+'%';
    el.healthText.textContent=Math.max(0,Math.ceil(p.health));
    el.armorFill.style.width=U.clamp(p.armor/100,0,1)*100+'%';
    el.armorText.textContent=Math.max(0,Math.ceil(p.armor));

    const ws=p.weapons[p.slot];
    const def=ws?CI.WEAPONS[ws.id]:null;
    if(def){
      el.weaponName.textContent=def.name;
      let magText='0', reserveText='0';
      if(def.heat){
        magText=Math.max(0,Math.round(100-p.heat));
        reserveText='ЗАРЯД';
        el.ammoSep.textContent=' ';
      } else {
        magText=ws.mag;
        reserveText=(ws.reserve===Infinity)?'∞':ws.reserve;
        el.ammoSep.textContent='/';
      }
      el.ammoMag.textContent=magText;
      el.ammoReserve.textContent=reserveText;
      el.ammoMag.classList.toggle('low',!def.heat && ws.mag<=(def.mag*0.2));
    }
    el.grenadeCount.textContent=p.grenades;
    el.mineCount.textContent=p.mines;
    if(el.medkitCount) el.medkitCount.textContent=(p.medkits||0)+'/'+g.maxMedkits();

    const sig=p.weapons.map(w=>w.id+':'+w.mag+':'+w.reserve).join('|')+'/'+p.slot;
    if(sig!==lastWeaponSig){ lastWeaponSig=sig; renderSlots(); }

    // crosshair spread
    let spread=4+(p.moving?2.5:0)+(p.velocity&&p.velocity.lengthSq&&p.velocity.lengthSq()>20?1.5:0);
    if(p.aiming) spread*=0.35;
    if(p.reloadT>0) spread+=2;
    const top=el.crosshair.querySelector('.ch-t'), bot=el.crosshair.querySelector('.ch-b'),
      left=el.crosshair.querySelector('.ch-l'), right=el.crosshair.querySelector('.ch-r');
    if(top){ top.style.transform=`translateY(-${spread}px)`; bot.style.transform=`translateY(${spread}px)`; left.style.transform=`translateX(-${spread}px)`; right.style.transform=`translateX(${spread}px)`; }
    el.crosshair.classList.toggle('ads',!!p.aiming);
    el.crosshair.classList.toggle('reloading',p.reloadT>0);

    // reload ring
    if(p.reloadT>0){
      const prog=1-p.reloadT/Math.max(0.001,p.reloadTotal||1);
      el.reloadRing.classList.add('show');
      el.reloadArc.style.strokeDashoffset=String(100.5*(1-prog));
    } else {
      el.reloadRing.classList.remove('show');
    }

    // objective
    el.objective.textContent=g.objective.text;
    el.objectiveSub.textContent=g.objective.sub;

    // boss bar
    const b=g.bossTarget;
    if(b && b.alive){
      el.bossBar.classList.remove('hidden');
      el.bossName.textContent=b.T.name;
      el.bossFill.style.width=U.clamp(b.hp/b.maxHp,0,1)*100+'%';
    } else el.bossBar.classList.add('hidden');

    updateCompass();

    // low health
    el.lowHealth.style.opacity = p.health<36 ? (0.12+0.16*(1-p.health/36)) : 0;

    // mushroom buffs: toadstool tints the screen, all active buffs get a chip
    const md = p.mushDamage>0 ? Math.min(1,p.mushDamage/2) : 0;
    if(el.mushTint) el.mushTint.style.opacity = String(+(md*(0.66+0.1*Math.sin(g.time*2.3))).toFixed(3));
    let buffs='';
    if(p.mushDrunk>0){
      const inv=p.invuln>0.05?Math.ceil(p.invuln):0;
      buffs+='<div class="buff buff-drunk"><span class="dot"></span>МУХОМОР · '+(inv>0?('ЩИТ '+inv+' с'):'ПЬЯНЫЙ ВЗГЛЯД')+'<b>'+Math.ceil(p.mushDrunk)+' с</b></div>';
    }
    if(p.mushRegen>0) buffs+='<div class="buff buff-regen"><span class="dot"></span>ЛИСИЧКА · +1 HP/с<b>'+Math.ceil(p.mushRegen)+' с</b></div>';
    if(p.mushDamage>0) buffs+='<div class="buff buff-dmg"><span class="dot"></span>ПОГАНКА · +15% УРОН<b>'+Math.ceil(p.mushDamage)+' с</b></div>';
    if(buffs!==lastBuffsSig){ lastBuffsSig=buffs; if(el.buffs) el.buffs.innerHTML=buffs; }

    // map exploration + redraw while open
    mapTrackT-=dt;
    if(mapTrackT<=0){ mapTrackT=0.3; revealMap(p.pos.x,p.pos.z); }
    if(mapOpen) drawMap();

    if(objectivesOpen) buildObjectives();
  };
  UI.resetMushOverlays=function(){
    if(el.mushTint) el.mushTint.style.opacity='0';
    if(el.buffs) el.buffs.innerHTML='';
    if(el.damageDirs) el.damageDirs.innerHTML='';
    lastBuffsSig='';
  };

  // ------------------------------------------------------------
  // in-game map (M): fog of war, objectives, bridges, cabins, pickups
  // ------------------------------------------------------------
  function mapCellOf(x,z){
    const cell=(MAP_RANGE*2)/MAP_SIZE;
    return [Math.floor((x+MAP_RANGE)/cell), Math.floor((z+MAP_RANGE)/cell)];
  }
  function revealMap(x,z){
    const cell=(MAP_RANGE*2)/MAP_SIZE;
    const rad=32;
    const r=Math.ceil(rad/cell);
    const [cx,cz]=mapCellOf(x,z);
    for(let j=cz-r;j<=cz+r;j++){
      if(j<0||j>=MAP_SIZE) continue;
      for(let i=cx-r;i<=cx+r;i++){
        if(i<0||i>=MAP_SIZE) continue;
        const wx=(i+0.5)*cell-MAP_RANGE, wz=(j+0.5)*cell-MAP_RANGE;
        if(Math.hypot(wx-x,wz-z)<=rad) mapExplored[j*MAP_SIZE+i]=1;
      }
    }
  }
  function isExplored(x,z){
    const [i,j]=mapCellOf(x,z);
    if(i<0||j<0||i>=MAP_SIZE||j>=MAP_SIZE) return false;
    return !!mapExplored[j*MAP_SIZE+i];
  }
  function closeMap(){
    mapOpen=false;
    if(el.mapOverlay) el.mapOverlay.classList.add('hidden');
  }
  UI.closeMap=closeMap;
  UI.resetMap=function(){
    mapExplored=new Uint8Array(MAP_SIZE*MAP_SIZE);
    mapTrackT=0;
    closeMap();
  };
  UI.toggleMap=function(show){
    if(show===undefined) show=!mapOpen;
    if(show && (!g || g.state!=='playing' || !el.mapCanvas)) return;
    mapOpen=show;
    if(mapOpen && g){ CI.Combat.triggerDown=false; g.player.aiming=false; }
    if(el.mapOverlay) el.mapOverlay.classList.toggle('hidden',!mapOpen);
    if(mapOpen){ revealMap(g.player.pos.x,g.player.pos.z); drawMap(); }
  };
  UI.isMapOpen=function(){ return mapOpen; };
  function drawMap(){
    if(!g || !el.mapCanvas || !CI.World) return;
    const cv=el.mapCanvas, ctx=cv.getContext('2d');
    const W=cv.width, H=cv.height;
    const scale=W/(MAP_RANGE*2);
    const X=x=>(x+MAP_RANGE)*scale, Z=z=>(z+MAP_RANGE)*scale;
    const cell=(MAP_RANGE*2)/MAP_SIZE;
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle='#09100c'; ctx.fillRect(0,0,W,H);
    // explored tiles
    for(let j=0;j<MAP_SIZE;j++){
      for(let i=0;i<MAP_SIZE;i++){
        if(!mapExplored[j*MAP_SIZE+i]) continue;
        const wx=(i+0.5)*cell-MAP_RANGE, wz=(j+0.5)*cell-MAP_RANGE;
        if(Math.hypot(wx,wz)>CI.World.boundsRadius+8) continue;
        ctx.fillStyle=((i+j)&1)?'#1a2b20':'#18271d';
        ctx.fillRect(i*cell*scale,j*cell*scale,cell*scale+0.6,cell*scale+0.6);
      }
    }
    // subtle map grid
    ctx.strokeStyle='rgba(243,236,219,.045)'; ctx.lineWidth=1;
    for(let i=0;i<=8;i++){
      const p=i/8*W;
      ctx.beginPath(); ctx.moveTo(p,0); ctx.lineTo(p,H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0,p); ctx.lineTo(W,p); ctx.stroke();
    }
    // world boundary
    ctx.strokeStyle='rgba(243,236,219,.18)'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(X(0),Z(0),CI.World.boundsRadius*scale,0,Math.PI*2); ctx.stroke();
    // rivers
    ctx.lineCap='round'; ctx.lineJoin='round';
    for(const rv of CI.World.rivers||[]){
      const pts=rv.p;
      let any=false;
      for(const p of pts){ if(isExplored(p[0],p[1])){ any=true; break; } }
      if(!any) continue;
      ctx.strokeStyle='rgba(102,166,196,.62)'; ctx.lineWidth=Math.max(2,rv.width*scale);
      ctx.beginPath();
      ctx.moveTo(X(pts[0][0]),Z(pts[0][1]));
      for(let i=1;i<pts.length;i++) ctx.lineTo(X(pts[i][0]),Z(pts[i][1]));
      ctx.stroke();
    }
    // paths
    ctx.strokeStyle='rgba(201,166,112,.35)'; ctx.lineWidth=2;
    for(const path of CI.World.paths||[]){
      if(!path || !path.length) continue;
      let any=false; for(const p of path){ if(isExplored(p[0],p[1])){ any=true; break; } }
      if(!any) continue;
      ctx.beginPath(); ctx.moveTo(X(path[0][0]),Z(path[0][1]));
      for(let i=1;i<path.length;i++) ctx.lineTo(X(path[i][0]),Z(path[i][1]));
      ctx.stroke();
    }
    // bridges
    for(const b of CI.World.bridges||[]){
      if(!isExplored(b.x,b.z)) continue;
      ctx.save(); ctx.translate(X(b.x),Z(b.z)); ctx.rotate(Math.PI/2+b.angle);
      ctx.fillStyle='#8ec9e8';
      ctx.fillRect(-b.length*scale*0.5,-Math.max(2,b.width*scale*0.5),b.length*scale,Math.max(4,b.width*scale));
      ctx.restore();
    }
    // cabins
    for(const c of CI.World.cabins||[]){
      if(!isExplored(c.x,c.z)) continue;
      const cx=X(c.x), cz=Z(c.z);
      ctx.fillStyle='#c9a063';
      ctx.fillRect(cx-4,cz-3,8,7);
      ctx.beginPath(); ctx.moveTo(cx-6,cz-3); ctx.lineTo(cx,cz-9); ctx.lineTo(cx+6,cz-3); ctx.closePath(); ctx.fill();
    }
    // pickups (mushrooms, weapons, supplies) within explored cells
    for(const p of (g.getPickups?g.getPickups():[])){
      if(!isExplored(p.pos.x,p.pos.z)) continue;
      if(p.kind==='mushroom'){ ctx.fillStyle='#c48bff'; ctx.beginPath(); ctx.arc(X(p.pos.x),Z(p.pos.z-0.5),4,0,Math.PI*2); ctx.fill(); }
      else if(p.kind==='weapon'){ ctx.fillStyle='#e8b45a'; ctx.fillRect(X(p.pos.x)-2.5,Z(p.pos.z)-2.5,5,5); }
    }
    // sigils
    for(const s of CI.World.sigils||[]){
      const sx=X(s.x), sz=Z(s.z);
      ctx.save(); ctx.translate(sx,sz); ctx.rotate(Math.PI/4);
      ctx.fillStyle=s.destroyed?'rgba(160,150,140,.45)':'#ff8a4c';
      ctx.fillRect(-5,-5,10,10);
      ctx.restore();
      ctx.strokeStyle='rgba(0,0,0,.6)'; ctx.lineWidth=1; ctx.strokeRect(sx-5,sz-5,10,10);
    }
    // portal
    const pr=CI.World.portal;
    if(pr && (pr.active || isExplored(pr.pos.x,pr.pos.z))){
      const pulse=0.65+0.35*Math.sin(performance.now()/240);
      ctx.fillStyle=pr.ready?'#7fffe4':(pr.active?'rgba(95,227,198,'+(0.5+0.4*pulse)+')':'rgba(95,227,198,.4)');
      ctx.beginPath(); ctx.arc(X(pr.pos.x),Z(pr.pos.z),8,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.7)'; ctx.lineWidth=1.5; ctx.stroke();
    }
    // player arrow + vision cone
    const p=g.player;
    ctx.save();
    ctx.translate(X(p.pos.x),Z(p.pos.z));
    ctx.rotate(-p.yaw);
    const cone=ctx.createLinearGradient(0,0,0,-46);
    cone.addColorStop(0,'rgba(255,244,220,.20)'); cone.addColorStop(1,'rgba(255,244,220,0)');
    ctx.fillStyle=cone;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(-26,-46); ctx.lineTo(26,-46); ctx.closePath(); ctx.fill();
    ctx.fillStyle='#fff4dc'; ctx.strokeStyle='#10140f'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(0,-10); ctx.lineTo(7,8); ctx.lineTo(0,4); ctx.lineTo(-7,8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    if(el.mapStats){
      const portalState=pr&&pr.active?(pr.ready?' · ПОРТАЛ ОТКРЫТ':' · ПОРТАЛ КОПИТ СИЛУ'):'';
      el.mapStats.textContent=(g.endless?'ОХОТА · ':'')+'ВОЛНА '+g.wave+' · ПЕРЬЯ '+U.fmt(g.feathers||0)+' · ПЕЧАТИ '+g.stats.sigils+'/3'+portalState;
    }
  }

  // ------------------------------------------------------------
  // workbench (campfire / cabins)
  // ------------------------------------------------------------
  UI.openWorkbench=function(){
    UI.renderWorkbench();
    UI.setScreen('workbench');
  };
  UI.renderWorkbench=function(){
    if(!g || !el.workbenchList) return;
    if(el.workbenchFeathers) el.workbenchFeathers.textContent=U.fmt(g.feathers||0);
    const p=g.player;
    el.workbenchList.innerHTML=(g.PERKS||[]).map(perk=>{
      const rank=p.perks[perk.id]||0;
      const cost=g.perkCost(perk);
      const maxed=cost===null;
      const afford=!maxed && (g.feathers||0)>=cost;
      return `<div class="perk-card ${maxed?'maxed':''}">
        <h3>${escapeHtml(perk.name)}</h3>
        <p>${escapeHtml(perk.desc)}</p>
        <div class="perk-foot">
          <span class="perk-ranks">РАНГ ${rank} / ${perk.max}</span>
          <button class="perk-buy" data-perk="${perk.id}" ${maxed||!afford?'disabled':''}>${maxed?'МАКСИМУМ':'КУПИТЬ · '+cost+' ПЕРЬЕВ'}</button>
        </div>
      </div>`;
    }).join('');
  };

  function renderSlots(){
    const p=g.player;
    let html='';
    for(let i=0;i<p.weapons.length;i++){
      const w=p.weapons[i];
      const def=w?CI.WEAPONS[w.id]:null;
      const key=i<9?String(i+1):(i===9?'0':'↻');
      const title=i<10?'Клавиша '+key:'Колесо мыши';
      html+=`<div class="slot ${i===p.slot?'active':''}" title="${title}"><span class="k">${key}</span>${w?def.short:'—'}</div>`;
    }
    el.weaponSlots.innerHTML=html;
    const active=el.weaponSlots.querySelector('.slot.active');
    if(active) active.scrollIntoView({block:'nearest',inline:'nearest'});
  }

  UI.setSpread=function(){};

  // ------------------------------------------------------------
  // events / feedback
  // ------------------------------------------------------------
  UI.notify=function(text,warn=false,big=false){
    const d=document.createElement('div');
    d.className='notice'+(warn?' warn':'')+(big?' big':'');
    d.textContent=text;
    el.notifications.appendChild(d);
    while(el.notifications.children.length>4) el.notifications.removeChild(el.notifications.firstChild);
    setTimeout(()=>{ d.style.opacity='0'; d.style.transition='opacity .4s'; setTimeout(()=>d.remove(),420); }, big?2600:2100);
  };

  UI.killfeed=function(text){
    const d=document.createElement('div');
    d.className='kill-line';
    d.innerHTML=text;
    el.killfeed.appendChild(d);
    while(el.killfeed.children.length>5) el.killfeed.removeChild(el.killfeed.firstChild);
    setTimeout(()=>{ d.style.opacity='0'; d.style.transition='opacity .5s'; setTimeout(()=>d.remove(),520); }, 2400);
  };

  UI.damageNumber=function(worldPos,value,head=false,heal=false,isScore=false,label){
    if(!g || !g.camera) return;
    const v=worldPos.clone().project(g.camera);
    if(v.z>1 || v.z<-1) return;
    const x=(v.x*0.5+0.5)*window.innerWidth;
    const y=(-v.y*0.5+0.5)*window.innerHeight;
    const d=document.createElement('div');
    d.className='dmg'+(head?' head':'')+(heal?' heal':'')+(isScore?' score':'');
    d.textContent=label || (isScore?(value>0?'+'+U.fmt(value):U.fmt(value)):(heal?'+'+value:value));
    d.style.left=x+'px'; d.style.top=y+'px';
    d.style.animationDelay=(Math.random()*0.05)+'s';
    el.hitNumbers.appendChild(d);
    setTimeout(()=>d.remove(),850);
  };

  UI.hit=function(head){
    el.hitmarker.classList.remove('show','head');
    void el.hitmarker.offsetWidth;
    el.hitmarker.classList.add('show');
    if(head) el.hitmarker.classList.add('head');
    el.crosshair.classList.add('hit');
    setTimeout(()=>el.crosshair.classList.remove('hit'),110);
  };

  UI.damageFlash=function(){
    el.damageFlash.style.opacity='0.85';
    setTimeout(()=>{ el.damageFlash.style.opacity='0'; },180);
  };

  UI.damageDirection=function(worldPos){
    if(!g || !g.player || !el.damageDirs || !worldPos) return;
    const p=g.player;
    const dx=worldPos.x-p.pos.x, dz=worldPos.z-p.pos.z;
    if(Math.abs(dx)+Math.abs(dz)<0.02) return;
    const lx=dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw);
    const lz=-(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw));
    const ang=Math.atan2(lx,lz)*180/Math.PI;
    const d=document.createElement('div');
    d.className='dmg-dir';
    d.style.setProperty('--a',ang.toFixed(1)+'deg');
    el.damageDirs.appendChild(d);
    while(el.damageDirs.children.length>6) el.damageDirs.removeChild(el.damageDirs.firstChild);
    setTimeout(()=>{ if(d.parentNode) d.parentNode.removeChild(d); },950);
  };

  UI.setInteract=function(text){
    if(text){ el.interactText.textContent=text; el.interact.classList.remove('hidden'); }
    else el.interact.classList.add('hidden');
  };

  UI.toggleObjectives=function(show){
    objectivesOpen=show;
    if(show) buildObjectives();
    el.objectives.classList.toggle('hidden',!show);
  };

  function buildObjectives(){
    if(!g) return;
    const sigs=CI.World.sigils;
    let rows='';
    for(const s of sigs){
      const status=s.destroyed?'ПЕЧАТЬ РАЗРУШЕНА':(s.elite&&s.elite.alive?'СТРАЖ ЖИВ':'ПЕЧАТЬ АКТИВНА');
      rows+=`<div class="obj-line ${s.destroyed?'done':''}"><b>${s.name}</b><span>${status} · ${Math.round(Math.hypot(s.x-g.player.pos.x,s.z-g.player.pos.z))} м</span></div>`;
    }
    const portal=CI.World.portal;
    let portalText='ЗАПЕЧАТАН';
    if(portal.active) portalText=portal.ready?'ОТКРЫТ':'КОПИТ СИЛУ'; else if(g.endless) portalText='ЗАКРЫТ (ОХОТА)';
    const portalDist=Math.round(Math.hypot(portal.pos.x-g.player.pos.x,portal.pos.z-g.player.pos.z));
    rows+=`<div class="obj-line ${portal.active&&portal.ready?'':'done'}"><b>ПОРТАЛ ПОД КОРНЯМИ</b><span>${portalText} · ${portalDist} м</span></div>`;
    if(portal.active&&!portal.ready){
      const left=Math.max(0,Math.ceil((1-(portal.charge||0))*(portal.chargeDur||20)));
      rows+=`<div class="obj-line"><b>ОБОРОНА ПОРТАЛА</b><span>Открытие через ${left} с · кур: ${CI.Enemies.countAlive()}</span></div>`;
    }
    rows+=`<div class="obj-line"><b>ОЧКИ</b><span>${U.fmt(g.score)} · серия x${g.comboMult().toFixed(1)}</span></div>`;
    rows+=`<div class="obj-line"><b>ПЕРЬЯ</b><span>${U.fmt(g.feathers||0)} · верстак у костра и в избушках</span></div>`;
    el.objectives.innerHTML=`<h3>ЗАДАЧИ</h3>${rows}<div class="obj-line" style="border:none;margin-top:8px"><span>WASD — идти · Shift — бег · Space — прыжок · ПКМ — прицел · M — карта леса</span></div><div class="obj-line" style="border:none"><span>1–9/0 / Q / колесо — всё оружие (подбирается само) · G/F/H — граната/мина/аптечка · E — верстак/портал · N — звук</span></div>`;
  }

  // ------------------------------------------------------------
  // settings
  // ------------------------------------------------------------
  function bindSettings(){
    const s=g.settings;
    const sens=$('set-sens'), vol=$('set-vol'), mus=$('set-music'), shake=$('set-shake'),
      quality=$('set-quality'), gore=$('set-gore'), hints=$('set-hints'), invert=$('set-invert'),
      fov=$('set-fov'), difficulty=$('set-difficulty'), aimtoggle=$('set-aimtoggle'), sway=$('set-sway'), daily=$('set-daily');
    sens.value=s.sensitivity; vol.value=s.volume; mus.value=s.music; shake.value=s.shake;
    quality.value=s.quality; gore.checked=s.gore; hints.checked=s.hints; invert.checked=s.invert;
    if(fov) fov.value=s.fov||74;
    if(difficulty) difficulty.value=s.difficulty||'normal';
    if(aimtoggle) aimtoggle.checked=!!s.aimToggle;
    if(sway) sway.checked=s.sway!==false;
    if(daily) daily.checked=!!s.daily;
    if($('fov-val')) $('fov-val').textContent=Math.round(Number(s.fov)||74)+'°';
    $('sens-val').textContent=Number(s.sensitivity).toFixed(2);
    $('vol-val').textContent=Math.round(s.volume*100)+'%';
    $('mus-val').textContent=Math.round(s.music*100)+'%';
    $('shake-val').textContent=Math.round(s.shake*100)+'%';
    const apply=()=>{
      s.sensitivity=parseFloat(sens.value); s.volume=parseFloat(vol.value); s.music=parseFloat(mus.value);
      s.shake=parseFloat(shake.value); s.quality=quality.value; s.gore=gore.checked; s.hints=hints.checked; s.invert=invert.checked;
      if(fov) s.fov=parseFloat(fov.value)||74;
      if(difficulty) s.difficulty=difficulty.value;
      if(aimtoggle) s.aimToggle=aimtoggle.checked;
      if(sway) s.sway=sway.checked;
      if(daily) s.daily=daily.checked;
      if($('fov-val')) $('fov-val').textContent=Math.round(Number(s.fov)||74)+'°';
      $('sens-val').textContent=s.sensitivity.toFixed(2);
      $('vol-val').textContent=Math.round(s.volume*100)+'%';
      $('mus-val').textContent=Math.round(s.music*100)+'%';
      $('shake-val').textContent=Math.round(s.shake*100)+'%';
      el.hint.classList.toggle('hidden',!s.hints);
      CI.Audio.setVolumes({sfx:s.volume,music:s.music});
      g.saveSettings();
      g.applyQuality();
    };
    const controls=[sens,vol,mus,shake,quality,gore,hints,invert,fov,difficulty,aimtoggle,sway,daily].filter(Boolean);
    for(const inp of controls) inp.addEventListener('input',apply);
    for(const sel of [quality,difficulty,fov].filter(Boolean)) sel.addEventListener('change',apply);
  }

  UI.syncSettings=function(){
    if(!g) return;
    const s=g.settings;
    $('set-sens').value=s.sensitivity; $('set-vol').value=s.volume; $('set-music').value=s.music; $('set-shake').value=s.shake;
    $('set-quality').value=s.quality; $('set-gore').checked=s.gore; $('set-hints').checked=s.hints; $('set-invert').checked=s.invert;
    if($('set-fov')) $('set-fov').value=s.fov||74;
    if($('set-difficulty')) $('set-difficulty').value=s.difficulty||'normal';
    if($('set-aimtoggle')) $('set-aimtoggle').checked=!!s.aimToggle;
    if($('set-sway')) $('set-sway').checked=s.sway!==false;
    if($('set-daily')) $('set-daily').checked=!!s.daily;
    if($('fov-val')) $('fov-val').textContent=Math.round(Number(s.fov)||74)+'°';
  };

  // ------------------------------------------------------------
  // buttons
  // ------------------------------------------------------------
  function bindButtons(){
    $('btn-start').addEventListener('click',()=>g.startGame());
    $('btn-bestiary').addEventListener('click',()=>{ g.audioClick(); UI.renderBestiary(); UI.setScreen('bestiary'); });
    $('btn-bestiary-close').addEventListener('click',()=>{ g.audioClick(); UI.setScreen(g.state==='playing'||g.state==='paused'?'pause':'menu'); });
    $('btn-armory').addEventListener('click',()=>{ g.audioClick(); UI.renderArmory(); UI.setScreen('armory'); });
    $('btn-armory-close').addEventListener('click',()=>{ g.audioClick(); UI.setScreen(g.state==='playing'||g.state==='paused'?'pause':'menu'); });
    $('btn-scores').addEventListener('click',()=>{ g.audioClick(); UI.refreshScores(); UI.setScreen('scores'); });
    $('btn-scores-close').addEventListener('click',()=>{ g.audioClick(); UI.setScreen(g.state==='playing'||g.state==='paused'?'pause':'menu'); });
    $('btn-settings').addEventListener('click',()=>{ g.audioClick(); g.settingsReturn='menu'; UI.setScreen('settings'); });
    $('btn-pause-settings').addEventListener('click',()=>{ g.audioClick(); g.settingsReturn='pause'; UI.setScreen('settings'); });
    $('btn-settings-close').addEventListener('click',()=>{ g.audioClick(); UI.setScreen(g.settingsReturn||'menu'); });
    $('btn-pause-bestiary').addEventListener('click',()=>{ g.audioClick(); UI.renderBestiary(); UI.setScreen('bestiary'); });
    $('btn-pause-armory').addEventListener('click',()=>{ g.audioClick(); UI.renderArmory(); UI.setScreen('armory'); });
    $('btn-workbench-continue').addEventListener('click',()=>{ g.audioClick(); g.resumeGame(); });
    $('btn-workbench-close').addEventListener('click',()=>{ g.audioClick(); g.resumeGame(); });
    el.workbenchList.addEventListener('click',(e)=>{
      const b=e.target.closest?e.target.closest('.perk-buy'):null;
      if(!b || b.disabled) return;
      const id=b.getAttribute('data-perk');
      if(g.buyPerk(id)){
        CI.Audio.sfx('perk',{gain:0.95});
        UI.notify('УЛУЧШЕНИЕ КУПЛЕНО',false,true);
      }
      else CI.Audio.sfx('empty',{gain:0.5});
      UI.renderWorkbench();
    });
    $('btn-endless').addEventListener('click',()=>{ g.audioClick(); g.continueHunt(); });
    $('btn-resume').addEventListener('click',()=>g.resumeGame());
    $('btn-restart').addEventListener('click',()=>{ g.audioClick(); g.restartGame(); });
    $('btn-menu').addEventListener('click',()=>{ g.audioClick(); g.toMenu(); });
    $('btn-again').addEventListener('click',()=>{ g.audioClick(); g.restartGame(); });
    $('btn-end-menu').addEventListener('click',()=>{ g.audioClick(); g.toMenu(); });
    $('btn-save-score').addEventListener('click',()=>g.saveScore());
    $('player-name').addEventListener('keydown',(e)=>{ if(e.key==='Enter') g.saveScore(); });
  }

  // ------------------------------------------------------------
  // scores
  // ------------------------------------------------------------
  UI.refreshScores=function(){
    const scores=g.loadScores();
    if(!scores.length){ el.scoresTableWrap.innerHTML=''; el.scoresEmpty.classList.remove('hidden'); return; }
    el.scoresEmpty.classList.add('hidden');
    el.scoresTableWrap.innerHTML=scoreTableHTML(scores,-1);
  };

  function scoreTableHTML(scores,highlight){
    let rows='';
    scores.forEach((s,i)=>{
      rows+=`<tr style="${i===highlight?'background:rgba(232,180,90,.1)':''}">
        <td class="rank">${i+1}</td><td>${escapeHtml(s.name||'ГНОМ')}</td>
        <td class="sc">${U.fmt(s.score)}</td>
        <td>${s.sigils||0}/3</td><td>${U.fmtTime(s.time||0)}</td>
        <td class="res ${s.win?'win':'lose'}">${s.win?'ПОБЕГ':'ГИБЕЛЬ'}</td></tr>`;
    });
    return `<table class="scores"><thead><tr><th>#</th><th>ИМЯ</th><th style="text-align:right">ОЧКИ</th><th>ПЕЧАТИ</th><th>ВРЕМЯ</th><th>ИТОГ</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  function escapeHtml(str){
    return String(str).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  // ------------------------------------------------------------
  // pause / end
  // ------------------------------------------------------------
  UI.updatePause=function(){
    el.pauseStats.innerHTML=`<span>ОЧКИ<b>${U.fmt(g.score)}</b></span><span>УБИЙСТВА<b>${g.stats.kills}</b></span><span>ПЕРЬЯ<b>${U.fmt(g.feathers||0)}</b></span><span>ПЕЧАТИ<b>${g.stats.sigils}/3</b></span><span>ВРЕМЯ<b>${U.fmtTime(g.time)}</b></span>`;
  };

  UI.showEnd=function(data){
    el.endKicker.textContent=data.win?'ЛЕС ОТПУСТИЛ ТЕБЯ':'ЛЕС ЗАБРАЛ ТЕБЯ';
    el.endTitle.textContent=data.win?'ПОБЕГ':'ГИБЕЛЬ';
    el.endTitle.className='modal-title '+(data.win?'win':'lose');
    el.endQuote.textContent=data.win?'Портал закрылся за спиной. Но куры запомнили твоё лицо.':'Куры уже делят твой колпак. В следующий раз беги быстрее.';
    el.endCombat.textContent=U.fmt(data.combatScore);
    el.endSigils.textContent=U.fmt(data.sigilScore);
    el.endTimebonus.textContent=U.fmt(data.timeBonus);
    el.endHealthbonus.textContent=U.fmt(data.healthBonus);
    el.endScore.textContent=U.fmt(data.total);
    el.endStats.innerHTML=`
      <span>УБИЙСТВА<b>${data.stats.kills}</b></span>
      <span>ИНДЕЙКИ<b>${data.stats.turkeys}</b></span>
      <span>ГУСИ<b>${data.stats.geese||0}</b></span>
      <span>В ГОЛОВУ<b>${data.stats.headshots}</b></span>
      <span>ТОЧНОСТЬ<b>${data.stats.shots?Math.round(data.stats.hits/data.stats.shots*100):0}%</b></span>
      <span>УРОН НАНЕСЁН<b>${U.fmt(data.stats.damageDealt||0)}</b></span>
      <span>УРОН ПОЛУЧЕН<b>${U.fmt(data.stats.damageTaken||0)}</b></span>
      <span>АПТЕЧКИ<b>${data.stats.medkitsUsed||0}</b></span>
      <span>ПЕРЬЯ<b>${U.fmt(data.stats.feathers||0)}</b></span>
      <span>ЛУЧШАЯ СЕРИЯ<b>x${data.stats.bestCombo.toFixed(1)}</b></span>
      <span>ВРЕМЯ<b>${U.fmtTime(data.time)}</b></span>`;
    if(el.endlessBtn) el.endlessBtn.classList.toggle('hidden', !(data.win && !data.endless));
    el.newRecord.classList.toggle('hidden',!data.qualifies);
    el.nameEntry.classList.toggle('hidden',!data.qualifies);
    el.playerName.value=g.lastName||'ГНОМ';
    if(!data.qualifies) el.newRecord.classList.add('hidden');
    renderEndScores(data.scores,data.rank);
    UI.setScreen('end');
  };

  function renderEndScores(scores,rank){
    if(!scores.length){ el.endScores.innerHTML='<p class="modal-sub">Таблица пуста.</p>'; return; }
    let rows='';
    scores.forEach((s,i)=>{
      rows+=`<tr style="${i===rank?'background:rgba(232,180,90,.12)':''}"><td class="rank">${i+1}</td><td>${escapeHtml(s.name||'ГНОМ')}</td><td class="sc">${U.fmt(s.score)}</td><td class="res ${s.win?'win':'lose'}">${s.win?'ПОБЕГ':'ГИБЕЛЬ'}</td></tr>`;
    });
    el.endScores.innerHTML=`<table class="scores"><thead><tr><th>#</th><th>ИМЯ</th><th style="text-align:right">ОЧКИ</th><th>ИТОГ</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  UI.endScoreSaved=function(scores,rank){
    el.nameEntry.classList.add('hidden');
    renderEndScores(scores,rank);
  };

  UI.loading=function(pct,text){
    el.loadingFill.style.width=pct+'%';
    if(text) el.loadingText.textContent=text;
  };

  UI.fatal=function(msg){
    const f=$('fatal');
    f.classList.remove('hidden');
    f.textContent='CHICKEN INVASION\n\nПроизошла ошибка:\n'+msg+'\n\nПопробуйте обновить страницу.';
  };

  UI.showScope=function(show){ el.scope.classList.toggle('hidden',!show); };
})();
