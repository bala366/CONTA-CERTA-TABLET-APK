# Conta Certa - V061 • Android (celular e tablet)
## Projeto para GitHub, sem dados particulares
A V061 usa o menu recolhível do Android original V048 no celular e o painel V052 do Windows no tablet em paisagem. Mantém a assinatura e o identificador da V060. Não inclui o antigo seed JSON nem banco da empresa.
1. Use uma branch/repositório de teste em sua conta. Envie CC61_Projeto.zip (sem extrair) para a raiz.
2. Substitua o workflow anterior pelo conteúdo de compilar-apk-V061.yml (.github/workflows/main.yml ou android.yml, apenas um fluxo necessário).
3. Em Actions, execute Conta Certa V061. Depois de ficar verde, baixe Conta-Certa-V061-Windows.
4. Extraia TODOS os arquivos do artefato em uma pasta do computador onde está a V052. Não descompacte ferramentas.zip manualmente.
5. Feche o Conta Certa. Execute GERAR_APK_V061.bat, confirme S.
6. O BAT procura %LOCALAPPDATA%\ContaCertaERP\dados\conta_certa.db, cria um backup SQLite consistente por leitura, verifica todas as tabelas, gera uma cópia privada e inclui essa cópia no APK, localmente, antes de assinar. Se o banco não for encontrado, for vazio ou falhar na integridade, o processo para. Não gera APK vazio.
7. Copie o Conta_Certa_V061.apk produzido para o celular/tablet por cabo USB. Abra o arquivo no Android.
8. Na primeira instalação sem dados, o aplicativo abre automaticamente a cópia do computador. Se houver base instalada, o aplicativo pede confirmação para abrir a cópia nova e mantém a base anterior intacta. Em Fazer Backup / Restaurar é possível escolher a base anterior ou importar a cópia do APK manualmente.

**PRIVACIDADE**: o APK produzido no seu Windows contém uma cópia não criptografada do banco da empresa. Ele é somente para seus próprios dispositivos. Não envie esse APK nem backup, banco de dados ou chave ao GitHub, WhatsApp ou outros terceiros. O artefato genérico saído do GitHub NÃO contém seus dados. Guarde o backup separado em %LOCALAPPDATA%\ContaCertaERP\Exportacoes.
**ATUALIZAÇÃO**: se você já tem V060, use a mesma chave local. Não desinstale uma versão anterior com dados. A chave fica em %LOCALAPPDATA%\ContaCertaERP_Assinatura. O Android original V048 usa outro identificador e pode permanecer instalado.
**SINCRONIZAÇÃO**: a cópia representa o momento em que o BAT rodou. Depois disso as bases do Windows, celular e tablet são independentes. Não combine bancos automaticamente.

## Referências e limites
- Menu escuro original do Android V048 (ordem original, ícones e botão ☰) e menu fixo à esquerda no tablet em paisagem.
- Dashboard ref V052: oito indicadores, mesmos totais, painéis, seis ações rápidas, cores e grade de quatro colunas na horizontal. Para equivalência numérica com a V052, o painel denominado “Fluxo de caixa (mês atual)” conserva a fórmula acumulada do Windows, não uma nova fórmula.
- Vendas, fiado, criação de clientes/produtos, alteração de preço auditada, novas receitas/despesas a prazo, OFX, promissórias/recibos, backup e consultas contábeis permanecem. Consultas adicionais: dados da empresa, caixa diário, cheques, inventário, extrato de estoque, livro caixa, auditoria e demais cadastros.
- Não é uma portabilidade integral de todas as telas Tkinter e rotinas fiscais do Windows. As operações de edição, baixa, estorno, conciliação e outros módulos não portados continuam no Windows. O menu apresenta consultas reais, não campos fictícios. O banco integral é preservado.
- O fluxo testa vendas/fiado/PDF/backup, criação de títulos, preço/OFX, cópia privada e comparação dos registros do banco e montagem dos menus. Instalação Android e aspecto no aparelho devem ser conferidos após compilação; a prévia HTML privada usa valores ilustrativos e NÃO grava dados.
