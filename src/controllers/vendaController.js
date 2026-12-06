// Controller de vendas e da classificação ABC
const vendaService = require("../services/vendaService");
const abcService = require("../services/abcService");

async function listar(req, res) {
    res.json(await vendaService.listar(req.query, req.usuario));
}

async function porDia(req, res) {
    res.json(await vendaService.porDia(req.query, req.usuario));
}

async function resumo(req, res) {
    res.json(await vendaService.resumo(req.usuario));
}

async function obter(req, res) {
    res.json(await vendaService.obter(req.params.id, req.usuario));
}

async function registrar(req, res) {
    res.status(201).json(await vendaService.registrar(req.body, req.usuario));
}

async function abc(req, res) {
    res.json(await abcService.calcular(req.query));
}

module.exports = { porDia, listar, resumo, obter, registrar, abc };
