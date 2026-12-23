from contextlib import closing
from datetime import datetime
from pathlib import Path
import os, hashlib, json, shutil, sqlite3, tempfile, zipfile, sys

TABLES=('clientes','produtos','vendas','titulos','fiado','lancamentos_integrados','fornecedores','boletos','estoque_movimentos')

def fingerprint(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest() if hasattr(hashlib,'file_digest') else hashlib.sha256(f.read()).hexdigest()

def inspect(conn):
    if conn.execute('PRAGMA integrity_check').fetchall()!=[('ok',)]:
        raise ValueError('O banco precisa de verificacao. Nenhum dado foi substituido.')
    tables={x[0] for x in conn.execute("select name from sqlite_master where type='table' and name not like 'sqlite_%'")}
    if not set(TABLES+('empresa_config','plano_contas','fiado_auditoria_v047','contab_class_v049')).issubset(tables):
        raise ValueError('Banco diferente da estrutura V052. Confira o usuario do Windows.')
    def count(t):return conn.execute('select count(*) from "'+t.replace('"','""')+'"').fetchone()[0]
    result={t:count(t) for t in tables}
    if not any(result[t] for t in TABLES):
        raise ValueError('Nao encontrei cadastros ou movimentos. Nao gerei um pacote vazio.')
    return result

def prepare(live,dest):
    if not live.is_file():raise FileNotFoundError('Banco da empresa nao localizado em '+str(live))
    dest.mkdir(parents=True,exist_ok=True)
    name='PARA_O_TABLET_'+datetime.now().strftime('%Y%m%d_%H%M%S_%f')
    with tempfile.TemporaryDirectory(dir=dest) as td:
        tmp=Path(td);work=tmp/name;work.mkdir()
        db=tmp/'conta_certa.db'
        with closing(sqlite3.connect(live.resolve().as_uri()+'?mode=ro',uri=True)) as src,closing(sqlite3.connect(db)) as dst:
            src.execute('PRAGMA query_only=ON')
            src.execute('BEGIN')
            before=inspect(src)
            src.backup(dst)
            if inspect(dst)!=before:raise ValueError('Diferenca de registros na copia.')
        if db.stat().st_size>1024**3:raise ValueError('A copia excede 1 GB.')
        z=work/'DADOS_V052.zip'
        with zipfile.ZipFile(z,'x',zipfile.ZIP_DEFLATED) as out:out.write(db,'dados/conta_certa.db')
        with zipfile.ZipFile(z) as f:
            h=hashlib.sha256()
            with f.open('dados/conta_certa.db') as inp:
                for b in iter(lambda:inp.read(1024*1024),b''):h.update(b)
            if h.hexdigest()!=fingerprint(db):raise ValueError('Erro de integridade no arquivo ZIP.')
        out=dest/name;work.rename(out)
        print('Registros conferidos em',len(before),'tabelas.')
        for t in TABLES:print(t,before[t])
        return out

if __name__=='__main__':
    try:
        root=Path(os.environ['LOCALAPPDATA'])/'ContaCertaERP'
        out=prepare(root/'dados'/'conta_certa.db',root/'Exportacoes')
        print('Copie para o tablet somente o ZIP privado de',out)
        print('No aplicativo Android instalado, selecione DADOS_V052.zip sem extrair. Nao envie os dados ao GitHub.')
        if os.name=='nt':os.startfile(out)
    except Exception as exc:
        print('ERRO:',exc)
        sys.exit(1)
