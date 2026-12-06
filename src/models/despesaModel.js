const { pool } = require("../config/database");
const { preparar } = require("./categoriaModel");
// Só as categorias ativas aparecem e podem ser usadas em despesas novas.
async function categorias() {
 await preparar();
 const [rows] = await pool.execute("SELECT id_categoria_despesa AS id, nome FROM categorias_despesa WHERE ativo = 1 ORDER BY nome");
 return rows;
}
async function listar(f) {
 const where=[], args=[];
 if(f.inicio){where.push("d.data_despesa >= ?");args.push(f.inicio);}
 if(f.fim){where.push("d.data_despesa <= ?");args.push(f.fim);}
 if(f.categoria){where.push("d.id_categoria_despesa = ?");args.push(f.categoria);}
 if(f.busca){where.push("(LOCATE(?, d.descricao)>0 OR CAST(d.id_despesa AS CHAR)=?)");args.push(f.busca,f.busca.replace(/^D0*/i,""));}
 const [rows]=await pool.execute("SELECT d.id_despesa AS id, d.id_categoria_despesa AS idCategoria, d.descricao, d.valor, DATE_FORMAT(d.data_despesa,'%Y-%m-%d') AS data, c.nome AS categoria, u.nome_usuario AS responsavel FROM despesas d JOIN categorias_despesa c ON c.id_categoria_despesa=d.id_categoria_despesa JOIN usuarios u ON u.id_usuario=d.id_usuario "+(where.length?"WHERE "+where.join(" AND "):"")+" ORDER BY d.data_despesa DESC,d.id_despesa DESC",args);
 return rows;
}
// Despesas dos últimos 12 meses mais os 90 dias antes deles (base do RF24), da mais antiga para a mais nova.
async function ultimos12Meses() {
 const [rows]=await pool.execute("SELECT d.id_despesa AS id, d.id_categoria_despesa AS idCategoria, c.nome AS categoria, d.descricao, d.valor, DATE_FORMAT(d.data_despesa,'%Y-%m-%d') AS data FROM despesas d JOIN categorias_despesa c ON c.id_categoria_despesa=d.id_categoria_despesa WHERE d.data_despesa >= CURDATE() - INTERVAL 12 MONTH - INTERVAL 90 DAY ORDER BY d.data_despesa, d.id_despesa");
 return rows;
}
async function inserir(d,usuario){
 await preparar();
 const [r]=await pool.execute("INSERT INTO despesas (id_categoria_despesa,valor,data_despesa,descricao,id_usuario) SELECT id_categoria_despesa,?,?,?,? FROM categorias_despesa WHERE id_categoria_despesa=? AND ativo=1",[d.valor,d.data,d.descricao,usuario,d.categoria]);
 return r.affectedRows===1?r.insertId:null;
}
// Edição (RF23): devolve "ok", ou o que não foi encontrado ("despesa" ou "categoria").
async function atualizar(id,d){
 await preparar();
 const [despesa]=await pool.execute("SELECT id_despesa FROM despesas WHERE id_despesa=?",[id]);
 if(!despesa.length) return "despesa";
 const [categoria]=await pool.execute("SELECT id_categoria_despesa FROM categorias_despesa WHERE id_categoria_despesa=? AND ativo=1",[d.categoria]);
 if(!categoria.length) return "categoria";
 await pool.execute("UPDATE despesas SET id_categoria_despesa=?, valor=?, data_despesa=?, descricao=? WHERE id_despesa=?",[d.categoria,d.valor,d.data,d.descricao,id]);
 return "ok";
}
module.exports={ultimos12Meses,categorias,listar,inserir,atualizar};
