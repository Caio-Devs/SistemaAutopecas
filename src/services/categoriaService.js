// =====================================================================
// Regras de negócio das categorias de produto e de despesa (RF06)
// - Categoria em uso não é apagada: é inativada (RN06) e some das listas
//   de novos cadastros, mas os registros antigos continuam com ela.
// =====================================================================

const categoriaModel = require("../models/categoriaModel");
const { arvore } = require("./arvoreProdutos");
const { ErroNegocio } = require("../utils/erros");

function lerTipo(tipo) {
    if (!categoriaModel.TABELAS[tipo]) throw new ErroNegocio("Tipo de categoria inválido (use produto ou despesa).");
    return tipo;
}

function validarNome(dados) {
    const nome = String(dados?.nome || "").trim();
    if (!nome) throw new ErroNegocio("Informe o nome da categoria.");
    if (nome.length > 80) throw new ErroNegocio("O nome deve ter no máximo 80 caracteres.");
    return nome;
}

async function buscar(tipo, id) {
    const categoria = await categoriaModel.buscarPorId(lerTipo(tipo), Number(id));
    if (!categoria) throw new ErroNegocio("Categoria não encontrada.", 404);
    return categoria;
}

/** O banco não deixa dois nomes iguais (índice UNIQUE); a mensagem fica clara para a tela. */
async function semNomeRepetido(acao) {
    try {
        return await acao();
    } catch (erro) {
        if (erro.code === "ER_DUP_ENTRY") throw new ErroNegocio("Já existe uma categoria com esse nome.");
        throw erro;
    }
}

const paraTela = (c) => ({ ...c, ativo: c.ativo === 1, emUso: Number(c.emUso || 0) });

async function listar(tipo) {
    return (await categoriaModel.listarTodas(lerTipo(tipo))).map(paraTela);
}

async function cadastrar(dados) {
    const tipo = lerTipo(dados?.tipo);
    const nome = validarNome(dados);
    const id = await semNomeRepetido(() => categoriaModel.inserir(tipo, nome));
    return paraTela(await buscar(tipo, id));
}

async function renomear(tipo, id, dados) {
    const categoria = await buscar(tipo, id);
    const nome = validarNome(dados);
    await semNomeRepetido(() => categoriaModel.renomear(tipo, categoria.idCategoria, nome));

    // Os produtos na árvore guardam o nome da categoria: atualiza sem ir ao banco.
    if (tipo === "produto") {
        arvore.percorrerEmOrdem((p) => { if (p.idCategoria === categoria.idCategoria) p.categoria = nome; });
    }
    return paraTela(await buscar(tipo, categoria.idCategoria));
}

async function alterarAtivo(tipo, id, ativo) {
    const categoria = await buscar(tipo, id);
    await categoriaModel.alterarAtivo(tipo, categoria.idCategoria, ativo);
    return paraTela(await buscar(tipo, categoria.idCategoria));
}

module.exports = { listar, cadastrar, renomear, alterarAtivo };
