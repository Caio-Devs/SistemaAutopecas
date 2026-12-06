// Testes das funcionalidades inteligentes calculadas na hora: RF24 (HU36) e RF32 (HU35).
const test = require("node:test");
const assert = require("node:assert/strict");
const { analisarAnomalias } = require("../src/services/despesaService");
const { prever } = require("../src/services/previsaoService");

const despesa = (id, idCategoria, valor, data) => ({ id, idCategoria, categoria: idCategoria === 1 ? "Energia" : "Aluguel", descricao: "D" + id, valor, data });

test("RF24: despesa mais de 50% acima da média dos 90 dias anteriores é anormal", () => {
    const r = analisarAnomalias([
        despesa(1, 1, "100.00", "2026-09-01"), despesa(2, 1, "120.00", "2026-10-01"),
        despesa(3, 1, "80.00", "2026-11-01"), despesa(4, 1, "300.00", "2026-11-20")
    ]);
    assert.equal(r.length, 1);
    assert.equal(r[0].id, 4);
    assert.equal(r[0].media, 100);
    assert.match(r[0].resultado, /200% acima da média de Energia/);
});

test("RF24: exatamente 50% acima não é anormal, e com menos de 3 despesas na base não há alerta", () => {
    assert.equal(analisarAnomalias([
        despesa(1, 1, "100.00", "2026-09-01"), despesa(2, 1, "100.00", "2026-10-01"),
        despesa(3, 1, "100.00", "2026-11-01"), despesa(4, 1, "150.00", "2026-11-20")
    ]).length, 0);
    assert.equal(analisarAnomalias([despesa(1, 1, "10.00", "2026-10-01"), despesa(2, 1, "10.00", "2026-10-15"), despesa(3, 1, "999.00", "2026-11-01")]).length, 0);
});

test("RF24: despesas com mais de 90 dias não entram na média", () => {
    // as três primeiras ficaram fora da janela de 90 dias da última
    assert.equal(analisarAnomalias([
        despesa(1, 1, "100.00", "2026-01-01"), despesa(2, 1, "100.00", "2026-02-01"),
        despesa(3, 1, "100.00", "2026-03-01"), despesa(4, 1, "900.00", "2026-11-20")
    ]).length, 0);
});

test("RF24: cada categoria tem a sua média", () => {
    const r = analisarAnomalias([
        despesa(1, 1, "100.00", "2026-08-01"), despesa(2, 1, "100.00", "2026-08-02"), despesa(3, 1, "100.00", "2026-08-03"),
        despesa(4, 2, "2000.00", "2026-08-04"), despesa(5, 1, "160.00", "2026-08-05")
    ]);
    assert.deepEqual(r.map((a) => a.id), [5]);
});

const produto = (idProduto, estoqueAtual, estoqueMinimo, tipo = "FISICO", ativo = true) =>
    ({ idProduto, descricao: "Produto " + idProduto, categoria: "Filtros", tipo, ativo, estoqueAtual, estoqueMinimo });
const antigos = (...ids) => ids.map((idProduto) => ({ idProduto, dias: 80 })); // vendidos há mais de 60 dias

test("RF32: previsão é a média móvel dos 3 períodos, arredondada para cima", () => {
    const [r] = prever([produto(1, 5, 4)], [
        { idProduto: 1, faixa: 2, quantidade: 6 }, { idProduto: 1, faixa: 1, quantidade: 9 }, { idProduto: 1, faixa: 0, quantidade: 10 }
    ], antigos(1));
    assert.deepEqual(r.periodos, [6, 9, 10]);
    assert.equal(r.previsao, 9);          // 25 / 3 = 8,3 -> 9
    assert.equal(r.comprar, 8);           // 9 + 4 - 5
    assert.equal(r.cobertura, 18);        // 5 unidades a 25/90 por dia
    assert.match(r.justificativa, /comprar 8/);
});

test("RF32: produto com menos de 3 meses de vendas mostra dados insuficientes (HU35)", () => {
    const [r] = prever([produto(1, 5, 4)], [{ idProduto: 1, faixa: 0, quantidade: 10 }], [{ idProduto: 1, dias: 20 }]);
    assert.equal(r.previsao, null);
    assert.equal(r.comprar, 0);
    assert.match(r.justificativa, /Dados insuficientes para previsão/);
});

test("RF32: estoque que cobre a previsão não sugere compra; serviço, inativo e produto sem venda ficam de fora", () => {
    const r = prever(
        [produto(1, 50, 5), produto(2, 3, 1, "SERVICO"), produto(3, 1, 1, "FISICO", false), produto(4, 9, 2)],
        [{ idProduto: 1, faixa: 0, quantidade: 3 }, { idProduto: 2, faixa: 0, quantidade: 4 }, { idProduto: 3, faixa: 0, quantidade: 1 }],
        antigos(1, 2, 3)
    );
    assert.deepEqual(r.map((p) => p.idProduto), [1]);
    assert.equal(r[0].comprar, 0);
});

test("RF32: lista começa pelo que precisa de compra, depois pelo que acaba primeiro, e sem previsão por último", () => {
    const r = prever([produto(1, 5, 0), produto(2, 50, 60), produto(3, 1, 0), produto(4, 30, 0)], [
        { idProduto: 1, faixa: 0, quantidade: 9 }, { idProduto: 2, faixa: 0, quantidade: 3 },
        { idProduto: 3, faixa: 0, quantidade: 9 }, { idProduto: 4, faixa: 0, quantidade: 9 }
    ], [...antigos(1, 2, 4), { idProduto: 3, dias: 5 }]);
    // 2 precisa de compra; 1 dura 50 dias e 4 dura 300; 3 não tem histórico
    assert.deepEqual(r.map((p) => p.idProduto), [2, 1, 4, 3]);
});
