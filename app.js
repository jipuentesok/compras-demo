const fechaRelativa=(dia,delta)=>new Date(Date.parse(dia)+delta*86400000).toISOString().slice(0,10)
function cargarQuincena(x){
 if(x.periodoDemo===x.today)return
 const obras=[
 ['Parque del Lago','Lucía Ríos','Senderos,Canteros,Riego'],
 ['Torre del Sur','Martín Vidal','Fundaciones,Planta baja,Escaleras'],
 ['Escuela Horizonte','Sofía Acosta','Aulas,Patio,Sanitarios'],
 ['Plaza del Sol','Diego Paredes','Solados,Parquización,Alumbrado'],
 ['Centro Norte','Valeria Suárez','Consultorios,Acceso,Instalaciones'],
 ['Polo Industrial Oeste','Nicolás Méndez','Nave 1,Depósito,Oficinas'],
 ['Paseo del Río','Camila Torres','Veredas,Canteros,Pluvial'],
 ['Viviendas Los Aromos','Andrés Luna','Bloque A,Bloque B,Espacios comunes']
 ]
 const extra=[
 ['Geotextil 200 g/m²','Solados','m²',80],['Adoquín gris 10 × 20 cm','Solados','m²',40],
 ['Caño PVC Ø110 mm × 4 m','Sanitaria','Unidad',12],['Codo PVC Ø110 mm','Sanitaria','Unidad',10],
 ['Malla electrosoldada Q188','Estructuras','Paño',8],['Ladrillo hueco 12 × 18 × 33 cm','Albañilería','Unidad',300],
 ['Cal hidratada 25 kg','Albañilería','Bolsa',12],['Cable unipolar 2,5 mm²','Electricidad','m',100],
 ['Luminaria LED 40 W','Electricidad','Unidad',10],['Aspersor emergente','Riego','Unidad',8],
 ['Tubo de riego Ø40 mm','Riego','m',60],['Piedra partida 6/20','Construcción','m³',6],
 ['Revestimiento cerámico 30 × 30 cm','Terminaciones','m²',24],['Adhesivo para cerámicos 25 kg','Terminaciones','Bolsa',10],
 ['Membrana asfáltica 4 mm','Aislaciones','Rollo',6]
 ]
 const proveedores=['Áridos del Sur','Acero Norte','Vivero del Valle','Color Central','Pisos del Oeste','Red Pluvial','Corralón del Parque','Luz Urbana','Riego Verde','Terminaciones Río']
 const proveedor=[6,0,1,1,2,2,3,4,4,5,5,1,6,6,7,7,8,8,0,9,9,9]
 const grupos=[[4,5,7,16,17,1],[0,2,3,11,18,1],[6,12,13,19,20,0],[7,8,1,4,15,14],[9,10,19,20,6,14],[11,3,0,18,14,21],[7,8,9,10,4,16],[0,12,13,6,9,21]]
 const anexar=(lista,r)=>{if(!lista.some(t=>t.id===r.id))lista.push(r)}
 obras.forEach(([id,jefe,sectors],i)=>anexar(x.sites,{id,jefe,sectors,address:'Acceso de prueba '+(i+1)+' · Portón principal'}))
 proveedores.forEach(id=>anexar(x.vendors,{id,contact:'Proveedor ficticio'}))
 const items=x.items.slice(0,7)
 extra.forEach(([desc,cat,unit],i)=>{
 const m={id:'SIM-'+String(i+1).padStart(3,'0'),desc,cat,unit,active:true,product:desc.split(' ')[0]}
 anexar(x.items,m);items.push(m)
 })
 const cantidades=[40,6,20,30,8,60,6,...extra.map(m=>m[3])]

 x.orders=x.orders.filter(o=>!(o.muestra&&o.v===1))
 const existentes=new Set(x.orders.map(o=>o.n))
 const lote=[]
 for(let edad=0;edad<14;edad++){
 const dia=fechaRelativa(x.today,-edad),base=Date.parse(dia)/86400000
 const volumen=[1,5,4,6,5,4,3][new Date(dia).getUTCDay()]
 const total=['12-25','01-01'].includes(dia.slice(5))?1:volumen
 for(let j=0;j<total;j++){
 const k=base*10+j,n=-k
 if(existentes.has(n))continue
 const idx=(base*3+j*5)%8,[site,name,sectores]=obras[idx],sector=sectores.split(',')[(base+j)%3]
 const iso=(d,h,m=0)=>new Date(Date.parse(dia)+(24*d+h+3)*3600000+m*60000).toISOString()
 const stamp=edad?iso(0,8+j,k%50):new Date(Math.max(Date.parse(iso(0,0)),Math.min(Date.now()-60000,Date.parse(iso(0,8+j,k%50))))).toISOString()
 const urgente=k%11===0?'Crítica':k%4===0?'Urgente':'Normal'
 const plazo=urgente==='Normal'?3:1
 const date=fechaRelativa(dia,plazo)
 const buyer=['Ana Demo','Bruno Paz','Clara Costa'][(base+j)%3]
 const ticket='SIM-'+dia.replaceAll('-','').slice(2)+'-'+String(j+1).padStart(2,'0')
 const o={muestra:true,n,v:1,ticket,by:'jefe-'+idx,name,site,sector,address:x.sites.find(s=>s.id===site).address,date,stamp,priority:urgente,reason:urgente==='Normal'?'':urgente==='Crítica'?'Riesgo de detener el frente de trabajo':'Adelanto de la cuadrilla',lines:[]}
 for(let z=0;z<1+(base+j)%3;z++){
 const i=grupos[idx][(base+j+z)%6],m=items[i],qty=cantidades[i]*(1+(base+j+z)%3)
 const l={...m,qty,sent:0,got:0,state:'Recibido',events:[],issues:[]}
 o.lines.push(l)
 if(!edad)continue
 const evento=(action,actor,stamp,datos)=>l.events.push({action,actor,stamp,...datos})
 const modo=(base*7+j*3+z)%13
 l.buyer=buyer
 l.state=modo===0?'Pendiente de aclaración':modo===1?'En revisión':'En gestión'
 evento('Gestión',buyer,iso(0,9+j,15),{buyer,status:l.state})
 if(modo<=1&&edad<7)continue
 l.vendor=proveedores[proveedor[i]];l.po='OC-'+k+'-'+(z+1)
 if(modo===2&&edad<=5)continue
 const compromiso=plazo+(modo===3?2:0)
 l.promise=fechaRelativa(dia,compromiso);l.state='Entrega programada'
 evento('Gestión',buyer,iso(0,10+j,20),{promise:date,vendor:l.vendor,status:l.state})
 if(modo===3)evento('Gestión',buyer,iso(0,16),{promise:l.promise,status:l.state})
 const salida=modo===4?compromiso+1:Math.max(1,compromiso-1)
 if(edad<=salida)continue
 function enviar(d,q,seq){
 const slip='R-'+(base+d)+'-'+k+'-'+z+seq
 l.sent+=q;l.dispatch=fechaRelativa(dia,d);l.slip=slip;l.state='Despachado'
 evento('Despacho',buyer,iso(d,8,30),{qty:q,slip,vendor:l.vendor,date:l.dispatch,status:l.state})
 }
 function recibir(d,q,rechazo=0){
 l.sent-=rechazo;l.got+=q;l.effective=fechaRelativa(dia,d)+'T14:00'
 l.state=rechazo?'Con incidencia':l.got===qty?'Recibido conforme':'Entrega parcial'
 const rec={qty:q,rejected:rechazo,when:l.effective,receiver:name,status:l.state,condition:rechazo?'Material deteriorado':'Recibido conforme'}
 evento('Recepción',name,iso(d,14),rec)
 if(rechazo)l.issues.push({...l.events.at(-1)})
 }
 const parcial=modo===5||modo===6,incidente=modo===7||modo===8
 enviar(salida,parcial?qty/2:qty,1)
 if(modo===9&&edad<salida+4)continue
 const entrega=salida+(modo===10||modo===9?1:0)
 if(edad<=entrega)continue
 recibir(entrega,parcial||incidente?qty/2:qty,incidente?qty/2:0)
 if(parcial||incidente){
 if(edad<=entrega+2||(modo===5||modo===7)&&edad<10)continue
 if(incidente){
 const sol={note:'Reposición acordada con el proveedor',status:'Entrega parcial'}
 evento('Resolver',buyer,iso(entrega+1,11),sol);l.issues[0].solution=l.events.at(-1)
 }
 enviar(entrega+2,qty/2,2);recibir(entrega+2,qty/2)
 }
 }
 if(o.lines.every(l=>l.state==='Recibido conforme'))o.closed=o.lines.map(l=>l.events.at(-1).stamp).sort().at(-1)
 lote.push(o)
 }
 }
 x.orders.push(...lote.sort((a,b)=>b.stamp.localeCompare(a.stamp)))
 x.periodoDemo=x.today
}

function historialDemo(){
 bi();$('from').value='';$('to').value='';stats()
}
function resumenObras(data,orders){
 const dias=[...new Set(orders.map(o=>localDay(o.stamp)))].sort()
 const grupos=S.sites.map(s=>{
 const rs=data.filter(r=>r.site===s.id)
 return [esc(s.id),esc(s.jefe||'Varios'),count(rs),rs.length,count(rs.filter(r=>r.open)),count(rs.filter(r=>r.o.closed&&state(r.o)==='Cerrado')),count(rs.filter(r=>r.priority!=='Normal')),count(rs.filter(r=>r.late)),rs.reduce((n,r)=>n+r.issues.length,0)]
 }).filter(g=>g[2]).sort((a,b)=>b[2]-a[2])
 const serie=dias.map(d=>[d,orders.filter(o=>localDay(o.stamp)===d)])
 const pico=Math.max(1,...serie.map(([d,p])=>p.length))
 return '<div class="box inner"><div class="between"><h2>Pedidos por día</h2><b>'+orders.length+' pedidos · '+data.length+' renglones</b></div><p>Seleccioná una fecha para ver sus tickets. Los códigos SIM identifican los ejemplos de las últimas dos semanas.</p><div style="display:flex;overflow:auto;gap:6px;align-items:end">'+serie.map(([d,p])=>'<button style="flex:1;min-width:52px;display:flex;flex-direction:column;border:0;padding:5px" onclick="detalleDia(\''+d+'\')">'+p.length+'<span style="border-radius:5px 5px 0 0;width:75%;height:'+Math.round(80*p.length/pico)+'px;background:#2267d8"></span><small>'+dt(d).slice(0,5)+'</small></button>').join('')+'</div><h3>Comparación por obra</h3>'+table(['Obra','Jefe de obra','Pedidos','Renglones','Abiertos','Cerrados','Urgentes y críticos','Vencidos','Incidencias'],grupos)+'</div>'
}
function detalleDia(d){
 const rs=rows.filter(r=>localDay(r.stamp)===d&&(!$('soloSim').checked||r.o.muestra)&&['site','name','vendor','cat','buyer'].every(k=>!val('b'+k)||r[k]===val('b'+k)))
 pop('Pedidos del '+dt(d),[...new Set(rs.map(r=>r.o))].map(o=>'<hr>'+ticket(o)+' '+esc(o.site)+' · '+esc(o.name)+' '+pill(state(o))).join(''))
}


const repoDemo='jipuentesok/compras-demo'
let estadoGit='Sin consultar',leyendoGit=false
const githubActivo=()=>localStorage.getItem('leerGithub')==='si'
function barGit(){
 const bar=$('githubDemo')
 if(!bar)return
 bar.innerHTML=btn(githubActivo()?'GitHub activo':'Conectar GitHub','configGit()','link')+(githubActivo()?btn('Actualizar','leerGit()','link')+'<small role="status">'+esc(estadoGit)+'</small>':'<small>Prueba local · Solo datos ficticios</small>')
}
function configGit(){
 pop('Prueba con GitHub Issues','<p>Activá la lectura en ambos dispositivos. Compras consulta los últimos 100 Issues públicos de compras-demo cada 3 minutos mientras la página está visible. También podés tocar Actualizar.</p><p>Para enviar un pedido o sus cambios, abrí el ticket y tocá Publicar en GitHub. Revisá los datos y confirmá en GitHub con la cuenta jipuentesok. Cada envío crea un Issue público. No ingreses datos reales.</p><p>Solo se comparten los pedidos que publiques. Los cambios locales pendientes se conservan si hay un conflicto.</p>'+btn(githubActivo()?'Desactivar lectura':'Activar lectura','activarGit()','primary'))
}
function activarGit(){
 localStorage.setItem('leerGithub',githubActivo()?'no':'si')
 modal.close();barGit()
 if(githubActivo())leerGit()
}
const camposGit=['id','desc','unit','qty','date','sent','got','state','buyer','vendor','po','type','transport','promise','dispatch','slip','effective','comment','plannedQty','plannedSlip','bought','firstPromise']
const eventosGit=['action','actor','stamp','qty','rejected','date','slip','vendor','status','promise','when','condition','plannedSlip','compra','prevista','comment']
function camposPermitidos(o,campos){
 return Object.fromEntries(campos.filter(k=>typeof o[k]==='string'||typeof o[k]==='number').map(k=>[k,o[k]]))
}
function paqueteGit(o){
 return {...camposPermitidos(o,['token','site','v','stamp','date','sector','priority','closed','by']),lines:o.lines.map(l=>({...camposPermitidos(l,camposGit),issues:l.issues.filter(i=>!i.solution).length,events:l.events.map(e=>camposPermitidos(e,eventosGit))}))}
}
function publicarGit(n){
 const o=S.orders.find(o=>o.n===n)
 if(!o?.token)return
 const body='Pedido ficticio · No editar el bloque de datos.\n\n~~~json\n'+JSON.stringify(paqueteGit(o))+'\n~~~'
 const url='https://github.com/'+repoDemo+'/issues/new?'+new URLSearchParams({title:'[BS-DEMO] '+o.token.slice(0,8)+' v'+o.v,body})
 pop('Publicar una prueba en GitHub','<p>El pedido y sus movimientos serán públicos. Se excluyen notas internas, observaciones libres y archivos. Revisá los datos y usá únicamente ejemplos ficticios.</p><details><summary>Ver información a publicar</summary><pre>'+esc(JSON.stringify(paqueteGit(o),null,2))+'</pre></details>'+(url.length>7400?'<p class="danger">El pedido supera el tamaño admitido para el enlace. Probá con menos materiales.</p>':'<p>Entrá como jipuentesok y confirmá con Create en GitHub. Al volver, tocá Actualizar.</p><a class="primary" style="display:inline-block;border-radius:8px;padding:12px" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'" onclick="localStorage.setItem(\'leerGithub\',\'si\');barGit();modal.close()">Continuar a GitHub</a>')+btn('Volver','detail('+n+')'))
}
function desdeIssue(issue,x){
 if(issue.pull_request||issue.user?.login!=='jipuentesok'||!issue.title.startsWith('[BS-DEMO] ')||!issue.body)return
 const raw=issue.body.match(/~~~json\s*([\s\S]*?)\s*~~~/)?.[1]
 if(!raw||raw.length>12000)return
 const d=JSON.parse(raw)
 if(typeof d.token!=='string'||!/^[a-f0-9-]{32,36}$/.test(d.token)||!Number.isSafeInteger(d.v)||d.v<1||!Array.isArray(d.lines)||!d.lines.length||d.lines.length>100||!Number.isFinite(Date.parse(d.stamp))||!/^\d{4}-\d\d-\d\d$/.test(d.date))return
 const prev=x.orders.find(o=>o.token===d.token)
 if(prev&&prev.v>=d.v){
 if(prev.v===d.v&&JSON.stringify(paqueteGit(prev))===JSON.stringify(d))prev.publicado=d.v
 else if(prev.v===d.v)throw Error('conflicto')
 return
 }
 if(prev&&prev.publicado!==prev.v)throw Error('conflicto')
 const n=prev?.n??Math.max(0,...x.orders.map(o=>o.n))+1
 const lines=d.lines.map(l=>{
 if(![l.qty,l.sent,l.got].every(Number.isFinite)||l.qty<=0||l.got<0||l.sent<l.got||l.sent>l.qty||!Array.isArray(l.events)||!Number.isInteger(l.issues)||l.issues<0||l.issues>100)throw Error()
 const m=x.items.find(t=>t.id===l.id)
 const line={...m,...camposPermitidos(l,camposGit),events:l.events.map(e=>camposPermitidos(e,eventosGit)),issues:Array.from({length:l.issues},()=>({}))}
 for(const k of ['date','dispatch','promise','effective'])if(line[k]&&(!Number.isFinite(Date.parse(line[k]))||typeof line[k]!=='string'))throw Error()
 if(typeof line.desc!=='string'||typeof line.unit!=='string'||typeof line.state!=='string')throw Error()
 return line
 })
 const o={...camposPermitidos(d,['token','site','v','stamp','date','sector','priority','closed','by']),n,lines,publicado:d.v,ticket:prev?.ticket||'GH-'+issue.number,site:(x.sites.find(s=>s.id===d.site)||x.sites[0]).id,address:(x.sites.find(s=>s.id===d.site)||x.sites[0]).address,name:d.by==='compras'?'Ana Demo':'Juan Demo'}
 if(prev)x.orders.splice(x.orders.indexOf(prev),1)
 x.orders.unshift(o)
 for(const destino of ['obra','compras'])anunciar(x,o,'GitHub · '+(prev?'Actualización':'Nuevo pedido'),destino)
 return true
}
async function leerGit(){
 if(!githubActivo()||leyendoGit||document.hidden)return
 leyendoGit=true;estadoGit='Consultando…';barGit()
 try{
 const r=await fetch('https://api.github.com/repos/'+repoDemo+'/issues?state=open&sort=created&direction=desc&per_page=100',{credentials:'omit',cache:'no-store'})
 if(!r.ok)throw Error('GitHub '+r.status)
 const issues=await r.json()
 if(!githubActivo())return
 const x=perfilDemo(JSON.parse(localStorage.getItem(demoKey))||initial())
 let cambios=0,conflictos=0
 for(const issue of issues.reverse())try{if(desdeIssue(issue,x))cambios++}catch(e){conflictos++}
 localStorage.setItem(demoKey,JSON.stringify(x))
 estadoGit=new Date().toLocaleTimeString('es-AR')+' · '+(conflictos?conflictos+' conflictos o datos inválidos':cambios+' novedades')
 if(!modal.open&&!document.activeElement.matches('input,select,textarea')&&!selected.size)await refresh()
 }catch(e){estadoGit='No se pudo actualizar · '+e.message}
 finally{leyendoGit=false;barGit()}
}
setInterval(leerGit,180000)
window.addEventListener('load',()=>{if(githubActivo())leerGit()})


const demoKey='demo-suministros-v1'
function resetDemo(){if(confirm('¿Reiniciar la prueba en este dispositivo?')){localStorage.removeItem(demoKey);location.reload()}}
function initial(){
 const today=new Date(Date.now()-10800000).toISOString().slice(0,10)
 const items=['Cemento Portland 25 kg','Arena fina','Hierro Ø8 mm','Hierro Ø12 mm','Tierra negra','Césped en rollos','Pintura blanca 20 L'].map((desc,i)=>({id:'MAT-00'+(i+1),desc,active:true,unit:['Bolsa','m³','Barra','Barra','m³','m²','Balde'][i],product:desc.split(' ')[0],cat:['Construcción','Construcción','Estructuras','Estructuras','Jardinería','Jardinería','Pinturas'][i],attrs:i===2?'Diámetro=8 mm':i===3?'Diámetro=12 mm':''}))
 const site={id:'Obra Central',address:'Calle de ejemplo 123',sectors:'Estructura,Patio,Acceso'}
 const orders=[1,2].map((n,i)=>({n,ticket:'DEMO-00'+n,by:'obra',name:'Juan Demo',site:site.id,address:site.address,priority:'Normal',sector:'Patio',stamp:new Date().toISOString(),date:today,lines:[{...items[n],qty:6,got:0,sent:i?0:6,state:i?'En gestión':'Despachado',issues:[],events:[]}]}))
 return {today,orders,items,me:{name:'Juan Demo',id:'obra',role:'Encargado de obra'},permissions:[0,5],config:{days:2},sites:[site],notices:[],rights:['Crear pedidos','','','','','Recibir suministros']}
}

let perfil=sessionStorage.getItem('demo-profile')==='compras'?'compras':'obra'
const demoNow=()=>new Date().toISOString(),diaDemo=()=>new Date(Date.now()-10800000).toISOString().slice(0,10)
function perfilDemo(x){
 const compra=perfil==='compras'
 x.me=compra?{name:'Ana Demo',id:'compras',role:'Compras y Logística'}:{name:'Juan Demo',id:'obra',role:'Encargado de obra'}
 x.demoCierre=compra
 x.permissions=compra?[0,1,2,3,4,7]:[0,5]
 x.rights=['Crear pedidos','Todas las obras','Gestionar','Programar','Despachar','Recibir suministros','Biblioteca','Indicadores']
 x.today=diaDemo()
 x.vendors??=[{id:'Corralón Demo'}]
 x.drafts??={obra:x.draft}
 x.draft=x.drafts[perfil]
 x.alertas??={obra:x.notices||[],compras:[]}
 x.notices=x.alertas[perfil]
 cargarQuincena(x)
 for(let o of x.orders)o.v??=1
 if(!x.muestras){
 x.muestras=true
 for(let i=1;i<=3;i++){
 const stamp=new Date(Date.now()-(i+2)*86400000).toISOString(),date=new Date(Date.now()-i*86400000-10800000).toISOString().slice(0,10)
 const slip=['R-9','R-80','R-12'][i-1],qty=i*10
 x.orders.push({n:-i,v:1,ticket:'EJ-'+i,by:'obra',name:['Ana Demo','Juan Demo','Luis Demo'][i-1],site:x.sites[0].id,address:x.sites[0].address,sector:'Patio',date,stamp,closed:date+'T18:00:00Z',priority:['Normal','Urgente','Crítica'][i-1],lines:[{...x.items[i],qty,sent:qty,got:qty,dispatch:date,slip,state:'Recibido conforme',effective:date+'T14:00',events:[{action:'Despacho',actor:'compras',date,slip,qty,stamp:date+'T13:00:00Z'}],issues:[]}]})
 }
 }
 return x
}
function anunciar(x,o,msg,destino){
 x.alertas[destino].unshift({ticket:o.ticket,msg:msg+' · '+o.site+' · '+o.priority,stamp:demoNow(),seen:false})
}
async function cambiar(p,n){
 ops.leave()
 perfil=p;sessionStorage.setItem('demo-profile',p)
 page=0;filter=-1;query='';sortKey='';filters={};selected.clear()
 await refresh()
 if(n)detail(n)
}
function barraDemo(){
 barGit()
 const compra=perfil==='compras'
 const nuevos=S.orders.filter(o=>o.lines.some(l=>l.state==='Recibido'||l.state==='En revisión'))
 const transito=S.orders.filter(o=>o.lines.some(l=>l.sent>l.got))
 const opcion=(p,t,num)=>'<button aria-pressed="'+(perfil===p)+'" onclick="cambiar(&quot;'+p+'&quot;)">'+t+(num?' <b>'+num+'</b>':'')+'</button>'
 $('perfiles').innerHTML='<small>DEMO</small>'+opcion('obra','Obra',transito.length)+opcion('compras','Compras',nuevos.length)+'<button title="Reiniciar demo" aria-label="Reiniciar demo" onclick="resetDemo()">↻</button>'
 if(compra&&page===0&&!$('mesa')){
 let o=nuevos[0]||S.orders[0]
 if(o)$('body').insertAdjacentHTML('afterbegin','<div class="box inner"><div class="between"><b>'+(nuevos.length?'Último pedido nuevo':'Último pedido')+'</b>'+ticket(o)+'</div><p>'+esc(o.site)+' · '+esc(o.name)+' · '+dt(o.stamp)+'</p><div class="between"><span>'+esc(o.lines[0].desc)+(o.lines.length>1?' y '+(o.lines.length-1)+' más':'')+'</span>'+btn('Abrir pedido','detail('+o.n+')','on','arrow-right')+'</div></div>')
 }
}
function salto(o){
 return (o.token?btn(o.publicado===o.v?'Publicado en GitHub':'Publicar en GitHub','publicarGit('+o.n+')','on','github'):'')+(perfil==='obra'&&o.token&&!o.closed&&o.lines.every(l=>!l.events.length)?btn('Compartir con otra PC','enlacePedido('+o.n+')','link','share-2'):'')+btn(perfil==='obra'?'Ver en Compras':'Ver en Obra','cambiar('+arg(perfil==='obra'?'compras':'obra')+','+o.n+')','primary','arrow-right')
}
async function api(a,b={}){
 if(navigator.locks)return navigator.locks.request(demoKey,()=>apiLocal(a,b))
 return apiLocal(a,b)
}
async function apiLocal(a,b={}){
 const x=perfilDemo(JSON.parse(localStorage.getItem(demoKey))||initial())
 const now=demoNow()
 if(a==='read'&&location.hash.startsWith('#pedido=')){
 const raw=location.hash.slice(8)
 history.replaceState(null,'',location.pathname+location.search)
 try{
 if(raw.length>24000)throw Error()
 const d=JSON.parse(decodeURIComponent(raw))
 const texto=t=>typeof t==='string'?t.slice(0,500):''
 const fecha=t=>typeof t==='string'&&/^\d{4}-\d\d-\d\d$/.test(t)&&!isNaN(Date.parse(t))?t:''
 if(!/^[a-f0-9-]{32,36}$/.test(d.token)||!Array.isArray(d.lines)||!d.lines.length||d.lines.length>100||!fecha(d.date))throw Error()
 const lines=d.lines.map(l=>{
 const m=x.items.find(m=>m.id===l.id)||{desc:texto(l.desc),unit:texto(l.unit)}
 if(!m.desc||!m.unit||typeof l.qty!=='number'||!(l.qty>0&&l.qty<=1e9))throw Error()
 return {...m,qty:l.qty,date:fecha(l.date),note:texto(l.note),sent:0,got:0,state:m.id?'Recibido':'En revisión',issues:[],events:[]}
 })
 let o=x.orders.find(o=>o.token===d.token)
 if(!o&&confirm('¿Abrir una copia de este pedido de prueba en Compras? Los cambios de cada dispositivo serán independientes.')){
 const n=Math.max(0,...x.orders.map(o=>o.n))+1
 o={n,v:1,token:d.token,ticket:'DEMO-'+String(n).padStart(3,'0'),by:'obra',name:'Juan Demo',site:x.sites[0].id,address:x.sites[0].address,stamp:now,date:d.date,sector:texto(d.sector),priority:['Normal','Urgente','Crítica'].includes(d.priority)?d.priority:'Normal',reason:texto(d.reason),note:texto(d.note),lines}
 x.orders.unshift(o);anunciar(x,o,'Pedido importado','compras')
 localStorage.setItem(demoKey,JSON.stringify(x))
 }
 if(o){perfil='compras';sessionStorage.setItem('demo-profile',perfil);perfilDemo(x);setTimeout(()=>detail(o.n),0)}
 }catch{toast('El enlace está incompleto o no es válido.')}
 }
 let result
 if(a==='draft')x.drafts[perfil]=b.order
 else if(a==='submit'){
 let o=x.orders.find(o=>o.token===b.order.token)
 if(!o){
 const n=Math.max(0,...x.orders.map(o=>o.n))+1
 o={...b.order,n,v:1,ticket:'DEMO-'+String(n).padStart(3,'0'),by:perfil,name:x.me.name,address:x.sites.find(s=>s.id===b.order.site)?.address,stamp:now,lines:b.order.lines.map(l=>({...l,got:0,sent:0,state:l.id?'Recibido':'En revisión',issues:[],events:[]}))}
 x.orders.unshift(o);delete x.drafts[perfil]
 anunciar(x,o,'Nuevo pedido','compras')
 }
 result={ticket:o.ticket}
 }else if(a==='change'){
 for(let row of b.rows){
 const o=x.orders.find(t=>t.n===row.n)
 movimientoDemo(o,{...b,...row},x.me,b.action==='Resolver'&&x.demoCierre?[...x.permissions,9]:x.permissions)
 anunciar(x,o,(b.action==='Planilla'?Object.values(row.cambios)[0].tipo||'Gestión':b.action)+(b.promise?' · '+dt(b.promise):'')+(o.closed?' · Cierre':''),perfil==='obra'?'compras':'obra')
 }
 }else if(a==='seen')x.notices.forEach(n=>n.seen=true)
 else if(a==='save'&&b.kind==='vendor'&&perfil==='compras'){
 for(let v of b.rows){
 if(!v.id)throw Error('Indicá el proveedor')
 const i=x.vendors.findIndex(t=>t.id===v.id)
 x.vendors[i<0?x.vendors.length:i]=v
 }
 }else if(a!=='read')throw Error('Función fuera de la demo')
 if(a!=='read'||JSON.parse(localStorage.getItem(demoKey))?.periodoDemo!==x.today){
 x.draft=x.drafts[perfil]
 localStorage.setItem(demoKey,JSON.stringify(x))
 }
 if(perfil==='obra')for(let o of x.orders)for(let l of o.lines){delete l.internal;for(let e of [...l.events,...l.issues.map(i=>i.solution).filter(Boolean)]){delete e.internal;delete e.before;delete e.after;delete e.price}delete l.price}
 delete x.alertas;delete x.drafts
 return result||x
}

async function enlacePedido(n){
 const o=S.orders.find(o=>o.n===n)
 const {token,date,sector,priority,reason,note}=o
 const data={site:o.site,token,date,sector,priority,reason,note,lines:o.lines.map(({id,qty,desc,unit,note,date})=>({id,qty,desc,unit,note,date}))}
 const url=location.href.split('#')[0]+'#pedido='+encodeURIComponent(JSON.stringify(data))
 if(url.length>24000)throw Error('Pedido demasiado largo para compartir con un enlace.')
 pop('Enviar copia a Compras','<p>El enlace incluye los datos del pedido. Compartilo solo con datos ficticios. Al abrirlo en otro dispositivo se importa una copia independiente con numeración local.</p><textarea readonly id="enlace" style="width:100%" onclick="this.select()">'+esc(url)+'</textarea><div class="row">'+btn('Copiar enlace','copiarDemo()','primary')+(navigator.share?btn('Compartir','compartirDemo()'):'')+btn('Volver','detail('+n+')')+'</div>')
}
async function copiarDemo(){
 $('enlace').select()
 try{await navigator.clipboard.writeText(val('enlace'));$('error').innerText='Enlace copiado'}catch{$('error').innerText='Copiá el texto seleccionado.'}
}
async function compartirDemo(){try{await navigator.share({title:'Pedido de prueba',url:val('enlace')})}catch(e){if(e.name!=='AbortError')throw e}}
window.addEventListener('hashchange',()=>{if(location.hash.startsWith('#pedido='))location.reload()})


function movimientoDemo(o,b,u,permissions){const can=(_,i)=>permissions.includes(i),now=demoNow,day=diaDemo;function check(ok,msg){if(!ok)throw Error(msg||"Revisá los datos, el motivo y los permisos del perfil")};check(o&&(!o.closed||b.action==="Planilla"&&b.indices.every(i=>b.cambios?.[i]?.tipo==="Reabrir")));const a=b.action;const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&new Date(d).toISOString().startsWith(d)
const round=n=>Math.round(n*1000)/1000
function quantity(q){check(typeof q==='number'&&q>0&&q<=1e9&&round(q)===q,'Cantidad inválida (hasta tres decimales)');return q}
 check(o.v===b.v,'Otro usuario modificó el pedido. Volvé a abrirlo.')
 
 for(let i of new Set(b.indices)){
 let l=o.lines[i];check(l&&(l.state!=='Cancelado'||a==='Planilla'&&b.cambios?.[i]?.tipo==='Reabrir'))
 l.bought=Math.max(l.bought||0,l.sent)
 if(!l.firstPromise&&l.promise)l.firstPromise=l.events.find(t=>t.promise)?.promise||l.promise
 const foto=()=>Object.fromEntries(['buyer','vendor','promise','internal','comment','po','transport','type','price','bought','sent','got','slip','dispatch','state','effective','plannedQty','plannedSlip'].map(k=>[k,l[k]??null]))
 const antes=foto()

 let e={action:a,actor:u.id,stamp:now(),note:b.note||'',file:b.file,photo:b.photo}
 let q=b.qty
 if(a==='Planilla'){
 const p=b.cambios?.[i]
 check(p&&can(u,2),'Sin permiso de gestión.')
 const tipo=p.tipo||'Editar'
 const motivo=String(p.motivo||'').trim()
 const fecha=p.fecha||day()
 check(valid(fecha)&&fecha<=day(),'La fecha del movimiento debe ser hoy o anterior.')
 check(!l.events.some(t=>b.op&&t.op===b.op),'Movimiento ya registrado.')
 check(!o.closed&&l.state!=='Cancelado'&&l.got<l.qty||tipo==='Reabrir'||tipo==='Resolver'||tipo==='Observar'&&!o.closed,'El suministro está finalizado.')
 Object.assign(e,{action:tipo,date:fecha,op:b.op,note:motivo,file:p.file})
 const disponible=()=>round(Math.min(l.qty,l.bought)-l.sent)
 const qnt=()=>quantity(p.qty)
 if(tipo==='Reabrir'){
 check(can(u,9)&&motivo&&(o.closed||l.state==='Cancelado'),'Se requiere autorización y motivo para reabrir.')
 delete o.closed
 l.state='En gestión'
 if(l.got===l.qty)l.issues.push({note:motivo,stamp:e.stamp,actor:u.id,action:'Reapertura'})
 }else if(tipo==='Deshacer'){
 const last=l.events.at(-1)
 check(last?.before&&last.actor===u.id&&['Editar','Comenzar gestión','Compra','Reprogramar'].includes(last.action),'Solo se puede deshacer el último cambio propio compatible.')
 for(const k of Object.keys(last.before))if(k in antes){if(last.before[k]===null)delete l[k];else l[k]=last.before[k]}
 check(l.bought>=l.sent)
 e.note='Reversión de '+last.action+' del '+last.stamp
 }else{
 for(const k of ['vendor','buyer','promise','internal','comment','po','transport','type','price','slip'])if(Object.hasOwn(p,k)){
 const v=p[k]
 check(typeof v==='string'&&v.length<=3000)
 if(k==='promise'){
 check(can(u,3)&&valid(v),'Revisá la fecha prevista y los permisos.')
 if(!l.firstPromise)l.firstPromise=l.promise||v
 }
 if(k==='price')check(v===''||Number.isFinite(Number(v))&&Number(v)>=0,'Precio inválido.')
 if(k==='slip'&&!['Despacho','Entrega directa'].includes(tipo))continue
 e[k]=l[k]=v.trim()
 }
 if(!l.buyer&&!Object.hasOwn(p,'buyer'))e.buyer=l.buyer=u.name||u.id
 if(tipo==='Compra'||tipo==='Entrega directa'){
 check(l.vendor,'Indicá el proveedor de la compra.')
 let cantidad=tipo==='Entrega directa'?round(Math.max(0,l.sent+qnt()-l.bought)):qnt()
 if(l.bought+cantidad>l.qty)check(can(u,9)&&motivo&&p.excepcion,'La sobrecompra requiere autorización y motivo por presentación comercial.')
 l.bought=round(l.bought+cantidad)
 e.compra=cantidad;e.qty=cantidad;e.vendor=l.vendor;e.prevista=l.promise||''
 }
 if(tipo==='Despacho'||tipo==='Entrega directa'){
 check(can(u,4)&&l.vendor,'Se necesita proveedor y permiso de despacho.')
 if(tipo==='Entrega directa')check(can(u,9)&&motivo,'La entrega directa requiere autorización y motivo.')
 check(qnt()<=disponible(),'Cantidad superior al saldo comprado disponible para despachar.')
 const remito=String(p.slip||'').trim()
 check(!remito||!l.events.some(t=>['Despacho','Entrega directa'].includes(t.action)&&t.slip===remito&&t.vendor===l.vendor),'Ya se registró ese remito para este proveedor y renglón.')
 Object.assign(l,{sent:round(l.sent+p.qty),dispatch:fecha,slip:remito})
 Object.assign(e,{qty:p.qty,slip:remito,vendor:l.vendor,envio:true})
 delete l.plannedQty;delete l.plannedSlip
 }else if(tipo==='Recepción'){
 check(can(u,5)&&qnt()<=round(l.sent-l.got),'Sin permiso o saldo en tránsito insuficiente.')
 check(!l.dispatch||fecha>=l.dispatch,'La recepción no puede ser anterior al último despacho.')
 l.got=round(l.got+p.qty)
 l.effective=fecha+'T'+(fecha===day()?new Date(Date.now()-10800000).toISOString().slice(11,16):'12:00')
 Object.assign(e,{qty:p.qty,receiver:u.name||u.id,when:l.effective,condition:'Recibido conforme'})
 }else if(tipo==='Observar'){
 check(motivo,'Indicá el motivo de la incidencia.')
 l.issues.push({action:tipo,actor:u.id,stamp:e.stamp,note:motivo})
 }else if(tipo==='Resolver'){
 check(motivo&&l.issues.some(x=>!x.solution),'Indicá cómo se resolvió la incidencia.')
 for(const x of l.issues)if(!x.solution)x.solution={actor:u.id,stamp:e.stamp,note:motivo}
 }else if(tipo==='Cancelar'){
 check(motivo&&!l.issues.some(x=>!x.solution),'Se requiere motivo y resolver las incidencias.')
 check(l.sent===l.got&&(!l.sent||can(u,9)),'Queda material en tránsito o se requiere autorización excepcional.')
 l.state='Cancelado'
 }else check(['Editar','Comenzar gestión','Reprogramar','Compra'].includes(tipo),'Movimiento desconocido.')
 if(!['Cancelar','Resolver'].includes(tipo)&&l.state!=='Cancelado')l.state='En gestión'
 }
 }else if(a==='Gestión'){

 check(can(u,2)||can(u,3))
 for(let key of ['buyer','vendor','po','transport','type','internal','comment','promise','state'])if(key in b){
 check(can(u,key==='promise'?3:2)&&typeof b[key]==='string')
 if(key==='promise'){check(valid(b.promise));if(!l.sent&&!l.issues.some(x=>!x.solution))l.state='Entrega programada'}
 if(key==='state')check(!l.sent&&!l.issues.some(x=>!x.solution)&&['Recibido','En revisión','Pendiente de aclaración','En gestión','Reserva'].includes(b.state))
 e[key]=l[key]=b[key]
 }
 }else if(a==='Despacho'||a==='Programar entrega'){
 const plan=a==='Programar entrega'
 check(can(u,plan?3:4),plan?'No tenés permiso para programar entregas.':'No tenés permiso para registrar despachos.')
 const saldo=round(l.qty-l.sent)
 check(quantity(q)<=saldo,'La cantidad supera el saldo por enviar de '+saldo+' '+l.unit+'.')
 check(typeof b.vendor==='string'&&b.vendor.trim(),'Ingresá el proveedor.')
 check(!b.slip||typeof b.slip==='string','Revisá el número de remito.')
 if(plan){
 check(valid(b.promise)&&b.promise>=day(),'La entrega programada debe ser hoy o más adelante.')
 Object.assign(l,{plannedQty:q,plannedSlip:b.slip||'',vendor:b.vendor,promise:b.promise,state:'Entrega programada'})
 Object.assign(e,{qty:q,vendor:b.vendor,plannedSlip:b.slip||'',promise:b.promise})
 }else{
 check(!l.events.some(t=>(t.action==='Despacho'||t.envio)&&t.vendor===b.vendor&&t.slip===b.slip),'Ese remito ya fue registrado.')
 check(b.slip?.trim(),'Ingresá el número de remito de la salida.')
 check(valid(b.date),'Completá la fecha real de salida.')
 check(b.date<=day(),'La salida no puede ser futura. Indicá la fecha prevista en Entrega a obra.')
 if(b.promise){
 check(can(u,3),'No tenés permiso para cambiar la entrega prevista.')
 check(valid(b.promise)&&b.promise>=b.date,'La entrega prevista no puede ser anterior a la salida.')
 if(l.promise!==b.promise)e.promise=l.promise=b.promise
 }
 Object.assign(e,{qty:q,vendor:b.vendor,slip:b.slip,date:b.date})
 Object.assign(l,{sent:round(l.sent+q),vendor:b.vendor,slip:b.slip,dispatch:b.date,state:'Despachado'})
 delete l.plannedQty;delete l.plannedSlip
 }
 }else if(a==='Recepción'){
 check(can(u,5)&&['Recibido conforme','Recibido parcialmente','Material incorrecto','Material deteriorado','Faltante de cantidades','Entrega rechazada'].includes(b.condition)&&b.receiver&&b.condition&&b.when&&Date.parse(b.when+'-03:00')<=Date.now())
 let rejected=b.rejected||0
 if(b.condition==='Entrega rechazada')check(q===0&&rejected>0,'Para rechazar ingresá cero conforme y la cantidad rechazada.')
 check((q===0||quantity(q))&&(rejected===0||quantity(rejected))&&q+rejected>0&&round(q+rejected)<=round(l.sent-l.got),'Revisá las cantidades en tránsito')
 Object.assign(e,{qty:q,rejected,receiver:b.receiver,condition:b.condition,when:b.when})
 l.got=round(l.got+q);l.sent=round(l.sent-rejected)
 if(q)l.effective=b.when
 if(rejected||!['Recibido conforme','Recibido parcialmente'].includes(b.condition))l.issues.push({...e})
 }else if(a==='Devolución'){
 check(can(u,5)&&quantity(q)<=l.got&&b.note);l.got=round(l.got-q);l.sent=round(l.sent-q);e.qty=q;l.issues.push({...e})
 }else if(a==='Resolver'){
 check(can(u,2)&&typeof b.note==='string'&&b.note.trim()&&l.issues.some(x=>!x.solution),'Indicá la solución de la incidencia abierta.')
 if(b.cancelarSaldo){
 check(l.sent===l.got&&l.got<l.qty,'Hay material en tránsito o no queda saldo pendiente.')
 check(!l.sent||can(u,9),'El cierre parcial requiere permiso de cierre excepcional.')
 e.saldoCancelado=round(l.qty-l.got)
 l.state='Cancelado'
 }
 for(let x of l.issues)if(!x.solution)x.solution={action:a,actor:u.id,stamp:e.stamp,note:b.note}
 }else if(a==='Cancelar'||a==='Cierre excepcional'){
 check(can(u,a==='Cancelar'?2:9)&&b.note?.trim()&&!l.issues.some(x=>!x.solution)&&(a==='Cancelar'?!l.sent:l.sent===l.got))
 l.state='Cancelado'
 }else check(a==='Comentario'&&b.note)
 if(l.state!=='Cancelado')l.state=l.issues.some(x=>!x.solution)?'Con incidencia':l.got===l.qty?'Recibido conforme':l.got?'Entrega parcial':l.sent?'Despachado':a==='Resolver'?'En gestión':l.state
 l.bought=Math.max(l.bought||0,l.sent)
 if(!l.firstPromise&&l.promise)l.firstPromise=l.promise
 if(l.state==='Despachado'&&!l.sent)l.state='En gestión'
 e.status=l.state;e.before=antes;e.after=foto();l.events.push(e)
 }
 o.v++
 if(o.lines.every(l=>['Cancelado','Recibido conforme'].includes(l.state)&&!l.issues.some(i=>!i.solution)))o.closed=now()
}
const $=id=>document.getElementById(id),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll("'",'&#39;'),ic=x=>'<i data-lucide="'+x+'"></i>',icons=()=>lucide.createIcons()
const btn=(t,f,c='',i='')=>'<button type="button" class="'+c+'" onclick="'+esc(f)+'">'+(i?ic(i):'')+esc(t)+'</button>',arg=JSON.stringify
const opts=(arr,v)=>arr.map(x=>'<option '+(x===v?'selected':'')+'>'+esc(x)+'</option>').join('')
const field=(k,t,v='',type='text',attr='')=>type==='file'?'':'<label>'+t+(Array.isArray(type)?'<select id="'+k+'" '+attr+'>'+opts(type,v)+'</select>':'<input id="'+k+'" type="'+type+'" value="'+esc(v)+'" '+attr+'>')+'</label>'
const val=k=>$(k)?.value.trim()||'',values=keys=>Object.fromEntries(keys.split(' ').map(k=>[k,val(k)]))
const dt=x=>!x?'—':x.length===10?x.split('-').reverse().join('/'):new Date(x+(x.length===16?'-03:00':'')).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).replace(/(\d+)\/(\d+)\/(\d\d),? /,(_,d,m,y)=>d.padStart(2,'0')+'/'+m.padStart(2,'0')+'/20'+y+' ')
const table=(heads,rows)=>'<div class="scroll"><table><thead><tr>'+heads.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(rows.length?'':'<p class="inner">Sin registros para mostrar.</p>')+'</div>'
let S,page=0,filter=-1,rows=[],query='',sortKey='',dir=1,selected=new Set(),filters={},draft,editing,active,view={},shown=[],exportData,revision=0
const can=i=>S.permissions.includes(i),brand='<div class="brand"><img src="./blue-steel.png" alt=""><div>BLUE STEEL<small>Gestión de Suministros</small></div></div>'
function toast(t){$('toast').innerText=t;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',3500)}
function pop(t,h){$('ticketA4')?.remove();modal.innerHTML='<div class="between"><h2>'+esc(t)+'</h2>'+btn('','modal.close()','','x')+'</div><div id="error" class="danger"></div>'+h;modal.showModal();modal.scrollTop=0;icons()}
window.onunhandledrejection=e=>{let m=e.reason.message;if(modal.open){$('error').innerText=m;modal.scrollTop=0}else toast(m)}
async function refresh(a='read',data={}){
 let n=++revision,x=await api(a,data)
 if(n!==revision)return
 S=x;modal.close()

 view=JSON.parse(localStorage.getItem('vista'+S.me.id)||'{}')
 render()
}
const menus=['Inicio','Pedidos','Gestión de suministros','Compras consolidadas','Entregas','Incidencias','Biblioteca de suministros','Obras','Proveedores','Indicadores','Configuración','Historial de pedidos','Notificaciones','Confirmar recepción']
const glyphs=['layout-dashboard','clipboard-list','package','layers','truck','triangle-alert','book-open','building-2','contact','chart-column','settings','history','bell','package-check']
function go(p){verCerradas=false;buscaCaso='';obraDescarga='';ops.leave();page=p;query='';filters={};filter=-1;selected.clear();sortKey='';render()}
const localDay=t=>new Date(Date.parse(t)-10800000).toISOString().slice(0,10)
const diff=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000),rnd=n=>Math.round(n*1000)/1000
const state=o=>o.closed?o.lines.every(l=>l.state==='Cancelado')?'Cancelado':'Cerrado':['Con incidencia','Pendiente de aclaración','Entrega parcial','Despachado','Entrega programada','En gestión','En revisión','Reserva','Recibido'].find(s=>o.lines.some(l=>l.state===s))||'Entrega parcial'
const pill=s=>'<span class="pill" style="--c:'+(/Crítica|incidencia|Vencido/.test(s)?'#ce2945':/Normal|Cerrado|conforme/.test(s)?'#08845f':/Urgente|parcial|Recibido/.test(s)?'#b36006':/revisión|aclaración/.test(s)?'#7745ce':'#2060c9')+'">'+esc(s)+'</span>'
const metrics=['Pedidos nuevos','En gestión','Urgentes y críticos','Pedidos vencidos','Entregas para hoy','Entregas parciales','Por recibir','Cerrados del mes']
const match=(r,i)=>[r.state==='Recibido',/gestión|revisión|Reserva/.test(r.state),r.open&&r.priority!=='Normal',r.late>0,r.open&&r.due===S.today,r.open&&r.got>0&&r.left>0,r.transit>0,r.o.closed&&localDay(r.o.closed).startsWith(S.today.slice(0,7))&&state(r.o)==='Cerrado'][i]
function render(){
 let u=S.me,all=can(1)
 rows=S.orders.flatMap(o=>o.lines.map((l,i)=>{
 let due=l.promise||l.date||o.date,open=!o.closed&&!['Cancelado','Recibido conforme'].includes(l.state)
 return {...l,...ultimoRemito(l),o,i,key:o.n+'-'+i,ticket:o.ticket,site:o.site,name:o.name,stamp:o.stamp,priority:o.priority,date:l.date||o.date,due,open,late:open?Math.max(0,diff(S.today,due)):0,days:diff(o.closed?localDay(o.closed):S.today,localDay(o.stamp)),pending:open?rnd(l.qty-l.sent):0,transit:rnd(l.sent-l.got),left:open?rnd(l.qty-l.got):0,issue:l.issues.filter(x=>!x.solution).length}
 }))
 let nav=all?[0,1,2,3,4,5,6,7,8,...can(7)?[9]:[],10]:[0,1,4,13,11,6,10]
 let title=page===0&&can(2)?'Gestión de suministros':page===0?'Panel de control':!all&&page===1?'Mis pedidos':menus[page]
 let alerts=rows.filter(r=>r.open&&diff(r.due,S.today)<=S.config.days)
 let unread=S.notices.filter(n=>!n.seen).length
 root.innerHTML='<aside>'+brand+btn('Cerrar menú',"document.querySelector('aside').classList.remove('open')",'mobile','x')+nav.map(p=>(p===0?'<label>OPERACIÓN</label>':p===6?'<label>CATÁLOGOS</label>':p===9?'<label>ANÁLISIS Y SISTEMA</label>':'')+btn(!all&&p===1?'Mis pedidos':menus[p],'go('+p+')',p===page?'on':'',glyphs[p])).join('')+'<div style="flex:1"></div>'+btn('Reiniciar demo',"resetDemo()",'','log-out')+'</aside><main><header><div class="row">'+btn('',"document.querySelector('aside').classList.add('open')",'mobile','menu')+'<img src="./blue-steel.png" alt="" width="32" height="32"><b>Blue Steel S.A.</b><span class="muted desktop"> / &nbsp; '+menus[page]+'</span></div><div class="row"><span class="desktop muted">'+(S.demo?'Demostración &nbsp; · &nbsp; ':'')+dt(S.today)+'</span>'+btn(unread||'','go(12)','link','bell')+'<span class="avatar">'+esc(u.name.split(' ').map(s=>s[0]).join('').slice(0,2))+'</span><div class="desktop"><b>'+esc(u.name)+'</b><br><small>'+esc(u.role)+'</small></div></div></header><div class="pad"><div class="between"><div><h1>'+title+'</h1><p>'+(page===0?'Seguimiento de pedidos y entregas por obra':esc(u.role))+'</p></div><div class="row">'+(S.draft?btn('Borrador','start(S.draft)'):'')+(can(0)?btn('Nuevo pedido','start()','primary','plus'):'')+'</div></div><div id="body"></div></div></main>'
 if(can(2)&&[0,2].includes(page))ops.render()
 else if(page===0&&!all)obraHome()
 else if(!all&&[1,4,11,13].includes(page))$('body').innerHTML=obraCards(rows.filter(r=>page===1?r.o.by===u.id:page===4?r.open:page===13?r.transit:r.o.closed))
 else if(page===5)incidencias()
 else if([0,1,2,4,11,13].includes(page))grid()
 else if(page===3)consolidate()
 else if(page===9&&can(7))bi()
 else if(page===12)$('body').innerHTML='<div class="box inner">'+btn('Marcar como leídas',"refresh('seen')")+'<h3>Alertas de entrega</h3>'+alerts.map(r=>ticket(r.o)+' '+esc(r.desc)+' · '+dt(r.due)+'<br>').join('')+'<h3>Actividad</h3>'+S.notices.map(n=>'<hr>'+(n.seen?'Leída':'● Pendiente')+' · '+dt(n.stamp)+' '+ticket(S.orders.find(o=>o.ticket===n.ticket))+' '+esc(n.msg)).join('')+'</div>'
 else catalog();barraDemo()
 icons()
}
const ticket=o=>btn(o.ticket,'detail('+o.n+')','link')
const columns={ticket:'Ticket',site:'Obra',desc:'Suministro',qty:'Solicitado',sent:'Enviado',got:'Recibido',pending:'Por enviar',state:'Estado',priority:'Prioridad',date:'Requerida',promise:'Comprometida',buyer:'Responsable',vendor:'Proveedor',transit:'En tránsito',left:'Por cumplir',name:'Solicitante',stamp:'Carga',id:'Código',cat:'Categoría',unit:'Unidad',effective:'Recepción',po:'Orden de compra',type:'Tipo de entrega',transport:'Transporte',slip:'Remito',dispatch:'Fecha del remito',days:'Días',late:'Atraso',internal:'Nota interna',comment:'Comentario',issue:'Incidencias',note:'Observaciones'}
const statuses=['Recibido','En revisión','Pendiente de aclaración','En gestión','Reserva']
const count=rs=>new Set(rs.map(r=>r.ticket)).size
function ultimoRemito(r){
 const ev=r.events.filter(e=>(e.action==='Despacho'||e.envio)&&e.date).sort((a,b)=>b.date.localeCompare(a.date)||b.stamp.localeCompare(a.stamp))[0]
 return {dispatch:ev?.date||r.dispatch||'',slip:ev?.slip||r.slip||'',horaRemito:ev?.stamp||''}
}
function comparar(a,b){
 const x=a[sortKey],y=b[sortKey],empty=v=>v==null||v===''
 if(empty(x)||empty(y))return Number(empty(x))-Number(empty(y))
 const cmp=(l,r)=>String(l??'').localeCompare(String(r??''),'es',{numeric:true,sensitivity:'base'})
 let n=sortKey==='priority'?['Normal','Urgente','Crítica'].indexOf(x)-['Normal','Urgente','Crítica'].indexOf(y):typeof x==='number'&&typeof y==='number'?x-y:cmp(x,y)
 if(!n&&sortKey==='dispatch')n=cmp(a.horaRemito,b.horaRemito)||cmp(a.slip,b.slip)
 return dir*n
}
function cabecera(k,h){
 const arrow=(d,t)=>'<button type="button" style="min-height:34px;padding:5px 7px;border:none;font-size:16px" aria-label="'+esc(h+(d===1?' ascendente':' descendente'))+'" aria-pressed="'+(sortKey===k&&dir===d)+'" class="'+(sortKey===k&&dir===d?'primary':'')+'" onclick="ordenar(\''+k+'\','+d+')">'+t+'</button>'
 return btn(h,'elegirOrden('+arg(k)+')','link')+arrow(1,'↑')+arrow(-1,'↓')
}
function ordenar(k,d){
 sortKey=k;dir=d
 view.orden={k,d}
 localStorage.setItem('vista'+S.me.id,arg(view))
 paint()
}
function elegirOrden(k){ordenar(k,k===sortKey?-dir:['dispatch','stamp','effective','promise','date'].includes(k)?-1:1)}
function controlOrden(keys){
 let fechas=['dispatch','stamp','effective','promise','date'].includes(sortKey)
 let options=['','dispatch','slip',...keys.filter(k=>!['dispatch','slip'].includes(k))]
 $('orden').innerHTML='<b>Ordenar por</b><select aria-label="Ordenar por" onchange="elegirOrden(this.value)">'+options.map(k=>'<option value="'+k+'" '+(k===sortKey?'selected':'')+'>'+(!k?'Orden original':k==='dispatch'?'Fecha del remito':k==='slip'?'Número de remito':columns[k])+'</option>').join('')+'</select>'+(sortKey?btn(fechas?'Más reciente primero':'Descendente','ordenar(sortKey,-1)',dir===-1?'on':'')+btn(fechas?'Más antiguo primero':'Ascendente','ordenar(sortKey,1)',dir===1?'on':''):'')+btn('Últimos remitos',"ordenar('dispatch',-1)",'link')
}


function grid(){
 sortKey=view.orden?.k||"";dir=view.orden?.d===-1?-1:1
 let by=page===1||page===11||page===0&&view.by
 $('body').innerHTML=(page===0?'<div class="cards">'+metrics.map((m,i)=>'<button class="card '+(i===filter?'on':'')+'" onclick="filter=filter==='+i+'?-1:'+i+';grid()"><span class="icon" style="--c:'+['#2066ed','#734bd7','#ed8519','#e43750','#058ca6','#d88b12','#3665cb','#089966'][i]+'">'+ic(['inbox','loader','zap','alarm-clock','calendar-days','package-open','truck','circle-check'][i])+'</span><span>'+m+'<strong>'+count(rows.filter(r=>match(r,i)))+'</strong></span></button>').join('')+'</div>':'')+'<section class="box"><div class="inner"><div class="between"><h2>Seguimiento de pedidos</h2><div class="row">'+(page===0?btn('Por suministro','view.by=false;grid()',by?'':'on','package')+btn('Por ticket','view.by=true;grid()',by?'on':'','files'):'')+'</div></div><br><div class="row"><input placeholder="Buscar ticket, obra o material…" style="flex:1;min-width:180px" value="'+esc(query)+'" oninput="query=this.value;paint()">'+btn('Filtros'+(Object.keys(filters).length?' · '+Object.keys(filters).length:''),'configure(true)','','list-filter')+btn('Columnas','configure(false)','','columns-3')+btn('Excel','xlsx()','','download')+(can(2)&&!by?btn('Editar selección','bulk()','','square-pen'):'')+'</div><div class="row" id="orden" style="margin-top:12px"></div></div><div id="results"></div></section>'
 if(page===1&&can(1))barraObra()
 paint();icons()
}
function paint(){
 let by=page===1||page===11||page===0&&view.by
 let keys=Object.keys(columns).filter(k=>k!=='internal'||can(2))
 let cols=by?['ticket','site','name','stamp','date','priority','state','desc']:keys.filter(k=>!view.hide?.includes(k))
 if(by&&!cols.includes(sortKey)&&!['slip','dispatch'].includes(sortKey))sortKey=''
 controlOrden(by?cols:keys)
 if(["slip","dispatch"].includes(sortKey))cols=["ticket","dispatch","slip",...cols.filter(k=>!["ticket","dispatch","slip"].includes(k))]
 let data=rows.filter(r=>(page!==4||r.open)&&(page!==13||r.transit)&&(page!==11||r.o.closed)&&(page!==5||r.issues.length)&&(filter<0||match(r,filter))&&keys.map(k=>r[k]).join(' ').toLowerCase().includes(query.toLowerCase())&&Object.entries(filters).every(([k,v])=>(String(r[k]??'')+' '+(['stamp','dispatch','effective','date','promise'].includes(k)?dt(r[k]):'')).toLowerCase().includes(v.toLowerCase())))
 if(by)data=[...new Set(data.map(r=>r.o))].map(o=>({...o,...ultimoRemito(data.filter(r=>r.o===o).sort((a,b)=>b.dispatch.localeCompare(a.dispatch)||b.horaRemito.localeCompare(a.horaRemito))[0]),state:state(o),desc:o.lines.map(l=>l.desc).join(' · '),o,late:rows.some(r=>r.o===o&&r.late)}))
 if(sortKey){
 data.sort(comparar)
 const msg=data.length<2?'Se necesitan al menos dos registros para comparar.':data.every(r=>comparar(r,data[0])===0)?'Todos los valores de esta columna coinciden.':''
 if(msg)$('orden').insertAdjacentHTML('beforeend','<small role="status">'+msg+'</small>')
 }
 if(query||filter>=0||Object.keys(filters).length)$('orden').insertAdjacentHTML('beforeend',btn('Quitar filtros','limpiarFiltros()','link'))
 shown=data
 let headers=cols.map(k=>columns[k]),format=(r,k)=>['stamp','date','promise','dispatch','effective'].includes(k)?dt(r[k]):r[k]??''
 exportData=[headers,...data.map(r=>cols.map(k=>format(r,k)))]
 let desplazamiento=$('results').querySelector('.scroll')?.scrollLeft||0
 $('results').innerHTML=table([...(by?[]:['<input type="checkbox" onchange="shown.forEach(r=>this.checked?selected.add(r.key):selected.delete(r.key));paint()">']),...(page===5?['Incidencia']:[]),...headers.map((h,i)=>cabecera(cols[i],h))],data.map(r=>[...by?[]:['<input type="checkbox" '+(selected.has(r.key)?'checked':'')+' onchange="this.checked?selected.add(\''+r.key+'\'):selected.delete(\''+r.key+'\')">'],...(page===5?[r.issue?(can(2)?btn('Cerrar incidencia','movement('+arg(r.key)+',"Resolver")','primary'):'Abierta'):'Resuelta']:[]),...cols.map(k=>{
 let v=format(r,k)
 if(k==='ticket')return ticket(r.o)
 if(k==='state'||k==='priority')return pill(v)+(k==='state'&&r.late?' '+pill('Vencido'):'')
 if(!by&&r.open&&(k==='promise'?can(3):can(2)&&['buyer','vendor','transport','type','po','internal','comment'].includes(k)))return '<input placeholder="—" list="'+k+'List" type="'+(k==='promise'?'date':'text')+'" value="'+esc(r[k])+'" onchange="inline(\''+r.key+'\',\''+k+'\',this.value)">'
 return esc(v)+(k==='qty'?' '+esc(r.unit):'')
 })]))+'<div class="inner muted">'+data.length+' registros · Abrí el ticket para ver movimientos y acciones.</div><datalist id="vendorList">'+opts(S.vendors.map(x=>x.id))+'</datalist>'
 $('results').querySelector('.scroll').scrollLeft=['dispatch','slip'].includes(sortKey)?0:desplazamiento
 document.querySelectorAll('#results th').forEach((th,i)=>{const k=cols[i-(by?0:1)];if(k)th.setAttribute('aria-sort',k!==sortKey?'none':dir===1?'ascending':'descending')})
 if(view.freeze!==false)document.querySelectorAll('#results tr').forEach(tr=>Object.assign(tr.children[by?0:1].style,{position:'sticky',left:0,zIndex:tr.parentElement.tagName==='THEAD'?4:1}))
}
function limpiarFiltros(){query='';filter=-1;filters={};grid()}
function configure(f){
 pop(f?'Filtros combinados':'Vista personal', '<div class="fields">'+Object.entries(columns).filter(([k])=>k!=='internal'||can(2)).map(([k,t])=>f?field('c'+k,t,filters[k]):'<label><span><input style="width:auto" id="c'+k+'" type="checkbox" '+(!view.hide?.includes(k)?'checked':'')+'> '+t+'</span></label>').join('')+'</div>'+(f?btn('Limpiar','filters={};modal.close();grid()'):'<input id="freeze" type="checkbox" '+(view.freeze!==false?'checked':'')+'> Fijar ticket ')+btn('Aplicar','applyView('+f+')','primary'))
}
function applyView(f){
 let keys=Object.keys(columns)
 if(f)filters=Object.fromEntries(keys.filter(k=>val('c'+k)).map(k=>[k,val('c'+k)]))
 else{view.hide=keys.filter(k=>k!=='ticket'&&!$('c'+k)?.checked);view.freeze=$('freeze').checked;localStorage.setItem('vista'+S.me.id,arg(view))}
 modal.close();grid()
}

async function upload(){return undefined}
function download(blob,name){let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
async function fetchFile(id){let f=await api('download',{id});download(new Blob([Uint8Array.from(atob(f.data),x=>x.charCodeAt(0))]),f.name)}
const file=f=>f?btn(f.name,'fetchFile('+arg(f.id)+')','link','paperclip'):''
function start(d){
 if(!S.sites.length)return toast('Primero cargá una obra en Obras.')
 draft=structuredClone(d||{token:Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join(''),lines:[]});step1()
}
function step1(){
 let d=draft
 pop('Nuevo pedido · 1 de 3','<p>'+esc(S.me.name)+' · El número y la hora se asignan al enviar.</p><div class="fields">'+field('site','Obra',d.site,S.sites.map(s=>s.id),'onchange="siteInfo()"')+'<div id="address"></div><div id="sectors"></div>'+field('date','Fecha requerida',d.date,'date')+field('priority','Prioridad',d.priority,['Normal','Urgente','Crítica'])+field('reason','Justificación de urgencia',d.reason)+field('note','Observaciones',d.note)+field('doc','Documentación','','file')+'</div>'+file(d.file)+btn('Guardar borrador','general(true)')+btn('Elegir suministros','general(false)','primary','arrow-right'));siteInfo();let priority=$('priority');priority.onchange=()=>$('reason').parentElement.style.display=priority.value==='Normal'?'none':'grid';priority.onchange()
}
function siteInfo(){let s=S.sites.find(x=>x.id===val('site'));$('address').innerText='Entrega · '+s.address;$('sectors').innerHTML=field('sector','Sector',draft.sector,s.sectors?.split(',').map(x=>x.trim())||['General'])}
async function general(save){
 Object.assign(draft,values('site sector date priority reason note'),{file:await upload('doc',draft.file)})
 if(save)return saveDraft()
 if(!draft.date||draft.priority!=='Normal'&&!draft.reason)throw Error('Indicá la fecha y justificá las urgencias.')
 cart()
}
const saveDraft=()=>refresh('draft',{order:draft})
function linesTable(d,edit=false){
 return table(['Suministro','Cantidad','Fecha','Notas',''],d.lines.map((l,i)=>[esc(l.id||'A revisar')+'<br>'+esc(l.desc),esc(l.qty)+' '+esc(l.unit),dt(l.date||d.date),(l.note?.startsWith('Aclarar ·')?'<strong class="infoOp">'+esc(l.note)+'</strong>':esc(l.note))+file(l.file),edit?btn('','cart('+i+')','link','pencil')+btn('','draft.lines.splice('+i+',1);cart()','link','trash-2'):'']))
}
let choices,manual
function cart(i=-1,exception=false){
 editing=i;let l=draft.lines[i]||{};manual=exception||(i>=0&&!l.id)
 let recent=[...new Set(rows.map(r=>r.id).filter(id=>S.items.some(m=>m.active&&m.id===id)))].slice(0,4)
 pop('Suministros · 2 de 3',(i<0?pedidoExcel.controles():'')+linesTable(draft,true)+'<hr>'+btn(manual?'Volver a biblioteca':'Suministro no encontrado','cart(-1,'+!manual+')','link')+(manual?'<div class="fields">'+field('desc','Descripción para revisión',l.desc)+field('unit','Unidad',l.unit)+'</div>':'<p>Recientes '+recent.map(id=>btn(id,'choose('+arg(id)+')','link')).join('')+'</p><input id="search" placeholder="Código o descripción" oninput="cascade()" style="width:100%"><div class="fields" id="cascade"></div>')+'<div class="fields">'+field('qty','Cantidad',l.qty,'number','min="0.001" step="0.001"')+field('lineDate','Otra fecha requerida',l.date,'date')+field('lineNote','Observaciones',l.note)+field('attachment','Foto o archivo','','file')+'</div>'+btn(i<0?'Agregar al pedido':'Aplicar edición','addLine()','on','plus')+'<hr><div class="row">'+btn('Atrás','step1()')+btn('Guardar borrador','saveDraft()')+btn('Revisar pedido','review()','primary')+'</div>')
 if(!manual)l.id?choose(l.id):cascade()
}
function choose(id){$('search').value=id;cascade();$('chosen').value=id;unitInfo()}
function cascade(level=0){
 let source=S.items.filter(m=>m.active&&[m.id,m.desc,m.product,m.cat,m.sub,m.attrs].join(' ').toLowerCase().includes(val('search').toLowerCase()))
 let html='',j=0
 function narrow(t,fn){
 let k='opt'+j,options=[...new Set(source.map(fn).filter(Boolean))],v=j<level?val(k):''
 j++;if(!options.length)return
 html+=field(k,t,v,['',...options],'onchange="cascade('+j+')"')
 if(v)source=source.filter(m=>fn(m)===v)
 }
 narrow('Categoría',m=>m.cat);narrow('Producto',m=>m.product)
 const attrs=m=>Object.fromEntries((m.attrs||'').split(';').map(x=>x.trim().split('=')))
 if(val('search')||source.length<40||source.every(m=>m.cat===source[0].cat))for(let key of new Set(source.flatMap(m=>Object.keys(attrs(m)).filter(Boolean))))narrow(esc(key),m=>attrs(m)[key])
 $('cascade').innerHTML=html+'<label class="wide">Variante<select id="chosen" onchange="unitInfo()">'+source.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.id+' · '+m.desc)+'</option>').join('')+'</select></label><div id="unitInfo"></div>';unitInfo()
}
function unitInfo(){let m=S.items.find(x=>x.id===val('chosen'));$('unitInfo').innerHTML=m?'Unidad · '+esc(m.unit)+' · '+esc(m.sub)+file(m.image)+file(m.sheet):'Sin coincidencias'}
async function addLine(){
 let m=manual?values('desc unit'):S.items.find(x=>x.id===val('chosen'))
 if(!m?.desc||!m.unit||!(+val('qty')>0))throw Error('Elegí el material e ingresá una cantidad positiva.')
 let l={...m,qty:+val('qty'),note:val('lineNote'),date:val('lineDate'),file:await upload('attachment',draft.lines[editing]?.file)}
 draft.lines[editing<0?draft.lines.length:editing]=l;cart()
}
function summary(o){return '<h3>'+esc(o.site)+' · '+esc(o.sector)+'</h3><p>'+esc(o.address)+' · '+esc(o.name||S.me.name)+'</p>'+pill(o.priority)+' '+esc(o.reason)+'<h3>Fecha requerida · '+dt(o.date)+'</h3><p>'+esc(o.note)+'</p>'+file(o.file)}
function review(){if(!draft.lines.length)return $('error').innerText='Agregá al menos un suministro.'
 pop('Revisión · 3 de 3',summary({...draft,address:S.sites.find(s=>s.id===draft.site).address})+linesTable(draft)+'<hr><div class="row">'+btn('Editar','cart()')+btn('Guardar borrador','saveDraft()')+btn('Confirmar y enviar','sendOrder(this)','primary','send')+'</div>')}
async function sendOrder(el){el.disabled=true;try{let x=await api('submit',{order:draft});await refresh();detail(S.orders.find(o=>o.ticket===x.ticket).n)}finally{el.disabled=false}}
function repeat(n){let o=S.orders.find(o=>o.n===n);start({token:Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join(''),site:o.site,sector:o.sector,lines:o.lines.map(l=>({id:l.id,qty:l.qty,desc:l.desc,unit:l.unit,...S.items.find(m=>m.id===l.id)}))})}
function detail(n){
 let o=S.orders.find(o=>o.n===n)
 pop(o.ticket,'<p>BLUE STEEL S.A. · SOLICITUD DE SUMINISTROS</p><div class="between">'+pill(state(o))+salto(o)+btn('Imprimir','print()','','printer')+btn('Repetir pedido','repeat('+n+')','','copy')+'</div><div class="row pdfBtns">'+btn('Descargar PDF','enviarPDF(false,this)','primary','download')+btn('Compartir por WhatsApp','enviarPDF(true,this)','waTicket','share-2')+'</div><p id="pdfAviso" role="status">Elegí WhatsApp en el menú de compartir y seleccioná el contacto.</p><h3>Solicitud · '+dt(o.stamp)+'</h3>'+summary(o)+'<p>Estado general · '+esc(ops.general(o))+'</p>'+rows.filter(r=>r.o===o).map(r=>{
 const action=t=>btn(t==='Resolver'?'Cerrar incidencia':t,'movement('+arg(r.key)+','+arg(t)+')',t==='Recepción'?'primary':'')
 return '<hr><h3>'+esc(r.id||'Sin código')+' · '+esc(r.desc)+'</h3>'+ops.badge(ops.estado(r))+' '+esc(r.note)+file(r.file)+'<p>Requerida '+dt(r.date)+' · Comprometida '+dt(r.promise)+' · Recibida '+dt(r.effective)+'</p>'+table(['Unidad','Pedido','Enviado','Recibido','Por enviar','En tránsito','Pendiente'],[[esc(r.unit),r.qty,r.sent,r.got,r.pending,r.transit,r.left]])+'<p>'+esc([r.buyer,r.vendor,r.po,r.comment].filter(Boolean).join(' · '))+'</p><div class="row">'+(!o.closed&&r.state!=='Cancelado'?((can(2)||can(3)?action('Gestión'):'')+(can(4)&&r.pending?action('Despacho'):'')+(can(5)&&r.transit?action('Recepción'):'')+(can(5)&&r.got?action('Devolución'):'')+(can(2)&&r.issue?action('Resolver'):'')+action('Comentario')+(can(2)&&!r.sent&&!r.issue?action('Cancelar'):'')+(can(9)&&r.left&&!r.transit&&!r.issue?action('Cierre excepcional'):'')):'')+'</div>'+r.events.map(e=>'<p>'+dt(e.stamp)+' · '+esc(e.actor)+' · <b>'+esc(e.action)+'</b> '+esc(Object.entries(e).filter(([k,v])=>!['action','stamp','actor','file','photo','before','after','op'].includes(k)&&v!=='').map(([k,v])=>(labels[k]||k)+' '+(['promise','date','when'].includes(k)?dt(v):v)).join(' · '))+file(e.file)+file(e.photo)+'</p>').join('')
 }).join(''))
 imprimirTicket(o)
}
const labels={...columns,saldoCancelado:'Saldo cancelado',compra:'Compra',prevista:'Prevista',envio:'Envío',plannedSlip:"Remito previsto",qty:'Cantidad',date:'Fecha',when:'Fecha',rejected:'Rechazado',condition:'Resultado',receiver:'Recibe',status:'Estado'}
function modoDespacho(){
 const plan=val('modo')==='Programar entrega'
 const salida=$('date')
 if(salida.value>S.today){
 $('promise').value=salida.value
 salida.value=S.today
 $('modo').value='Programar entrega'
 return modoDespacho()
 }
 salida.parentElement.style.display=plan?'none':'grid'
 $('ayudaSalida').innerText=plan?'Se guarda la fecha de entrega sin descontar del saldo. Cuando salga el material, volvé a Despacho y registrá la salida.':'Registrá la salida real. La entrega a obra puede ser en una fecha futura.'
 $('slip').parentElement.firstChild.textContent=plan?'Remito previsto (opcional)':'Remito de salida'
 $('error').innerText=''
}
function movement(key,a){
 let r=rows.find(x=>x.key===key);active=r
 let h=''
 if(a==='Gestión')h=(can(2)?(!r.sent&&!r.issue?field('state','Estado',r.state,['',...statuses]):'')+['buyer','vendor','po','type','transport','internal','comment'].map(k=>field(k,columns[k],r[k],'text',k==='vendor'?'list="vendorList"':'')).join(''):'')+(can(3)?field('promise','Fecha comprometida',r.promise,'date'):'')
 if(a==='Despacho')h=(can(3)?field('modo','Operación','Registrar salida',['Registrar salida','Programar entrega'],'onchange="modoDespacho()"'):'')+'<div class="wide muted" id="ayudaSalida"></div>'+field('qty','Cantidad · saldo '+r.pending+' '+esc(r.unit),r.plannedQty||r.pending,'number','min="0.001" step="0.001" max="'+r.pending+'"')+field('vendor','Proveedor',r.vendor,'text','list="vendorList"')+field('slip','Remito de salida',r.plannedSlip)+field('date','Fecha real de salida',S.today,'date','onchange="modoDespacho()"')+(can(3)?field('promise','Entrega a obra (fecha prevista)',r.promise>=S.today?r.promise:'','date'):'')
 if(a==='Recepción')h=field('qty','Cantidad conforme',r.transit,'number')+field('rejected','Rechazada o faltante',0,'number')+field('receiver','Recibe',S.me.name)+field('when','Fecha y hora',new Date(Date.now()-10800000).toISOString().slice(0,16),'datetime-local')+field('condition','Estado del material','',['Recibido conforme','Recibido parcialmente','Material incorrecto','Material deteriorado','Faltante de cantidades','Entrega rechazada'])+field('photo','Foto de materiales','','file')
 if(a==='Resolver'){
 const faltan=rnd(r.qty-r.got)
 h='<div><b>'+r.issue+' incidencia(s) abierta(s)</b>'+r.issues.filter(i=>!i.solution).map(i=>'<p>'+esc(i.note||i.condition||'Sin detalle')+'</p>').join('')+'<p>Recibido · '+r.got+' de '+r.qty+' '+esc(r.unit)+'</p>'+
 (!faltan?'Al resolver, el suministro queda completo.':r.transit?'Quedan '+r.transit+' en tránsito. Obra debe registrar la recepción o el rechazo antes de cerrar el suministro.':(r.sent&&!can(9)&&!S.demoCierre)?'La incidencia se cierra y quedan '+faltan+' pendientes. Para cancelar el saldo se requiere permiso de cierre excepcional.':'<label><input type="checkbox" id="cancelarSaldo"> Cancelar también el saldo de '+faltan+' '+esc(r.unit)+' sin reposición</label><p>Dejá la casilla sin marcar para mantener la reposición pendiente.</p>')+
 '<p>El ticket se cierra cuando todos los suministros estén resueltos.</p></div>'
 }
 if(a==='Devolución')h=field('qty','Cantidad devuelta','','number')
 pop(a+' · '+r.desc,'<p>'+r.ticket+' · '+esc(r.site)+' · '+esc(r.unit)+'</p><div class="fields">'+h+field('note',a==='Resolver'?'Solución y motivo del cierre (obligatorio)':'Observaciones / motivo')+field('proof','Remito o respaldo','','file')+'</div>'+btn('Volver','detail('+r.o.n+')')+btn(a==='Resolver'?'Cerrar incidencia':'Registrar','commit('+arg(a)+')','primary'))
 if(a==='Despacho'&&can(3))modoDespacho()
}
async function commit(action){
 const button=modal.querySelector('button.primary')
 if(button?.disabled)return
 if(button)button.disabled=true
 try{await guardarMovimiento(action)}
 catch(e){$('error').innerText=e.message;modal.scrollTop=0}
 finally{if(button)button.disabled=false}
}
async function guardarMovimiento(action){
 let r=active,b={action}
 if(action==='Resolver'){if(!val('note'))throw Error('Indicá cómo se resolvió la incidencia.');b.cancelarSaldo=!!$('cancelarSaldo')?.checked}
 for(let k of 'qty vendor slip date rejected receiver when condition state buyer po type transport internal comment promise note'.split(' '))if($(k)&&(!['promise','state'].includes(k)||val(k)&&val(k)!==r[k]))b[k]=['qty','rejected'].includes(k)?Number(val(k)):val(k)
 if(action==='Despacho'){
 const plan=val('modo')==='Programar entrega'
 if(!(b.qty>0)||rnd(b.qty)!==b.qty)throw Error('Ingresá una cantidad positiva con hasta tres decimales.')
 if(b.qty>r.pending)throw Error('Quedan '+r.pending+' por enviar ('+r.unit+'). Revisá la cantidad.')
 if(!b.vendor)throw Error('Ingresá el proveedor.')
 if(plan){
 b.action='Programar entrega';b.promise=val('promise');delete b.date
 if(!b.promise||b.promise<S.today)throw Error('Elegí hoy o una fecha futura para la entrega a obra.')
 }else{
 if(!b.slip)throw Error('Ingresá el número de remito de la salida.')
 if(!b.date||b.date>S.today)throw Error('Indicá una salida de hoy o anterior. Usá Entrega a obra para la fecha futura.')
 if(b.promise&&b.promise<b.date)throw Error('La entrega prevista no puede ser anterior a la salida.')
 }
 }
 b.file=await upload('proof');b.photo=await upload('photo')
 await update([r],b);detail(r.o.n);if(action==='Resolver')toast(S.orders.find(o=>o.n===r.o.n).closed?'Incidencia resuelta y ticket cerrado':'Incidencia resuelta. El ticket tiene otros pendientes.')
}
async function update(rs,b){
 let groups=Object.values(rs.reduce((m,r)=>{(m[r.o.n]??=[]).push(r);return m},{})).map(g=>({n:g[0].o.n,v:g[0].o.v,indices:g.map(r=>r.i)}))
 await refresh('change',{...b,rows:groups});selected.clear();toast('Cambios guardados')
}
function inline(key,k,v){return update(rows.filter(r=>r.key===key),{action:'Gestión',[k]:v})}
function bulk(){let rs=shown.filter(r=>selected.has(r.key)&&r.open);if(!rs.length)return toast('Seleccioná renglones abiertos')
 pop('Actualizar '+rs.length+' renglones','<div class="fields">'+field('state','Estado','',['',...statuses])+field('buyer','Responsable')+field('vendor','Proveedor')+'</div>'+btn('Guardar','bulkSave()','primary'))}
function bulkSave(){return update(shown.filter(r=>selected.has(r.key)&&r.open),{action:'Gestión',...Object.fromEntries(Object.entries(values('state buyer vendor')).filter(x=>x[1]))})}

const schemas={item:{id:'Código',cat:'Categoría',sub:'Subcategoría',product:'Producto',desc:'Descripción',unit:'Unidad',attrs:'Atributos'},site:{id:'Obra',jefe:'Jefe de obra',address:'Dirección',sectors:'Sectores separados por coma'},vendor:{id:'Proveedor',contact:'Contacto',email:'Correo',phone:'Teléfono'},user:{id:'Usuario',name:'Nombre',role:'Perfil'}}
let kind,records,imported,mapped
function catalog(){
 kind=({6:'item',7:'site',8:'vendor',10:'user'})[page]
 let manage=can(kind==='item'?6:kind==='vendor'?2:8)
 if(kind==='user'&&!manage){$('body').innerHTML='<div class="box inner">'+esc(S.me.role)+'<p>'+S.permissions.map(i=>S.rights[i]).join(' · ')+'</p></div>';return}
 records=S[kind+'s']
 let schema=schemas[kind],keys=Object.keys(schema)
 $('body').innerHTML='<section class="box"><div class="inner row"><input placeholder="Buscar…" id="find" oninput="catalogRows()">'+(manage?btn('Agregar','editRecord()','primary','plus'):'')+(manage&&kind==='item'?btn('Importar Excel o CSV',"$('importFile').click()",'','upload')+'<input type=file hidden id="importFile" accept=".xlsx,.csv" onchange="readBook(this.files[0])">':'')+btn('Excel','xlsx()','','download')+'</div><div id="catalogTable"></div></section>'+(kind==='user'?'<div class="box inner"><h2>Permisos por perfil</h2>'+S.roles.map((r,i)=>btn(r.id,'roleEdit('+i+')')).join('')+'<hr>'+field('days','Alerta anticipada en días ',S.config.days,'number')+btn('Aplicar',"save('config',[{...S.config,days:+val('days')}])")+btn('Auditoría','auditLog()')+'</div>':'')
 window.catalogRows=()=>{
 let data=records.filter(r=>Jstr(r).toLowerCase().includes(val('find').toLowerCase()))
 let headers=[...Object.values(schema),...['item','user'].includes(kind)?['Estado']:[]]
 exportData=[headers,...data.map(r=>[...keys.map(k=>r[k]||''),...['item','user'].includes(kind)?[r.active?'Activo':'Inactivo']:[]])]
 $('catalogTable').innerHTML=table([...headers,''],data.map((r,i)=>[...exportData[i+1].map(esc),file(r.image)+file(r.sheet)+(manage?btn('Editar','editRecord('+records.indexOf(r)+')','link'):'')]))
 };catalogRows()
}
const Jstr=JSON.stringify
function editRecord(i=-1){
 let r=records[i]||{}
 pop(i<0?'Nuevo registro':'Editar registro','<div class="fields">'+Object.entries(schemas[kind]).map(([k,t])=>field('rec'+k,t,r[k],k==='role'?S.roles.map(x=>x.id):'text',i>=0&&k==='id'?'disabled':'')).join('')+(['item','user'].includes(kind)?field('enabled','Estado',r.active===false?'Inactivo':'Activo',['Activo','Inactivo']):'')+(kind==='item'?'<p class="wide">Atributos según categoría, por ejemplo Diámetro=12 mm;Longitud=12 m</p>'+field('image','Fotografía','','file')+field('sheet','Ficha técnica','','file'):'')+(kind==='user'?field('password','Contraseña (10 caracteres mínimo)','','password')+'<div class="wide">Obras asignadas '+S.sites.map((s,j)=>'<label><span><input type=checkbox style="width:auto" id="s'+j+'" '+(r.sites?.includes(s.id)?'checked':'')+'>'+esc(s.id)+'</span></label>').join('')+'</div>':'')+'</div>'+btn('Guardar','recordSave('+i+')','primary'))
}
const save=(kind,rows)=>refresh('save',{kind,rows})
async function recordSave(i){
 let r={...records[i]};for(let k of Object.keys(schemas[kind]))r[k]=val('rec'+k)
 if($('enabled'))r.active=val('enabled')==='Activo'
 if(kind==='user'){r.password=val('password');r.sites=S.sites.filter((s,j)=>$('s'+j).checked).map(s=>s.id)}
 if(kind==='item'){
 if(records.some(x=>x.id!==r.id&&x.desc.toLowerCase()===r.desc.toLowerCase())&&!confirm('Descripción duplicada. ¿Continuar?'))return
 r.image=await upload('image',r.image);r.sheet=await upload('sheet',r.sheet)
 }
 await save(kind,[r])
}
function roleEdit(i){let r=S.roles[i];pop(r.id,S.rights.map((t,j)=>'<p><input type="checkbox" id="p'+j+'" '+(r.rights.includes(j)?'checked':'')+'> '+t+'</p>').join('')+btn('Guardar','roleSave('+i+')','primary'))}
function roleSave(i){save('role',[{...S.roles[i],rights:S.rights.map((_,j)=>j).filter(j=>$('p'+j).checked)}])}
async function auditLog(){let logs=await api('audit');pop('Últimos 300 cambios',logs.map(l=>'<details><summary>'+dt(l.stamp)+' · '+esc(l.actor+' · '+l.action+' · '+l.ref)+'</summary><pre>'+esc(arg({antes:l.old,después:l.new},null,2))+'</pre></details>').join(''))}
async function lib(src){if($(src))return;await new Promise((ok,no)=>{let s=document.createElement('script');s.id=src;s.src='./'+src+'.js';s.onload=ok;s.onerror=no;document.head.append(s)})}
async function xlsx(data=exportData){
 await lib('excel');let w=new ExcelJS.Workbook(),sheet=w.addWorksheet('Blue Steel');sheet.addRows(data);sheet.columns.forEach(c=>c.width=24);sheet.getRow(1).font={bold:true};sheet.views=[{state:'frozen',ySplit:1}];download(new Blob([await w.xlsx.writeBuffer()]),'Blue Steel.xlsx')
}
const mapping={...schemas.item,active:'Estado'}
async function readBook(f){
 if(!f)return
 if(/csv$/i.test(f.name)){await lib('csv');let result=Papa.parse(await f.text(),{skipEmptyLines:true});if(result.errors.length)throw Error(result.errors[0].message);imported=result.data}
 else{await lib('excel');let w=new ExcelJS.Workbook();await w.xlsx.load(await f.arrayBuffer());imported=[];w.worksheets[0].eachRow(row=>imported.push(Array.from({length:row.cellCount},(_,i)=>row.getCell(i+1).text)))}
 let headers=imported[0]
 pop('Correspondencia de columnas','<p>Los campos sin asignar se incorporan como atributos. Si falta producto se usa la descripción.</p><div class="fields">'+Object.entries(mapping).map(([k,t])=>field('map'+k,t,headers.find(h=>h.toLowerCase().includes(t.toLowerCase())),['',...headers])).join('')+'</div>'+btn('Vista previa','preview()')+'<div id="previewRows"></div>')
}
function preview(){
 let ids=new Set(S.items.map(m=>m.id.toLowerCase())),desc=new Set(S.items.map(m=>m.desc.toLowerCase())),headers=imported[0],map=Object.keys(mapping).map(k=>[k,headers.indexOf(val('map'+k))])
 mapped=[];let result=imported.slice(1).map((row,i)=>{
 let m=Object.fromEntries(map.map(([k,j])=>[k,String(row[j]??'').trim()]))
 m.active=!/inactivo|desactivado|^no$/i.test(m.active);m.product||=m.desc
 m.attrs=[m.attrs,...headers.map((h,j)=>!map.some(pair=>pair[1]===j)&&row[j]?h+'='+row[j]:'')].filter(Boolean).join(';')
 let err=!m.id||!m.cat||!m.desc||!m.unit?'Faltan datos':ids.has(m.id.toLowerCase())?'Código repetido':desc.has(m.desc.toLowerCase())?'Descripción repetida':''
 if(!err){mapped.push(m);ids.add(m.id.toLowerCase());desc.add(m.desc.toLowerCase())}
 return [i+2,esc(m.id),esc(m.desc),esc(m.unit),err||'Listo']
 })
 $('previewRows').innerHTML=table(['Fila','Código','Descripción','Unidad','Resultado'],result)+(mapped.length?btn('Importar '+mapped.length+' válidos',"save('item',mapped)",'primary'):'')
}
function consolidate(){
 let sites=S.sites.map(s=>s.id),groups=Object.values(Object.groupBy(rows.filter(r=>r.pending&&r.id),r=>arg([r.id,r.unit])))
 exportData=[['Código','Suministro','Unidad',...sites,'Total pendiente','Origen'],...groups.map(g=>[g[0].id,g[0].desc,g[0].unit,...sites.map(s=>rnd(g.reduce((n,r)=>n+(r.site===s?r.pending:0),0))),rnd(g.reduce((n,r)=>n+r.pending,0)),g.map(r=>r.ticket+' · '+r.site).join(', ')])]
 let html=table(exportData[0].map(esc),exportData.slice(1).map((r,i)=>[...r.slice(0,-1).map(esc),groups[i].map(x=>ticket(x.o)).join(' ')]))
 $('body').innerHTML='<div class="box inner"><h2>Necesidades por obra</h2><p>Saldo por enviar con igual código y unidad. Se excluyen solicitudes sin código.</p>'+btn('Solicitud de cotización','quote()','primary')+btn('Excel','xlsx()')+html+'</div>'
}
function quote(){let data=exportData.slice(1).map(r=>[...r.slice(0,3),r.at(-2),'']);pop('Blue Steel S.A. · Solicitud de cotización','<p>'+dt(S.today)+' · Indicar precio unitario, plazo y condiciones de entrega.</p>'+table(['Código','Descripción','Unidad','Cantidad','Precio'],data.map(r=>r.map(esc)))+btn('PDF','print()')+btn('Excel','quoteExcel()'));window.quoteExcel=()=>xlsx([['Código','Descripción','Unidad','Cantidad','Precio'],...data])}
let jefes=[],criterioJefe='urg',porcentajeJefe=false
const decJefe=n=>n.toLocaleString('es-AR',{minimumFractionDigits:1,maximumFractionDigits:1})
const diasJefe=n=>decJefe(n)+' días'
function agruparJefes(data){
 const grupos=new Map()
 for(const r of data){
 const o=r.o
 if(o.by==='compras'||S.users?.some(u=>u.id===o.by&&u.role!=='Encargado de obra'))continue
 const nombre=o.name||'Sin nombre'
 const key=['obra','demo'].includes(o.by)?nombre:o.by||nombre
 if(!grupos.has(key))grupos.set(key,{nombre,pedidos:new Map()})
 const tickets=grupos.get(key).pedidos
 const fecha=r.date||o.date
 if(!tickets.has(o.n)||tickets.get(o.n).fecha>fecha)tickets.set(o.n,{o,fecha,dias:diff(fecha,localDay(o.stamp))})
 }
 return [...grupos.values()].map(({nombre,pedidos},i)=>{
 const lista=[...pedidos.values()].sort((a,b)=>a.dias-b.dias)
 const total=lista.length,urg=lista.filter(t=>t.o.priority==='Urgente').length,crit=lista.filter(t=>t.o.priority==='Crítica').length
 const promedio=lista.reduce((s,t)=>s+t.dias,0)/total
 const mediana=(lista[Math.floor((total-1)/2)].dias+lista[Math.floor(total/2)].dias)/2
 return {nombre,i,lista,total,urg,crit,ambos:urg+crit,promedio,mediana,obras:[...new Set(lista.map(t=>t.o.site))].join(', ')}
 })
}
function verJefe(i,solo=false){
 const g=jefes[i]
 const lista=g.lista.filter(t=>!solo||prioridadJefe(t.o))
 pop(g.nombre+' · '+lista.length+' pedidos','<p>'+esc(g.obras)+'</p><p>'+g.urg+' urgentes · '+g.crit+' críticos · Promedio general de '+diasJefe(g.promedio)+' · Mediana de '+diasJefe(g.mediana)+'</p>'+table(['Ticket','Obra','Prioridad','Carga','Requerida','Días'],lista.map(({o,fecha,dias})=>[ticket(o),esc(o.site),pill(o.priority),dt(localDay(o.stamp)),dt(fecha),dias]))+'<p>Los días negativos indican que la fecha requerida era anterior a la carga.</p>')
}
function prioridadJefe(o){return criterioJefe==='urg'?o.priority==='Urgente':criterioJefe==='crit'?o.priority==='Crítica':o.priority!=='Normal'}
function pintarJefes(){
 const panel=$('jefes')
 if(!panel)return
 if(!jefes.length){panel.innerHTML='<div class="box inner">Sin solicitudes de obra para estos filtros.</div>';return}
 const total=jefes.reduce((s,g)=>s+g.total,0),lista=jefes.flatMap(g=>g.lista)
 const cuantos=lista.filter(t=>prioridadJefe(t.o)).length
 const valor=g=>g[criterioJefe]/(porcentajeJefe?g.total:1)
 const ranking=jefes.slice().sort((a,b)=>valor(b)-valor(a)||b.total-a.total||a.nombre.localeCompare(b.nombre,'es'))
 const dias=jefes.slice().sort((a,b)=>b.promedio-a.promedio)
 const promedio=lista.reduce((s,t)=>s+t.dias,0)/total
 const titulo={urg:'Urgentes',crit:'Críticos',ambos:'Urgentes y críticos'}[criterioJefe]
 const max=valor(ranking[0])
 const lideres=ranking.filter(g=>valor(g)===max).map(g=>esc(g.nombre))
 const etiqueta=g=>porcentajeJefe?decJefe(100*valor(g))+' %':g[criterioJefe]+' de '+g.total
 const tope=Math.max(1,...dias.map(g=>Math.abs(g.promedio)))
 const color=criterioJefe==='crit'?'#cc3553':'#e47a1c'
 const barras=(grupo,plazo)=>grupo.map(g=>{
 const width=plazo?100*Math.abs(g.promedio)/tope:100*valor(g)/(porcentajeJefe?1:max||1)
 const relleno=plazo?(g.promedio<0?'#be3151':'#2368db'):color
 return '<button class="jfila" onclick="verJefe('+g.i+','+!plazo+')" title="'+esc(g.obras)+'"><span>'+esc(g.nombre)+'</span><strong>'+ (plazo?diasJefe(g.promedio):etiqueta(g))+'</strong><span class="jpista"><span style="width:'+width+'%;background:'+relleno+'"></span></span></button>'
 }).join('')
 const bandas=[['0 días o menos',t=>t.dias<=0,'#c93956'],['1–2 días',t=>t.dias>=1&&t.dias<3,'#e68126'],['3–6 días',t=>t.dias>=3&&t.dias<7,'#2a6ad6'],['7 días o más',t=>t.dias>=7,'#128372']].map(([s,f,c])=>[s,lista.filter(f).length,c])
 const h=bandas.map(([s,n,c])=>'<span style="width:'+100*n/total+'%;background:'+c+'"></span>').join('')
 const leyenda=bandas.map(([s,n,c])=>'<span><b style="color:'+c+'">●</b> '+s+' · <b>'+n+'</b></span>').join('')
 panel.innerHTML='<div class="box inner"><div class="between"><h2>Comparación de jefes de obra</h2><select aria-label="Prioridades a comparar" onchange="criterioJefe=this.value;pintarJefes()">'+Object.entries({urg:'Urgentes',crit:'Críticos',ambos:'Urgentes y críticos'}).map(([k,t])=>'<option value="'+k+'" '+(k===criterioJefe?'selected':'')+'>'+t+'</option>').join('')+'</select></div>'+
 '<div class="jres"><div class="jaro" style="background:conic-gradient('+color+' '+100*cuantos/total+'%,#dce6f4 0)"><b>'+decJefe(cuantos*100/total)+' %</b></div><div><small>'+titulo+'</small><h2>'+cuantos+' de '+total+' pedidos</h2></div><div><small>'+(porcentajeJefe?'Mayor porcentaje':'Mayor cantidad')+'</small><h2>'+(max?lideres.join(' · '):'Sin casos')+'</h2></div><div><small>Anticipación promedio</small><h2>'+diasJefe(promedio)+'</h2></div></div>'+
 '<div class="jgraficos"><section><div class="between"><h3>'+titulo+'</h3><div>'+btn('Cantidad','porcentajeJefe=false;pintarJefes()',porcentajeJefe?'':'on')+btn('% del total','porcentajeJefe=true;pintarJefes()',porcentajeJefe?'on':'')+'</div></div><p>Sobre los pedidos de cada jefe</p>'+barras(ranking,false)+'</section><section><div class="between"><h3>Anticipación promedio</h3></div><p>Todas las prioridades · días corridos</p>'+barras(dias,true)+'</section></div>'+
 '<h3>Anticipación de los '+total+' pedidos</h3><div class="jbandas">'+h+'</div><div class="row jleyenda">'+leyenda+'</div><p>Seleccioná una barra para abrir los tickets. Cada pedido cuenta una vez, desde la fecha de carga en Buenos Aires hasta la primera fecha requerida de los materiales filtrados. El mismo día cuenta como 0.</p><details><summary>Ver detalle por jefe y obra</summary>'+table(['Solicitante','Obras','Pedidos','Urgentes','Críticos','Promedio','Mediana'],ranking.map(g=>[btn(g.nombre,'verJefe('+g.i+')','link'),esc(g.obras),g.total,g.urg,g.crit,diasJefe(g.promedio),diasJefe(g.mediana)]))+'</details></div>'
}
function compararJefes(data){
 jefes=agruparJefes(data)
 $('stats').insertAdjacentHTML('afterbegin','<div id="jefes"></div>')
 pintarJefes()
}

function contratados(r){
 const nombres=new Set(),eventos=r.events||[]
 for(let i=0;i<eventos.length;i++){
 const e=eventos[i]
 if(e.action==='Compra'&&eventos[i+1]?.action==='Deshacer')continue
 if(e.vendor&&['Compra','Despacho','Entrega directa'].includes(e.action)&&e.qty>0)nombres.add(e.vendor.trim())
 }
 if(!nombres.size&&r.vendor&&(r.sent>0||r.bought>0||r.po?.trim()&&r.state!=='Cancelado'))nombres.add(r.vendor.trim())
 nombres.delete('')
 return [...nombres]
}
function bi(){
 $('body').innerHTML='<div class="box inner"><div class="fields">'+field('from','Desde',fechaRelativa(S.today,-13),'date')+field('to','Hasta',S.today,'date')+['site','name','vendor','cat','buyer'].map(k=>field('b'+k,columns[k],'',['',...new Set(rows.flatMap(r=>k==='vendor'?[r.vendor,...contratados(r)]:[r[k]]).filter(Boolean))])).join('')+'</div>'+'<label><input type=checkbox id=soloSim onchange=stats()> Solo casos SIM</label> '+btn('Aplicar','stats()','primary')+btn('Últimos 14 días','bi()')+btn('Todo el historial','historialDemo()')+'</div><div id="stats"></div>';stats()
}
function stats(){
 let data=rows.filter(r=>(!$('soloSim')?.checked||r.o.muestra)&&(!val('from')||localDay(r.stamp)>=val('from'))&&(!val('to')||localDay(r.stamp)<=val('to'))&&['site','name','vendor','cat','buyer'].every(k=>!val('b'+k)||r[k]===val('b'+k)||k==='vendor'&&contratados(r).includes(val('bvendor'))))
 let orders=[...new Set(data.map(r=>r.o))],n=orders.length,urgent=count(data.filter(r=>r.priority!=='Normal')),received=data.filter(r=>r.effective),complete=received.filter(r=>r.qty===r.got),events=data.flatMap(r=>r.events),deliveries=events.filter(e=>e.action==='Recepción'),issues=data.flatMap(r=>r.issues)
 let pct=(a,b)=>b?(a*100/b).toFixed(1)+' %':'—',avg=xs=>xs.length?(xs.reduce((a,b)=>a+b,0)/xs.length).toFixed(1):'—'
 let hours=(a,b)=>(Date.parse(a)-Date.parse(b))/36e5
 let measures=[['Pedidos generados',n],['Abiertos',orders.filter(o=>!o.closed).length],['Cerrados',orders.filter(o=>state(o)==='Cerrado').length],['Pendientes',count(data.filter(r=>r.left))],['Vencidos',count(data.filter(r=>r.late))],['Urgentes y críticos',urgent],['Urgencias / pedidos',pct(urgent,n)],['Renglones pendientes',data.filter(r=>r.left).length],['Renglones parciales',data.filter(r=>r.got&&r.left).length],['Incidencias',issues.length],['Horas hasta primera gestión',avg(orders.map(o=>hours(o.lines.flatMap(l=>l.events).filter(e=>['Editar','Comenzar gestión','Compra','Gestión','Despacho','Entrega directa'].includes(e.action)).map(e=>e.stamp).sort()[0],o.stamp)).filter(Number.isFinite))],['Horas hasta entrega completa',avg(complete.map(r=>hours(r.effective+'-03:00',r.stamp)))],['Horas hasta cierre',avg(orders.filter(o=>o.closed).map(o=>hours(o.closed,o.stamp)))],['A tiempo / comprometidas completas',pct(complete.filter(r=>r.promise&&r.effective.slice(0,10)<=r.promise).length,complete.filter(r=>r.promise).length)],['A tiempo / requeridas completas',pct(complete.filter(r=>r.effective.slice(0,10)<=r.date).length,complete.length)],['Completas a tiempo / vencidas o completas',pct(complete.filter(r=>r.effective.slice(0,10)<=r.due).length,data.filter(r=>r.late||r.got===r.qty).length)],['Recepciones por pedido',n?(deliveries.length/n).toFixed(2):'—'],['Reprogramaciones',data.reduce((n,r)=>n+Math.max(0,r.events.filter(e=>e.promise).length-1),0)],['Recepciones con incidencia',pct(issues.filter(x=>x.action==='Recepción').length,deliveries.length)]]
 $('stats').innerHTML=resumenObras(data,orders)+'<div class="cards">'+measures.map(([t,v])=>'<div class="card">'+t+'<strong style="color:'+(!String(v).includes('%')?'':parseFloat(v)>=90?'#078664':'#bb6116')+'">'+v+'</strong></div>').join('')+'</div>'+[['Pedidos por obra','site',data],['Pedidos por solicitante','name',data],['Urgencias por obra','site',data.filter(r=>r.priority!=='Normal')],['Proveedores más contratados','contratado',data.flatMap(r=>contratados(r).filter(v=>!val('bvendor')||v===val('bvendor')).map(contratado=>({...r,contratado})))],['Evolución mensual','month',data]].map(([t,k,rs])=>'<div class="box inner"><h2>'+t+'</h2>'+(k==='contratado'?'<p>'+(rs.length?'Pedidos únicos por proveedor con orden de compra, compra o despacho registrado. Abrí cada nombre para ver los tickets.':'Sin contrataciones para los filtros seleccionados.')+'</p>':'')+Object.entries(rs.reduce((m,r)=>{const key=k==='month'?localDay(r.stamp).slice(0,7):r[k];(m[key]??=[]).push(r);return m},Object.create(null))).sort((a,b)=>k==='month'?a[0].localeCompare(b[0]):count(b[1])-count(a[1])).map(([s,g])=>'<details><summary>'+esc(s)+' · '+count(g)+' pedidos</summary>'+[...new Set(g.map(r=>ticket(r.o)))].join(' ')+'</details><div class="bar" style="width:'+count(g)*100/n+'%"></div>').join('')+'</div>').join('')
 compararJefes(data)
}
refresh()
setInterval(async()=>{
 if(!S?.me||ops.busy()||modal.open||document.hidden||document.activeElement.matches('input,select')||selected.size)return
 let n=revision,x=await api('read')
 if(n===revision&&!ops.busy()&&!modal.open&&!selected.size&&!document.activeElement.matches('input,select')&&arg(x)!==arg(S)){if(!x.me)return refresh();S=x;render()}
},3500)




function obraHome(){
 let panel=document.querySelector('.pad>.between')
 panel.classList.add('obraTop')
 panel.querySelector('h1').innerText='Hola, '+S.me.name.split(' ')[0]
 panel.querySelector('p').innerText='Encargado de obra · '+S.sites.length+' obras de prueba'
 $('body').innerHTML='<div class="cards shortcuts">'+[1,4,13,11].map((p,i)=>'<button class="card" onclick="go('+p+')"><span class="icon" style="--c:'+['#2362dd','#be6409','#03866b','#7050cf'][i]+'">'+ic(glyphs[p])+'</span>'+['Mis pedidos','Entregas pendientes','Confirmar recepción','Historial de pedidos'][i]+'</button>').join('')+'</div><div class="between"><h2>Próximas entregas</h2>'+btn('Ver todas','go(4)','link')+'</div>'+obraCards(rows.filter(r=>r.open).sort((a,b)=>Number(!!b.transit)-Number(!!a.transit)||a.due.localeCompare(b.due)).slice(0,3))
}
function obraCards(rs){
 return rs.map(r=>'<section class="box inner obraCard"><div class="between">'+ticket(r.o)+ops.badge(ops.estado(r))+'</div><h3>'+esc(r.desc)+'</h3><p>'+esc(r.site)+' · '+(r.promise?'Comprometida':'Requerida')+' '+dt(r.due)+'</p><div class="between"><b>'+esc(r.transit||r.left)+' '+esc(r.unit)+' '+(r.transit?'en tránsito':'pendientes')+'</b>'+(r.transit&&can(5)?btn('Recibir','movement('+arg(r.key)+',"Recepción")','on','package-check'):btn('Ver detalle','detail('+r.o.n+')','link','chevron-right'))+'</div></section>').join('')||'<p class="inner">Sin registros para mostrar.</p>'
}








function imprimirTicket(o,adjuntar=true){
 const rs=rows.filter(r=>r.o===o)
 const n=f=>rs.filter(f).length
 const completos=n(r=>ops.estado(r)==='Recibido')
 const cancelados=n(r=>ops.estado(r)==='Cancelado')
 const meta=(k,v)=>'<div><small>'+k+'</small><strong>'+esc(v||'—')+'</strong></div>'
 const texto=(k,v)=>v?'<div class="pdfNota"><b>'+k+'</b> '+esc(v)+'</div>':''
 const num=v=>Number(v||0).toLocaleString('es-AR',{maximumFractionDigits:3})
 const serie=i=>String(i+1).padStart(2,'0')
 const titulo=t=>'<h2>'+t+'</h2>'
 const tabla=(heads,widths,h)=>'<table><colgroup>'+widths.map(w=>'<col style="width:'+w+'%">').join('')+'</colgroup><thead><tr>'+heads.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+h+'</tbody></table>'
 const materiales=rs.map((r,i)=>{
 const estado=ops.estado(r),fin=['Cancelado','Recibido'].includes(estado)
 const vencido=!fin&&r.due<S.today
 const datos=[r.id,r.attrs].filter(Boolean).join(' · ')
 return '<tr><td><b>'+serie(i)+' &nbsp;'+esc(r.desc)+'</b>'+texto('',datos)+texto('Obra ·',r.note)+texto('Adjunto ·',r.file?.name)+'</td><td>'+esc(r.unit)+'</td><td>'+num(r.qty)+'</td><td>'+num(r.sent)+'</td><td>'+num(r.got)+'</td><td class="saldo">'+(estado==='Cancelado'?'—':num(rnd(r.qty-r.got)))+'</td><td>'+dt(r.date)+'<br><b>'+(r.promise?dt(r.promise):fin?'—':'A definir')+'</b></td><td><b class="'+(estado==='Recibido'?'verde':estado==='Observado'?'rojo':'')+'">'+esc(estado)+'</b>'+(vencido?'<div class="rojo">Atraso de '+diff(S.today,r.due)+' d</div>':'')+'</td></tr>'
 }).join('')
 const logistica=rs.map((r,i)=>{
 const datos=[r.buyer&&'Responsable · '+r.buyer,r.vendor&&'Proveedor · '+r.vendor,r.po&&'OC '+r.po,r.transport].filter(Boolean).join('   /   ')
 const historial=r.events.filter(e=>['Despacho','Entrega directa','Recepción','Devolución','Cancelar','Resolver'].includes(e.action)).map(e=>'<div>'+esc(e.action)+' · '+dt(e.when||e.date||e.stamp)+(e.qty?' · '+num(e.qty)+' '+esc(r.unit):'')+(e.slip?' · Remito '+esc(e.slip):'')+(e.vendor?' · '+esc(e.vendor):'')+(e.receiver?' · '+esc(e.receiver):'')+(e.condition?' · '+esc(e.condition):'')+(['Cancelar','Resolver'].includes(e.action)?' · '+esc(e.note)+(e.saldoCancelado?' · Saldo cancelado '+num(e.saldoCancelado):''):'')+'</div>').join('')
 const extra=texto('En tránsito ·',r.transit>0?num(r.transit)+' '+r.unit+' por confirmar':'')+texto('Fecha original ·',r.firstPromise&&r.firstPromise!==r.promise?dt(r.firstPromise):'')+texto('Comentario ·',r.comment)+r.issues.filter(x=>!x.solution).map(x=>texto('Incidencia abierta ·',x.note||x.condition||'Revisar con obra')).join('')
 return datos||historial||extra?'<section><b>'+serie(i)+' &nbsp;'+esc(r.desc)+'</b><div>'+esc(datos)+'</div>'+historial+extra+'</section>':''
 }).join('')
 const doc=document.createElement('div')
 doc.id='ticketA4'
 doc.innerHTML='<div class="pdfTop"><img src="./blue-steel.png" alt=""><div>BLUE STEEL S.A.<small>COMPRAS Y LOGÍSTICA</small></div><div>'+esc(o.ticket)+'<small>Solicitado el '+dt(o.stamp)+'</small></div></div>'+
 '<div class="pdfTitle">Solicitud de suministros<span>'+esc(ops.general(o))+'</span></div>'+
 '<div class="pdfInfo">'+meta('Obra',o.site)+meta('Sector',o.sector)+meta('Solicitante',o.name)+meta('Lugar de entrega',o.address)+meta('Fecha requerida',dt(o.date))+meta('Prioridad',o.priority)+'</div>'+
 texto('Justificación ·',o.reason)+texto('Observaciones ·',o.note)+texto('Adjunto ·',o.file?.name)+
 '<div class="pdfKpi">'+meta('Suministros',String(rs.length))+meta('Completos',String(completos))+meta('Pendientes',String(rs.length-completos-cancelados))+meta('Cancelados',String(cancelados))+'</div>'+
 titulo('Detalle por suministro')+
 tabla(['Material y especificación','Unid.','Pedido','Enviado','Recibido','Falta','Requerida<br>Prevista','Estado'],[28,8,9,10,10,8,13,14],materiales)+
 '<p>«Falta» indica cuánto queda por recibir en obra, incluido lo que está en tránsito. Las cantidades se expresan en la unidad de cada material.</p>'+
 (logistica?titulo('Coordinación y entregas')+logistica:'')+
 '<div class="pdfFin">'+esc(o.ticket)+' &nbsp; / &nbsp; '+esc(o.site)+' &nbsp; · &nbsp; '+(o.closed?'Cierre '+dt(o.closed):'Actualizado al '+dt(new Date().toISOString()))+'</div>'
 const pie=document.createElement('style')
 const leyenda=doc.querySelector('.pdfFin').textContent.replace(/\s+/g,' ').slice(0,94)
 pie.textContent='@media print{@page{@bottom-left{content:'+JSON.stringify(leyenda)+';font:8pt Arial;color:#526883}}}'
 doc.append(pie)
 if(adjuntar)document.body.append(doc)
 return doc
}


// El archivo se arma en el dispositivo con la misma información pública que la impresión.
function archivoTicket(doc=$('ticketA4'),lote){
 const one=s=>doc.querySelector(s),all=s=>[...doc.querySelectorAll(s)]
 const ticket=one('.pdfTop div:last-child').firstChild.textContent
 const navy='0.07 0.18 0.32',blue='0.07 0.33 0.71',gray='0.3 0.4 0.51',ice='0.93 0.96 1',red='0.66 0.18 0.1'
 const ctx=document.createElement('canvas').getContext('2d')
 const pages=[]
 let y,stream=''
 const box=(x,t,w,h,c)=>{stream+=c+' rg '+x+' '+(842-t-h)+' '+w+' '+h+' re f\n'}
 const width=(s,z,b)=>{ctx.font=(b?'bold ':'')+z+'px Arial';return ctx.measureText(s).width}
 const encode=s=>Array.from(s.normalize('NFC'),c=>(c.charCodeAt(0)<256?c.charCodeAt(0):({'—':151,'–':150,'“':147,'”':148,'’':146,'€':128,'…':133,'•':149,'→':62,'Ø':216}[c]||63)).toString(16).padStart(2,'0')).join('')
 function text(s,x,t,z=10,b=false,c=navy,right=false){
 if(right)x-=width(s,z,b)
 stream+='BT /F'+(b?2:1)+' '+z+' Tf '+c+' rg '+x+' '+(842-t)+' Td <'+encode(s)+'> Tj ET\n'
 }
 function lines(s,w,z=9,b=false){
 const out=[]
 for(const p of s.split('\n')){
 let l=''
 for(const word of p.trim().split(/\s+/)){
 if(l&&width(l+' '+word,z,b)>w){out.push(l);l=''}
 if(l)l+=' '
 for(const ch of word){if(width(l+ch,z,b)>w){out.push(l);l=''}l+=ch}
 }
 if(l)out.push(l)
 }
 return out
 }
 function page(){
 if(stream)pages.push(stream)
 stream=''
 ;[11,16,22].forEach((h,i)=>box(34+i*7,52-h,5,h,[blue,'0.3 0.65 0.85',navy][i]))
 text('BLUE STEEL S.A.',62,40,13,true)
 text('COMPRAS Y LOGÍSTICA',62,52,8,false,gray)
 text(ticket,561,40,12,true,navy,true)
 text(one('.pdfTop div:last-child small').textContent,561,52,8,false,gray,true)
 box(34,62,527,1.5,blue);y=78
 }
 function room(h){if(y+h>790)page()}
 function paragraph(s,c=gray){
 for(const l of lines(s,521)){room(13);text(l,35,y+10,9,false,c);y+=13}
 y+=4
 }
 function heading(s){room(76);text(s,34,y+16,13,true);y+=26}
 page()
 text('Solicitud de suministros',34,y+15,18,true)
 text(one('.pdfTitle span').textContent,561,y+14,11,true,blue,true)
 y+=34
 const meta=all('.pdfInfo>div')
 for(let j=0;j<6;j+=3){
 const cells=meta.slice(j,j+3).map((d,i)=>lines(d.lastElementChild.textContent,[199,140,155][i],10,true))
 const h=Math.max(...cells.map(v=>v.length))*13+22
 room(h)
 cells.forEach((ls,i)=>{const x=[34,247,401][i];text(meta[j+i].firstElementChild.textContent,x,y+8,8,false,gray);ls.forEach((l,k)=>text(l,x,y+22+13*k,10,true))})
 y+=h
 }
 all(':scope > .pdfNota').forEach(d=>paragraph(d.textContent))
 room(52);box(34,y,527,42,ice)
 all('.pdfKpi>div').forEach((d,i)=>{text(d.firstElementChild.textContent,45+131*i,y+14,8,false,gray);text(d.lastElementChild.textContent,45+131*i,y+33,14,true,blue)})
 y+=52
 heading('Detalle por suministro')
 const xs=[34,178,216,262,311,361,402,475,561]
 function header(){
 box(34,y,527,30,navy)
 ;['Material y especificación','Unid.','Pedido','Enviado','Recibido','Falta','Requerida\nPrevista','Estado'].forEach((s,i)=>s.split('\n').forEach((v,j)=>text(v,xs[i]+4,y+(i===6?12:18)+10*j,8,true,'1 1 1')))
 y+=30
 }
 header()
 for(const tr of all('tbody tr')){
 const cells=[...tr.cells].map((td,i)=>lines([...td.childNodes].map(el=>el.textContent).filter(Boolean).join('\n'),xs[i+1]-xs[i]-9,8.5,true))
 const length=Math.max(...cells.map(a=>a.length))
 for(let start=0;start<length;){
 if(y+34>790){page();header()}
 const count=Math.min(length-start,Math.floor((790-y-10)/12))
 if(!start&&count<length&&length<54){page();header();continue}
 const h=count*12+10
 box(xs[5],y,41,h,ice)
 cells.forEach((ls,i)=>ls.slice(start,start+count).forEach((l,j)=>text(l,xs[i]+4,y+13+j*12,8.5,i===5||i===7||i===0&&!start&&!j,i===5?blue:/Atraso|Observado/.test(l)?red:navy)))
 y+=h;box(34,y-1,527,1,'0.82 0.87 0.92');start+=count
 }
 }
 y+=6;paragraph(one('p').textContent)
 const sections=all('section')
 if(sections.length)heading('Coordinación y entregas')
 for(const sec of sections){
 const ls=[...sec.children].flatMap((el,i)=>lines(el.textContent,504,9,!i).map(l=>[l,!i]))
 room(Math.min(ls.length,53)*13+12)
 for(const [l,b] of ls){
 room(14);box(34,y,527,14,'0.96 0.98 1');box(34,y,2,14,blue);text(l,43,y+10,9,b,l.startsWith('Incidencia')?red:navy);y+=13
 }
 y+=7
 }
 pages.push(stream)
 pages.forEach((p,i)=>{
 stream=p;box(34,801,527,1,ice)
 text(lines(one('.pdfFin').textContent,430,8)[0],34,815,8,false,gray)
 text('Página '+(i+1)+' de '+pages.length,561,815,8,false,gray,true)
 pages[i]=stream
 })
 if(lote){lote.push(...pages);return}
 return documentoPDF(pages,ticket)
}
function documentoPDF(pages,ticket){
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','',...['Helvetica','Helvetica-Bold'].map(f=>'<< /Type /Font /Subtype /Type1 /BaseFont /'+f+' /Encoding /WinAnsiEncoding >>')]
 const kids=[]
 pages.forEach((p,i)=>{
 const stream=p
 const id=objects.length+1;kids.push(id+' 0 R')
 objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(id+1)+' 0 R >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream')
 })
 objects[1]='<< /Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+'] >>'
 let pdf='%PDF-1.4\n',xref='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'
 objects.forEach((v,i)=>{xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n';pdf+=(i+1)+' 0 obj\n'+v+'\nendobj\n'})
 pdf+=xref+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+pdf.length+'\n%%EOF\n'
 return new File([pdf],'Blue-Steel-'+ticket.replace(/[^\w.-]/g,'-')+'.pdf',{type:'application/pdf'})
}
async function enviarPDF(compartir,el){
 const aviso=$('pdfAviso')
 aviso.textContent=''
 el.disabled=true
 try{
 const pdf=archivoTicket()
 if(compartir){
 const data={files:[pdf]}
 try{
 if(navigator.share&&navigator.canShare?.(data)){
 await navigator.share(data)
 return
 }
 }catch(e){if(e.name==='AbortError')return}
 aviso.textContent='No se pudo compartir desde este navegador. Buscá el PDF descargado y adjuntalo en WhatsApp como documento.'
 }
 download(pdf,pdf.name)
 }catch(e){aviso.textContent='No se pudo generar el archivo. Usá Imprimir y elegí Guardar como PDF.'}
 finally{el.disabled=false}
}


let verCerradas=false,buscaCaso='',obraDescarga=''
function casos(){
 return rows.flatMap(r=>r.issues.map(i=>({r,i,sol:i.solution})))
}
function incidencias(){
 const lista=casos(),n=lista.filter(c=>!c.sol).length
 $('body').innerHTML='<section class="box inner"><div class="row">'+
 btn('Pendientes ('+n+')','cambiarCasos(false)',verCerradas?'':'primary','alert-circle')+
 btn('Historial ('+(lista.length-n)+')','cambiarCasos(true)',verCerradas?'primary':'','history')+
 '<input id="buscarCaso" aria-label="Buscar incidencias" placeholder="Ticket, obra, material o motivo" style="flex:1;min-width:180px" value="'+esc(buscaCaso)+'" oninput="buscaCaso=this.value;pintarCasos()">'+btn('Excel','xlsx()','','download')+'</div><p id="resCasos" class="muted"></p><div id="listaCasos"></div></section>'
 pintarCasos();icons()
}
function cambiarCasos(cerradas){verCerradas=cerradas;buscaCaso='';incidencias()}
function pintarCasos(){
 const norm=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const cols=verCerradas?['Ticket','Obra','Material','Incidencia','Informada','Cierre','Resuelta por','Solución']:['Ticket','Obra','Material','Incidencia','Informada','Informada por']
 const data=casos().filter(c=>!!c.sol===verCerradas).map(({r,i,sol})=>{
 const motivo=[i.condition,i.note,i.rejected&&numRechazado(i.rejected,r.unit)].filter(Boolean).join(' · ')||'Sin detalle registrado'
 const values=[r.ticket,r.site,r.desc,motivo,dt(i.stamp||i.when),...(sol?[dt(sol.stamp),sol.actor||'—',sol.note||'Sin detalle registrado']:[i.actor||i.receiver||'—'])]
 return {r,values,fecha:sol?.stamp||i.stamp||i.when||''}
 }).filter(c=>norm(c.values.join(' ')).includes(norm(buscaCaso.trim()))).sort((a,b)=>b.fecha.localeCompare(a.fecha))
 exportData=[cols,...data.map(c=>c.values)]
 $('resCasos').innerText=data.length+(verCerradas?' incidencias resueltas · Ordenadas por fecha de cierre':' incidencias pendientes · Ordenadas por fecha de aviso')
 $('listaCasos').innerHTML=table(cols,data.map(({r,values})=>[ticket(r.o)+(!verCerradas&&can(2)?'<br>'+btn(r.issue>1?'Cerrar las '+r.issue+' incidencias':'Cerrar incidencia','movement('+arg(r.key)+',"Resolver")','link'):'') ,...values.slice(1).map(esc)]))
}
function numRechazado(q,u){return 'Rechazado · '+q+' '+u}
function pedidosObra(){return S.orders.filter(o=>o.site===obraDescarga).sort((a,b)=>b.stamp.localeCompare(a.stamp))}
function barraObra(){
 const obras=[...new Set(S.orders.map(o=>o.site))].sort((a,b)=>a.localeCompare(b,'es'))
 if(!obras.includes(obraDescarga))obraDescarga=''
 $('body').insertAdjacentHTML('afterbegin','<section class="box inner" id="exportObra"><div class="row"><b>Descargar por obra</b><select aria-label="Obra para descargar" id="eligeObra" onchange="obraDescarga=this.value;contarObra()"><option value="">Elegí una obra</option>'+opts(obras,obraDescarga)+'</select>'+btn('Excel de la obra','descargarObra(false,this)','primary','sheet')+btn('PDF de la obra','descargarObra(true,this)','','download')+'</div><small id="cantidadObra" role="status"></small></section>')
 contarObra()
}
function contarObra(){
 const n=pedidosObra().length
 $('cantidadObra').innerText=(n?n+' pedidos · ':'')+'Incluye todos los estados y fechas de la obra elegida, sin aplicar los filtros de la tabla.'
 $('exportObra').querySelectorAll('button').forEach(b=>b.disabled=!n)
}
async function descargarObra(pdf,button){
 const pedidos=pedidosObra()
 if(!pedidos.length)return
 const nombre='Pedidos-'+obraDescarga.replace(/[\\/:*?"<>|]/g,'-')+'-'+S.today
 const detalle=rows.filter(r=>r.site===obraDescarga)
 button.disabled=true
 try{
 if(pdf){
 const pages=[]
 for(const o of pedidos)archivoTicket(imprimirTicket(o,false),pages)
 download(documentoPDF(pages,nombre),nombre+'.pdf')
 }else{
 await lib('excel')
 const book=new ExcelJS.Workbook()
 function hoja(name,headers,data,widths){
 const sh=book.addWorksheet(name)
 sh.addRows([headers,...data])
 sh.views=[{state:'frozen',xSplit:1,ySplit:1}]
 sh.autoFilter={from:{row:1,column:1},to:{row:data.length+1,column:headers.length}}
 sh.columns.forEach((c,i)=>{c.width=widths[i]||19;c.alignment={vertical:'middle',wrapText:true}})
 const head=sh.getRow(1);head.height=28
 head.eachCell(c=>{c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF153963'}};c.font={color:{argb:'FFFFFFFF'},bold:true}})
 }
 hoja('Pedidos',['Ticket','Obra','Sector','Solicitante','Solicitado','Requerida','Prioridad','Estado','Materiales','Cierre','Observaciones'],pedidos.map(o=>[o.ticket,o.site,o.sector,o.name,dt(o.stamp),dt(o.date),o.priority,ops.general(o),o.lines.length,dt(o.closed),o.note||'']),[25,27,22,24,23,17,16,29,14,23,45])
 hoja('Suministros',['Ticket','Obra','Material','Especificación','Unidad','Solicitado','Comprado','Enviado','Recibido','En tránsito','Pendiente','Estado','Requerida','Prevista','Proveedor','Último remito','Incidencias abiertas'],detalle.map(r=>[r.ticket,r.site,r.desc,r.attrs||'',r.unit,r.qty,Math.max(r.bought||0,r.sent),r.sent,r.got,r.transit,r.left,ops.estado(r),dt(r.date),dt(r.promise),r.vendor||'',r.slip||'',r.issue]),[25,27,42,32,12,14,14,14,14,14,14,24,17,17,28,26,20])
 download(new Blob([await book.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),nombre+'.xlsx')
 }
 }catch(e){toast('No se pudo descargar la obra. '+e.message)}
 finally{button.disabled=false}
}



// Importación de pedidos de obra. La revisión usa el catálogo de la sesión actual.
const pedidoExcel=(()=>{
 const heads=['Código','Material','Unidad','Cantidad','Fecha requerida','Observaciones']
 const norm=x=>String(x??'').trim().replace(/\s+/g,' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 let lote=null
 const permiteAdjunto=typeof demoKey==='undefined'
 function controles(){
 return '<div class="pedidoX"><div class="row">'+btn('Adjuntar Excel (.xlsx)',"$('pedidoXFile').click()",'on','file-spreadsheet')+'<input type="file" accept=".xlsx" id="pedidoXFile" hidden onchange="pedidoExcel.leer(this)"></div><small>Solo datos ficticios. Hoja Pedido con las columnas Código, Material, Unidad, Cantidad, Fecha requerida y Observaciones. El archivo se lee en este dispositivo.</small><div id="pedidoXPrev" aria-live="polite"></div></div>'
 }
 async function plantilla(){
 await lib('excel')
 const w=new ExcelJS.Workbook()
 function sheet(name,headers,widths){
 const s=w.addWorksheet(name)
 s.views=[{state:'frozen',ySplit:1,showGridLines:false}]
 widths.forEach((v,i)=>s.getColumn(i+1).width=v)
 const h=s.addRow(headers);h.height=27
 h.eachCell(c=>{c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF102B49'}};c.font={name:'Calibri',size:11,bold:true,color:{argb:'FFFFFFFF'}};c.alignment={vertical:'middle',indent:1}})
 return s
 }
 const p=sheet('Pedido',heads,[20,46,16,16,23,48])
 for(let i=2;i<=101;i++){
 p.getRow(i).height=21
 heads.forEach((_,j)=>{
 const c=p.getCell(i,j+1)
 c.fill={type:'pattern',pattern:'solid',fgColor:{argb:i%2?'FFF5F8FC':'FFEAF2FB'}}
 c.font={name:'Calibri',size:11,color:{argb:'FF174D88'}}
 c.numFmt=j===4?'dd/mm/yyyy':j===3?'General':'@'
 })
 p.getCell(i,4).dataValidation={type:'decimal',operator:'greaterThan',formulae:[0],allowBlank:true,showErrorMessage:true,error:'Ingresá una cantidad positiva.'}
 }
 const catalogo=sheet('Catálogo',['Código','Material','Unidad','Rubro','Especificación'],[20,52,16,28,50])
 S.items.filter(m=>m.active).forEach(m=>catalogo.addRow([m.id,m.desc,m.unit,m.cat,m.attrs]))
 catalogo.autoFilter='A1:E1'
 const ayuda=sheet('Cómo completar',['Blue Steel','Solicitud de suministros'],[24,95])
 ;[['1. Pedido','Completá la hoja Pedido desde la fila 2. Usá una fila por material y valores sin fórmulas.'],['2. Catálogo','Copiá el código de Catálogo y completá la cantidad. La app obtiene el material y la unidad.'],['3. Sin código','Escribí el nombre, la unidad y la cantidad. Incluí medidas y características en Observaciones.'],['4. Cantidad','Usá números positivos con hasta tres decimales. No incluyas la unidad en esta columna.'],['5. Fecha requerida','Usá día/mes/año solo si difiere de la fecha general del pedido.'],['6. Importación','Guardá como .xlsx. En Nuevo pedido, elegí obra, sector y fecha. En el segundo paso, importá el Excel.'],['7. Revisión','Corregí las filas con errores y revisá las aclaraciones antes de confirmar el envío.']].forEach(row=>{const r=ayuda.addRow(row);r.height=38;r.alignment={vertical:'middle',wrapText:true}})
 download(new Blob([await w.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'Blue-Steel-Pedido.xlsx')
 }
 function fecha(v){
 if(v instanceof Date)return v.toISOString().slice(0,10)
 const iso=String(v).trim().replace(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/,(_,d,m,y)=>y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0'))
 return /^\d{4}-\d\d-\d\d$/.test(iso)&&Number.isFinite(Date.parse(iso))&&new Date(iso).toISOString().startsWith(iso)?iso:null
 }
 function procesar(s){
 if(!s||heads.some((h,i)=>norm(s.getCell(1,i+1).text)!==norm(h)))throw Error('Usá la hoja Pedido con los encabezados de la plantilla de Blue Steel.')
 const items=S.items.filter(m=>m.active),lines=[],preview=[],seen=new Set(draft.lines.map(l=>norm(l.id||l.desc)+'|'+(l.date||draft.date)))
 let errores=0,avisos=0
 s.eachRow((row,n)=>{
 if(n===1)return
 const err=[],warn=[]
 const [id,desc,unit,cant,f,nota]=heads.map((h,i)=>{
 const c=row.getCell(i+1)
 if(c.value&&typeof c.value==='object'&&!(c.value instanceof Date)&&!c.value.richText)err.push(h+' debe ser un valor simple')
 return c.text.trim()
 })
 if(![id,desc,unit,cant,f,nota].some(Boolean)&&!row.actualCellCount&&!err.length)return
 row.eachCell((c,j)=>{if(j>6&&c.text.trim())err.push('Hay datos fuera de las seis columnas')})
 if(![id,desc,unit,cant,f,nota].some(Boolean)&&!err.length)return
 const date=f?fecha(row.getCell(5).value instanceof Date?row.getCell(5).value:f):''
 if(date===null)err.push('Fecha inválida, usá dd/mm/aaaa')
 const qty=Number(cant.replace(',','.'))
 if(!/^\d+(?:[.,]\d+)?$/.test(cant)||!(qty>0&&qty<=1e9&&rnd(qty)===qty))err.push('Cantidad positiva con hasta 3 decimales')
 const matches=items.filter(m=>id?norm(m.id)===norm(id):desc&&norm(m.desc)===norm(desc))
 const m=matches.length===1?matches[0]:null
 if(!m){
 if(!desc||!unit)err.push('Falta material o unidad para identificar el suministro')
 warn.push(matches.length?'Hay varias coincidencias, precisar la variante':id?'Código sin coincidencia ('+id+')':'Confirmar material fuera del catálogo')
 }else{
 if(desc&&norm(desc)!==norm(m.desc))err.push('El código corresponde a '+m.desc+'. Revisá la descripción')
 if(unit&&norm(unit)!==norm(m.unit))err.push('La unidad del catálogo es '+m.unit)
 }
 const key=norm(m?.id||desc)+'|'+(date||draft.date)
 if(seen.has(key))warn.push('Posible duplicado para la misma fecha')
 seen.add(key)
 if((date||draft.date)<S.today)warn.push('Fecha requerida anterior a hoy')
 const note=[warn.length?'Aclarar · '+warn.join('. '):'',nota].filter(Boolean).join(' — ')
 const line={...(m||{desc,unit}),qty,date,note}
 lines.push(line)
 if(err.length)errores++
 else if(warn.length)avisos++
 preview.push([n,esc(line.desc||id||'—'),esc(cant+' '+(line.unit||'')),esc(date===null?f:dt(date||draft.date)),'<span class="'+(err.length?'danger':warn.length?'infoOp':'')+'">'+esc(err.length?err.join('. '):warn.length?warn.join('. '):'Correcto')+'</span>'+ (nota?'<br>'+esc(nota):'')])
 })
 if(!preview.length)throw Error('No hay materiales en la hoja Pedido.')
 return {lines,preview,errores,avisos}
 }
 async function leer(el){
 const f=el.files[0],out=$('pedidoXPrev'),pedido=draft
 if(!f)return
 lote=null;out.textContent='Revisando planilla…'
 try{
 if(!/\.xlsx$/i.test(f.name)||f.size>6000000)throw Error('Elegí un archivo .xlsx de hasta 6 MB.')
 await lib('excel')
 const w=new ExcelJS.Workbook()
 try{await w.xlsx.load(await f.arrayBuffer())}catch{throw Error('No se pudo leer el Excel. Revisá que sea .xlsx y no tenga contraseña.')}
 if(!out.isConnected||el.files[0]!==f||pedido!==draft)return
 const x=procesar(w.getWorksheet('Pedido'))
 lote=x
 out.innerHTML='<h3>'+esc(f.name)+'</h3><p>'+x.lines.length+' filas · '+x.errores+' con errores · '+x.avisos+' para aclarar</p>'+table(['Fila','Material','Cantidad','Fecha','Revisión'],x.preview)+(x.errores?'<p class="danger">Corregí las filas indicadas y volvé a importar el archivo. Todavía no se agregó ningún material.</p>':'<p>Las aclaraciones quedan en las observaciones de cada material. Se conservan los renglones ya cargados.</p>'+(permiteAdjunto&&!draft.file?'<label style="display:block;margin:10px 0"><input type="checkbox" id="guardarExcel"> Adjuntar también el Excel original al ticket. Revisá todas las hojas antes de compartirlo.</label>':'')+btn('Agregar al borrador','pedidoExcel.agregar(this)','primary'))+btn('Descartar Excel','pedidoExcel.descartar()','link')
 }catch(e){out.textContent=e.message}
 finally{if(el.files[0]===f&&!lote)el.value=''}
 }
 function descartar(){lote=null;$('pedidoXFile').value='';$('pedidoXPrev').innerHTML=''}
 async function agregar(b){
 if(!lote||lote.errores||b.disabled)return
 const actual=lote,pedido=draft
 b.disabled=true
 try{
 const adjunto=$('guardarExcel')?.checked?await upload('pedidoXFile'):null
 if(actual!==lote||pedido!==draft||!b.isConnected)return
 if(adjunto)draft.file=adjunto
 draft.lines=draft.lines.concat(lote.lines)
 lote=null;cart()
 }finally{b.disabled=false}
 }
 return {controles,plantilla,leer,agregar,descartar}
})()

