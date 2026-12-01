// ==================================================
// CARWEAR - DASHBOARD
// Tudo vem do banco pelas APIs já existentes (vendas, despesas, estoque, ABC).
// Os gráficos são criados pelo layout.js; aqui só recebem os dados.
// ==================================================

window.CarWear.paginas.dashboard = {

    async iniciar(raiz) {
        const C = window.CarWear;
        const $ = (id) => raiz.querySelector(`#${id}`);
        const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

        const hoje = new Date();
        const inicioMes = iso(new Date(hoje.getFullYear(), hoje.getMonth(), 1));
        const seteDias = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 6);
        $("periodoDashboard").textContent = hoje.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

        try {
            const [resumo, despesas, estoque, abc, vendas7] = await Promise.all([
                C.api.get("/api/vendas/resumo"),
                C.api.get("/api/despesas" + C.parametros({ inicio: inicioMes, fim: C.hoje() })),
                C.api.get("/api/estoque"),
                C.api.get("/api/abc" + C.parametros({ inicio: inicioMes, fim: C.hoje() })),
                C.api.get("/api/vendas" + C.parametros({ inicio: iso(seteDias), fim: C.hoje() }))
            ]);
            if (!raiz.isConnected) return;

            // Indicadores
            const totalDespesas = despesas.reduce((s, d) => s + Math.round(Number(d.valor) * 100), 0) / 100;
            const criticos = estoque.filter((p) => p.situacao !== "Normal");
            $("dashFaturamento").textContent = C.moeda(resumo.faturamentoNoMes);
            $("dashDespesas").textContent = C.moeda(totalDespesas);
            $("dashSaldo").textContent = `Saldo do mês: ${C.moeda(resumo.faturamentoNoMes - totalDespesas)}`;
            $("dashVendas").textContent = C.numero(resumo.vendasNoMes);
            $("dashCriticos").textContent = C.numero(criticos.length);

            // Faturamento por dia (últimos 7 dias)
            const dias = Array.from({ length: 7 }, (_, i) => new Date(seteDias.getFullYear(), seteDias.getMonth(), seteDias.getDate() + i));
            const porDia = new Map(dias.map((d) => [iso(d), 0]));
            for (const v of vendas7) {
                const dia = iso(new Date(v.dataVenda));
                if (porDia.has(dia)) porDia.set(dia, porDia.get(dia) + Math.round(v.valorTotal * 100));
            }
            const vendasChart = window.Chart && Chart.getChart($("salesChart"));
            if (vendasChart) {
                vendasChart.data.labels = dias.map((d) => d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit" }));
                vendasChart.data.datasets[0].data = [...porDia.values()].map((c) => c / 100);
                vendasChart.update();
            }

            // Mais vendidos no mês (por quantidade), do cálculo da curva ABC
            const top = [...abc.produtos].sort((a, b) => b.quantidade - a.quantidade).slice(0, 5);
            const produtosChart = window.Chart && Chart.getChart($("productsChart"));
            if (produtosChart) {
                produtosChart.data.labels = top.map((p) => p.descricao);
                produtosChart.data.datasets[0].data = top.map((p) => p.quantidade);
                produtosChart.update();
            }
            if (top.length === 0) $("legendaMaisVendidos").textContent = "Nenhuma venda no mês ainda.";

            // Estoque crítico
            $("tabelaCriticosDashboard").innerHTML = criticos.length === 0
                ? `<tr><td colspan="5" class="text-center text-secondary py-4">Nenhum produto abaixo do mínimo.</td></tr>`
                : criticos.map((p) => `<tr>
                    <td class="fw-semibold">${C.esc(p.codigo)} - ${C.esc(p.descricao)}</td>
                    <td>${C.esc(p.categoria)}</td>
                    <td>${C.numero(p.estoqueAtual)}</td>
                    <td>${C.numero(p.estoqueMinimo)}</td>
                    <td>${C.badgeSituacao(p.situacao)}</td>
                </tr>`).join("");
        } catch (erro) {
            C.mensagem($("mensagensDashboard"), erro.message, "danger");
        }
    }

};
