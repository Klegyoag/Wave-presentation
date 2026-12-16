(() => {
  'use strict';
  const service='c29d18aa-a23f-40c8-8b12-21ea30d0aa34';
  const api=window.WaveRemote;
  const button=document.getElementById('web-remote');
  const dialog=document.getElementById('remote-help');
  const notice=document.getElementById('remote-notice');
  const choose=document.getElementById('choose-phone');
  const allPorts=document.getElementById('all-ports');
  const spp='00001101-0000-1000-8000-00805f9b34fb';
  const supported=!!navigator.serial?.requestPort;
  let active=null;
  const encoder=new TextEncoder();
  function explain(message=''){
    notice.textContent=message;
    choose.hidden=allPorts.hidden=!supported;
    if(!dialog.open) dialog.showModal();
  }
  button.onclick=()=>{
    if(active){void close(active);return;}
    explain(supported?'':'Open this page in desktop Chrome 117 or newer over HTTPS to connect.');
  };
  async function close(session,message=''){
    if(active!==session) return;
    active=null;
    button.disabled=true;
    clearTimeout(session.timer);
    clearInterval(session.poll);
    try{await session.reader?.cancel()}catch{}
    try{session.reader?.releaseLock()}catch{}
    try{await session.writer?.abort()}catch{}
    try{session.writer?.releaseLock()}catch{}
    try{await session.port.close()}catch{}
    button.disabled=false;
    button.textContent='Connect Remote';
    button.removeAttribute('data-connected');
    if(message)explain(message);
  }
  function send(session,packet){
    const line=JSON.stringify(packet)+'\n';
    session.writes=session.writes.then(async()=>{
      if(active===session)await session.writer.write(encoder.encode(line));
    }).catch(()=>close(session,'Connection lost. Start the phone remote again.'));
  }
  function sync(session){
    if(active!==session||!session.ready)return;
    const state=api.getState();
    const key=JSON.stringify(state);
    if(key!==session.previous){session.previous=key;send(session,state);}
  }
  async function processLine(session,line){
    if(active!==session)return;
    const data=JSON.parse(line);
    if(!session.ready){
      if(data?.type!=='hello'||data.version!==1||data.client!=='wave-android')throw Error('handshake');
      clearTimeout(session.timer);
      session.ready=true;
      button.textContent='Disconnect Remote';
      button.dataset.connected='true';
      send(session,{type:'welcome',version:1});
      const manifest=api.getManifest();
      send(session,{type:'manifest',version:1,chapters:manifest.chapters,actions:manifest.actions.map(({id,label,chapter,section})=>({id,label,chapter,section}))});
      sync(session);
      session.poll=setInterval(()=>sync(session),250);
      return;
    }
    if(data?.type!=='execute'||typeof data.id!=='string')return;
    const id=data.id;
    if(!['next','previous','home',...api.getState().controls].includes(id)){
      send(session,{type:'error',message:'This control is unavailable on the current slide.'});
      return;
    }
    try{
      await api.execute(id==='home'?'slide.0':id);
      sync(session);
      send(session,{type:'ack',id});
    }catch{
      send(session,{type:'error',message:id==='film.play'?'Press Play in Chrome once to allow video playback.':'Control unavailable. Try again.'});
    }
  }
  async function receive(session){
    const decoder=new TextDecoder();
    let buffer='';
    try{
      while(active===session){
        const {done,value}=await session.reader.read();
        if(done)break;
        buffer+=decoder.decode(value,{stream:true});
        let end;
        while((end=buffer.indexOf('\n'))>=0){
          if(end>4096)throw Error('Long message');
          const line=buffer.slice(0,end).trim();
          buffer=buffer.slice(end+1);
          if(line)await processLine(session,line);
        }
        if(buffer.length>4096)throw Error('Long message');
      }
      await close(session);
    }catch{await close(session,'Remote disconnected. Start the remote again and select your phone.');}
  }
  choose.onclick=()=>connect(false);
  allPorts.onclick=()=>connect(true);
  async function connect(unfiltered){
    if(active||!supported)return;
    choose.disabled=allPorts.disabled=true;
    try{
      const port=unfiltered ? await navigator.serial.requestPort() :
        await navigator.serial.requestPort({
          allowedBluetoothServiceClassIds:[service],
          filters:[{bluetoothServiceClassId:service},{bluetoothServiceClassId:spp}]
        });
      const info=port.getInfo();
      if(info.usbVendorId!==undefined || (info.bluetoothServiceClassId &&
          ![service,spp].includes(info.bluetoothServiceClassId.toLowerCase()))){
        explain('Choose the Bluetooth port for your WAVE phone.');
        return;
      }
      await port.open({baudRate:115200,bufferSize:65536});
      const session=active={port,writes:Promise.resolve(),ready:false};
      session.reader=port.readable.getReader();
      session.writer=port.writable.getWriter();
      dialog.close();
      button.textContent='Connecting…';
      button.blur();
      session.timer=setTimeout(()=>close(session,'No response. Start the remote in WAVE on your phone and retry.'),15000);
      void receive(session);
    }catch(e){
      if(active)await close(active);
      explain(e.name==='NotFoundError'?'No phone selected. Keep the phone on the Ready screen and try Show all ports.':'Could not open the remote. Check Bluetooth, close other connected tabs and try again.');
    }finally{choose.disabled=allPorts.disabled=false;}
  };
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('close',()=>button.blur());
  window.addEventListener('pagehide',()=>{if(active)void close(active)});
})();
