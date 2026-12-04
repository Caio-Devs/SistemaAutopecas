-- =====================================================================
-- CarWear - BD II - 01. Restrições CHECK e índices
-- Rodar UMA vez, no MySQL local, depois de "npm run banco".
-- (Se rodar de novo, o MySQL avisa que a restrição/índice já existe.)
-- =====================================================================

SET NAMES utf8mb4;
USE autopecas;

-- ---------------------------------------------------------------------
-- CHECK (RNF16). O MySQL aplica CHECK a partir da versão 8.0.16.
-- ---------------------------------------------------------------------

-- RN01: preço nunca negativo. RN03 e RF14: estoque e mínimo nunca negativos.
ALTER TABLE produtos
    ADD CONSTRAINT chk_produtos_preco   CHECK (preco >= 0),
    ADD CONSTRAINT chk_produtos_estoque CHECK (estoque_atual IS NULL OR estoque_atual >= 0),
    ADD CONSTRAINT chk_produtos_minimo  CHECK (estoque_minimo IS NULL OR estoque_minimo >= 0);

-- RN03: item de venda com quantidade positiva e preço não negativo.
ALTER TABLE item_venda
    ADD CONSTRAINT chk_item_quantidade CHECK (quantidade > 0),
    ADD CONSTRAINT chk_item_preco      CHECK (preco_unitario >= 0);

-- RN11: despesa com valor maior que zero.
ALTER TABLE despesas
    ADD CONSTRAINT chk_despesas_valor CHECK (valor > 0);

-- RF11 e RF12: toda movimentação tem quantidade positiva.
ALTER TABLE movimentacao_estoque
    ADD CONSTRAINT chk_mov_quantidade CHECK (quantidade > 0);

-- ---------------------------------------------------------------------
-- Índices para as consultas por período (documento de BD, seção 8)
-- ---------------------------------------------------------------------

CREATE INDEX idx_vendas_data       ON vendas (data_venda);               -- faturamento por período (RF25, RF38)
CREATE INDEX idx_despesas_data     ON despesas (data_despesa);           -- despesas por período (RF23, RF26)
CREATE INDEX idx_movimentacao_data ON movimentacao_estoque (data_hora);  -- histórico por período (RF15)
CREATE INDEX idx_alertas_status    ON alertas (status);                  -- alertas ativos (RF30)

-- Conferir:
SELECT table_name, constraint_name, check_clause
  FROM information_schema.check_constraints c
  JOIN information_schema.table_constraints t USING (constraint_schema, constraint_name)
 WHERE constraint_schema = 'autopecas';
