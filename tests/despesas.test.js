const test=require("node:test");
const assert=require("node:assert/strict");
const {validar,filtros}=require("../src/services/despesaService");
const {permitido}=require("../src/middlewares/permissoes");
const base={descricao:"Energia",valor:"12.34",data:"2026-12-01",categoria:1};
test("Despesa válida",()=>assert.deepEqual(validar(base),base));
for(const [campo,valor] of [["valor",0],["valor",-1],["valor","1.001"],["valor","100000000"],["valor",true],["data","2026-02-30"],["data",""],["descricao"," "],["descricao","x".repeat(201)],["categoria",0],["categoria","1 OR 1=1"]]){
 test("Despesa rejeita "+campo+" "+String(valor).slice(0,20),()=>assert.throws(()=>validar({...base,[campo]:valor})));
}
test("Filtros válidos",()=>assert.deepEqual(filtros({inicio:"2026-12-01",fim:"2026-12-31",categoria:"1"}),{inicio:"2026-12-01",fim:"2026-12-31",categoria:1}));
test("Período invertido",()=>assert.throws(()=>filtros({inicio:"2026-12-31",fim:"2026-12-01"})));
test("Somente administrador gerencia despesas",()=>{for(const perfil of ["administrador","operador"])assert.equal(permitido({perfil,ativo:true,autenticado:true},"gerenciar_despesas"),perfil==="administrador");});
