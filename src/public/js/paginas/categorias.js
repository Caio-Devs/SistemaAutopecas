// ==================================================
// CARWEAR - CATEGORIAS (produto e despesa)
// Só o Administrador chega aqui; o Operador vê uma lista simples (layout.js).
// ==================================================

window.CarWear.paginas.categorias = {

    iniciar(raiz) {
        const C = window.CarWear;
        const $ = (id) => raiz.querySelector(`#${id}`);
        const mensagens = $("mensagensCategorias");
        const TABELA = { produto: "tabelaCategoriasProduto", despesa: "tabelaCategoriasDespesa" };
        const NOME_TIPO = { produto: "de produto", despesa: "de despesa" };

        const listas = { produto: [], despesa: [] };
        let emEdicao = null;   // { tipo, categoria } ou null para nova

        async function carregar(tipo) {
            try {
                listas[tipo] = await C.api.get(`/api/categorias/gerenciamento?tipo=${tipo}`);
                desenhar(tipo);
            } catch (erro) {
                $(TABELA[tipo]).innerHTML =
                    `<tr><td colspan="4" class="text-center text-danger py-4">${C.esc(erro.message)}</td></tr>`;
            }
        }

        function desenhar(tipo) {
            const lista = listas[tipo];
            $(TABELA[tipo]).innerHTML = lista.length === 0
                ? `<tr><td colspan="4" class="text-center text-secondary py-4">Nenhuma categoria.</td></tr>`
                : lista.map((c) => {
                    const nome = C.esc(c.nome);
                    const alternar = c.ativo
                        ? `<button class="btn btn-sm btn-outline-warning" data-acao="inativar" data-tipo="${tipo}" data-id="${c.idCategoria}"
                               title="Inativar" aria-label="Inativar ${nome}"><i class="bi bi-slash-circle"></i></button>`
                        : `<button class="btn btn-sm btn-outline-success" data-acao="reativar" data-tipo="${tipo}" data-id="${c.idCategoria}"
                               title="Reativar" aria-label="Reativar ${nome}"><i class="bi bi-check-circle"></i></button>`;
                    return `<tr>
                        <td class="fw-semibold">${nome}</td>
                        <td>${C.numero(c.emUso)}</td>
                        <td><span class="badge ${c.ativo ? "text-bg-success" : "text-bg-secondary"}">${c.ativo ? "Ativa" : "Inativa"}</span></td>
                        <td class="text-center text-nowrap"><div class="d-inline-flex gap-1">
                            <button class="btn btn-sm btn-outline-secondary" data-acao="editar" data-tipo="${tipo}" data-id="${c.idCategoria}"
                                    title="Renomear" aria-label="Renomear ${nome}"><i class="bi bi-pencil"></i></button>
                            ${alternar}
                        </div></td>
                    </tr>`;
                }).join("");
        }

        function abrirFormulario(tipo, categoria) {
            emEdicao = categoria ? { tipo, categoria } : null;
            $("formCategoria").reset();
            $("tipoCategoria").value = tipo || "produto";
            $("tipoCategoria").disabled = Boolean(categoria);   // o tipo não muda depois de criada
            $("nomeCategoria").value = categoria ? categoria.nome : "";
            $("tituloModalCategoria").textContent = categoria ? `Renomear categoria ${NOME_TIPO[tipo]}` : "Nova categoria";
            C.mostrarErroNoFormulario($("erroCategoria"), "");
            C.modal("modalCategoria").show();
        }

        async function salvar(evento) {
            evento.preventDefault();
            const erro = $("erroCategoria");
            const nome = $("nomeCategoria").value.trim();
            if (!nome) return C.mostrarErroNoFormulario(erro, "Informe o nome da categoria.");

            const botao = $("btnSalvarCategoria");
            botao.disabled = true;
            try {
                const tipo = emEdicao ? emEdicao.tipo : $("tipoCategoria").value;
                const salva = emEdicao
                    ? await C.api.put(`/api/categorias/${tipo}/${emEdicao.categoria.idCategoria}`, { nome })
                    : await C.api.post("/api/categorias", { tipo, nome });
                C.modal("modalCategoria").hide();
                C.mensagem(mensagens, `Categoria ${NOME_TIPO[tipo]} "${salva.nome}" ${emEdicao ? "renomeada" : "cadastrada"}.`);
                carregar(tipo);
            } catch (e) {
                C.mostrarErroNoFormulario(erro, e.message);
            } finally {
                botao.disabled = false;
            }
        }

        async function alternar(tipo, categoria, acao) {
            try {
                const atualizada = await C.api.patch(`/api/categorias/${tipo}/${categoria.idCategoria}/${acao}`, {});
                C.mensagem(mensagens, `Categoria "${atualizada.nome}" ${acao === "inativar" ? "inativada" : "reativada"}.`);
                carregar(tipo);
            } catch (e) {
                C.mensagem(mensagens, e.message, "danger");
            }
        }

        $("btnNovaCategoria").addEventListener("click", () => abrirFormulario("produto", null));
        $("formCategoria").addEventListener("submit", salvar);

        for (const tipo of Object.keys(TABELA)) {
            $(TABELA[tipo]).addEventListener("click", (evento) => {
                const botao = evento.target.closest("button[data-acao]");
                if (!botao) return;
                const categoria = listas[tipo].find((c) => c.idCategoria === Number(botao.dataset.id));
                if (!categoria) return;
                if (botao.dataset.acao === "editar") abrirFormulario(tipo, categoria);
                else alternar(tipo, categoria, botao.dataset.acao);
            });
        }

        carregar("produto");
        carregar("despesa");
    }

};
