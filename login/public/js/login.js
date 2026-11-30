// Aguarda o carregamento completo da estrutura HTML (árvore DOM) antes de executar
// o script, garantindo que todos os elementos (#loginForm, #email, #senha, etc.)
// já existam na página e não retornem 'null'
document.addEventListener("DOMContentLoaded", () => {
  // Verifica se existem parâmetros na URL (ex.: '?email=...' de um envio anterior)
  // e limpa a barra de endereço sem recarregar a página, evitando expor dados na URL
  if (window.location.search) {
    window.history.replaceState({}, document.title, window.location.pathname);
  }

  // Captura as referências dos elementos interativos definidos em src/views/login.html
  const loginForm = document.getElementById("loginForm");
  const inputUsuario = document.getElementById("email");
  const inputSenha = document.getElementById("senha");
  const btnToggleSenha = document.getElementById("toggleSenha");
  const feedbackVisual = document.getElementById("feedbackVisual");

  // =========================================================================
  // 1. CONTROLE DE VISIBILIDADE DA SENHA (Usabilidade - RNF11)
  // =========================================================================
  if (btnToggleSenha && inputSenha) {
    btnToggleSenha.addEventListener("click", () => {
      // Verifica se o campo está atualmente mascarado como 'password'
      const oculta = inputSenha.type === "password";
      // Alterna entre texto visível ('text') e caracteres ocultos ('password')
      inputSenha.type = oculta ? "text" : "password";
      // Atualiza o rótulo do botão conforme o estado atual
      btnToggleSenha.textContent = oculta ? "Ocultar" : "Mostrar";
    });
  }

  // =========================================================================
  // 2. FUNÇÃO AUXILIAR DE FEEDBACK VISUAL (RNF12)
  // =========================================================================
  // Atualiza o parágrafo #feedbackVisual com mensagens de erro (vermelho)
  // ou confirmação de acesso (verde) diretamente na interface
  function mostrarMensagem(texto, isErro = true) {
    if (!feedbackVisual) return;
    feedbackVisual.textContent = texto;
    feedbackVisual.style.color = isErro ? "#f87171" : "#4ade80";
  }

  // Guarda de segurança: interrompe a execução se o formulário não existir na página
  if (!loginForm) return;

  // =========================================================================
  // 3. INTERCEPTAÇÃO DO ENVIO E COMUNICAÇÃO ASSÍNCRONA COM A API (RF01 / RF02)
  // =========================================================================
  loginForm.addEventListener("submit", async (event) => {
    // Impede o comportamento padrão do navegador (que recarregaria a página
    // e enviaria os dados via GET pela URL)
    event.preventDefault();

    // Limpa mensagens de tentativas anteriores antes de iniciar uma nova requisição
    mostrarMensagem("");

    // Lê os valores digitados: remove espaços extras apenas no login (.trim()),
    // mantendo a senha exatamente como o usuário digitou
    const login_usuario = inputUsuario.value.trim();
    const senha = inputSenha.value;

    try {
      // Dispara uma requisição HTTP POST assíncrona para o endpoint do Express.
      // Como é uma requisição na mesma origem (localhost:3000), o navegador
      // armazena automaticamente o cookie httpOnly 'carwear.sid' retornado pela API.
      const resposta = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login_usuario, senha }),
      });

      // Converte o corpo da resposta JSON enviado pelo AuthController em objeto JS
      const dados = await resposta.json();

      // Trata falhas de autenticação (401), campos vazios (400) ou bloqueio
      // por força bruta (429), exibindo a mensagem padronizada retornada pelo servidor
      if (!resposta.ok || !dados.sucesso) {
        mostrarMensagem(dados.mensagem || "Usuário ou senha inválidos.", true);
        return;
      }

      // Exibe feedback positivo com o nome do usuário recuperado do MySQL
      mostrarMensagem(
        `Bem-vindo, ${dados.usuario.nome_usuario}! Redirecionando...`,
        false,
      );

      // Aguarda 600 ms para que o usuário visualize a confirmação e redireciona
      // para a tela correspondente ao seu perfil de acesso (RF02)
      setTimeout(() => {
        if (dados.usuario.tipo_perfil === "Administrador") {
          window.location.href = "/painel-gerencial.html";
        } else {
          window.location.href = "/pdv.html";
        }
      }, 600);
    } catch (erro) {
      // Captura falhas de rede (ex.: servidor Node.js desligado ou queda de conexão)
      mostrarMensagem("Erro ao conectar com o servidor CarWear.", true);
    }
  });
});
