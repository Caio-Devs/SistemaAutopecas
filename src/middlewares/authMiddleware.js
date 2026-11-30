// =====================================================================
// Middlewares de autenticação e autorização por perfil (RN05: L <-> A ^ P)
// =====================================================================

// Avalia a proposição A (Usuário Autenticado)
function verificarAutenticacao(req, res, next) {
    const usuarioSessao = req.session && req.session.usuario;

    if (!usuarioSessao) {
        if (req.originalUrl.startsWith("/api/")) {
            const texto = "Sessão inválida ou expirada. Faça login para continuar.";
            return res.status(401).json({
                sucesso: false,
                erro: texto,
                mensagem: texto
            });
        }
        return res.redirect("/login");
    }

    req.usuario = usuarioSessao;
    return next();
}

// Avalia a conjunção A ^ P (Autenticado E Autorizado para o perfil exigido)
function verificarAutorizacao(...perfisPermitidos) {
    return (req, res, next) => {
        const usuarioSessao = req.session && req.session.usuario;

        if (!usuarioSessao) {
            const texto = "Usuário não autenticado.";
            return res.status(401).json({
                sucesso: false,
                erro: texto,
                mensagem: texto
            });
        }

        const perfil = usuarioSessao.tipo_perfil || usuarioSessao.tipoPerfil;
        if (!perfisPermitidos.includes(perfil)) {
            const texto = "Acesso não permitido para este perfil.";
            return res.status(403).json({
                sucesso: false,
                erro: texto,
                mensagem: texto
            });
        }

        req.usuario = usuarioSessao;
        return next();
    };
}

module.exports = {
    verificarAutenticacao,
    verificarAutorizacao
};
