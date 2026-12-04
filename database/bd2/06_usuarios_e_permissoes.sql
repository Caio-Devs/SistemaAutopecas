-- =====================================================================
-- CarWear - BD II - 06. Usuários e permissões do banco (GRANT / REVOKE)
-- Rodar logado como root no MySQL local.
-- TROQUE AS SENHAS abaixo antes de rodar e não as coloque no GitHub.
-- Não use # na senha: no arquivo .env, tudo depois de # vira comentário.
-- =====================================================================

SET NAMES utf8mb4;

-- Papéis (roles), como no documento de BD, seção 11.
CREATE ROLE IF NOT EXISTS 'app_leitura', 'app_escrita', 'admin_banco';

-- Só consulta: relatórios e conferência.
GRANT SELECT ON autopecas.* TO 'app_leitura';

-- O sistema em operação: lê, insere, altera e chama as rotinas.
-- Sem DELETE: o sistema inativa em vez de apagar (RN06).
GRANT SELECT, INSERT, UPDATE, EXECUTE ON autopecas.* TO 'app_escrita';

-- Responsável pelo banco: tudo, inclusive criar e apagar estruturas.
GRANT ALL PRIVILEGES ON autopecas.* TO 'admin_banco';

-- Usuários reais, cada um com o seu papel.
CREATE USER IF NOT EXISTS 'carwear_sistema'@'localhost' IDENTIFIED BY 'TroqueEstaSenha_1';
CREATE USER IF NOT EXISTS 'carwear_relatorio'@'localhost' IDENTIFIED BY 'TroqueEstaSenha_2';
CREATE USER IF NOT EXISTS 'carwear_dba'@'localhost' IDENTIFIED BY 'TroqueEstaSenha_3';

GRANT 'app_escrita' TO 'carwear_sistema'@'localhost';
GRANT 'app_leitura' TO 'carwear_relatorio'@'localhost';
GRANT 'admin_banco' TO 'carwear_dba'@'localhost';

-- O papel passa a valer assim que o usuário entra.
SET DEFAULT ROLE ALL TO 'carwear_sistema'@'localhost', 'carwear_relatorio'@'localhost', 'carwear_dba'@'localhost';

-- Exemplo de REVOKE: o relatório não pode ver a tabela de usuários (senha_hash).
-- No MySQL não dá para revogar uma tabela de um GRANT feito em autopecas.*,
-- então o papel de leitura recebe as tabelas uma a uma, menos usuarios.
REVOKE SELECT ON autopecas.* FROM 'app_leitura';
GRANT SELECT ON autopecas.produtos             TO 'app_leitura';
GRANT SELECT ON autopecas.categorias_produto   TO 'app_leitura';
GRANT SELECT ON autopecas.vendas               TO 'app_leitura';
GRANT SELECT ON autopecas.item_venda           TO 'app_leitura';
GRANT SELECT ON autopecas.clientes             TO 'app_leitura';
GRANT SELECT ON autopecas.fornecedores         TO 'app_leitura';
GRANT SELECT ON autopecas.movimentacao_estoque TO 'app_leitura';
GRANT SELECT ON autopecas.despesas             TO 'app_leitura';
GRANT SELECT ON autopecas.categorias_despesa   TO 'app_leitura';
GRANT SELECT ON autopecas.alertas              TO 'app_leitura';
GRANT SELECT ON autopecas.vw_estoque_critico        TO 'app_leitura';
GRANT SELECT ON autopecas.vw_vendas_detalhadas      TO 'app_leitura';
GRANT SELECT ON autopecas.vw_faturamento_diario     TO 'app_leitura';
GRANT SELECT ON autopecas.vw_produtos_mais_vendidos TO 'app_leitura';
GRANT SELECT ON autopecas.vw_resultado_mensal       TO 'app_leitura';

-- Conferir:
SHOW GRANTS FOR 'app_escrita';
SHOW GRANTS FOR 'app_leitura';
SHOW GRANTS FOR 'carwear_sistema'@'localhost' USING 'app_escrita';

-- Para o sistema usar o usuário com menos permissões, no .env:
--   DB_USER=carwear_sistema
--   DB_PASSWORD=<a senha que vocês escolheram>
