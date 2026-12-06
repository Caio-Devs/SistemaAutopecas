# ERS – Especificação de Requisitos de Software – CarWear

## Histórico de revisões

| Versão | Data | Autor | Descrição da alteração |
| --- | --- | --- | --- |
| 1.0 | 25/11/2026 | Octávio Freire | Versão inicial do documento |
| 1.1 | 03/12/2026 | Equipe CarWear | Preenchimento completo a partir dos requisitos do projeto e do sistema implementado; situação de cada requisito |
| 1.2 | 04/12/2026 | Equipe CarWear | RF24 (despesas anormais) e RF32 (previsão de demanda) implementados |
| 1.3 | 06/12/2026 | Equipe CarWear | RNF09 e RNF10 medidos com 1.000 produtos e 10.000 vendas; backup e restauração testados (RNF15) |

## 1. Introdução

Este documento especifica **o que** o sistema CarWear deve fazer, sem definir **como** será implementado.

### 1.1 Propósito

Registrar as definições, referências e requisitos do CarWear. Escrito para a equipe de desenvolvimento, usuários, testadores e professores orientadores.

### 1.2 Escopo

- **Nome do produto:** CarWear – Sistema de Controle de Estoque e Gestão Inteligente de Autopeças.
- **O sistema fará:** registrar e gerenciar perfis, usuários, produtos e serviços, categorias de produto e de despesa, fornecedores, clientes, movimentações de estoque, vendas e itens de venda, despesas e alertas; mostrar painel gerencial, Curva ABC e relatórios; aplicar a LGPD (aviso de privacidade e anonimização de clientes).
- **O sistema não fará:** emissão de nota fiscal; integração com meios de pagamento; inteligência artificial generativa ou chatbot; atendimento a várias lojas ou empresas no mesmo sistema; aplicativo para celular (o sistema é web).
- **Objetivos e benefícios:** substituir as planilhas e anotações soltas da microempresa fictícia "CarWear" por uma aplicação única de cadastros, estoque, vendas, despesas e indicadores, com alertas e recomendações baseados em regras transparentes.

### 1.3 Definições, siglas e abreviações

| Termo | Definição |
| --- | --- |
| ERS | Especificação de Requisitos de Software |
| RF | Requisito Funcional |
| RNF | Requisito Não Funcional |
| RN | Regra de Negócio |
| UC | Caso de Uso (Use Case) |
| CT | Caso de Teste |
| API | Interface de Programação de Aplicações |
| LGPD | Lei Geral de Proteção de Dados (Lei nº 13.709/2018) |
| Produto físico | Peça com saldo em estoque (ex.: filtro de óleo) |
| Serviço | Item vendido sem estoque (ex.: troca de óleo) |
| Estoque mínimo | Quantidade a partir da qual o produto precisa ser reposto |
| Movimentação | Registro de entrada ou saída de estoque com tipo, motivo, quantidade, usuário e data |
| Curva ABC | Classificação dos produtos pela participação no faturamento: A (até 80%), B (até 95%) e C (restante) |
| Anonimização | Troca dos dados pessoais do cliente por um texto genérico, mantendo as vendas no histórico |
| Árvore AVL | Árvore binária de busca balanceada usada para guardar os produtos em memória |

### 1.4 Referências

- Projeto Integrador 2026-2 – Engenharia de Software, 4º período (PI2026-2 ENG4-T2), Faculdade SENAI FATESG.
- ISO/IEC/IEEE 29148:2018 – Engenharia de requisitos (estrutura deste documento).
- Lei nº 13.709/2018 – Lei Geral de Proteção de Dados Pessoais (LGPD).
- Documentos do projeto: `docs/design-de-software/requisitos.md` (histórias de usuário), `design.md`, `testes.md` e `docs/banco-de-dados/`.

### 1.5 Visão geral do documento

A seção 2 descreve o produto de forma geral. As seções 3 a 6 detalham os requisitos funcionais, não funcionais, regras de negócio e interfaces. A seção 7 reúne atores e casos de uso, e a seção 8 mostra a rastreabilidade entre requisitos e testes.

## 2. Descrição geral

### 2.1 Perspectiva do produto

O sistema é novo e independente. Ele centraliza as operações da loja, que antes eram feitas em planilhas. É uma aplicação web: o navegador mostra as telas, um servidor Node.js aplica as regras e um banco relacional guarda os dados.

### 2.2 Funções do produto (resumo)

- Autenticar usuários e controlar o acesso por perfil.
- Cadastrar e gerenciar produtos, serviços, categorias, clientes, fornecedores e funcionários.
- Controlar o estoque por entradas e saídas, com estoque mínimo.
- Registrar vendas com baixa automática no estoque.
- Registrar e editar despesas.
- Mostrar painel gerencial, alertas de reposição e Curva ABC.
- Emitir relatórios gerenciais com exportação em CSV.
- Aplicar a LGPD: aviso de privacidade e anonimização de clientes.

### 2.3 Perfis de usuário

| Perfil | Descrição | Conhecimento técnico |
| --- | --- | --- |
| Administrador | Dono ou gerente. Acesso total: usuários, cadastros sensíveis, despesas, painel, relatórios e LGPD | Médio |
| Operador | Vendedor de balcão. Registra vendas, consulta produtos e estoque, movimenta estoque e cadastra clientes, conforme as permissões que o Administrador liberar | Básico |

### 2.4 Ambiente operacional

- Aplicação web acessada pelo navegador (Chrome, Edge ou Firefox atualizados), em computador ou celular.
- Servidor Node.js 20 hospedado no Render; banco TiDB Cloud (compatível com MySQL 8).
- Para desenvolvimento e para a disciplina de Banco de Dados, o mesmo sistema roda com MySQL 8 local.

### 2.5 Restrições

- Banco de dados relacional (MySQL 8 ou compatível) e uma aplicação simples (RNF21).
- Uso obrigatório de uma árvore AVL para os produtos (Estrutura de Dados II).
- Prazo: semestre 2026-2; orçamento zero (planos gratuitos do Render e do TiDB Cloud).
- Conformidade com a LGPD.

### 2.6 Premissas e dependências

- **Premissa:** os usuários têm acesso à internet e a um navegador atualizado.
- **Premissa:** a loja tem um único estabelecimento.
- **Dependência:** serviços Render (hospedagem) e TiDB Cloud (banco) disponíveis no plano gratuito.
- **Dependência:** bibliotecas de terceiros (Express, mysql2, bcryptjs, Bootstrap, Chart.js).

## 3. Requisitos funcionais

Prioridade: **Essencial** (mínimo exigido pelo PI) ou **Desejável** (extra). A coluna Situação mostra o estado em 03/12/2026.

### 3.1 Lista resumida

| ID | Requisito | Descrição | Prioridade | Caso de uso | Situação |
| --- | --- | --- | --- | --- | --- |
| RF01 | Autenticar usuário | O sistema deve permitir o acesso com login e senha. | Essencial | UC01 | Implementado |
| RF02 | Aplicar perfis | O sistema deve aplicar os perfis Administrador e Operador em todas as funções. | Essencial | UC01 | Implementado |
| RF03 | Gerenciar usuários | O sistema deve permitir que o Administrador crie usuários, ative ou desative operadores, escolha suas permissões e redefina a senha. | Desejável | UC20 | Implementado |
| RF04 | Encerrar sessão | O sistema deve permitir sair do sistema (logout). | Desejável | UC01 | Implementado |
| RF05 | Manter produtos | O sistema deve permitir cadastrar, editar, consultar e inativar produtos e serviços. | Essencial | UC08 | Implementado |
| RF06 | Manter categorias | O sistema deve permitir cadastrar, renomear, inativar e reativar categorias de produto e de despesa. | Essencial | UC09 | Implementado |
| RF07 | Manter clientes | O sistema deve permitir cadastrar, editar, consultar, inativar e reativar clientes. | Essencial | UC07 | Implementado |
| RF08 | Manter fornecedores | O sistema deve permitir cadastrar, editar, consultar, inativar e reativar fornecedores. | Essencial | UC10 | Implementado |
| RF09 | Inativar em vez de excluir | O sistema deve inativar, e não excluir, registros usados em vendas. | Essencial | UC07, UC08, UC10 | Implementado |
| RF10 | Aviso de privacidade | O sistema deve mostrar o aviso de privacidade (LGPD) no primeiro acesso e registrar a data e a hora do aceite. | Essencial | UC19 | Implementado |
| RF11 | Entrada de estoque | O sistema deve registrar entrada de estoque com produto, quantidade, fornecedor e motivo. | Essencial | UC06 | Implementado |
| RF12 | Saída manual de estoque | O sistema deve registrar saída de estoque por perda ou ajuste, sem deixar o estoque negativo. | Essencial | UC06, UC11 | Implementado |
| RF13 | Consultar estoque | O sistema deve mostrar a quantidade atual de cada produto físico. | Essencial | UC05 | Implementado |
| RF14 | Estoque mínimo | O sistema deve permitir definir o estoque mínimo de cada produto físico. | Essencial | UC08 | Implementado |
| RF15 | Histórico de movimentações | O sistema deve listar as movimentações com filtros por período, tipo e produto. | Desejável | UC12 | Implementado |
| RF16 | Registrar venda | O sistema deve registrar a venda com itens, quantidades, preços, total e data. | Essencial | UC02 | Implementado |
| RF17 | Cliente na venda | O sistema deve permitir vincular um cliente à venda, ou vender no balcão sem cliente. | Desejável | UC02 | Implementado |
| RF18 | Bloquear venda sem estoque | O sistema deve bloquear a venda de produto físico sem estoque suficiente. | Essencial | UC03 | Implementado |
| RF19 | Baixa automática | O sistema deve dar baixa no estoque ao confirmar a venda, na mesma transação. | Essencial | UC04 | Implementado |
| RF20 | Histórico de vendas | O sistema deve listar as vendas com itens e total; o Operador vê só as próprias. | Essencial | UC02 | Implementado |
| RF22 | Registrar despesa | O sistema deve registrar despesa com categoria, valor, data e descrição. | Essencial | UC14 | Implementado |
| RF23 | Editar e consultar despesas | O sistema deve permitir editar e consultar despesas com filtro por período e categoria. | Essencial | UC14 | Implementado |
| RF24 | Despesas anormais | O sistema deve alertar despesas mais de 50% acima da média da mesma categoria nos 3 meses anteriores (mínimo de 3 despesas no período). | Desejável | UC16 | Implementado |
| RF25 | Faturamento por período | O sistema deve mostrar o faturamento de um período. | Essencial | UC15 | Implementado |
| RF26 | Despesas por período | O sistema deve mostrar as despesas de um período, por categoria. | Essencial | UC15 | Implementado |
| RF27 | Mais vendidos | O sistema deve listar os produtos mais vendidos. | Essencial | UC15 | Implementado |
| RF28 | Estoque crítico | O sistema deve listar os produtos no estoque mínimo ou abaixo dele. | Essencial | UC15, UC16 | Implementado |
| RF29 | Saldo do período | O sistema deve mostrar faturamento menos despesas no período. | Desejável | UC17 | Implementado (relatório financeiro) |
| RF30 | Alerta de reposição | O sistema deve gerar alerta de reposição com a quantidade sugerida. | Essencial | UC16 | Implementado |
| RF31 | Curva ABC | O sistema deve classificar os produtos em A, B e C pela participação no faturamento. | Essencial | UC21 | Implementado |
| RF32 | Previsão de demanda | O sistema deve prever a demanda dos próximos 30 dias pela média móvel das vendas dos 3 últimos períodos de 30 dias e sugerir a compra. | Desejável | UC16 | Implementado |
| RF33 | Anonimizar cliente | O sistema deve anonimizar os dados de um cliente a pedido, mantendo as vendas. | Essencial | UC18 | Implementado |
| RF34 | Justificativa | O sistema deve mostrar os dados de entrada, a regra e o resultado de cada alerta e da Curva ABC. | Essencial | UC16, UC21 | Implementado |
| RF35 | Recalcular alertas | O sistema deve recalcular os alertas a cada venda ou movimentação. | Essencial | UC16 | Implementado |
| RF37 | Filtros | O sistema deve oferecer filtros por período, categoria, produto e cliente nas consultas. | Essencial | UC17 | Implementado |
| RF38 | Relatório de vendas | O sistema deve gerar relatório de vendas por período e por produto. | Essencial | UC17 | Implementado |
| RF39 | Estoque crítico com ABC | O sistema deve gerar relatório de estoque crítico com a classe ABC de cada produto. | Essencial | UC17 | Implementado |
| RF40 | Exportar relatórios | O sistema deve exportar os relatórios em CSV. | Desejável | UC17 | Implementado (CSV) |
| RF41 | Árvore AVL | O sistema deve carregar os produtos do banco numa árvore AVL e usá-la nas buscas por código. | Essencial | UC05 | Implementado |

Os IDs RF21 e RF36 foram removidos em versões anteriores e não são reaproveitados.

### 3.2 Fichas detalhadas

| Campo | RF16 – Registrar venda |
| --- | --- |
| Descrição | O sistema deve registrar a venda com itens, quantidades, preços, total e data. |
| Ator | Operador (ou Administrador) |
| Prioridade | Essencial |
| Pré-condições | Usuário autenticado com a permissão "registrar venda". |
| Entradas | Cliente (opcional) e, para cada item, o código do produto e a quantidade. |
| Fluxo principal | 1. O ator abre Nova venda. 2. Informa o código e a quantidade de cada item; o sistema mostra descrição, preço, estoque e subtotal. 3. O ator confirma. 4. O sistema grava a venda, os itens, a baixa no estoque e as movimentações numa transação. 5. O sistema mostra o número e o total da venda e os alertas de reposição gerados. |
| Fluxos alternativos e exceções | Quantidade maior que o estoque: o item não entra e aparece "Estoque insuficiente". Produto inativo ou inexistente: a venda é recusada. Cliente inativo: a venda é recusada. Qualquer erro na gravação: nada é gravado (ROLLBACK). |
| Saídas | Venda registrada, estoque atualizado e mensagem de confirmação. |
| Pós-condições | A venda aparece no histórico; o estoque e a árvore AVL têm o novo saldo. |
| Regras de negócio | RN02, RN03, RN04, RN12 |
| Critério de aceitação | Dado o produto P001 com 25 unidades, quando o operador vender 3, então a venda é gravada com total 3 × preço e o estoque fica 22 (CT01). |

| Campo | RF10 – Aviso de privacidade |
| --- | --- |
| Descrição | O sistema deve mostrar o aviso de privacidade no primeiro acesso e registrar o aceite. |
| Ator | Administrador e Operador |
| Prioridade | Essencial |
| Pré-condições | Usuário autenticado que ainda não aceitou o aviso. |
| Entradas | Clique em "Li e aceito" ou "Sair". |
| Fluxo principal | 1. O usuário entra. 2. O sistema mostra o aviso, que não fecha com Esc nem com clique fora. 3. O usuário clica em "Li e aceito". 4. O sistema grava a data e a hora em `usuarios.data_aceite_lgpd` e libera o uso. |
| Fluxos alternativos e exceções | O usuário clica em "Sair": a sessão é encerrada e nada é gravado. |
| Saídas | Aceite registrado. |
| Pós-condições | O aviso não aparece mais para esse usuário. |
| Regras de negócio | RN08 |
| Critério de aceitação | Dado um usuário que nunca aceitou, quando ele entrar, então vê o aviso; depois de aceitar e recarregar a página, o aviso não aparece mais. |

| Campo | RF33 – Anonimizar cliente |
| --- | --- |
| Descrição | O sistema deve anonimizar os dados de um cliente a pedido, mantendo as vendas. |
| Ator | Administrador |
| Prioridade | Essencial |
| Pré-condições | Administrador autenticado; cliente cadastrado. |
| Entradas | Cliente escolhido e confirmação. |
| Fluxo principal | 1. O administrador escolhe o cliente e clica em Anonimizar. 2. O sistema pede confirmação. 3. O nome vira "Cliente anonimizado #id", o telefone é apagado e o cliente fica inativo. |
| Fluxos alternativos e exceções | Operador tenta anonimizar: o servidor recusa com "Acesso não permitido para este perfil". |
| Saídas | Cliente anonimizado. |
| Pós-condições | As vendas continuam no histórico sem identificar a pessoa; o cliente não pode mais ser editado. |
| Regras de negócio | RN06, RN08 |
| Critério de aceitação | Dado um cliente com vendas, quando o administrador anonimizar, então nome e telefone somem e as vendas continuam no relatório. |

## 4. Requisitos não funcionais

| ID | Categoria | Requisito | Como verificar | Situação |
| --- | --- | --- | --- | --- |
| RNF01 | Segurança | As senhas devem ser guardadas com hash e salt (bcrypt), nunca em texto puro. | Inspeção da coluna `senha_hash` | Atendido |
| RNF02 | Segurança | As permissões devem ser verificadas no servidor em todas as rotas. | CT04: rota de Administrador acessada pelo Operador responde 403 | Atendido |
| RNF03 | Segurança | Todas as consultas SQL devem ser parametrizadas. | Revisão dos models | Atendido |
| RNF05 | Segurança | As mensagens de erro não devem mostrar detalhes internos (SQL, nomes de tabela). | Forçar um erro e ver a resposta ("Erro interno no servidor") | Atendido |
| RNF06 | Privacidade (LGPD) | O sistema deve coletar dos clientes só nome e telefone. | Inspeção da tabela `clientes` | Atendido |
| RNF07 | Privacidade (LGPD) | Dados pessoais de clientes devem ser acessíveis só a perfis autorizados. | Testes de autorização | Atendido |
| RNF09 | Desempenho | As telas principais devem responder em até 2 s com 1.000 produtos e 10.000 vendas. | `npm run medir` e teste com massa de dados | Atendido: telas e relatórios entre 3 ms e 0,9 s (testes.md, seção Desempenho) |
| RNF10 | Desempenho | O painel deve responder em até 3 s com o mesmo volume. | Teste com massa de dados | Atendido: painel completo em 0,15 s (testes.md, seção Desempenho) |
| RNF11 | Usabilidade | Uma venda deve ser registrada em até 5 interações principais. | Contagem no fluxo: abrir, produto, quantidade, adicionar, confirmar | Atendido |
| RNF12 | Usabilidade | As mensagens de validação devem dizer o que corrigir. | CT02 | Atendido |
| RNF14 | Confiabilidade | Venda e baixa do estoque devem seguir as propriedades ACID. | CT02: nada é gravado quando a venda falha | Atendido |
| RNF15 | Backup | Backup diário (RPO 24 h) e recuperação em até 4 h (RTO), testada. | Procedimento em `database/bd2/07_backup_e_restauracao.md` | Atendido: backup e restauração testados no MySQL local em 06/12/2026 (restauração em 0,5 s); o TiDB faz backup automático |
| RNF16 | Integridade | PK, FK, NOT NULL e CHECK no banco. | `database/bd2/01_restricoes_e_indices.sql` | Atendido no MySQL local |
| RNF18 | Manutenibilidade | Código em camadas (MVC com serviços) e versionado no Git. | Estrutura do repositório | Atendido |
| RNF19 | Documentação | Documentação no repositório, com `README.md`. | Pasta `docs/` e README | Atendido |
| RNF21 | Simplicidade | Um único banco relacional e uma aplicação simples. | Diagrama de implantação | Atendido |
| RNF23 | Carga inicial | Carga inicial por script SQL. | `npm run banco` | Atendido |

## 5. Regras de negócio

| ID | Regra | Origem |
| --- | --- | --- |
| RN01 | Todo produto tem identificador único, descrição, preço de venda não negativo e categoria. | Loja |
| RN02 | Toda venda tem pelo menos um item, e o total é a soma dos subtotais. | Loja |
| RN03 | Produto físico não pode ficar com estoque negativo depois de uma venda; a tentativa é bloqueada com mensagem clara. | Loja |
| RN04 | A confirmação da venda e a baixa do estoque acontecem na mesma transação do banco. | Loja e requisito do PI |
| RN05 | Só usuários autenticados e autorizados alteram cadastros sensíveis e veem informações gerenciais. | Loja |
| RN06 | Registro usado em uma venda não é excluído; ele é inativado para não quebrar o histórico. | Loja |
| RN07 | Alertas e recomendações são recalculados quando os dados mudam. | Requisito do PI |
| RN08 | Senhas são guardadas com hash e salt; dados pessoais seguem a LGPD. | LGPD |
| RN09 | Se `estoque_atual ≤ estoque_minimo`, o sistema gera uma recomendação de reposição. | Loja |
| RN10 | Toda recomendação mostra os dados de entrada, a regra aplicada e o resultado. | Requisito do PI |
| RN11 | Toda despesa tem categoria válida, valor maior que zero, data e descrição. | Loja |
| RN12 | Serviços não têm saldo de estoque; só produtos físicos têm quantidade e estoque mínimo. | Loja |

## 6. Interfaces externas

| Tipo | Descrição | Detalhes |
| --- | --- | --- |
| Interface com o usuário | Telas web em português do Brasil, com menu lateral e cards | Bootstrap 5, responsiva (computador e celular), ícones Bootstrap Icons, gráficos Chart.js |
| Interface de hardware | Nenhuma específica | Funciona em qualquer computador ou celular com navegador |
| Interface de software | Banco de dados relacional | TiDB Cloud (site) ou MySQL 8 (local), acessado pela biblioteca mysql2 |
| Interface de comunicação | Navegador ↔ servidor ↔ banco | HTTPS; API REST com JSON; banco por TCP (4000 com TLS no TiDB, 3306 no MySQL local) |

## 7. Modelos e casos de uso

O diagrama de casos de uso está em `docs/design-de-software/uml/1_casos_de_uso.png`. Os diagramas de atividades, sequência, classes e implantação estão na mesma pasta; o modelo do banco está em `docs/banco-de-dados/`.

### 7.1 Atores

| Ator | Descrição |
| --- | --- |
| Administrador | Dono ou gerente. Herda tudo o que o Operador faz e gerencia usuários, cadastros, despesas, painel, relatórios e LGPD. |
| Operador | Vendedor de balcão. Executa as rotinas do dia a dia, conforme as permissões liberadas. |

### 7.2 Lista de casos de uso

| ID | Caso de uso | Ator principal | Requisitos relacionados |
| --- | --- | --- | --- |
| UC01 | Fazer login | Operador | RF01, RF02, RF04, RNF01, RNF02 |
| UC02 | Registrar venda | Operador | RF16, RF17, RF20, RN02, RN04 |
| UC03 | Verificar estoque disponível | Operador (incluído em UC02) | RF18, RN03 |
| UC04 | Dar baixa no estoque | Operador (incluído em UC02) | RF19, RN04, RN12 |
| UC05 | Consultar produtos e estoque | Operador | RF13, RF41 |
| UC06 | Registrar entrada/saída de estoque | Operador | RF11, RF12 |
| UC07 | Manter clientes | Operador | RF07, RF09 |
| UC08 | Manter produtos | Administrador | RF05, RF09, RF14, RN01 |
| UC09 | Manter categorias | Administrador | RF06 |
| UC10 | Manter fornecedores | Administrador | RF08, RF09 |
| UC11 | Ajustar estoque | Administrador | RF12, RN03 |
| UC12 | Consultar histórico de movimentações | Administrador | RF15, RF37 |
| UC13 | Manter funcionários | Administrador | RF03 |
| UC14 | Registrar despesas | Administrador | RF22, RF23, RN11 |
| UC15 | Ver painel gerencial | Administrador | RF25 a RF28, RN05 |
| UC16 | Ver alertas e recomendações | Operador | RF30, RF34, RF35, RN09, RN10 |
| UC17 | Gerar relatórios | Administrador | RF29, RF37 a RF40 |
| UC18 | Anonimizar cliente (LGPD) | Administrador | RF33, RN08 |
| UC19 | Aceitar aviso de privacidade (LGPD) | Operador (extensão de UC01) | RF10 |
| UC20 | Controlar acesso de operadores | Administrador | RF03, RNF02 |
| UC21 | Consultar Curva ABC | Administrador | RF31, RF34 |

## 8. Matriz de rastreabilidade e critérios de aceitação

Os casos de teste estão em `docs/design-de-software/testes.md`, executados em 03/12/2026.

| Requisito | Origem | Caso de uso | Caso de teste | Situação |
| --- | --- | --- | --- | --- |
| RF16, RF19 | Requisito do PI (venda com baixa) | UC02, UC04 | CT01 | Passou |
| RF18, RNF14 | RN03 e RN04 | UC03 | CT02 | Passou |
| RF30, RF34, RF35 | RN07, RN09, RN10 | UC16 | CT03 | Passou |
| RF02, RNF02 | RN05 | UC01, UC15 | CT04 | Passou |
| RF41 | Estrutura de Dados II | UC05 | `npm test` (testes da árvore AVL) | Passou |
| RF31 | Requisito do PI (funcionalidade inteligente) | UC21 | `npm test` (Curva ABC) | Passou |
| RF24, RF32 | Funcionalidades inteligentes desejáveis | UC16 | `npm test` (`tests/inteligencia.test.js`) | Passou |
| RF10 | LGPD | UC19 | Teste no navegador (aviso, aceite e recarga) | Passou |
| RNF15, RNF16 | Banco de Dados II | – | `database/bd2/08_demonstracao.sql` | Passou |
| RNF09, RNF10 | Desempenho | – | Medição com 1.000 produtos e 10.000 vendas (testes.md) | Passou |

### Critérios de aceitação

- **Dado** o produto P001 com 25 unidades e preço R$ 35,90, **quando** o operador vender 3 unidades, **então** a venda é gravada com total R$ 107,70 e o estoque fica 22.
- **Dado** o produto P001 com 22 unidades, **quando** o operador tentar vender 30, **então** aparece "Estoque insuficiente" e nada é gravado.
- **Dado** o produto P001 com 22 unidades e mínimo 10, **quando** o operador vender 12, **então** o estoque fica 10 e é gerado um alerta ATIVO com dados de entrada, regra e resultado.
- **Dado** um usuário Operador, **quando** ele acessar `/api/abc` ou `/api/despesas`, **então** o servidor responde "Acesso não permitido para este perfil".
- **Dado** um usuário que nunca aceitou o aviso de privacidade, **quando** ele entrar, **então** o sistema só libera o uso depois do aceite e grava a data.
