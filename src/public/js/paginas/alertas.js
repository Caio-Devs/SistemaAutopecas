(function(){
 const C=window.CarWear;
 C.paginas.alertas={async iniciar(root){
 const $=id=>root.querySelector("#"+id);
 let ocupado=false;
 async function carregar(){
 if(ocupado||!root.isConnected)return;
 ocupado=true;$("atualizarAlertas").disabled=true;
 try{
 const r=await C.api.get("/api/alertas");
 if(!root.isConnected)return;
 for(const k of ["ativos","baixo","semEstoque","normal"])$(k+"Alertas").textContent=C.numero(r[k]);
 $("listaAlertas").innerHTML=r.alertas.map(a=>'<tr><td>'+C.esc(a.codigo)+'</td><td>'+C.esc(a.descricao)+'</td><td>'+C.esc(a.categoria)+'</td><td class="text-danger fw-bold">'+C.numero(a.estoqueAtual)+'</td><td>'+C.numero(a.estoqueMinimo)+'</td><td><strong>'+C.numero(a.quantidade)+' un.</strong></td><td>'+C.esc(a.justificativa)+'</td></tr>').join("")||'<tr><td colspan="7">Nenhum produto precisa de reposição.</td></tr>';
 const p=await C.api.get("/api/previsao");
 if(!root.isConnected)return;
 $("regraPrevisao").textContent=p.regra;
 $("listaPrevisao").innerHTML=p.produtos.map(a=>'<tr><td>'+C.esc(a.codigo)+'</td><td>'+C.esc(a.descricao)+'</td><td>'+a.periodos.map(C.numero).join(" → ")+'</td><td>'+(a.previsao===null?'—':'<strong>'+C.numero(a.previsao)+' un.</strong>')+'</td><td>'+C.numero(a.estoqueAtual)+'</td><td>'+(a.cobertura===null?'—':C.numero(a.cobertura)+' dias')+'</td><td>'+(a.comprar>0?'<span class="text-danger fw-bold">'+C.numero(a.comprar)+' un.</span>':'—')+'</td><td>'+C.esc(a.justificativa)+'</td></tr>').join("")||'<tr><td colspan="8">Nenhum produto físico vendido nos últimos 90 dias.</td></tr>';
 if(C.usuario&&C.usuario.perfil==="administrador"){
 const d=await C.api.get("/api/despesas/anomalias");
 if(!root.isConnected)return;
 $("cardAnomalias").classList.remove("d-none");
 $("regraAnomalias").textContent="Regra: "+d.regra+".";
 $("listaAnomalias").innerHTML=d.anomalias.map(a=>'<tr><td>'+C.esc(a.data.split("-").reverse().join("/"))+'</td><td>'+C.esc(a.descricao)+'</td><td>'+C.esc(a.categoria)+'</td><td class="text-danger fw-bold">'+C.moeda(a.valor)+'</td><td>'+C.moeda(a.media)+'</td><td>'+C.esc(a.resultado)+'</td></tr>').join("")||'<tr><td colspan="6">Nenhuma despesa fora do padrão nos últimos 12 meses.</td></tr>';
 }
 $("statusAlertas").textContent="Atualizado às "+new Date().toLocaleTimeString("pt-BR");
 }catch(e){if(root.isConnected){$("statusAlertas").textContent="Falha na atualização. Tente novamente.";C.mensagem($("mensagemAlertas"),e.message,"danger");}}
 finally{ocupado=false;$("atualizarAlertas").disabled=false;}
 }
 $("atualizarAlertas").onclick=carregar;
 await carregar();
 if(!root.isConnected)return;
 const timer=setInterval(()=>{if(!root.isConnected){clearInterval(timer);return;}if(!document.hidden)carregar();},15000);
 }};
})();
