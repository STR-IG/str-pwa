import './jsQR.js';
export function initReader(client,demo=null){
  const video=document.querySelector('#dubi-video'), info=document.querySelector('#dubi-info');
  const number=document.querySelector('#dubi-number'), button=document.querySelector('#dubi-scan');
  let active=false, version=0, task;
  const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d',{willReadFrequently:true});
  function stop(){
    ++version;
    demo?.(null);
    clearTimeout(task);
    active=false;
    video.srcObject?.getTracks().forEach(t=>t.stop());
    video.srcObject=null;
    video.hidden=true;
    canvas.width=0;
    number.textContent='';
    info.textContent='Escanea el QR del carné en otro móvil.';
    button.textContent='Escanear carné';
    button.disabled=false;
    document.removeEventListener('visibilitychange',hide);
    window.removeEventListener('pagehide',stop);
  }
  function hide(){if(document.hidden)stop()}
  async function check(token){
    const group=!!demo&&token.startsWith('STR-GROUP:');
    if(group)token=token.slice(10);
    stop();
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('pagehide',stop);
    const id=version;
    if(!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(token)){
      info.textContent='QR no reconocido. Abre Mi carné STR.';
      return;
    }
    button.disabled=true;
    info.textContent='Validando…';
    try{
      const {data,error}=await client.rpc(group?'dubi_scan_group':demo?'dubi_demo_scan':'asturianu_test_scan',{p_token:token});
      if(id!==version)return;
      if(error)throw error;
      info.textContent=data?(group?'✓ Pedido conjunto · Paga el carné':'✓ Carné válido'):'Código caducado, utilizado o no válido. Prueba con un nuevo QR.';
      number.textContent=(demo?data?.number:data)||'';
      if(demo&&data)demo(data.ticket,group);
    }catch{if(id===version)info.textContent='No se pudo validar. Comprueba la sesión y la conexión.'}
    finally{if(id===version)button.disabled=false}
  }
  button.onclick=async()=>{
    if(active){stop();return}
    stop();
    const id=version;
    active=true;
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('pagehide',stop);
    button.textContent='Cancelar';
    info.textContent='Centra el QR dentro de la cámara.';
    try{
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
      if(id!==version){stream.getTracks().forEach(t=>t.stop());return}
      video.srcObject=stream;
      video.hidden=false;
      await video.play();
      function read(){
        if(id!==version)return;
        if(video.readyState>=2&&video.videoWidth){
          canvas.width=Math.min(800,video.videoWidth);
          canvas.height=Math.round(canvas.width*video.videoHeight/video.videoWidth);
          ctx.drawImage(video,0,0,canvas.width,canvas.height);
          const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
          const qr=window.jsQR(pixels.data,canvas.width,canvas.height);
          if(qr){check(qr.data);return}
        }
        task=setTimeout(read,150);
      }
      read();
    }catch{if(id===version){stop();info.textContent='No se pudo abrir la cámara. Revisa los permisos del navegador.'}}
  };
  return stop;
}
