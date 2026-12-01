// Controller de clientes
const clienteService = require("../services/clienteService");

async function listar(req, res) {
    res.json(await clienteService.listar(req.query));
}

async function resumo(req, res) {
    res.json(await clienteService.resumo());
}

async function obter(req, res) {
    res.json(await clienteService.obter(req.params.id));
}

async function historico(req, res) {
    res.json(await clienteService.historico(req.params.id));
}

async function cadastrar(req, res) {
    res.status(201).json(await clienteService.cadastrar(req.body));
}

async function editar(req, res) {
    res.json(await clienteService.editar(req.params.id, req.body));
}

async function inativar(req, res) {
    res.json(await clienteService.alterarAtivo(req.params.id, false));
}

async function reativar(req, res) {
    res.json(await clienteService.alterarAtivo(req.params.id, true));
}

async function anonimizar(req, res) {
    res.json(await clienteService.anonimizar(req.params.id));
}

module.exports = { listar, resumo, obter, historico, cadastrar, editar, inativar, reativar, anonimizar };
