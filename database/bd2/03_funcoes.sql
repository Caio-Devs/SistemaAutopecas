-- =====================================================================
-- CarWear - BD II - 03. Functions
-- Pode rodar quantas vezes quiser (DROP IF EXISTS antes de criar).
-- No Workbench: abra o arquivo e execute tudo (raio sem cursor).
-- =====================================================================

SET NAMES utf8mb4;
USE autopecas;

DROP FUNCTION IF EXISTS fn_total_venda;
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

-- fn_situacao_estoque fica em database/rotinas/01.funcoes.sql (Octávio).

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
SELECT fn_faturamento_periodo(CURDATE() - INTERVAL 30 DAY, CURDATE()) AS faturamento_30_dias;
