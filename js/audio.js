/* ============================================================
   CHICKEN INVASION — procedural audio, ambience and battle score
   ============================================================ */
(function(){
  const CI = window.CI = window.CI || {};
  const U = CI.Utils;
  const A = CI.Audio = {};

  let ctx=null, master=null, sfxBus=null, musicBus=null, ambientBus=null;
  let comp=null, reverb=null, reverbSend=null;
  let ambientEl=null, battleEl=null;
  const battlePlayers={};
  let battleTrackKey=null;
  let battleTrackCursor=-1;
  let started=false, musicStarted=false;
  let noiseBuf=null;
  let volumes={ sfx:0.8, music:0.65 };
  let combat=false, boss=false, paused=false;
  let musicTimer=null, nextStepTime=0, stepIndex=0;
  let battleOn=false, battleFadeTimer=null;
  const sampleBufs={};
  const loopStates={};
  let samplesLoading=false;
  const SAMPLE_FILES={
    pistol:['pistol-1.wav','pistol-2.wav','pistol-3.wav'],
    shotgun:['shotgun-1.wav','shotgun-2.wav'],
    ak:['ak47-1.wav','ak47-2.wav','ak47-3.wav','ak47-4.wav'],
    gatling:['gatling-loop.wav'],
    mg42:['mg42-loop.wav'],
    launcher:['flak-shot.wav'],
    explosion:['flak-burst-1.wav','flak-burst-2.wav'],
    nuke:['nuke-blast.wav'],
    reload_out:['mag-out.wav'],
    reload_in:['mag-in.wav'],
    shotgun_pump:['shotgun-pump.wav'],
    slide:['slide-release.wav'],
    shell_in:['shell-insert-1.wav','shell-insert-2.wav'],
    casing:['casing-1.wav','casing-2.wav'],
    chicken:['chicken.mp3']
  };
  const FILE_GROUP={};
  for(const [g,arr] of Object.entries(SAMPLE_FILES)) for(const f of arr) FILE_GROUP[f]=g;
  const BATTLE_FILES={
    battleA:'heavy-battle-1.ogg',
    battleB:'heavy-metal-2.ogg',
    boss:'heavy-boss-1.ogg'
  };
  const NORMAL_BATTLE_KEYS=['battleA','battleB'];
  const BPM=128, STEPS_PER_BAR=16, BARS=8, TOTAL_STEPS=STEPS_PER_BAR*BARS;
  const STEP_DUR=60/BPM/4;

  // ------------------------------------------------------------
  // Init
  // ------------------------------------------------------------
  A.init = function(){
    if(ctx) return;
    try{
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value=1;
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value=-16; comp.knee.value=24; comp.ratio.value=4.5; comp.attack.value=0.004; comp.release.value=0.22;
      master.connect(comp); comp.connect(ctx.destination);

      sfxBus = ctx.createGain(); sfxBus.gain.value=volumes.sfx; sfxBus.connect(master);
      musicBus = ctx.createGain(); musicBus.gain.value=volumes.music; musicBus.connect(master);
      ambientBus = ctx.createGain(); ambientBus.gain.value=volumes.music*0.55; ambientBus.connect(master);

      reverb = ctx.createConvolver();
      reverb.buffer = makeImpulse(2.4, 2.8);
      reverbSend = ctx.createGain(); reverbSend.gain.value=0.22;
      reverbSend.connect(reverb); reverb.connect(master);

      noiseBuf = makeNoise(2.0);
      startAmbience();
      startBattleMusic();
      loadSamples();
    }catch(e){ console.warn('Audio init failed', e); }
  };

  // ------------------------------------------------------------
  // recorded samples (CC0/CC-BY, credited in README)
  // ------------------------------------------------------------
  function b64buf(b64){
    const bin=atob(b64); const a=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++) a[i]=bin.charCodeAt(i);
    return a.buffer;
  }
  async function fetchSound(file){
    const key=file;
    let buf=null;
    if(CI.SOUND_B64 && CI.SOUND_B64[key]) buf=b64buf(CI.SOUND_B64[key]);
    else {
      const r=await fetch('assets/sounds/'+file,{cache:'force-cache'});
      if(!r.ok) throw new Error('sound '+file+' '+r.status);
      buf=await r.arrayBuffer();
    }
    return await new Promise((res,rej)=>ctx.decodeAudioData(buf,res,rej));
  }
  function loadSamples(){
    if(!ctx || samplesLoading) return;
    samplesLoading=true;
    const jobs=[];
    for(const [group,arr] of Object.entries(SAMPLE_FILES)){
      sampleBufs[group]=[];
      for(const f of arr){
        jobs.push(fetchSound(f).then(b=>{ sampleBufs[group].push(b); }).catch(()=>{}));
      }
    }
    Promise.all(jobs);
  }

  function playSample(group,opts={}){
    if(!ctx || paused) return false;
    const arr=sampleBufs[group];
    if(!arr || !arr.length) return false;
    const buf=arr[(Math.random()*arr.length)|0];
    const t=ctx.currentTime+(opts.delay||0);
    const src=ctx.createBufferSource();
    src.buffer=buf;
    if(opts.rate!==undefined) src.playbackRate.value=opts.rate;
    const sp=spatial(opts.pos, opts.gain!==undefined?opts.gain:1);
    if(sp.gain<=0.001) return true;
    const g=ctx.createGain(); g.gain.value=sp.gain;
    let node=g;
    if(ctx.createStereoPanner){ const p=ctx.createStereoPanner(); p.pan.value=opts.pan!==undefined?opts.pan:sp.pan; g.connect(p); p.connect(sfxBus); }
    else g.connect(sfxBus);
    src.connect(g);
    const off=opts.offset||0;
    if(opts.duration) src.start(t,off,opts.duration); else src.start(t,off);
    return true;
  }

  function startLoopSample(group,opts={}){
    if(!ctx || paused) return;
    const arr=sampleBufs[group];
    if(!arr || !arr.length) return;
    const st=loopStates[group];
    if(st){
      st.gain.gain.setTargetAtTime(opts.gain!==undefined?opts.gain:0.6, ctx.currentTime, 0.03);
      clearTimeout(st.stopTimer);
      st.stopTimer=setTimeout(()=>stopLoopSample(group),140);
      return;
    }
    const src=ctx.createBufferSource(); src.buffer=arr[0]; src.loop=true;
    const g=ctx.createGain(); g.gain.value=0; g.gain.setTargetAtTime(opts.gain!==undefined?opts.gain:0.6,ctx.currentTime,0.02);
    src.connect(g).connect(sfxBus); src.start();
    loopStates[group]={src,gain:g,stopTimer:setTimeout(()=>stopLoopSample(group),140)};
  }
  function stopLoopSample(group){
    const st=loopStates[group]; if(!st) return;
    try{ st.gain.gain.setTargetAtTime(0,ctx.currentTime,0.04); st.src.stop(ctx.currentTime+0.18); }catch(e){}
    delete loopStates[group];
  }

  // ------------------------------------------------------------
  // Heavy-metal battle tracks. Standard waves alternate tracks; elites use a
  // separate boss arrangement. The files are authored loopable tracks.
  // ------------------------------------------------------------
  function startBattleMusic(){
    if(battleEl) return;
    for(const [key,file] of Object.entries(BATTLE_FILES)){
      const el=new Audio();
      el.src=(CI.BATTLE_SOURCES&&CI.BATTLE_SOURCES[key])||('assets/music/'+file);
      el.loop=true;
      el.preload='auto';
      el.volume=0;
      el.crossOrigin='anonymous';
      battlePlayers[key]=el;
    }
    battleTrackKey='battleA';
    battleEl=battlePlayers[battleTrackKey];
  }
  function chooseNormalTrack(){
    if(NORMAL_BATTLE_KEYS.length<2) return NORMAL_BATTLE_KEYS[0];
    let idx=Math.floor(Math.random()*NORMAL_BATTLE_KEYS.length);
    if(NORMAL_BATTLE_KEYS[idx]===battleTrackKey) idx=(idx+1)%NORMAL_BATTLE_KEYS.length;
    battleTrackCursor=idx;
    return NORMAL_BATTLE_KEYS[idx];
  }
  function selectBattleTrack(key,restart=true){
    if(!battlePlayers[key]) return;
    if(battleTrackKey!==key){
      for(const [k,el] of Object.entries(battlePlayers)){
        if(k!==key){ el.pause(); el.volume=0; }
      }
      battleTrackKey=key;
      battleEl=battlePlayers[key];
    }
    if(restart){ try{ battleEl.currentTime=0; }catch(e){} }
    battleEl.play().catch(()=>{});
  }
  function fadeBattle(target,seconds=1.2,element=battleEl){
    if(!element) return;
    if(battleFadeTimer) clearInterval(battleFadeTimer);
    const start=element.volume;
    const steps=Math.max(1,Math.round(seconds*20));
    let i=0;
    battleFadeTimer=setInterval(()=>{
      i++;
      const t=Math.min(1,i/steps);
      element.volume=Math.max(0,Math.min(1,start+(target-start)*t));
      if(t>=1){ clearInterval(battleFadeTimer); battleFadeTimer=null; if(target<=0.001) element.pause(); }
    },50);
  }
  A.waveSwell=function(track){
    if(!ctx) return;
    startBattleMusic();
    A.resume();
    const key=track==='boss'||boss?'boss':chooseNormalTrack();
    selectBattleTrack(key,true);
    fadeBattle(Math.min(1,volumes.music*1.48),0.35);
    battleOn=true;
  };
  A.getState=function(){
    return {
      ctx:ctx?ctx.state:null,
      combat,battleOn,
      battle:battleEl?{track:battleTrackKey,paused:battleEl.paused,volume:+battleEl.volume.toFixed(2),time:+battleEl.currentTime.toFixed(1),ready:battleEl.readyState,duration:+(battleEl.duration||0).toFixed(1),src:battleEl.src.slice(0,28)}:null,
      samples:Object.fromEntries(Object.entries(sampleBufs).map(([k,v])=>[k,v.length]))
    };
  };

  function makeImpulse(dur, decay){
    const rate=ctx.sampleRate, len=Math.floor(rate*dur);
    const buf=ctx.createBuffer(2,len,rate);
    for(let ch=0;ch<2;ch++){
      const d=buf.getChannelData(ch);
      for(let i=0;i<len;i++){
        d[i]=(Math.random()*2-1)*Math.pow(1-i/len, decay);
      }
    }
    return buf;
  }

  function makeNoise(dur){
    const rate=ctx.sampleRate, len=Math.floor(rate*dur);
    const buf=ctx.createBuffer(1,len,rate);
    const d=buf.getChannelData(0);
    for(let i=0;i<len;i++) d[i]=Math.random()*2-1;
    return buf;
  }

  A.resume = function(){
    if(!ctx) A.init();
    if(ctx && ctx.state==='suspended') ctx.resume();
    if(ambientEl){ ambientEl.play().catch(()=>{}); }
    started=true;
  };

  // ------------------------------------------------------------
  // Ambience from the reference video (embedded data URI)
  // ------------------------------------------------------------
  function startAmbience(){
    if(ambientEl) return;
    const src = CI.AMBIENT_SRC;
    if(src){
      ambientEl = new Audio();
      ambientEl.src = src;
      ambientEl.loop = true;
      ambientEl.volume = 0;
      ambientEl.crossOrigin='anonymous';
      ambientEl.play().catch(()=>{});
      // fade in gently
      const target = volumes.music*0.5;
      let v=0; const iv=setInterval(()=>{ v+=0.015; ambientEl.volume=Math.min(target,v); if(v>=target) clearInterval(iv); },80);
    } else {
      startSynthWind();
    }
  }

  let windGain=null;
  function startSynthWind(){
    if(!ctx || windGain) return;
    const src=ctx.createBufferSource(); src.buffer=noiseBuf; src.loop=true;
    const lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=420; lp.Q.value=0.4;
    const hp=ctx.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=90;
    windGain=ctx.createGain(); windGain.gain.value=0.05;
    src.connect(hp).connect(lp).connect(windGain).connect(ambientBus);
    src.start();
  }

  // ------------------------------------------------------------
  // Volume / mode
  // ------------------------------------------------------------
  A.setVolumes = function(v){
    volumes.sfx = U.clamp(v.sfx,0,1);
    volumes.music = U.clamp(v.music,0,1);
    if(sfxBus) sfxBus.gain.setTargetAtTime(volumes.sfx, ctx.currentTime, 0.05);
    if(musicBus) musicBus.gain.setTargetAtTime(volumes.music*0.8, ctx.currentTime, 0.05);
    if(ambientBus) ambientBus.gain.setTargetAtTime(volumes.music*0.55, ctx.currentTime, 0.05);
    if(ambientEl) ambientEl.volume = volumes.music*0.5;
    if(windGain) windGain.gain.setTargetAtTime(volumes.music*0.05, ctx.currentTime, 0.1);
    if(battleEl && battleOn && !battleEl.paused) battleEl.volume=Math.min(1,volumes.music*1.32);
  };

  A.setCombat = function(on){
    if(combat===on) return;
    combat=on;
    if(!ctx) return;
    if(on){
      A.resume();
      startBattleMusic();
      if(!battleOn) selectBattleTrack(boss?'boss':chooseNormalTrack(),true);
      if(battleEl){
        if(battleEl.paused){ battleEl.play().catch(()=>{}); }
        if(battleEl.volume<0.02 && battleOn){ try{ battleEl.currentTime=0; }catch(e){} }
        fadeBattle(Math.min(1,volumes.music*1.32),1.1);
        battleOn=true;
      }
    } else if(battleEl){
      fadeBattle(0,1.4);
      battleOn=false;
    }
  };
  A.setBoss = function(on){
    boss=on;
    if(!ctx || !battleOn) return;
    if(on) A.waveSwell('boss');
    else {
      selectBattleTrack(chooseNormalTrack(),true);
      fadeBattle(Math.min(1,volumes.music*1.32),0.6);
    }
  };
  A.setPaused = function(p){
    paused=p;
    if(ctx) master.gain.setTargetAtTime(p?0.0:1.0, ctx.currentTime, 0.08);
    if(ambientEl) ambientEl.muted = p;
    for(const el of Object.values(battlePlayers)) el.muted=p;
    for(const g of Object.keys(loopStates)) stopLoopSample(g);
  };

  A.startMusic = function(){
    if(!ctx) A.init();
    if(!ctx) return;
    A.resume();
    startBattleMusic();
    for(const el of Object.values(battlePlayers)) if(el.readyState===0) el.load();
  };
  A.stopMusic = function(){
    for(const el of Object.values(battlePlayers)){ el.pause(); el.currentTime=0; el.volume=0; }
    battleTrackKey=null;
    battleEl=null;
    battleOn=false;
  };

  // ------------------------------------------------------------
  // Music sequencing
  // ------------------------------------------------------------
  const CHORDS = [
    { root:73.42, notes:[146.83,174.61,220.00,293.66] },  // Dm
    { root:73.42, notes:[146.83,174.61,220.00,293.66] },
    { root:58.27, notes:[116.54,146.83,174.61,233.08] },  // Bb
    { root:58.27, notes:[116.54,146.83,174.61,233.08] },
    { root:49.00, notes:[98.00,116.54,146.83,196.00] },   // Gm
    { root:49.00, notes:[98.00,116.54,146.83,196.00] },
    { root:55.00, notes:[110.00,138.59,164.81,220.00] },  // A
    { root:55.00, notes:[110.00,138.59,164.81,220.00] }
  ];
  const MELODY = {
    0:[[0,220.0,5],[6,174.61,3],[8,293.66,6],[14,277.18,2]],
    1:[[0,261.63,5],[6,220.0,3],[8,174.61,6],[14,196.0,2]],
    2:[[0,233.08,5],[6,293.66,3],[8,349.23,6],[14,329.63,2]],
    3:[[0,329.63,6],[8,277.18,3],[12,220.0,4]],
    4:[[0,196.0,5],[6,233.08,3],[8,293.66,6],[14,261.63,2]],
    5:[[0,233.08,5],[6,293.66,3],[8,349.23,6],[14,392.0,2]],
    6:[[0,440.0,6],[8,329.63,4],[12,277.18,4]],
    7:[[0,220.0,10],[12,277.18,3]]
  };

  function scheduleMusic(){
    if(!ctx || paused) return;
    const horizon = ctx.currentTime + 0.16;
    while(nextStepTime < horizon){
      scheduleStep(stepIndex, nextStepTime);
      nextStepTime += STEP_DUR;
      stepIndex = (stepIndex+1) % TOTAL_STEPS;
    }
  }

  function scheduleStep(step, t){
    const bar = Math.floor(step/STEPS_PER_BAR);
    const s = step % STEPS_PER_BAR;
    const chord = CHORDS[bar];
    const battleGain = combat ? 1 : 0;
    if(battleGain < 0.01) return; // save CPU while calm; ambience plays

    // --- drums ---
    if([0,3,8,11].includes(s)) kick(t, s===0?0.55:0.4);
    if(s===4 || s===12) snare(t, 0.3);
    if(s%2===0) hat(t, s===14?0.14:0.075, s===14);
    if([0,6,10,14].includes(s)) taiko(t, s===0?0.5:0.32);
    // fill every 4th bar
    if(bar%4===3 && s>=12) taiko(t, 0.25 + (s-12)*0.06, 1.4);

    // --- bass ---
    if(s%2===0){
      const oct = (s===6||s===14)?2:1;
      bass(t, chord.root*oct, STEP_DUR*1.7, 0.22);
    }
    if(s===7 || s===15) bass(t, chord.root*1.5, STEP_DUR*1.2, 0.15);

    // --- chord pad ---
    if(s===0) pad(t, chord.notes, STEP_DUR*16, 0.055, bar%2===0);

    // --- brass stabs ---
    if(s===0 || s===8 || s===14){
      brass(t, chord.notes, 0.16, s===0?0.12:0.08);
    }

    // --- ostinato metal pluck ---
    if(s%2===0){
      const idx = (s/2)%4;
      const n = chord.notes[idx] * (s>=8?2:1);
      pluck(t, n, STEP_DUR*1.2, 0.035);
    }

    // --- lead melody ---
    const mel = MELODY[bar];
    if(mel){
      for(const [ms, freq, lenSteps] of mel){
        if(ms===s) lead(t, freq, STEP_DUR*lenSteps, 0.075);
      }
    }
    // --- boss layer ---
    if(boss){
      if(s===0) choir(t, chord.notes, STEP_DUR*16, 0.055);
      if(s===8) taiko(t, 0.5, 1.2);
      if(s%4===2) bell(t, chord.notes[3]*2, 0.12);
    }
  }

  function envGain(t, attack, decay, sustain, release, peak, dur){
    const g=ctx.createGain();
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak,0.0002), t+attack);
    if(decay>0) g.gain.exponentialRampToValueAtTime(Math.max(peak*sustain,0.0002), t+attack+decay);
    g.gain.exponentialRampToValueAtTime(0.0001, t+dur+release);
    return g;
  }

  function connectMus(node, gain, pan=0){
    if(pan!==0 && ctx.createStereoPanner){
      const p=ctx.createStereoPanner(); p.pan.value=pan;
      node.connect(p); p.connect(gain); gain.connect(musicBus);
    } else {
      node.connect(gain); gain.connect(musicBus);
    }
    gain.connect(reverbSend);
  }

  function kick(t, amp){
    const o=ctx.createOscillator(), g=ctx.createGain();
    o.type='sine'; o.frequency.setValueAtTime(150,t); o.frequency.exponentialRampToValueAtTime(42,t+0.13);
    g.gain.setValueAtTime(amp,t); g.gain.exponentialRampToValueAtTime(0.0001,t+0.34);
    o.connect(g); g.connect(musicBus); g.connect(reverbSend);
    o.start(t); o.stop(t+0.36);
    // click
    const n=ctx.createBufferSource(), ng=ctx.createGain(), hp=ctx.createBiquadFilter();
    n.buffer=noiseBuf; hp.type='highpass'; hp.frequency.value=1200; ng.gain.setValueAtTime(amp*0.22,t); ng.gain.exponentialRampToValueAtTime(0.0001,t+0.04);
    n.connect(hp).connect(ng).connect(musicBus); n.start(t); n.stop(t+0.05);
  }
  function snare(t, amp){
    const n=ctx.createBufferSource(), g=ctx.createGain(), hp=ctx.createBiquadFilter();
    n.buffer=noiseBuf; hp.type='bandpass'; hp.frequency.value=1900; hp.Q.value=0.7;
    g.gain.setValueAtTime(amp,t); g.gain.exponentialRampToValueAtTime(0.0001,t+0.19);
    n.connect(hp).connect(g); g.connect(musicBus); g.connect(reverbSend);
    n.start(t); n.stop(t+0.21);
    const o=ctx.createOscillator(), og=ctx.createGain(); o.type='triangle'; o.frequency.setValueAtTime(180,t);
    og.gain.setValueAtTime(amp*0.5,t); og.gain.exponentialRampToValueAtTime(0.0001,t+0.11);
    o.connect(og); og.connect(musicBus); o.start(t); o.stop(t+0.13);
  }
  function hat(t, amp, open){
    const n=ctx.createBufferSource(), g=ctx.createGain(), hp=ctx.createBiquadFilter();
    n.buffer=noiseBuf; hp.type='highpass'; hp.frequency.value=7200;
    g.gain.setValueAtTime(amp,t); g.gain.exponentialRampToValueAtTime(0.0001,t+(open?0.18:0.045));
    n.connect(hp).connect(g).connect(musicBus); n.start(t); n.stop(t+(open?0.2:0.06));
  }
  function taiko(t, amp, pitch=1){
    const o=ctx.createOscillator(), g=ctx.createGain();
    o.type='sine'; o.frequency.setValueAtTime(92/pitch,t); o.frequency.exponentialRampToValueAtTime(46,t+0.32);
    g.gain.setValueAtTime(amp,t); g.gain.exponentialRampToValueAtTime(0.0001,t+0.5);
    o.connect(g); g.connect(musicBus); g.connect(reverbSend); o.start(t); o.stop(t+0.52);
    const n=ctx.createBufferSource(), ng=ctx.createGain(), lp=ctx.createBiquadFilter();
    n.buffer=noiseBuf; lp.type='lowpass'; lp.frequency.value=380;
    ng.gain.setValueAtTime(amp*0.35,t); ng.gain.exponentialRampToValueAtTime(0.0001,t+0.12);
    n.connect(lp).connect(ng).connect(musicBus); n.start(t); n.stop(t+0.13);
  }
  function bass(t, freq, dur, amp){
    const o=ctx.createOscillator(), g=ctx.createGain(), lp=ctx.createBiquadFilter();
    o.type='sawtooth'; o.frequency.value=freq;
    lp.type='lowpass'; lp.frequency.setValueAtTime(420,t); lp.frequency.exponentialRampToValueAtTime(160,t+dur);
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(amp,t+0.008); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(lp).connect(g); g.connect(musicBus);
    o.start(t); o.stop(t+dur+0.03);
  }
  function pad(t, notes, dur, amp, bright){
    for(let i=0;i<notes.length;i++){
      const o=ctx.createOscillator(), g=ctx.createGain(), lp=ctx.createBiquadFilter();
      o.type=i%2?'triangle':'sawtooth'; o.frequency.value=notes[i]*(i===3?0.5:1);
      o.detune.value=(i-1.5)*7;
      lp.type='lowpass'; lp.frequency.value=bright?900:520; lp.Q.value=0.4;
      g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(amp,t+0.6); g.gain.linearRampToValueAtTime(0.0001,t+dur+0.5);
      o.connect(lp).connect(g); g.connect(musicBus); g.connect(reverbSend);
      o.start(t); o.stop(t+dur+0.55);
    }
  }
  function brass(t, notes, dur, amp){
    for(let i=0;i<notes.length;i++){
      const o=ctx.createOscillator(), g=ctx.createGain(), lp=ctx.createBiquadFilter();
      o.type='sawtooth'; o.frequency.value=notes[i]*2;
      lp.type='lowpass'; lp.frequency.setValueAtTime(2600,t); lp.frequency.exponentialRampToValueAtTime(500,t+dur);
      g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(amp,t+0.012); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
      o.connect(lp).connect(g); g.connect(musicBus); g.connect(reverbSend);
      o.start(t); o.stop(t+dur+0.02);
    }
  }
  function pluck(t, freq, dur, amp){
    const o=ctx.createOscillator(), g=ctx.createGain(), lp=ctx.createBiquadFilter();
    o.type='square'; o.frequency.value=freq;
    lp.type='lowpass'; lp.frequency.setValueAtTime(3200,t); lp.frequency.exponentialRampToValueAtTime(700,t+dur);
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(amp,t+0.005); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(lp).connect(g); g.connect(musicBus);
    if(ctx.createStereoPanner){ const p=ctx.createStereoPanner(); p.pan.value=Math.sin(t*2)*0.35; g.disconnect(); g.connect(p); p.connect(musicBus); g.connect(reverbSend); }
    o.start(t); o.stop(t+dur+0.02);
  }
  function lead(t, freq, dur, amp){
    const o=ctx.createOscillator(), g=ctx.createGain(), lp=ctx.createBiquadFilter();
    o.type='sawtooth'; o.frequency.setValueAtTime(freq,t);
    if(Math.random()<0.18) o.detune.value=(Math.random()-.5)*18;
    lp.type='lowpass'; lp.frequency.setValueAtTime(2400,t); lp.frequency.exponentialRampToValueAtTime(1100,t+dur);
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(amp,t+0.02); g.gain.exponentialRampToValueAtTime(amp*0.55,t+dur*0.7); g.gain.exponentialRampToValueAtTime(0.0001,t+dur+0.25);
    o.connect(lp).connect(g); g.connect(musicBus); g.connect(reverbSend);
    o.start(t); o.stop(t+dur+0.3);
  }
  function choir(t, notes, dur, amp){
    for(const n of notes){
      for(const d of [-8,8]){
        const o=ctx.createOscillator(), g=ctx.createGain(), lp=ctx.createBiquadFilter();
        o.type='triangle'; o.frequency.value=n*0.5; o.detune.value=d;
        lp.type='lowpass'; lp.frequency.value=900;
        g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(amp,t+1.0); g.gain.linearRampToValueAtTime(0.0001,t+dur);
        o.connect(lp).connect(g); g.connect(musicBus); g.connect(reverbSend);
        o.start(t); o.stop(t+dur+0.1);
      }
    }
  }
  function bell(t, freq, amp){
    const o=ctx.createOscillator(), g=ctx.createGain();
    o.type='sine'; o.frequency.value=freq;
    g.gain.setValueAtTime(amp,t); g.gain.exponentialRampToValueAtTime(0.0001,t+0.6);
    o.connect(g); g.connect(musicBus); g.connect(reverbSend); o.start(t); o.stop(t+0.62);
  }

  // ------------------------------------------------------------
  // SFX helpers
  // ------------------------------------------------------------
  function spatial(pos, baseGain=1){
    if(!pos) return {gain:baseGain, pan:0};
    const g=CI.game;
    if(!g || !g.player || !g.camera) return {gain:baseGain, pan:0};
    const cx=g.player.pos.x, cz=g.player.pos.z;
    const dx=pos.x-cx, dz=pos.z-cz;
    const dist=Math.hypot(dx,dz);
    const att=U.clamp(1-dist/55,0,1); const gain=baseGain*(att*att);
    // right vector from yaw
    const yaw=g.player.yaw||0;
    const rx=Math.cos(yaw), rz=-Math.sin(yaw);
    const pan=U.clamp((dx*rx+dz*rz)/Math.max(6,dist),-1,1)*0.85;
    return {gain, pan};
  }

  function outNode(gain, pan){
    if(ctx.createStereoPanner && Math.abs(pan)>0.001){
      const p=ctx.createStereoPanner(); p.pan.value=pan;
      p.connect(sfxBus); return p;
    }
    return sfxBus;
  }

  function noiseBurst(t, dur, filterType, freq, gain, pan, q=1){
    const n=ctx.createBufferSource(), g=ctx.createGain(), f=ctx.createBiquadFilter();
    n.buffer=noiseBuf; f.type=filterType; f.frequency.value=freq; f.Q.value=q;
    g.gain.setValueAtTime(gain,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    n.connect(f).connect(g).connect(outNode(gain,pan));
    n.start(t); n.stop(t+dur+0.02);
  }
  function tone(t, dur, type, f0, f1, gain, pan){
    const o=ctx.createOscillator(), g=ctx.createGain();
    o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(f1,1),t+dur);
    g.gain.setValueAtTime(gain,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g).connect(outNode(gain,pan)); o.start(t); o.stop(t+dur+0.02);
  }

  A.sfx = function(name, opts={}){
    if(!ctx || paused) return;
    const t=ctx.currentTime + (opts.delay||0);
    const sp=spatial(opts.pos, opts.gain!==undefined?opts.gain:1);
    if(sp.gain<=0.001) return;
    const pan=opts.pan!==undefined?opts.pan:sp.pan;
    const g=sp.gain;
    const spos=opts.pos;

    // recorded gunshot/foley samples first
    if(name==='pistol' && playSample('pistol',{pos:spos,gain:g*0.95,rate:0.97+Math.random()*0.07})) return;
    if((name==='shotgun'||name==='double') && playSample('shotgun',{pos:spos,gain:g*1.0,rate:0.95+Math.random()*0.08})) return;
    if(name==='ak' && playSample('ak',{pos:spos,gain:g*0.9,rate:0.97+Math.random()*0.06})) return;
    if(name==='mp40' && (playSample('ak',{pos:spos,gain:g*0.62,rate:1.24+Math.random()*0.08}) || playSample('pistol',{pos:spos,gain:g*0.7,rate:0.92}))) return;
    if(name==='minigun'){ startLoopSample('gatling',{gain:g*0.5}); return; }
    if(name==='dshk'){ startLoopSample('mg42',{gain:g*0.6}); return; }
    if((name==='rpg'||name==='autolauncher'||name==='naval') && playSample('launcher',{pos:spos,gain:g*0.9,rate:name==='naval'?0.85:1.05})) return;
    if(name==='vog' && playSample('launcher',{pos:spos,gain:g*0.62,rate:1.55+Math.random()*0.1})) return;
    if(name==='explosion' && playSample(g>1.05?'nuke':'explosion',{pos:spos,gain:g*1.0,rate:0.92+Math.random()*0.12})) return;
    if(name==='explosion_small' && playSample('explosion',{pos:spos,gain:g*0.65,rate:0.85+Math.random()*0.1})) return;
    if(name==='reload'){
      playSample('reload_out',{pos:spos,gain:g*0.55,rate:1});
      setTimeout(()=>playSample('reload_in',{pos:spos,gain:g*0.5,rate:1}),230);
      setTimeout(()=>playSample('slide',{pos:spos,gain:g*0.4,rate:1}),420);
      return;
    }
    if(name==='cluck' && playSample('chicken',{pos:spos,gain:g*0.55,rate:0.9+Math.random()*0.2,offset:Math.random()*1.8,duration:0.7})) return;
    if(name==='squawk' && playSample('chicken',{pos:spos,gain:g*0.7,rate:0.8+Math.random()*0.15,offset:Math.random()*1.5,duration:0.55})) return;
    if(name==='chicken_death'){
      const calls=[
        {offset:0.08,duration:0.62,rate:0.82},
        {offset:0.52,duration:0.48,rate:1.06},
        {offset:1.02,duration:0.7,rate:0.93},
        {offset:1.58,duration:0.52,rate:1.14}
      ];
      const call=calls[(Math.random()*calls.length)|0];
      if(playSample('chicken',{pos:spos,gain:g*0.88,rate:call.rate*(opts.pitch||1),offset:call.offset,duration:call.duration})) return;
    }
    if(name==='gobble_hurt' && playSample('chicken',{pos:spos,gain:g*0.55,rate:0.55,offset:Math.random()*1.5,duration:0.7})) return;

    switch(name){
      case 'pistol':
        noiseBurst(t,0.11,'bandpass',1900,g*0.45,pan,1.0);
        tone(t,0.07,'square',210,70,g*0.3,pan);
        noiseBurst(t,0.04,'highpass',5200,g*0.2,pan);
        break;
      case 'shotgun':
        noiseBurst(t,0.32,'lowpass',1100,g*0.85,pan,0.6);
        tone(t,0.18,'sine',120,38,g*0.55,pan);
        noiseBurst(t,0.06,'highpass',4000,g*0.25,pan);
        break;
      case 'double':
        noiseBurst(t,0.38,'lowpass',900,g*0.9,pan,0.5);
        tone(t,0.2,'sine',100,35,g*0.6,pan);
        break;
      case 'ak':
        noiseBurst(t,0.11,'bandpass',2100,g*0.35,pan,1.1);
        tone(t,0.07,'square',230,70,g*0.26,pan);
        break;
      case 'mp40':
        noiseBurst(t,0.055,'bandpass',2600,g*0.24,pan,1.4);
        tone(t,0.04,'square',300,120,g*0.14,pan);
        break;
      case 'minigun':
        noiseBurst(t,0.07,'bandpass',2800,g*0.28,pan,1.5);
        tone(t,0.05,'square',300,100,g*0.12,pan);
        break;
      case 'dshk':
        noiseBurst(t,0.26,'lowpass',1400,g*0.85,pan,0.7);
        tone(t,0.16,'sine',100,32,g*0.55,pan);
        noiseBurst(t,0.05,'highpass',3000,g*0.3,pan);
        break;
      case 'rpg':
        noiseBurst(t,0.5,'lowpass',700,g*0.7,pan,0.4);
        tone(t,0.4,'sine',90,45,g*0.4,pan);
        break;
      case 'autolauncher':
        noiseBurst(t,0.28,'lowpass',900,g*0.55,pan,0.5);
        tone(t,0.22,'sine',130,55,g*0.3,pan);
        break;
      case 'vog':
        noiseBurst(t,0.2,'lowpass',1100,g*0.55,pan,0.6);
        tone(t,0.16,'sine',150,58,g*0.42,pan);
        noiseBurst(t+0.02,0.05,'highpass',3200,g*0.12,pan,1.2);
        break;
      case 'mortar':
        noiseBurst(t,0.34,'lowpass',520,g*0.85,pan,0.5);
        tone(t,0.3,'sine',95,42,g*0.65,pan);
        noiseBurst(t+0.02,0.06,'bandpass',1500,g*0.2,pan,2.0);
        break;
      case 'shell_whistle': {
        // incoming mortar shell: descending two-tone whistle
        const o=ctx.createOscillator(), wg=ctx.createGain();
        o.type='sine';
        o.frequency.setValueAtTime(2200,t); o.frequency.exponentialRampToValueAtTime(640,t+1.15);
        wg.gain.setValueAtTime(0.0001,t);
        wg.gain.exponentialRampToValueAtTime(Math.max(0.0002,g*0.17),t+0.3);
        wg.gain.exponentialRampToValueAtTime(0.0001,t+1.22);
        o.connect(wg); wg.connect(outNode(gain,pan)); o.start(t); o.stop(t+1.26);
        const o2=ctx.createOscillator(), wg2=ctx.createGain();
        o2.type='triangle';
        o2.frequency.setValueAtTime(1100,t); o2.frequency.exponentialRampToValueAtTime(320,t+1.15);
        wg2.gain.setValueAtTime(0.0001,t);
        wg2.gain.exponentialRampToValueAtTime(Math.max(0.0002,g*0.07),t+0.32);
        wg2.gain.exponentialRampToValueAtTime(0.0001,t+1.22);
        o2.connect(wg2); wg2.connect(outNode(gain,pan)); o2.start(t); o2.stop(t+1.26);
        break;
      }
      case 'laser':
        tone(t,0.24,'sine',1600,220,g*0.26,pan);
        tone(t,0.18,'triangle',820,110,g*0.11,pan);
        tone(t+0.01,0.1,'sine',2600,900,g*0.05,pan);
        noiseBurst(t,0.07,'highpass',4200,g*0.05,pan,0.8);
        break;
      case 'naval':
        noiseBurst(t,0.9,'lowpass',500,g*1.0,pan,0.4);
        tone(t,0.6,'sine',70,28,g*0.8,pan);
        noiseBurst(t,0.18,'bandpass',1200,g*0.3,pan);
        break;
      case 'grenade_throw':
        noiseBurst(t,0.16,'bandpass',800,g*0.16,pan,2);
        break;
      case 'mine_place':
        tone(t,0.08,'square',700,500,g*0.15,pan);
        tone(t+0.12,0.08,'square',900,700,g*0.12,pan);
        break;
      case 'reload':
        noiseBurst(t,0.06,'bandpass',1200,g*0.16,pan,2);
        noiseBurst(t+0.16,0.05,'bandpass',900,g*0.16,pan,2);
        noiseBurst(t+0.35,0.07,'bandpass',1500,g*0.14,pan,2);
        break;
      case 'empty':
        tone(t,0.04,'square',900,700,g*0.12,pan);
        break;
      case 'explosion':
        noiseBurst(t,0.9,'lowpass',600,g*0.95,pan,0.3);
        tone(t,0.5,'sine',95,28,g*0.8,pan);
        noiseBurst(t,0.2,'highpass',2200,g*0.2,pan);
        break;
      case 'explosion_small':
        noiseBurst(t,0.4,'lowpass',800,g*0.55,pan,0.4);
        tone(t,0.25,'sine',140,45,g*0.4,pan);
        break;
      case 'hit':
        noiseBurst(t,0.04,'bandpass',2200,g*0.12,pan,2);
        break;
      case 'hitmarker':
        tone(t,0.035,'square',1500,1200,g*0.055,pan);
        break;
      case 'headshot':
        tone(t,0.12,'sine',1600,2200,g*0.12,pan);
        tone(t,0.09,'square',2400,3000,g*0.04,pan);
        break;
      case 'kill':
        noiseBurst(t,0.14,'bandpass',900,g*0.18,pan,1.4);
        tone(t,0.16,'sine',300,140,g*0.1,pan);
        break;
      case 'hurt':
        tone(t,0.16,'sawtooth',180,80,g*0.24,pan);
        noiseBurst(t,0.1,'lowpass',600,g*0.16,pan,0.8);
        break;
      case 'pickup':
        tone(t,0.09,'sine',660,880,g*0.16,pan);
        tone(t+0.09,0.12,'sine',990,1320,g*0.14,pan);
        break;
      case 'pickup_weapon':
        tone(t,0.08,'square',440,550,g*0.1,pan);
        tone(t+0.08,0.09,'square',660,880,g*0.1,pan);
        tone(t+0.18,0.16,'sine',990,1320,g*0.12,pan);
        break;
      case 'cluck':
        {
          const n=opts.pitch||1;
          tone(t,0.07,'sawtooth',520*n,340*n,g*0.08,pan);
          tone(t+0.08,0.1,'sawtooth',620*n,280*n,g*0.07,pan);
        }
        break;
      case 'chicken_death':
        {
          const n=opts.pitch||1;
          const variant=Math.random();
          const base=variant<0.33?460:(variant<0.66?610:390);
          tone(t,0.11,'sawtooth',base*n,base*0.56*n,g*0.12,pan);
          tone(t+0.1,0.13,'sawtooth',base*1.16*n,base*0.42*n,g*0.1,pan);
          noiseBurst(t+0.04,0.12,'bandpass',1050+variant*450,g*0.045,pan,1.2);
        }
        break;
      case 'gobble':
        {
          const n=opts.pitch||1;
          for(let i=0;i<6;i++){
            tone(t+i*0.065,0.09,'triangle',(360-i*22)*n,(300-i*18)*n,g*0.08,pan);
            tone(t+i*0.065+0.01,0.06,'sine',(720-i*40)*n,(620-i*36)*n,g*0.035,pan);
          }
          noiseBurst(t,0.22,'bandpass',900,g*0.05,pan,1.4);
        }
        break;
      case 'squawk':
        tone(t,0.18,'sawtooth',780,220,g*0.16,pan);
        noiseBurst(t,0.12,'bandpass',1400,g*0.1,pan,1);
        break;
      case 'gobble_hurt':
        tone(t,0.22,'sawtooth',260,120,g*0.2,pan);
        break;
      case 'bomb_beep':
        tone(t,0.07,'square',1200,1200,g*0.13,pan);
        break;
      case 'bomb_arm':
        tone(t,0.1,'square',500,900,g*0.1,pan);
        break;
      case 'wing':
        noiseBurst(t,0.18,'bandpass',700,g*0.15,pan,0.6);
        break;
      case 'dash':
        noiseBurst(t,0.22,'bandpass',500,g*0.18,pan,0.5);
        break;
      case 'jump':
        noiseBurst(t,0.12,'bandpass',400,g*0.08,pan,0.7);
        break;
      case 'land':
        noiseBurst(t,0.1,'lowpass',300,g*0.12,pan,0.7);
        break;
      case 'sigil_hit':
        tone(t,0.2,'square',220,180,g*0.12,pan);
        noiseBurst(t,0.1,'bandpass',700,g*0.12,pan,1.2);
        break;
      case 'sigil_break':
        noiseBurst(t,1.2,'lowpass',500,g*0.8,pan,0.3);
        for(let i=0;i<5;i++) tone(t+i*0.08,0.3,'sine',400-i*50,80,g*0.15,pan);
        break;
      case 'portal':
        tone(t,0.8,'sine',110,220,g*0.15,pan);
        tone(t+0.3,0.9,'sine',165,330,g*0.1,pan);
        break;
      case 'portal_open':
        for(let i=0;i<6;i++) tone(t+i*0.12,0.9,'sine',220*(1+i*0.25),330*(1+i*0.25),g*0.12,pan);
        noiseBurst(t,1.6,'bandpass',600,g*0.25,pan,0.4);
        break;
      case 'victory':
        {
          const notes=[293.66,349.23,440,587.33,880];
          notes.forEach((f,i)=>{ tone(t+i*0.16,0.7,'sine',f,f,g*0.13,pan); tone(t+i*0.16,0.7,'triangle',f*2,f*2,g*0.04,pan); });
        }
        break;
      case 'defeat':
        tone(t,1.2,'sawtooth',220,55,g*0.2,pan);
        tone(t,1.4,'sine',110,40,g*0.2,pan);
        break;
      case 'perk':
        // satisfying "something clicked into place" upgrade chime
        tone(t,0.09,'square',620,880,g*0.075,pan);
        tone(t+0.06,0.12,'triangle',880,1320,g*0.11,pan);
        tone(t+0.15,0.34,'sine',1320,1760,g*0.13,pan);
        tone(t+0.15,0.36,'sine',660,660,g*0.07,pan);
        tone(t+0.22,0.42,'sine',1980,1980,g*0.055,pan);
        noiseBurst(t+0.11,0.22,'highpass',4800,g*0.05,pan,0.6);
        break;
      case 'ui':
        tone(t,0.06,'square',700,900,g*0.05,pan);
        break;
      case 'ui_click':
        tone(t,0.05,'square',500,700,g*0.07,pan);
        break;
      case 'objective':
        tone(t,0.3,'sine',440,660,g*0.12,pan);
        tone(t+0.12,0.35,'sine',660,990,g*0.1,pan);
        break;
      case 'armor':
        noiseBurst(t,0.08,'bandpass',1800,g*0.12,pan,1.5);
        tone(t,0.18,'sine',330,660,g*0.1,pan);
        break;
      case 'lowammo':
        tone(t,0.06,'square',1200,900,g*0.08,pan);
        break;
    }
  };
})();
