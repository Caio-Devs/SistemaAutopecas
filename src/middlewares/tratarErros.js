// Transforma erros em respostas JSON. Validações conhecidas mostram mensagens
// úteis sem expor detalhes do banco nem dados sensíveis (RNF05).
const { ErroNegocio } = require("../utils/erros");

function tratarErros(erro, req, res, next) {
    if (erro instanceof ErroNegocio) {
        return res.status(erro.status).json({ erro: erro.message });
    }
    if (erro.type === "entity.parse.failed") {
        return res.status(400).json({ erro: "Dados enviados em formato inválido." });
    }
    // Serviços como controleService sinalizam erros esperados com status/statusCode=400.
    // Antes eles eram convertidos em HTTP 500, inclusive "Senha atual incorreta".
    const status = Number(erro.statusCode || erro.status);
    if (Number.isInteger(status) && status >= 400 && status < 500) {
        return res.status(status).json({ erro: erro.message });
    }
    console.error("[erro]", req.method, req.originalUrl, erro);
    return res.status(500).json({ erro: "Erro interno no servidor. Tente novamente." });
}

module.exports = { tratarErros };
