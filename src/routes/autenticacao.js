const express=require("express");
const auth=require("../services/autenticacao");
const router=express.Router();
const tentativas=new Map();
const janela=15*60*1000;
const tratar=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
router.use((req,res,next)=>{res.set("Cache-Control","no-store"); if(req.method==="POST" && req.get("Sec-Fetch-Site")==="cross-site") return res.status(403).json({erro:"Origem não permitida."}); next();});
router.post("/login",tratar(async(req,res)=>{
 if(!req.is("application/json")) return res.status(415).json({erro:"Envie JSON."});
 const agora=Date.now(); for(const [k,v] of tentativas) if(v.fim<=agora) tentativas.delete(k);
 const ip=req.ip; const t=tentativas.get(ip)||{n:0,fim:agora+janela};
 if(t.n>=10) return res.status(429).json({erro:"Muitas tentativas. Aguarde 15 minutos."});
 const r=await auth.entrar(req.body?.login,req.body?.senha);
 // Conta só as falhas; login certo zera o contador daquele IP.
 if(!r){ t.n++; tentativas.set(ip,t); return res.status(401).json({erro:"Login ou senha inválidos."}); }
 tentativas.delete(ip);
 auth.sair(req); res.cookie("carwear_session",r.token,{...auth.cookie,maxAge:auth.duracao}); res.json(r.usuario);
}));
router.get("/me",tratar(async(req,res)=>{const u=await auth.usuario(req); if(!u) return res.status(401).json({erro:"Faça login."}); res.json(u);}));
router.post("/aceite-lgpd",tratar(async(req,res)=>{const u=await auth.usuario(req);if(!u)return res.status(401).json({erro:"Faça login."});await auth.aceitarLgpd(u.idUsuario);res.json({ok:true});}));
router.post("/logout",(req,res)=>{auth.sair(req);res.clearCookie("carwear_session",auth.cookie);res.json({ok:true});});
router.post("/senha",tratar(async(req,res)=>{const u=await auth.usuario(req);if(!u)return res.status(401).json({erro:"Faça login."});await require("../services/controleService").trocar(u.idUsuario,req.body?.atual,req.body?.nova);auth.sair(req);res.clearCookie("carwear_session",auth.cookie);res.json({ok:true});}));
module.exports=router;
