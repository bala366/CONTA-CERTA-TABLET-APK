'use strict';
const $=id=>document.getElementById(id),page=$('page'),busy=$('busy'),pending=new Map();
let seq=0,key='',base='',screen='',back=null,actions=[],draft=null;
const e=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const cash=x=>Number(x||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const date=x=>String(x||'').replace(/^(\d{4})-(\d\d)-(\d\d)/,'$3/$2/$1');
const today=(extra=0)=>{let d=new Date();d.setDate(d.getDate()+extra);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const token=()=>Date.now()+'-'+Math.random().toString(36).slice(2);
const val=k=>$(k).value.trim(),num=x=>Number(x.includes(',')?x.replaceAll('.','').replace(',','.'):x);
function receive(id,obj){const cb=pending.get(id);if(cb){pending.delete(id);busy.hidden=!pending.size;obj.error?cb.reject(Error(obj.error)):cb.resolve(obj.data)}}
function api(op,p={}){busy.hidden=false;return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ERP.send(id,JSON.stringify({...p,op,key}))})}
async function go(fn){if(!busy.hidden)return;try{await fn()}catch(err){busy.hidden=true;alert(err.message)}}
function btn(text,fn,cls='full'){return '<button class="'+cls+'" data-action="'+(actions.push(fn)-1)+'">'+text+'</button>'}
function input(id,title,value='',type='text'){return '<label>'+e(title)+'<input id="'+id+'" type="'+type+'" value="'+e(value)+'"></label>'}
function select(id,title,list,selected){return '<label>'+e(title)+'<select id="'+id+'">'+list.map(x=>'<option value="'+e(x.id)+'" '+(x.id==selected?'selected':'')+'>'+e(x.nome)+'</option>').join('')+'</select></label>'}
function start(title,tab='more',previous=null){actions=[];back=previous;screen=tab;page.classList.toggle('is-home',tab==='home');closeDrawer();page.innerHTML='<h1>'+e(title)+'</h1>';document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));scrollTo(0,0)}
function show(html){page.insertAdjacentHTML('beforeend',html)}
function leave(){if(draft&&!confirm('Descartar a venda em andamento?'))return false;draft=null;return true}
function voltar(){if($('side').classList.contains('open')){closeDrawer();return}go(()=>{if(back)return back();if(!leave())return;if(screen==='home'){ERP.minimize();return}return home()})}
page.onclick=ev=>{const b=ev.target.closest('[data-action]');if(b)go(actions[+b.dataset.action])};

// Ordem e rótulos recuperados do Android original V048, sem a antiga base JSON.
const mobileSections=[
 ['home','🏠 Visão Geral'],['Pagar','↓ Contas a Pagar'],['caixaDespesas','└ Caixa Diário — Despesas'],
 ['Receber','↑ Contas a Receber'],['caixaReceitas','└ Caixa Diário — Receitas'],['sale','🛒 Nova Venda'],
 ['clientes','👥 Clientes / Participantes'],['fornecedores','🚚 Fornecedores'],['produtos','📦 Produtos / Estoque'],
 ['plano','📚 Plano de Contas'],['centros','🎯 Centros de Custo'],['bancos','🏦 Contas Financeiras'],
 ['boletos','🧾 Controle de Boletos'],['fiado','💬 Controle de Fiado'],['cheques','💳 Controle de Cheques'],
 ['juros','└ Juros de Cheques'],['desconto','└ Desconto de Juros'],['dre','📊 DRE'],
 ['livroCaixa','📘 Livro Caixa'],['diario','📙 Livro Diário'],['razao','📗 Livro Razão'],
 ['balancete','📒 Balancete'],['estoqueMov','📦 Extrato de Estoque'],['inventario','🧮 Inventário / Ajuste'],
 ['more','📄 Relatórios'],['auditoria','🔎 Auditoria'],['empresa','Dados da Empresa'],
 ['ofx','Importar OFX'],['pdf','Promissórias e Recibos'],['backup','Fazer Backup / Restaurar'],['shortcut','Adicionar Atalho']];
const desktopSections=[
 ['home','⌂  Visão geral'],['empresa','▣  Dados da empresa'],['plano','♟  Plano de contas'],['bancos','▣  Contas financeiras'],['centros','◎  Centros de custo'],
 ['Pagar','↓  Contas a pagar'],['caixaDespesas','　└─ Caixa diário — despesas'],['Receber','↑  Contas a receber'],['caixaReceitas','　└─ Caixa diário — receitas'],
 ['sale','▣  Nova venda'],['fiado','●●  Controle de fiado'],['cheques','▣  Controle de cheques'],['juros','　├─ Juros de cheques'],['desconto','　└─ Desconto de juros'],
 ['bancos','▣  Bancos'],['boletos','　└─ Controle de boletos'],['ofx','⇄  Importar OFX'],['report','▤  Contabilidade'],
 ['diario','　├─ Livro diário'],['razao','　├─ Livro razão'],['balancete','　├─ Balancete'],['dre','　├─ DRE gerencial'],['pendencias','　└─ Pendências contábeis'],['livroCaixa','　└─ Livro caixa'],['more','▤  Relatórios'],['unificados','　└─ Documentos unificados'],['pdf','　└─ Promissórias e recibos'],
 ['clientes','●●  Clientes / participantes'],['fornecedores','▰  Fornecedores'],['produtos','◆  Produtos'],['fiscal','▣  Fiscal / notas importadas'],['inventario','▦  Estoque'],['estoqueMov','　├─ Movimentações / ajustes'],['transferencias','⇄  Transferências'],['auditoria','✓  Auditoria'],['vendas','▣  Vendas']];
const menuHtml=arr=>arr.map(([id,t])=>'<button data-tab="'+id+'">'+e(t)+'</button>').join('');
$('side').innerHTML='<div class="brand"><img src="brasao.png" alt=""><b>Conta Certa</b><small>Serviços administrativos</small></div><div class="mobileLinks">'+menuHtml(mobileSections)+'<footer>VERSÃO: V061</footer></div><div class="desktopLinks">'+menuHtml(desktopSections)+'</div><div class="desktopFooter"><button data-tab="backup">Fazer backup</button><button data-tab="backup">Importar dados</button>VERSÃO: V061</div>';
function closeDrawer(){$('side').classList.remove('open');$('drawerClose').hidden=true;$('menuToggle').setAttribute('aria-expanded','false')}
function openDrawer(){$('side').classList.add('open');$('drawerClose').hidden=false;$('menuToggle').setAttribute('aria-expanded','true')}
$('menuToggle').onclick=()=>$('side').classList.contains('open')?closeDrawer():openDrawer();
$('drawerClose').onclick=closeDrawer;
$('side').onclick=ev=>{const tab=ev.target.closest('[data-tab]')?.dataset.tab;if(tab)go(()=>{if(!leave())return;closeDrawer();return ({home,more,sale:()=>sale(),report,ofx,backup:()=>bases(false),diario:()=>report('diario'),razao:()=>report('razao'),balancete:()=>report('balancete'),dre:()=>report('dre'),pendencias:()=>report('pendencias'),shortcut:()=>ERP.shortcut()})[tab]?.()??(names[tab]?list(tab):undefined)})};
async function restore(){const x=await api('import',{label:''});await bases(true,x)}
function welcome(){return home()}
function transfer(){
 show('<div class="transfer"><span>Para ver seus cadastros e saldos, selecione <b>DADOS_V052.zip</b> do computador.</span>'+btn('Abrir dados do Conta Certa',restore,'gold')+'</div>')
}
async function bases(initial=false,x=null){
 x=x||await api('bases');
 if(x.seedError)alert(x.seedError);
 if(initial){
  if(x.embeddedPending&&x.bases.length&&!x.seedError){
    if(confirm('O APK contém uma cópia atualizada do computador. Abrir essa cópia? Os dados anteriores deste aparelho serão mantidos.'))x=await api('embedded');
    else x=await api('skipEmbedded');
  }
  if(!x.key&&x.bases.length===1)x=await api('use',{id:x.bases[0].id});
  if(!x.key&&x.bases.length>1)return bases(false,x);
  key=x.key;
  base=x.bases.find(b=>b.id===key)?.label||'';

  if(!key)return welcome();
  return home();
 }
 start('Backup e restauração','more',key?more:welcome);
 if(key)show(btn('Salvar cópia dos dados',backup,'full green'));
 if(x.embedded)show(btn('Importar cópia do computador incluída neste APK',async()=>{if(!confirm('Importar outra base do computador? A base existente continuará salva.'))return;const y=await api('embedded');await bases(true,y)},'full gold'));
 show(btn('Abrir dados do Conta Certa',restore));
 if(x.bases.length>1){
  show('<h2>Dados no aparelho</h2>');
  x.bases.forEach(b=>show(btn('<strong>'+e(b.label)+'</strong>'+(key===b.id?' • Atual':'')+'<small>'+e(date(b.data)).replace('T',' ')+'</small>',async()=>{await bases(true,await api('use',{id:b.id}))},'line')));
 }
}
async function backup(){await api('backup');alert('Backup ZIP salvo. Guarde uma cópia em local seguro.')}
async function home(){
 const h=key?await api('home'):null;
 start('Visão geral','home');
 page.innerHTML='<div class="heading"><div class="dash-title"><span class="home-symbol">⌂</span><div><h1>DASHBOARD</h1>Visão geral da sua empresa</div></div><div class="clock"><span id="clock"></span><br>USUÁRIO: ADMIN</div></div>';
 updateClock();
 if(!h)transfer();
 const m=x=>h?cash(x):'—', n=x=>h?x:'—';
 const symbols=['🏦','↑','↓','▣','●●','▰','◆','●●'];
 const cards=[
 ['Saldo nos bancos',m(h?.bank),n(h?.banks)+' conta(s) cadastrada(s)','bancos'],
 ['Receitas',m(h?.income),m(h?.openIn),'Receber'],
 ['Despesas',m(h?.expense),m(h?.openOut),'Pagar'],
 ['Saldo previsto',m(h?.bank+h?.income-h?.expense),m(h?.bank+h?.openIn-h?.openOut),'bancos'],
 ['Clientes',n(h?.clientes),'Cadastros','clientes'],['Fornecedores',n(h?.suppliers),'Cadastros','fornecedores'],
 ['Produtos',n(h?.produtos),'Cadastros','produtos'],['Fiado (a receber)',m(h?.fiado),'Total em aberto','fiado']];
 show('<section class="metrics">'+cards.map(([title,v,t,k],i)=>{
 const dual=i>0&&i<4;
 return btn('<span class="mark" aria-hidden="true">'+symbols[i]+'</span><div><strong>'+title+'</strong>'+(dual?'<span class="sub">Saldo acumulado</span>':'')+'<b>'+v+'</b>'+(dual?'<span class="sub">Saldo em aberto</span><b>'+t+'</b>':'<span class="sub">'+t+'</span>')+'</div>',()=>list(k),'metric c'+i)
 }).join('')+'</section>');
 function panel(title,rows){return '<article><h3>'+title+'</h3>'+rows.map(([label,value,k,cls])=>btn(label+'<b class="'+(cls||'')+'">'+value+'</b>',()=>k?list(k):undefined,'stat')).join('')+'</article>'}
 // O V052 usa os mesmos totais acumulados também neste painel; preserva o resultado visível.
 show('<section class="panels">'+panel('Próximos vencimentos',[['Contas a pagar (hoje)',n(h?.payToday),'Pagar','red'],['Contas a receber (hoje)',n(h?.getToday),'Receber','ok'],['Vencidos a pagar',n(h?.payLate),'Pagar','red'],['Vencidos a receber',n(h?.getLate),'Receber','red']])+panel('Fluxo de caixa (mês atual)',[['Receitas',m(h?.income),'Receber','ok'],['Despesas',m(h?.expense),'Pagar','red'],['Saldo',m(h?.income-h?.expense),'bancos']])+panel('Resumo geral',[['Bancos cadastrados',n(h?.banks),'bancos'],['Clientes cadastrados',n(h?.clientes),'clientes'],['Fornecedores cadastrados',n(h?.suppliers),'fornecedores'],['Produtos cadastrados',n(h?.produtos),'produtos'],['Usuário atual','ADMIN',null]])+'</section>');
 const quick=(icon,title,f)=>btn('<span class="qicon" aria-hidden="true">'+icon+'</span>'+title,f);
 show('<article><h3>⚡ Ações rápidas</h3><div class="quick">'+quick('♙','Novo cliente',()=>key?create('clientes'):list('clientes'))+quick('▣','Novo produto',()=>key?create('produtos'):list('produtos'))+quick('▤','Importar OFX',ofx)+quick('＄','Nova receita',()=>titleForm('Receber'))+quick('＄','Nova despesa',()=>titleForm('Pagar'))+quick('▣','Fazer backup',()=>key?backup():bases(false))+'</div></article>');
}
const names={fiado:'Controle de fiado',livroCaixa:'Livro Caixa',inventario:'Inventário / Ajuste',empresa:'Dados da empresa',ofx:'Importar OFX',caixaReceitas:'Caixa diário — receitas',caixaDespesas:'Caixa diário — despesas',juros:'Juros de cheques',desconto:'Desconto de juros',transferencias:'Transferências',fiscal:'Notas fiscais importadas',estoqueMov:'Movimentos de estoque',auditoria:'Auditoria',unificados:'Documentos unificados',clientes:'Clientes / participantes',produtos:'Estoque',vendas:'Vendas',Pagar:'Contas a pagar',Receber:'Contas a receber',bancos:'Contas financeiras',fornecedores:'Fornecedores',boletos:'Boletos',plano:'Plano de contas',centros:'Centros de custo',cheques:'Cheques',pdf:'Promissórias e recibos'};
function updateClock(){const c=$('clock');if(c)c.textContent=new Date().toLocaleString('pt-BR',{hour12:false});}
setInterval(updateClock,1000);
async function titleForm(type){
 start(type==='Receber'?'Nova receita':'Nova despesa',type,()=>list(type));if(!key){transfer();return}
 const options=await api('title_options',{type}),t=token();
 show('<p class="muted">Lançamento a prazo. O valor fica em aberto até a baixa. Não altera o saldo do banco agora.</p>'+
 select('person',type==='Receber'?'Cliente':'Fornecedor',[{id:'',nome:'Selecione'},...options.person])+
 input('documento','Documento')+'<div class="row">'+input('emissao','Emissão',today(),'date')+input('competencia','Competência',today(),'date')+input('vencimento','Vencimento',today(),'date')+'</div>'+
 input('value','Valor (R$)')+
 select('account','Plano de contas',[{id:'',nome:'Selecione'},...options.account])+
 select('center','Centro de custo',[{id:'',nome:'Selecione'},...options.center])+
 select('bank','Banco / caixa (opcional)',[{id:'',nome:'Não vincular agora'},...options.bank])+
 input('observacao','Histórico / observação')+
 btn('Lançar',async()=>{const data=Object.fromEntries(['person','documento','emissao','competencia','vencimento','value','account','center','bank','observacao'].map(k=>[k,val(k)]));if(!data.person||!data.account||!data.center)throw Error('Preencha participante, plano de contas e centro de custo.');if(!confirm('Confirmar lançamento de '+cash(num(data.value))+' em aberto?'))return;await api('new_title',{...data,type,token:t});return list(type)},'full gold')+btn('Cancelar',back))
}
async function ofx(){
 start('Importar extrato OFX','ofx',home);if(!key){transfer();return}
 const options=await api('options');const t=token();
 show('<p class="muted">Importa para conferência; não realiza pagamentos nem muda o saldo dos bancos.</p>'+select('bank','Banco / conta',[{id:'',nome:'Selecione'},...options.bank])+btn('Selecionar e importar OFX',async()=>{if(!val('bank'))throw Error('Selecione o banco.');const x=await api('ofx_import',{bank:val('bank'),token:token()});alert(x.novos+' novos; '+x.duplicados+' duplicados ignorados.');return ofx()},'full gold')+btn('Consultar extratos',()=>list('ofx')))
}
function priceForm(r){
 start('Alterar preço de venda','produtos',()=>list('produtos'));const t=token();
 show('<p>'+e(r.descricao)+' · '+e(r.codigo)+'</p><p>Preço atual: '+cash(r.preco)+' · Custo: '+cash(r.custo)+' · Estoque: '+e(r.estoque)+'</p>'+input('price','Novo preço',String(r.preco||0).replace('.',','))+input('reason','Motivo')+btn('Salvar preço',async()=>{if(!confirm('Alterar somente o preço de venda?'))return;await api('price',{id:r.id,old:r.preco,price:val('price'),reason:val('reason'),token:t});return list('produtos')},'full green')+btn('Cancelar',back))
}
function more(){start('Relatórios');show('<div class="grid">'+Object.keys(names).map(k=>btn(names[k],()=>list(k),'card')).join('')+'</div>'+btn('Contabilidade e DRE',report,'full green')+btn('Backup e restauração',()=>bases(false))+btn('Adicionar atalho à tela inicial',()=>ERP.shortcut()))}
function field(k,v){if(['total','saldo','valor','valor_baixado','preco','custo','juros','desconto'].includes(k))return cash(v);return e(date(v))}
function details(r){return Object.entries(r).filter(([k,v])=>v!==null&&v!=='').map(([k,v])=>'<small>'+e(k.replaceAll('_',' '))+' • '+field(k,v)+'</small>').join('')}
async function list(k,pick,prev){
 let rows=key?await api('list',{type:k}):[];start(pick?'Selecionar • '+names[k]:names[k],pick?'sale':k,prev||home);
 if(!key){transfer();return}
 if(k==='inventario'){const q=rows.reduce((n,r)=>n+Number(r.estoque||0),0),c=rows.reduce((n,r)=>n+Number(r.estoque||0)*Number(r.custo||0),0),v=rows.reduce((n,r)=>n+Number(r.estoque||0)*Number(r.preco||0),0);show('<div class="card"><strong>'+rows.length+' produtos com estoque</strong><p>Quantidade: '+e(q.toLocaleString('pt-BR'))+' · Custo: '+cash(c)+' · Venda: '+cash(v)+'</p></div>')}
 show('<input id="search" placeholder="Buscar por nome, código ou documento">');
 if(['Pagar','Receber'].includes(k))show(btn(k==='Pagar'?'+ Nova despesa':'+ Nova receita',()=>titleForm(k),'full green'));
 if(['inventario','livroCaixa','empresa','caixaReceitas','caixaDespesas','juros','desconto','transferencias','fiscal','estoqueMov','auditoria','unificados'].includes(k))show('<p class="muted">Consulta dos dados existentes. Use o computador para editar estes registros.</p>');
 if(!pick&&['clientes','produtos'].includes(k))show(btn(k==='clientes'?'+ Novo cliente':'+ Novo produto',()=>create(k),'full green'));
 if(k==='fiado'&&!pick)show('<label><input type="checkbox" id="debt"> Somente devedores</label>');
 show('<div id="results"></div>');const first=actions.length;
 function render(limit=50){
  actions.length=first;
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const filtered=rows.filter(r=>(!$('debt')?.checked||r.saldo>0)&&norm(Object.values(r).join(' ')).includes(norm(val('search'))));
  $('results').innerHTML='<p class="muted">'+filtered.length+' registros</p>'+filtered.slice(0,limit).map(r=>{
   let title=e(r.nome||r.descricao||r.cliente_nome||r.pessoa||r.cliente||r.ref||r.razao_social||r.tipo_movimento||r.numero||r.data||r.id||'Registro');
   let content='<strong>'+title+'</strong>'+details(r);
   if(k==='clientes'||k==='fiado')content='<strong>'+title+'</strong><small>#'+r.id+' · '+e(r.documento||r.telefone)+'</small><b class="'+(r.saldo>0?'red':'ok')+'">'+(r.saldo<0?'Crédito ':'Saldo ')+cash(Math.abs(r.saldo))+'</b>';
   if(k==='produtos')content='<strong>'+title+'</strong><small>#'+e(r.codigo||r.id)+' • '+e(r.estoque)+' '+e(r.unidade)+' • '+cash(r.preco)+'</small><small>NCM '+e(r.ncm)+' • Custo '+cash(r.custo)+'</small>';
   let fn=pick?()=>pick(r):(k==='clientes'||k==='fiado')?()=>ledger(r.id):k==='produtos'?()=>priceForm(r):k==='vendas'?()=>saleDetail(r):k==='pdf'?()=>openDoc(r):null;
   return fn?btn(content,fn,'line'):'<div class="line">'+content+'</div>';
  }).join('')+(filtered.length>limit?btn('Mostrar mais',()=>render(limit+50)):'');
 }
 $('search').oninput=()=>render();if($('debt'))$('debt').onchange=()=>render();render()
}
async function saleDetail(r){const items=await api('sale',{id:r.id});start('Venda '+(r.numero||r.id),'more',()=>list('vendas'));show('<div class="card">'+details(r)+'</div>'+items.map(i=>'<div class="line">'+details(i)+'</div>').join('')+btn('Voltar',back))}
function create(k){
 const isClient=k==='clientes',fields=isClient?{nome:'Nome ou razão social',documento:'CPF / CNPJ',telefone:'Telefone',endereco:'Endereço'}:{descricao:'Descrição',codigo:'Código',preco:'Preço de venda',estoque:'Quantidade inicial'};
 start(isClient?'Novo cliente':'Novo produto',k,()=>list(k));const t=token();
 show(Object.entries(fields).map(([i,l])=>input(i,l)).join('')+btn('Salvar',async()=>{const id=await api(isClient?'client':'product',{token:t,...Object.fromEntries(Object.keys(fields).map(i=>[i,val(i)]))});return isClient?ledger(id):list(k)},'full green')+btn('Cancelar',back))
}
async function ledger(cid){
 const {client:r,rows}=await api('ledger',{cid});start(r.nome,'clientes',()=>list('clientes'));const b=rows[0]?.saldo||0;
 show('<div class="hero"><small>Cliente #'+cid+' • '+e(r.documento)+'</small><b>'+cash(Math.abs(b))+'</b><small>'+(b<0?'Crédito do cliente':'Saldo devedor')+'</small><div class="row">'+btn('Venda +',()=>simple(r,false))+btn('Pagamento',()=>simple(r,true))+'</div></div>'+btn('Pedido com produtos',()=>sale(r))+'<h2>Extrato do fiado</h2>'+rows.map(i=>'<div class="line"><small>'+e(date(i.data))+' • '+e(i.tipo)+'</small><strong>'+e(i.descricao)+'</strong><p class="'+(i.valor>0?'red':'ok')+'">'+cash(i.valor)+'</p><small>Saldo '+cash(i.saldo)+'</small></div>').join(''))
}
function simple(r,pay){
 const kind=pay?'Pagamento':'Fiado',t=token();start(pay?'Pagamento / baixa':'Venda fiada','clientes',()=>ledger(r.id));
 show('<p>'+e(r.nome)+' • #'+r.id+'</p>'+input('value','Valor em reais')+input('detail','Descrição ou referência')+(pay?'':input('due','Vencimento',today(30),'date'))+btn('Confirmar '+kind,async()=>{if(!confirm(kind+' · '+r.nome+' · '+cash(num(val('value')))+'?'))return;const d=await api('move',{kind,cid:r.id,token:t,value:val('value'),detail:val('detail'),due:pay?'':val('due')});return documentPage(d)},'full green')+btn('Cancelar',back))
}
async function sale(r){
 if(!key){start('Nova venda','sale',home);transfer();return}
 const opt=await api('options');draft={opt,client:r,kind:r?'Fiado':'Prazo',items:[],due:today(30),token:token()};cart()
}
function cart(){
 const d=draft;start('Nova venda','sale');
 show(btn(d.client?e(d.client.nome)+' • #'+d.client.id:'Escolher cliente',()=>list('clientes',r=>{d.client=r;cart()},cart)));
 show(select('kind','Condição',['Prazo','Recebido','Fiado'].map(id=>({id,nome:id==='Prazo'?'A prazo • Contas a receber':id})),d.kind));
 if(d.kind!=='Recebido')show(input('due','Vencimento',d.due,'date'));
 if(d.kind!=='Fiado')for(const [k,t] of [['account','Receita'],['center','Centro de custo'],['bank','Banco / caixa']])if(k!=='bank'||d.kind==='Recebido')show(select(k,t,[{id:'',nome:'Selecione'},...d.opt[k]],d[k]));
 for(let k of ['kind','due','account','center','bank'])if($(k))$(k).onchange=()=>{d[k]=val(k);if(k==='kind')cart()};
 show(btn('+ Adicionar produto',()=>list('produtos',addItem,cart),'full green'));
 let total=0;
 for(const [i,a] of d.items.entries()){
  const v=Math.round(num(a.q)*Math.round(num(a.price)*100))/100;total+=v;
  show(btn(e(a.descricao)+' • '+e(a.q)+' × '+cash(num(a.price))+'<small>'+cash(v)+' · Remover</small>',()=>{d.items.splice(i,1);cart()},'line'))
 }
 show('<h2>Total '+cash(total)+'</h2>'+btn('Finalizar venda',async()=>{
  if(!d.client||!d.items.length)throw Error('Selecione cliente e produtos.');
  if(d.kind!=='Fiado'&&(!d.account||!d.center||(d.kind==='Recebido'&&!d.bank)))throw Error('Confira conta, centro de custo e banco.');
  if(!confirm(d.client.nome+' • '+d.kind+' • '+cash(total)+'?'))return;
  const {opt,client,...data}=d;const res=await api('move',{...data,cid:client.id});draft=null;return documentPage(res)
 },'full gold')+btn('Cancelar',()=>leave()&&home()))
}
function addItem(p){
 start('Adicionar produto','sale',cart);show('<strong>'+e(p.descricao)+'</strong><p>Estoque '+e(p.estoque)+'</p>'+input('q','Quantidade','1')+input('price','Preço unitário',String(p.preco||0).replace('.',','))+btn('Adicionar',()=>{let q=val('q'),price=val('price');if(!(num(q)>0&&num(price)>0))throw Error('Revise quantidade e preço.');draft.items.push({id:p.id,descricao:p.descricao,q,price});cart()},'full green')+btn('Voltar',cart))
}
async function openDoc(r){if(r.estado==='PDF'){if(confirm('Salvar cópia histórica? Confira eventuais baixas e estornos antes de usar.'))await api('pdf',{ref:r.ref});return}documentPage(await api('doc',{ref:r.ref}))}
function documentPage(d){
 if(d.notice){alert(d.notice);return home()}
 const rc=d.bal!=null;start(rc?'Recibo de pagamento':'Nota promissória','more',home);
 show('<div class="hero"><small>Movimento gravado • '+e(d.ref)+'</small><b>'+e(d.value)+'</b><small>'+e(d.bal||'Vencimento '+d.due)+'</small></div>');
 const fields={name:'Cliente',cpf:'CPF / CNPJ',address:'Endereço',phone:'Telefone',company:'Credor',tax:'CPF / CNPJ do credor',city:'Local de emissão',place:'Local de pagamento'};
 show(Object.entries(fields).map(([k,t])=>input(k,t,d[k])).join('')+btn('Salvar PDF',async()=>{
  if(!rc&&!confirm('Confira a dívida e cancele qualquer título anterior sobre o mesmo valor antes da substituição. Emitir?'))return;
  await api('pdf',{ref:d.ref,...Object.fromEntries(Object.keys(fields).map(k=>[k,val(k)]))});alert('PDF salvo. Imprima e colha a assinatura.');if(!d.remaining)return home()
 },'full green')+btn('Concluir sem nova emissão',home));
 if(d.remaining)show(input('due','Vencimento do saldo',today(30),'date')+btn('Promissória do saldo • '+e(d.remaining),async()=>documentPage(await api('rest',{mid:d.ref.slice(3),due:val('due')}))));
}
function report(initial='diario'){
 start('Contabilidade','report',more);if(!key){transfer();return}
 show(select('kind','Relatório',Object.entries({dre:'DRE gerencial',diario:'Livro Diário',razao:'Livro Razão',balancete:'Balancete',pendencias:'Pendências'}).map(([id,nome])=>({id,nome})),initial)+'<div class="row">'+input('start','De',today().slice(0,4)+'-01-01','date')+input('end','Até',today(),'date')+'</div>'+btn('Consultar',async()=>{
 const [cols,rows,summary]=await api('report',{kind:val('kind'),start:val('start'),end:val('end')});
 $('table').innerHTML='<p>'+e(summary)+'</p><div class="scroll"><table><tr>'+cols.map(x=>'<th>'+e(x)+'</th>').join('')+'</tr>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+e(date(v))+'</td>').join('')+'</tr>').join('')+'</table></div>'
 })+'<p class="muted">Relatórios gerenciais. Pendências sem contrapartida confirmada ficam fora dos totais.</p><div id="table"></div>')
}
go(()=>bases(true));
