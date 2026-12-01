const { pool } = require("../config/database");
async function categorias() {
 const [rows] = await pool.execute("SELECT id_categoria_despesa AS id, nome FROM categorias_despesa ORDER BY nome");
 return rows;
}
async function listar(f) {
 const where=[], args=[];
 if(f.inicio){where.push("d.data_despesa >= ?");args.push(f.inicio);}
 if(f.fim){where.push("d.data_despesa <= ?");args.push(f.fim);}
 if(f.categoria){where.push("d.id_categoria_despesa = ?");args.push(f.categoria);}
 if(f.busca){where.push("(LOCATE(?, d.descricao)>0 OR CAST(d.id_despesa AS CHAR)=?)");args.push(f.busca,f.busca.replace(/^D0*/i,""));}
 const [rows]=await pool.execute("SELECT d.id_despesa AS id, d.descricao, d.valor, DATE_FORMAT(d.data_despesa,'%Y-%m-%d') AS data, c.nome AS categoria, u.nome_usuario AS responsavel FROM despesas d JOIN categorias_despesa c ON c.id_categoria_despesa=d.id_categoria_despesa JOIN usuarios u ON u.id_usuario=d.id_usuario "+(where.length?"WHERE "+where.join(" AND "):"")+" ORDER BY d.data_despesa DESC,d.id_despesa DESC",args);
 return rows;
}
async function inserir(d,usuario){
 const [r]=await pool.execute("INSERT INTO despesas (id_categoria_despesa,valor,data_despesa,descricao,id_usuario) SELECT id_categoria_despesa,?,?,?,? FROM categorias_despesa WHERE id_categoria_despesa=?",[d.valor,d.data,d.descricao,usuario,d.categoria]);
 return r.affectedRows===1?r.insertId:null;
}
module.exports={categorias,listar,inserir};
