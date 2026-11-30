// =====================================================================
// Serviço de autenticação: validação de credenciais com bcrypt (RNF01)
// e bloqueio temporário contra tentativas de força bruta (RNF04).
// =====================================================================

const bcrypt = require("bcrypt");
const usuarioModel = require("../models/usuarioModel");

const MAX_TENTATIVAS = 5;
const TEMPO_BLOQUEIO_MS = 15 * 60 * 1000; // 15 minutos

// Hash fictício para manter tempo de resposta constante quando o login não existe
const DUMMY_HASH = "$2b$10$8Gix3gPqqUE0soqGypRyh.qTlo.n9EEVbWSCInmlf3cFs81RmZAo2";

// Falhas consecutivas por login_usuario: Map<string, { falhas: number, bloqueadoAte: number | null }>
const tentativasLogin = new Map();

class AuthService {
    verificarBloqueio(login) {
        const registro = tentativasLogin.get(login);
        if (!registro || !registro.bloqueadoAte) return;

        if (Date.now() < registro.bloqueadoAte) {
            const minutosRestantes = Math.ceil((registro.bloqueadoAte - Date.now()) / 60000);
            const erro = new Error(
                `Acesso temporariamente bloqueado após ${MAX_TENTATIVAS} tentativas inválidas. Tente novamente em ${minutosRestantes} minuto(s).`
            );
            erro.statusCode = 429;
            throw erro;
        }

        tentativasLogin.delete(login);
    }

    registrarFalha(login) {
        const atual = tentativasLogin.get(login) || { falhas: 0, bloqueadoAte: null };
        atual.falhas += 1;

        if (atual.falhas >= MAX_TENTATIVAS) {
            atual.bloqueadoAte = Date.now() + TEMPO_BLOQUEIO_MS;
        }

        tentativasLogin.set(login, atual);
    }

    limparFalhas(login) {
        tentativasLogin.delete(login);
    }

    async autenticar(loginUsuario, senhaPlana) {
        if (!loginUsuario || !senhaPlana) {
            const erro = new Error("Informe usuário e senha para continuar.");
            erro.statusCode = 400;
            throw erro;
        }

        const loginNormalizado = String(loginUsuario).trim();

        // 1. Verifica bloqueio por excesso de tentativas (RNF04)
        this.verificarBloqueio(loginNormalizado);

        // 2. Busca credenciais no MySQL via consulta parametrizada (RNF03)
        const usuario = await usuarioModel.buscarPorLogin(loginNormalizado);

        // 3. Compara hash bcrypt (RNF01) mesmo se usuário não existir
        const hashAlvo = usuario ? usuario.senha_hash : DUMMY_HASH;
        const senhaValida = await bcrypt.compare(String(senhaPlana), hashAlvo);
        const usuarioAtivo = usuario && Number(usuario.ativo) === 1;

        // 4. Proposição A (Autenticado)
        if (!usuarioAtivo || !senhaValida) {
            this.registrarFalha(loginNormalizado);
            const erro = new Error("Login ou senha inválidos.");
            erro.statusCode = 401;
            throw erro;
        }

        this.limparFalhas(loginNormalizado);

        return {
            idUsuario: usuario.id_usuario,
            nomeUsuario: usuario.nome_usuario,
            loginUsuario: usuario.login_usuario,
            idPerfil: usuario.id_perfil,
            tipoPerfil: usuario.tipo_perfil,
            id_usuario: usuario.id_usuario,
            nome_usuario: usuario.nome_usuario,
            login_usuario: usuario.login_usuario,
            id_perfil: usuario.id_perfil,
            tipo_perfil: usuario.tipo_perfil
        };
    }

    async gerarHashSenha(senhaPlana) {
        const saltRounds = 10;
        return bcrypt.hash(String(senhaPlana), saltRounds);
    }
}

module.exports = new AuthService();
