// =====================================================================
// Rotas da API (todas começam com /api)
// =====================================================================

const express = require("express");
const produtoController = require("../controllers/produtoController");
const estoqueController = require("../controllers/estoqueController");
const apoioController = require("../controllers/apoioController");
const { arvoreDisponivel } = require("../middlewares/arvoreDisponivel");
const { usuarioAtual } = require("../middlewares/usuario");
const { verificarAutorizacao } = require("../middlewares/authMiddleware");

const router = express.Router();

// Passa erros de funções assíncronas para o middleware de erros.
const tratar = (funcao) => (req, res, next) => Promise.resolve(funcao(req, res, next)).catch(next);

// Rotas públicas de diagnóstico (saúde e status da Árvore AVL)
router.get("/saude", (req, res) => res.json({ ok: true }));
router.get("/estrutura/avl", arvoreDisponivel, tratar(apoioController.arvore));

// Demais rotas exigem árvore carregada e sessão autenticada
router.use(arvoreDisponivel, usuarioAtual);

// Produtos e serviços (consulta: Administrador e Operador; escrita: apenas Administrador)
router.get("/produtos", tratar(produtoController.listar));
router.get("/produtos/resumo", tratar(produtoController.resumo));
router.get("/produtos/:id", tratar(produtoController.obter));
router.post("/produtos", verificarAutorizacao("Administrador"), tratar(produtoController.cadastrar));
router.put("/produtos/:id", verificarAutorizacao("Administrador"), tratar(produtoController.editar));
router.patch("/produtos/:id/inativar", verificarAutorizacao("Administrador"), tratar(produtoController.inativar));

// Estoque (consulta, compra e perda: ambos; motivo AJUSTE: validado para Administrador no service)
router.get("/estoque", tratar(estoqueController.listarPosicao));
router.get("/estoque/resumo", tratar(estoqueController.resumo));
router.get("/estoque/movimentacoes", tratar(estoqueController.historico));
router.post("/estoque/entradas", tratar(estoqueController.registrarEntrada));
router.post("/estoque/saidas", tratar(estoqueController.registrarSaida));

// Apoio
router.get("/categorias", tratar(apoioController.categorias));
router.get("/fornecedores", tratar(apoioController.fornecedores));
router.post("/estrutura/avl/recarregar", verificarAutorizacao("Administrador"), tratar(apoioController.recarregarArvore));

router.use((req, res) => res.status(404).json({ erro: "Rota não encontrada." }));

module.exports = router;
