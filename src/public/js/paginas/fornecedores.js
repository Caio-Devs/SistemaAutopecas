// ==================================================
// CARWEAR - FORNECEDORES (Administrador)
// Usa a API do Matheus: /api/fornecedores/gerenciamento, POST, PUT e PATCH.
// O Operador vê só a lista simples (layout.js).
// ==================================================

window.CarWear.paginas.fornecedores = {

    iniciar(raiz) {
        const C = window.CarWear;
        const $ = (id) => raiz.querySelector(`#${id}`);
        const mensagens = $("mensagensFornecedores");
        let fornecedores = [];
        let emEdicao = null;

        function desenhar() {
            const texto = $("pesquisaFornecedor").value.trim().toLowerCase();
            const lista = fornecedores.filter((f) => !texto || `${f.nome} ${f.telefone || ""}`.toLowerCase().includes(texto));
            $("tabelaFornecedores").innerHTML = lista.length === 0
                ? `<tr><td colspan="5" class="text-center text-secondary py-4">Nenhum fornecedor encontrado.</td></tr>`
                : lista.map((f) => {
                    const nome = C.esc(f.nome);
                    const ativo = f.ativo === 1;
                    return `<tr>
                        <td>F${String(f.idFornecedor).padStart(3, "0")}</td>
                        <td class="fw-semibold">${nome}</td>
                        <td>${f.telefone ? C.esc(f.telefone) : `<span class="text-secondary">—</span>`}</td>
                        <td><span class="badge ${ativo ? "text-bg-success" : "text-bg-secondary"}">${ativo ? "Ativo" : "Inativo"}</span></td>
                        <td class="text-center text-nowrap"><div class="d-inline-flex gap-1">
                            <button class="btn btn-sm btn-outline-primary" data-acao="historico" data-id="${f.idFornecedor}" title="Histórico" aria-label="Histórico de ${nome}"><i class="bi bi-clock-history"></i></button>
                            ${ativo ? `<button class="btn btn-sm btn-outline-secondary" data-acao="editar" data-id="${f.idFornecedor}" title="Editar" aria-label="Editar ${nome}"><i class="bi bi-pencil"></i></button>` : ""}
                            <button class="btn btn-sm btn-outline-${ativo ? "warning" : "success"}" data-acao="${ativo ? "inativar" : "reativar"}" data-id="${f.idFornecedor}"
                                    title="${ativo ? "Inativar" : "Reativar"}" aria-label="${ativo ? "Inativar" : "Reativar"} ${nome}">
                                <i class="bi bi-${ativo ? "slash-circle" : "check-circle"}"></i>
                            </button>
                        </div></td>
                    </tr>`;
                }).join("");
        }

        async function carregar() {
            try {
                fornecedores = await C.api.get("/api/fornecedores/gerenciamento");
                const ativos = fornecedores.filter((f) => f.ativo === 1).length;
                $("fornTotal").textContent = C.numero(fornecedores.length);
                $("fornAtivos").textContent = C.numero(ativos);
                $("fornInativos").textContent = C.numero(fornecedores.length - ativos);
                desenhar();
            } catch (erro) {
                $("tabelaFornecedores").innerHTML =
                    `<tr><td colspan="5" class="text-center text-danger py-4">${C.esc(erro.message)}</td></tr>`;
            }
        }

        function abrirFormulario(fornecedor) {
            emEdicao = fornecedor || null;
            $("formFornecedor").reset();
            $("tituloModalFornecedor").textContent = fornecedor ? "Editar fornecedor" : "Novo fornecedor";
            $("nomeFornecedor").value = fornecedor ? fornecedor.nome : "";
            $("telefoneFornecedor").value = fornecedor?.telefone || "";
            C.mostrarErroNoFormulario($("erroFornecedor"), "");
            C.modal("modalFornecedor").show();
        }

        async function salvar(evento) {
            evento.preventDefault();
            const erro = $("erroFornecedor");
            const dados = { nome: $("nomeFornecedor").value.trim(), telefone: $("telefoneFornecedor").value.trim() };
            if (!dados.nome) return C.mostrarErroNoFormulario(erro, "Informe o nome do fornecedor.");
            const botao = $("btnSalvarFornecedor");
            botao.disabled = true;
            try {
                const r = emEdicao
                    ? await C.api.put(`/api/fornecedores/${emEdicao.idFornecedor}`, dados)
                    : await C.api.post("/api/fornecedores", dados);
                C.modal("modalFornecedor").hide();
                C.mensagem(mensagens, r.mensagem);
                carregar();
            } catch (e) {
                C.mostrarErroNoFormulario(erro, e.message);
            } finally {
                botao.disabled = false;
            }
        }

        // HU23 e HU24: entradas por compra deste fornecedor, com filtro por período.
        let fornecedorDoHistorico = null;
        async function carregarHistorico() {
            const corpo = $("entradasFornecedor");
            corpo.innerHTML = `<tr><td colspan="4" class="text-secondary">Carregando...</td></tr>`;
            const filtros = new URLSearchParams({ fornecedor: fornecedorDoHistorico.idFornecedor, tipo: "ENTRADA" });
            if ($("inicioHistoricoFornecedor").value) filtros.set("inicio", $("inicioHistoricoFornecedor").value);
            if ($("fimHistoricoFornecedor").value) filtros.set("fim", $("fimHistoricoFornecedor").value);
            try {
                const entradas = (await C.api.get(`/api/estoque/movimentacoes?${filtros}`)).filter((m) => m.motivo === "COMPRA");
                const produtos = [...new Set(entradas.map((m) => m.produto))].sort();
                $("produtosFornecedor").textContent = produtos.length ? produtos.join(", ") : "nenhum no período";
                corpo.innerHTML = entradas.length === 0
                    ? `<tr><td colspan="4" class="text-center text-secondary py-3">Nenhuma entrada encontrada.</td></tr>`
                    : entradas.map((m) => `<tr><td>${C.esc(C.dataHora(m.dataHora))}</td><td>${C.esc(m.codigo)}</td><td>${C.esc(m.produto)}</td><td class="text-end">${C.numero(m.quantidade)}</td></tr>`).join("");
            } catch (e) {
                corpo.innerHTML = `<tr><td colspan="4" class="text-danger">${C.esc(e.message)}</td></tr>`;
            }
        }
        function abrirHistorico(fornecedor) {
            fornecedorDoHistorico = fornecedor;
            $("tituloHistoricoFornecedor").textContent = `Histórico de ${fornecedor.nome}`;
            $("filtroHistoricoFornecedor").reset();
            C.modal("modalHistoricoFornecedor").show();
            carregarHistorico();
        }
        $("filtroHistoricoFornecedor").addEventListener("submit", (e) => { e.preventDefault(); carregarHistorico(); });

        $("btnNovoFornecedor").addEventListener("click", () => abrirFormulario(null));
        $("formFornecedor").addEventListener("submit", salvar);
        $("pesquisaFornecedor").addEventListener("input", desenhar);
        $("tabelaFornecedores").addEventListener("click", async (evento) => {
            const botao = evento.target.closest("button[data-acao]");
            if (!botao) return;
            const fornecedor = fornecedores.find((f) => f.idFornecedor === Number(botao.dataset.id));
            if (!fornecedor) return;
            if (botao.dataset.acao === "editar") return abrirFormulario(fornecedor);
            if (botao.dataset.acao === "historico") return abrirHistorico(fornecedor);
            try {
                const r = await C.api.patch(`/api/fornecedores/${fornecedor.idFornecedor}/${botao.dataset.acao}`, {});
                C.mensagem(mensagens, r.mensagem);
                carregar();
            } catch (e) {
                C.mensagem(mensagens, e.message, "danger");
            }
        });

        carregar();
    }

};
