"""Executado somente no computador do dono, após compilar. ZIP e APK são privados."""
from pathlib import Path
from contextlib import closing
import datetime, os, sqlite3, tempfile, zipfile, hashlib, shutil, sys
TABLES=('clientes','produtos','fornecedores','bancos','titulos','fiado','vendas','plano_contas','centros_custo','lancamentos_integrados','boletos','estoque_movimentos','empresa_config','fiado_auditoria_v047','contab_class_v049')
ASSET='assets/initial_db.zip'
LIMIT=800*1024*1024

def hash_file(path):
    h=hashlib.sha256()
    with Path(path).open('rb') as f:
        for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
    return h.hexdigest()

def inspect(c):
    if c.execute('PRAGMA integrity_check').fetchall()!=[('ok',)]:raise ValueError('Banco com falha de integridade. Nenhum dado foi alterado.')
    tables=[r[0] for r in c.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")]
    if not set(TABLES).issubset(tables):raise ValueError('Banco nao corresponde a versao V052. Confira a instalacao.')
    if c.execute("SELECT count(*) FROM sqlite_master WHERE type IN ('trigger','view') OR upper(sql) LIKE 'CREATE VIRTUAL%'").fetchone()[0]:raise ValueError('Banco tem extensoes nao previstas. Nao foi modificado.')
    counts={t:c.execute('SELECT count(*) FROM "'+t.replace('"','""')+'"').fetchone()[0] for t in tables}
    if not any(counts[k] for k in ('clientes','produtos','fiado','vendas','titulos')):raise ValueError('Banco vazio. Abra o Conta Certa correto e confira os dados.')
    return counts

def prepare(live, unsigned, dest, exports):
    live, unsigned, dest, exports=map(Path,(live,unsigned,dest,exports))
    if not live.is_file():raise FileNotFoundError('Banco original nao localizado: '+str(live))
    if not unsigned.is_file():raise FileNotFoundError('APK compilado nao localizado: '+str(unsigned))
    if live.stat().st_size>LIMIT:raise ValueError('Banco acima do limite de 800MB; a transferencia deve ser separada.')
    if dest.exists():raise FileExistsError('Arquivo temporario ja existe.')
    exports.mkdir(parents=True,exist_ok=True)
    zpath=exports/('DADOS_V052_'+datetime.datetime.now().strftime('%Y%m%d_%H%M%S_%f')+'.zip')
    with tempfile.TemporaryDirectory(dir=dest.parent) as d:
        tmp=Path(d);db=tmp/'conta_certa.db';packed=tmp/'base.zip';apk=tmp/'com_dados.release'
        with closing(sqlite3.connect(live.resolve().as_uri()+'?mode=ro',uri=True)) as src,closing(sqlite3.connect(db)) as clone:
            src.execute('PRAGMA query_only=ON')
            src.execute('BEGIN')
            before=inspect(src)
            src.backup(clone)
            if inspect(clone)!=before:raise ValueError('Quantidade de registros divergiu. Nao foi gerado APK.')
        if db.stat().st_size>LIMIT:raise ValueError('Copia acima do limite de 800MB.')
        with zipfile.ZipFile(packed,'x',zipfile.ZIP_DEFLATED) as z:z.write(db,'dados/conta_certa.db')
        with zipfile.ZipFile(packed) as z:
            h=hashlib.sha256()
            with z.open('dados/conta_certa.db') as f:
                for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
            if h.hexdigest()!=hash_file(db):raise ValueError('Falha de integridade no ZIP privado.')
        shutil.copyfile(unsigned,apk)
        with zipfile.ZipFile(unsigned) as z:
            if ASSET in z.namelist() or any(n.startswith('META-INF/') and n.endswith(('.RSA','.DSA','.EC')) for n in z.namelist()):
                raise ValueError('Use somente o APK original sem assinatura e sem dados, compilado pelo GitHub.')
            offsets={i.filename:i.header_offset for i in z.infolist()}
        # Append a compressed asset without rewriting existing local entries; native libraries retain their alignment.
        with zipfile.ZipFile(apk,'a',zipfile.ZIP_DEFLATED) as z:z.write(packed,ASSET)
        with zipfile.ZipFile(apk) as z:
            assert all(z.getinfo(n).header_offset==o for n,o in offsets.items())
            h=hashlib.sha256()
            with z.open(ASSET) as f:
                for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
            if h.hexdigest()!=hash_file(packed):raise ValueError('Falha ao anexar a copia ao APK.')
        with zpath.open('xb') as f,packed.open('rb') as src:shutil.copyfileobj(src,f)
        apk.replace(dest)
    print('Copia validada: '+str(len(before))+' tabelas preservadas.')
    for t in ('clientes','fornecedores','produtos','bancos','titulos','fiado','vendas'):print(t+': '+str(before[t]))
    print('Backup privado: '+str(zpath))
    return before,zpath

if __name__=='__main__':
    try:
        original=Path(os.environ['LOCALAPPDATA'])/'ContaCertaERP'/'dados'/'conta_certa.db'
        exports=original.parent.parent/'Exportacoes'
        prepare(original,Path(sys.argv[1]),Path(sys.argv[2]),exports)
    except Exception as exc:
        print('ERRO: '+str(exc),file=sys.stderr)
        sys.exit(1)
