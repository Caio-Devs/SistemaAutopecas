// Avalia a proposição A (Usuário Autenticado)
function verificarAutenticacao(req, res, next) {
  const usuarioSessao = req.session && req.session.usuario;

  if (!usuarioSessao) {
    // A = Falso -> L = Falso
    if (req.originalUrl.startsWith("/api/")) {
      return res.status(401).json({
        sucesso: false,
        mensagem: "Sessão inválida ou expirada. Faça login para continuar.",
      });
    }
    return res.redirect("/login.html");
  }

  // A = Verdadeiro
  req.usuario = usuarioSessao;
  return next();
}

// Avalia a conjunção A ^ P (Autenticado E Autorizado para o perfil exigido)
function verificarAutorizacao(...perfisPermitidos) {
  return (req, res, next) => {
    const usuarioSessao = req.session && req.session.usuario;

    // Garante A = Verdadeiro
    if (!usuarioSessao) {
      return res.status(401).json({
        sucesso: false,
        mensagem: "Usuário não autenticado.",
      });
    }

    // Avalia P = Verdadeiro se tipo_perfil ('Administrador' | 'Operador') estiver na lista permitida
    const autorizado = perfisPermitidos.includes(usuarioSessao.tipo_perfil);

    if (!autorizado) {
      // A = Verdadeiro, P = Falso -> (A ^ P) = Falso (Ex.: Operador tentando alterar preço)
      return res.status(403).json({
        sucesso: false,
        mensagem:
          "Acesso negado: seu perfil não possui permissão para executar esta operação.",
      });
    }

    // A = Verdadeiro ^ P = Verdadeiro -> L = Verdadeiro
    return next();
  };
}

module.exports = {
  verificarAutenticacao,
  verificarAutorizacao,
};
