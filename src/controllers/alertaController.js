const service=require("../services/alertaService");
async function listar(req,res){res.set("Cache-Control","no-store");res.json(await service.listar());}
module.exports={listar};
