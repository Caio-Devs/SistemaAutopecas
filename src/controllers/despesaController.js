const service=require("../services/despesaService");
const model=require("../models/despesaModel");
async function categorias(req,res){res.json(await model.categorias());}
async function listar(req,res){res.json(await service.listar(req.query));}
async function cadastrar(req,res){res.status(201).json(await service.cadastrar(req.body,req.usuario.idUsuario));}
async function editar(req,res){res.json(await service.editar(req.params.id,req.body));}
async function anomalias(req,res){res.set("Cache-Control","no-store");res.json(await service.anomalias());}
module.exports={anomalias,categorias,listar,cadastrar,editar};
