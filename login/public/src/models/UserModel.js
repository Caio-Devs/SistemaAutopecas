// Importa o módulo nativo 'path' do Node.js para manipular caminhos de arquivos
// de forma segura entre diferentes sistemas operacionais (Windows usa '\', Linux/Mac usam '/')
const path = require("path");

// Define a classe Controladora responsável por receber requisições e entregar respostas
class AuthController {
  // Método estático (pode ser chamado direto pela classe: AuthController.exibirLogin)
  // sem precisar instanciar com 'new AuthController()'
  static exibirLogin(req, res) {
    // Monta o caminho absoluto até 'src/views/login.html' subindo um nível ('..')
    // a partir da pasta atual (__dirname) e envia o arquivo HTML puro ao navegador
    res.sendFile(path.join(__dirname, "..", "views", "login.html"));
  }
}

// Esqueleto inicial (placeholder) da camada Model antes da integração com o MySQL
class UserModel {
  // Aqui entrarão as consultas ao banco de dados futuramente
}

// Exporta UserModel...
module.exports = UserModel;

// ...mas esta linha sobrescreve imediatamente a exportação anterior!
// Na prática, apenas AuthController é exportado por este arquivo.
module.exports = AuthController;
