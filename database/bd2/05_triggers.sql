-- =====================================================================
-- CarWear - BD II - 05. Triggers
-- Pode rodar quantas vezes quiser (DROP IF EXISTS antes de criar).
-- =====================================================================

SET NAMES utf8mb4;
USE autopecas;

-- Tabela de auditoria usada pelo trigger de preço.
CREATE TABLE IF NOT EXISTS historico_preco (
    id_historico   INT NOT NULL AUTO_INCREMENT,
    id_produto     INT NOT NULL,
    preco_anterior DECIMAL(10,2) NOT NULL,
    preco_novo     DECIMAL(10,2) NOT NULL,
    data_alteracao DATETIME NOT NULL,
    usuario_banco  VARCHAR(100) NOT NULL,
    PRIMARY KEY (id_historico),
    INDEX idx_historico_produto (id_produto),
    CONSTRAINT fk_historico_produto FOREIGN KEY (id_produto) REFERENCES produtos (id_produto)
) ENGINE = InnoDB;

DROP TRIGGER IF EXISTS trg_produtos_alerta_reposicao;
DROP TRIGGER IF EXISTS trg_produtos_auditoria_preco;
DROP TRIGGER IF EXISTS trg_despesas_valida;

DELIMITER $$

-- ---------------------------------------------------------------------
-- RN07 e RN09: quando o estoque muda, gera ou resolve o alerta de reposição.
-- Usa o mesmo texto do sistema e não duplica alerta ativo (o sistema
-- também confere antes de gerar, então os dois convivem).
-- ---------------------------------------------------------------------
CREATE TRIGGER trg_produtos_alerta_reposicao
AFTER UPDATE ON produtos
FOR EACH ROW
BEGIN
    IF NEW.tipo = 'FISICO' THEN
        IF NEW.ativo = 1 AND NEW.estoque_atual <= NEW.estoque_minimo THEN
            IF NOT EXISTS (SELECT 1 FROM alertas
                            WHERE id_produto = NEW.id_produto AND tipo = 'REPOSICAO' AND status = 'ATIVO') THEN
                INSERT INTO alertas (id_produto, tipo, dados_entrada, regra, resultado, status, data_geracao)
                VALUES (NEW.id_produto, 'REPOSICAO',
                        CONCAT('estoque_atual = ', NEW.estoque_atual, ', estoque_minimo = ', NEW.estoque_minimo),
                        'estoque_atual <= estoque_minimo',
                        CONCAT('Repor ', NEW.descricao),
                        'ATIVO', NOW());
            END IF;
        ELSE
            UPDATE alertas
               SET status = 'RESOLVIDO', data_resolucao = NOW()
             WHERE id_produto = NEW.id_produto AND tipo = 'REPOSICAO' AND status = 'ATIVO';
        END IF;
    END IF;
END$$

-- ---------------------------------------------------------------------
-- Auditoria: toda mudança de preço fica registrada em historico_preco.
-- ---------------------------------------------------------------------
CREATE TRIGGER trg_produtos_auditoria_preco
AFTER UPDATE ON produtos
FOR EACH ROW
BEGIN
    IF NEW.preco <> OLD.preco THEN
        INSERT INTO historico_preco (id_produto, preco_anterior, preco_novo, data_alteracao, usuario_banco)
        VALUES (NEW.id_produto, OLD.preco, NEW.preco, NOW(), USER());   -- USER() = quem fez a alteração (CURRENT_USER() daria o dono do trigger)
    END IF;
END$$

-- ---------------------------------------------------------------------
-- RN11: despesa com valor positivo e descrição preenchida.
-- (Mensagem clara, antes mesmo do CHECK do arquivo 01.)
-- ---------------------------------------------------------------------
CREATE TRIGGER trg_despesas_valida
BEFORE INSERT ON despesas
FOR EACH ROW
BEGIN
    IF NEW.valor IS NULL OR NEW.valor <= 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'O valor da despesa precisa ser maior que zero (RN11).';
    END IF;
    IF TRIM(NEW.descricao) = '' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A despesa precisa de uma descrição (RN11).';
    END IF;
END$$

DELIMITER ;

-- Conferir:
SHOW TRIGGERS FROM autopecas;
