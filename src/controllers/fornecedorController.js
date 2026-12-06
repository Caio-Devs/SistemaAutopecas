// Controller de fornecedores (Matheus)
const fornecedorService = require("../services/fornecedorService");

async function listar(req, res) {
    res.json(await fornecedorService.listar());
}

async function obter(req, res) {
    res.json(await fornecedorService.obter(req.params.id));
}

async function cadastrar(req, res) {
    res.status(201).json(await fornecedorService.cadastrar(req.body));
}

async function editar(req, res) {
    res.json(await fornecedorService.editar(req.params.id, req.body));
}

async function inativar(req, res) {
    res.json(await fornecedorService.inativar(req.params.id));
}

async function reativar(req, res) {
    res.json(await fornecedorService.reativar(req.params.id));
}

module.exports = { listar, obter, cadastrar, editar, inativar, reativar };
