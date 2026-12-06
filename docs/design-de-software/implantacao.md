# Implantação – CarWear

Como o sistema é distribuído e o passo a passo para rodar no computador e no Render.

- Site no ar: **https://carwear-b5g8.onrender.com**
- Código: repositório `SistemaAutopecas`, branch `feat/integracao-final`

## 1. Diagrama de implantação

![Diagrama de implantação](uml/5_implantacao.png)

| Nó | O que roda nele |
|---|---|
| **Computador do usuário** | Navegador com as telas do CarWear: `index.html` e as páginas de cada módulo, com Bootstrap 5, Bootstrap Icons e Chart.js. |
| **Render (Web Service)** | Node.js com a aplicação CarWear (Express, padrão MVC com serviços), que entrega as telas, responde a API em JSON e guarda a árvore AVL de produtos em memória. |
| **TiDB Cloud (Starter)** | Banco compatível com MySQL 8, schema `autopecas`. É o banco do site. |
| **MySQL 8 local** (computador do grupo) | Mesmo schema, mais as views, procedures, functions e triggers de BD II (`database/bd2/`). É o banco das aulas e da apresentação de BD. |

O navegador conversa com a aplicação por **HTTPS**. A aplicação conversa com o banco pela biblioteca **mysql2**: no TiDB, pela porta 4000 com TLS obrigatório; no MySQL local, pela porta 3306.

**Por que dois bancos.** O Render não oferece MySQL gerenciado, então o site usa o TiDB Cloud, que tem plano gratuito. O TiDB não aceita stored procedures, functions nem triggers, então esses recursos ficam no MySQL local. O código é o mesmo nos dois casos: só muda o arquivo `.env`. Os dados dos dois bancos são separados.

## 2. O que precisa estar instalado

| Programa | Versão | Para quê |
|---|---|---|
| Git | qualquer recente | Baixar o projeto |
| Node.js (já vem com o npm) | 20 ou superior | Rodar a aplicação e instalar as dependências |
| MySQL Server | 8.0.16 ou superior | Banco local (os CHECK precisam do 8.0.16) |
| MySQL Workbench | 8 | Ver o banco, abrir `docs/banco-de-dados/modelo-er.mwb` e rodar os scripts de BD II |
| Navegador (Chrome, Edge ou Firefox) | atualizado | Usar o sistema |

## 3. Rodar no computador (MySQL local)

### 3.1 Baixar o projeto

```bash
git clone https://github.com/Caio-Devs/SistemaAutopecas.git
cd SistemaAutopecas
git checkout feat/integracao-final
```

### 3.2 Configurar a conexão

Copiar o `.env.example` para `.env` e preencher:

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=<senha do seu MySQL>
DB_NAME=autopecas
DB_SSL=false
PORT=3000
FORNECEDOR_PADRAO_ID=1
NODE_ENV=development
```

> O `.env` tem senha e **não vai para o GitHub** (está no `.gitignore`).

### 3.3 Instalar, criar o banco e iniciar

```bash
npm install
npm run banco -- --recriar
npm start
```

- `npm run banco` roda `database/schema/01.schema.sql` (13 tabelas) e `database/seed/01.seed.sql` (dados iniciais). Com `-- --recriar`, apaga o banco `autopecas` e cria de novo.
- Ao iniciar, o servidor carrega os produtos na árvore AVL e mostra no terminal quantos foram carregados e o desenho da árvore.

### 3.4 Acessar

Abrir `http://localhost:3000`.

| Usuário | Perfil | Senha |
|---|---|---|
| `admin` | Administrador | `admin123` |
| `operador` | Operador | `operador123` |

No primeiro acesso de cada usuário aparece o aviso de privacidade (LGPD), que precisa ser aceito.

### 3.5 Recursos de BD II

Seguir o [`database/bd2/LEIA-ME.md`](../../database/bd2/LEIA-ME.md): no Workbench, rodar primeiro os 2 arquivos de `database/rotinas`, depois os scripts `01` a `06` de `database/bd2`, e usar o `08_demonstracao.sql` na apresentação. O backup e a restauração estão em `07_backup_e_restauracao.md`.

## 4. Publicar online (Render + TiDB Cloud)

1. **Banco:** no TiDB Cloud, criar um cluster **Starter** (região N. Virginia). Em **Connect**, copiar host, porta (4000), usuário (`prefixo.root`) e gerar a senha.
2. **Criar as tabelas no TiDB:** no `.env` do computador, colocar os dados do TiDB com `DB_PORT=4000` e `DB_SSL=true`, e rodar `npm run banco`. Depois, voltar o `.env` para o MySQL local.
3. **Aplicação:** no Render, criar um **Web Service** ligado ao repositório, com:
   - **Branch:** `feat/integracao-final`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
4. **Variáveis de ambiente** (aba *Environment*):

   | Variável | Valor |
   |---|---|
   | `DB_HOST` | host do TiDB |
   | `DB_PORT` | `4000` |
   | `DB_USER` | `prefixo.root` |
   | `DB_PASSWORD` | senha do TiDB |
   | `DB_NAME` | `autopecas` |
   | `DB_SSL` | `true` |
   | `NODE_ENV` | `production` (o cookie de sessão passa a exigir HTTPS) |
   | `FORNECEDOR_PADRAO_ID` | `1` |

   A porta (`PORT`) o próprio Render informa.
5. **Publicar:** a cada commit na branch, o Render publica de novo. Se o deploy falhar, o site continua na última versão que funcionou; o motivo aparece em **Logs**.

> **Antes de cada commit, rodar `npm test`.** Um erro de sintaxe derruba o deploy.
>
> No plano gratuito, o serviço "dorme" depois de 15 minutos sem acesso e leva cerca de 1 minuto para acordar. Abram o site alguns minutos antes da apresentação.
>
> No TiDB, os códigos novos (`AUTO_INCREMENT`) podem pular números (ex.: P30002). É normal no TiDB: ele reserva faixas de números por servidor.

## 5. Roteiro da demonstração

Seguir o fluxo da seção 4 de [design.md](design.md) e os testes de [testes.md](testes.md):

1. Entrar como `admin`, aceitar o aviso LGPD e mostrar o cadastro de um produto.
2. Entrar como `operador` e fazer uma venda (CT01).
3. Tentar vender mais do que o estoque (CT02).
4. Fazer uma venda que gera alerta (CT03).
5. Mostrar que o Operador não acessa o painel (CT04).
6. Entrar como `admin` e mostrar o painel, os alertas (reposição, previsão de demanda e despesas fora do padrão) e a Curva ABC.
7. No MySQL local, rodar o `database/bd2/08_demonstracao.sql`.
