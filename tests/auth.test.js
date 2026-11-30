// =====================================================================
// Testes integrados de autenticação, sessão, redirecionamento e perfis
// =====================================================================

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

const usuarioModel = require("../src/models/usuarioModel");
const arvoreProdutos = require("../src/services/arvoreProdutos");
const authService = require("../src/services/authService");
const app = require("../server");

// Hashes reais do database/seed/01.seed.sql (admin123 e operador123)
const USUARIOS_FAKE = {
    admin: {
        id_usuario: 1,
        nome_usuario: "Administrador do Sistema",
        login_usuario: "admin",
        senha_hash: "$2b$10$8Gix3gPqqUE0soqGypRyh.qTlo.n9EEVbWSCInmlf3cFs81RmZAo2",
        ativo: 1,
        id_perfil: 1,
        tipo_perfil: "Administrador"
    },
    operador: {
        id_usuario: 2,
        nome_usuario: "Operador de Balcão",
        login_usuario: "operador",
        senha_hash: "$2b$10$xJmSykw/TVUED7uL1WFO4ONpvU42g8ZppzJBUE6PCg/L9/pTuS5Ly",
        ativo: 1,
        id_perfil: 2,
        tipo_perfil: "Operador"
    }
};

let servidor;
let baseUrl;
const buscarOriginal = usuarioModel.buscarPorLogin;
const registrarAceiteOriginal = usuarioModel.registrarAceiteLgpd;

before(async () => {
    usuarioModel.buscarPorLogin = async (login) => USUARIOS_FAKE[login] || null;
    usuarioModel.registrarAceiteLgpd = async () => {};
    arvoreProdutos.estado.carregada = true;

    servidor = http.createServer(app);
    await new Promise((resolve) => servidor.listen(0, "127.0.0.1", resolve));
    baseUrl = `http://127.0.0.1:${servidor.address().port}`;
});

after(async () => {
    usuarioModel.buscarPorLogin = buscarOriginal;
    usuarioModel.registrarAceiteLgpd = registrarAceiteOriginal;
    if (servidor) {
        await new Promise((resolve) => servidor.close(resolve));
    }
});

test("acesso sem sessão à raiz redireciona para /login e API protegida retorna 401", async () => {
    const resRaiz = await fetch(`${baseUrl}/`, { redirect: "manual" });
    assert.equal(resRaiz.status, 302);
    assert.equal(resRaiz.headers.get("location"), "/login");

    const resLoginHtml = await fetch(`${baseUrl}/login`);
    assert.equal(resLoginHtml.status, 200);
    const html = await resLoginHtml.text();
    assert.match(html, /\/public\/css\/login\.css/);
    assert.match(html, /\/public\/js\/login\.js/);
    assert.match(html, /id="aceiteLgpd"/);
    assert.match(html, /id="aceitePoliticas"/);
    assert.match(html, /id="modalTermos"/);

    const semAceite = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login_usuario: "admin", senha: "admin123", aceite_lgpd: false })
    });
    assert.equal(semAceite.status, 400);

    for (const recurso of [
        "/public/css/login.css",
        "/public/js/login.js",
        "/public/img/mecanica.jpeg",
        "/public/css/style.css",
        "/public/js/api.js",
        "/public/js/layout.js"
    ]) {
        const r = await fetch(`${baseUrl}${recurso}`);
        assert.equal(r.status, 200, `Recurso estático falhou: ${recurso}`);
    }

    const resApi = await fetch(`${baseUrl}/api/produtos`);
    assert.equal(resApi.status, 401);
});

test("login inválido retorna 401 e bloqueia na 6ª tentativa com 429", async () => {
    authService.limparFalhas("operador");

    for (let i = 1; i <= 5; i++) {
        const r = await fetch(`${baseUrl}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ login_usuario: "operador", senha: "errada" })
        });
        assert.equal(r.status, 401);
    }

    const bloqueado = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login_usuario: "operador", senha: "errada" })
    });
    assert.equal(bloqueado.status, 429);

    authService.limparFalhas("operador");
});

test("fluxo completo Admin e Operador respeita permissões RN05 e logout", async () => {
    // Login Operador
    const loginOp = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login_usuario: "operador", senha: "operador123" })
    });
    assert.equal(loginOp.status, 200);
    const cookieOp = (loginOp.headers.get("set-cookie") || "").split(";")[0];

    // Operador acessa vendas.html, mas é bloqueado em dashboard.html e cadastro de produto
    const resVendas = await fetch(`${baseUrl}/pages/vendas.html`, { headers: { Cookie: cookieOp } });
    assert.equal(resVendas.status, 200);

    const resDashOp = await fetch(`${baseUrl}/pages/dashboard.html`, { headers: { Cookie: cookieOp } });
    assert.equal(resDashOp.status, 403);

    const resCadProdOp = await fetch(`${baseUrl}/api/produtos`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieOp },
        body: JSON.stringify({ descricao: "Teste", tipo: "FISICO", idCategoria: 1, preco: 10 })
    });
    assert.equal(resCadProdOp.status, 403);

    // Login Administrador
    const loginAdm = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login_usuario: "admin", senha: "admin123" })
    });
    assert.equal(loginAdm.status, 200);
    const cookieAdm = (loginAdm.headers.get("set-cookie") || "").split(";")[0];

    const resMe = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookieAdm } });
    assert.equal(resMe.status, 200);
    const dadosMe = await resMe.json();
    assert.equal(dadosMe.usuario.tipo_perfil, "Administrador");

    const resDashAdm = await fetch(`${baseUrl}/pages/dashboard.html`, { headers: { Cookie: cookieAdm } });
    assert.equal(resDashAdm.status, 200);

    // Logout invalida a sessão
    const resLogout = await fetch(`${baseUrl}/api/auth/logout`, {
        method: "POST",
        headers: { Cookie: cookieAdm }
    });
    assert.equal(resLogout.status, 200);

    const resPosLogout = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookieAdm } });
    assert.equal(resPosLogout.status, 401);
});
