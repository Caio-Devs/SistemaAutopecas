const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { tratarErros } = require("../src/middlewares/tratarErros");

function resposta() {
    return {
        codigo: null, corpo: null,
        status(valor) { this.codigo = valor; return this; },
        json(valor) { this.corpo = valor; return this; }
    };
}

test("Senha atual incorreta é erro de validação HTTP 400, não erro interno 500", () => {
    const e = Object.assign(new Error("Senha atual incorreta."), { statusCode: 400 });
    const res = resposta();
    tratarErros(e, { method: "POST", originalUrl: "/api/auth/senha" }, res, () => {});
    assert.equal(res.codigo, 400);
    assert.deepEqual(res.corpo, { erro: "Senha atual incorreta." });
});

test("Senha inválida retorna a mensagem de validação HTTP 400", () => {
    const e = Object.assign(new Error("Escolha uma senha diferente com pelo menos 8 caracteres."), { status: 400 });
    const res = resposta();
    tratarErros(e, { method: "POST", originalUrl: "/api/auth/senha" }, res, () => {});
    assert.equal(res.codigo, 400);
    assert.match(res.corpo.erro, /pelo menos 8 caracteres/);
});

test("Erros internos continuam sem revelar informações sensíveis", () => {
    const old = console.error;
    console.error = () => {};
    try {
        const res = resposta();
        tratarErros(new Error("senha_hash=segredo-de-teste"), { method: "POST", originalUrl: "/api/auth/senha" }, res, () => {});
        assert.equal(res.codigo, 500);
        assert.doesNotMatch(res.corpo.erro, /segredo-de-teste/);
    } finally { console.error = old; }
});

// Executa o serviço com conexão simulada: nunca toca no banco compartilhado.
function servicoSimulado() {
    const estado = { senha: "senha-inicial-123", temporaria: 1, atualizacoes: 0, transacoes: 0 };
    const banco = {
        pool: { query: async () => [[{ encontrado: 1 }]] },
        garantirColuna: async () => {},
        emTransacao: async executar => {
            estado.transacoes++;
            return executar({
                execute: async (sql, valores) => {
                    if (sql.startsWith("SELECT senha_hash")) {
                        return [[{ senha_hash: "hash:" + estado.senha }]];
                    }
                    if (sql.startsWith("UPDATE usuarios SET senha_hash")) {
                        estado.senha = String(valores[0]).slice(5);
                        estado.atualizacoes++;
                        return [{ affectedRows: 1 }];
                    }
                    if (sql.startsWith("INSERT INTO controles_acesso")) {
                        estado.temporaria = 0;
                        return [{ affectedRows: 1 }];
                    }
                    throw new Error("SQL inesperado no teste: " + sql);
                }
            });
        }
    };
    const bcrypt = {
        compare: async (texto, hash) => hash === "hash:" + texto,
        hash: async texto => "hash:" + texto
    };
    const modulo = { exports: {} };
    const codigo = fs.readFileSync(path.join(__dirname, "../src/services/controleService.js"), "utf8");
    vm.runInNewContext(codigo, {
        module: modulo, Buffer,
        require: nome => nome === "bcryptjs" ? bcrypt
            : nome === "../config/database" ? banco
            : nome === "../middlewares/permissoes" ? { acoesOperador: [] }
            : require(nome)
    }, { filename: "controleService.js" });
    return { trocar: modulo.exports.trocar, estado };
}

test("Primeiro acesso: senha válida muda o hash e desativa a senha temporária", async () => {
    const { trocar, estado } = servicoSimulado();
    assert.equal((await trocar(2, "senha-inicial-123", "nova-senha-segura")).ok, true);
    assert.equal(estado.senha, "nova-senha-segura");
    assert.equal(estado.temporaria, 0);
    assert.equal(estado.atualizacoes, 1);
    assert.equal(estado.transacoes, 1);
});

test("Senha atual incorreta não altera o banco", async () => {
    const { trocar, estado } = servicoSimulado();
    await assert.rejects(() => trocar(2, "incorreta", "nova-senha-segura"), e => e.status === 400);
    assert.equal(estado.senha, "senha-inicial-123");
    assert.equal(estado.temporaria, 1);
    assert.equal(estado.atualizacoes, 0);
});

test("Senha curta ou repetida não abre transação nem altera dados", async () => {
    const { trocar, estado } = servicoSimulado();
    await assert.rejects(() => trocar(2, "senha-inicial-123", "1234567"), e => e.status === 400);
    await assert.rejects(() => trocar(2, "senha-inicial-123", "senha-inicial-123"), e => e.status === 400);
    assert.equal(estado.transacoes, 0);
    assert.equal(estado.atualizacoes, 0);
});
