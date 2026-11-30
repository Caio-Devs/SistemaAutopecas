// Importa o framework Express para criar o roteador HTTP
const express = require("express");
// Cria uma instância modular de rotas (será montada sob o prefixo '/api/auth' no app.js)
const router = express.Router();

// Importa o controlador responsável por tratar requisições e respostas HTTP da autenticação
const authController = require("../controllers/AuthController");

// Importa os middlewares que implementam a regra formal RN05: L <-> (A ^ P)
// - verificarAutenticacao: avalia a proposição A (usuário autenticado)
// - verificarAutorizacao: avalia a proposição P (usuário autorizado para o perfil)
const {
  verificarAutenticacao,
  verificarAutorizacao,
} = require("../middlewares/authMiddleware");

// =========================================================================
// ROTAS PÚBLICAS (Não exigem sessão ativa: A pode ser Falso)
// =========================================================================

// POST /api/auth/login -> Recebe { login_usuario, senha } e inicia a sessão (RF01)
router.post("/login", (req, res) => authController.login(req, res));

// POST /api/auth/logout -> Encerra a sessão no servidor e limpa o cookie 'carwear.sid' (RF04)
router.post("/logout", (req, res) => authController.logout(req, res));

// =========================================================================
// ROTA AUTENTICADA (Exige apenas A = Verdadeiro, independente do perfil)
// =========================================================================

// GET /api/auth/me -> Executa 'verificarAutenticacao' antes de devolver os dados do usuário logado
router.get("/me", verificarAutenticacao, (req, res) =>
  authController.usuarioAtual(req, res),
);

// =========================================================================
// ROTAS PROTEGIDAS POR PERFIL — Tabela-Verdade RN05: L <-> (A ^ P)
// =========================================================================

// POST /api/auth/teste-pdv -> Operação operacional de Frente de Caixa
// Exige A = V (autenticado) E P = V (perfil 'Administrador' OU 'Operador')
router.post(
  "/teste-pdv",
  verificarAutenticacao,
  verificarAutorizacao("Administrador", "Operador"),
  (req, res) => {
    res.json({
      sucesso: true,
      mensagem: "Operação de PDV permitida (A ^ P = V).",
    });
  },
);

// PUT /api/auth/teste-admin-preco -> Operação administrativa restrita (ex.: alterar preço)
// Exige A = V (autenticado) E P = V (exclusivamente perfil 'Administrador')
// Se um 'Operador' autenticado tentar acessar (A = V, P = F), o middleware bloqueia com HTTP 403
router.put(
  "/teste-admin-preco",
  verificarAutenticacao,
  verificarAutorizacao("Administrador"),
  (req, res) => {
    res.json({
      sucesso: true,
      mensagem: "Alteração administrativa permitida (A ^ P = V).",
    });
  },
);

// Exporta o conjunto de rotas para ser conectado ao servidor principal em app.js
module.exports = router;
