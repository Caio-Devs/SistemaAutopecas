const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const { pool } = require("../config/database");
const controles=require("./controleService");
const sessoes = new Map();
const duracao = 8 * 60 * 60 * 1000;
const perfil = p => String(p).toLowerCase();
const chave = token => crypto.createHash("sha256").update(token).digest("hex");
async function buscar(where, valor) {
 await controles.preparar();
 const [rows] = await pool.execute("SELECT u.id_usuario, u.nome_usuario, u.login_usuario, u.senha_hash, u.ativo, u.data_aceite_lgpd, p.tipo_perfil,c.permissoes,c.temporaria,c.versao FROM usuarios u JOIN perfis p ON p.id_perfil=u.id_perfil LEFT JOIN controles_acesso c ON c.id_usuario=u.id_usuario WHERE "+where+" = ?", [valor]);
 return rows[0];
}
function publico(u) { return {idUsuario:u.id_usuario,nome:u.nome_usuario,perfil:perfil(u.tipo_perfil),ativo:true,autenticado:true,aceiteLgpd:u.data_aceite_lgpd!=null,temporaria:Boolean(u.temporaria),permissoes:u.permissoes==null?null:JSON.parse(u.permissoes)}; }
function valido(u) { return u && Number(u.ativo)===1 && ["administrador","operador"].includes(perfil(u.tipo_perfil)); }
async function entrar(login, senha) {
 if(typeof login!=="string" || typeof senha!=="string" || login.length>50 || Buffer.byteLength(senha)>72 || !senha) return null;
 const u=await buscar("u.login_usuario",login.trim());
 const ok=await bcrypt.compare(senha,u?.senha_hash || "$2b$10$8Gix3gPqqUE0soqGypRyh.qTlo.n9EEVbWSCInmlf3cFs81RmZAo2");
 if(!ok || !valido(u)) return null;
 const token=crypto.randomBytes(32).toString("hex");
 for(const [k,s] of sessoes) if(s.expira<=Date.now()) sessoes.delete(k);
 sessoes.set(chave(token),{id:u.id_usuario,versao:Number(u.versao||0),expira:Date.now()+duracao});
 return {token,usuario:publico(u)};
}
function tokenAtual(req) { return /(?:^|;\s*)carwear_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie||"")?.[1]; }
async function usuario(req) {
 const token=tokenAtual(req); if(!token) return null;
 const k=chave(token), s=sessoes.get(k);
 if(!s || s.expira<=Date.now()) { sessoes.delete(k); return null; }
 const u=await buscar("u.id_usuario",s.id);
 if(!valido(u)||Number(u.versao||0)!==s.versao) { sessoes.delete(k); return null; }
 return publico(u);
}
// RF10: grava a data do aceite do aviso de privacidade (só na primeira vez).
async function aceitarLgpd(id) { await pool.execute("UPDATE usuarios SET data_aceite_lgpd=NOW() WHERE id_usuario=? AND data_aceite_lgpd IS NULL",[id]); }
function sair(req) { const token=tokenAtual(req); if(token) sessoes.delete(chave(token)); }
const cookie={httpOnly:true,sameSite:"strict",secure:process.env.NODE_ENV==="production",path:"/"};
module.exports={entrar,aceitarLgpd,usuario,sair,cookie,duracao};
