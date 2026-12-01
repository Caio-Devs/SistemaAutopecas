// =====================================================================
// Funcionários (só consulta). O cadastro e as permissões ficam em Controles.
// =====================================================================

const { pool, garantirColuna } = require("../config/database");

let preparada;
// A coluna data_cadastro nasceu depois do banco do site: entra sozinha uma vez.
function preparar() {
    return preparada || (preparada = garantirColuna("usuarios", "data_cadastro", "DATETIME NULL DEFAULT CURRENT_TIMESTAMP")
        .catch((erro) => { preparada = null; throw erro; }));
}

async function listar() {
    await preparar();
    const [linhas] = await pool.query(
        `SELECT u.id_usuario AS idUsuario, u.nome_usuario AS nome, u.login_usuario AS login,
                p.tipo_perfil AS perfil, u.ativo = 1 AS ativo, u.data_cadastro AS dataCadastro
           FROM usuarios u JOIN perfis p ON p.id_perfil = u.id_perfil
          ORDER BY u.nome_usuario`
    );
    return linhas.map((f) => ({ ...f, ativo: Boolean(f.ativo) }));
}

module.exports = { preparar, listar };
