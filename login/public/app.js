const path = require("path");
const express = require("express");
const session = require("express-session");
require("dotenv").config();

const authRoutes = require("./src/routes/authRoutes");

const app = express();

// Parse de JSON e formulários
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configuração segura de sessão (cookies protegidos contra XSS via httpOnly)
app.use(
  session({
    name: "carwear.sid",
    secret: process.env.SESSION_SECRET || "carwear_chave_secreta_sessao_2026",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production", // true quando rodar sob HTTPS/TLS
      maxAge: 8 * 60 * 60 * 1000, // 8 horas de turno
    },
  }),
);

// Arquivos estáticos (CSS, JS e /img/mecanica.jpeg)
app.use(express.static(path.join(__dirname, "public")));

// Rotas da API de Autenticação
app.use("/api/auth", authRoutes);

// Rota raiz redireciona para a tela de login
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "src", "views", "login.html"));
});

app.get("/login", (req, res) => {
  res.sendFile(path.join(__dirname, "src", "views", "login.html"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor CarWear rodando em http://localhost:${PORT}`);
});
