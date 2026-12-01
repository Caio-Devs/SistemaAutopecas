(function(){
 const C=window.CarWear;
 C.paginas.despesas={async iniciar(root){
 const $=id=>root.querySelector("#"+id);
 const form=$("formDespesa"), filtro=$("filtroDespesas"), msg=$("mensagemDespesas");
 let seq=0, lista=[], emEdicao=null;
 function erro(e){if(root.isConnected)C.mensagem(msg,e.message,"danger");}
 async function carregar(){
  const atual=++seq;
  const tbody=$("listaDespesas");
  tbody.innerHTML='<tr><td colspan="7">Carregando...</td></tr>';
  $("totalDespesas").textContent="—";$("quantidadeDespesas").textContent="—";
  try{
   const dados=await C.api.get("/api/despesas"+C.parametros(Object.fromEntries(new FormData(filtro))));
   if(!root.isConnected||atual!==seq)return;
   lista=dados;
   tbody.innerHTML=dados.map(d=>'<tr><td>D'+C.esc(String(d.id).padStart(3,"0"))+'</td><td>'+C.esc(d.descricao)+'</td><td>'+C.esc(d.categoria)+'</td><td>'+C.esc(d.data.split("-").reverse().join("/"))+'</td><td>'+C.esc(d.responsavel)+'</td><td class="text-danger fw-semibold">'+C.moeda(d.valor)+'</td><td class="text-center"><button type="button" class="btn btn-sm btn-outline-secondary" data-id="'+C.esc(d.id)+'" title="Editar despesa" aria-label="Editar despesa '+C.esc(d.id)+'"><i class="bi bi-pencil"></i></button></td></tr>').join("")||'<tr><td colspan="7">Nenhuma despesa encontrada.</td></tr>';
   const total=dados.reduce((s,d)=>s+Math.round(Number(d.valor)*100),0);
   $("totalDespesas").textContent=C.moeda(total/100);
   $("quantidadeDespesas").textContent=C.numero(dados.length);
   const grupos=new Map();
   for(const d of dados)grupos.set(d.categoria,(grupos.get(d.categoria)||0)+Math.round(Number(d.valor)*100));
   $("categoriasResumo").innerHTML=[...grupos].sort((a,b)=>b[1]-a[1]).map(([nome,v])=>'<div class="mb-3"><div class="d-flex justify-content-between"><strong>'+C.esc(nome)+'</strong><span>'+C.moeda(v/100)+'</span></div><div class="progress" style="height:10px"><div class="progress-bar" style="width:'+ (total?100*v/total:0)+'%"></div></div></div>').join("")||'<p class="text-secondary">Sem despesas no período.</p>';
  }catch(e){if(atual===seq&&root.isConnected){tbody.innerHTML='<tr><td colspan="7">Não foi possível consultar despesas.</td></tr>';$("categoriasResumo").textContent="—";erro(e);}}
 }
 function modoEdicao(d){
  emEdicao=d||null;
  $("tituloFormDespesa").textContent=d?"Editar despesa D"+String(d.id).padStart(3,"0"):"Nova despesa";
  $("textoBotaoDespesa").textContent=d?"Salvar alteração":"Registrar despesa";
  $("cancelarEdicaoDespesa").classList.toggle("d-none",!d);
  form.reset();
  form.elements.data.value=d?d.data:C.hoje();
  if(d){form.elements.descricao.value=d.descricao;form.elements.valor.value=Number(d.valor).toFixed(2);form.elements.categoria.value=String(d.idCategoria);form.scrollIntoView({behavior:"smooth"});}
 }
 $("listaDespesas").addEventListener("click",e=>{const b=e.target.closest("button[data-id]");if(b)modoEdicao(lista.find(d=>String(d.id)===b.dataset.id));});
 $("cancelarEdicaoDespesa").addEventListener("click",()=>modoEdicao(null));
 form.elements.data.value=C.hoje();
 filtro.addEventListener("submit",e=>{e.preventDefault();carregar();});
 filtro.addEventListener("reset",()=>setTimeout(carregar,0));
 form.addEventListener("submit",async e=>{
  e.preventDefault();const btn=form.querySelector("button[type=submit]");btn.disabled=true;
  try{
   const dados=Object.fromEntries(new FormData(form));
   if(emEdicao)await C.api.put("/api/despesas/"+emEdicao.id,dados);else await C.api.post("/api/despesas",dados);
   if(!root.isConnected)return;
   C.mensagem(msg,emEdicao?"Despesa atualizada com sucesso.":"Despesa registrada com sucesso.");
   modoEdicao(null);filtro.reset();
  }catch(e){erro(e);}finally{btn.disabled=false;}
 });
 try{
  const categorias=await C.api.get("/api/despesas/categorias");
  if(!root.isConnected)return;
  C.preencherSelect(form.elements.categoria,categorias,"id","nome");
  C.preencherSelect(filtro.elements.categoria,categorias,"id","nome");
  form.querySelector("button[type=submit]").disabled=!categorias.length;
  if(!categorias.length)C.mensagem(msg,"Nenhuma categoria de despesa cadastrada.","warning");
 }catch(e){erro(e);}
 await carregar();
 }};
})();
