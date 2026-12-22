const byId=id=>document.getElementById(id);
let version=0;
export function openPartners(client){
  const form=byId('partner-form'),list=byId('partner-list'),info=byId('partner-info');
  const add=byId('new-partner'),error=byId('partner-error'),cancel=byId('cancel-partner');
  const submit=form.querySelector('[type=submit]');
  const table=()=>client.from('str_partners');
  let current=null,logo='',imageVersion=0;
  const field=name=>form.elements.namedItem(name);
  const note=byId('partner-note'),file=byId('partner-image');
  function showLogo(src){
    logo=src||'';
    const img=byId('partner-logo');
    img.hidden=byId('clear-logo').hidden=!logo;
    if(logo)img.src=logo;else img.removeAttribute('src')
  }
  file.onchange=async()=>{
    const source=file.files[0];if(!source)return;
    const token=++imageVersion;
    submit.disabled=true;
    error.textContent='';
    try{
      if(!['image/png','image/jpeg','image/webp'].includes(source.type)||source.size>10000000)throw Error();
      const img=await createImageBitmap(source);
      try{
        if(token!==imageVersion)return;
        const canvas=document.createElement('canvas'),scale=Math.min(1,320/Math.max(img.width,img.height));
        canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
        canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
        const src=canvas.toDataURL('image/webp',0.84);
        if(!src.startsWith('data:image/webp;')||src.length>180000)throw Error();
        showLogo(src)
      }finally{img.close()}
    }catch{if(token===imageVersion){file.value='';error.textContent='Selecciona una imagen JPG, PNG o WebP de hasta 10 MB.';file.focus()}}
    finally{if(token===imageVersion)submit.disabled=false}
  };
  byId('clear-logo').onclick=()=>{imageVersion++;showLogo('');file.value='';submit.disabled=false};
  function updateOptions(){
    const loyalty=field('loyalty').checked;
    byId('partner-reward').hidden=!loyalty;
    for(const key of ['stamp_min','stamp_goal','reward'])field(key).required=loyalty;
    byId('partner-methods').hidden=!field('individual_orders').checked&&!field('group_orders').checked;
    field('delivery_points').parentElement.hidden=!field('delivery_grifols').checked
  }
  form.onchange=event=>{
    if(event.target===field('promo_type')&&event.target.value==='Fidelización')field('loyalty').checked=true;
    updateOptions()
  };
  function edit(row){
    version++;
    current=row;
    imageVersion++;
    showLogo(row?.logo_webp);
    const pilot=!!row?.pilot;
    for(const id of ['partner-state','partner-loyalty','partner-orders'])byId(id).disabled=pilot;
    byId('partner-orders').hidden=pilot;
    note.textContent=pilot?'Dubi · Prueba privada permanente. Los sellos requieren 12 € y el premio se consigue con 10 sellos. El texto de la oferta no modifica estas reglas. Las modalidades se gestionan en STR Colaboradores.':'Para publicar selecciona Activo y elige el área de destino. El correo del responsable solo es visible en administración.';
    form.reset();
    error.textContent=info.textContent='';
    byId('partner-title').textContent=row?'Editar establecimiento':'Nuevo establecimiento';
    if(row)for(const key of Object.keys(row)){
      const input=form.elements.namedItem(key);
      if(input?.type==='checkbox')input.checked=row[key];
      else if(input)input.value=row[key]??'';
    }
    updateOptions();
    form.hidden=false;
    list.hidden=add.hidden=true;
    submit.disabled=cancel.disabled=false;
    form.elements.namedItem('name').focus();
  }
  async function refresh(message=''){
    const request=++version;
    form.hidden=true;
    list.hidden=add.hidden=false;
    list.replaceChildren();
    info.textContent='Cargando fichas…';
    try{
      const {data,error}=await table().select('*').order('name');
      if(request!==version)return;
      if(error)throw error;
      info.textContent=message|| (data.length?'Selecciona una ficha para editarla.':'Todavía no hay establecimientos.');
      for(const row of data){
        const button=document.createElement('button');
        button.type='button';
        button.className='module';
        button.innerHTML='<span><strong></strong><span></span></span><b>›</b>';
        button.querySelector('strong').textContent=row.name;
        if(row.logo_webp){const img=document.createElement('img');img.alt='';img.src=row.logo_webp;button.prepend(img)}
        button.querySelector('span span').textContent=[row.category,row.address,row.pilot?'Prueba permanente':row.status,row.loyalty?'Sellos':null].filter(Boolean).join(' · ');
        button.onclick=()=>edit(row);
        list.append(button);
      }
    }catch{if(request===version)info.textContent=message+' No se pudo cargar el listado. Vuelve a abrir la sección.'}
  }
  add.onclick=()=>edit(null);
  cancel.onclick=()=>refresh();
  form.onsubmit=async event=>{
    event.preventDefault();
    if(submit.disabled)return;
    const values=Object.fromEntries([...new FormData(form)].map(([key,v])=>[key,v.trim()]));
    values.whatsapp=values.whatsapp.replace(/[ ()-]/g,'');
    if(values.whatsapp&&!/^\+?[0-9]{9,15}$/.test(values.whatsapp)){error.textContent='Revisa el número de WhatsApp.';return}
    values.logo_webp=logo;
    for(const check of form.querySelectorAll('input[type=checkbox]:enabled'))values[check.name]=check.checked;
    for(const key of ['valid_from','valid_until','stamp_min','stamp_goal','lead_minutes','delivery_min','cutoff'])if(values[key]==='')values[key]=null;
    if(values.valid_from&&values.valid_until&&values.valid_from>values.valid_until){error.textContent='La fecha de fin es anterior al inicio.';return}
    if(!current?.pilot){
      if(values.promo_type==='Fidelización'&&!values.loyalty){error.textContent='Activa la tarjeta de sellos para esta oferta.';return}
      if((values.individual_orders||values.group_orders)&&!(values.delivery_grifols||values.pickup||values.home_delivery)){error.textContent='Selecciona al menos una modalidad de entrega o recogida.';return}
      if(!values.individual_orders&&!values.group_orders)values.delivery_grifols=values.pickup=values.home_delivery=false;
    }
    if(!values.name||!values.category){error.textContent='Indica nombre y categoría.';return}
    if(values.website&&!/^https?:\/\//.test(values.website)){error.textContent='La web debe empezar por https:// o http://';return}
    if(values.status==='Activo'&&['Privada','Pública','Ambas'].includes(values.visibility)){
      if(!values.offer){error.textContent='Describe la oferta antes de publicarla.';return}
      const area={'Privada':'Mis descuentos (solo afiliados)','Pública':'el área pública (visible sin iniciar sesión)','Ambas':'ambas áreas (visible sin iniciar sesión)'}[values.visibility];
      if(!confirm('¿Mostrar la oferta de '+values.name+' en '+area+' durante su vigencia? Se mostrarán la oferta, las condiciones, el logotipo, la dirección, la web y el teléfono.'))return
    }
    const request=++version;
    submit.disabled=cancel.disabled=true;
    error.textContent='Guardando…';
    try{
      const action=current?table().update(values).eq('id',current.id).eq('revision',current.revision):table().insert(values);
      const result=await action.select('id').single();
      if(request!==version)return;
      if(result.error)throw result.error;
      refresh('Ficha guardada · '+values.name);
    }catch(e){
      if(request!==version)return;
      error.textContent=e.code==='PGRST116'?'Otra persona ha actualizado la ficha. Cancela y vuelve a abrirla.':e.code==='23505'?'Ya existe una ficha con ese nombre y dirección.':'No se pudo guardar. Revisa la conexión y los permisos.';
      submit.disabled=cancel.disabled=false;
    }
  };
  refresh();
}
