from pathlib import Path
import tempfile,sys,shutil,sqlite3,zipfile
sys.path.insert(0,str(Path(__file__).resolve().parent/'app/src/main/python'))
import erp
with tempfile.TemporaryDirectory() as folder:
 r=Path(folder);key='';n=0
 def run(op,**kw):
    global n
    n+=1
    return erp.action(r,dict(op=op,key=key,token='teste-numero-'+str(n),**kw))
 key=run('blank',label='Comercial Teste')['key']
 cid=run('client',nome='José',telefone='',documento='',endereco='')
 pid=run('product',codigo='A1',descricao='Farinha',preco='125,50',estoque='10')
 items=[dict(id=pid,q='2',price='125,50')]
 for k in ['Fiado','Prazo','Recebido']:
    d=run('move',kind=k,cid=cid,items=items,account=1,bank=1,center=1,due='2099-10-10')
    if k!='Recebido':
        d.update(city='Inhumas / GO',place='Inhumas / GO')
        run('pdf',**d);assert (r/'saida').read_bytes().startswith(b'%PDF-')
 assert run('home')['fiado']==251 and run('home')['titulos']['Receber']==251
 assert run('list',type='produtos')[0]['estoque']==4
 try:run('move',kind='Fiado',cid=cid,items=items*3,due='2099-10-10')
 except ValueError:pass
 else:raise AssertionError
 assert run('list',type='produtos')[0]['estoque']==4
 pay=run('move',kind='Pagamento',cid=cid,value='100')
 assert run('home')['fiado']==151
 pay.update(city='Inhumas',place='Inhumas');run('pdf',**pay)
 assert run('rest',mid=2,due='2099-10-10')['n']==15100
 for k in erp.LISTS:run('list',type=k)
 for k in ['diario','razao','balancete','dre','pendencias']:run('report',kind=k,start='2000-01-01',end='2099-12-31')
 run('backup');shutil.copy(r/'saida',r/'entrada')
 k2=run('import',label='Cópia')['key'];assert k2!=key
 key=k2;assert run('home')['fiado']==151
 run('move',kind='Pagamento',cid=cid,value='151')
 assert run('home')['fiado']==0
 key=run('use',id=next(x['id'] for x in run('bases')['bases'] if x['id']!=k2))['key']
 assert run('home')['fiado']==151
 (r/'entrada').write_bytes(b'invalid')
 try:run('import')
 except ValueError:pass
 else:raise AssertionError
 assert run('home')['fiado']==151
 print('OK: vendas, estoque, fiado, baixa, PDF, relatórios, backup, bases separadas, arquivo inválido')
 # V061: painel, criação de títulos, auditoria de preço e importação OFX.
 db=erp.dbpath(r,key)
 with erp.connect(db) as c:
    c.execute("INSERT INTO fornecedores(nome) VALUES('Fornecedor fictício')")
    c.execute("INSERT INTO plano_contas(codigo,nome,natureza,grupo) VALUES('4.01.01','Despesas','Despesa','Geral')")
    c.execute("CREATE TABLE dado_adicional (id INTEGER PRIMARY KEY, texto TEXT)")
    c.execute("INSERT INTO dado_adicional VALUES(1,'preservado')")
 assert run('title_options',type='Pagar')['person'][0]['nome']=='Fornecedor fictício'
 for typ,acc in [('Receber',1),('Pagar',2)]:
    tid=run('new_title',type=typ,person=1,account=acc,center=1,bank=1,emissao='2026-12-01',competencia='2026-12-01',vencimento='2099-12-01',value='51,30',documento='A1',observacao='Teste')
    assert any(x['id']==tid for x in run('list',type=typ))
    with erp.connect(db) as c:
        assert c.execute("SELECT valor,realizado FROM lancamentos_integrados WHERE origem='titulo' AND origem_id=? AND evento='previsao'",(tid,)).fetchone()[0]==51.30
        assert c.execute("SELECT valor_baixado FROM titulos WHERE id=?",(tid,)).fetchone()[0]==0
 old=run('list',type='produtos')[0]
 run('price',id=pid,old=old['preco'],price='140,00',reason='Teste')
 new=run('list',type='produtos')[0]
 assert new['preco']==140 and new['estoque']==old['estoque'] and new['custo']==old['custo']
 with erp.connect(db) as c:assert c.execute("SELECT count(*) FROM produtos_historico WHERE produto_id=? AND campo='preco'",(pid,)).fetchone()[0]==1
 sample=b'<OFX><BANKTRANLIST><STMTTRN><DTPOSTED>20261201120000<TRNAMT>-42.20<FITID>DEMO001<MEMO>Test</STMTTRN></BANKTRANLIST></OFX>'
 (r/'entrada').write_bytes(sample)
 assert run('ofx_import',bank=1)=={'novos':1,'duplicados':0}
 (r/'entrada').write_bytes(sample)
 assert run('ofx_import',bank=1)=={'novos':0,'duplicados':1}
 assert len(run('list',type='ofx'))==1
 run('backup');shutil.copy(r/'saida',r/'entrada')
 clone=run('import',label='Cópia testada')['key'];assert clone!=key
 with erp.connect(erp.dbpath(r,clone)) as c:
    assert c.execute('SELECT texto FROM dado_adicional').fetchone()[0]=='preservado'
 assert erp.dbpath(r,key).exists()
 print('OK: V061 títulos, integração prevista, edição de preço, OFX sem duplicar e preservação de tabela adicional')

