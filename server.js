// =====================================================================
// CarWear - servidor (Node.js + Express, padrão MVC)
// Fluxo dos dados: Banco de dados (MySQL) → Árvore AVL → Sistema
// =====================================================================

require("dotenv").config({ quiet: true });

const fs = require("fs");
const path = require("path");
const express = require("express");
const session = require("express-session");
const authRoutes = require("./src/routes/authRoutes");
const rotasApi = require("./src/routes/api");
const { verificarAutenticacao } = require("./src/middlewares/authMiddleware");
const { tratarErros } = require("./src/middlewares/tratarErros");
const arvoreProdutos = require("./src/services/arvoreProdutos");

const app = express();
const PORTA = Number(process.env.PORT) || 3000;
const PAGINAS_OPERADOR = new Set(["vendas.html", "produtos.html", "estoque.html", "clientes.html"]);

app.disable("x-powered-by");
if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

// Sessão autenticada (cookie httpOnly contra XSS)
app.use(
    session({
        name: "carwear.sid",
        secret: process.env.SESSION_SECRET || "carwear_chave_secreta_sessao_2026",
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            maxAge: 8 * 60 * 60 * 1000 // 8 horas de turno
        }
    })
);

// Arquivos estáticos públicos: CSS, JS e imagens (src/public)
app.use("/public", express.static(path.join(__dirname, "src", "public")));

// API de autenticação e API principal em JSON
app.use("/api/auth", authRoutes);
app.use("/api", rotasApi);

// Tela pública de login (redireciona para o sistema se já houver sessão ativa)
function enviarTelaLogin(req, res) {
    if (req.session && req.session.usuario) {
        return res.redirect("/");
    }
    return res.sendFile(path.join(__dirname, "src", "views", "login.html"));
}

app.get("/login", enviarTelaLogin);
app.get("/login.html", enviarTelaLogin);

// Tela principal do sistema (exige sessão autenticada)
function enviarTelaPrincipal(req, res) {
    return res.sendFile(path.join(__dirname, "src", "views", "index.html"));
}

app.get("/", verificarAutenticacao, enviarTelaPrincipal);
app.get("/index.html", verificarAutenticacao, enviarTelaPrincipal);

// Fragmentos das páginas internas (exigem sessão e respeitam o perfil do usuário - HU30)
app.get("/pages/:pagina", verificarAutenticacao, (req, res) => {
    const nomeArquivo = path.basename(req.params.pagina);
    if (!/^[a-z0-9_-]+\.html$/i.test(nomeArquivo)) {
        return res.status(404).send("Página não encontrada.");
    }

    const perfil = req.usuario.tipo_perfil || req.usuario.tipoPerfil;
    if (perfil !== "Administrador" && !PAGINAS_OPERADOR.has(nomeArquivo)) {
        return res.status(403).send("Acesso não permitido para este perfil.");
    }

    const caminhoPagina = path.join(__dirname, "src", "views", "pages", nomeArquivo);
    if (!fs.existsSync(caminhoPagina)) {
        return res.status(404).send("Página não encontrada.");
    }

    return res.sendFile(caminhoPagina);
});

app.use(tratarErros);

if (require.main === module) {
    const servidor = app.listen(PORTA, async () => {
        console.log(`CarWear rodando em http://localhost:${PORTA}`);

        // Monta a Árvore AVL a partir do banco. Se o banco estiver fora do ar,
        // as telas continuam abrindo e a carga é tentada de novo na próxima chamada da API.
        try {
            const info = await arvoreProdutos.carregarDoBanco();
            console.log(`Árvore AVL carregada: ${info.produtos} produtos, altura ${info.altura} ` +
                `(máxima teórica ${info.alturaMaximaTeorica}), em ${info.tempoCargaMs.toFixed(2)} ms.`);
            console.log(arvoreProdutos.arvore.desenhar(4));
        } catch (erro) {
            arvoreProdutos.estado.ultimoErro = erro.message;
            console.error(`Não foi possível carregar a Árvore AVL do banco: ${erro.message}`);
        }
    });

    servidor.on("error", (erro) => {
        if (erro.code === "EADDRINUSE") {
            console.error(`A porta ${PORTA} já está em uso por outro processo Node. Feche o terminal anterior ou encerre o processo antes de iniciar novamente.`);
            process.exit(1);
        }
        throw erro;
    });
}

module.exports = app;
