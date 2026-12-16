(() => {
  const online = document.documentElement.dataset.streaming === 'true' && location.protocol !== 'file:';
  const heights = online ? [2160,1080,720,480,360,240] : [2160,1080];
  let chosen='auto', active=null;
  const format = h => h===2160?'2160p · 4K':h===1080?'1080p · HD':h+'p';
  const options = [['auto','Auto'],...heights.map(h=>[String(h),format(h)])];
  function mount(video){
    dispose();
    const box=document.createElement('div');
    box.className='quality-box';
    const menu=document.createElement('select');
    menu.setAttribute('aria-label','Video quality');
    menu.title='Video quality';
    const info=document.createElement('span');
    info.setAttribute('role','status');
    box.append(menu,info);
    video.parentElement.append(box);
    let player=null, mode='local', savedTime=0, resume=false, serial=0, hideTimer, current=0, fallback=false;
    const supported = online && window.Hls?.isSupported();
    const native = online && !supported && !!video.canPlayType('application/vnd.apple.mpegurl');
    const localFiles={1080:'WAVE_Enhanced_HD.mp4',2160:'WAVE_Enhanced_4K.mp4'};
    const available = online && !supported && !native ? [] : options;
    for(const [value,label] of available)menu.add(new Option(label,value));
    menu.value=chosen;
    const visible=()=>{
      box.classList.remove('quiet');
      clearTimeout(hideTimer);
      if(!video.paused)hideTimer=setTimeout(()=>box.classList.add('quiet'),3200);
    };
    function display(h){
      current=h||0;
      if(menu.options.length)menu.options[0].text=chosen==='auto'&&current?'Auto · '+(current===2160?'4K':current+'p'):'Auto';
      info.textContent=fallback?'HD fallback':'';
      visible();
    }
    function switchSource(url,initial=false){
      const ticket=++serial;
      if(!initial && video.readyState){ savedTime=video.currentTime;resume=!video.paused; }
      const loaded=()=>{
        if(ticket!==serial)return;
        if(savedTime)video.currentTime=Math.min(savedTime,video.duration||savedTime);
        display(video.videoHeight);
        if(resume)video.play().catch(()=>{info.textContent='Press Play to resume'});
      };
      video.addEventListener('loadedmetadata',loaded,{once:true});
      video.src=url;
      video.load();
    }
    function failover(){
      if(fallback||active?.video!==video)return;
      if(video.readyState){savedTime=video.currentTime;resume=!video.paused}
      fallback=true;
      player?.destroy();player=null;
      menu.hidden=true;
      mode='fallback';
      switchSource('WAVE_Final_HD.mp4',true);
      display(0);
    }
    function select(value,initial=false){
      if(!available.some(([id])=>id===value)||fallback)return;
      chosen=value;
      menu.value=value;
      menu.blur();
      if(mode==='hls'){
        if(player.levels.length){
          const index=player.levels.findIndex(l=>l.height===Number(value));
          if(value==='auto')player.loadLevel=-1;
          else if(index>=0)player.currentLevel=index;
        }
      }else if(mode==='native'){
        switchSource(value==='auto'?'quality/master.m3u8':'quality/'+value+'/index.m3u8',initial);
      }else{
        const h=value==='auto'?(screen.width*devicePixelRatio>1920 && video.canPlayType('video/mp4; codecs="avc1.640033"')?2160:1080):Number(value);
        switchSource(localFiles[h],initial);
      }
      display(current);
    }
    menu.onchange=()=>select(menu.value);
    const film=video.closest('.official-film');
    for(const event of ['pointermove','pointerdown','focusin','keydown'])film.addEventListener(event,visible);
    for(const event of ['play','pause','ended'])video.addEventListener(event,visible);
    video.addEventListener('resize',()=>{if(video.videoHeight)display(video.videoHeight)});
    video.addEventListener('error',()=>{if(!fallback && mode!=='hls')failover()});
    active={video,select,options:()=>fallback?[]:available,
      label:()=>fallback?'HD fallback':(chosen==='auto'?'Auto':'')+(current?(chosen==='auto'?' · ':'')+format(current):''),
      dispose(){serial++;clearTimeout(hideTimer);player?.destroy();player=null;box.remove()}};
    if(config.video.startsWith('blob:')){menu.hidden=true;video.src=config.video;return}
    if(supported){
      mode='hls';
      player=new Hls({startLevel:-1,capLevelToPlayerSize:false,maxBufferLength:18,maxMaxBufferLength:40,abrEwmaDefaultEstimate:2500000});
      let mediaRecovery=false;
      player.on(Hls.Events.ERROR,(_,data)=>{
        if(!data.fatal||!player)return;
        if(data.type===Hls.ErrorTypes.MEDIA_ERROR&&!mediaRecovery){mediaRecovery=true;player.recoverMediaError();return}
        failover();
      });
      player.on(Hls.Events.MANIFEST_PARSED,()=>{
        if(chosen!=='auto')select(chosen);
      });
      player.on(Hls.Events.LEVEL_SWITCHED,(_,data)=>display(player?.levels[data.level]?.height));
      player.attachMedia(video);
      player.loadSource('quality/master.m3u8');
    }else if(online && !native)failover();
    else {mode=native?'native':'local';select(chosen,true)}
  }
  function dispose(){const old=active;active=null;old?.dispose()}
  window.WaveQuality={mount,dispose,options,select:id=>active?.select(id),label:()=>active?.label()||'',enabled:()=>!!active?.options().length};
})();
