const ops=(()=>{
 const base=['ticket','site','desc','qty','date','vendor','promise','bought','sent','got','transit','state','internal']
 const names={ticket:'Ticket',site:'Obra',desc:'Material y especificación',qty:'Solicitado',date:'Requerida',vendor:'Proveedor',promise:'Prevista',bought:'Comprado',sent:'Despachado',got:'Recibido',transit:'Por recibir',state:'Estado',internal:'Nota interna',buyer:'Responsable',firstPromise:'Prevista original',buy:'Por comprar',ship:'Por despachar',left:'Falta cumplir',pct:'Avance %',priority:'Prioridad',name:'Solicitante',stamp:'Solicitud',id:'Código',cat:'Rubro',attrs:'Especificación',unit:'Unidad',note:'Nota de obra',general:'Estado del ticket',po:'Orden de compra',price:'Precio unitario',slip:'Remito',dispatch:'Fecha del remito',transport:'Transporte',type:'Tipo de entrega',comment:'Visible para obra',effective:'Recepción',days:'Días desde alta',remain:'Días restantes',late:'Días de atraso',timely:'Fecha requerida',modified:'Último cambio',actor:'Modificado por',closed:'Cierre',issue:'Incidencias'}
 const widths=[108,99,156,82,86,110,122,91,99,77,72,121,110]
 const fechas=['date','promise','firstPromise','stamp','effective','dispatch','modified','closed']
 const tabs=['Por gestionar','Nuevos','En gestión','Pendientes de compra','Pendientes de despacho','Pendientes de recepción','Atrasados','Observados','Finalizados','Todos']
 const defaults=()=>({tab:0,query:'',filters:{},group:'',sort:'',dir:1,cols:base.slice(),widths:{},idle:4,near:S.config.days})
 let ordenEdicion
 let cfg,user,list=[],visible=[],sel=new Set(),panel=null,working=false,undo=[],saved={},timer,dirty=new Map(),focusNext=null,scroll=[0,0],section
 const key=()=> 'mesa.v1.'+S.me.id
 const save=()=>localStorage.setItem(key(),JSON.stringify({cfg,saved}))
 function leave(){panel=null;sel.clear();scroll=[0,0];section=null}
 function estado(r){
 if(r.state==='Cancelado')return 'Cancelado'
 if(r.issues.some(i=>!i.solution))return 'Observado'
 if(r.got>=r.qty)return 'Recibido'
 if(r.got>0)return 'Recepción parcial'
 if(r.sent>0)return r.sent===r.qty?'Despachado':'Despacho parcial'
 if(r.bought>0)return r.bought>=r.qty?'Comprado':'Compra parcial'
 return r.buyer||r.vendor||r.promise||r.events.some(t=>t.action!=='Comentario')||!['Recibido','Nuevo','En revisión'].includes(r.state)?'En gestión':'Nuevo'
 }
 function general(o){
 const ss=o.lines.map(estado)
 if(ss.every(s=>s==='Cancelado'))return 'Cancelado'
 if(ss.every(s=>s==='Recibido'||s==='Cancelado'))return ss.includes('Cancelado')?'Cerrado con cancelaciones':'Completado'
 if(o.lines.some(l=>l.got))return 'Parcialmente cumplido'
 return ss.every(s=>s==='Nuevo'||s==='Cancelado')?'Pendiente':'En gestión'
 }
 const badge=s=>'<span class="obadge" style="--c:'+({Nuevo:'#3451be',Observado:'#956400',Cancelado:'#636d7e',Recibido:'#007653',Comprado:'#08768f','Recepción parcial':'#985204','Despacho parcial':'#955522'}[s]||'#175bc3')+'">'+esc(s)+'</span>'
 function calcular(r){
 const state=estado(r),open=!['Cancelado','Recibido'].includes(state),bought=Math.max(r.bought||0,r.sent),ultimo=r.events.at(-1),modified=ultimo?.stamp||r.stamp
 const remain=diff(r.due,S.today),limite=localDay(r.o.closed||new Date().toISOString())
 const late=open?Math.max(0,-remain):0
 const buy=open?rnd(Math.max(0,r.qty-bought)):0,ship=open?rnd(Math.min(r.qty,bought)-r.sent):0
 const alerts=[]
 if(open){
 if(!r.vendor)alerts.push('Sin proveedor')
 if(bought&&!r.promise)alerts.push('Sin fecha prevista')
 if(diff(S.today,localDay(modified))>=cfg.idle)alerts.push('Sin actividad')
 if(r.transit)alerts.push('En tránsito')
 }
 const aviso=late?'Atraso '+late+' d':open&&Number.isFinite(remain)?remain===0?'Vence hoy':'En '+remain+(remain===1?' día':' días'):''
 const timely=state==='Cancelado'?'—':state==='Recibido'?r.effective?r.effective.slice(0,10)<=r.date?'En fecha':'Fuera de fecha':'Sin fecha':S.today>r.date?'Incumplida':'Pendiente'
 return {...r,state,open,bought,buy,ship,late,remain:open?remain:'',alerts,aviso,modified,actor:ultimo?.actor||r.name,closed:r.o.closed,days:diff(limite,localDay(r.stamp)),timely,pct:rnd(100*r.got/r.qty),firstPromise:r.firstPromise||r.events.find(e=>e.promise)?.promise||r.promise,price:r.price||'',general:general(r.o)}
 }
 function matches(r,i){
 return [r.open&&(r.buy||r.ship||r.issue||r.late||!r.promise),r.state==='Nuevo',r.state==='En gestión',r.buy>0,r.ship>0,r.transit>0,r.late>0,r.issue>0,!r.open,true,r.open&&r.promise===S.today,r.open&&r.priority!=='Normal',r.open&&!r.vendor,r.open&&r.bought&&!r.promise,r.alerts.includes('Sin actividad'),r.open&&r.remain>=0&&r.remain<=cfg.near][i]
 }
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const display=(r,k)=>fechas.includes(k)?dt(r[k]):r[k]??''
 const get=id=>list.find(r=>r.key===id)
 const subset=()=>visible.filter(r=>sel.has(r.key))
 const B=(s,f,c='',icon='')=>btn(s,'ops.'+f,c,icon)
 const opt=(map,v)=>Object.entries(map).map(([k,t])=>'<option value="'+esc(k)+'" '+(String(v)===k?'selected':'')+'>'+esc(t)+'</option>').join('')
 const select=(title,map,v,fn)=>'<select aria-label="'+title+'" onchange="ops.'+fn+'">'+opt(map,v)+'</select>'
 function mesaRender(){
 const reset=user!==S.me.id
 if(reset){
 leave();user=S.me.id;undo=[];const v=JSON.parse(localStorage.getItem(key())||'{}');cfg={...defaults(),...v.cfg};saved=v.saved||{}
 }
 if(section!==page){section=page}
 document.querySelector('main').classList.add('opMain')
 $('body').innerHTML='<div id="mesa"><div id="resumenOp"></div><div id="opTabs"></div><div class="obox"><div id="opTools"></div><div id="opBar"></div><div id="planilla" tabindex="-1"></div><div id="opFoot"></div></div><section id="opPanel" hidden></section></div>'
 list=rows.map(calcular)
 const cards=[['Pedidos nuevos',1,'inbox','#205aca'],['Por comprar',3,'shopping-cart','#325aaf'],['Para hoy',10,'calendar-days','#bd5108'],['Atrasados',6,'alarm-clock','#c62941'],['Por confirmar',5,'truck','#006d86'],['Incidencias',7,'triangle-alert','#946200']]
 $('resumenOp').innerHTML=cards.map(([t,i,icon,c])=>{const rs=list.filter(r=>matches(r,i));return '<button style="--c:'+c+'" onclick="ops.tab('+i+')" class="'+(cfg.tab===i?'on':'')+'">'+ic(icon)+'<span>'+t+'</span><strong>'+(i===1?count(rs):rs.length)+'</strong></button>'}).join('')
 $('opTabs').innerHTML=tabs.map((t,i)=>'<button class="'+(cfg.tab===i?'activo':'')+'" onclick="ops.tab('+i+')">'+t+' <b>'+list.filter(r=>matches(r,i)).length+'</b></button>').join('')
 const group={'':'Agrupar por…',site:'Obra',vendor:'Proveedor',ticket:'Ticket',cat:'Rubro',buyer:'Responsable',promise:'Fecha prevista',state:'Estado'}
 const atajos={0:'Por gestionar',9:'Todos',10:'Para hoy',11:'Urgentes y críticos',12:'Sin proveedor',13:'Comprados sin fecha',14:'Sin actividad',15:'Próximos a vencer'}
 $('opTools').innerHTML='<input id="opQuery" aria-label="Buscar" placeholder="Buscar ticket, proveedor, remito…" value="'+esc(cfg.query)+'" oninput="ops.buscar(this.value)">'+select('Bandeja',{...Object.fromEntries(tabs.map((t,i)=>[i,t])),...atajos},cfg.tab,'tab(+this.value)')+select('Agrupar',group,cfg.group,'agrupar(this.value)')+B('Filtros'+(Object.keys(cfg.filters).length?' · '+Object.keys(cfg.filters).length:''),'config(true)','','list-filter')+B('Vistas','config(false)','','columns-3')+B('Últimos remitos','sort("dispatch",-1)')+B('Excel','excel()','','download')+B('Deshacer','revertir()','','undo-2')+B('Por ticket','tickets()','link')+'<datalist id="opVendors">'+opts(S.vendors.map(v=>v.id))+'</datalist>'
 pintar()
 if(panel&&get(panel))detalle(panel);else panel=null
 const active=$('opTabs').querySelector('.activo')
 if(active)$('opTabs').scrollLeft=Math.max(0,active.offsetLeft-$('opTabs').offsetLeft-20)
 }
 function tab(i){cfg.tab=i;sel.clear();panel=null;scroll=[0,0];save();mesaRender();icons()}
 function buscar(v){cfg.query=v;scroll=[0,0];save();pintar()}
 function agrupar(k){cfg.group=k;save();pintar()}
 function sort(k,d){cfg.dir=d||(cfg.sort===k?-cfg.dir:fechas.includes(k)?-1:1);cfg.sort=k
 if(['dispatch','slip'].includes(k))cfg.cols=['ticket','dispatch','slip',...cfg.cols.filter(c=>!['ticket','dispatch','slip'].includes(c))]
 scroll=[0,['dispatch','slip'].includes(k)?0:$('planilla').scrollLeft];save();pintar()}
 function comparar(a,b,k){
 const x=a[k],y=b[k],v=z=>z==null||z===''
 if(v(x)||v(y))return Number(v(x))-Number(v(y))
 return String(x).localeCompare(String(y),'es',{numeric:true,sensitivity:'base'})||(k==='dispatch'?String(a.horaRemito).localeCompare(String(b.horaRemito)):0)
 }
 function pintar(){
 const q=norm(cfg.query),k=cfg.sort,g=cfg.group
 visible=list.filter(r=>matches(r,cfg.tab)&&(!q||norm([...Object.keys(names).map(k=>display(r,k)),r.o.note,r.o.sector,...r.events.flatMap(e=>[e.slip,e.vendor,e.po,e.buyer,e.note])].join(' ')).includes(q))&&Object.entries(cfg.filters).every(([k,v])=>norm(display(r,k)+' '+(r[k]??'')).includes(norm(v))))
 visible.sort((a,b)=>(g&&comparar(a,b,g))||(k?(a[k]==null||a[k]===''||b[k]==null||b[k]===''?1:cfg.dir)*comparar(a,b,k):Number(b.priority==='Crítica')-Number(a.priority==='Crítica')||Number(b.priority==='Urgente')-Number(a.priority==='Urgente')||b.late-a.late||a.due.localeCompare(b.due)))
 sel=new Set(subset().map(r=>r.key))
 if(ordenEdicion&&!g&&!k)visible.sort((a,b)=>(ordenEdicion.get(a.key)??Infinity)-(ordenEdicion.get(b.key)??Infinity))
 const width=c=>cfg.widths[c]||(innerWidth<=520?({ticket:102,site:80,desc:Math.max(112,innerWidth-247)}[c]):({vendor:128,desc:169}[c]))||widths[base.indexOf(c)]||125
 const cols=cfg.cols
 const colgroup='<colgroup><col style="width:33px">'+cols.map(c=>'<col style="width:'+width(c)+'px">').join('')+'</colgroup>'
 let h='<table style="width:'+(33+cols.reduce((n,c)=>n+width(c),0))+'px">'+colgroup+'<thead><tr><th><input aria-label="Seleccionar visibles" type="checkbox" '+(visible.length&&sel.size===visible.length?'checked':'')+' onchange="ops.todos(this.checked)"></th>'+cols.map(c=>'<th aria-sort="'+(c!==k?'none':cfg.dir===1?'ascending':'descending')+'" title="'+names[c]+'"><button onclick="ops.sort(\''+c+'\')">'+names[c]+'</button><button aria-label="'+names[c]+' ascendente" class="'+(k===c&&cfg.dir===1?'active':'')+'" onclick="ops.sort(\''+c+'\',1)">↑</button><button aria-label="'+names[c]+' descendente" class="'+(k===c&&cfg.dir===-1?'active':'')+'" onclick="ops.sort(\''+c+'\',-1)">↓</button><i onpointerdown="ops.ancho(event,\''+c+'\')"></i></th>').join('')+'</tr></thead><tbody>'
 let prev=Symbol()
 const grupos=new Map()
 if(g)for(const r of visible)grupos.set(r[g],(grupos.get(r[g])||0)+1)
 visible.forEach((r,i)=>{
 if(g&&r[g]!==prev){prev=r[g];h+='<tr class="grupo"><td colspan="'+(1+cols.length)+'">'+esc(display(r,g)||'Sin asignar')+' · '+grupos.get(prev)+' suministros</td></tr>'}
 h+='<tr data-key="'+r.key+'" class="'+(sel.has(r.key)?'seleccion':'')+'" onclick="ops.fila(event,\''+r.key+'\')"><td><input aria-label="Seleccionar '+esc(r.ticket)+' línea '+(r.i+1)+'" type=checkbox onchange="ops.marcar(\''+r.key+'\',this.checked)" '+(sel.has(r.key)?'checked':'')+'></td>'+cols.map((c,j)=>celda(r,c,i,j)).join('')+'</tr>'
 })
 const box=$('planilla')
 box.innerHTML=h+'</tbody></table>'+(!visible.length?'<div class="inner">Sin resultados. '+B('Mostrar todos','limpiar()','link')+'</div>':'')
 box.scrollTop=scroll[0];box.scrollLeft=scroll[1]
 box.onscroll=()=>{scroll=[box.scrollTop,box.scrollLeft]}
 box.onkeydown=tecla;box.onpaste=pegar;box.oncopy=copiar
 $('opFoot').innerHTML='<span>'+visible.length+' suministros · '+count(visible)+' pedidos</span><span id="opStatus" role="status">Las cantidades editables son totales acumulados</span>'+B('Quitar filtros','limpiar()','link')
 barra()
 }
 function editable(r,c){return r.open&&(['vendor','buyer','internal','comment','price','transport','po','type','bought'].includes(c)||c==='promise'&&can(3)||c==='sent'&&can(4)||c==='got'&&can(5))}
 function celda(r,c,i,j){
 let t=esc(display(r,c)),tip=t
 if(c==='ticket')t=B(r.ticket,'detalle('+arg(r.key)+')','link')+(r.priority!=='Normal'?'<small class="prioridad">'+esc(r.priority)+'</small>':'')
 if(c==='desc'){tip=esc([r.desc,r.attrs].filter(Boolean).join(' · '));t=tip}
 if(c==='desc'&&r.note?.startsWith('Aclarar ·'))t+='<small class="infoOp" title="'+esc(r.note)+'">Requiere aclaración</small>'
 if(c==='qty')t+=' '+esc(r.unit)
 if(c==='state')t=badge(r.state)
 if(editable(r,c)){
 const value=dirty.get(r.key+'|'+c)?.value??r[c]??''
 t='<input autocomplete="off" data-i="'+i+'" data-j="'+j+'" aria-label="'+names[c]+' '+esc(r.ticket)+'" type="'+(c==='promise'?'date':'text')+'" '+(c==='vendor'?'list="opVendors"':'')+' placeholder="—" value="'+esc(value)+'" onchange="ops.cambio(this)">'
 }
 if(c==='promise'&&editable(r,c)){
 const iso=dirty.get(r.key+'|promise')?.v??r.promise
 const v=iso?dt(iso):''
 t='<div class="opFecha"><input type="text" autocomplete="off" inputmode="numeric" data-i="'+i+'" data-j="'+j+'" aria-label="Prevista '+esc(r.ticket)+'" placeholder="dd/mm/aaaa" title="Día/mes/año · Enter para confirmar" value="'+esc(v)+'" onfocus="this.select()" onblur="ops.fecha(this)"><input type="date" tabindex="-1" aria-label="Calendario '+esc(r.ticket)+'" value="'+esc(iso)+'" onchange="ops.calendario(this)"></div>'
 }
 if((c==='promise'||c==='date'&&!cfg.cols.includes('promise'))&&r.aviso)t+='<small title="Según la fecha '+(r.promise?'prevista':'requerida por obra')+'" class="'+(r.late?'atraso':r.remain<=cfg.near?'cerca':'muted')+'">'+esc(r.aviso)+'</small>'
 if(c==='state'&&r.alerts.length)t+='<small class="infoOp" title="'+esc(r.alerts.join(' · '))+'">'+esc(r.alerts[0])+'</small>'
 return '<td data-c="'+c+'" data-i="'+i+'" data-j="'+j+'" tabindex="'+(editable(r,c)?'-1':'0')+'" title="'+tip+'">'+t+'</td>'
 }
 function fila(e,id){if(!e.target.closest('input,button,select,a'))detalle(id)}
 function marcar(id,on){if(on)sel.add(id);else sel.delete(id);$('planilla').querySelector('[data-key="'+id+'"]').classList.toggle('seleccion',on);$('planilla').querySelector('th input').checked=sel.size===visible.length;barra()}
 function todos(on){sel=new Set(on?visible.map(r=>r.key):[]);pintar()}
 function ancho(e,c){
 e.preventDefault()
 const th=e.target.parentElement,col=$('planilla').querySelectorAll('col')[cfg.cols.indexOf(c)+1],table=th.closest('table'),x=e.clientX,w=th.offsetWidth,total=table.offsetWidth
 document.onpointermove=ev=>{const n=Math.min(600,Math.max(70,w+ev.clientX-x));col.style.width=n+'px';table.style.width=total+n-w+'px';cfg.widths[c]=n}
 document.onpointerup=()=>{document.onpointermove=document.onpointerup=null;save()}
 }


 const actions=()=>['Editar','Comenzar gestión','Compra','Reprogramar',...(can(4)?['Despacho']:[]),...(can(5)?['Recepción']:[]),'Observar','Resolver','Cancelar',...(can(9)?['Entrega directa','Reabrir']:[])]
 function botones(id=''){
 const a=t=>'form('+arg(t)+','+arg(id)+')'
 return (id&&get(id).issue?btn('Cerrar incidencia','movement('+arg(id)+',"Resolver")','primary','check'):'')+B('Registrar movimiento',a('Compra'),'primary')+B('Asignar datos',a('Editar'))+B('Despachar',a('Despacho'))+B('Incidencia',a('Observar'))
 }
 function barra(){
 $('opBar').innerHTML=sel.size?'<b>'+sel.size+' seleccionados</b>'+botones()+B('Excel selección','excel(true)')+B('Deseleccionar','todos(false)','link'):''
 }
 function cerrar(){panel=null;$('opPanel').hidden=true;$('opPanel').innerHTML=''}
 function abrir(title,h){
 const el=$('opPanel');el.hidden=false;el.innerHTML='<div class="between"><h3>'+esc(title)+'</h3>'+B('Cerrar','cerrar()','link','x')+'</div>'+h+'<p id="opError" role="alert"></p>';el.scrollTop=0;icons()
 }
 function detalle(id){
 const r=get(id);panel=id
 const hist=r.events.slice().reverse().map(e=>{
 const changes=Object.entries(e.after||{}).filter(([k,v])=>v!==e.before?.[k]).map(([k,v])=>esc(names[k]||k)+' · '+esc(e.before?.[k]??'—')+' → '+esc(v??'—')).join('<br>')
 return '<article><b>'+esc(e.action)+' '+esc(e.qty||'')+'</b> · '+esc(e.actor)+'<small>'+dt(e.stamp)+'</small>'+[e.date&&dt(e.date),e.vendor,e.slip,e.promise&&dt(e.promise),e.note,e.comment,e.internal,e.condition].filter(Boolean).map(esc).join(' · ')+file(e.file)+file(e.photo)+'<div>'+changes+'</div></article>'
 }).join('')
 abrir(r.ticket+' · '+r.site,'<h2>'+esc(r.desc)+'</h2>'+badge(r.state)+' '+esc(r.aviso)+'<p>'+esc([r.attrs,r.cat,r.name,dt(r.stamp),r.priority,r.note,r.o.note].filter(Boolean).join(' · '))+file(r.file)+file(r.o.file)+'</p><div class="osaldos">'+['qty','buy','ship','transit','got','pct'].map(k=>'<div>'+names[k]+'<strong>'+r[k]+' '+esc(k==='pct'?'%':r.unit)+'</strong></div>').join('')+'</div><p>Requerida '+dt(r.date)+' · Prevista original '+dt(r.firstPromise)+' · Actual '+dt(r.promise)+'</p><div class="oacciones">'+(r.open?botones(id):can(9)?B('Reabrir','form("Reabrir",'+arg(id)+')'):'')+btn('Ver ticket','detail('+r.o.n+')','link')+'</div><details><summary>Datos comerciales y comunicación</summary>'+['vendor','buyer','po','price','transport','type','slip','comment','internal','general','timely','closed'].map(k=>'<p>'+names[k]+' · '+esc(display(r,k))+'</p>').join('')+'</details><h3>Historial</h3>'+hist+'<article>Solicitud · '+esc(r.name)+' · '+dt(r.stamp)+'</article>')
 }
 let targets=[]
 function form(t,id){
 targets=id?[get(id)]:subset();if(!targets.length)return
 panel=id||'lote'
 const r=targets.length===1?targets[0]:null
 const mov=['Compra','Despacho','Recepción','Entrega directa'].includes(t)
 const campo=k=>field('p_'+k,names[k],r?.[k]??'',k==='promise'?'date':'text',k==='vendor'?'list="opVendors"':'')
 abrir(r?r.desc:targets.length+' suministros',field('opTipo','Acción',t,actions(),'onchange="ops.form(this.value,'+esc(arg(id))+')"')+
 (mov?field('p_qty','Cantidad adicional por fila','','text','placeholder="Vacío para el total pendiente"')+field('p_fecha','Fecha del movimiento',S.today,'date'):'')+
 (['Editar','Compra','Despacho','Entrega directa'].includes(t)?campo('vendor'):'')+
 (can(3)&&['Editar','Compra','Reprogramar','Entrega directa'].includes(t)?campo('promise'):'')+
 (t==='Editar'?campo('buyer')+campo('internal')+campo('comment'):'')+
 (['Despacho','Entrega directa'].includes(t)?field('p_slip','Remito')+campo('transport'):'')+
 (['Compra','Editar'].includes(t)?'<details><summary>Datos comerciales</summary>'+campo('po')+campo('price')+campo('type')+'</details>':'')+
 (can(9)&&t==='Compra'?'<label><input type="checkbox" id="opEx"> Autorizar exceso por presentación comercial</label>':'')+
 field('p_motivo','Motivo o comentario visible para obra')+(S.demo?'':field('opProof','Documentación','','file'))+
 '<p>'+(r?'Por comprar '+r.buy+' · Por despachar '+r.ship+' · En tránsito '+r.transit:'Los campos vacíos conservan los datos de cada fila.')+'</p>'+B('Guardar','aplicar()','primary')+(id?B('Volver','detalle('+arg(id)+')','link'):''))
 }
 function error(msg){if($('opError')){$('opError').innerText=msg;$('opError').scrollIntoView({block:'nearest'})}else{toast(msg);if($('opStatus'))$('opStatus').innerText='Sin guardar · '+msg}}
 const number=v=>Number(String(v).replace(',','.'))
 async function aplicar(){
 if(working)return
 const t=val('opTipo'),p={tipo:t,excepcion:!!$('opEx')?.checked}
 for(const el of $('opPanel').querySelectorAll('[id^=p_]')){
 const k=el.id.slice(2),v=val(el.id)
 if(v||targets.length===1&&['Editar'].includes(t)&&k!=='promise')p[k]=k==='price'?v.replace(',','.'):v
 }
 if(t==='Editar'&&!Object.keys(p).some(k=>!['tipo','excepcion'].includes(k)))return error('Completá al menos un campo.')
 if(t==='Reprogramar'&&!p.promise)return error('Indicá la fecha prevista.')
 if(['Observar','Resolver','Cancelar','Reabrir','Entrega directa'].includes(t)&&!p.motivo)return error('Indicá el motivo.')
 const cambios=targets.map(r=>{
 const x={...p}
 if(['Compra','Despacho','Recepción','Entrega directa'].includes(t))x.qty=p.qty?number(p.qty):t==='Compra'?r.buy:t==='Despacho'?r.ship:t==='Recepción'?r.transit:r.qty-r.sent
 return [r,x]
 })
 await enviar(cambios,true)
 }
 const repintar=()=>render()
 async function enviar(changes,formulario=false){
 if(working||!changes.length)return
 const groups=new Map(),bad=[]
 for(const [r,p] of changes){
 const t=p.tipo,q=p.qty
 if(!r.open&&!['Reabrir','Resolver'].includes(t)||q!==undefined&&(!(q>0)||!Number.isFinite(q))||t==='Compra'&&q>r.buy&&!p.excepcion||t==='Despacho'&&q>r.ship||t==='Recepción'&&q>r.transit||t==='Resolver'&&!r.issue||t==='Cancelar'&&(r.issue||r.transit)||['Compra','Despacho','Entrega directa'].includes(t)&&!(p.vendor??r.vendor))bad.push(r.ticket+' #'+(r.i+1))
 const n=r.o.n
 if(!groups.has(n))groups.set(n,{n,v:r.o.v,indices:[],cambios:{}})
 const g=groups.get(n);g.indices.push(r.i);g.cambios[r.i]=p
 }
 if(bad.length){if(!formulario&&$('mesa'))pintar();return error('Revisá estado, proveedor y saldo en '+bad.join(', ')+'. No se guardó el lote.')}
 working=true;revision++
 try{
 if(formulario&&$('opProof')?.files.length){const f=await upload('opProof');for(const [,p] of changes)p.file=f}
 if($('opStatus'))$('opStatus').innerText='Guardando…'
 const x=await api('change',{action:'Planilla',op:Date.now()+'-'+Math.random(),rows:[...groups.values()]})
 if(S.me?.id!==user)return
 if(formulario&&$('opPanel')){cerrar();sel.clear()}
 const a=document.activeElement,cell=a.closest('[data-i]'),pos=cell&&[visible[cell.dataset.i]?.key,cell.dataset.j,a.value,a.defaultValue,a.selectionStart,a.selectionEnd]
 ordenEdicion=new Map(visible.map((r,i)=>[r.key,i]));S=x;revision++;try{repintar()}finally{ordenEdicion=null}
 undo=changes.every(([,p])=>['Editar','Compra','Reprogramar','Comenzar gestión'].includes(p.tipo))?changes.map(([r])=>[r.key,get(r.key)?.o.v]):[]
 if($('opStatus'))$('opStatus').innerText='✓ Guardado · '+changes.length+' suministros'
 if(pos){const el=$('planilla')?.querySelector('tr[data-key="'+pos[0]+'"] td[data-j="'+pos[1]+'"]');if(el){const inp=el.querySelector('input');(inp||el).focus({preventScroll:true});if(inp&&inp.type==='text'){if(pos[2]!==pos[3])inp.value=pos[2];if(pos[4]!=null)inp.setSelectionRange(pos[4],pos[5])}}}
 }catch(e){if(!formulario&&$('mesa'))pintar();error(e.message);if($('opStatus'))$('opStatus').innerText='Sin guardar · '+e.message}
 finally{working=false;if(dirty.size)programar()}
 }
 function revertir(){
 if(!undo.length||undo.some(([id,v])=>get(id)?.o.v!==v))return toast('No hay cambios propios recientes que se puedan deshacer.')
 enviar(undo.map(([id])=>[get(id),{tipo:'Deshacer'}]))
 }


 function convertir(texto){
 let v=texto.trim()
 if(/^\d{8}$/.test(v))v=v.slice(0,2)+'/'+v.slice(2,4)+'/'+v.slice(4)
 const iso=v.replace(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/,(_,d,m,y)=>y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0'))
 if(!/^(19|20|21)\d\d-\d\d-\d\d$/.test(iso)||!Number.isFinite(Date.parse(iso))||new Date(iso).toISOString().slice(0,10)!==iso)throw Error('Fecha inválida. Usá día/mes/año, por ejemplo 31/12/2028. No se guardó el cambio.')
 return iso
 }
 function calendario(el){
 const txt=el.previousElementSibling
 txt.value=el.value?dt(el.value):''
 fecha(txt)
 }
 function fecha(el){
 if(!el.isConnected||el.value===el.defaultValue)return
 const r=get(el.closest('tr').dataset.key)
 if(!r)return
 const key=r.key+'|promise'
 try{
 const v=convertir(el.value)
 el.value=el.defaultValue=dt(v);el.nextElementSibling.value=v
 if(v===(dirty.get(key)?.v??r.promise))return
 dirty.set(key,{r,k:'promise',v});programar()
 }catch(e){el.value=el.defaultValue;el.nextElementSibling.value=dirty.get(key)?.v??r.promise??'';error(e.message)}
 }
 function programar(){clearTimeout(timer);timer=setTimeout(guardar,180)}
 function cambio(el){
 const r=visible[el.dataset.i],k=cfg.cols[el.dataset.j]
 dirty.set(r.key+'|'+k,{r,k,v:el.value});programar()
 }
 function guardar(){
 if(working)return
 const batch=new Map()
 try{
 for(const {r:old,k,v} of dirty.values()){
 const r=get(old.key)
 if(!r||old.o.v!==r.o.v&&!undo.some(([id,v])=>id===r.key&&v===r.o.v))throw Error('Pedido modificado. Revisá la fila.')
 const p=batch.get(r)||{tipo:'Editar'}
 if(['bought','sent','got'].includes(k)){
 const q=rnd(number(v)-r[k])
 if(q===0)continue
 if(p.qty!==undefined)throw Error('Pegá una etapa de cantidades por vez.')
 p.tipo={bought:'Compra',sent:'Despacho',got:'Recepción'}[k];p.qty=q
 }else if(k==='promise')p.promise=convertir(v)
 else p[k]=k==='price'?v.replace(',','.'):v.trim()
 batch.set(r,p)
 }
 dirty.clear()
 enviar([...batch])
 }catch(e){dirty.clear();error(e.message)}
 }
 function tecla(e){
 const cell=e.target.closest('[data-i]');if(!cell||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.target.type==='date')return
 if(e.target.closest('.opFecha')){
 if(e.key==='Escape'){e.preventDefault();e.target.value=e.target.defaultValue;e.target.blur();return}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')return
 }
 const key=e.key,d=e.shiftKey?-1:1,n=cfg.cols.length
 let i=+cell.dataset.i,j=+cell.dataset.j
 if(key==='Tab')j+=d
 else if(key==='Enter')i+=d
 else if(key==='ArrowUp')i--
 else if(key==='ArrowDown')i++
 else if(key==='ArrowLeft')j--
 else if(key==='ArrowRight')j++
 else return
 if(j<0){j=n-1;i--}if(j===n){j=0;i++}
 const td=$('planilla').querySelector('td[data-i="'+i+'"][data-j="'+j+'"]')
 if(!td&&key==='Enter'){e.preventDefault();e.target.blur()}
 if(td){e.preventDefault();const el=td.querySelector('input')||td;el.focus();if(el.type==='text')el.select()}
 }
 function copiar(e){
 const c=e.target.closest('[data-i]');if(!sel.size&&(!c||e.target.matches('input')))return
 e.preventDefault()
 e.clipboardData.setData('text/plain',sel.size?subset().map(r=>cfg.cols.map(k=>display(r,k)).join('\t')).join('\n'):String(display(visible[c.dataset.i],cfg.cols[c.dataset.j])))
 }
 function pegar(e){
 const c=e.target.closest('[data-i]');if(!c)return
 const s=e.clipboardData.getData('text/plain').replace(/\r/g,'').replace(/\n$/,'')
 if(!/[\t\n]/.test(s)&&e.target.matches('input'))return
 e.preventDefault()
 const cells=[]
 for(const [i,line] of s.split('\n').entries())for(const [j,v] of line.split('\t').entries()){
 const r=visible[+c.dataset.i+i],k=cfg.cols[+c.dataset.j+j]
 if(!r||!k||!editable(r,k))return error('El rango contiene celdas protegidas o está fuera de la planilla.')
 cells.push({r,k,v})
 }
 for(const x of cells)dirty.set(x.r.key+'|'+x.k,x)
 programar()
 }
 function limpiar(){cfg.filters={};cfg.query='';tab(9)}
 function excel(selected){xlsx([cfg.cols.map(c=>names[c]),...(selected?subset():visible).map(r=>cfg.cols.map(k=>display(r,k)))])}
 function config(f){
 panel='config'
 const cols=[...cfg.cols,...Object.keys(names).filter(k=>!cfg.cols.includes(k))]
 abrir(f?'Combinar filtros':'Vistas y columnas',(f?'':field('oPreset','Cargar vista','',['',...Object.keys(saved)],'onchange="ops.cargar(this.value)"')+field('oNombre','Guardar como')+field('oNear','Avisar con días de anticipación',cfg.near,'number')+field('oIdle','Días sin actividad',cfg.idle,'number'))+'<div class="ocols">'+cols.map(k=>f?field('o_'+k,names[k],cfg.filters[k]||''):'<label><input type="checkbox" id="o_'+k+'" '+(cfg.cols.includes(k)?'checked':'')+(k==='ticket'?' disabled':'')+'> '+names[k]+'</label>').join('')+'</div><footer>'+B('Aplicar','aplicarConfig('+f+')','primary')+B(f?'Quitar filtros':'Restablecer','restablecer('+f+')')+'</footer>')
 }
 function cargar(v){if(v&&Object.hasOwn(saved,v)){cfg=structuredClone(saved[v]);tab(cfg.tab)}}
 function restablecer(f){if(f)limpiar();else{cfg=defaults();tab(0)}}
 function aplicarConfig(f){
 const ks=Object.keys(names)
 if(f)cfg.filters=Object.fromEntries(ks.filter(k=>val('o_'+k)).map(k=>[k,val('o_'+k)]))
 else{
 cfg.cols=[...new Set([...cfg.cols,...ks])].filter(k=>$('o_'+k).checked)
 cfg.near=Math.max(0,+val('oNear'));cfg.idle=Math.max(1,+val('oIdle'))
 if(val('oNombre'))saved={...saved,[val('oNombre')]:structuredClone(cfg)}
 }
 tab(cfg.tab)
 }
 return {fecha,calendario,render:mesaRender,leave,busy:()=>!!(working||dirty.size||$("mesa")&&(panel||sel.size)),estado,general,badge,tab,buscar,agrupar,sort,marcar,todos,ancho,fila,cambio,limpiar,excel,config,aplicarConfig,cargar,restablecer,detalle,cerrar,form,aplicar,revertir,tickets(){view.by=true;go(1)}}
})()


