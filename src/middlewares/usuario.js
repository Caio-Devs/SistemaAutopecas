const auth=require("../services/autenticacao");
async function usuarioAtual(req,res,next){try{req.usuario=await auth.usuario(req);if(!req.usuario)return res.status(401).json({erro:"Faça login."});res.set("Cache-Control","no-store");if(!["GET","HEAD","OPTIONS"].includes(req.method)&&req.get("Sec-Fetch-Site")==="cross-site")return res.status(403).json({erro:"Origem não permitida."});next();}catch(e){next(e);}}
module.exports={usuarioAtual};
