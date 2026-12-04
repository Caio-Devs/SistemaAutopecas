-- =====================================================================
-- CarWear - BD II - 03. Functions
-- Pode rodar quantas vezes quiser (DROP IF EXISTS antes de criar).
-- No Workbench: abra o arquivo e execute tudo (raio sem cursor).
-- =====================================================================

SET NAMES utf8mb4;
USE autopecas;

DROP FUNCTION IF EXISTS fn_total_venda;
DROP FUNCTION IF EXISTS fn_situacao_estoque;
DROP FUNCTION IF EXISTS fn_faturamento_periodo;

DELIMITER $$

-- Total de uma venda = soma dos subtotais dos itens (RN02).
CREATE FUNCTION fn_total_venda(p_id_venda INT)
RETURNS DECIMAL(10,2)
READS SQL DATA
BEGIN
    DECLARE v_total DECIMAL(10,2);
    SELECT COALESCE(SUM(quantidade * preco_unitario), 0)
      INTO v_total
      FROM item_venda
     WHERE id_venda = p_id_venda;
    RETURN v_total;
END$$

-- Situação do estoque de um produto, com a mesma regra da árvore AVL (RN09).
CREATE FUNCTION fn_situacao_estoque(p_id_produto INT)
RETURNS VARCHAR(20)
READS SQL DATA
BEGIN
    DECLARE v_tipo VARCHAR(10);
    DECLARE v_atual INT;
    DECLARE v_minimo INT;

    SELECT tipo, estoque_atual, estoque_minimo
      INTO v_tipo, v_atual, v_minimo
      FROM produtos
     WHERE id_produto = p_id_produto;

    IF v_tipo IS NULL THEN RETURN 'INEXISTENTE'; END IF;
    IF v_tipo = 'SERVICO' THEN RETURN 'SERVICO'; END IF;
    IF v_atual = 0 THEN RETURN 'SEM ESTOQUE'; END IF;
    IF v_atual <= v_minimo THEN RETURN 'CRITICO'; END IF;
    RETURN 'NORMAL';
END$$

-- Faturamento entre duas datas, incluindo o dia final (RF25).
CREATE FUNCTION fn_faturamento_periodo(p_inicio DATE, p_fim DATE)
RETURNS DECIMAL(12,2)
READS SQL DATA
BEGIN
    DECLARE v_total DECIMAL(12,2);
    SELECT COALESCE(SUM(valor_total), 0)
      INTO v_total
      FROM vendas
     WHERE data_venda >= p_inicio
       AND data_venda < p_fim + INTERVAL 1 DAY;
    RETURN v_total;
END$$

DELIMITER ;

-- Conferir:
SELECT id_produto, descricao, fn_situacao_estoque(id_produto) AS situacao FROM produtos;
