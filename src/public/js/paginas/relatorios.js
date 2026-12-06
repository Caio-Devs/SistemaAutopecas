// ==================================================
// CARWEAR - RELATÓRIOS (Administrador)
// Cada relatório usa as APIs que já existem; nada fica gravado.
// O Operador vê "Minhas vendas" (layout.js).
// ==================================================

window.CarWear.paginas.relatorios = {

    async iniciar(raiz) {
        const C = window.CarWear;
        const $ = (id) => raiz.querySelector(`#${id}`);
        const mensagens = $("mensagensRelatorios");
        const percentual = (v) => `${v.toFixed(1).replace(".", ",")}%`;
        const somaCentavos = (lista, campo) => lista.reduce((s, x) => s + Math.round(Number(x[campo]) * 100), 0) / 100;

        let categoriasProduto = [];
        let categoriasDespesa = [];
        let atual = null;   // { titulo, colunas, linhas } do último relatório (para o CSV)

        const filtros = () => ({
            inicio: $("dataInicialRelatorio").value,
            fim: $("dataFinalRelatorio").value,
            categoria: $("categoriaRelatorio").value,
            funcionario: $("funcionarioRelatorio").value,
            situacao: $("situacaoRelatorio").value
        });

        // Cada relatório devolve { titulo, resumo, colunas, linhas } (linhas já em texto).
        const RELATORIOS = {
            async vendas(f) {
                const filtros = C.parametros({ inicio: f.inicio, fim: f.fim, funcionario: f.funcionario });
                // Os totais vêm do banco (sem limite); a lista mostra até as 2.000 vendas mais recentes.
                const [vendas, dias] = await Promise.all([C.api.get("/api/vendas" + filtros), C.api.get("/api/vendas/por-dia" + filtros)]);
                const quantidade = dias.reduce((s, d) => s + d.vendas, 0);
                return {
                    titulo: "Vendas por período",
                    resumo: `${C.numero(quantidade)} venda(s) · total ${C.moeda(somaCentavos(dias, "faturamento"))}` +
                        (vendas.length < quantidade ? ` · a tabela mostra as ${C.numero(vendas.length)} mais recentes` : ""),
                    colunas: ["Venda", "Data", "Cliente", "Funcionário", "Itens", "Total"],
                    linhas: vendas.map((v) => [`#${v.idVenda}`, C.dataHora(v.dataVenda), v.cliente, v.operador, C.numero(v.itens), C.moeda(v.valorTotal)])
                };
            },
            async produtos(f) {
                const abc = await C.api.get("/api/abc" + C.parametros({ inicio: f.inicio, fim: f.fim }));
                const lista = abc.produtos.filter((p) => !f.categoria || p.idCategoria === Number(f.categoria));
                return {
                    titulo: "Vendas por produto",
                    resumo: `${lista.length} produto(s) · faturamento ${C.moeda(somaCentavos(lista, "faturamento"))}`,
                    colunas: ["Código", "Produto", "Categoria", "Qtd. vendida", "Faturamento", "Participação", "Classe ABC"],
                    linhas: lista.map((p) => [p.codigo, p.descricao, p.categoria || "—", C.numero(p.quantidade), C.moeda(p.faturamento), percentual(p.participacao), p.classe])
                };
            },
            async estoque(f) {
                const [estoque, abc] = await Promise.all([
                    C.api.get("/api/estoque" + C.parametros({ categoria: f.categoria })),
                    C.api.get("/api/abc" + C.parametros({ inicio: f.inicio, fim: f.fim }))
                ]);
                const classe = new Map(abc.produtos.map((p) => [p.idProduto, p.classe]));
                const criticos = estoque.filter((p) => p.situacao !== "Normal")
                    .sort((a, b) => (classe.get(a.idProduto) || "Z").localeCompare(classe.get(b.idProduto) || "Z"));
                return {
                    titulo: "Estoque crítico com curva ABC",
                    resumo: `${criticos.length} produto(s) no mínimo ou abaixo. Os de classe A vêm primeiro: são os que mais faturam.`,
                    colunas: ["Código", "Produto", "Categoria", "Estoque atual", "Estoque mínimo", "Situação", "Classe ABC"],
                    linhas: criticos.map((p) => [p.codigo, p.descricao, p.categoria, C.numero(p.estoqueAtual), C.numero(p.estoqueMinimo), p.situacao, classe.get(p.idProduto) || "Sem vendas"])
                };
            },
            async estoqueAtual(f) {
                const produtos = await C.api.get("/api/estoque" + C.parametros({ categoria: f.categoria, situacao: f.situacao }));
                const unidades = produtos.reduce((s, p) => s + p.estoqueAtual, 0);
                const valor = produtos.reduce((s, p) => s + Math.round(p.preco * 100) * p.estoqueAtual, 0) / 100;
                return {
                    titulo: "Estoque atual",
                    resumo: `${produtos.length} produto(s) · ${C.numero(unidades)} unidade(s) · valor de venda em estoque ${C.moeda(valor)}`,
                    colunas: ["Código", "Produto", "Categoria", "Estoque atual", "Estoque mínimo", "Preço de venda", "Situação"],
                    linhas: produtos.map((p) => [p.codigo, p.descricao, p.categoria, C.numero(p.estoqueAtual), C.numero(p.estoqueMinimo), C.moeda(p.preco), p.situacao])
                };
            },
            async financeiro(f) {
                const [vendasPorDia, despesas] = await Promise.all([
                    C.api.get("/api/vendas/por-dia" + C.parametros({ inicio: f.inicio, fim: f.fim })),
                    C.api.get("/api/despesas" + C.parametros({ inicio: f.inicio, fim: f.fim }))
                ]);
                // Soma por dia, em centavos: [faturamento, despesas]
                const dias = new Map();
                const somar = (dia, i, valor) => {
                    const linha = dias.get(dia) || [0, 0];
                    linha[i] += Math.round(Number(valor) * 100);
                    dias.set(dia, linha);
                };
                for (const v of vendasPorDia) somar(v.dia, 0, v.faturamento);
                for (const d of despesas) somar(d.data, 1, d.valor);
                const ordenados = [...dias].sort((a, b) => a[0].localeCompare(b[0]));
                const faturamento = ordenados.reduce((s, [, l]) => s + l[0], 0) / 100;
                const gastos = ordenados.reduce((s, [, l]) => s + l[1], 0) / 100;
                return {
                    titulo: "Financeiro",
                    resumo: `Faturamento ${C.moeda(faturamento)} − despesas ${C.moeda(gastos)} = saldo ${C.moeda(faturamento - gastos)}`,
                    colunas: ["Data", "Faturamento", "Despesas", "Saldo do dia"],
                    linhas: ordenados.map(([dia, [fat, desp]]) =>
                        [dia.split("-").reverse().join("/"), C.moeda(fat / 100), C.moeda(desp / 100), C.moeda((fat - desp) / 100)])
                };
            },
            async despesas(f) {
                const despesas = await C.api.get("/api/despesas" + C.parametros({ inicio: f.inicio, fim: f.fim, categoria: f.categoria }));
                return {
                    titulo: "Despesas por período",
                    resumo: `${despesas.length} despesa(s) · total ${C.moeda(somaCentavos(despesas, "valor"))}`,
                    colunas: ["Código", "Data", "Descrição", "Categoria", "Responsável", "Valor"],
                    linhas: despesas.map((d) => [`D${String(d.id).padStart(3, "0")}`, d.data.split("-").reverse().join("/"), d.descricao, d.categoria, d.responsavel, C.moeda(d.valor)])
                };
            }
        };

        /** Mostra só os filtros que fazem sentido para o relatório escolhido. */
        function ajustarFiltros() {
            const tipo = $("tipoRelatorio").value;
            $("campoFuncionarioRelatorio").classList.toggle("d-none", tipo !== "vendas");
            $("campoCategoriaRelatorio").classList.toggle("d-none", ["vendas", "financeiro"].includes(tipo));
            $("campoSituacaoRelatorio").classList.toggle("d-none", tipo !== "estoqueAtual");
            const categorias = tipo === "despesas" ? categoriasDespesa : categoriasProduto;
            const valor = tipo === "despesas" ? "id" : "idCategoria";
            C.preencherSelect($("categoriaRelatorio"), categorias, valor, "nome");
        }

        async function gerar() {
            const tipo = $("tipoRelatorio").value;
            try {
                atual = await RELATORIOS[tipo](filtros());
                $("tituloRelatorio").textContent = atual.titulo;
                $("resumoRelatorio").textContent = atual.resumo;
                $("cabecalhoRelatorio").innerHTML = `<tr>${atual.colunas.map((c) => `<th>${C.esc(c)}</th>`).join("")}</tr>`;
                $("corpoRelatorio").innerHTML = atual.linhas.length === 0
                    ? `<tr><td colspan="${atual.colunas.length}" class="text-center text-secondary py-4">Nenhum registro encontrado.</td></tr>`
                    : atual.linhas.map((l) => `<tr>${l.map((v) => `<td>${C.esc(v)}</td>`).join("")}</tr>`).join("");
                $("btnExportarRelatorio").disabled = atual.linhas.length === 0;
            } catch (e) {
                C.mensagem(mensagens, e.message, "danger");
            }
        }

        /** CSV com ponto e vírgula, que o Excel em português abre direto. */
        function exportar() {
            if (!atual) return;
            const celula = (v) => `"${String(v).replace(/"/g, '""')}"`;
            const texto = [atual.colunas, ...atual.linhas].map((l) => l.map(celula).join(";")).join("\r\n");
            const link = document.createElement("a");
            link.href = URL.createObjectURL(new Blob(["﻿" + texto], { type: "text/csv;charset=utf-8" }));
            link.download = `${atual.titulo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
            link.click();
            URL.revokeObjectURL(link.href);
        }

        $("filtrosRelatorio").addEventListener("submit", (e) => { e.preventDefault(); gerar(); });
        $("tipoRelatorio").addEventListener("change", () => { ajustarFiltros(); gerar(); });
        $("btnExportarRelatorio").addEventListener("click", exportar);

        // Período padrão: mês atual.
        const hoje = new Date();
        $("dataInicialRelatorio").value = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-01`;
        $("dataFinalRelatorio").value = C.hoje();

        try {
            const [produto, despesa, funcionarios] = await Promise.all([
                C.api.get("/api/categorias"),
                C.api.get("/api/despesas/categorias"),
                C.api.get("/api/funcionarios")
            ]);
            categoriasProduto = produto;
            categoriasDespesa = despesa;
            C.preencherSelect($("funcionarioRelatorio"), funcionarios, "idUsuario", "nome");
        } catch (e) {
            C.mensagem(mensagens, e.message, "danger");
        }
        ajustarFiltros();
        gerar();
    }

};
