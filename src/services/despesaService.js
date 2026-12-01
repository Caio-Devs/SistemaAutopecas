const { ErroNegocio } = require("../utils/erros");
function dataValida(v){
 if(typeof v!=="string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || v<"1000-01-01") return false;
 const d=new Date(v+"T00:00:00Z");
 return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10)===v;
}
function categoria(v){
 if(!["string","number"].includes(typeof v)||!/^\d+$/.test(String(v))||!Number.isSafeInteger(Number(v))||Number(v)<=0||Number(v)>2147483647) throw new ErroNegocio("Categoria inválida.");
 return Number(v);
}
function validar(d={}){
 if(!d || typeof d!=="object") throw new ErroNegocio("Dados inválidos.");
 const descricao=typeof d.descricao==="string"?d.descricao.trim():"";
 if(!descricao||descricao.length>200) throw new ErroNegocio("Informe uma descrição de até 200 caracteres.");
 if(!["string","number"].includes(typeof d.valor)||!/^\d{1,8}(\.\d{1,2})?$/.test(String(d.valor))||Number(d.valor)<=0) throw new ErroNegocio("Informe um valor positivo com até duas casas decimais (RN11).");
 if(!dataValida(d.data)) throw new ErroNegocio("Data inválida.");
 return {descricao,valor:Number(d.valor).toFixed(2),data:d.data,categoria:categoria(d.categoria)};
}
function filtros(q={}){
 const f={};
 for(const k of ["inicio","fim"]) if(q[k]!==undefined&&q[k]!==""){if(!dataValida(q[k]))throw new ErroNegocio("Data de filtro inválida.");f[k]=q[k];}
 if(f.inicio&&f.fim&&f.inicio>f.fim)throw new ErroNegocio("Período inválido.");
 if(q.categoria!==undefined&&q.categoria!=="")f.categoria=categoria(q.categoria);
 if(q.busca!==undefined){if(typeof q.busca!=="string"||q.busca.length>200)throw new ErroNegocio("Pesquisa inválida.");f.busca=q.busca.trim();}
 return f;
}
async function listar(q){return require("../models/despesaModel").listar(filtros(q));}
async function cadastrar(d,u){const id=await require("../models/despesaModel").inserir(validar(d),u);if(id===null)throw new ErroNegocio("Categoria não encontrada.");return {id};}
async function editar(id,d){
 const n=Number(id);
 if(!Number.isInteger(n)||n<=0) throw new ErroNegocio("Despesa inválida.");
 const r=await require("../models/despesaModel").atualizar(n,validar(d));
 if(r==="despesa") throw new ErroNegocio("Despesa não encontrada.",404);
 if(r==="categoria") throw new ErroNegocio("Categoria não encontrada ou inativa.");
 return {id:n};
}
module.exports={validar,filtros,dataValida,listar,cadastrar,editar};
