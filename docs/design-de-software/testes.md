# Testes – CarWear

Testes do fluxo principal (registrar venda), com cenários de sucesso e de rejeição por regra de negócio. Cada teste indica as histórias de usuário e os critérios de aceitação verificados, e o resultado obtido.

As histórias estão em [requisitos.md](requisitos.md).

## Dados usados nos testes

| Código (`id_produto`) | Descrição | Tipo | Preço | Estoque inicial | Estoque mínimo |
|---|---|---|---|---|---|
| 1 (P001) | Filtro de óleo | FISICO | R$ 35,90 | 25 | 10 |

São os dados iniciais do `database/seed/01.seed.sql` (`npm run banco -- --recriar`).

Usuários: `admin` / `admin123` (perfil Administrador) e `operador` / `operador123` (perfil Operador).

Executados em 03/12/2026, no sistema rodando com MySQL 8 local, em sequência (cada teste parte do estado deixado pelo anterior).

---

## CT01 – Registrar venda com estoque suficiente (sucesso)

- **Histórias:** HU16 – Data da venda e baixa automática no estoque; HU15 – Subtotais e total
- **Critérios de aceitação verificados:** "Ao confirmar, o estoque de cada produto físico diminui na quantidade vendida, e cada baixa fica registrada como movimentação SAIDA / VENDA" (HU16) e "Total = soma dos subtotais" (HU15).
- **Regras:** RN02, RN04

**Passos**
1. Entrar como `operador`.
2. Abrir **Vendas → Nova venda** e informar o produto P001, quantidade 3.
3. Confirmar a venda.

**Resultado esperado**
- Uma linha nova em `vendas` com `valor_total` = R$ 107,70 (3 × R$ 35,90) e uma linha em `item_venda` com `preco_unitario` = R$ 35,90.
- O `estoque_atual` do produto 1 passa de 25 para 22.
- Uma linha nova em `movimentacao_estoque` com tipo SAIDA, motivo VENDA e quantidade 3.
- Nenhum alerta de reposição, porque 22 > 10.

**Resultado obtido:** mensagem "Venda #1 registrada: R$ 107,70 (Balcão)". No banco: `valor_total` = 107.70, estoque 22, movimentação SAIDA / VENDA de 3 unidades e nenhum alerta do produto 1.
**Situação:** ☑ Passou ☐ Falhou
**Evidência:**

![CT01](evidencias/ct01.png)

---

## CT02 – Venda com quantidade maior que o estoque (rejeição)

- **Histórias:** HU14 – Quantidade de cada produto; HU16 – Data da venda e baixa automática no estoque
- **Critérios de aceitação verificados:** "Em produto físico, quantidade maior que o estoque é bloqueada com a mensagem 'Estoque insuficiente'" (HU14) e "se algo falhar, nada é gravado e o estoque não muda" (HU16).
- **Regras:** RN03, RN04

**Passos**
1. Entrar como `operador`.
2. Abrir **Vendas → Nova venda** e informar o produto P001, quantidade 30 (o estoque é 22).
3. Tentar adicionar o item. Para conferir também o servidor, enviar o mesmo pedido direto para `POST /api/vendas`.

**Resultado esperado**
- O sistema mostra "Estoque insuficiente".
- Nenhuma linha nova em `vendas`, `item_venda` ou `movimentacao_estoque`.
- O `estoque_atual` do produto 1 continua 22.

**Resultado obtido:** a tela mostrou "Estoque insuficiente: há 22 unidade(s) de Filtro de óleo." e não adicionou o item. Pela API, o servidor respondeu 422 com "Estoque insuficiente: há 22 unidade(s) de Filtro de óleo e a venda pede 30." Nenhuma venda nova foi gravada e o estoque continuou 22.
**Situação:** ☑ Passou ☐ Falhou
**Evidência:**

![CT02](evidencias/ct02.png)

---

## CT03 – Venda que gera alerta de reposição (sucesso)

- **História:** HU33 – Alerta inteligente de reposição
- **Critérios de aceitação verificados:** "O alerta é gerado quando estoque_atual ≤ estoque_minimo, com status ATIVO" e "o alerta mostra os dados de entrada, a regra e o resultado".
- **Regras:** RN07, RN09, RN10

**Passos**
1. Com o produto 1 em 22 unidades, entrar como `operador` e vender 12 unidades.
2. Entrar como `admin` e abrir **Alertas inteligentes**.

**Resultado esperado**
- O `estoque_atual` do produto 1 passa para 10.
- Uma linha nova em `alertas` com tipo REPOSICAO e status ATIVO.
- A tela de vendas avisa que o alerta foi gerado, e a tela de alertas mostra o produto com:
  - dados de entrada: "estoque_atual = 10, estoque_minimo = 10";
  - regra: "estoque_atual ≤ estoque_minimo";
  - resultado: "repor Filtro de óleo".

**Resultado obtido:** estoque 10. A tela de vendas mostrou "Filtro de óleo ficou com 10 unidade(s), no limite ou abaixo do mínimo (10). Alerta de reposição gerado." Em `alertas`: REPOSICAO, ATIVO, "estoque_atual = 10, estoque_minimo = 10", "estoque_atual <= estoque_minimo", "Repor Filtro de óleo". A tela de alertas lista o P001.
**Situação:** ☑ Passou ☐ Falhou
**Evidência:**

![CT03](evidencias/ct03.png)

---

## CT04 – Operador tenta abrir o painel gerencial (rejeição)

- **Histórias:** HU30 – Restringir o acesso; HU01 – Faturamento por período
- **Critérios de aceitação verificados:** "Se o Operador tentar abrir uma função do Administrador pelo endereço direto, o servidor recusa com a mensagem 'Acesso não permitido para este perfil'" (HU30) e "o Operador não tem acesso ao painel" (HU01).
- **Regras:** RN05

**Passos**
1. Entrar como `operador`.
2. Conferir que Dashboard, Despesas e Classificação ABC não aparecem no menu.
3. Digitar no navegador os endereços da API do painel: `/api/abc` e `/api/despesas`.

**Resultado esperado**
- O sistema recusa o acesso com a mensagem "Acesso não permitido para este perfil".
- Nenhum dado do painel é mostrado.

**Resultado obtido:** os itens do painel não aparecem no menu do Operador, e os dois endereços responderam 403 com `{"erro":"Acesso não permitido para este perfil."}`.
**Situação:** ☑ Passou ☐ Falhou
**Evidência:**

![CT04](evidencias/ct04.png)

---

## Resumo

| Teste | Tipo | Histórias | Situação |
|---|---|---|---|
| CT01 | Sucesso | HU15, HU16 | Passou |
| CT02 | Rejeição por regra de negócio | HU14, HU16 | Passou |
| CT03 | Sucesso | HU33 | Passou |
| CT04 | Rejeição por regra de negócio | HU01, HU30 | Passou |

## Testes automatizados

Além dos testes manuais acima, o projeto tem testes que rodam sozinhos:

| Comando | O que testa | Resultado |
|---|---|---|
| `npm test` | Árvore AVL (inserção, rotações, busca, remoção, balanceamento), regras de estoque, agrupamento de itens da venda, Curva ABC, despesas anormais (RF24), previsão de demanda (RF32), primeiro acesso e, com o servidor ligado, a integração da API com o banco (estoque, concorrência, árvore e totais de vendas) | 85 testes, todos passaram com o servidor ligado (`API_URL=http://localhost:3000 npm test`) em 06/12/2026. Sem o servidor, os 8 testes da API são pulados e os outros 77 passam |
| `npm run medir` | Tempo e número de comparações da busca na árvore AVL com muitos produtos | Busca em O(log n) |
| `node src/teoria-computacao/testes.js` | Lógica, teoria dos números e RSA (Teoria da Computação) | 77 aprovados, 0 reprovados |

## Testes do banco (BD II)

O roteiro `database/bd2/08_demonstracao.sql` testa no MySQL local a procedure de venda (COMMIT e ROLLBACK), os triggers de alerta e de auditoria, os CHECK, a function e a view do estoque crítico (`database/rotinas`) e a anonimização. Todos se comportaram como esperado em 06/12/2026. Os únicos erros do roteiro são os 4 provocados de propósito: venda maior que o estoque, venda sem itens, despesa negativa e estoque negativo.

## Backup e restauração (RNF15)

Executado em 06/12/2026 no MySQL 8 local, com o procedimento de `database/bd2/07_backup_e_restauracao.md`, num banco com 1.000 produtos e 10.000 vendas e com todas as rotinas de BD II instaladas:

| Passo | Resultado |
| --- | --- |
| Backup (`mysqldump --single-transaction --routines --triggers`) | Arquivo de 758 KB em 0,3 s |
| Apagar o banco (`DROP DATABASE autopecas`) | Banco removido |
| Restaurar (`mysql < backup.sql`) | Concluído em 0,5 s |
| Conferência | 10.000 vendas, 1.000 produtos, total R$ 1.095.176,50, 7 functions e procedures, 3 triggers e 5 views, iguais a antes do backup |
| Uso depois de restaurar | A procedure `sp_registrar_venda` registrou uma venda e a view `vw_estoque_critico` respondeu normalmente |

O tempo de recuperação ficou muito abaixo do RTO de 4 horas.

## Desempenho (RNF09 e RNF10)

Medido em 06/12/2026, no sistema rodando com MySQL 8 local, com **1.000 produtos e 10.000 vendas** distribuídas em um ano. Cada consulta foi chamada 5 vezes.

| Tela ou consulta | Tempo médio | Pior tempo |
| --- | --- | --- |
| Dashboard completo, no navegador (5 consultas) | 0,15 s | — |
| Resumo de vendas do painel (`/api/vendas/resumo`) | 4 ms | 5 ms |
| Estoque (`/api/estoque`) | 5 ms | 12 ms |
| Produtos (`/api/produtos`, pela árvore AVL) | 3 ms | 3 ms |
| Curva ABC de um ano (`/api/abc`) | 36 ms | 42 ms |
| Totais de vendas por dia de um ano (`/api/vendas/por-dia`) | 11 ms | 12 ms |
| Lista de vendas de um ano (`/api/vendas`, 2.000 mais recentes) | 44 ms | 52 ms |
| Previsão de demanda (`/api/previsao`) | 19 ms | 23 ms |
| Relatório de vendas de um ano, no navegador | 0,9 s | — |
| Relatório financeiro de um ano, no navegador | 0,4 s | — |

Todas as telas ficaram abaixo dos limites de 2 s (RNF09) e 3 s para o painel (RNF10). A árvore AVL com 1.000 produtos foi montada em 28 ms, com altura 10 (máxima teórica 14). No site publicado, a resposta inclui também o tempo de rede entre o Render e o TiDB Cloud.

Nesse mesmo teste foi confirmada a correção dos totais de vendas: o relatório de vendas e o financeiro passaram a somar no banco e mostraram R$ 1.095.176,50 para as 10.000 vendas, igual à soma direta no MySQL. Antes, eles somavam só a lista exibida, limitada às 2.000 vendas mais recentes, e mostrariam R$ 229.329,10.
