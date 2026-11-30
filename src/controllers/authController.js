// =====================================================================
// Controller de autenticação (login, logout e sessão atual)
// =====================================================================

const authService = require("../services/authService");
const usuarioModel = require("../models/usuarioModel");

class AuthController {
    /**
     * Processa a tentativa de login (POST /api/auth/login - RF01 / RF10).
     */
    async login(req, res) {
        try {
            const { login_usuario, senha, aceite_lgpd, aceite_politicas } = req.body || {};

            if (aceite_lgpd === false || aceite_politicas === false) {
                const texto = "Para acessar o sistema, aceite o Termo LGPD e as Políticas de Uso Acadêmico.";
                return res.status(400).json({ sucesso: false, erro: texto, mensagem: texto });
            }

            const dadosUsuario = await authService.autenticar(login_usuario, senha);
            const dataAceite = new Date().toISOString();
            dadosUsuario.aceite_termos = true;
            dadosUsuario.data_aceite_lgpd = dataAceite;

            await usuarioModel.registrarAceiteLgpd(dadosUsuario.idUsuario);

            // Regenera o ID da sessão contra ataques de Session Fixation
            req.session.regenerate((err) => {
                if (err) {
                    const texto = "Erro interno ao iniciar sessão.";
                    return res.status(500).json({ sucesso: false, erro: texto, mensagem: texto });
                }

                req.session.usuario = dadosUsuario;

                req.session.save((erroSalvar) => {
                    if (erroSalvar) {
                        const texto = "Erro interno ao gravar sessão.";
                        return res.status(500).json({ sucesso: false, erro: texto, mensagem: texto });
                    }

                    return res.status(200).json({
                        sucesso: true,
                        mensagem: "Autenticação realizada com sucesso.",
                        usuario: dadosUsuario
                    });
                });
            });
        } catch (erro) {
            const status = erro.statusCode || 500;
            const mensagem = erro.statusCode
                ? erro.message
                : "Erro interno no servidor ao processar o login.";

            return res.status(status).json({
                sucesso: false,
                erro: mensagem,
                mensagem
            });
        }
    }

    /**
     * Encerra a sessão ativa do usuário (POST /api/auth/logout - RF04).
     */
    logout(req, res) {
        if (!req.session) {
            res.clearCookie("carwear.sid");
            return res.status(200).json({ sucesso: true, mensagem: "Sessão encerrada com sucesso." });
        }

        req.session.destroy((err) => {
            if (err) {
                const texto = "Não foi possível encerrar a sessão.";
                return res.status(500).json({ sucesso: false, erro: texto, mensagem: texto });
            }

            res.clearCookie("carwear.sid");
            return res.status(200).json({
                sucesso: true,
                mensagem: "Sessão encerrada com sucesso."
            });
        });
    }

    /**
     * Retorna os dados do usuário atualmente autenticado (GET /api/auth/me).
     */
    usuarioAtual(req, res) {
        return res.status(200).json({
            sucesso: true,
            usuario: req.usuario
        });
    }
}

module.exports = new AuthController();
