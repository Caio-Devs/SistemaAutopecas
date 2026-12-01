# Alertas inteligentes — RN07, RN09 e RN10
Entrada: estoque atual e mínimo de produto físico ativo.
Regra: atual <= mínimo. Resultado: recomendar mínimo - atual + 1 unidades, para superar o limite. Não é previsão de demanda.
A API GET /api/alertas consulta o banco oficial a cada atualização, inclusive após vendas confirmadas. A tela atualiza ao abrir, manualmente e a cada 15 segundos enquanto visível.
O módulo de estoque já gera e resolve registros na tabela alertas. O serviço de vendas deve chamar await alertaService.aposVenda(idsProdutosFisicos) após o commit para sincronizar AVL e histórico persistido. A rota de venda ainda não existe nesta versão; validar a integração quando o responsável concluir vendas. Não chamar antes do commit.
Testes: node --test tests/alertas.test.js. A simulação não grava no banco.
