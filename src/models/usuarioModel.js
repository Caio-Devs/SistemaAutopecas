// =====================================================================
// Model de usuários: consultas SQL da tabela usuarios integrada a perfis.
// Todas as consultas usam parâmetros (?) contra injeção de SQL (RNF03).
// =====================================================================

const { pool } = require("../config/database");

/**
 * Busca os dados de um usuário e seu perfil de acesso pelo login.
 * @param {string} loginUsuario - Login digitado (ex.: 'admin' ou 'operador')
 */
async function buscarPorLogin(loginUsuario) {
    const [linhas] = await pool.execute(
        `SELECT u.id_usuario,
                u.nome_usuario,
                u.login_usuario,
                u.senha_hash,
                u.ativo,
                p.id_perfil,
                p.tipo_perfil
           FROM usuarios u
           INNER JOIN perfis p ON u.id_perfil = p.id_perfil
          WHERE u.login_usuario = ?
          LIMIT 1`,
        [loginUsuario]
    );

    return linhas[0] || null;
}

/**
 * Registra a data/hora do aceite do Termo LGPD e Políticas de Uso (RF10).
 * Compatível com bancos já existentes que ainda não tenham a coluna opcional.
 */
async function registrarAceiteLgpd(idUsuario) {
    try {
        await pool.execute(
            `UPDATE usuarios
                SET data_aceite_lgpd = COALESCE(data_aceite_lgpd, NOW())
              WHERE id_usuario = ?`,
            [idUsuario]
        );
    } catch (erro) {
        // Ignora caso o banco local antigo ainda não possua a coluna data_aceite_lgpd
    }
}

module.exports = { buscarPorLogin, registrarAceiteLgpd };
