// ==================================================
// CARWEAR - TELA DE CLIENTES
// Cadastro, edição, inativação, histórico de compras e anonimização (LGPD).
// ==================================================

window.CarWear.paginas.clientes = {

    iniciar(raiz) {
        const C = window.CarWear;
        const $ = (id) => raiz.querySelector(`#${id}`);
        const mensagens = $("mensagensClientes");
        const admin = C.usuario?.perfil === "administrador";
        const codigo = (id) => "C" + String(id).padStart(3, "0");

        let clientes = [];
        let emEdicao = null;      // cliente aberto no formulário (null = novo)
        let confirmacao = null;   // ação aguardando confirmação

        async function carregarResumo() {
            try {
                const r = await C.api.get("/api/clientes/resumo");
                $("resumoClientesTotal").textContent = C.numero(r.total);
                $("resumoClientesAtivos").textContent = C.numero(r.ativos);
                $("resumoClientesInativos").textContent = C.numero(r.inativos);
            } catch (erro) {
                // a mensagem aparece na tabela
            }
        }

        async function carregarLista() {
            const filtros = { busca: $("pesquisaCliente").value.trim(), status: $("statusCliente").value };
            try {
                clientes = await C.api.get("/api/clientes" + C.parametros(filtros));
                desenhar();
            } catch (erro) {
                $("tabelaClientes").innerHTML =
                    `<tr><td colspan="5" class="text-center text-danger py-4">${C.esc(erro.message)}</td></tr>`;
            }
        }

        function botao(acao, id, icone, titulo, cor = "secondary") {
            return `<button class="btn btn-sm btn-outline-${cor}" data-acao="${acao}" data-id="${id}"
                        title="${titulo}" aria-label="${titulo}"><i class="bi bi-${icone}"></i></button>`;
        }

        function desenhar() {
            if (clientes.length === 0) {
                $("tabelaClientes").innerHTML = `<tr><td colspan="5" class="text-center text-secondary py-4">Nenhum cliente encontrado.</td></tr>`;
                $("totalClientes").textContent = "";
                return;
            }
            $("tabelaClientes").innerHTML = clientes.map((c) => {
                const situacao = c.anonimizado
                    ? `<span class="badge text-bg-dark">Anonimizado</span>`
                    : `<span class="badge ${c.ativo ? "text-bg-success" : "text-bg-secondary"}">${c.ativo ? "Ativo" : "Inativo"}</span>`;
                const acoes = [];
                if (admin) acoes.push(botao("historico", c.idCliente, "clock-history", "Histórico de compras", "primary"));
                if (!c.anonimizado) {
                    acoes.push(botao("editar", c.idCliente, "pencil", "Editar cliente"));
                    acoes.push(c.ativo
                        ? botao("inativar", c.idCliente, "person-dash", "Inativar cliente", "warning")
                        : botao("reativar", c.idCliente, "person-check", "Reativar cliente", "success"));
                    if (admin) acoes.push(botao("anonimizar", c.idCliente, "incognito", "Anonimizar (LGPD)", "danger"));
                }
                return `<tr>
                    <td>${codigo(c.idCliente)}</td>
                    <td class="fw-semibold">${C.esc(c.nome)}</td>
                    <td>${c.telefone ? C.esc(c.telefone) : `<span class="text-secondary">—</span>`}</td>
                    <td>${situacao}</td>
                    <td class="text-center text-nowrap"><div class="d-inline-flex gap-1">${acoes.join("")}</div></td>
                </tr>`;
            }).join("");
            $("totalClientes").textContent = `${clientes.length} cliente(s) exibido(s).`;
        }

        function atualizarTudo() {
            carregarResumo();
            carregarLista();
        }

        // ------------------------------------------
        // Cadastro e edição
        // ------------------------------------------

        function abrirFormulario(cliente) {
            emEdicao = cliente || null;
            $("formCliente").reset();
            $("tituloModalCliente").textContent = cliente ? `Editar ${codigo(cliente.idCliente)}` : "Novo cliente";
            $("nomeCliente").value = cliente ? cliente.nome : "";
            $("telefoneCliente").value = cliente?.telefone || "";
            C.mostrarErroNoFormulario($("erroCliente"), "");
            C.modal("modalCliente").show();
        }

        async function salvar(evento) {
            evento.preventDefault();
            const erro = $("erroCliente");
            const dados = { nome: $("nomeCliente").value.trim(), telefone: $("telefoneCliente").value.trim() };
            if (!dados.nome) return C.mostrarErroNoFormulario(erro, "Informe o nome do cliente.");

            const botaoSalvar = $("btnSalvarCliente");
            botaoSalvar.disabled = true;
            try {
                const salvo = emEdicao
                    ? await C.api.put(`/api/clientes/${emEdicao.idCliente}`, dados)
                    : await C.api.post("/api/clientes", dados);
                C.modal("modalCliente").hide();
                C.mensagem(mensagens, `Cliente ${codigo(salvo.idCliente)} - ${salvo.nome} ${emEdicao ? "atualizado" : "cadastrado"}.`);
                atualizarTudo();
            } catch (e) {
                C.mostrarErroNoFormulario(erro, e.message);
            } finally {
                botaoSalvar.disabled = false;
            }
        }

        // ------------------------------------------
        // Inativar, reativar e anonimizar
        // ------------------------------------------

        function pedirConfirmacao(acao, cliente) {
            const textos = {
                inativar: `Inativar ${cliente.nome}? Ele não poderá ser escolhido em novas vendas, mas o histórico continua.`,
                anonimizar: `Anonimizar ${cliente.nome}? O nome vira "Cliente anonimizado", o telefone é apagado e o cliente ` +
                    "fica inativo. As vendas continuam no histórico, sem identificar a pessoa. Não dá para desfazer."
            };
            confirmacao = { acao, cliente };
            $("tituloConfirmarCliente").textContent = acao === "anonimizar" ? "Anonimizar cliente (LGPD)" : "Inativar cliente";
            $("textoConfirmarCliente").textContent = textos[acao];
            C.mostrarErroNoFormulario($("erroConfirmarCliente"), "");
            C.modal("modalConfirmarCliente").show();
        }

        async function executar(acao, cliente) {
            const atualizado = await C.api.patch(`/api/clientes/${cliente.idCliente}/${acao}`, {});
            const verbos = { inativar: "inativado", reativar: "reativado", anonimizar: "anonimizado" };
            C.mensagem(mensagens, `Cliente ${codigo(atualizado.idCliente)} ${verbos[acao]}.`);
            atualizarTudo();
        }

        async function confirmar() {
            const botaoConfirmar = $("btnConfirmarCliente");
            botaoConfirmar.disabled = true;
            try {
                await executar(confirmacao.acao, confirmacao.cliente);
                C.modal("modalConfirmarCliente").hide();
            } catch (e) {
                C.mostrarErroNoFormulario($("erroConfirmarCliente"), e.message);
            } finally {
                botaoConfirmar.disabled = false;
            }
        }

        // ------------------------------------------
        // Histórico de compras (HU20)
        // ------------------------------------------

        async function abrirHistorico(cliente) {
            try {
                const h = await C.api.get(`/api/clientes/${cliente.idCliente}/historico`);
                $("tituloHistoricoCliente").textContent = `Histórico de compras - ${h.cliente.nome}`;
                $("totalGastoCliente").textContent = C.moeda(h.totalGasto);
                $("tabelaHistoricoCliente").innerHTML = h.vendas.length === 0
                    ? `<tr><td colspan="5" class="text-center text-secondary py-3">Nenhuma compra registrada.</td></tr>`
                    : h.vendas.map((v) => `<tr>
                        <td class="fw-semibold">#${C.esc(v.idVenda)}</td>
                        <td class="text-nowrap">${C.dataHora(v.dataVenda)}</td>
                        <td>${C.numero(v.itens)}</td>
                        <td>${C.esc(v.operador)}</td>
                        <td class="fw-semibold">${C.moeda(v.valorTotal)}</td>
                    </tr>`).join("");
                C.modal("modalHistoricoCliente").show();
            } catch (e) {
                C.mensagem(mensagens, e.message, "danger");
            }
        }

        // ------------------------------------------
        // Eventos
        // ------------------------------------------

        $("btnNovoCliente").addEventListener("click", () => abrirFormulario(null));
        $("formCliente").addEventListener("submit", salvar);
        $("btnConfirmarCliente").addEventListener("click", confirmar);
        $("filtrosClientes").addEventListener("submit", (e) => {
            e.preventDefault();
            carregarLista();
        });
        $("statusCliente").addEventListener("change", carregarLista);
        let espera = null;
        $("pesquisaCliente").addEventListener("input", () => {
            clearTimeout(espera);
            espera = setTimeout(carregarLista, 300);
        });

        $("tabelaClientes").addEventListener("click", async (evento) => {
            const alvo = evento.target.closest("button[data-acao]");
            if (!alvo) return;
            const cliente = clientes.find((c) => c.idCliente === Number(alvo.dataset.id));
            if (!cliente) return;
            const acao = alvo.dataset.acao;
            if (acao === "editar") return abrirFormulario(cliente);
            if (acao === "historico") return abrirHistorico(cliente);
            if (acao === "inativar" || acao === "anonimizar") return pedirConfirmacao(acao, cliente);
            if (acao === "reativar") {
                try { await executar("reativar", cliente); } catch (e) { C.mensagem(mensagens, e.message, "danger"); }
            }
        });

        atualizarTudo();
    }

};
