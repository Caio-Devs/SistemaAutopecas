// Service de fornecedores (Matheus). Erros viram ErroNegocio para a tela mostrar a mensagem.
const fornecedorModel = require("../models/fornecedorModel");
const { ErroNegocio } = require("../utils/erros");

const FORNECEDOR_PADRAO_ID = Number(process.env.FORNECEDOR_PADRAO_ID) || 1;

function validarId(id) {
    const numero = Number(id);
    if (!Number.isInteger(numero) || numero <= 0) throw new ErroNegocio("ID de fornecedor inválido.");
    if (numero === FORNECEDOR_PADRAO_ID) throw new ErroNegocio("O fornecedor padrão não pode ser alterado.");
    return numero;
}

function validarDados(dados) {
    const nome = String(dados?.nome || "").trim();
    const telefone = String(dados?.telefone || "").trim();
    if (!nome) throw new ErroNegocio("Informe o nome do fornecedor.");
    if (nome.length > 100) throw new ErroNegocio("O nome deve ter no máximo 100 caracteres.");
    if (telefone.length > 25) throw new ErroNegocio("O telefone deve ter no máximo 25 caracteres.");
    return { nome, telefone: telefone || null };
}

async function listar() {
    return fornecedorModel.listarTodos(FORNECEDOR_PADRAO_ID);
}

async function obter(id) {
    const fornecedor = await fornecedorModel.buscarPorId(validarId(id));
    if (!fornecedor) throw new ErroNegocio("Fornecedor não encontrado.", 404);
    return fornecedor;
}

async function cadastrar(dados) {
    const idFornecedor = await fornecedorModel.cadastrar(validarDados(dados));
    return { mensagem: "Fornecedor cadastrado com sucesso.", idFornecedor };
}

async function editar(id, dados) {
    id = validarId(id);
    dados = validarDados(dados);
    const fornecedor = await fornecedorModel.buscarPorId(id);
    if (!fornecedor || !fornecedor.ativo) throw new ErroNegocio("Fornecedor não encontrado ou inativo.", 404);
    if (!(await fornecedorModel.editar(id, dados))) throw new ErroNegocio("Não foi possível atualizar o fornecedor.");
    return { mensagem: "Fornecedor atualizado com sucesso." };
}

async function inativar(id) {
    if (!(await fornecedorModel.inativar(validarId(id)))) {
        throw new ErroNegocio("Fornecedor não encontrado ou já inativo.", 404);
    }
    return { mensagem: "Fornecedor inativado com sucesso." };
}

async function reativar(id) {
    if (!(await fornecedorModel.reativar(validarId(id)))) {
        throw new ErroNegocio("Fornecedor não encontrado ou já ativo.", 404);
    }
    return { mensagem: "Fornecedor reativado com sucesso." };
}

module.exports = { listar, obter, cadastrar, editar, inativar, reativar };
