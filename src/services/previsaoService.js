// =====================================================================
// Previsão de demanda (RF32)
// Calculada na hora, a partir das vendas dos últimos 90 dias.
// Regra (média móvel simples de 3 períodos): previsão para os próximos
// 30 dias = unidades vendidas nos últimos 90 dias ÷ 3, arredondado para cima.
// Sugestão de compra = previsão + estoque mínimo − estoque atual (se > 0).
// Produto vendido pela primeira vez há menos de 60 dias não tem os 3
// períodos de vendas: mostra "Dados insuficientes para previsão" (HU35).
// =====================================================================

const { formatarCodigo } = require("../utils/codigo");

const REGRA = "Previsão para 30 dias = média das vendas dos 3 últimos períodos de 30 dias (média móvel). " +
    "Comprar = previsão + estoque mínimo − estoque atual.";

const HISTORICO_MINIMO_DIAS = 60; // a primeira venda precisa cair no período mais antigo (61 a 90 dias atrás)

/**
 * produtos: lista do produtoModel; linhas: [{ idProduto, faixa (0, 1 ou 2), quantidade }];
 * primeiras: [{ idProduto, dias }] = há quantos dias foi a primeira venda de cada produto.
 */
function prever(produtos, linhas, primeiras = []) {
    const historico = new Map(primeiras.map((p) => [p.idProduto, Number(p.dias)]));
    const vendas = new Map(); // idProduto -> [61-90 dias, 31-60 dias, últimos 30 dias]
    for (const l of linhas) {
        const faixa = Number(l.faixa);
        if (faixa < 0 || faixa > 2) continue;
        const periodos = vendas.get(l.idProduto) || [0, 0, 0];
        periodos[2 - faixa] += Number(l.quantidade);
        vendas.set(l.idProduto, periodos);
    }
    return produtos
        .filter((p) => p.ativo && p.tipo === "FISICO" && vendas.has(p.idProduto))
        .map((p) => {
            const periodos = vendas.get(p.idProduto);
            const base = { idProduto: p.idProduto, codigo: formatarCodigo(p.idProduto, p.tipo), descricao: p.descricao,
                categoria: p.categoria, periodos, estoqueAtual: p.estoqueAtual, estoqueMinimo: p.estoqueMinimo };
            const dias = historico.get(p.idProduto);
            if (dias === undefined || dias < HISTORICO_MINIMO_DIAS) {
                return { ...base, previsao: null, cobertura: null, comprar: 0,
                    justificativa: "Dados insuficientes para previsão: o produto tem menos de 3 meses de vendas." };
            }
            const total = periodos[0] + periodos[1] + periodos[2];
            const previsao = Math.ceil(total / 3);
            // dias até acabar, no ritmo médio de venda (total / 90 por dia)
            const cobertura = Math.floor((p.estoqueAtual * 90) / total);
            const comprar = Math.max(0, previsao + p.estoqueMinimo - p.estoqueAtual);
            return {
                ...base,
                previsao,
                cobertura,
                comprar,
                justificativa: "Vendas de " + periodos.join(", ") + " unidade(s) nos 3 últimos períodos de 30 dias: média de " +
                    (total / 3).toFixed(1).replace(".", ",") + " por mês. Previsão: " + previsao + " unidade(s). " +
                    (comprar > 0
                        ? "Com estoque de " + p.estoqueAtual + " e mínimo de " + p.estoqueMinimo + ", comprar " + comprar + "."
                        : "O estoque de " + p.estoqueAtual + " cobre a previsão e o mínimo.")
            };
        })
        // primeiro o que precisa de compra; depois, o que acaba antes; sem previsão por último
        .sort((a, b) => (b.comprar > 0) - (a.comprar > 0) || (a.previsao === null) - (b.previsao === null) ||
            a.cobertura - b.cobertura || b.previsao - a.previsao);
}

async function listar() {
    const produtos = require("./arvoreProdutos").arvore.listarEmOrdem(); // Banco → Árvore → Sistema
    const vendaModel = require("../models/vendaModel");
    const [linhas, primeiras] = await Promise.all([vendaModel.quantidadesUltimos90Dias(), vendaModel.diasDesdePrimeiraVenda()]);
    return { regra: REGRA, produtos: prever(produtos, linhas, primeiras) };
}

module.exports = { prever, listar, REGRA };
