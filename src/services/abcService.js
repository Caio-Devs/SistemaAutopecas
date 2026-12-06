// =====================================================================
// Classificação ABC (RF31, HU34)
// Calculada na hora, a partir das vendas do período (não fica em tabela).
// Regra: ordenando do maior para o menor faturamento, os produtos que
// formam os primeiros 80% do total são A, até 95% são B e o resto é C.
// =====================================================================

const { arvore } = require("./arvoreProdutos");
const vendaModel = require("../models/vendaModel");
const { formatarCodigo } = require("../utils/codigo");
const { ErroNegocio } = require("../utils/erros");

const LIMITE_A = 80;
const LIMITE_B = 95;
const REGRA = "Do maior para o menor faturamento: A = produtos que formam os primeiros 80% do total; " +
    "B = os seguintes até 95%; C = o restante.";

const formatarPercentual = (valor) => valor.toFixed(1).replace(".", ",");

/**
 * Recebe [{ idProduto, quantidade, faturamento }] e devolve a lista ordenada,
 * com participação, acumulado, classe e a justificativa de cada produto (RN10).
 */
function classificarABC(linhas) {
    const itens = linhas
        .map((l) => ({ ...l, centavos: Math.round(Number(l.faturamento) * 100) }))
        .filter((l) => l.centavos > 0)
        .sort((a, b) => b.centavos - a.centavos || a.idProduto - b.idProduto);
    const totalCentavos = itens.reduce((soma, l) => soma + l.centavos, 0);

    let acumuladoCentavos = 0;
    return itens.map(({ centavos, ...l }, indice) => {
        const anterior = acumuladoCentavos / totalCentavos * 100;
        acumuladoCentavos += centavos;
        const participacao = centavos / totalCentavos * 100;
        const acumulado = acumuladoCentavos / totalCentavos * 100;
        const classe = anterior < LIMITE_A ? "A" : anterior < LIMITE_B ? "B" : "C";
        const limite = classe === "A" ? `abaixo de ${LIMITE_A}%` : classe === "B" ? `entre ${LIMITE_A}% e ${LIMITE_B}%` : `acima de ${LIMITE_B}%`;
        return {
            ...l,
            faturamento: centavos / 100,
            posicao: indice + 1,
            participacao,
            acumulado,
            classe,
            justificativa: `Representa ${formatarPercentual(participacao)}% do faturamento. ` +
                `Antes dele, o acumulado era ${formatarPercentual(anterior)}% (${limite}), então é classe ${classe}.`
        };
    });
}

async function calcular({ inicio, fim } = {}) {
    const dataValida = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "");
    if ((inicio && !dataValida(inicio)) || (fim && !dataValida(fim))) throw new ErroNegocio("Período inválido.");
    if (inicio && fim && inicio > fim) throw new ErroNegocio("A data inicial não pode ser depois da final.");

    const produtos = classificarABC(await vendaModel.totaisPorProduto({ inicio, fim })).map((p) => {
        const produto = arvore.buscar(p.idProduto);
        return {
            ...p,
            codigo: formatarCodigo(p.idProduto, produto ? produto.tipo : "FISICO"),
            descricao: produto ? produto.descricao : "(produto não encontrado)",
            tipo: produto ? produto.tipo : null,
            idCategoria: produto ? produto.idCategoria : null,
            categoria: produto ? produto.categoria : null,
            estoqueAtual: produto ? produto.estoqueAtual : null
        };
    });

    const resumo = { A: 0, B: 0, C: 0 };
    const faturamentoClasse = { A: 0, B: 0, C: 0 };
    let total = 0;
    for (const p of produtos) {
        resumo[p.classe]++;
        faturamentoClasse[p.classe] += p.faturamento;
        total += p.faturamento;
    }

    return { periodo: { inicio: inicio || null, fim: fim || null }, regra: REGRA, total, resumo, faturamentoClasse, produtos };
}

module.exports = { classificarABC, calcular, REGRA };
