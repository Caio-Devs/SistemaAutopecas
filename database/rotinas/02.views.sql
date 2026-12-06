CREATE OR REPLACE VIEW vw_estoque_critico AS
SELECT p.id_produto,
       p.descricao,
       c.nome AS categoria,
       p.estoque_atual,
       p.estoque_minimo,
       fn_situacao_estoque(p.tipo, p.estoque_atual, p.estoque_minimo) AS situacao
FROM produtos p
JOIN categorias_produto c ON c.id_categoria_produto = p.id_categoria_produto
WHERE p.tipo = 'FISICO'
  AND p.ativo = 1
  AND p.estoque_atual <= p.estoque_minimo;