const byId=id=>document.getElementById(id);
let version=0;
export function openPartners(client){
  const form=byId('partner-form'),list=byId('partner-list'),info=byId('partner-info');
  const add=byId('new-partner'),error=byId('partner-error'),cancel=byId('cancel-partner');
  const submit=form.querySelector('[type=submit]');
  const table=()=>client.from('str_partners');
  let current=null;
  function edit(row){
    version++;
    current=row?.id;
    form.reset();
    error.textContent=info.textContent='';
    byId('partner-title').textContent=row?'Editar establecimiento':'Nuevo establecimiento';
    if(row)for(const key of Object.keys(row)){
      const input=form.elements.namedItem(key);
      if(input)input.value=row[key];
    }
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
        button.querySelector('span span').textContent=[row.category,row.address,row.status].filter(Boolean).join(' · ');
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
    if(!values.name||!values.category){error.textContent='Indica nombre y categoría.';return}
    if(values.website&&!/^https?:\/\//.test(values.website)){error.textContent='La web debe empezar por https:// o http://';return}
    const request=++version;
    submit.disabled=cancel.disabled=true;
    error.textContent='Guardando…';
    try{
      const action=current?table().update(values).eq('id',current):table().insert(values);
      const result=await action.select('id').single();
      if(request!==version)return;
      if(result.error)throw result.error;
      refresh('Ficha guardada · '+values.name);
    }catch(e){
      if(request!==version)return;
      error.textContent=e.code==='23505'?'Ya existe una ficha con ese nombre y dirección.':'No se pudo guardar. Revisa la conexión y los permisos.';
      submit.disabled=cancel.disabled=false;
    }
  };
  refresh();
}
