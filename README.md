# CarWear – Sistema de Controle de Estoque e Gestão Inteligente de Autopeças

Projeto Integrador 2026-2 · Bacharelado em Engenharia de Software (4º período) · Faculdade SENAI FATESG

**Site no ar:** https://carwear-b5g8.onrender.com (no primeiro acesso do dia, pode levar cerca de 1 minuto para abrir)

## Objetivo

O CarWear substitui as planilhas e anotações soltas de uma loja de autopeças por um único sistema web. Ele controla produtos, estoque, vendas, clientes, fornecedores e despesas, e gera alertas a partir de regras claras, como o aviso de estoque mínimo e a Curva ABC.

## Como os dados chegam ao sistema

```
Banco de dados (TiDB / MySQL)  →  Árvore AVL (em memória)  →  API  →  Telas
```

- Quando o servidor liga, todos os produtos são lidos do banco e colocados numa **árvore AVL**, com o código do produto como chave.
- As buscas por código (telas de Produtos, Estoque e Vendas) passam pela árvore, em O(log n).
- Toda alteração (cadastro, edição, entrada, saída, venda) é gravada primeiro no banco, dentro de uma **transação**. Depois do `COMMIT`, o produto é lido de novo do banco e atualizado na árvore, para os dois ficarem sempre iguais.

## Funcionalidades

| Módulo | O que faz |
|---|---|
| Login e perfis | Administrador e Operador, senha com bcrypt, sessão de 8 horas, troca de senha temporária |
| Aviso de privacidade (LGPD) | Aparece no primeiro acesso; o uso só é liberado depois do aceite, que fica gravado |
| Controles | O Administrador cria usuários e escolhe o que cada operador pode fazer |
| Dashboard | Faturamento, despesas, estoque crítico, mais vendidos e gráficos |
| Produtos e serviços | Cadastro, edição, pesquisa e inativação |
| Estoque | Entradas, saídas e histórico, sem deixar o estoque negativo; ajuste de estoque só para o Administrador |
| Vendas | Vários itens por venda, baixa automática no estoque, tudo numa transação |
| Clientes | Cadastro, histórico de compras e anonimização (LGPD) |
| Fornecedores e categorias | Cadastro, edição, inativação e reativação; histórico de compras de cada fornecedor, com filtro por período |
| Funcionários | Lista de usuários, perfil, situação e data de cadastro |
| Despesas | Cadastro e edição por categoria |
| Alertas inteligentes | Reposição pelo estoque mínimo, previsão de demanda pela média móvel das vendas (RF32) e despesas fora do padrão (RF24), sempre com dados de entrada, regra e resultado |
| Classificação ABC | Produtos A, B e C pela participação no faturamento, com justificativa |
| Relatórios | Vendas, produtos, estoque, despesas e financeiro, com exportação CSV |

## Tecnologias

| Parte | Tecnologia |
|---|---|
| Servidor | Node.js 20+ com Express (API JSON), padrão MVC com camada de serviços |
| Telas | HTML, CSS e JavaScript com Bootstrap 5, Bootstrap Icons e Chart.js |
| Banco de dados | TiDB Cloud (site) e MySQL 8 (local), acessados pela biblioteca `mysql2` |
| Estrutura de dados | Árvore AVL em JavaScript (`src/estruturas/`) |
| Segurança | bcryptjs, cookie HttpOnly, permissões conferidas no servidor, SQL parametrizado |
| Testes | Executor nativo do Node.js (`node:test`) |
| Hospedagem | Render (Web Service) + TiDB Cloud |

## Como executar no computador

Precisa de **Git**, **Node.js 20+** e **MySQL 8** (com o Workbench, se quiser ver o banco).

1. Baixar o projeto:
   ```bash
   git clone https://github.com/Caio-Devs/SistemaAutopecas.git
   cd SistemaAutopecas
   git checkout feat/integracao-final
   ```
2. Copiar `.env.example` para `.env` e preencher os dados do MySQL local (`DB_HOST=localhost`, `DB_PORT=3306`, `DB_USER`, `DB_PASSWORD`, `DB_SSL=false`).
3. Instalar, criar o banco e iniciar:
   ```bash
   npm install
   npm run banco -- --recriar
   npm start
   ```
4. Abrir http://localhost:3000.

| Usuário | Senha | Perfil |
|---|---|---|
| `admin` | `admin123` | Administrador |
| `operador` | `operador123` | Operador |

O passo a passo completo, inclusive a publicação no Render com o TiDB Cloud, está em [docs/design-de-software/implantacao.md](docs/design-de-software/implantacao.md).

## Banco de dados de BD II (MySQL local)

O TiDB Cloud não aceita stored procedures, functions nem triggers. Por isso, os recursos de BD II ficam em [`database/rotinas/`](database/rotinas/) e [`database/bd2/`](database/bd2/LEIA-ME.md) e rodam no MySQL local, com o mesmo código do sistema:

- 7 restrições CHECK e 4 índices
- 5 views de relatório
- 3 functions e 4 stored procedures (venda com transação, entrada de estoque, anonimização e relatório)
- 3 triggers (alerta de reposição, auditoria de preço e validação de despesa)
- Papéis e usuários com GRANT e REVOKE, backup e restauração
- Roteiro de demonstração: `08_demonstracao.sql`

## Comandos

| Comando | O que faz |
|---|---|
| `npm start` | Inicia o servidor |
| `npm run dev` | Inicia e reinicia sozinho quando um arquivo muda |
| `npm run banco` | Cria o banco, as tabelas e os dados iniciais usando o `.env` (`-- --recriar` apaga e cria de novo) |
| `npm test` | Roda os 85 testes (rodar **antes de cada commit**). Sem o servidor, 77 rodam e os 8 da API ficam pulados; com o servidor ligado, `API_URL=http://localhost:3000 npm test` roda todos |
| `npm run medir` | Mede o desempenho da árvore AVL com 1.000 produtos |
| `node src/teoria-computacao/testes.js` | Testes de Teoria da Computação (lógica, teoria dos números e RSA) |

## API

Todas as rotas começam com `/api`, respondem em JSON e, menos `/saude` e o login, exigem estar logado. Cada rota confere a permissão do perfil no servidor: sem login, 401; sem permissão, 403.

| Grupo | Rotas |
|---|---|
| Autenticação | `POST /auth/login`, `GET /auth/me`, `POST /auth/aceite-lgpd`, `POST /auth/senha`, `POST /auth/logout` |
| Produtos | `GET /produtos`, `GET /produtos/resumo`, `GET /produtos/:id`, `POST /produtos`, `PUT /produtos/:id`, `PATCH /produtos/:id/inativar` |
| Estoque | `GET /estoque`, `GET /estoque/resumo`, `GET /estoque/movimentacoes` (filtros `inicio`, `fim`, `tipo`, `produto`, `fornecedor`), `POST /estoque/entradas`, `POST /estoque/saidas` |
| Vendas | `GET /vendas` (lista das 2.000 mais recentes), `GET /vendas/por-dia` (totais por dia, somados no banco), `GET /vendas/resumo`, `GET /vendas/minhas`, `GET /vendas/:id`, `POST /vendas` |
| Curva ABC | `GET /abc` |
| Clientes | `GET /clientes`, `GET /clientes/resumo`, `GET /clientes/:id`, `GET /clientes/:id/historico`, `POST /clientes`, `PUT /clientes/:id`, `PATCH /clientes/:id/inativar`, `/reativar`, `/anonimizar` |
| Fornecedores | `GET /fornecedores`, `GET /fornecedores/gerenciamento`, `GET /fornecedores/:id`, `POST /fornecedores`, `PUT /fornecedores/:id`, `PATCH /fornecedores/:id/inativar`, `/reativar` |
| Categorias | `GET /categorias`, `GET /categorias/gerenciamento`, `POST /categorias`, `PUT /categorias/:tipo/:id`, `PATCH /categorias/:tipo/:id/inativar`, `/reativar` |
| Despesas | `GET /despesas`, `GET /despesas/categorias`, `POST /despesas`, `PUT /despesas/:id` |
| Alertas | `GET /alertas`, `GET /previsao`, `GET /despesas/anomalias` |
| Usuários | `GET /funcionarios`, `GET /controles`, `POST /controles`, `PUT /controles/:id`, `POST /controles/:id/senha` |
| Árvore AVL | `GET /estrutura/avl` (quantidade, altura, balanceamento e desenho), `POST /estrutura/avl/recarregar` |
| Saúde | `GET /saude` |

## Documentação

| Pasta | Conteúdo |
|---|---|
| [ERS](docs/ERS_CarWear.pdf) | Especificação de requisitos de software (v1.4) |
| [design-de-software](docs/design-de-software/) | [Requisitos](docs/design-de-software/requisitos.md), [design](docs/design-de-software/design.md), [testes](docs/design-de-software/testes.md), [implantação](docs/design-de-software/implantacao.md), diagramas UML e [PDF](docs/design-de-software/pdf/diagramas_uml.pdf) |
| [banco-de-dados](docs/banco-de-dados/) | Documento de banco de dados, DER conceitual e lógico, modelo do Workbench e [evidências do banco rodando local](docs/banco-de-dados/evidencias-local/) |
| [estrutura-de-dados](docs/estrutura-de-dados/) | Relatório técnico da árvore AVL |
| [teoria-da-computacao](docs/teoria-da-computacao/) | Relatório de lógica e criptografia (RSA) |
| [database/bd2](database/bd2/LEIA-ME.md) | Scripts de BD II para o MySQL local |

## Diagramas UML

| Casos de uso | Implantação |
|---|---|
| ![Casos de uso](docs/design-de-software/uml/1_casos_de_uso.png) | ![Implantação](docs/design-de-software/uml/5_implantacao.png) |

Os demais (atividades, sequência e classes) estão em [docs/design-de-software/uml](docs/design-de-software/uml/).

## Estrutura do projeto

```
SistemaAutopecas/
├── server.js              inicia o servidor e monta a árvore AVL a partir do banco
├── package.json           dependências e comandos
├── .env.example           modelo das configurações (copiar para .env)
├── src/
│   ├── config/            conexão com o banco, transações e colunas automáticas
│   ├── estruturas/        ArvoreAVL.js e NoAVL.js
│   ├── services/          regras de negócio, login e a árvore carregada
│   ├── models/            comandos SQL de cada tabela
│   ├── controllers/       recebem o pedido e devolvem a resposta
│   ├── routes/            rotas da API e do login
│   ├── middlewares/       permissões, banco disponível e tratamento de erros
│   ├── utils/             código de exibição (P001, S001) e erros de negócio
│   ├── teoria-computacao/ lógica, teoria dos números e RSA
│   ├── views/             index.html, login e pages/ (telas de cada módulo)
│   └── public/            css/ e js/ (api.js, layout.js e paginas/)
├── database/
│   ├── schema/            01.schema.sql (tabelas)
│   ├── seed/              01.seed.sql (dados iniciais)
│   ├── rotinas/           function e view do estoque crítico (MySQL local)
│   ├── bd2/               views, procedures, functions, triggers e permissões
│   └── instalar.js        usado pelo npm run banco
├── tests/                 testes e medição de desempenho da árvore AVL
└── docs/                  documentação de cada disciplina
```

## Integrantes

| Integrante | Responsabilidades |
|---|---|
| Caio Gabriel Honorato | Integração, vendas, clientes, Curva ABC e implantação |
| Gustavo Alves Queiroz | Login, categorias e banco de dados |
| João Pedro Moreira Costa | Teoria da Computação, despesas, alertas e controles |
| Matheus Borges | Design, fornecedores e relatórios |
| Octávio Freire | Banco de dados e ERS |
