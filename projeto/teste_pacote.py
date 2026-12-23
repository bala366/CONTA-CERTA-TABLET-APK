"""Teste sem dados reais: copia privada, integridade, importacao no motor e valores da tela V052."""
from pathlib import Path
from contextlib import closing
import tempfile,sqlite3,zipfile,shutil,sys
sys.path.insert(0,str(Path(__file__).resolve().parent/'app/src/main/python'))
sys.path.insert(0,str(Path(__file__).resolve().parent/'windows'))
from estrutura import SQL
from preparar_apk import prepare,ASSET,hash_file
import erp
with tempfile.TemporaryDirectory() as d:
    root=Path(d);live=root/'live.db';android=root/'android';android.mkdir()
    with closing(sqlite3.connect(live)) as c:
        c.executescript(SQL)
        with c:
            c.execute("INSERT INTO empresa_config(id,razao_social) VALUES(1,'Empresa de teste')")
            c.execute("INSERT INTO bancos(nome,saldo) VALUES('Caixa de teste',700)")
            c.execute("INSERT INTO clientes(nome) VALUES('Cliente fictício')")
            c.execute("INSERT INTO fornecedores(nome) VALUES('Fornecedor fictício')")
            c.execute("INSERT INTO produtos(descricao,estoque,preco,custo) VALUES('Produto fictício',10,15,10)")
            c.execute("INSERT INTO titulos(tipo,pessoa,vencimento,valor,valor_baixado) VALUES('Receber','Teste','2099-01-01',600,100)")
            c.execute("INSERT INTO titulos(tipo,pessoa,vencimento,valor,valor_baixado) VALUES('Pagar','Teste','2099-01-01',400,50)")
            c.execute("INSERT INTO fiado(cliente_id,data,tipo,descricao,valor) VALUES(1,'2026-01-01','Compra','Teste',1000)")
            c.execute("CREATE TABLE extra (id INTEGER PRIMARY KEY, valor TEXT)")
            c.execute("INSERT INTO extra VALUES(1,'preservado')")
    sha=hash_file(live)
    unsigned=root/'sem_dados.release'
    with zipfile.ZipFile(unsigned,'w') as z:z.writestr('assets/main.js','teste')
    apk=root/'com_dados.release'
    counts,backup=prepare(live,unsigned,apk,root/'privado')
    assert counts['clientes']==counts['produtos']==counts['fornecedores']==1
    assert hash_file(live)==sha
    with zipfile.ZipFile(apk) as z: (android/'entrada').write_bytes(z.read(ASSET))
    assert hash_file(android/'entrada')==hash_file(backup)
    state=erp.action(android,dict(op='import',label='Computador'));key=state['key']
    h=erp.action(android,dict(op='home',key=key))
    assert h['bank']==700 and h['income']==100 and h['expense']==50 and h['openIn']==500 and h['openOut']==350 and h['fiado']==1000
    assert h['clientes']==h['suppliers']==h['produtos']==1
    with closing(sqlite3.connect(live)) as c,closing(sqlite3.connect(erp.dbpath(android,key))) as new:
        for table in counts:
            quoted='"'+table.replace('"','""')+'"'
            assert c.execute('SELECT * FROM '+quoted).fetchall()==new.execute('SELECT * FROM '+quoted).fetchall(),table
    # Reimportação cria outra base e não perde a anterior.
    with zipfile.ZipFile(apk) as z:(android/'entrada').write_bytes(z.read(ASSET))
    nextkey=erp.action(android,dict(op='import',label='Outra cópia'))['key']
    assert nextkey!=key and erp.dbpath(android,key).exists()
    assert hash_file(live)==sha
    print('OK: copia privada completa, todos os registros iguais, dashboard V052 e base anterior intacta.')
