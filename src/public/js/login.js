// =====================================================================
// CarWear - Controle da tela de login, Termo LGPD e Políticas de Uso
// (RF01 / RF02 / RF10 / RN08 / RNF11 / RNF12)
// =====================================================================

document.addEventListener("DOMContentLoaded", () => {
    if (window.location.search) {
        window.history.replaceState({}, document.title, window.location.pathname);
    }

    const loginForm = document.getElementById("loginForm");
    const inputUsuario = document.getElementById("email");
    const inputSenha = document.getElementById("senha");
    const checkLembrar = document.getElementById("lembrar");
    const checkLgpd = document.getElementById("aceiteLgpd");
    const checkPoliticas = document.getElementById("aceitePoliticas");
    const termsBox = document.getElementById("termsBox");
    const btnToggleSenha = document.getElementById("toggleSenha");
    const btnEntrar = document.getElementById("btnEntrar");
    const feedbackVisual = document.getElementById("feedbackVisual");

    // Elementos do modal de Termos LGPD e Políticas de Uso
    const modalTermos = document.getElementById("modalTermos");
    const botoesAbrirTermo = document.querySelectorAll("[data-open-term]");
    const abasTermo = document.querySelectorAll(".terms-tab[data-tab]");
    const painelLgpd = document.getElementById("painel-lgpd");
    const painelPoliticas = document.getElementById("painel-politicas");
    const btnFecharModal = document.getElementById("btnFecharModal");
    const btnFecharRodape = document.getElementById("btnFecharRodape");
    const btnConcordarTudo = document.getElementById("btnConcordarTudo");

    // Restaura usuário salvo se "Lembrar meu usuário" foi marcado anteriormente
    const usuarioSalvo = localStorage.getItem("carwear_login_lembrado");
    if (usuarioSalvo && inputUsuario) {
        inputUsuario.value = usuarioSalvo;
        if (checkLembrar) checkLembrar.checked = true;
    }

    // 1. Controle de visibilidade da senha
    if (btnToggleSenha && inputSenha) {
        btnToggleSenha.addEventListener("click", () => {
            const oculta = inputSenha.type === "password";
            inputSenha.type = oculta ? "text" : "password";
            btnToggleSenha.textContent = oculta ? "Ocultar" : "Mostrar";
        });
    }

    // 2. Feedback visual
    function mostrarMensagem(texto, isErro = true) {
        if (!feedbackVisual) return;
        feedbackVisual.textContent = texto;
        feedbackVisual.style.color = isErro ? "#dc2626" : "#16a34a";
    }

    function limparDestaqueTermos() {
        if (termsBox && checkLgpd?.checked && checkPoliticas?.checked) {
            termsBox.classList.remove("terms-error");
        }
    }

    checkLgpd?.addEventListener("change", limparDestaqueTermos);
    checkPoliticas?.addEventListener("change", limparDestaqueTermos);

    // 3. Modal de leitura do Termo LGPD e das Políticas de Uso Acadêmico
    function selecionarAba(aba) {
        const mostrarLgpd = aba !== "politicas";
        abasTermo.forEach((botao) => {
            const ativa = botao.dataset.tab === (mostrarLgpd ? "lgpd" : "politicas");
            botao.classList.toggle("active", ativa);
            botao.setAttribute("aria-selected", String(ativa));
        });
        if (painelLgpd) painelLgpd.hidden = !mostrarLgpd;
        if (painelPoliticas) painelPoliticas.hidden = mostrarLgpd;
    }

    function abrirModalTermos(aba) {
        if (!modalTermos) return;
        selecionarAba(aba);
        modalTermos.hidden = false;
        modalTermos.setAttribute("aria-hidden", "false");
        btnFecharModal?.focus();
    }

    function fecharModalTermos() {
        if (!modalTermos) return;
        modalTermos.hidden = true;
        modalTermos.setAttribute("aria-hidden", "true");
    }

    botoesAbrirTermo.forEach((botao) => {
        botao.addEventListener("click", () => abrirModalTermos(botao.dataset.openTerm));
    });

    abasTermo.forEach((aba) => {
        aba.addEventListener("click", () => selecionarAba(aba.dataset.tab));
    });

    btnFecharModal?.addEventListener("click", fecharModalTermos);
    btnFecharRodape?.addEventListener("click", fecharModalTermos);

    modalTermos?.addEventListener("click", (evento) => {
        if (evento.target === modalTermos) fecharModalTermos();
    });

    document.addEventListener("keydown", (evento) => {
        if (evento.key === "Escape" && modalTermos && !modalTermos.hidden) {
            fecharModalTermos();
        }
    });

    btnConcordarTudo?.addEventListener("click", () => {
        if (checkLgpd) checkLgpd.checked = true;
        if (checkPoliticas) checkPoliticas.checked = true;
        termsBox?.classList.remove("terms-error");
        mostrarMensagem("");
        fecharModalTermos();
    });

    if (!loginForm) return;

    // 4. Envio assíncrono do login com validação dos aceites
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        mostrarMensagem("");

        const login_usuario = inputUsuario.value.trim();
        const senha = inputSenha.value;

        if (!login_usuario || !senha) {
            mostrarMensagem("Informe usuário e senha para continuar.", true);
            return;
        }

        if (!checkLgpd?.checked || !checkPoliticas?.checked) {
            termsBox?.classList.add("terms-error");
            mostrarMensagem(
                "Para acessar o sistema, aceite o Termo LGPD e as Políticas de Uso Acadêmico.",
                true
            );
            return;
        }

        termsBox?.classList.remove("terms-error");
        if (btnEntrar) btnEntrar.disabled = true;

        try {
            const resposta = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    login_usuario,
                    senha,
                    aceite_lgpd: true,
                    aceite_politicas: true
                })
            });

            const dados = await resposta.json().catch(() => ({}));

            if (!resposta.ok || !dados.sucesso) {
                mostrarMensagem(dados.mensagem || dados.erro || "Login ou senha inválidos.", true);
                if (btnEntrar) btnEntrar.disabled = false;
                return;
            }

            if (checkLembrar?.checked) {
                localStorage.setItem("carwear_login_lembrado", login_usuario);
            } else {
                localStorage.removeItem("carwear_login_lembrado");
            }

            mostrarMensagem(`Bem-vindo, ${dados.usuario.nome_usuario}! Redirecionando...`, false);

            setTimeout(() => {
                window.location.href = "/";
            }, 500);
        } catch (erro) {
            mostrarMensagem("Erro ao conectar com o servidor CarWear.", true);
            if (btnEntrar) btnEntrar.disabled = false;
        }
    });
});
