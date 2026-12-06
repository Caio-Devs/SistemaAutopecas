// =====================================================================
// Model de clientes. Só nome e telefone (RNF06: coletar o mínimo).
// =====================================================================

const { pool } = require("../config/database");

const CAMPOS = "id_cliente AS idCliente, nome, telefone, ativo";

async function listar({ busca, status }) {
    const condicoes = [];
    const valores = [];
    if (busca) { condicoes.push("nome LIKE ?"); valores.push(`%${busca}%`); }
    if (status === "ativo") condicoes.push("ativo = 1");
    if (status === "inativo") condicoes.push("ativo = 0");
    const onde = condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "";

    const [linhas] = await pool.query(`SELECT ${CAMPOS} FROM clientes ${onde} ORDER BY nome LIMIT 500`, valores);
    return linhas;
}

async function buscarPorId(idCliente) {
    const [linhas] = await pool.query(`SELECT ${CAMPOS} FROM clientes WHERE id_cliente = ?`, [idCliente]);
    return linhas[0] || null;
}

async function inserir(dados) {
    const [resultado] = await pool.query(
        "INSERT INTO clientes (nome, telefone, ativo) VALUES (?, ?, 1)",
        [dados.nome, dados.telefone]
    );
    return resultado.insertId;
}

async function atualizar(idCliente, dados) {
    await pool.query("UPDATE clientes SET nome = ?, telefone = ? WHERE id_cliente = ?",
        [dados.nome, dados.telefone, idCliente]);
}

async function alterarAtivo(idCliente, ativo) {
    await pool.query("UPDATE clientes SET ativo = ? WHERE id_cliente = ?", [ativo ? 1 : 0, idCliente]);
}

/** LGPD: apaga os dados pessoais e mantém o registro (as vendas continuam ligadas a ele). */
async function anonimizar(idCliente, nomeGenerico) {
    await pool.query("UPDATE clientes SET nome = ?, telefone = NULL, ativo = 0 WHERE id_cliente = ?",
        [nomeGenerico, idCliente]);
}

/** Usado dentro da transação da venda: o cliente tem que existir e estar ativo. */
async function buscarAtivo(conexao, idCliente) {
    const [linhas] = await conexao.query(
        "SELECT id_cliente FROM clientes WHERE id_cliente = ? AND ativo = 1", [idCliente]);
    return linhas.length > 0;
}

async function contagem() {
    const [linhas] = await pool.query(
        "SELECT COUNT(*) AS total, COALESCE(SUM(ativo = 1), 0) AS ativos FROM clientes");
    return linhas[0];
}

module.exports = { listar, buscarPorId, inserir, atualizar, alterarAtivo, anonimizar, buscarAtivo, contagem };
