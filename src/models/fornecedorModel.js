// Model de fornecedores (CRUD do Matheus + consultas usadas pelo estoque)
const { pool } = require("../config/database");

/** Fornecedores ativos, sem o fornecedor padrão ("Não se aplica"). */
async function listarAtivos(idFornecedorPadrao) {
    const [linhas] = await pool.query(
        `SELECT id_fornecedor AS idFornecedor, nome, telefone
           FROM fornecedores
          WHERE ativo = 1 AND id_fornecedor <> ?
          ORDER BY nome`,
        [idFornecedorPadrao]
    );
    return linhas;
}

/** Todos os fornecedores, exceto o padrão. */
async function listarTodos(idFornecedorPadrao) {
    const [linhas] = await pool.query(
        `SELECT id_fornecedor AS idFornecedor, nome, telefone, ativo
           FROM fornecedores
          WHERE id_fornecedor <> ?
          ORDER BY nome`,
        [idFornecedorPadrao]
    );
    return linhas;
}

async function buscarPorId(idFornecedor) {
    const [linhas] = await pool.query(
        "SELECT id_fornecedor AS idFornecedor, nome, telefone, ativo FROM fornecedores WHERE id_fornecedor = ?",
        [idFornecedor]
    );
    return linhas[0] || null;
}

async function buscarAtivo(idFornecedor, conexao = pool) {
    const [linhas] = await conexao.query(
        "SELECT id_fornecedor FROM fornecedores WHERE id_fornecedor = ? AND ativo = 1",
        [idFornecedor]
    );
    return linhas.length > 0;
}

async function cadastrar(dados) {
    const [resultado] = await pool.query(
        "INSERT INTO fornecedores (nome, telefone, ativo) VALUES (?, ?, 1)",
        [dados.nome, dados.telefone]
    );
    return resultado.insertId;
}

async function editar(idFornecedor, dados) {
    await pool.query(
        "UPDATE fornecedores SET nome = ?, telefone = ? WHERE id_fornecedor = ? AND ativo = 1",
        [dados.nome, dados.telefone, idFornecedor]
    );
    return buscarAtivo(idFornecedor);
}

async function inativar(idFornecedor) {
    const [resultado] = await pool.query(
        "UPDATE fornecedores SET ativo = 0 WHERE id_fornecedor = ? AND ativo = 1",
        [idFornecedor]
    );
    return resultado.affectedRows > 0;
}

async function reativar(idFornecedor) {
    const [resultado] = await pool.query(
        "UPDATE fornecedores SET ativo = 1 WHERE id_fornecedor = ? AND ativo = 0",
        [idFornecedor]
    );
    return resultado.affectedRows > 0;
}

module.exports = { listarAtivos, listarTodos, buscarPorId, buscarAtivo, cadastrar, editar, inativar, reativar };
