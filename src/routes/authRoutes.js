// =====================================================================
// Rotas de autenticação (/api/auth)
// =====================================================================

const express = require("express");
const authController = require("../controllers/authController");
const { verificarAutenticacao, verificarAutorizacao } = require("../middlewares/authMiddleware");

const router = express.Router();

// Rotas públicas
router.post("/login", (req, res) => authController.login(req, res));
router.post("/logout", (req, res) => authController.logout(req, res));

// Sessão atual
router.get("/me", verificarAutenticacao, (req, res) => authController.usuarioAtual(req, res));

// Rotas de verificação da Tabela-Verdade RN05: L <-> (A ^ P)
router.post(
    "/teste-pdv",
    verificarAutenticacao,
    verificarAutorizacao("Administrador", "Operador"),
    (req, res) => {
        res.json({ sucesso: true, mensagem: "Operação de PDV permitida (A ^ P = V)." });
    }
);

router.put(
    "/teste-admin-preco",
    verificarAutenticacao,
    verificarAutorizacao("Administrador"),
    (req, res) => {
        res.json({ sucesso: true, mensagem: "Alteração administrativa permitida (A ^ P = V)." });
    }
);

module.exports = router;
