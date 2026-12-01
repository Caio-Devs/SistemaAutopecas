// Model de categorias (de produto e de despesa)
const { pool, garantirColuna } = require("../config/database");

// Cada tipo de categoria fica numa tabela; os nomes vêm só desta lista (nunca do usuário).
const TABELAS = {
    produto: { tabela: "categorias_produto", id: "id_categoria_produto", uso: "produtos" },
    despesa: { tabela: "categorias_despesa", id: "id_categoria_despesa", uso: "despesas" }
};

let preparada;
/**
 * A tabela categorias_despesa nasceu sem a coluna "ativo". Bancos já instalados
 * (como o TiDB do site) ganham a coluna aqui, uma vez, quando o servidor liga.
 */
function preparar() {
    return preparada || (preparada = garantirColuna("categorias_despesa", "ativo", "TINYINT NOT NULL DEFAULT 1")
        .catch((erro) => { preparada = null; throw erro; }));
}

async function listarAtivas() {
    const [linhas] = await pool.query(
        `SELECT id_categoria_produto AS idCategoria, nome
           FROM categorias_produto WHERE ativo = 1 ORDER BY nome`
    );
    return linhas;
}

async function buscarAtiva(idCategoria, conexao = pool) {
    const [linhas] = await conexao.query(
        "SELECT id_categoria_produto FROM categorias_produto WHERE id_categoria_produto = ? AND ativo = 1",
        [idCategoria]
    );
    return linhas.length > 0;
}

/** Todas as categorias do tipo, com quantos produtos (ou despesas) usam cada uma. */
async function listarTodas(tipo) {
    const t = TABELAS[tipo];
    await preparar();
    const [linhas] = await pool.query(
        `SELECT c.${t.id} AS idCategoria, c.nome, c.ativo,
                (SELECT COUNT(*) FROM ${t.uso} u WHERE u.${t.id} = c.${t.id}) AS emUso
           FROM ${t.tabela} c ORDER BY c.nome`
    );
    return linhas;
}

async function buscarPorId(tipo, idCategoria) {
    const t = TABELAS[tipo];
    await preparar();
    const [linhas] = await pool.query(
        `SELECT ${t.id} AS idCategoria, nome, ativo FROM ${t.tabela} WHERE ${t.id} = ?`, [idCategoria]);
    return linhas[0] || null;
}

async function inserir(tipo, nome) {
    const t = TABELAS[tipo];
    await preparar();
    const [resultado] = await pool.query(`INSERT INTO ${t.tabela} (nome, ativo) VALUES (?, 1)`, [nome]);
    return resultado.insertId;
}

async function renomear(tipo, idCategoria, nome) {
    const t = TABELAS[tipo];
    await pool.query(`UPDATE ${t.tabela} SET nome = ? WHERE ${t.id} = ?`, [nome, idCategoria]);
}

async function alterarAtivo(tipo, idCategoria, ativo) {
    const t = TABELAS[tipo];
    await preparar();
    await pool.query(`UPDATE ${t.tabela} SET ativo = ? WHERE ${t.id} = ?`, [ativo ? 1 : 0, idCategoria]);
}

module.exports = { TABELAS, preparar, listarAtivas, buscarAtiva, listarTodas, buscarPorId, inserir, renomear, alterarAtivo };
