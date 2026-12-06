const { formatarCodigo } = require("../utils/codigo");
function recomendar(p) {
 if (!p.ativo || p.tipo !== "FISICO" || p.estoqueAtual > p.estoqueMinimo) return null;
 const quantidade = p.estoqueMinimo - p.estoqueAtual + 1;
 return {idProduto:p.idProduto,codigo:formatarCodigo(p.idProduto,p.tipo),descricao:p.descricao,categoria:p.categoria,estoqueAtual:p.estoqueAtual,estoqueMinimo:p.estoqueMinimo,quantidade,regra:"estoque atual <= estoque mínimo",justificativa:"Estoque atual de "+p.estoqueAtual+" unidade(s), mínimo de "+p.estoqueMinimo+". Repor "+quantidade+" unidade(s) para atingir "+(p.estoqueMinimo+1)+" e superar o mínimo."};
}
function resumir(produtos){
 const fisicos=produtos.filter(p=>p.ativo&&p.tipo==="FISICO");
 const alertas=fisicos.map(recomendar).filter(Boolean).sort((a,b)=>a.estoqueAtual-b.estoqueAtual||b.quantidade-a.quantidade);
 const semEstoque=alertas.filter(a=>a.estoqueAtual===0).length;
 return {alertas,ativos:alertas.length,semEstoque,baixo:alertas.length-semEstoque,normal:fisicos.length-alertas.length};
}
// Lê os produtos da Árvore AVL (Banco → Árvore → Sistema); a árvore é atualizada depois de cada commit.
async function listar(){return resumir(require("./arvoreProdutos").arvore.listarEmOrdem());}
// Chamar após o commit da venda, com os IDs dos produtos físicos alterados.
async function aposVenda(ids){
 const {sincronizarProduto}=require("./arvoreProdutos");
 const {verificarEstoqueMinimo}=require("./estoqueService");
 for(const id of new Set(ids)) await verificarEstoqueMinimo(await sincronizarProduto(id));
}
module.exports={recomendar,resumir,listar,aposVenda};
