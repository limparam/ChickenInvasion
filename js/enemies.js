/* ============================================================
   CHICKEN INVASION — the flock: breeds, AI, gore and loot
   ============================================================ */
(function(){
  const CI = window.CI = window.CI || {};
  const U = CI.Utils;
  const EN = CI.Enemies = {};
  const breedColor=styleId=>(CI.Models.STYLE[styleId]||CI.Models.STYLE.rhode).body;

  // ------------------------------------------------------------
  // breed + archetype table
  // ------------------------------------------------------------
  EN.TYPES = {
    rhode: {
      style:'rhode', name:'РОД-АЙЛЕНД', kind:'chicken', weapon:'melee', hp:68, speed:4.7,
      score:100, radius:0.5, headY:1.12, aggro:46, pref:1.1, dmg:9, atkCd:1.0, windup:0.4, melee:true
    },
    leghorn: {
      style:'leghorn', name:'ЛЕГГОРН', kind:'chicken', weapon:'shotgun', hp:58, speed:3.9,
      score:120, radius:0.48, headY:1.1, aggro:46, pref:13, dmg:9, atkCd:2.4, windup:0.55, proj:'egg',
      splash:24, splashRadius:2.3
    },
    australorp: {
      style:'australorp', name:'АВСТРАЛОРП', kind:'chicken', weapon:'mg', hp:82, speed:4.2,
      score:140, radius:0.5, headY:1.12, aggro:48, pref:17, dmg:5, atkCd:2.1, windup:0.4,
      proj:'bullet', burst:4, burstDelay:0.12, speedProj:40, spread:0.06
    },
    brahma: {
      style:'brahma', name:'БРАМА', kind:'chicken', weapon:'minigun', hp:170, speed:2.9,
      score:250, radius:0.66, headY:1.45, aggro:48, pref:15, dmg:5, atkCd:3.4, windup:0.55,
      proj:'bullet', burst:11, burstDelay:0.075, speedProj:44, spread:0.07
    },
    brahmaLaser: {
      style:'brahma', name:'БРАМА-ЛАЗЕРОНОСЕЦ', kind:'chicken', weapon:'twin_laser', hp:320, speed:2.35,
      score:460, radius:0.78, headY:1.62, aggro:62, pref:23, dmg:12, atkCd:2.85, windup:0.62,
      proj:'laser', burst:4, burstDelay:0.15, speedProj:49, spread:0.024, heavy:true, fatScale:1.3
    },
    silkie: {
      style:'silkie', name:'ШЁЛКОВАЯ', kind:'chicken', weapon:'bomb', hp:46, speed:5.8,
      score:150, radius:0.44, headY:0.98, aggro:55, pref:0, dmg:0, atkCd:1, windup:0.3, bomber:true
    },
    polish: {
      style:'polish', name:'ПОЛЬСКАЯ', kind:'chicken', weapon:'laser_sniper', hp:70, speed:3.5,
      score:190, radius:0.48, headY:1.15, aggro:56, pref:27, dmg:17, atkCd:2.7, windup:0.9,
      proj:'laser', speedProj:62, spread:0.012, sight:true
    },
    frizzle: {
      style:'frizzle', name:'ФРИЗЗЛ', kind:'chicken', weapon:'rocket', hp:92, speed:3.9,
      score:200, radius:0.51, headY:1.1, aggro:52, pref:24, dmg:14, atkCd:3.1, windup:0.6,
      proj:'rocket', speedProj:24, splash:26, splashRadius:2.7, spread:0.02
    },
    cornish: {
      style:'cornish', name:'КОРНИШ', kind:'chicken', weapon:'mg', hp:112, speed:4.0,
      score:160, radius:0.56, headY:1.2, aggro:42, pref:8, dmg:6, atkCd:2.3, windup:0.4,
      proj:'feather', burst:5, burstDelay:0.06, speedProj:31, spread:0.12
    },
    rifleman: {
      style:'rhode', name:'ЕГЕРЬ-СТРЕЛОК', kind:'chicken', weapon:'m1garand', hp:96, speed:3.8,
      score:210, radius:0.52, headY:1.16, aggro:58, pref:26, dmg:32, atkCd:2.25, windup:0.78,
      proj:'bullet', burst:1, speedProj:62, spread:0.012
    },
    commando: {
      style:'australorp', name:'ЛЕСНОЙ КОММАНДО', kind:'chicken', weapon:'gp25', hp:108, speed:4.0,
      score:240, radius:0.54, headY:1.18, aggro:54, pref:19, dmg:20, atkCd:3.1, windup:0.58,
      proj:'vog', burst:1, speedProj:28, gravity:9, splash:32, splashRadius:3.2, spread:0.03
    },
    shotgunner: {
      style:'cornish', name:'ДРОБОВИК', kind:'chicken', weapon:'shotgun', hp:122, speed:3.65,
      score:220, radius:0.58, headY:1.22, aggro:48, pref:9, dmg:11, atkCd:1.9, windup:0.48,
      proj:'feather', burst:2, burstDelay:0.18, speedProj:29, spread:0.16
    },
    pistoleer: {
      style:'speckled', name:'ПЯТНИСТЫЙ ПИСТОЛЕТЧИК', kind:'chicken', weapon:'pistol', hp:78, speed:4.15,
      score:180, radius:0.49, headY:1.13, aggro:52, pref:16, dmg:13, atkCd:1.55, windup:0.42,
      proj:'bullet', burst:2, burstDelay:0.16, speedProj:36, spread:0.035
    },
    mp40raider: {
      style:'wyandotte', name:'ВАЙАНДОТТ-НАЛЁТЧИК', kind:'chicken', weapon:'mp40', hp:104, speed:4.25,
      score:225, radius:0.53, headY:1.18, aggro:53, pref:13, dmg:6, atkCd:2.05, windup:0.38,
      proj:'bullet', burst:6, burstDelay:0.09, speedProj:39, spread:0.065
    },
    heavyGunner: {
      style:'copper', name:'МЕДНЫЙ ПУЛЕМЁТЧИК', kind:'chicken', weapon:'mg42', hp:148, speed:3.25,
      score:280, radius:0.61, headY:1.3, aggro:56, pref:21, dmg:7, atkCd:2.8, windup:0.54,
      proj:'bullet', burst:10, burstDelay:0.075, speedProj:46, spread:0.075, heavy:true
    },
    henGunner: {
      style:'henRealistic', name:'БУРАЯ БОЕВАЯ КУРИЦА', kind:'chicken', weapon:'mp40', hp:118, speed:3.1,
      score:255, radius:0.56, headY:1.24, aggro:54, pref:18, dmg:7, atkCd:2.35, windup:0.46,
      proj:'bullet', burst:7, burstDelay:0.1, speedProj:42, spread:0.06
    },
    canonir: {
      style:'canonir', name:'КУРИЦА-КАНОНИР', kind:'chicken', weapon:'naval', hp:150, speed:2.9,
      score:320, radius:0.6, headY:1.32, aggro:56, pref:23, dmg:14, atkCd:4.2, windup:0.9,
      proj:'shell', burst:1, speedProj:27, gravity:8, splash:26, splashRadius:3.0, spread:0.02, heavy:true
    },
    henRifleman: {
      style:'henWalk', name:'БЕЛАЯ КУРИЦА-СТРЕЛОК', kind:'chicken', weapon:'m1garand', hp:102, speed:3.55,
      score:235, radius:0.52, headY:1.18, aggro:59, pref:31, dmg:40, atkCd:2.6, windup:0.72,
      proj:'bullet', burst:1, speedProj:64, spread:0.01
    },
    shieldbearer: {
      style:'australorp', name:'КУРИЦА-ЩИТОНОСЕЦ', kind:'chicken', weapon:'shotgun', hp:210, speed:3.05,
      score:310, radius:0.62, headY:1.25, aggro:54, pref:8, dmg:10, atkCd:2.25, windup:0.5,
      proj:'feather', burst:2, burstDelay:0.18, speedProj:30, spread:0.12, shield:true
    },
    medicHen: {
      style:'henRealistic', name:'НАСЕДКА-ЗНАХАРКА', kind:'chicken', weapon:'pistol', hp:120, speed:3.35,
      score:280, radius:0.55, headY:1.22, aggro:52, pref:20, dmg:5, atkCd:2.7, windup:0.45,
      proj:'bullet', burst:1, speedProj:34, spread:0.05, healer:true
    },
    minerHen: {
      style:'speckled', name:'КУРИЦА-МИНЁРША', kind:'chicken', weapon:'pistol', hp:105, speed:3.7,
      score:265, radius:0.52, headY:1.16, aggro:55, pref:11, dmg:6, atkCd:2.4, windup:0.45,
      proj:'bullet', burst:2, burstDelay:0.14, speedProj:35, spread:0.05, miner:true
    },
    berserker: {
      style:'copper', name:'ПЕТУХ-БЕРСЕРК', kind:'chicken', weapon:'melee', hp:155, speed:4.7,
      score:285, radius:0.58, headY:1.25, aggro:62, pref:1.1, dmg:13, atkCd:0.95, windup:0.3,
      melee:true, berserk:true
    },
    sharpshooter: {
      style:'henWalk', name:'КУРИЦА-СНАЙПЕР НА НАСЕСТЕ', kind:'chicken', weapon:'m1garand', hp:112, speed:0.55,
      score:305, radius:0.52, headY:1.2, aggro:72, pref:38, dmg:44, atkCd:3.0, windup:1.05,
      proj:'bullet', burst:1, speedProj:68, spread:0.006, sight:true
    },
    wildTurkey: {
      style:'wildTurkey', name:'ДИКАЯ ИНДЕЙКА', kind:'turkey', weapon:'m1garand', hp:280, speed:2.8,
      score:390, radius:0.9, headY:2.0, aggro:58, pref:34, dmg:37, atkCd:2.9, windup:0.8,
      proj:'bullet', burst:1, speedProj:62, spread:0.009, heavy:true
    },
    gooseRusher: {
      style:'gooseCanada', name:'ГУСЬ-ШТУРМОВИК', kind:'goose', weapon:'shotgun', hp:185, speed:5.0,
      score:340, radius:0.72, headY:1.55, aggro:62, pref:7, dmg:13, atkCd:1.8, windup:0.42,
      proj:'feather', burst:2, burstDelay:0.16, speedProj:32, spread:0.14, charge:true
    },
    gooseMarksman: {
      style:'gooseSnow', name:'СНЕЖНЫЙ ГУСЬ-СНАЙПЕР', kind:'goose', weapon:'m1garand', hp:165, speed:2.9,
      score:370, radius:0.68, headY:1.58, aggro:70, pref:32, dmg:42, atkCd:2.7, windup:0.82,
      proj:'bullet', burst:1, speedProj:64, spread:0.008
    },
    gooseRaider: {
      style:'gooseCanada', name:'ГУСЬ-НАЛЁТЧИК', kind:'goose', weapon:'mp40', hp:158, speed:4.1,
      score:330, radius:0.7, headY:1.53, aggro:60, pref:15, dmg:7, atkCd:2.3, windup:0.4,
      proj:'bullet', burst:8, burstDelay:0.09, speedProj:42, spread:0.06
    },

    bronze: {
      style:'bronze', name:'БРОНЗОВАЯ ИНДЕЙКА', kind:'turkey', weapon:'dshk', hp:230, speed:2.9,
      score:300, radius:0.82, headY:1.85, aggro:52, pref:29, dmg:9, atkCd:3.0, windup:0.65,
      proj:'bullet', burst:5, burstDelay:0.16, speedProj:48, spread:0.04, heavy:true
    },
    white: {
      style:'white', name:'БЕЛАЯ ШИРОКОГРУДАЯ', kind:'turkey', weapon:'twin_laser', hp:205, speed:3.0,
      score:320, radius:0.84, headY:1.9, aggro:54, pref:25, dmg:8, atkCd:2.3, windup:0.55,
      proj:'laser', burst:4, burstDelay:0.14, speedProj:52, spread:0.025
    },
    bourbon: {
      style:'bourbon', name:'БУРБОНСКАЯ КРАСНАЯ', kind:'turkey', weapon:'rocket_barrage', hp:250, speed:2.7,
      score:340, radius:0.82, headY:1.85, aggro:54, pref:28, dmg:12, atkCd:3.8, windup:0.7,
      proj:'rocket', burst:3, burstDelay:0.22, speedProj:23, splash:24, splashRadius:2.8, spread:0.04
    },
    slate: {
      style:'slate', name:'СЛАНЦЕВАЯ ИНДЕЙКА', kind:'turkey', weapon:'plasma_mortar', hp:280, speed:2.6,
      score:360, radius:0.86, headY:1.92, aggro:56, pref:25, dmg:22, atkCd:3.6, windup:0.8,
      proj:'plasma', speedProj:22, splash:38, splashRadius:4.0, gravity:8, spread:0.015, heavy:true
    },

    colonel: {
      style:'colonel', name:'ПОЛКОВНИК КЛЮВ', kind:'chicken', weapon:'minigun', hp:640, speed:3.7,
      score:900, radius:0.78, headY:1.85, aggro:60, pref:16, dmg:7, atkCd:2.9, windup:0.45,
      proj:'bullet', burst:16, burstDelay:0.065, speedProj:46, spread:0.055, elite:true, armor:0.82, title:true
    },
    mortar: {
      style:'mortar', name:'МОРТИРЩИК ГОБЛ', kind:'turkey', weapon:'plasma_mortar', hp:1050, speed:2.6,
      score:1300, radius:1.05, headY:2.35, aggro:62, pref:25, dmg:10, atkCd:4.0, windup:1.0,
      proj:'plasma', burst:1, burstDelay:0.5, speedProj:21, splash:22, splashRadius:3.0, gravity:9, spread:0.03,
      elite:true, armor:0.8, title:true
    },
    gobbler: {
      style:'gobbler', name:'ВЕЛИКИЙ ГОБЛЕР', kind:'turkey', weapon:'boss', hp:2600, speed:2.8,
      score:3200, radius:1.4, headY:3.1, aggro:75, pref:21, dmg:11, atkCd:2.1, windup:0.55,
      proj:'laser', burst:5, burstDelay:0.11, speedProj:55, spread:0.02, splash:0,
      elite:true, boss:true, armor:0.72, title:true
    }
  };

  EN.WAVE_POOLS = {
    1:['rhode','leghorn','cornish','silkie','rifleman','pistoleer'],
    2:['rhode','leghorn','australorp','cornish','silkie','rifleman','shotgunner','commando','pistoleer','mp40raider','henGunner','henRifleman'],
    3:['leghorn','australorp','polish','frizzle','silkie','bronze','rifleman','shotgunner','commando','pistoleer','mp40raider','henGunner','henRifleman','canonir','medicHen','berserker'],
    4:['australorp','brahma','brahmaLaser','polish','frizzle','cornish','bronze','white','rifleman','shotgunner','commando','mp40raider','heavyGunner','henGunner','henRifleman','wildTurkey','gooseRusher','canonir','shieldbearer','minerHen','sharpshooter','medicHen'],
    5:['brahma','brahmaLaser','polish','frizzle','silkie','bronze','white','bourbon','slate','rifleman','shotgunner','commando','pistoleer','mp40raider','heavyGunner','henGunner','henRifleman','wildTurkey','gooseRusher','gooseMarksman','gooseRaider','canonir','shieldbearer','medicHen','minerHen','berserker','sharpshooter']
  };

  const MAX_ENEMIES=24;
  let enemies=[];
  const spawnQueue=[];
  let spawnQueueClock=0;
  let scene=null, camera=null;
  const tmpV=new THREE.Vector3(), tmpV2=new THREE.Vector3(), tmpV3=new THREE.Vector3();
  const dummy=new THREE.Object3D();

  // ------------------------------------------------------------
  // label textures
  // ------------------------------------------------------------
  function makeLabel(text, color='#ffb08a'){
    const c=U.canvas(512,96), x=c.getContext('2d');
    x.clearRect(0,0,512,96);
    x.font='700 34px Bahnschrift, Segoe UI, sans-serif';
    x.textAlign='center'; x.textBaseline='middle';
    x.fillStyle='rgba(0,0,0,.55)';
    x.fillRect(0,18,512,60);
    x.strokeStyle='rgba(255,180,120,.35)'; x.strokeRect(1,19,510,58);
    x.fillStyle=color; x.fillText(text,256,48);
    const t=U.canvasTexture(c,1,1);
    const mat=new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,depthTest:true,toneMapped:false,fog:false});
    const sp=new THREE.Sprite(mat);
    sp.scale.set(4.2,0.8,1);
    return sp;
  }

  function makeHealthBar(){
    const g=new THREE.Group();
    const W=1.6, H=0.18, pad=0.035;
    // Pale outer frame + near-black plate keep the bar readable against both
    // the bright sky and dark trunks; the fill is a hot, unlit red.
    const mkMat=(color,opacity)=>({
      transparent:true, opacity, depthWrite:false, depthTest:true, fog:false, toneMapped:false,
      blending:THREE.NormalBlending, color
    });
    const outline=new THREE.Mesh(new THREE.PlaneGeometry(W+0.07,H+0.07),new THREE.MeshBasicMaterial(mkMat(0xf6f0de,0.6)));
    outline.position.z=-0.002; outline.renderOrder=1; g.add(outline);
    const bg=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial(mkMat(0x040606,0.94)));
    bg.renderOrder=2; g.add(bg);
    const track=new THREE.Mesh(new THREE.PlaneGeometry(W-pad*2,H-pad*2),new THREE.MeshBasicMaterial(mkMat(0x1b2420,0.95)));
    track.position.z=0.0005; track.renderOrder=3; g.add(track);
    const FW=W-pad*2-0.01, FH=H-pad*2-0.01;
    const fill=new THREE.Mesh(new THREE.PlaneGeometry(FW,FH),new THREE.MeshBasicMaterial(mkMat(0xff4a2a,1)));
    fill.position.z=0.001; fill.renderOrder=4; g.add(fill);
    const gloss=new THREE.Mesh(new THREE.PlaneGeometry(FW,0.02),new THREE.MeshBasicMaterial(mkMat(0xffd6b0,0.55)));
    gloss.position.set(0,FH*0.27,0.001); gloss.renderOrder=5; fill.add(gloss);
    g.userData={fill,half:FW/2};
    g.visible=false;
    return g;
  }

  // ------------------------------------------------------------
  // Enemy
  // ------------------------------------------------------------
  // Small procedural role props (shield, healer satchel, egg basket, berserker
  // aura) attached to the bird's root so new flock roles read at a glance.
  function attachEnemyProp(enemy){
    const T=enemy.T;
    if(!T.shield && !T.healer && !T.miner && !T.berserk) return;
    const h=enemy.real?(enemy.model.targetH||T.headY||1.2):(T.headY||1.2);
    const r=enemy.real?enemy.radiusBody:(T.radius*0.6||0.5);
    const props=CI.Models.buildRoleProp?CI.Models.buildRoleProp(T,h,r):null;
    if(!props) return;
    enemy.root.add(props.group);
    enemy.propGroup=props.group;
    enemy.shieldPlate=props.shieldPlate;
    enemy.healGlow=props.healGlow;
    enemy.mineGlow=props.mineGlow;
    enemy.rageGlow=props.rageGlow;
  }

  class Enemy {
    constructor(typeId, x, z, opts={}){
      const T=EN.TYPES[typeId];
      if(!T) throw new Error('Unknown enemy '+typeId);
      this.typeId=typeId; this.T=T;
      const gy=CI.World&&CI.World.height?CI.World.height(x,z):0;
      this.pos=new THREE.Vector3(x,gy,z);
      this.home=opts.home?opts.home.clone():new THREE.Vector3(x,gy,z);
      this.sigil=opts.sigil||null;
      this.guard=!!opts.guard;
      this.alive=true; this.deathT=0; this.removed=false;
      this.scale=(CI.Models.STYLE[T.style]?CI.Models.STYLE[T.style].scale:1)*(opts.scaleMul||1);
      const g0=CI.game;
      const hpDiff=(g0&&g0.enemyHpMul)?g0.enemyHpMul():1;
      const diff0=(g0&&g0.difficulty)||0;
      this.hp=T.hp*(opts.hpMul||1)*hpDiff*(1+diff0*0.28);
      this.maxHp=this.hp;
      this.speed=T.speed*(opts.speedMul||1)*(1+diff0*0.05);
      this.radiusBody=T.radius*this.scale;
      this.headR=0.2*this.scale;
      this.aggro=false; this.triggered=!this.guard;
      this.cooldown=U.rand(0.6,1.8);
      this.windup=0; this.burst=0; this.burstTimer=0;
      this.attackKind=null;
      this.anim=U.rand(0,6.28);
      this.angle=U.rand(0,6.28);
      this.strafe=Math.random()<0.5?-1:1;
      this.strafeTimer=U.rand(2,5);
      this.spawnT=0.55;
      this.flash=0;
      this.fuse=-1; this.fuseBeep=0; this.bombExploded=false;
      this.losTimer=0; this.los=true;
      this.reacting=0;
      this.aimGlow=0;
      this.headPos=new THREE.Vector3();
      this.center=new THREE.Vector3();
      this.barShow=0;
      this.bossPhase=1;
      this.enraged=false;
      this.summonCd=3.2;
      this.healCd=U.rand(0.6,1.4);
      this.healPulse=0;
      this.mineCd=U.rand(2.2,4.2);
      this.mineFlash=0;
      this.stompCd=U.rand(5,8);
      this.splat=false;
      this.flying=0; this.flyProgress=0; this.flyLift=0; this.flyCd=0;
      this.bridgeTarget=null; this.bridgePhase=null; this.bridgeSide=1;
      // model
      const model=CI.Models.buildEnemy(T.style,T.weapon);
      this.model=model;
      this.real=!!model.isReal;
      if(this.real){
        this.scale=model.targetH;
        this.radiusBody=model.bodyRadius;
        this.headR=model.headRadius;
        this.barY=model.targetH*1.12;
        this.idlePeck=U.rand(2,7);
        this.animState='idle';
        this.tauntT=0;
      }
       this.root=model.root;
       if(T.fatScale){
         this.root.scale.set(T.fatScale,1,T.fatScale);
         this.radiusBody*=T.fatScale;
         this.headR*=Math.sqrt(T.fatScale);
       }
       this.root.position.set(x,this.real?gy-0.6:gy-1.2,z);
      this.root.rotation.y=this.angle;
      scene.add(this.root);
      attachEnemyProp(this);
      this.bar=makeHealthBar();
      this.bar.position.set(x,2.2,z);
      scene.add(this.bar);
      if(T.title){
        this.label=makeLabel(T.name,T.boss?'#ff8a6a':'#ffc07a');
        this.label.scale.set(T.boss?2.9:2.1,T.boss?0.54:0.42,1);
        scene.add(this.label);
        this.bar.userData.fill.material.color.setHex(T.boss?0xff5a3a:0xffa050);
      }
      if(T.sight){
        const geo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(0,0,1)]);
        this.sightLine=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0xff2a1a,transparent:true,opacity:0.0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
        this.sightLine.frustumCulled=false;
        scene.add(this.sightLine);
      }
      this.spinPart=model.spin || (model.weapon && model.weapon.userData && model.weapon.userData.spin) || null;
      if(T.weapon==='bomb'){
        this.bombLight=model.bomb?model.bomb.light:null;
      }
    }

    get isElite(){ return !!this.T.elite; }
    get isBoss(){ return !!this.T.boss; }

    getHeadWorld(out){
      out=out||tmpV;
      // head inside root; use model head world position
      return this.model.head.getWorldPosition(out);
    }

    rayHit(origin,dir,maxDist){
      // body and head spheres
      const bodyC=this.center;
      const t1=raySphere(origin,dir,bodyC,this.radiusBody);
      const hp=this.model.head.getWorldPosition(tmpV2);
      const t2=raySphere(origin,dir,hp,this.headR*1.5);
      let best=-1, head=false;
      if(t1>0 && t1<maxDist){ best=t1; }
      if(t2>0 && t2<maxDist && (best<0 || t2<best)){ best=t2; head=true; }
      return best>0?{dist:best,head}:null;
    }

    damage(amount, opts={}){
      if(!this.alive) return;
      if(opts && opts.headshot) amount=Math.round(amount);
      if(this.T.armor) amount=Math.round(amount*this.T.armor);
      // Shield-bearer: plates block hits from the front cone; flank or use
      // explosions that land behind the chicken.
      if(this.T.shield && amount>1){
        let sx=null, sz=null;
        if(opts.dir){ sx=-opts.dir.x; sz=-opts.dir.z; }
        else if(opts.point){ sx=opts.point.x-this.pos.x; sz=opts.point.z-this.pos.z; }
        if(sx!==null){
          const l=Math.hypot(sx,sz)||1; sx/=l; sz/=l;
          const fx=Math.sin(this.angle), fz=Math.cos(this.angle);
          if(sx*fx+sz*fz>0.42){
            const reduced=Math.max(2,Math.round(amount*0.16));
            if(CI.Effects && CI.Effects.sparks){
              const p=opts.point||this.center;
              CI.Effects.sparks(p,4,0xffd49a,2.4,0.25,-4,0.08);
            }
            amount=reduced;
            this.shieldFlash=0.18;
          }
        }
      }
      if(this.T.berserk && !this.enraged && this.hp-amount<this.maxHp*0.38){
        this.enraged=true; this.speed*=1.55; this.cooldown=Math.min(this.cooldown,0.2);
        if(this.rageGlow) this.rageGlow.material.opacity=0.55;
        CI.game.notify(this.T.name+' В ЯРОСТИ',false);
        CI.Audio.sfx('squawk',{pos:this.pos,gain:0.8,pitch:0.8});
        if(this.model && this.model.playTaunt){ this.tauntT=0.75; this.model.playTaunt(); }
      }
      this.hp-=amount;
      this.flash=0.12;
      this.barShow=2.4;
      this.aggro=true; this.triggered=true;
      // All elites get a second wind at half health.
      if(!this.enraged && this.T.elite && this.hp<this.maxHp*0.5 && this.hp>0){
        this.enraged=true; this.bossPhase=2;
        this.speed*=this.isBoss?1.25:1.14;
        this.cooldown=Math.min(this.cooldown,0.35);
        if(this.isBoss){
          this.summonCd=2.4;
          CI.game.notify('ГОБЛЕР В ЯРОСТИ', true, true);
        } else {
          CI.game.notify(this.T.name+' В ЯРОСТИ', true, true);
        }
        CI.Audio.sfx('gobble_hurt',{pos:this.pos,gain:1.2,pitch:0.8});
        if(this.model && this.model.playTaunt){ this.tauntT=1.35; this.model.playTaunt(); }
      }
      // blood / feathers
      if(CI.game.settings.gore){
        const color=breedColor(this.T.style);
        CI.Effects.featherBurst(this.pos.clone().add(new THREE.Vector3(0,this.radiusBody+0.2,0)),color, opts.headshot?7:3, 0.6);
        if(opts.headshot) CI.Effects.blood(this.getHeadWorld(),new THREE.Vector3(),8);
        else CI.Effects.blood(this.center,new THREE.Vector3(),4);
        const hp=opts.point||this.center;
        CI.Effects.bloodSpray(hp,opts.dir||null,opts.headshot?13:8,opts.headshot?1.15:1);
        if(Math.random()<0.85) CI.Effects.bloodStain(hp.x,hp.z,0.4+Math.random()*0.3);
      }
      if(opts.headshot){
        CI.game.notify('В ГОЛОВУ!',false);
      }
      if(this.hp<=0){ this.die(opts); }
    }

    die(opts={}){
      if(!this.alive) return;
      this.alive=false;
      this.deathT=0;
      this.bar.visible=false;
      if(this.label) this.label.visible=false;
      if(this.sightLine) this.sightLine.visible=false;
      // The carried gun drops as a real pickup; hide the one on the corpse
      // immediately so the dead bird does not look lootable.
      if(this.model){
        if(this.model.mounts) for(const m of this.model.mounts) m.visible=false;
        else if(this.model.weapon) this.model.weapon.visible=false;
      }
      const color=breedColor(this.T.style);
      const center=this.pos.clone().add(new THREE.Vector3(0,this.radiusBody,0));
      // gore
      if(CI.game.settings.gore){
        CI.Effects.featherBurst(center,color, this.isBoss?30:(this.isElite?18:12), 1.3);
        CI.Effects.blood(center,new THREE.Vector3(), this.isBoss?24:10);
        CI.Effects.bloodSpray(center,new THREE.Vector3(), this.isBoss?22:12, this.isBoss?1.5:1.1);
        CI.Effects.bloodStain(this.pos.x,this.pos.z, Math.max(0.8,(this.radiusBody||0.4)*2.3));
        CI.Effects.meatPart(this.pos, 'leg', color);
        CI.Effects.meatPart(this.pos, 'leg', color);
        CI.Effects.meatPart(this.pos, 'wing', color);
        CI.Effects.meatPart(this.pos, 'carcass', color);
        CI.Effects.dust(this.pos,8,0.5);
      }
      // bomber explosion, friend or foe
      if(this.T.bomber && !this.bombExploded){
        this.bombExploded=true;
        const pos=this.pos.clone().add(new THREE.Vector3(0,0.5,0));
        const gm=CI.game.enemyDamageMul?CI.game.enemyDamageMul():1;
        CI.Combat.explode(pos,4.6,42*gm,{source:'enemy',chain:1});
      }
      // score / loot
      CI.game.onEnemyKilled(this,opts);
      if(this.T.kind==='chicken'){
        CI.Audio.sfx('chicken_death',{
          pos:this.pos,gain:this.isBoss?1.15:(this.isElite?1.0:0.86),
          pitch:0.84+Math.random()*0.34
        });
      }
      if(this.real && this.model.playDeath) this.model.playDeath();
      // hide sight etc
      this.root.traverse(o=>{ if(o.isMesh) o.castShadow=false; });
    }

    // ------------------------------------------------------------
    update(dt){
      const g=CI.game;
      if(!this.alive){
        this.deathT+=dt;
        if(this.real){
          if(this.model.update) this.model.update(dt);
          if(this.deathT>1.55 && !this.removed) this.remove();
        } else if(this.deathT<0.7){
          this.root.rotation.z+=dt*2.5;
          this.root.position.y-=dt*0.6;
          this.root.scale.multiplyScalar(1-dt*2.2);
        } else if(!this.removed){
          this.remove();
        }
        return;
      }
      const player=g.player;
      const dx=player.pos.x-this.pos.x, dz=player.pos.z-this.pos.z;
      const dist=Math.hypot(dx,dz);
      const playerEye=player.pos.y+0.85;
      // spawn rise
      if(this.spawnT>0){
        this.spawnT-=dt;
        if(this.real){
          this.root.position.y=this.pos.y+U.lerp(-0.7,0,U.smoothstep(0.55,0,this.spawnT));
          if(this.spawnT<=0) this.root.position.y=this.pos.y;
        } else {
          this.root.position.y=this.pos.y+U.lerp(-1.2,0,U.smoothstep(0.55,0,this.spawnT));
          this.root.scale.setScalar(this.scale*U.smoothstep(0,0.55,0.55-this.spawnT+0.05));
          if(this.spawnT<=0){ this.root.position.y=this.pos.y; this.root.scale.setScalar(this.scale); }
        }
      }
      this.anim+=dt*(0.6+Math.min(2.2,dist*0.03));
      this.flash=Math.max(0,this.flash-dt);
      this.reacting=Math.max(0,this.reacting-dt);
      this.aimGlow=Math.max(0,this.aimGlow-dt*3);
      this.cooldown-=dt;
      this.losTimer-=dt;
      this.strafeTimer-=dt;
      this.barShow=Math.max(0,this.barShow-dt);
      this.silentT=(this.silentT||0)-dt;
      this.flyCd=Math.max(0,this.flyCd-dt);
      if(this.flying>0){
        this.flying-=dt;
        this.flyProgress=Math.min(1,this.flyProgress+dt/1.55);
        this.flyLift=Math.sin(this.flyProgress*Math.PI)*this.scale*0.68;
        if(this.flyProgress>0.72 && !CI.World.isWaterAt(this.pos.x,this.pos.z)){
          this.flying=Math.min(this.flying,0.08);
        }
        if(this.flying<=0){ this.flying=0; this.flyLift=0; this.flyCd=3.5; }
      } else this.flyLift=0;

      // target / aggro
      if(!this.triggered){
        // guards wait until game triggers them
      } else if(dist<this.T.aggro || this.aggro){
        this.aggro=true;
      }
      if(this.aggro && dist>72 && !this.isBoss){
        this.aggro=false;
      }

      // LOS check periodically
      if(this.losTimer<=0){
        this.losTimer=0.28+Math.random()*0.12;
        const from=this.getHeadWorld(new THREE.Vector3());
        const to=new THREE.Vector3(player.pos.x,playerEye,player.pos.z);
        const dir=to.clone().sub(from).normalize();
        const d=from.distanceTo(to);
        const wr=CI.Combat.raycastWorld(from,dir,d-0.5);
        this.los=wr.dist>=d-0.55;
      }

      // movement
      let moveX=0,moveZ=0;
      const T=this.T;
      if(this.triggered && this.aggro && this.spawnT<=0){
        const pref=T.pref;
        if(T.charge){
          if(dist>1.8){ moveX=dx/dist; moveZ=dz/dist; }
        }else if(this.T.bomber){
          // charge
          if(this.fuse<0){
            if(dist>1.6){ moveX=dx/dist; moveZ=dz/dist; }
          }
        } else if(dist>pref+2.2){
          moveX=dx/dist; moveZ=dz/dist;
        } else if(dist<pref-3 && T.weapon!=='melee'){
          moveX=-dx/dist; moveZ=-dz/dist;
        } else if(T.weapon!=='melee'){
          // circle strafe
          if(this.strafeTimer<=0){ this.strafe*=-1; this.strafeTimer=U.rand(2.5,5); }
          moveX=-dz/dist*this.strafe*0.65 + dx/dist*0.08;
          moveZ=dx/dist*this.strafe*0.65 + dz/dist*0.08;
        } else {
          // melee jitter
          if(dist>1.4){ moveX=dx/dist; moveZ=dz/dist; }
        }
      } else {
        // wander around home
        const hx=this.home.x-this.pos.x, hz=this.home.z-this.pos.z;
        const hd=Math.hypot(hx,hz);
        if(hd>2.5){ moveX=hx/hd*0.35; moveZ=hz/hd*0.35; }
        else if(Math.random()<dt*0.4){ this.angle+=U.rand(-1,1); }
      }
      // separation
      let sepX=0,sepZ=0;
      for(const e of enemies){
        if(e===this || !e.alive) continue;
        const sx=this.pos.x-e.pos.x, sz=this.pos.z-e.pos.z;
        const sd=Math.hypot(sx,sz);
        const min=this.radiusBody+e.radiusBody+0.35;
        if(sd>0.001 && sd<min){ sepX+=sx/sd*(min-sd); sepZ+=sz/sd*(min-sd); }
      }
      moveX+=sepX*1.6; moveZ+=sepZ*1.6;
      const ml=Math.hypot(moveX,moveZ);
      if(ml>0.01){
        moveX/=ml; moveZ/=ml;
        let sp=this.speed*(this.fuse>=0?0:1)*(this.windup>0?0.55:1);
        // bridge detour
        if(this.bridgeTarget && this.flying<=0){
          const b=this.bridgeTarget;
          const ax=-Math.sin(b.angle), az=Math.cos(b.angle);
          const along=(this.pos.x-b.x)*ax+(this.pos.z-b.z)*az;
          if(!this.bridgeSide) this.bridgeSide=Math.sign(along)||1;
          let tx,tz;
          if(this.bridgePhase==='approach'){
            const ex=b.x+ax*(b.length*0.5+1.5)*this.bridgeSide;
            const ez=b.z+az*(b.length*0.5+1.5)*this.bridgeSide;
            tx=ex-this.pos.x; tz=ez-this.pos.z;
            if(Math.hypot(tx,tz)<1.6){ this.bridgePhase='cross'; }
          } else {
            const ex=b.x-ax*(b.length*0.5+2.2)*this.bridgeSide;
            const ez=b.z-az*(b.length*0.5+2.2)*this.bridgeSide;
            tx=ex-this.pos.x; tz=ez-this.pos.z;
            if(Math.hypot(tx,tz)<1.8){ this.bridgeTarget=null; this.bridgePhase=null; }
          }
          const l=Math.hypot(tx,tz);
          if(l>0.001){ moveX=tx/l; moveZ=tz/l; }
          sp*=1.2;
        }
        let nx=this.pos.x+moveX*sp*dt, nz=this.pos.z+moveZ*sp*dt;
        const waterAhead=CI.World.isWaterAt(nx,nz);
        if(waterAhead && this.flying<=0 && !this.bridgeTarget && this.spawnT<=0){
          if(this.T.kind==='goose'){
            // Geese can swim across rivers instead of looking for a bridge.
            this.bridgePhase=null;
          }else if(this.T.kind==='chicken'){
            const nb=CI.World.nearestBridge(this.pos.x,this.pos.z);
            if(nb.b && nb.dist<24){
              this.bridgeTarget=nb.b; this.bridgePhase='approach';
              const bax=-Math.sin(nb.b.angle), baz=Math.cos(nb.b.angle);
              this.bridgeSide=Math.sign((this.pos.x-nb.b.x)*bax+(this.pos.z-nb.b.z)*baz)||1;
            } else if(this.flyCd<=0){
              this.flying=1.7; this.flyProgress=0; this.flyLift=0;
              CI.Audio.sfx('wing',{pos:this.pos,gain:0.8});
            }
          } else {
            const nb=CI.World.nearestBridge(this.pos.x,this.pos.z);
            if(nb.b && nb.dist<85){
              this.bridgeTarget=nb.b; this.bridgePhase='approach';
              const bax=-Math.sin(nb.b.angle), baz=Math.cos(nb.b.angle);
              this.bridgeSide=Math.sign((this.pos.x-nb.b.x)*bax+(this.pos.z-nb.b.z)*baz)||1;
            } else { moveX=0; moveZ=0; }
          }
        }
        if(this.flying>0) sp*=1.22;
        this.pos.x+=moveX*sp*dt;
        this.pos.z+=moveZ*sp*dt;
        if(this.guard && this.sigil){
          const hd=Math.hypot(this.pos.x-this.sigil.x,this.pos.z-this.sigil.z);
          if(hd>24){ this.pos.x=this.sigil.x+(this.pos.x-this.sigil.x)/hd*24; this.pos.z=this.sigil.z+(this.pos.z-this.sigil.z)/hd*24; }
        }
        CI.World.resolveCollision(this.pos,this.radiusBody*0.7);
        if(this.T.kind!=='goose'&&this.flying<=0&&!this.bridgeTarget&&CI.World.isWaterAt(this.pos.x,this.pos.z)){
          this.pos.x-=moveX*sp*dt; this.pos.z-=moveZ*sp*dt;
          CI.World.resolveCollision(this.pos,this.radiusBody*0.7);
        }
        this.moving=true;
      } else this.moving=false;
      const swimmingGoose=this.T.kind==='goose'&&CI.World.isWaterAt(this.pos.x,this.pos.z);
      this.pos.y=swimmingGoose?CI.World.waterY-0.18:CI.World.height(this.pos.x,this.pos.z);

      // face player or movement
      const faceDx=this.aggro?dx:moveX, faceDz=this.aggro?dz:moveZ;
      if(Math.abs(faceDx)+Math.abs(faceDz)>0.01){
        const targetAngle=Math.atan2(faceDx,faceDz);
        this.angle=U.angleLerp(this.angle,targetAngle,1-Math.exp(-dt*7));
      }
      this.root.rotation.y=this.angle;
      this.root.position.x=this.pos.x;
      this.root.position.z=this.pos.z;

      // natural animation
      if(this.real){
        this.root.position.y=this.pos.y+(this.flyLift||0);
        this.idlePeck-=dt;
        if(this.tauntT>0) this.tauntT-=dt;
        const attacking=this.windup>0 || this.burst>0;
        if(this.tauntT>0){
          // hold the rage/crow clip briefly while the rest of the AI keeps working
        } else if(this.flying>0){
          if(this.animState!=='flap'){
            this.animState='flap';
            if(this.model.playFlap) this.model.playFlap();
            else if(this.model.playPeck) this.model.playPeck();
          }
        } else if(attacking){
          if(this.animState!=='attack'){
            this.animState='attack';
            if(this.model.playShoot) this.model.playShoot();
            else if(this.T.kind==='turkey'&&this.model.playScream) this.model.playScream();
            else this.model.playPeck();
          }
        } else if(this.moving && this.spawnT<=0){
          const moveSpeed=U.clamp(this.speed/3.2,0.7,1.75);
          if(this.speed>=3.3 && this.model.playRun && this.model.actions && this.model.actions.run){
            if(this.animState!=='run'){ this.animState='run'; this.model.playRun(moveSpeed); }
            else { const a=this.model.actions.run; if(a) a.timeScale=moveSpeed; }
          } else {
            if(this.animState!=='walk'){ this.animState='walk'; this.model.playWalk(moveSpeed); }
            else { const a=this.model.actions.walk; if(a) a.timeScale=moveSpeed; }
          }
        } else {
          if(this.animState!=='idle'){ this.animState='idle'; this.model.playIdle(); }
          if(this.idlePeck<=0){ this.idlePeck=U.rand(4,10); this.model.playPeck(); }
        }
        if(this.model.update) this.model.update(dt);
      } else {
        const mv=this.moving?1:0.22;
        this.root.position.y=this.pos.y+(this.flyLift||0)+Math.sin(this.anim*8)*0.035*this.scale*mv;
        if(this.model.body){
          this.model.body.position.y=0.62+Math.sin(this.anim*8)*0.02;
          this.model.body.rotation.z=Math.sin(this.anim*4)*0.04*mv;
        }
        const legSwing=Math.sin(this.anim*8)*0.55*mv;
        if(this.model.legs){
          this.model.legs[-1].rotation.x=legSwing;
          this.model.legs[1].rotation.x=-legSwing;
        }
        if(this.model.head) this.model.head.rotation.x=Math.sin(this.anim*4)*0.08+ (this.windup>0?Math.sin(this.windup*20)*0.04:0);
        if(this.model.tail) this.model.tail.rotation.y=Math.sin(this.anim*3)*0.12;
        if(this.model.wings){
          const flap=this.flash>0?0.5:0.05;
          this.model.wings[-1].rotation.z=0.24-flap-Math.sin(this.anim*6)*0.08;
          this.model.wings[1].rotation.z=-0.24+flap+Math.sin(this.anim*6)*0.08;
        }
      }
      // weapon spin
      if(this.spinPart) this.spinPart.rotation.z+=dt*(this.windup>0?18:3);

      // bomb fuse
      if(this.T.bomber){
        if(this.fuse>=0){
          this.fuse-=dt;
          this.fuseBeep-=dt;
          if(this.bombLight){
            const on=(Math.sin(g.time*(this.fuse>0.6?10:22))>0);
            this.bombLight.material.color.setHex(on?0xff4a2a:0x3a0a06);
            if(this.bombLight.material.isMeshBasicMaterial) this.bombLight.material.color.setHex(on?0xff4a2a:0x3a0a06);
            if(this.bombLight.material.emissive) this.bombLight.material.emissive.setHex(on?0xff3a1a:0x150302);
          }
          if(this.fuseBeep<=0){ this.fuseBeep=this.fuse>0.7?0.22:0.08; CI.Audio.sfx('bomb_beep',{pos:this.pos,gain:0.7}); }
          this.root.position.x+=Math.sin(g.time*45)*0.012;
          if(this.fuse<=0 && !this.bombExploded){
            this.bombExploded=true;
            this.die({source:'enemy',bomb:true});
          }
        } else if(this.aggro && dist<3.6 && this.spawnT<=0){
          this.fuse=1.45;
          CI.Audio.sfx('bomb_arm',{pos:this.pos,gain:0.8});
          CI.game.notify('БОМБА!',false);
        }
      }

      // role abilities: healer aura, dropped egg mines, boss reinforcements
      if(this.aggro && this.spawnT<=0){
        if(this.T.healer){
          this.healCd-=dt;
          if(this.healPulse>0) this.healPulse-=dt;
          if(this.healCd<=0){
            this.healCd=1.6;
            let healed=false;
            for(const e of enemies){
              if(!e.alive || e===this) continue;
              const d=Math.hypot(e.pos.x-this.pos.x,e.pos.z-this.pos.z);
              if(d<10 && e.hp<e.maxHp){
                e.hp=Math.min(e.maxHp,e.hp+Math.max(6,e.maxHp*0.05));
                healed=true;
                if(CI.Effects && CI.Effects.sparks){
                  CI.Effects.sparks(new THREE.Vector3(e.pos.x,e.pos.y+0.9,e.pos.z),2,0x8dff72,1.2,0.35,-1,0.08);
                }
              }
            }
            if(healed){ this.healPulse=0.55; }
          }
          if(this.healGlow) this.healGlow.material.opacity=0.25+0.2*Math.sin(g.time*4+this.anim)+(this.healPulse>0?0.5:0);
        }
        if(this.T.miner){
          this.mineCd-=dt;
          if(this.mineFlash>0) this.mineFlash-=dt;
          if(this.mineCd<=0 && dist<26){
            this.mineCd=U.rand(4.5,7.5);
            const list=CI.Combat.getMines?CI.Combat.getMines():[];
            let enemyMines=0; for(const m of list) if(m.enemy) enemyMines++;
            if(enemyMines<12){
              CI.Combat.spawnEnemyMine(this.pos.clone());
              this.mineFlash=0.5;
              CI.Audio.sfx('bomb_arm',{pos:this.pos,gain:0.35,pitch:1.4});
            }
          }
          if(this.mineGlow) this.mineGlow.material.opacity=0.22+0.14*Math.sin(g.time*5+this.anim)+(this.mineFlash>0?0.6:0);
        }
        if(this.isBoss && this.bossPhase===2){
          this.summonCd-=dt;
          if(this.summonCd<=0){
            // Keep the boss fight readable: at most a couple of adds, with a
            // long pause and only while the flock around the boss is small.
            this.summonCd=U.rand(15,20);
            const alive=CI.Enemies.countAlive();
            if(alive<7){
              const a=Math.random()*Math.PI*2, rr=3.5+Math.random()*2.5;
              const tx=this.pos.x+Math.cos(a)*rr, tz=this.pos.z+Math.sin(a)*rr;
              if(!CI.World.isWaterAt(tx,tz)){
                const add=U.choice(['henGunner','gooseRaider']);
                EN.queueSpawn(add,tx,tz,{home:new THREE.Vector3(tx,CI.World.height(tx,tz),tz)});
                CI.game.notify('ГОБЛЕР ЗОВЁТ ПОДМОГУ', true);
                CI.Audio.sfx('gobble',{pos:this.pos,gain:0.85,pitch:0.7});
              }
            }
          }
        }
      }
      if(this.shieldFlash>0){
        this.shieldFlash-=dt;
        if(this.shieldPlate) this.shieldPlate.material.emissive? this.shieldPlate.material.emissive.setHex(0x553311):0;
        if(this.shieldFlash<=0 && this.shieldPlate && this.shieldPlate.material.emissive) this.shieldPlate.material.emissive.setHex(0x000000);
      }

      // attacks
      if(this.triggered && this.aggro && this.spawnT<=0 && this.fuse<0){
        if(this.windup>0){
          this.windup-=dt;
          this.aimGlow=1;
          if(this.sightLine){
            const from=this.getHeadWorld(new THREE.Vector3());
            const to=new THREE.Vector3(g.player.pos.x,g.player.pos.y+0.9,g.player.pos.z);
            const pts=this.sightLine.geometry.attributes.position.array;
            pts[0]=from.x; pts[1]=from.y; pts[2]=from.z; pts[3]=to.x; pts[4]=to.y; pts[5]=to.z;
            this.sightLine.geometry.attributes.position.needsUpdate=true;
            this.sightLine.material.opacity=0.5;
            this.sightLine.visible=true;
          }
          if(this.windup<=0){
            this.fireAttack();
            this.cooldown=this.T.atkCd;
          }
        } else if(this.burst>0){
          this.burstTimer-=dt;
          if(this.burstTimer<=0){
            this.fireSingle();
            this.burst--;
            this.burstTimer=this.T.burstDelay||0.1;
            if(this.sightLine) this.sightLine.visible=false;
          }
        } else if(this.cooldown<=0){
          const close=dist<4.5;
          const melee=this.T.weapon==='melee'||this.T.melee;
          // Bomb carriers attack through their fuse/explosion state, not a
          // hidden default projectile. Other birds need a real projectile or
          // a close-range melee window before starting a windup.
          const canAttack=!this.T.bomber && (melee?dist<1.9:(!!this.T.proj&&(this.los||close)));
          if(canAttack){
            this.windup=this.T.windup;
            this.attackKind=this.T.weapon;
          }
        }
      } else {
        if(this.sightLine) this.sightLine.visible=false;
      }

      // idle sounds
      if(this.silentT<=0){
        this.silentT=U.rand(7,18);
        if(dist<26 && Math.random()<0.5){
          if(this.T.kind==='turkey') CI.Audio.sfx('gobble',{pos:this.pos,gain:0.32,pitch:this.isBoss?0.7:1});
          else CI.Audio.sfx('cluck',{pos:this.pos,gain:0.3,pitch:this.isBoss?0.7:0.9+Math.random()*0.3});
        }
      }

      // update world-space hit spheres
      this.center.set(this.pos.x,this.pos.y+(this.flyLift||0)+(this.real?this.scale*0.55:0.6*this.scale),this.pos.z);
      this.getHeadWorld(this.headPos);

      // health bar billboard
      const show=this.barShow>0 || this.isElite || this.hp<this.maxHp;
      this.bar.visible=show && dist<52 && this.spawnT<=0;
      if(this.bar.visible){
        const y=this.pos.y+(this.flyLift||0)+(this.real?this.barY:(this.T.headY+0.45)*this.scale);
        this.bar.position.set(this.pos.x,y,this.pos.z);
        this.bar.quaternion.copy(g.camera.quaternion);
        const frac=U.clamp(this.hp/this.maxHp,0,1);
        this.bar.userData.fill.scale.x=frac;
        this.bar.userData.fill.position.x=-(1-frac)*(this.bar.userData.half||0.7);
      }
      if(this.label){
        this.label.visible=this.alive && dist<55;
        if(this.label.visible){
          this.label.position.set(this.pos.x,this.pos.y+(this.real?this.barY+0.5:(this.T.headY+1.0)*this.scale),this.pos.z);
          this.label.quaternion.copy(g.camera.quaternion);
        }
      }
      if(this.isElite && this.aggro && !g.bossTarget) g.setBoss(this);
    }

    fireAttack(){
      const T=this.T;
      this.aimGlow=1;
      this.muzzleFlash();
      if(T.melee||T.weapon==='melee'){
        const g=CI.game;
        const d=Math.hypot(g.player.pos.x-this.pos.x,g.player.pos.z-this.pos.z);
        if(d<2.6){
          const md=T.dmg*(this.enraged&&T.berserk?1.35:1)*(g.enemyDamageMul?g.enemyDamageMul():1);
          g.damagePlayer(md,{source:'melee',pos:this.pos.clone()});
          CI.Audio.sfx('hit',{pos:this.pos,gain:0.8});
        }
        CI.Audio.sfx('squawk',{pos:this.pos,gain:0.65,pitch:1});
        return;
      }
      let count=T.burst||1;
      if(this.enraged){
        if(this.isBoss) count+=2;
        else if(T.weapon==='plasma_mortar') count=Math.max(3,count);
        else if(T.burst>1) count=Math.min(22,count+3);
      }
      this.attackKind=T.weapon;
      if(count>1){
        this.burst=count;
        this.burstTimer=0;
        this.fireSingle();
        this.burst--;
      } else {
        this.fireSingle();
      }
    }

    fireSingle(){
      const T=this.T, g=CI.game;
      const from=this.getMuzzleWorld();
      const target=new THREE.Vector3(g.player.pos.x,g.player.pos.y+0.82,g.player.pos.z);
      const dir=target.clone().sub(from);
      const dist=Math.hypot(dir.x,dir.z);
      dir.y+= (T.gravity||0)*0.5*(dist/(T.speedProj||30));
      dir.normalize();
      let dmgBase=T.dmg*(1+(g.difficulty||0)*0.35);
      if(this.enraged && T.berserk) dmgBase*=1.35;
      if(g.enemyDamageMul) dmgBase*=g.enemyDamageMul();
      const spread=(T.spread||0.03)*(1-Math.min(0.35,(g.difficulty||0)*0.25));
      dir.x+=(Math.random()-.5)*spread;
      dir.y+=(Math.random()-.5)*spread*0.6;
      dir.z+=(Math.random()-.5)*spread;
      dir.normalize();
      const opts={
        speed:T.speedProj||30, damage:dmgBase,
        splash:T.splash||0, radius:T.splashRadius||0, source:this,
        gravity:T.gravity!==undefined?T.gravity:(T.proj==='egg'?9.5:0),
        color:T.proj==='feather'?0xd6c9ac:undefined, life:5
      };
      if(T.proj==='feather'){
        for(let i=0;i<4;i++){
          const d2=dir.clone(); d2.x+=(Math.random()-.5)*0.12; d2.y+=(Math.random()-.5)*0.08; d2.z+=(Math.random()-.5)*0.12; d2.normalize();
          CI.Combat.spawnEnemyProjectile('feather',from,d2,opts);
        }
      } else {
        CI.Combat.spawnEnemyProjectile(T.proj||'bullet',from,dir,opts);
      }
      // audio & muzzle effect
      let sfx='ak';
      if(T.weapon==='minigun') sfx='minigun';
      else if(T.weapon==='dshk') sfx='dshk';
      else if(T.weapon==='laser_sniper'||T.weapon==='twin_laser'||T.weapon==='plasma_mortar') sfx='laser';
      else if(T.weapon==='rocket'||T.weapon==='rocket_barrage'||T.weapon==='boss') sfx='rpg';
      else if(T.weapon==='naval') sfx='naval';
      else if(T.weapon==='shotgun') sfx='shotgun';
      else if(T.weapon==='mg') sfx='ak';
      else if(T.weapon==='egg') sfx='shotgun';
      else if(T.weapon==='gp25') sfx='vog';
      else if(T.weapon==='melee') sfx='squawk';
      const gunGain=this.isBoss?1.0:(this.isElite?0.8:0.58);
      if(sfx==='squawk') CI.Audio.sfx('squawk',{pos:this.pos,gain:gunGain});
      else CI.Audio.sfx(sfx,{pos:this.pos,gain:gunGain});
      if(this.real && this.model && this.model.playShoot && !(this.tauntT>0)) this.model.playShoot();
      this.muzzleFlash();
      if(this.sightLine) this.sightLine.visible=false;
    }

    getMuzzleWorld(){
      if(this.model.muzzle){
        return this.model.muzzle.getWorldPosition(new THREE.Vector3());
      }
      return this.getHeadWorld(new THREE.Vector3()).add(new THREE.Vector3(0,0,0.3));
    }
    muzzleFlash(){
      const p=this.getMuzzleWorld();
      const color=this.T.proj==='laser'?0xff5a4a:(this.T.proj==='plasma'?0xc48bff:0xffb15a);
      CI.Effects.muzzle(p,color,this.T.boss?0.5:0.25,1);
    }

    remove(){
      this.removed=true;
      if(this.root.parent) this.root.parent.remove(this.root);
      if(this.bar.parent) this.bar.parent.remove(this.bar);
      if(this.label && this.label.parent) this.label.parent.remove(this.label);
      if(this.sightLine && this.sightLine.parent) this.sightLine.parent.remove(this.sightLine);
      const i=enemies.indexOf(this);
      if(i>=0) enemies.splice(i,1);
      if(CI.game.bossTarget===this) CI.game.setBoss(null);
    }
  }

  function raySphere(o,d,c,r){
    const ox=o.x-c.x,oy=o.y-c.y,oz=o.z-c.z;
    const b=ox*d.x+oy*d.y+oz*d.z;
    const cc=ox*ox+oy*oy+oz*oz-r*r;
    const disc=b*b-cc;
    if(disc<0) return -1;
    const s=Math.sqrt(disc);
    let t=-b-s;
    if(t<0) t=-b+s;
    return t>0.0001?t:-1;
  }

  // ------------------------------------------------------------
  // public API
  // ------------------------------------------------------------
  EN.init=function(sc,cam){ scene=sc; camera=cam; };

  EN.spawn=function(typeId,x,z,opts={}){
    if(enemies.length>=MAX_ENEMIES) return null;
    if(CI.World.isWaterAt(x,z)){
      let found=false;
      for(let i=0;i<18;i++){
        const a=Math.random()*6.28, r=3+Math.random()*10;
        const nx=x+Math.cos(a)*r, nz=z+Math.sin(a)*r;
        if(CI.World.isInBounds(nx,nz) && !CI.World.isWaterAt(nx,nz)){ x=nx; z=nz; found=true; break; }
      }
      if(!found) return null;
    }
    const e=new Enemy(typeId,x,z,opts);
    enemies.push(e);
    // spawn mist / feathers
    const floor=CI.World.height(x,z);
    CI.Effects.featherBurst(new THREE.Vector3(x,floor+0.7,z),breedColor(e.T.style),4,0.4);
    CI.Effects.dust(new THREE.Vector3(x,floor+0.05,z),7,0.5);
    return e;
  };

  EN.queueSpawn=function(typeId,x,z,opts={}){
    if(enemies.length+spawnQueue.length>=MAX_ENEMIES && !opts.sigilElite) return false;
    const item={typeId,x,z,opts};
    if(opts.sigilElite) spawnQueue.unshift(item);
    else spawnQueue.push(item);
    return true;
  };

  EN.spawnWave=function(count,center,radius,wave,opts={}){
    const pool=EN.WAVE_POOLS[Math.min(5,Math.max(1,wave))]||EN.WAVE_POOLS[1];
    // Role-aware wave composition: weight by cost, guarantee marksmen and
    // rushers so a wave never turns into nine identical basic chickens.
    const roles=pool.map(t=>{
      const T=EN.TYPES[t];
      let role='line';
      if(T.pref>=24||T.weapon==='laser_sniper'||T.sight) role='marksman';
      else if(T.pref<=13||T.bomber||T.melee||T.charge) role='rusher';
      else if(T.heavy||T.hp>=170) role='heavy';
      const cost=T.hp>=220?3:(T.hp>=140?2.1:(T.hp>=95?1.4:1));
      return {t,T,role,cost};
    });
    const picks=[];
    const mark=roles.filter(r=>r.role==='marksman'||r.role==='heavy');
    const rush=roles.filter(r=>r.role==='rusher');
    if(count>=3 && mark.length) picks.push(U.choice(mark));
    if(count>=4 && rush.length) picks.push(U.choice(rush));
    if(count>=6 && mark.length) picks.push(U.choice(mark));
    if(wave>=4 && rush.length>=2) picks.push(U.choice(rush));
    const budget=Math.max(1,count*U.clamp(0.95+wave*0.12,1,1.75));
    let spent=picks.reduce((s,p)=>s+p.cost,0);
    let last=null, same=0;
    while(picks.length<count){
      const affordable=roles.filter(r=>spent+r.cost<=budget+0.8);
      const list=affordable.length?affordable:roles;
      const weights=[]; let total=0;
      for(const r of list){
        let w=1/Math.pow(r.cost,0.85);
        if(r===last && same>=2) w*=0.12;
        weights.push(w); total+=w;
      }
      let roll=Math.random()*total, idx=0;
      for(let i=0;i<list.length;i++){ roll-=weights[i]; if(roll<=0){ idx=i; break; } idx=i; }
      const cand=list[idx];
      picks.push(cand); spent+=cand.cost;
      if(cand===last) same++; else { same=1; last=cand; }
    }
    let queued=0;
    const playerPos=CI.game&&CI.game.player&&CI.game.player.pos;
    const minDistance=opts.minDistance||48;
    const yaw=CI.game&&CI.game.player?CI.game.player.yaw:0;
    const forwardX=-Math.sin(yaw), forwardZ=-Math.cos(yaw);
    for(let i=0;i<picks.length;i++){
      if(enemies.length+spawnQueue.length>=MAX_ENEMIES) break;
      const type=picks[i].t;
      for(let tries=0;tries<36;tries++){
        let x,z;
        if(tries<24){
          const a=Math.random()*Math.PI*2;
          const r=radius*(0.55+Math.random()*0.6);
          x=center.x+Math.cos(a)*r;
          z=center.z+Math.sin(a)*r;
        }else{
          const a=Math.random()*Math.PI*2, r=minDistance+Math.random()*22;
          x=(playerPos?playerPos.x:center.x)+Math.cos(a)*r;
          z=(playerPos?playerPos.z:center.z)+Math.sin(a)*r;
        }
        if(!CI.World.isInBounds(x,z)) continue;
        if(playerPos){
          const dx=x-playerPos.x,dz=z-playerPos.z,dist=Math.hypot(dx,dz);
          if(dist<minDistance) continue;
          if(dx*forwardX+dz*forwardZ<dist*0.08) continue;
        }
        if(CI.World.isWaterAt(x,z)) continue;
        if(CI.World.distToPath(x,z)<1.2) continue;
        const gy=CI.World.height(x,z);
        if(EN.queueSpawn(type,x,z,{home:new THREE.Vector3(x,gy,z),guard:!!opts.guard})){ queued++; break; }
      }
    }
    return queued;
  };

  EN.triggerSigil=function(sigil){
    if(sigil.triggered) return;
    sigil.triggered=true;
    // Queue the elite too: model/material creation is spread across frames.
    const eliteType=sigil.guardian;
    EN.queueSpawn(eliteType,sigil.x+(sigil.id%2?3:-3),sigil.z+3,{
      home:new THREE.Vector3(sigil.x,CI.World.height(sigil.x,sigil.z),sigil.z),
      guard:true,sigil:sigil,sigilElite:true
    });
    const guardPool={
      colonel:['rhode','australorp','cornish','brahma'],
      mortar:['bronze','white','sharpshooter','polish'],
      gobbler:['white','bourbon','slate','shieldbearer','medicHen']
    }[eliteType]||['rhode','leghorn'];
    const n=eliteType==='gobbler'?3:2;
    for(let i=0;i<n;i++){
      const a=(i/n)*Math.PI*2+sigil.id;
      const type=guardPool[i%guardPool.length];
      const x=sigil.x+Math.cos(a)*5.5, z=sigil.z+Math.sin(a)*5.5;
      EN.queueSpawn(type,x,z,{home:new THREE.Vector3(sigil.x,sigil.y||0,sigil.z),guard:true,sigil:sigil,hpMul:1.05});
    }
    sigil.shielded=true;
    CI.game.notify('СТРАЖ ПЕЧАТИ ПРОБУДИЛСЯ',true,true);
    CI.game.combatMusicUntil=CI.game.time+40;
    CI.Audio.waveSwell('boss');
    CI.Audio.sfx('gobble_hurt',{pos:{x:sigil.x,y:1,z:sigil.z},gain:1,pitch:0.8});
  };

  EN.triggerFinalWave=function(center){
    // spawn a chaotic final assault
    const types=['bronze','white','bourbon','slate','brahma','frizzle','polish','australorp','gooseRusher','gooseRaider','gooseMarksman','shieldbearer','medicHen'];
    const player=CI.game&&CI.game.player;
    const yaw=player?player.yaw:0;
    const forwardAngle=Math.atan2(-Math.cos(yaw),-Math.sin(yaw));
    for(let i=0;i<10;i++){
      const a=forwardAngle+(Math.random()-.5)*1.8;
      const r=52+Math.random()*24;
      const x=center.x+Math.cos(a)*r, z=center.z+Math.sin(a)*r;
      if(!CI.World.isInBounds(x,z)||CI.World.isWaterAt(x,z)) continue;
      EN.queueSpawn(types[i%types.length],x,z,{home:new THREE.Vector3(x,CI.World.height(x,z),z)});
    }
  };

  EN.update=function(dt){
    spawnQueueClock-=dt;
    if(spawnQueue.length && spawnQueueClock<=0 && enemies.length<MAX_ENEMIES){
      const next=spawnQueue.shift();
      const e=EN.spawn(next.typeId,next.x,next.z,next.opts);
      if(e){
        if(next.opts && next.opts.sigilElite){
          const sigil=next.opts.sigil;
          e.shielded=true; e.sigil=sigil; e.triggered=true; e.aggro=true; e.spawnT=0.9;
          sigil.elite=e;
          CI.game.setBoss(e);
        }else if(next.opts && next.opts.guard){ e.triggered=true; e.aggro=true; e.spawnT=0.65; }
        else e.spawnT=1.05;
      }
      spawnQueueClock=0.28;
    }
    for(let i=enemies.length-1;i>=0;i--){
      const e=enemies[i];
      if(e.alive) e.update(dt);
      else e.update(dt);
    }
  };

  EN.clear=function(){
    for(const e of enemies.slice()){
      if(e.root.parent) e.root.parent.remove(e.root);
      if(e.bar.parent) e.bar.parent.remove(e.bar);
      if(e.label && e.label.parent) e.label.parent.remove(e.label);
      if(e.sightLine && e.sightLine.parent) e.sightLine.parent.remove(e.sightLine);
    }
    enemies.length=0;
    spawnQueue.length=0;
    spawnQueueClock=0;
  };

  EN.getAlive=function(){ return enemies.filter(e=>e.alive); };
  EN.getEnemies=function(){ return enemies; };
  EN.countAlive=function(){ let n=spawnQueue.length; for(const e of enemies) if(e.alive) n++; return n; };
})();
