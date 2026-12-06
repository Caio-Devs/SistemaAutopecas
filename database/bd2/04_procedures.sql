-- =====================================================================
-- CarWear - BD II - 04. Stored procedures
-- Pode rodar quantas vezes quiser (DROP IF EXISTS antes de criar).
-- Precisa das functions do arquivo 03.
-- =====================================================================

SET NAMES utf8mb4;
USE autopecas;

DROP PROCEDURE IF EXISTS sp_registrar_venda;
DROP PROCEDURE IF EXISTS sp_entrada_estoque;
DROP PROCEDURE IF EXISTS sp_anonimizar_cliente;
DROP PROCEDURE IF EXISTS sp_relatorio_periodo;

DELIMITER $$

-- ---------------------------------------------------------------------
-- Registra uma venda inteira numa transação (RN02, RN03, RN04, RNF14).
-- p_itens é um JSON: '[{"idProduto": 1, "quantidade": 2}, ...]'
-- Se qualquer item falhar, nada é gravado (ROLLBACK).
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_registrar_venda(
    IN  p_id_usuario INT,
    IN  p_id_cliente INT,          -- NULL = consumidor final
    IN  p_itens      JSON,
    OUT p_id_venda   INT
)
BEGIN
    DECLARE v_qtd_itens INT;
    DECLARE v_problemas INT;

    -- Qualquer erro: desfaz tudo e repassa o erro para quem chamou.
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        DROP TEMPORARY TABLE IF EXISTS tmp_itens;
        RESIGNAL;
    END;

    -- Junta itens repetidos do mesmo produto.
    DROP TEMPORARY TABLE IF EXISTS tmp_itens;
    CREATE TEMPORARY TABLE tmp_itens AS
        SELECT j.id_produto, SUM(j.quantidade) AS quantidade
          FROM JSON_TABLE(p_itens, '$[*]' COLUMNS (
                   id_produto INT PATH '$.idProduto',
                   quantidade INT PATH '$.quantidade')) j
         GROUP BY j.id_produto;

    SELECT COUNT(*) INTO v_qtd_itens FROM tmp_itens;
    IF v_qtd_itens = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A venda precisa ter ao menos um item (RN02).';
    END IF;

    SELECT COUNT(*) INTO v_problemas FROM tmp_itens WHERE quantidade IS NULL OR quantidade <= 0;
    IF v_problemas > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Toda quantidade precisa ser maior que zero.';
    END IF;

    START TRANSACTION;

    -- Trava as linhas dos produtos até o COMMIT (ninguém vende o mesmo saldo ao mesmo tempo).
    SELECT COUNT(*) INTO v_problemas
      FROM produtos p
      JOIN tmp_itens t ON t.id_produto = p.id_produto
       FOR UPDATE;

    -- Produto inexistente ou inativo.
    SELECT COUNT(*) INTO v_problemas
      FROM tmp_itens t
      LEFT JOIN produtos p ON p.id_produto = t.id_produto AND p.ativo = 1
     WHERE p.id_produto IS NULL;
    IF v_problemas > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Produto inexistente ou inativo na venda.';
    END IF;

    -- RN03: produto físico não pode ficar com estoque negativo.
    SELECT COUNT(*) INTO v_problemas
      FROM tmp_itens t
      JOIN produtos p ON p.id_produto = t.id_produto
     WHERE p.tipo = 'FISICO' AND p.estoque_atual < t.quantidade;
    IF v_problemas > 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Estoque insuficiente para a venda (RN03).';
    END IF;

    INSERT INTO vendas (data_venda, valor_total, id_cliente, id_usuario)
    VALUES (NOW(), 0, p_id_cliente, p_id_usuario);
    SET p_id_venda = LAST_INSERT_ID();

    -- O preço vem do cadastro, nunca de quem chamou.
    INSERT INTO item_venda (quantidade, preco_unitario, id_venda, id_produto)
    SELECT t.quantidade, p.preco, p_id_venda, p.id_produto
      FROM tmp_itens t
      JOIN produtos p ON p.id_produto = t.id_produto;

    -- Baixa de estoque e histórico só para produto físico (RN12).
    UPDATE produtos p
      JOIN tmp_itens t ON t.id_produto = p.id_produto
       SET p.estoque_atual = p.estoque_atual - t.quantidade
     WHERE p.tipo = 'FISICO';

    INSERT INTO movimentacao_estoque (id_usuario, id_produto, id_fornecedor, tipo, motivo, quantidade, data_hora)
    SELECT p_id_usuario, p.id_produto, 1, 'SAIDA', 'VENDA', t.quantidade, NOW()   -- 1 = fornecedor padrão do sistema
      FROM tmp_itens t
      JOIN produtos p ON p.id_produto = t.id_produto
     WHERE p.tipo = 'FISICO';

    UPDATE vendas SET valor_total = fn_total_venda(p_id_venda) WHERE id_venda = p_id_venda;

    COMMIT;
    DROP TEMPORARY TABLE IF EXISTS tmp_itens;
END$$

-- ---------------------------------------------------------------------
-- Entrada de mercadoria comprada de um fornecedor (RF11).
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_entrada_estoque(
    IN p_id_usuario    INT,
    IN p_id_produto    INT,
    IN p_id_fornecedor INT,
    IN p_quantidade    INT
)
BEGIN
    DECLARE v_tipo VARCHAR(10);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    IF p_quantidade IS NULL OR p_quantidade <= 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A quantidade precisa ser maior que zero.';
    END IF;

    START TRANSACTION;

    SELECT tipo INTO v_tipo FROM produtos WHERE id_produto = p_id_produto AND ativo = 1 FOR UPDATE;
    IF v_tipo IS NULL OR v_tipo <> 'FISICO' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Só produto físico e ativo recebe entrada de estoque (RN12).';
    END IF;

    UPDATE produtos SET estoque_atual = estoque_atual + p_quantidade WHERE id_produto = p_id_produto;

    INSERT INTO movimentacao_estoque (id_usuario, id_produto, id_fornecedor, tipo, motivo, quantidade, data_hora)
    VALUES (p_id_usuario, p_id_produto, p_id_fornecedor, 'ENTRADA', 'COMPRA', p_quantidade, NOW());

    COMMIT;
END$$

-- ---------------------------------------------------------------------
-- Atende o pedido de exclusão da LGPD sem apagar o histórico (RF33, RN06).
-- Mesmo formato de nome usado pelo sistema.
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_anonimizar_cliente(IN p_id_cliente INT)
BEGIN
    UPDATE clientes
       SET nome = CONCAT('Cliente anonimizado #', id_cliente),
           telefone = NULL,
           ativo = 0
     WHERE id_cliente = p_id_cliente;

    IF ROW_COUNT() = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cliente não encontrado.';
    END IF;
END$$

-- ---------------------------------------------------------------------
-- Resumo financeiro de um período (RF26).
-- ---------------------------------------------------------------------
CREATE PROCEDURE sp_relatorio_periodo(IN p_inicio DATE, IN p_fim DATE)
BEGIN
    DECLARE v_faturamento DECIMAL(12,2);
    DECLARE v_despesas DECIMAL(12,2);

    SET v_faturamento = fn_faturamento_periodo(p_inicio, p_fim);

    SELECT COALESCE(SUM(valor), 0) INTO v_despesas
      FROM despesas
     WHERE data_despesa BETWEEN p_inicio AND p_fim;

    SELECT p_inicio                     AS inicio,
           p_fim                        AS fim,
           v_faturamento                AS faturamento,
           v_despesas                   AS despesas,
           v_faturamento - v_despesas   AS lucro;
END$$

DELIMITER ;
