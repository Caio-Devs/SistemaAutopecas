// Controller de categorias (produto e despesa)
const categoriaService = require("../services/categoriaService");

async function listar(req, res) {
    res.json(await categoriaService.listar(req.query.tipo));
}

async function cadastrar(req, res) {
    res.status(201).json(await categoriaService.cadastrar(req.body));
}

async function renomear(req, res) {
    res.json(await categoriaService.renomear(req.params.tipo, req.params.id, req.body));
}

async function inativar(req, res) {
    res.json(await categoriaService.alterarAtivo(req.params.tipo, req.params.id, false));
}

async function reativar(req, res) {
    res.json(await categoriaService.alterarAtivo(req.params.tipo, req.params.id, true));
}

module.exports = { listar, cadastrar, renomear, inativar, reativar };
