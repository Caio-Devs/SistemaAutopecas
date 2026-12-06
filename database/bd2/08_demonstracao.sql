-- =====================================================================
-- CarWear - BD II - 08. Roteiro de demonstração para o professor
-- Rode um bloco por vez (selecione e Ctrl+Enter no Workbench).
-- =====================================================================

SET NAMES utf8mb4;
USE autopecas;

-- 1) VIEWS ------------------------------------------------------------
SELECT * FROM vw_estoque_critico;
SELECT * FROM vw_produtos_mais_vendidos ORDER BY receita DESC;
SELECT * FROM vw_resultado_mensal;

-- 2) FUNCTIONS --------------------------------------------------------
SELECT id_produto, descricao, estoque_atual, estoque_minimo,
       fn_situacao_estoque(tipo, estoque_atual, estoque_minimo) AS situacao
  FROM produtos;
SELECT fn_faturamento_periodo(CURDATE() - INTERVAL 30 DAY, CURDATE()) AS faturamento_30_dias;

-- 3) PROCEDURE DE VENDA (transação) -----------------------------------
-- Veja o estoque antes:
SELECT id_produto, descricao, estoque_atual FROM produtos WHERE id_produto IN (1, 3);

-- Venda certa: 1 unidade do produto 1 e 1 do produto 3, usuário 1, sem cliente.
CALL sp_registrar_venda(1, NULL, '[{"idProduto": 1, "quantidade": 1}, {"idProduto": 3, "quantidade": 1}]', @venda);
SELECT @venda AS venda_criada, fn_total_venda(@venda) AS total;
SELECT * FROM vw_vendas_detalhadas WHERE id_venda = @venda;

-- Estoque depois (baixou):
SELECT id_produto, descricao, estoque_atual FROM produtos WHERE id_produto IN (1, 3);

-- Venda impossível: pede mais do que tem. Dá erro e NADA é gravado (ROLLBACK).
CALL sp_registrar_venda(1, NULL, '[{"idProduto": 1, "quantidade": 1}, {"idProduto": 3, "quantidade": 99999}]', @venda2);
SELECT id_produto, descricao, estoque_atual FROM produtos WHERE id_produto IN (1, 3);   -- igual ao anterior

-- Venda vazia: erro da RN02.
CALL sp_registrar_venda(1, NULL, '[]', @venda3);

-- 4) TRIGGER DE ALERTA ------------------------------------------------
-- Baixa o estoque do produto 1 até o mínimo: o trigger cria o alerta sozinho.
UPDATE produtos SET estoque_atual = estoque_minimo WHERE id_produto = 1;
SELECT * FROM alertas WHERE id_produto = 1 ORDER BY id_alerta DESC LIMIT 1;   -- ATIVO

-- Entrada de mercadoria pela procedure: o estoque sobe e o trigger resolve o alerta.
CALL sp_entrada_estoque(1, 1, 1, 20);
SELECT * FROM alertas WHERE id_produto = 1 ORDER BY id_alerta DESC LIMIT 1;   -- RESOLVIDO

-- 5) TRIGGER DE AUDITORIA ---------------------------------------------
UPDATE produtos SET preco = preco + 10 WHERE id_produto = 1;
SELECT * FROM historico_preco ORDER BY id_historico DESC;

-- 6) TRIGGER E CHECK DE VALIDAÇÃO -------------------------------------
INSERT INTO despesas (id_categoria_despesa, valor, data_despesa, descricao, id_usuario)
VALUES (1, -50, CURDATE(), 'Teste', 1);                        -- erro: valor <= 0
UPDATE produtos SET estoque_atual = -1 WHERE id_produto = 1;  -- erro: CHECK chk_produtos_estoque

-- 7) LGPD -------------------------------------------------------------
INSERT INTO clientes (nome, telefone) VALUES ('Maria Teste', '(62) 99999-0000');
SET @cliente = LAST_INSERT_ID();
CALL sp_anonimizar_cliente(@cliente);
SELECT * FROM clientes WHERE id_cliente = @cliente;   -- nome genérico, sem telefone, inativo

-- 8) RELATÓRIO --------------------------------------------------------
CALL sp_relatorio_periodo(CURDATE() - INTERVAL 30 DAY, CURDATE());

-- 9) PERMISSÕES (entre como carwear_relatorio e tente) ------------------
-- SELECT * FROM usuarios;          -- negado
-- UPDATE produtos SET preco = 0;   -- negado
