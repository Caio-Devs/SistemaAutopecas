
// ======================================================
// GESTOR ÃGIL - TEORIA DA COMPUTAÃ‡ÃƒO
// LÃ³gica MatemÃ¡tica e Tabelas-Verdade
// ======================================================

// ConjunÃ§Ã£o (E)
function conjuncao(p, q) {
    return p && q;
}

// DisjunÃ§Ã£o (OU)
function disjuncao(p, q) {
    return p || q;
}

// NegaÃ§Ã£o (NÃƒO)
function negacao(p) {
    return !p;
}

// ImplicaÃ§Ã£o (SE... ENTÃƒO)
function implicacao(p, q) {
    return !p || q;
}

// EquivalÃªncia lÃ³gica
function equivalencia(p, q) {
    return p === q;
}

// RepresentaÃ§Ã£o de verdadeiro e falso
function representar(valor) {
    return valor ? "V" : "F";
}

// ======================================================
// TABELA-VERDADE 01
// AutenticaÃ§Ã£o e autorizaÃ§Ã£o
// ExpressÃ£o: A âˆ§ P
// ======================================================

function tabelaVerdadeAcesso() {

    const valores = [true, false];
    const tabela = [];

    for (const A of valores) {
        for (const P of valores) {

            const resultado = conjuncao(A, P);

            tabela.push({
                A: representar(A),
                P: representar(P),
                "A âˆ§ P": representar(resultado),
                Resultado: resultado
                    ? "Permitido"
                    : "Negado"
            });
        }
    }

    return tabela;
}

// ======================================================
// TABELA-VERDADE 02
// ValidaÃ§Ã£o de itens e estoque
// ExpressÃ£o: I âˆ§ Q âˆ§ E
// ======================================================

function tabelaVerdadeVenda() {

    const valores = [true, false];
    const tabela = [];

    for (const I of valores) {
        for (const Q of valores) {
            for (const E of valores) {

                const resultado = I && Q && E;

                tabela.push({
                    I: representar(I),
                    Q: representar(Q),
                    E: representar(E),
                    "I âˆ§ Q âˆ§ E": representar(resultado),
                    Resultado: resultado
                        ? "Aprovada"
                        : "Rejeitada"
                });
            }
        }
    }

    return tabela;
}

// ======================================================
// ExibiÃ§Ã£o das tabelas no terminal
// ======================================================

function exibirTabelasVerdade() {

    console.log("\n====================================");
    console.log("TABELA 01 - CONTROLE DE ACESSO");
    console.log("====================================");

    console.table(tabelaVerdadeAcesso());

    console.log("\n====================================");
    console.log("TABELA 02 - ITENS E ESTOQUE");
    console.log("====================================");

    console.table(tabelaVerdadeVenda());
}

// ExecuÃ§Ã£o direta do arquivo
if (require.main === module) {
    exibirTabelasVerdade();
}

// ======================================================
// ExportaÃ§Ã£o das funÃ§Ãµes
// ======================================================

module.exports = {
    conjuncao,
    disjuncao,
    negacao,
    implicacao,
    equivalencia,
    tabelaVerdadeAcesso,
    tabelaVerdadeVenda,
    exibirTabelasVerdade
};

