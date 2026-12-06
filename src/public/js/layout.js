
// ==================================================
// CARWEAR - GERENCIAMENTO DO LAYOUT
// ==================================================

document.addEventListener("DOMContentLoaded", async () => {
    let usuario;
    try { usuario=await window.CarWear.api.get("/api/auth/me"); } catch(e) { location.replace("/login.html"); return; }
    if(usuario.temporaria){location.replace("/trocar-senha.html");return;}
    window.CarWear.usuario=usuario;
    if(!usuario.aceiteLgpd) mostrarAvisoLgpd();
    const admin=usuario.perfil==="administrador";
    const mapa={produtos:"consultar_produtos",estoque:"consultar_estoque",vendas:"registrar_venda",clientes:"consultar_clientes",fornecedores:"consultar_fornecedores",categorias:"consultar_categorias",relatorios:"consultar_vendas_proprias",alertas:"consultar_alertas"};
    const permitidas=new Set(Object.keys(mapa).filter(p=>!Array.isArray(usuario.permissoes)||usuario.permissoes.includes(mapa[p])));
    document.querySelector(".user-info strong").textContent=usuario.nome;
    document.querySelector(".user-info span").textContent=admin?"Administrador":"Operador";
    const sair=document.querySelector(".logout"); sair.disabled=false; sair.onclick=async()=>{try{await window.CarWear.api.post("/api/auth/logout",{});location.replace("/login.html");}catch(e){alert(e.message);}};
    document.querySelectorAll(".menu-item[data-page]").forEach(b=>{if(!admin&&!permitidas.has(b.dataset.page)) b.classList.add("d-none");});


    const sidebar = document.getElementById("sidebar");
    const toggleSidebar = document.getElementById("toggleSidebar");
    const breadcrumbPage = document.getElementById("breadcrumbPage");
    const pageContent = document.getElementById("pageContent");

    const menuItems = document.querySelectorAll(".menu-item[data-page]");
    const mobileScreen = window.matchMedia("(max-width: 767px)");

    let salesChart = null;
    let productsChart = null;
    let currentRequest = null;

    // ==================================================
    // MENU MOBILE
    // ==================================================

    const overlay = document.createElement("div");

    overlay.className = "sidebar-overlay";
    overlay.hidden = true;

    document.body.appendChild(overlay);

    function updateMenuAccessibility() {

        const expanded = mobileScreen.matches
            ? sidebar.classList.contains("mobile-open")
            : !sidebar.classList.contains("collapsed");

        toggleSidebar.setAttribute("aria-expanded", String(expanded));
        toggleSidebar.setAttribute("aria-controls", "sidebar");

        sidebar.inert = mobileScreen.matches && !expanded;

    }

    function closeMobileMenu() {

        sidebar.classList.remove("mobile-open");
        overlay.hidden = true;

        updateMenuAccessibility();

    }

    // ==================================================
    // ABRIR E RECOLHER MENU LATERAL
    // ==================================================

    toggleSidebar.addEventListener("click", () => {

        if (mobileScreen.matches) {

            const isOpen = sidebar.classList.toggle("mobile-open");

            overlay.hidden = !isOpen;

        } else {

            sidebar.classList.toggle("collapsed");

        }

        updateMenuAccessibility();

    });

    overlay.addEventListener("click", () => {

        closeMobileMenu();
        toggleSidebar.focus();

    });

    document.addEventListener("keydown", (event) => {

        if (event.key === "Escape" &&
            sidebar.classList.contains("mobile-open")) {

            closeMobileMenu();
            toggleSidebar.focus();

        }

    });

    mobileScreen.addEventListener("change", () => {

        sidebar.classList.remove("collapsed");
        closeMobileMenu();

    });

    // ==================================================
    // DESTRUIR GRÁFICOS ANTERIORES
    // ==================================================

    function destroyCharts() {

        if (salesChart) {

            salesChart.destroy();
            salesChart = null;

        }

        if (productsChart) {

            productsChart.destroy();
            productsChart = null;

        }

    }

    // ==================================================
    // CARREGAMENTO DINÂMICO DAS PÁGINAS
    // ==================================================

    async function navigateTo(pageId) {

        const selectedButton = Array.from(menuItems).find(
            item => item.dataset.page === pageId
        );

        if (!selectedButton || (!admin && !permitidas.has(pageId))) {
            return;
        }

        // Cancelar carregamento anterior
        if (currentRequest) {
            currentRequest.abort();
        }

        const request = new AbortController();
        currentRequest = request;

        // Remover gráficos antigos
        destroyCharts();

        // Atualizar botão selecionado
        menuItems.forEach(item => {

            item.classList.remove("active");
            item.removeAttribute("aria-current");

        });

        selectedButton.classList.add("active");
        selectedButton.setAttribute("aria-current", "page");

        // Atualizar título da página
        const pageName = selectedButton
            .querySelector("span")
            .textContent.trim();

        breadcrumbPage.textContent = pageName;

        document.title = `${pageName} | CarWear`;

        // Fechar menu no celular
        if (mobileScreen.matches) {

            closeMobileMenu();
            toggleSidebar.focus();

        }

        // Exibir carregamento
        pageContent.setAttribute("aria-busy", "true");

        pageContent.innerHTML = `
            <div class="text-center py-5" role="status">
                <div class="spinner-border text-primary"></div>
                <p class="text-secondary mt-3">
                    Carregando página...
                </p>
            </div>
        `;

        try {

            if (!admin && pageId === "relatorios") {
                const vendas=await window.CarWear.api.get("/api/vendas/minhas");
                if(request.signal.aborted)return;
                const C=window.CarWear;
                pageContent.innerHTML=`<div class="content-card"><h2>Minhas vendas</h2><p>Últimas 500 vendas registradas por você.</p><table class="table"><thead><tr><th>Venda</th><th>Data</th><th>Total</th></tr></thead><tbody>${vendas.map(v=>`<tr><td>${C.esc(v.id_venda)}</td><td>${C.esc(C.dataHora(v.data_venda))}</td><td>${C.moeda(v.valor_total)}</td></tr>`).join("")||"<tr><td colspan=3>Nenhuma venda registrada.</td></tr>"}</tbody></table></div>`;return;
            }
            if(!admin && ["fornecedores","categorias"].includes(pageId)){
                const C=window.CarWear, dados=await C.api.get("/api/"+pageId);
                if(request.signal.aborted)return;
                pageContent.innerHTML='<div class="content-card"><h2>'+C.esc(pageName)+'</h2><p>Consulta somente leitura</p><table class="table"><thead><tr><th>Nome</th></tr></thead><tbody>'+dados.map(d=>'<tr><td>'+C.esc(d.nome)+'</td></tr>').join("")+'</tbody></table></div>';return;
            }
            const response = await fetch(
                `pages/${pageId}.html`,
                {
                    signal: request.signal,
                    cache: "no-cache"
                }
            );

            if (!response.ok) {

                throw new Error(
                    `Erro ao carregar página: ${response.status}`
                );

            }

            const html = await response.text();

            if (request.signal.aborted) {
                return;
            }

            // Inserir conteúdo do módulo
            pageContent.innerHTML = `
                <section id="${pageId}" class="page-section active">
                    ${html}
                </section>
            `;

            // Inicializar gráficos somente no Dashboard
            if (pageId === "dashboard") {

                initializeCharts();

            }

            // Iniciar o script da página (ex.: produtos.js, estoque.js),
            // que busca os dados na API e liga os botões da tela.
            const paginas = window.CarWear && window.CarWear.paginas;

            if (paginas && paginas[pageId]) {

                paginas[pageId].iniciar(
                    pageContent.querySelector(`#${pageId}`)
                );

            }

            window.scrollTo({
                top: 0,
                behavior: "instant"
            });

        } catch (error) {

            if (error.name === "AbortError") {
                return;
            }

            console.error(error);

            pageContent.innerHTML = `
                <div class="content-card text-center py-5">

                    <i class="bi bi-exclamation-triangle
                       text-danger fs-1"></i>

                    <h3 class="mt-3">
                        Não foi possível carregar a página
                    </h3>

                    <p>
                        Verifique se o arquivo existe e tente novamente.
                    </p>

                    <button class="btn btn-primary" id="retryPage">
                        Tentar novamente
                    </button>

                </div>
            `;

            document.getElementById("retryPage")
                .addEventListener("click", () => {

                    navigateTo(pageId);

                });

        } finally {

            if (currentRequest === request) {

                currentRequest = null;
                pageContent.setAttribute("aria-busy", "false");

            }

        }

    }

    // ==================================================
    // EVENTOS DOS BOTÕES LATERAIS
    // ==================================================

    menuItems.forEach(item => {

        const label = item.querySelector("span")
            .textContent.trim();

        item.setAttribute("aria-label", label);
        item.title = label;

        item.addEventListener("click", () => {

            navigateTo(item.dataset.page);

        });

    });

    // ==================================================
    // GRÁFICOS DO DASHBOARD
    // ==================================================

    function initializeCharts() {

        if (typeof Chart === "undefined") {

            console.warn("Chart.js não foi carregado.");
            return;

        }

        Chart.defaults.font.family =
            "Segoe UI, Arial, sans-serif";

        Chart.defaults.color = "#64748b";

        // ==============================================
        // GRÁFICO DE VENDAS
        // ==============================================

        const salesCanvas = document.getElementById("salesChart");

        if (salesCanvas) {

            salesChart = new Chart(salesCanvas, {

                type: "line",

                data: {

                    labels: [],   // preenchido por paginas/dashboard.js com dados do banco

                    datasets: [{

                        label: "Faturamento",

                        data: [],

                        borderColor: "#2563eb",
                        backgroundColor: "rgba(37, 99, 235, 0.10)",

                        borderWidth: 3,
                        fill: true,
                        tension: 0.4,

                        pointRadius: 4,
                        pointHoverRadius: 6,
                        pointBackgroundColor: "#2563eb",
                        pointBorderColor: "#ffffff",
                        pointBorderWidth: 2

                    }]

                },

                options: {

                    responsive: true,
                    maintainAspectRatio: false,

                    interaction: {
                        intersect: false,
                        mode: "index"
                    },

                    plugins: {

                        legend: {
                            display: false
                        },

                        tooltip: {

                            callbacks: {

                                label: (context) => {

                                    return context.parsed.y
                                        .toLocaleString("pt-BR", {
                                            style: "currency",
                                            currency: "BRL"
                                        });

                                }

                            }

                        }

                    },

                    scales: {

                        x: {

                            grid: {
                                display: false
                            }

                        },

                        y: {

                            beginAtZero: true,

                            grid: {
                                color: "#e2e8f0"
                            },

                            ticks: {

                                callback: (value) => {

                                    return value.toLocaleString(
                                        "pt-BR",
                                        {
                                            style: "currency",
                                            currency: "BRL",
                                            maximumFractionDigits: 0
                                        }
                                    );

                                }

                            }

                        }

                    }

                }

            });

        }

        // ==============================================
        // GRÁFICO DE PRODUTOS MAIS VENDIDOS
        // ==============================================

        const productsCanvas = document.getElementById("productsChart");

        if (productsCanvas) {

            productsChart = new Chart(productsCanvas, {

                type: "doughnut",

                data: {

                    labels: [],   // preenchido por paginas/dashboard.js com dados do banco

                    datasets: [{

                        data: [],

                        backgroundColor: [
                            "#2563eb",
                            "#16a34a",
                            "#f59e0b",
                            "#8b5cf6",
                            "#94a3b8"
                        ],

                        borderWidth: 3,
                        borderColor: "#ffffff",
                        hoverOffset: 6

                    }]

                },

                options: {

                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: "68%",

                    plugins: {

                        legend: {

                            position: "bottom",

                            labels: {

                                usePointStyle: true,
                                padding: 14,
                                boxWidth: 8,

                                font: {
                                    size: 11
                                }

                            }

                        }

                    }

                }

            });

        }

    }

    // ==================================================
    // INICIALIZAÇÃO DO SISTEMA
    // ==================================================

    updateMenuAccessibility();

    if(admin)navigateTo("dashboard");else if(permitidas.size)navigateTo([...permitidas][0]);else pageContent.textContent="Nenhum módulo autorizado. Procure o administrador.";

    console.log("CarWear - Interface modular carregada.");

});

// RF10: aviso de privacidade (LGPD) no primeiro acesso. Só fecha com o aceite ou saindo do sistema.
function mostrarAvisoLgpd() {
    document.body.insertAdjacentHTML("beforeend", `
<div class="modal fade" id="modalLgpd" data-bs-backdrop="static" data-bs-keyboard="false" tabindex="-1" aria-labelledby="tituloLgpd" aria-modal="true" role="dialog">
  <div class="modal-dialog modal-dialog-scrollable modal-lg"><div class="modal-content">
    <div class="modal-header"><h5 class="modal-title" id="tituloLgpd"><i class="bi bi-shield-lock me-2"></i>Aviso de privacidade (LGPD)</h5></div>
    <div class="modal-body">
      <p>Antes de usar o CarWear, leia como o sistema trata os dados pessoais:</p>
      <ul>
        <li><strong>Finalidade:</strong> os dados servem só para a gestão de clientes, fornecedores, funcionários e vendas da loja.</li>
        <li><strong>Mínimo necessário:</strong> dos clientes, o sistema guarda só nome e telefone.</li>
        <li><strong>Acesso:</strong> cada usuário vê apenas o que o perfil dele permite (Administrador ou Operador).</li>
        <li><strong>Segurança:</strong> senhas com hash (bcrypt), sessão protegida e conexão criptografada com o banco.</li>
        <li><strong>Direitos do titular:</strong> a pedido do cliente, o Administrador pode anonimizar os dados dele.</li>
        <li><strong>Seu compromisso:</strong> usar os dados só para o trabalho e não copiá-los para fora do sistema.</li>
      </ul>
      <p class="small text-secondary mb-0">A data do seu aceite fica registrada. A política completa está em Configurações.</p>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-outline-secondary" id="lgpdSair">Sair</button>
      <button type="button" class="btn btn-primary" id="lgpdAceitar">Li e aceito</button>
    </div>
  </div></div>
</div>`);
    const elemento = document.getElementById("modalLgpd");
    const modal = new bootstrap.Modal(elemento);
    document.getElementById("lgpdSair").onclick = () => document.querySelector(".logout").click();
    document.getElementById("lgpdAceitar").onclick = async (e) => {
        e.target.disabled = true;
        try { await window.CarWear.api.post("/api/auth/aceite-lgpd", {}); window.CarWear.usuario.aceiteLgpd = true; modal.hide(); }
        catch (erro) { alert(erro.message); e.target.disabled = false; }
    };
    modal.show();
}
