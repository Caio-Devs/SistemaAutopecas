// Importa o pool de conexões assíncronas com o MySQL ('autopecas') configurado em database.js
const pool = require("../config/database");

// Classe da camada de persistência (Repository / Model): isola todas as consultas SQL
// das regras de negócio (Service) e do controle HTTP (Controller)
class UsuarioRepository {
  /**
   * Busca os dados completos de um usuário e seu respectivo perfil de acesso.
   * @param {string} loginUsuario - Identificador digitado na tela de login (ex.: 'admin' ou 'operador')
   * @returns {Promise<Object|null>} Objeto com dados do usuário ou null caso não exista
   */
  async buscarPorLogin(loginUsuario) {
    // Consulta relacional que cruza a tabela 'usuarios' (apelido 'u') com 'perfis' (apelido 'p')
    // para obter tanto o hash da senha quanto o nome do perfil ('Administrador' ou 'Operador')
    // em uma única ida ao banco de dados
    const sql = `
      SELECT 
        u.id_usuario,
        u.nome_usuario,
        u.login_usuario,
        u.senha_hash,
        u.ativo,
        p.id_perfil,
        p.tipo_perfil
      FROM usuarios u
      INNER JOIN perfis p ON u.id_perfil = p.id_perfil
      WHERE u.login_usuario = ?
      LIMIT 1
    `;

    // Executa a consulta parametrizada (Prepared Statement) usando o placeholder '?'.
    // O driver mysql2/promise retorna um array [rows, fields]; a desestruturação [rows]
    // extrai apenas os registros encontrados, descartando os metadados das colunas.
    const [rows] = await pool.execute(sql, [loginUsuario]);

    // Retorna o primeiro registro encontrado ou 'null' se o array estiver vazio
    return rows[0] || null;
  }
}

// Exporta uma instância única da classe (padrão Singleton), permitindo importá-la
// e chamar usuarioRepository.buscarPorLogin() diretamente sem usar 'new'
module.exports = new UsuarioRepository();
