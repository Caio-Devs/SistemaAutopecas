DROP FUNCTION IF EXISTS fn_situacao_estoque;
CREATE FUNCTION fn_situacao_estoque(p_tipo VARCHAR(10), p_estoque_atual INT, p_estoque_minimo INT)
RETURNS VARCHAR(11)
DETERMINISTIC
RETURN CASE
    WHEN p_tipo <> 'FISICO' THEN NULL
    WHEN p_estoque_atual <= 0  THEN 'Sem estoque'
    WHEN p_estoque_atual <= p_estoque_minimo THEN 'Crítico'
    ELSE 'Normal'
END;
