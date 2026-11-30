// =====================================================================
// Usuário que está fazendo a operação: lido da sessão autenticada.
// Recusa com 401 quem não estiver logado.
// =====================================================================

const { verificarAutenticacao } = require("./authMiddleware");

function usuarioAtual(req, res, next) {
    return verificarAutenticacao(req, res, next);
}

module.exports = { usuarioAtual };
