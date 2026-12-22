const el=id=>document.getElementById(id);
function offerCard(item){
 const panel=document.createElement('details'),brand=document.createElement('summary'),card=document.createElement('div');
 panel.className='deal';brand.className='brand';card.className='terms';panel.append(brand,card);
 function text(parent,tag,value){
  const node=document.createElement(tag);node.textContent=value;parent.append(node);return node
 }
 if(item.logo_webp){const img=new Image();img.src=item.logo_webp;img.alt='';brand.append(img)}
 text(brand,'span',item.name);
 text(card,'h3',item.offer);
 if(item.conditions)text(card,'p',item.conditions);
 if(item.valid_until)text(card,'p','Hasta el '+item.valid_until.split('-').reverse().join('/'));
 if(item.address)text(card,'p',item.address);
 if(item.website&&/^https?:\/\//.test(item.website)){
  const link=text(card,'a',item.website.includes('/tarifas/')?'Consultar tarifas ↗':'Visitar web ↗');
  link.href=item.website;link.target='_blank';link.rel='noopener noreferrer'
 }
 if(item.phone)text(card,'a','Llamar · '+item.phone).href='tel:'+item.phone.replace(/[^+0-9]/g,'');
 return panel
}
const normalized=value=>value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const standard=['Restauración','Deportes','Salud','Viajes','Formación','Comercio','Ocio','Servicios'];
const keyFor=value=>normalized(value)==='deporte'?'deportes':normalized(value);
export function renderOffers(rows,other=null,after=null){
 const search=el('offer-search'),bar=el('offer-sections'),root=el('categories'),count=el('offer-count');
 const names=new Map(standard.map(label=>[keyFor(label),label]));
 for(const row of rows){
   const key=keyFor(row.category);
   if(!names.has(key))names.set(key,row.category.trim())
 }
 let active='';
 const choices=new Map();
 function draw(){
   const query=normalized(search.value);
   const matches=rows.filter(row=>{
     const key=keyFor(row.category);
     return (!active||active===key)&&normalized([names.get(key),row.category,row.name,row.offer,row.conditions,row.address].join(' ')).includes(query)
   });
   for(const [key,button] of choices)button.setAttribute('aria-pressed',String(key===active));
   el('all-offers').hidden=!active&&!query;
   root.replaceChildren();after?.(false);
   const title=active?names.get(active):'Todos los descuentos';
   count.textContent=matches.length?title+' · '+matches.length+(matches.length===1?' establecimiento':' establecimientos'):
     query?'No hay coincidencias.':active?'Todavía no hay descuentos en '+title+'.':'Todavía no hay descuentos publicados.';
   for(const item of matches)root.append(item.offer?offerCard(item):other(item));
   after?.(true)
 }
 bar.replaceChildren();
 for(const [key,label] of names){
   const button=document.createElement('button');
   button.type='button';button.textContent=label;
   button.onclick=()=>{
     active=active===key?'':key;
     search.value='';draw();
     button.scrollIntoView({block:'nearest',inline:'nearest'})
   };
   choices.set(key,button);bar.append(button)
 }
 el('all-offers').onclick=()=>{active='';search.value='';bar.scrollLeft=0;draw()};
 search.oninput=()=>{active='';draw()};
 el('offer-form').onsubmit=e=>{e.preventDefault();active='';draw();search.blur()};
 draw()
}
