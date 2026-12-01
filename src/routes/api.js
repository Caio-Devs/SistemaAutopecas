// =====================================================================
// Rotas da API (todas começam com /api)
// =====================================================================

const express = require("express");
const produtoController = require("../controllers/produtoController");
const estoqueController = require("../controllers/estoqueController");
const apoioController = require("../controllers/apoioController");
const { arvoreDisponivel } = require("../middlewares/arvoreDisponivel");
const { usuarioAtual } = require("../middlewares/usuario");

const router = express.Router();
const { exigir } = require("../middlewares/permissoes");
router.use("/auth", require("./autenticacao"));

// Passa erros de funções assíncronas para o middleware de erros.
const tratar = (funcao) => (req, res, next) => Promise.resolve(funcao(req, res, next)).catch(next);

router.get("/saude", (req, res) => res.json({ ok: true }));

router.use(usuarioAtual);
router.get("/alertas", exigir("consultar_alertas"), tratar(require("../controllers/alertaController").listar));
const despesaController = require("../controllers/despesaController");
router.get("/despesas/categorias", exigir("gerenciar_despesas"), tratar(despesaController.categorias));
router.get("/despesas", exigir("gerenciar_despesas"), tratar(despesaController.listar));
router.post("/despesas", exigir("gerenciar_despesas"), tratar(despesaController.cadastrar));
router.get("/vendas/minhas", tratar(async(req,res)=>{
 const {pool}=require("../config/database");
 const [vendas]=await pool.execute("SELECT id_venda,data_venda,valor_total FROM vendas WHERE id_usuario=? ORDER BY data_venda DESC LIMIT 500",[req.usuario.idUsuario]);
 res.json(vendas);
}));
router.use(arvoreDisponivel);

// Produtos e serviços
router.get("/produtos", exigir("consultar_produtos"), tratar(produtoController.listar));
router.get("/produtos/resumo", exigir("consultar_produtos"), tratar(produtoController.resumo));
router.get("/produtos/:id", exigir("consultar_produtos"), tratar(produtoController.obter));
router.post("/produtos", exigir("cadastrar_produto"), tratar(produtoController.cadastrar));
router.put("/produtos/:id", exigir("editar_produto"), tratar(produtoController.editar));
router.patch("/produtos/:id/inativar", exigir("inativar_produto"), tratar(produtoController.inativar));

// Estoque
router.get("/estoque", exigir("consultar_estoque"), tratar(estoqueController.listarPosicao));
router.get("/estoque/resumo", exigir("consultar_estoque"), tratar(estoqueController.resumo));
router.get("/estoque/movimentacoes", exigir("consultar_estoque"), tratar(estoqueController.historico));
router.post("/estoque/entradas", exigir("movimentar_estoque"), tratar(estoqueController.registrarEntrada));
router.post("/estoque/saidas", exigir("movimentar_estoque"), tratar(estoqueController.registrarSaida));

// Apoio
router.get("/categorias", exigir("consultar_categorias"), tratar(apoioController.categorias));
router.get("/fornecedores", exigir("consultar_fornecedores"), tratar(apoioController.fornecedores));
router.get("/estrutura/avl", exigir("consultar_estoque"), tratar(apoioController.arvore));
router.post("/estrutura/avl/recarregar", exigir("recarregar_avl"), tratar(apoioController.recarregarArvore));

router.use((req, res) => res.status(404).json({ erro: "Rota não encontrada." }));

module.exports = router;
