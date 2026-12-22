let offer;
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  offer=event;
});
document.addEventListener('DOMContentLoaded',()=>{
  const area=document.querySelector('#installation');
  const help=document.querySelector('#help');
  const standalone=matchMedia('(display-mode: standalone)');
  const update=()=>area.hidden=standalone.matches||navigator.standalone===true;
  update();
  standalone.addEventListener?.('change',update);
  window.addEventListener('appinstalled',()=>area.hidden=true);
  document.querySelector('#install').onclick=async()=>{
    if(!offer){help.hidden=!help.hidden;return}
    const current=offer;
    offer=null;
    try{await current.prompt();await current.userChoice}catch{help.hidden=false}
  };
  if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{help.hidden=false});
});
