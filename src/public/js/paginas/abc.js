// ==================================================
// CARWEAR - CLASSIFICAÇÃO ABC
// O cálculo é feito no servidor (GET /api/abc); aqui só mostra.
// ==================================================

window.CarWear.paginas.abc = {

    iniciar(raiz) {
        const C = window.CarWear;
        const $ = (id) => raiz.querySelector(`#${id}`);
        const percentual = (v) => `${v.toFixed(1).replace(".", ",")}%`;
        const CORES = { A: "text-bg-success", B: "text-bg-warning", C: "text-bg-secondary" };

        // Padrão: últimos 3 meses até hoje.
        const inicio = new Date();
        inicio.setMonth(inicio.getMonth() - 3);
        $("abcInicio").value = `${inicio.getFullYear()}-${String(inicio.getMonth() + 1).padStart(2, "0")}-${String(inicio.getDate()).padStart(2, "0")}`;
        $("abcFim").value = C.hoje();

        async function calcular() {
            try {
                const r = await C.api.get("/api/abc" + C.parametros({ inicio: $("abcInicio").value, fim: $("abcFim").value }));
                $("abcRegra").textContent = r.regra;
                $("abcTotal").textContent = C.moeda(r.total);
                $("abcPeriodo").textContent = `${r.produtos.length} produto(s) vendido(s) no período`;
                for (const classe of ["A", "B", "C"]) {
                    $(`abcClasse${classe}`).textContent = `${r.resumo[classe]} produto(s)`;
                    $(`abcFaturamento${classe}`).textContent = C.moeda(r.faturamentoClasse[classe]);
                }

                $("tabelaABC").innerHTML = r.produtos.length === 0
                    ? `<tr><td colspan="9" class="text-center text-secondary py-4">Nenhuma venda no período.</td></tr>`
                    : r.produtos.map((p) => `<tr>
                        <td>${p.posicao}º</td>
                        <td>${C.esc(p.codigo)}</td>
                        <td>
                            <span class="fw-semibold">${C.esc(p.descricao)}</span>
                            <small class="d-block text-secondary">${C.esc(p.justificativa)}</small>
                        </td>
                        <td>${C.numero(p.quantidade)}</td>
                        <td class="fw-semibold">${C.moeda(p.faturamento)}</td>
                        <td>${percentual(p.participacao)}</td>
                        <td>${percentual(p.acumulado)}</td>
                        <td><span class="badge ${CORES[p.classe]}">Classe ${p.classe}</span></td>
                        <td>${p.tipo === "FISICO" ? C.numero(p.estoqueAtual) : `<span class="text-secondary">Serviço</span>`}</td>
                    </tr>`).join("");
            } catch (erro) {
                $("tabelaABC").innerHTML =
                    `<tr><td colspan="9" class="text-center text-danger py-4">${C.esc(erro.message)}</td></tr>`;
            }
        }

        $("filtrosABC").addEventListener("submit", (e) => {
            e.preventDefault();
            calcular();
        });

        calcular();
    }

};
