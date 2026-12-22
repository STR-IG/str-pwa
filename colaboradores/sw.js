self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  if(event.request.mode!=='navigate'||!event.request.url.startsWith(self.registration.scope))return;
  event.respondWith(fetch(event.request,{cache:'no-store'}).catch(()=>new Response(
    '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>STR Colaboradores</title><body style="font:18px system-ui;margin:32px"><h1>Sin conexión</h1><p>Conecta el móvil a internet para validar carnés y registrar sellos.</p><a href="./">Volver a intentar</a></body></html>',
    {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});
