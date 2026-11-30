const mysql = require("mysql2/promise");
require("dotenv").config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "autopecas",
  charset: "utf8mb4",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Testa a conexão imediatamente ao subir o servidor
(async () => {
  try {
    const conexao = await pool.getConnection();
    console.log(
      `✅ MySQL conectado com sucesso ao banco "${process.env.DB_NAME || "autopecas"}"!`,
    );
    conexao.release();
  } catch (erro) {
    console.error(
      "❌ Falha ao conectar no MySQL:",
      erro.code,
      "-",
      erro.message,
    );
  }
})();

module.exports = pool;
