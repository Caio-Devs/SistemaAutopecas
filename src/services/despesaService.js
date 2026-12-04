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
// ---------------------------------------------------------------------
// RF24 e HU36: despesa anormal. Calculada na hora, como a Curva ABC.
// Regra: a despesa é anormal quando fica mais de 50% acima da média das
// despesas da mesma categoria nos 3 meses (90 dias) antes dela. Só vale
// com pelo menos 3 despesas nesse período (com menos, não há média confiável).
// ---------------------------------------------------------------------
const FATOR_ANORMAL = 1.5, MINIMO_HISTORICO = 3, JANELA_DIAS = 90;
const REGRA_ANORMAL = "valor > média da categoria nos 90 dias anteriores + 50% (mínimo de 3 despesas no período)";
const reais = (centavos) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dia = (data) => Date.parse(data + "T00:00:00Z") / 86400000;

/** Recebe as despesas em ordem de data e devolve as anormais, da mais recente para a mais antiga (RN10). */
function analisarAnomalias(linhas) {
 const anteriores = new Map(); // idCategoria -> [{ dia, centavos }] em ordem de data
 const anormais = [];
 for (const d of linhas) {
  const centavos = Math.round(Number(d.valor) * 100);
  const hoje = dia(d.data);
  const base = (anteriores.get(d.idCategoria) || []).filter((a) => a.dia < hoje && a.dia >= hoje - JANELA_DIAS);
  const soma = base.reduce((t, a) => t + a.centavos, 0);
  // centavos > 1,5 × (soma / quantidade), comparado sem dividir para não arredondar a média
  if (base.length >= MINIMO_HISTORICO && centavos * base.length > FATOR_ANORMAL * soma) {
   const media = Math.round(soma / base.length);
   const acima = Math.round((centavos / media - 1) * 100);
   anormais.push({
    id: d.id, data: d.data, categoria: d.categoria, descricao: d.descricao, valor: centavos / 100, media: media / 100,
    dadosEntrada: "valor = " + reais(centavos) + "; média de " + d.categoria + " nos 90 dias anteriores = " + reais(media) + " (" + base.length + " despesas)",
    regra: REGRA_ANORMAL,
    resultado: "Despesa " + acima + "% acima da média de " + d.categoria + ". Confira se o valor está certo."
   });
  }
  if (!anteriores.has(d.idCategoria)) anteriores.set(d.idCategoria, []);
  anteriores.get(d.idCategoria).push({ dia: hoje, centavos });
 }
 return anormais.reverse();
}
async function anomalias() {
 const umAno = new Date(); umAno.setFullYear(umAno.getFullYear() - 1);
 const desde = umAno.toISOString().slice(0, 10);
 // os 90 dias a mais só servem de base para a média; a lista mostra os últimos 12 meses
 const lista = analisarAnomalias(await require("../models/despesaModel").ultimos12Meses()).filter((a) => a.data >= desde);
 return { regra: REGRA_ANORMAL, anomalias: lista };
}
module.exports={analisarAnomalias,anomalias,validar,filtros,dataValida,listar,cadastrar,editar};
