const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
function el(){const set=new Set();return {innerHTML:'',textContent:'',hidden:true,classList:{add:x=>set.add(x),remove:x=>set.delete(x),contains:x=>set.has(x),toggle:(x,q)=>q?set.add(x):set.delete(x)},setAttribute(){},insertAdjacentHTML(_,html){this.innerHTML+=html}}}
const els=Object.fromEntries(['page','busy','side','drawerClose','menuToggle','clock'].map(k=>[k,el()]));
const errors=[];
const home={bank:712,banks:2,income:120,openIn:4,expense:25,openOut:30,clientes:12,suppliers:5,produtos:24,fiado:87,payToday:0,getToday:0,payLate:0,getLate:0,recent:[]};
let context=vm.createContext({document:{getElementById:k=>els[k]||null,querySelectorAll:()=>[]},alert:x=>errors.push(x),confirm:()=>true,scrollTo(){},setInterval(){},ERP:{send(n,message){let p=JSON.parse(message);let data=p.op==='bases'?{key:'sample',bases:[{id:'sample',label:'Empresa de teste'}]}:p.op==='home'?home:null;context.receive(n,{data})}}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'app/src/main/assets/main.js'),'utf8'),context);
setImmediate(()=>{
 assert.deepStrictEqual(errors,[]);
 for(const title of ['DASHBOARD','Saldo nos bancos','Receitas','Despesas','Saldo previsto','Clientes','Fornecedores','Produtos','Fiado (a receber)','Próximos vencimentos','Fluxo de caixa (mês atual)','Resumo geral','Ações rápidas','Importar OFX','Nova receita','Nova despesa','Fazer backup'])assert(els.page.innerHTML.includes(title),title);
 assert((els.page.innerHTML.match(/class="metric c\d+"/g)||[]).length===8);
 for(const title of ['🏠 Visão Geral','📘 Livro Caixa','📙 Livro Diário','📗 Livro Razão','📒 Balancete','🧮 Inventário / Ajuste','🔎 Auditoria'])assert(els.side.innerHTML.includes(title),title);
 els.menuToggle.onclick();assert(els.side.classList.contains('open'));els.drawerClose.onclick();assert(!els.side.classList.contains('open'));
 assert((els.page.innerHTML.match(/class="quick"/g)||[]).length===1);
 console.log('OK: dashboard 8 indicadores, menu original, botao de abrir e fechar e acoes rapidas.');
})
