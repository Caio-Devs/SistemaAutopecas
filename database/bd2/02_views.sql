-- =====================================================================
-- CarWear - BD II - 02. Views (consultas prontas para relatórios)
-- Pode rodar quantas vezes quiser (CREATE OR REPLACE).
-- =====================================================================

SET NAMES utf8mb4;
USE autopecas;

-- vw_estoque_critico fica em database/rotinas/02.views.sql (Octávio).

-- Cada item vendido com a venda, o cliente e o vendedor (RF20, RF37).
CREATE OR REPLACE VIEW vw_vendas_detalhadas AS
SELECT v.id_venda,
       v.data_venda,
       COALESCE(cl.nome, 'Consumidor final')   AS cliente,
       u.nome_usuario                          AS vendedor,
       p.descricao                             AS produto,
       i.quantidade,
       i.preco_unitario,
       i.quantidade * i.preco_unitario         AS subtotal,
       v.valor_total                           AS total_da_venda
  FROM vendas v
  JOIN usuarios u        ON u.id_usuario = v.id_usuario
  LEFT JOIN clientes cl  ON cl.id_cliente = v.id_cliente
  JOIN item_venda i      ON i.id_venda = v.id_venda
  JOIN produtos p        ON p.id_produto = i.id_produto;

-- Faturamento por dia (RF25, painel do dashboard).
CREATE OR REPLACE VIEW vw_faturamento_diario AS
SELECT DATE(data_venda)  AS dia,
       COUNT(*)          AS quantidade_vendas,
       SUM(valor_total)  AS faturamento
  FROM vendas
 GROUP BY DATE(data_venda);

-- Produtos mais vendidos, base da Curva ABC (RF31).
CREATE OR REPLACE VIEW vw_produtos_mais_vendidos AS
SELECT p.id_produto,
       p.descricao,
       SUM(i.quantidade)                     AS unidades_vendidas,
       SUM(i.quantidade * i.preco_unitario)  AS receita
  FROM item_venda i
  JOIN produtos p ON p.id_produto = i.id_produto
 GROUP BY p.id_produto, p.descricao;

-- Resultado do mês: faturamento - despesas (RF26, relatório financeiro).
CREATE OR REPLACE VIEW vw_resultado_mensal AS
SELECT mes,
       SUM(faturamento)                    AS faturamento,
       SUM(despesas)                       AS despesas,
       SUM(faturamento) - SUM(despesas)    AS lucro
  FROM (
        SELECT DATE_FORMAT(data_venda, '%Y-%m')   AS mes, valor_total AS faturamento, 0 AS despesas FROM vendas
        UNION ALL
        SELECT DATE_FORMAT(data_despesa, '%Y-%m') AS mes, 0, valor FROM despesas
       ) movimentos
 GROUP BY mes;

-- Conferir:
SELECT * FROM vw_resultado_mensal;
