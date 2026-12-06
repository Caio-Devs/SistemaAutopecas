# BD II – Banco de dados local (MySQL + Workbench)

O site no Render usa o **TiDB Cloud**, que não aceita stored procedures, functions nem triggers.
Por isso, os recursos de BD II ficam aqui e rodam no **MySQL local**, que é onde o professor vê o banco funcionando.
O mesmo sistema roda nos dois: o que muda é só o arquivo `.env`.

## 1. Preparar o MySQL local

1. Instalar o **MySQL Server 8** e o **MySQL Workbench** (o instalador do MySQL traz os dois).
2. Na pasta do projeto, copiar `.env.example` para `.env` e preencher:
   ```
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=<senha do root>
   DB_NAME=autopecas
   DB_SSL=false
   ```
3. No terminal, dentro da pasta do projeto:
   ```
   npm install
   npm run banco -- --recriar
   ```
   Isso cria o banco `autopecas` com todas as tabelas e os dados iniciais.

## 2. Rodar os scripts de BD II (no Workbench, logado como root)

Antes, dê dois cliques no schema `autopecas` (à esquerda, em **Schemas**), para ele ficar em negrito: os arquivos de `database/rotinas` não trazem `USE autopecas`.

Abrir cada arquivo (**File → Open SQL Script**) e executar tudo (raio amarelo), **nesta ordem**:

| Arquivo | O que cria | Regras |
|---|---|---|
| `../rotinas/01.funcoes.sql` | function `fn_situacao_estoque` (Octávio) | RN09, RN12 |
| `../rotinas/02.views.sql` | view `vw_estoque_critico` (Octávio), que usa a function acima | RF28 |
| `01_restricoes_e_indices.sql` | 7 CHECK e 4 índices por data/status | RN01, RN03, RN11, RNF16 |
| `02_views.sql` | mais 4 views de relatório | RF20, RF25, RF26, RF31 |
| `03_funcoes.sql` | mais 2 functions | RN02, RF25 |
| `04_procedures.sql` | 4 procedures (venda com transação, entrada de estoque, anonimização, relatório) | RN02, RN03, RN04, RF11, RF33 |
| `05_triggers.sql` | 3 triggers e a tabela `historico_preco` | RN07, RN09, RN11 |
| `06_usuarios_e_permissoes.sql` | 3 papéis e 3 usuários com GRANT/REVOKE | RN05, RN06 |

Os arquivos de `rotinas` vêm primeiro porque a permissão do `06` e o roteiro `08` usam a view e a function deles. O `01` roda **uma vez** (se rodar de novo, avisa que já existe). Os outros podem ser rodados de novo sem problema.
Se recriar o banco com `npm run banco -- --recriar`, rode todos de novo, na mesma ordem.

## 3. Demonstrar

- `08_demonstracao.sql`: roteiro bloco a bloco (views, functions, venda com COMMIT e ROLLBACK, trigger de alerta, auditoria, CHECK, LGPD, relatório).
- `07_backup_e_restauracao.md`: backup com `mysqldump` e restauração.

## 4. (Opcional) Sistema usando o usuário com menos permissões

Depois do `06`, troque no `.env` `DB_USER=carwear_sistema` e `DB_PASSWORD=` com a senha escolhida, e rode `npm start`.
O sistema funciona normalmente sem permissão de DELETE nem de CREATE.

## Como o banco e o sistema convivem

- O sistema já faz as regras no código (transação na venda, alerta na árvore AVL). As procedures e triggers fazem o mesmo **dentro do banco**, que é o que BD II pede.
- O trigger de alerta e o sistema usam o mesmo texto e nenhum cria alerta se já houver um ativo, então não há duplicação.
- O banco local e o TiDB são **separados**: o que é cadastrado no site não aparece no local, e vice-versa.
