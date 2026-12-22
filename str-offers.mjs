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
export function renderOffers(rows,other=null,after=null){
 const search=el('offer-search'),query=normalized(search.value);
 search.oninput=()=>renderOffers(rows,other,after);
 const groups=new Map();
 for(const row of rows){
   if(!normalized([row.category,row.name,row.offer,row.conditions,row.address].join(' ')).includes(query))continue;
   const key=Array.from(groups.keys()).find(k=>normalized(k)===normalized(row.category))||row.category.trim();
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(row);
 }
 const root=el('categories');root.replaceChildren();after?.(false);
 el('offer-count').textContent=groups.size?groups.size===1?'1 categoría disponible':groups.size+' categorías disponibles':'No hay coincidencias.';
 for(const [category,items] of groups){
   const group=document.createElement('details'),head=document.createElement('summary'),count=document.createElement('small');
   head.textContent=category;count.textContent=items.length===1?'1 establecimiento':items.length+' establecimientos';
   head.append(count);group.append(head);group.open=!!query||groups.size<=3;
   for(const item of items){
     if(item.offer){group.append(offerCard(item));continue}
     group.append(other(item));
   }
   root.append(group);
 }
 after?.(true);
}
