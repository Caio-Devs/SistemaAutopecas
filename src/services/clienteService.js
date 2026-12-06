// =====================================================================
// Regras de negócio dos clientes (RF07, RF09, RF33, HU18 a HU21)
// =====================================================================

const clienteModel = require("../models/clienteModel");
const vendaModel = require("../models/vendaModel");
const { ErroNegocio } = require("../utils/erros");

// shortcut: o cliente anonimizado é reconhecido pelo nome; se precisar de mais, criar uma coluna "anonimizado".
const NOME_ANONIMIZADO = "Cliente anonimizado";
const anonimizado = (cliente) => cliente.nome.startsWith(NOME_ANONIMIZADO);

function validar(dados) {
    const nome = String(dados?.nome || "").trim();
    const telefone = String(dados?.telefone || "").trim();
    if (!nome) throw new ErroNegocio("Informe o nome do cliente.");
    if (nome.length > 100) throw new ErroNegocio("O nome deve ter no máximo 100 caracteres.");
    if (telefone.length > 25) throw new ErroNegocio("O telefone deve ter no máximo 25 caracteres.");
    if (telefone && !/^[0-9()+\-\s]+$/.test(telefone)) throw new ErroNegocio("O telefone deve ter só números, espaços, parênteses, + ou -.");
    return { nome, telefone: telefone || null };
}

const paraTela = (c) => ({ ...c, ativo: c.ativo === 1, anonimizado: anonimizado(c) });

async function buscar(id) {
    const cliente = await clienteModel.buscarPorId(Number(id));
    if (!cliente) throw new ErroNegocio("Cliente não encontrado.", 404);
    return cliente;
}

async function listar({ busca, status } = {}) {
    const texto = String(busca || "").trim().slice(0, 100);
    return (await clienteModel.listar({ busca: texto, status })).map(paraTela);
}

async function obter(id) {
    return paraTela(await buscar(id));
}

async function resumo() {
    const { total, ativos } = await clienteModel.contagem();
    return { total: Number(total), ativos: Number(ativos), inativos: Number(total) - Number(ativos) };
}

async function cadastrar(dados) {
    const id = await clienteModel.inserir(validar(dados));
    return obter(id);
}

async function editar(id, dados) {
    const cliente = await buscar(id);
    if (anonimizado(cliente)) throw new ErroNegocio("Cliente anonimizado não pode ser editado (LGPD).");
    await clienteModel.atualizar(cliente.idCliente, validar(dados));
    return obter(cliente.idCliente);
}

/** Inativar em vez de excluir: as vendas antigas continuam ligadas ao cliente (RN06). */
async function alterarAtivo(id, ativo) {
    const cliente = await buscar(id);
    if (ativo && anonimizado(cliente)) throw new ErroNegocio("Cliente anonimizado não pode ser reativado (LGPD).");
    await clienteModel.alterarAtivo(cliente.idCliente, ativo);
    return obter(cliente.idCliente);
}

/** LGPD: troca o nome por um texto genérico, apaga o telefone e inativa. As vendas ficam (RF33). */
async function anonimizar(id) {
    const cliente = await buscar(id);
    if (anonimizado(cliente)) throw new ErroNegocio("Este cliente já foi anonimizado.");
    await clienteModel.anonimizar(cliente.idCliente, `${NOME_ANONIMIZADO} #${cliente.idCliente}`);
    return obter(cliente.idCliente);
}

/** Histórico de compras com o total gasto (HU20). */
async function historico(id) {
    const cliente = await buscar(id);
    // A lista mostra as 500 compras mais recentes; o total gasto é somado no banco, sem limite.
    const [vendas, dias] = await Promise.all([
        vendaModel.listar({ idCliente: cliente.idCliente, limite: 500 }),
        vendaModel.porDia({ idCliente: cliente.idCliente })
    ]);
    const totalGasto = dias.reduce((soma, d) => soma + Math.round(d.faturamento * 100), 0) / 100;
    return { cliente: paraTela(cliente), vendas, totalGasto };
}

module.exports = { listar, obter, resumo, cadastrar, editar, alterarAtivo, anonimizar, historico };
