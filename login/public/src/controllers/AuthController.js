// Importa a camada de serviço responsável pelas regras de negócio, criptografia (bcrypt)
// e controle de tentativas de força bruta
const authService = require("../services/authService");

// Classe da camada Controller (MVC Adaptado): atua como intermediária entre as
// requisições HTTP (vindas das rotas) e as regras de negócio (AuthService)
class AuthController {
  /**
   * Processa a tentativa de login (POST /api/auth/login - RF01).
   */
  async login(req, res) {
    try {
      // Extrai usuário e senha enviados no corpo JSON da requisição pelo frontend (login.js)
      const { login_usuario, senha } = req.body;

      // Delega a validação de credenciais e o bloqueio de força bruta ao AuthService.
      // Se algo falhar (400, 401 ou 429), o serviço lança uma exceção capturada no 'catch'.
      const dadosUsuario = await authService.autenticar(login_usuario, senha);

      // Regenera o ID da sessão antes de gravar os dados do usuário autenticado.
      // Segurança: previne ataques de Session Fixation (fixação de sessão), garantindo
      // que um cookie antigo ou pré-existente não seja reutilizado após o login.
      req.session.regenerate((err) => {
        if (err) {
          return res.status(500).json({
            sucesso: false,
            mensagem: "Erro interno ao iniciar sessão.",
          });
        }

        // Salva os dados seguros do usuário na sessão do servidor (sem a senha_hash).
        // A partir deste ponto, a proposição lógica A (Autenticado) torna-se Verdadeira.
        req.session.usuario = dadosUsuario;

        // Retorna status HTTP 200 (OK) com os dados do usuário para redirecionamento por perfil
        return res.status(200).json({
          sucesso: true,
          mensagem: "Autenticação realizada com sucesso.",
          usuario: dadosUsuario,
        });
      });
    } catch (erro) {
      // Tratamento seguro de exceções (RNF05):
      // Se o erro foi lançado intencionalmente pela regra de negócio (possui statusCode,
      // como 400, 401 ou 429), repassa o código e a mensagem controlada ao cliente.
      // Se for uma falha inesperada (ex.: queda do MySQL), oculta detalhes internos
      // (stack trace) e devolve uma mensagem genérica com status 500.
      const status = erro.statusCode || 500;
      const mensagem = erro.statusCode
        ? erro.message
        : "Erro interno no servidor ao processar o login.";

      return res.status(status).json({
        sucesso: false,
        mensagem,
      });
    }
  }

  /**
   * Encerra a sessão ativa do usuário (POST /api/auth/logout - RF04).
   */
  logout(req, res) {
    // Destrói os dados da sessão armazenados no servidor (proposição A volta a ser Falsa)
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({
          sucesso: false,
          mensagem: "Não foi possível encerrar a sessão.",
        });
      }

      // Instrui o navegador a remover o cookie 'carwear.sid' configurado no app.js
      res.clearCookie("carwear.sid");

      return res.status(200).json({
        sucesso: true,
        mensagem: "Sessão encerrada com sucesso.",
      });
    });
  }

  /**
   * Retorna os dados do usuário atualmente autenticado (GET /api/auth/me).
   * Depende do middleware 'verificarAutenticacao' executado anteriormente na rota.
   */
  usuarioAtual(req, res) {
    return res.status(200).json({
      sucesso: true,
      usuario: req.usuario,
    });
  }
}

// Exporta uma instância única da classe (padrão Singleton), pronta para ser
// chamada diretamente nas rotas sem necessidade de instanciar com 'new'
module.exports = new AuthController();
