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

        $("btnNovoFornecedor").addEventListener("click", () => abrirFormulario(null));
        $("formFornecedor").addEventListener("submit", salvar);
        $("pesquisaFornecedor").addEventListener("input", desenhar);
        $("tabelaFornecedores").addEventListener("click", async (evento) => {
            const botao = evento.target.closest("button[data-acao]");
            if (!botao) return;
            const fornecedor = fornecedores.find((f) => f.idFornecedor === Number(botao.dataset.id));
            if (!fornecedor) return;
            if (botao.dataset.acao === "editar") return abrirFormulario(fornecedor);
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
