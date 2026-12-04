const service=require("../services/alertaService");
async function listar(req,res){res.set("Cache-Control","no-store");res.json(await service.listar());}
async function previsao(req,res){res.set("Cache-Control","no-store");res.json(await require("../services/previsaoService").listar());}
module.exports={listar,previsao};
