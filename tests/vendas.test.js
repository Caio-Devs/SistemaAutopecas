// Testes das regras puras de Vendas e da Classificação ABC (não precisam de banco).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { agruparItens } = require("../src/services/vendaService");
const { classificarABC } = require("../src/services/abcService");

test("Venda sem itens é recusada (RN02)", () => {
    assert.throws(() => agruparItens([]), /pelo menos um item/);
    assert.throws(() => agruparItens(undefined), /pelo menos um item/);
});

test("Quantidade zero, negativa ou quebrada é recusada (HU14)", () => {
    for (const quantidade of [0, -1, 1.5, "a"]) {
        assert.throws(() => agruparItens([{ idProduto: 1, quantidade }]), /inteiro maior que zero/);
    }
});

test("Itens repetidos são somados e ordenados por produto", () => {
    assert.deepEqual(
        agruparItens([{ idProduto: 5, quantidade: 1 }, { idProduto: 2, quantidade: 3 }, { idProduto: 5, quantidade: 2 }]),
        [{ idProduto: 2, quantidade: 3 }, { idProduto: 5, quantidade: 3 }]
    );
});

test("Curva ABC: A até 80%, B até 95%, C o resto", () => {
    const resultado = classificarABC([
        { idProduto: 1, quantidade: 1, faturamento: 700 },
        { idProduto: 2, quantidade: 1, faturamento: 150 },
        { idProduto: 3, quantidade: 1, faturamento: 100 },
        { idProduto: 4, quantidade: 1, faturamento: 50 },
        { idProduto: 5, quantidade: 1, faturamento: 0 }     // sem faturamento: fica de fora
    ]);
    assert.deepEqual(resultado.map((p) => [p.idProduto, p.classe]), [[1, "A"], [2, "A"], [3, "B"], [4, "C"]]);
    assert.equal(resultado[0].participacao, 70);
    assert.equal(resultado.at(-1).acumulado, 100);
    assert.match(resultado[2].justificativa, /85,0%.*classe B/);
});

test("Curva ABC: o produto que sozinho passa de 80% continua A", () => {
    const [primeiro, segundo] = classificarABC([
        { idProduto: 1, quantidade: 1, faturamento: 90 },
        { idProduto: 2, quantidade: 1, faturamento: 10 }
    ]);
    assert.equal(primeiro.classe, "A");
    assert.equal(segundo.classe, "B");   // acumulado antes dele: 90% (entre 80% e 95%)
});
