// ==================================================
// CARWEAR - TELA DE VENDAS
// Nova venda (vários itens, subtotal e total na hora) e histórico.
// O servidor confere tudo de novo: estoque, preço e cliente.
// ==================================================

window.CarWear.paginas.vendas = {

    iniciar(raiz) {
        const C = window.CarWear;
        const $ = (id) => raiz.querySelector(`#${id}`);
        const mensagens = $("mensagensVendas");
        const centavos = (valor) => Math.round(Number(valor) * 100);

        let itens = [];   // itens da venda em montagem

        // ------------------------------------------
        // Carregamento
        // ------------------------------------------

        async function carregarResumo() {
            try {
                const r = await C.api.get("/api/vendas/resumo");
                $("resumoVendasHoje").textContent = C.numero(r.vendasHoje);
                $("resumoFaturamentoHoje").textContent = C.moeda(r.faturamentoHoje);
                $("resumoTicketHoje").textContent = C.moeda(r.ticketMedioHoje);
                $("resumoVendasMes").textContent = C.numero(r.vendasNoMes);
                $("resumoFaturamentoMes").textContent = `Faturamento no mês: ${C.moeda(r.faturamentoNoMes)}`;
            } catch (erro) {
                // a mensagem aparece na tabela
            }
        }

        async function carregarApoio() {
            try {
                const [produtos, clientes] = await Promise.all([
                    C.api.get("/api/produtos?status=ATIVO"),
                    C.api.get("/api/clientes?status=ativo")
                ]);
                $("catalogoVenda").innerHTML = produtos
                    .map((p) => `<option value="${C.esc(p.codigo)} - ${C.esc(p.descricao)}"></option>`)
                    .join("");
                C.preencherSelect($("clienteVenda"), clientes, "idCliente", "nome");
                C.preencherSelect($("vendaCliente"), clientes, "idCliente", "nome");
            } catch (erro) {
                C.mensagem(mensagens, erro.message, "danger");
            }
        }

        async function carregarHistorico() {
            const filtros = { inicio: $("vendaInicio").value, fim: $("vendaFim").value, cliente: $("vendaCliente").value };
            try {
                desenharHistorico(await C.api.get("/api/vendas" + C.parametros(filtros)));
            } catch (erro) {
                $("tabelaVendas").innerHTML =
                    `<tr><td colspan="7" class="text-center text-danger py-4">${C.esc(erro.message)}</td></tr>`;
            }
        }

        function desenharHistorico(vendas) {
            if (C.usuario?.perfil !== "administrador") {
                $("descricaoHistoricoVendas").textContent = "Vendas registradas por você. Clique no olho para ver os itens.";
            }
            if (vendas.length === 0) {
                $("tabelaVendas").innerHTML = `<tr><td colspan="7" class="text-center text-secondary py-4">Nenhuma venda encontrada.</td></tr>`;
                $("totalVendas").textContent = "";
                return;
            }
            $("tabelaVendas").innerHTML = vendas.map((v) => `<tr>
                <td class="fw-semibold">#${C.esc(v.idVenda)}</td>
                <td class="text-nowrap">${C.dataHora(v.dataVenda)}</td>
                <td>${C.esc(v.cliente)}</td>
                <td>${C.esc(v.operador)}</td>
                <td>${C.numero(v.itens)}</td>
                <td class="fw-semibold">${C.moeda(v.valorTotal)}</td>
                <td class="text-center">
                    <button class="btn btn-sm btn-outline-primary" data-id="${C.esc(v.idVenda)}"
                            title="Ver itens" aria-label="Ver itens da venda ${C.esc(v.idVenda)}">
                        <i class="bi bi-eye"></i>
                    </button>
                </td>
            </tr>`).join("");
            const total = vendas.reduce((soma, v) => soma + centavos(v.valorTotal), 0) / 100;
            $("totalVendas").textContent = `${vendas.length} venda(s) · total ${C.moeda(total)}`;
        }

        // ------------------------------------------
        // Montagem da venda
        // ------------------------------------------

        /** Código digitado ou escolhido na lista ("P001 - Filtro de óleo" → "P001"). */
        const textoDaBusca = () => $("produtoVenda").value.split(" - ")[0].trim();

        /** Busca o produto pela API (a busca por código usa a árvore AVL). */
        async function buscarProduto() {
            const texto = textoDaBusca();
            if (!texto) return null;
            const encontrados = await C.api.get("/api/produtos" + C.parametros({ busca: texto, status: "ATIVO" }));
            return encontrados.find((p) => p.codigo.toUpperCase() === texto.toUpperCase()) ||
                (encontrados.length === 1 ? encontrados[0] : null);
        }

        function mostrarInfo(produto) {
            $("infoProdutoVenda").textContent = !produto
                ? "Produto não encontrado ou inativo."
                : `${produto.codigo} - ${produto.descricao} · preço ${C.moeda(produto.preco)}` +
                  (produto.tipo === "FISICO" ? ` · estoque ${C.numero(produto.estoqueAtual)}` : " · serviço (sem estoque)");
        }

        function desenharItens() {
            const corpo = $("itensVenda");
            if (itens.length === 0) {
                corpo.innerHTML = `<tr><td colspan="6" class="text-center text-secondary py-3">Nenhum item adicionado.</td></tr>`;
            } else {
                corpo.innerHTML = itens.map((item, indice) => `<tr>
                    <td>${C.esc(item.codigo)}</td>
                    <td class="fw-semibold">${C.esc(item.descricao)}</td>
                    <td>${C.moeda(item.preco)}</td>
                    <td>${C.numero(item.quantidade)}</td>
                    <td class="fw-semibold">${C.moeda(centavos(item.preco) * item.quantidade / 100)}</td>
                    <td class="text-center">
                        <button class="btn btn-sm btn-outline-danger" data-indice="${indice}"
                                title="Remover item" aria-label="Remover ${C.esc(item.descricao)}">
                            <i class="bi bi-trash"></i>
                        </button>
                    </td>
                </tr>`).join("");
            }
            const total = itens.reduce((soma, item) => soma + centavos(item.preco) * item.quantidade, 0) / 100;
            $("totalVenda").textContent = C.moeda(total);
            $("btnConfirmarVenda").disabled = itens.length === 0;
        }

        async function adicionarItem(evento) {
            evento.preventDefault();
            const erro = $("erroVenda");
            const quantidade = Number($("quantidadeVenda").value);
            if (!Number.isInteger(quantidade) || quantidade <= 0) {
                return C.mostrarErroNoFormulario(erro, "Informe uma quantidade inteira maior que zero.");
            }
            try {
                const produto = await buscarProduto();
                mostrarInfo(produto);
                if (!produto) return C.mostrarErroNoFormulario(erro, "Escolha um produto ativo da lista.");

                const existente = itens.find((item) => item.idProduto === produto.idProduto);
                const total = quantidade + (existente ? existente.quantidade : 0);
                if (produto.tipo === "FISICO" && total > produto.estoqueAtual) {
                    return C.mostrarErroNoFormulario(erro,
                        `Estoque insuficiente: há ${produto.estoqueAtual} unidade(s) de ${produto.descricao}.`);
                }

                if (existente) existente.quantidade = total;
                else itens.push({ ...produto, quantidade });

                C.mostrarErroNoFormulario(erro, "");
                $("formItemVenda").reset();
                $("quantidadeVenda").value = 1;
                $("produtoVenda").focus();
                desenharItens();
            } catch (e) {
                C.mostrarErroNoFormulario(erro, e.message);
            }
        }

        function abrirNovaVenda() {
            itens = [];
            $("formItemVenda").reset();
            $("quantidadeVenda").value = 1;
            $("clienteVenda").value = "";
            $("infoProdutoVenda").textContent = "Busca pela árvore AVL: o sistema mostra descrição, preço e estoque.";
            C.mostrarErroNoFormulario($("erroVenda"), "");
            desenharItens();
            carregarApoio();
            C.modal("modalNovaVenda").show();
        }

        async function confirmarVenda() {
            const erro = $("erroVenda");
            if (itens.length === 0) return C.mostrarErroNoFormulario(erro, "Adicione pelo menos um item à venda.");

            const botao = $("btnConfirmarVenda");
            botao.disabled = true;
            C.mostrarErroNoFormulario(erro, "");
            try {
                const resposta = await C.api.post("/api/vendas", {
                    idCliente: $("clienteVenda").value || null,
                    itens: itens.map((item) => ({ idProduto: item.idProduto, quantidade: item.quantidade }))
                });
                C.modal("modalNovaVenda").hide();
                const v = resposta.venda;
                C.mensagem(mensagens, `Venda #${v.idVenda} registrada: ${C.moeda(v.valorTotal)} (${v.cliente}).`);
                for (const p of resposta.alertas) C.mensagem(mensagens, C.textoAlerta("gerado", p).trim(), "warning");
                carregarResumo();
                carregarHistorico();
            } catch (e) {
                C.mostrarErroNoFormulario(erro, e.message);
            } finally {
                botao.disabled = itens.length === 0;
            }
        }

        // ------------------------------------------
        // Detalhes
        // ------------------------------------------

        async function abrirDetalhes(id) {
            try {
                const v = await C.api.get(`/api/vendas/${encodeURIComponent(id)}`);
                $("tituloDetalhesVenda").textContent = `Venda #${v.idVenda}`;
                const campo = (rotulo, valor) =>
                    `<div class="col-6 col-md-3"><small class="text-secondary d-block">${rotulo}</small><strong>${valor}</strong></div>`;
                $("cabecalhoDetalhesVenda").innerHTML =
                    campo("Data", C.dataHora(v.dataVenda)) + campo("Cliente", C.esc(v.cliente)) +
                    campo("Operador", C.esc(v.operador)) + campo("Total", C.moeda(v.valorTotal));
                $("itensDetalhesVenda").innerHTML = v.itens.map((i) => `<tr>
                    <td>${C.esc(i.codigo)}</td>
                    <td class="fw-semibold">${C.esc(i.descricao)}</td>
                    <td>${C.moeda(i.precoUnitario)}</td>
                    <td>${C.numero(i.quantidade)}</td>
                    <td class="fw-semibold">${C.moeda(i.subtotal)}</td>
                </tr>`).join("");
                C.modal("modalDetalhesVenda").show();
            } catch (e) {
                C.mensagem(mensagens, e.message, "danger");
            }
        }

        // ------------------------------------------
        // Eventos
        // ------------------------------------------

        $("btnNovaVenda").addEventListener("click", abrirNovaVenda);
        $("formItemVenda").addEventListener("submit", adicionarItem);
        $("btnConfirmarVenda").addEventListener("click", confirmarVenda);
        $("produtoVenda").addEventListener("change", async () => {
            try { mostrarInfo(await buscarProduto()); } catch (e) { /* mostrado ao adicionar */ }
        });
        $("itensVenda").addEventListener("click", (evento) => {
            const botao = evento.target.closest("button[data-indice]");
            if (!botao) return;
            itens.splice(Number(botao.dataset.indice), 1);
            desenharItens();
        });
        $("tabelaVendas").addEventListener("click", (evento) => {
            const botao = evento.target.closest("button[data-id]");
            if (botao) abrirDetalhes(botao.dataset.id);
        });
        $("filtrosVendas").addEventListener("submit", (e) => {
            e.preventDefault();
            carregarHistorico();
        });
        $("vendaCliente").addEventListener("change", carregarHistorico);
        $("btnLimparVendas").addEventListener("click", () => {
            $("filtrosVendas").reset();
            carregarHistorico();
        });

        carregarApoio();
        carregarResumo();
        carregarHistorico();
    }

};
