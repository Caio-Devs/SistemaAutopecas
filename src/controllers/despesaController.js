const service=require("../services/despesaService");
const model=require("../models/despesaModel");
async function categorias(req,res){res.json(await model.categorias());}
async function listar(req,res){res.json(await service.listar(req.query));}
async function cadastrar(req,res){res.status(201).json(await service.cadastrar(req.body,req.usuario.idUsuario));}
module.exports={categorias,listar,cadastrar};
