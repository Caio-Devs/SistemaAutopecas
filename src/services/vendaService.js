// =====================================================================
// Regras de negócio das vendas (RF16 a RF20)
// - A venda, os itens, a baixa do estoque e as movimentações SAIDA/VENDA
//   acontecem numa única transação (RN04, RNF14). Se algo falhar, nada é gravado.
// - O preço vem do cadastro do produto, lido com a linha travada (o operador
//   não escolhe o preço; alterar preço é só do Administrador).
// - Depois do commit: banco → árvore AVL e alertas de reposição (RN07).
// =====================================================================

const { emTransacao } = require("../config/database");
const { arvore } = require("./arvoreProdutos");
const { lerData, depoisDaMovimentacao, FORNECEDOR_PADRAO_ID } = require("./estoqueService");
const produtoModel = require("../models/produtoModel");
const movimentacaoModel = require("../models/movimentacaoModel");
const vendaModel = require("../models/vendaModel");
const clienteModel = require("../models/clienteModel");
const { formatarCodigo } = require("../utils/codigo");
const { ErroNegocio } = require("../utils/erros");

const admin = (usuario) => usuario?.perfil === "administrador";
const dataValida = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "");

/**
 * Valida os itens e junta produtos repetidos (RN02, HU13, HU14).
 * Ordena por id para as travas serem pegas sempre na mesma ordem (evita deadlock).
 */
function agruparItens(itens) {
    if (!Array.isArray(itens) || itens.length === 0) {
        throw new ErroNegocio("Adicione pelo menos um item à venda (RN02).");
    }
    if (itens.length > 100) throw new ErroNegocio("A venda pode ter no máximo 100 itens.");

    const quantidades = new Map();
    for (const item of itens) {
        const idProduto = Number(item?.idProduto);
        const quantidade = Number(item?.quantidade);
        if (!Number.isInteger(idProduto) || idProduto <= 0) throw new ErroNegocio("Produto inválido na venda.");
        if (!Number.isInteger(quantidade) || quantidade <= 0) {
            throw new ErroNegocio("A quantidade de cada item deve ser um número inteiro maior que zero.");
        }
        quantidades.set(idProduto, (quantidades.get(idProduto) || 0) + quantidade);
    }
    return [...quantidades]
        .map(([idProduto, quantidade]) => ({ idProduto, quantidade }))
        .sort((a, b) => a.idProduto - b.idProduto);
}

function nomeDoProduto(idProduto) {
    const produto = arvore.buscar(idProduto);
    return {
        codigo: formatarCodigo(idProduto, produto ? produto.tipo : "FISICO"),
        descricao: produto ? produto.descricao : "(produto não encontrado)",
        tipo: produto ? produto.tipo : null
    };
}

// ---------------------------------------------------------------------
// Registrar venda
// ---------------------------------------------------------------------

async function registrar(dados, usuario) {
    const itens = agruparItens(dados.itens);

    // Conferência rápida pela árvore, antes de abrir a transação.
    for (const item of itens) {
        const produto = arvore.buscar(item.idProduto);
        if (!produto) throw new ErroNegocio("Produto não encontrado.", 404);
        if (!produto.ativo) throw new ErroNegocio(`Produto inativo não pode ser vendido: ${produto.descricao}.`);
    }

    let idCliente = null;
    if (dados.idCliente) {
        idCliente = Number(dados.idCliente);
        if (!Number.isInteger(idCliente) || idCliente <= 0) throw new ErroNegocio("Cliente inválido.");
    }
    const dataVenda = lerData(dados.data);

    const idVenda = await emTransacao(async (conexao) => {
        if (idCliente && !(await clienteModel.buscarAtivo(conexao, idCliente))) {
            throw new ErroNegocio("Cliente inativo ou não encontrado. Escolha outro cliente ou venda no balcão.");
        }

        let totalCentavos = 0;   // em centavos, para não somar erro de arredondamento
        const linhas = [];

        for (const item of itens) {
            const linha = await produtoModel.travarParaMovimentacao(conexao, item.idProduto);
            if (!linha || linha.ativo !== 1) throw new ErroNegocio("Produto indisponível para venda.");

            if (linha.tipo === "FISICO") {
                if (linha.estoque_atual < item.quantidade) {
                    throw new ErroNegocio(
                        `Estoque insuficiente: há ${linha.estoque_atual} unidade(s) de ${linha.descricao} ` +
                        `e a venda pede ${item.quantidade}.`
                    );
                }
                const alterou = await produtoModel.alterarEstoque(conexao, item.idProduto, -item.quantidade);
                if (!alterou) throw new ErroNegocio(`Estoque insuficiente de ${linha.descricao}.`);

                await movimentacaoModel.inserir(conexao, {
                    idUsuario: usuario.idUsuario, idProduto: item.idProduto,
                    idFornecedor: FORNECEDOR_PADRAO_ID(),
                    tipo: "SAIDA", motivo: "VENDA", quantidade: item.quantidade, dataHora: dataVenda
                });
            }

            const precoCentavos = Math.round(Number(linha.preco) * 100);
            totalCentavos += precoCentavos * item.quantidade;
            linhas.push({ ...item, precoUnitario: precoCentavos / 100 });
        }

        const id = await vendaModel.inserir(conexao, {
            dataVenda, valorTotal: totalCentavos / 100, idCliente, idUsuario: usuario.idUsuario
        });
        for (const linha of linhas) await vendaModel.inserirItem(conexao, { ...linha, idVenda: id });
        return id;
    });

    // Depois do commit: atualiza a árvore e confere o estoque mínimo de cada peça vendida.
    const alertas = [];
    for (const item of itens) {
        if (arvore.buscar(item.idProduto)?.tipo !== "FISICO") continue;
        const resultado = await depoisDaMovimentacao(item.idProduto);
        if (resultado.alerta === "gerado") alertas.push(resultado.produto);
    }

    return { venda: await obter(idVenda, usuario), alertas };
}

// ---------------------------------------------------------------------
// Consultas
// ---------------------------------------------------------------------

/** Filtros da consulta. O Administrador pode filtrar por funcionário; o Operador só vê as próprias vendas. */
function filtros({ inicio, fim, cliente, funcionario } = {}, usuario) {
    const idCliente = Number(cliente);
    const idFuncionario = Number(funcionario);
    return {
        inicio: dataValida(inicio) ? inicio : null,
        fim: dataValida(fim) ? fim : null,
        idCliente: Number.isInteger(idCliente) && idCliente > 0 ? idCliente : null,
        idUsuario: admin(usuario)
            ? (Number.isInteger(idFuncionario) && idFuncionario > 0 ? idFuncionario : null)
            : usuario.idUsuario
    };
}

/** Histórico (até 2.000 vendas, as mais recentes). */
async function listar(consulta, usuario) {
    const vendas = await vendaModel.listar(filtros(consulta, usuario));
    return vendas.map((v) => ({ ...v, cliente: v.cliente || "Balcão" }));
}

/** Totais por dia do período, somados no banco: base dos relatórios e do gráfico do painel. */
async function porDia(consulta, usuario) {
    return vendaModel.porDia(filtros(consulta, usuario));
}

async function obter(id, usuario) {
    const venda = await vendaModel.buscarPorId(Number(id));
    if (!venda) throw new ErroNegocio("Venda não encontrada.", 404);
    if (!admin(usuario) && venda.idUsuario !== usuario.idUsuario) {
        throw new ErroNegocio("Acesso não permitido para este perfil.", 403);
    }

    const itens = (await vendaModel.itens(venda.idVenda)).map((item) => ({
        ...item,
        ...nomeDoProduto(item.idProduto),
        subtotal: Math.round(item.precoUnitario * 100) * item.quantidade / 100
    }));
    return { ...venda, cliente: venda.cliente || "Balcão", itens };
}

/** Cartões da tela: hoje e no mês. */
async function resumo(usuario) {
    const inicioDoDia = new Date();
    inicioDoDia.setHours(0, 0, 0, 0);
    const inicioDoMes = new Date(inicioDoDia.getFullYear(), inicioDoDia.getMonth(), 1);
    const idUsuario = admin(usuario) ? null : usuario.idUsuario;

    const [hoje, mes] = await Promise.all([
        vendaModel.totaisDesde(inicioDoDia, idUsuario),
        vendaModel.totaisDesde(inicioDoMes, idUsuario)
    ]);
    const vendasHoje = Number(hoje.vendas);
    return {
        vendasHoje,
        faturamentoHoje: Number(hoje.faturamento),
        ticketMedioHoje: vendasHoje ? Number(hoje.faturamento) / vendasHoje : 0,
        vendasNoMes: Number(mes.vendas),
        faturamentoNoMes: Number(mes.faturamento)
    };
}

module.exports = { porDia, agruparItens, registrar, listar, obter, resumo };
