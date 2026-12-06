// =====================================================================
// Rotas da API (todas começam com /api)
// =====================================================================

const express = require("express");
const produtoController = require("../controllers/produtoController");
const estoqueController = require("../controllers/estoqueController");
const apoioController = require("../controllers/apoioController");
const vendaController = require("../controllers/vendaController");
const categoriaController = require("../controllers/categoriaController");
const clienteController = require("../controllers/clienteController");
const fornecedorController = require("../controllers/fornecedorController");
const { arvoreDisponivel } = require("../middlewares/arvoreDisponivel");
const { usuarioAtual } = require("../middlewares/usuario");

const router = express.Router();
const { exigir } = require("../middlewares/permissoes");
router.use("/auth", require("./autenticacao"));

// Passa erros de funções assíncronas para o middleware de erros.
const tratar = (funcao) => (req, res, next) => Promise.resolve(funcao(req, res, next)).catch(next);

router.get("/saude", (req, res) => res.json({ ok: true }));

router.use(usuarioAtual);
const controles=require("../services/controleService");
router.get("/controles",exigir("gerenciar_funcionarios"),tratar(async(req,res)=>res.json({usuarios:await controles.listar(),acoes:require("../middlewares/permissoes").acoesOperador})));
router.post("/controles",exigir("gerenciar_funcionarios"),tratar(async(req,res)=>res.status(201).json(await controles.criar(req.body))));
router.put("/controles/:id",exigir("gerenciar_funcionarios"),tratar(async(req,res)=>res.json(await controles.alterar(req.params.id,req.body))));
router.post("/controles/:id/senha",exigir("gerenciar_funcionarios"),tratar(async(req,res)=>res.json(await controles.redefinir(req.params.id))));
router.get("/funcionarios", exigir("gerenciar_funcionarios"), tratar(async (req, res) => res.json(await require("../services/funcionarioService").listar())));
const despesaController = require("../controllers/despesaController");
router.get("/despesas/anomalias", exigir("gerenciar_despesas"), tratar(despesaController.anomalias));
router.get("/despesas/categorias", exigir("gerenciar_despesas"), tratar(despesaController.categorias));
router.get("/despesas", exigir("gerenciar_despesas"), tratar(despesaController.listar));
router.post("/despesas", exigir("gerenciar_despesas"), tratar(despesaController.cadastrar));
router.put("/despesas/:id", exigir("gerenciar_despesas"), tratar(despesaController.editar));
router.get("/vendas/minhas", exigir("consultar_vendas_proprias"), tratar(async(req,res)=>{
 const {pool}=require("../config/database");
 const [vendas]=await pool.execute("SELECT id_venda,data_venda,valor_total FROM vendas WHERE id_usuario=? ORDER BY data_venda DESC LIMIT 500",[req.usuario.idUsuario]);
 res.json(vendas);
}));
router.use(arvoreDisponivel);

// Alertas e previsão de demanda: leem os produtos da Árvore AVL
router.get("/alertas", exigir("consultar_alertas"), tratar(require("../controllers/alertaController").listar));
router.get("/previsao", exigir("consultar_alertas"), tratar(require("../controllers/alertaController").previsao));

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

// Vendas (o Operador só vê as próprias; isso é conferido no service)
router.get("/vendas", exigir("registrar_venda"), tratar(vendaController.listar));
router.get("/vendas/resumo", exigir("registrar_venda"), tratar(vendaController.resumo));
router.get("/vendas/por-dia", exigir("registrar_venda"), tratar(vendaController.porDia));
router.get("/vendas/:id", exigir("registrar_venda"), tratar(vendaController.obter));
router.post("/vendas", exigir("registrar_venda"), tratar(vendaController.registrar));

// Categorias de produto e de despesa (GET /categorias, mais abaixo, é a lista de categorias de produto ativas)
router.get("/categorias/gerenciamento", exigir("gerenciar_categorias"), tratar(categoriaController.listar));
router.post("/categorias", exigir("gerenciar_categorias"), tratar(categoriaController.cadastrar));
router.put("/categorias/:tipo/:id", exigir("gerenciar_categorias"), tratar(categoriaController.renomear));
router.patch("/categorias/:tipo/:id/inativar", exigir("gerenciar_categorias"), tratar(categoriaController.inativar));
router.patch("/categorias/:tipo/:id/reativar", exigir("gerenciar_categorias"), tratar(categoriaController.reativar));

// Classificação ABC
router.get("/abc", exigir("consultar_abc"), tratar(vendaController.abc));

// Clientes
router.get("/clientes", exigir("consultar_clientes"), tratar(clienteController.listar));
router.get("/clientes/resumo", exigir("consultar_clientes"), tratar(clienteController.resumo));
router.get("/clientes/:id", exigir("consultar_clientes"), tratar(clienteController.obter));
router.get("/clientes/:id/historico", exigir("consultar_historico_cliente"), tratar(clienteController.historico));
router.post("/clientes", exigir("cadastrar_cliente"), tratar(clienteController.cadastrar));
router.put("/clientes/:id", exigir("editar_cliente"), tratar(clienteController.editar));
router.patch("/clientes/:id/inativar", exigir("inativar_cliente"), tratar(clienteController.inativar));
router.patch("/clientes/:id/reativar", exigir("inativar_cliente"), tratar(clienteController.reativar));
router.patch("/clientes/:id/anonimizar", exigir("anonimizar_cliente"), tratar(clienteController.anonimizar));

// Fornecedores (gerenciamento do Matheus; GET /fornecedores, mais abaixo, é a lista para os selects)
router.get("/fornecedores/gerenciamento", exigir("gerenciar_fornecedores"), tratar(fornecedorController.listar));
router.get("/fornecedores/:id", exigir("gerenciar_fornecedores"), tratar(fornecedorController.obter));
router.post("/fornecedores", exigir("gerenciar_fornecedores"), tratar(fornecedorController.cadastrar));
router.put("/fornecedores/:id", exigir("gerenciar_fornecedores"), tratar(fornecedorController.editar));
router.patch("/fornecedores/:id/inativar", exigir("gerenciar_fornecedores"), tratar(fornecedorController.inativar));
router.patch("/fornecedores/:id/reativar", exigir("gerenciar_fornecedores"), tratar(fornecedorController.reativar));

// Apoio
router.get("/categorias", exigir("consultar_categorias"), tratar(apoioController.categorias));
router.get("/fornecedores", exigir("consultar_fornecedores"), tratar(apoioController.fornecedores));
router.get("/estrutura/avl", exigir("consultar_estoque"), tratar(apoioController.arvore));
router.post("/estrutura/avl/recarregar", exigir("recarregar_avl"), tratar(apoioController.recarregarArvore));

router.use((req, res) => res.status(404).json({ erro: "Rota não encontrada." }));

module.exports = router;
