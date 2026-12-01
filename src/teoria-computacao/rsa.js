
// ======================================================
// GESTOR ÃGIL - TEORIA DA COMPUTAÃ‡ÃƒO
// Algoritmo RSA - DemonstraÃ§Ã£o acadÃªmica
// ======================================================

const {
    ehPrimo,
    mdc,
    totienteEuler,
    inversoModular,
    potenciaModular
} = require("./teoriaNumeros");

// ======================================================
// GeraÃ§Ã£o das chaves RSA
// ======================================================

function gerarChavesRSA(p, q, e) {

    p = BigInt(p);
    q = BigInt(q);
    e = BigInt(e);

    // Validar nÃºmeros primos

    if (!ehPrimo(p) || !ehPrimo(q)) {
        throw new Error(
            "P e Q devem ser nÃºmeros primos."
        );
    }

    if (p === q) {
        throw new Error(
            "Os nÃºmeros primos devem ser distintos."
        );
    }

    // Calcular n = p * q

    const n = p * q;

    // Calcular o totiente de Euler

    const phi = totienteEuler(p, q);

    // Validar o expoente pÃºblico

    if (e <= 1n || e >= phi) {
        throw new Error(
            "O expoente pÃºblico deve estar entre 1 e phi."
        );
    }

    // Verificar se MDC(e, phi) = 1

    if (mdc(e, phi) !== 1n) {
        throw new Error(
            "O expoente pÃºblico e phi devem ser coprimos."
        );
    }

    // Calcular o expoente privado

    const d = inversoModular(e, phi);

    return {
        p,
        q,
        n,
        phi,
        e,
        d,

        chavePublica: {
            n,
            e
        },

        chavePrivada: {
            n,
            d
        }
    };
}

// ======================================================
// Criptografia RSA
// FÃ³rmula: C = m^e mod n
// ======================================================

function criptografarRSA(mensagem, chavePublica) {

    const m = BigInt(mensagem);

    const n = BigInt(chavePublica.n);
    const e = BigInt(chavePublica.e);

    if (n <= 1n || e <= 0n) {
        throw new Error("Chave pÃºblica invÃ¡lida.");
    }

    if (m < 0n || m >= n) {
        throw new Error(
            "A mensagem deve ser maior ou igual a zero e menor que n."
        );
    }

    return potenciaModular(m, e, n);
}

// ======================================================
// Descriptografia RSA
// FÃ³rmula: m = C^d mod n
// ======================================================

function descriptografarRSA(
    mensagemCifrada,
    chavePrivada
) {

    const c = BigInt(mensagemCifrada);

    const n = BigInt(chavePrivada.n);
    const d = BigInt(chavePrivada.d);

    if (n <= 1n || d <= 0n) {
        throw new Error("Chave privada invÃ¡lida.");
    }

    if (c < 0n || c >= n) {
        throw new Error(
            "Mensagem cifrada invÃ¡lida."
        );
    }

    return potenciaModular(c, d, n);
}

// ======================================================
// DemonstraÃ§Ã£o conforme o relatÃ³rio acadÃªmico
// ======================================================

function demonstrarRSA() {

    // Valores apresentados no relatÃ³rio

    const p = 5n;
    const q = 11n;
    const e = 3n;

    // Identificador fictÃ­cio de pedido

    const mensagemOriginal = 7n;

    // Gerar chaves

    const chaves = gerarChavesRSA(p, q, e);

    // Criptografar mensagem

    const mensagemCifrada = criptografarRSA(
        mensagemOriginal,
        chaves.chavePublica
    );

    // Descriptografar mensagem

    const mensagemRecuperada = descriptografarRSA(
        mensagemCifrada,
        chaves.chavePrivada
    );

    // Verificar integridade da demonstraÃ§Ã£o

    const sucesso =
        mensagemOriginal === mensagemRecuperada;

    return {
        chaves,
        mensagemOriginal,
        mensagemCifrada,
        mensagemRecuperada,
        sucesso
    };
}

// ======================================================
// ExportaÃ§Ã£o das funÃ§Ãµes
// ======================================================

module.exports = {
    gerarChavesRSA,
    criptografarRSA,
    descriptografarRSA,
    demonstrarRSA
};

