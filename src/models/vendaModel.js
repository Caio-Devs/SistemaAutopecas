// =====================================================================
// Model de vendas (tabelas vendas e item_venda).
// =====================================================================

const { pool } = require("../config/database");

async function inserir(conexao, venda) {
    const [resultado] = await conexao.query(
        `INSERT INTO vendas (data_venda, valor_total, id_cliente, id_usuario)
         VALUES (?, ?, ?, ?)`,
        [venda.dataVenda, venda.valorTotal, venda.idCliente, venda.idUsuario]
    );
    return resultado.insertId;
}

async function inserirItem(conexao, item) {
    await conexao.query(
        `INSERT INTO item_venda (quantidade, preco_unitario, id_venda, id_produto)
         VALUES (?, ?, ?, ?)`,
        [item.quantidade, item.precoUnitario, item.idVenda, item.idProduto]
    );
}

/** WHERE dos filtros de período, cliente e operador (usado pela lista e pelos totais). */
function filtrar({ inicio, fim, idCliente, idUsuario }) {
    const condicoes = [];
    const valores = [];
    if (inicio) { condicoes.push("v.data_venda >= ?"); valores.push(`${inicio} 00:00:00`); }
    if (fim) { condicoes.push("v.data_venda <= ?"); valores.push(`${fim} 23:59:59`); }
    if (idCliente) { condicoes.push("v.id_cliente = ?"); valores.push(idCliente); }
    if (idUsuario) { condicoes.push("v.id_usuario = ?"); valores.push(idUsuario); }
    return { onde: condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "", valores };
}

/** Histórico de vendas, das mais novas para as mais antigas. A lista é só para exibir: os totais vêm de porDia. */
async function listar({ limite = 2000, ...filtros }) {
    const { onde, valores } = filtrar(filtros);

    const [linhas] = await pool.query(
        `SELECT v.id_venda AS idVenda, v.data_venda AS dataVenda, v.valor_total AS valorTotal,
                v.id_cliente AS idCliente, c.nome AS cliente, u.nome_usuario AS operador,
                (SELECT COALESCE(SUM(i.quantidade), 0) FROM item_venda i WHERE i.id_venda = v.id_venda) AS itens
           FROM vendas v
           JOIN usuarios u ON u.id_usuario = v.id_usuario
           LEFT JOIN clientes c ON c.id_cliente = v.id_cliente
           ${onde}
          ORDER BY v.data_venda DESC, v.id_venda DESC
          LIMIT ?`,
        [...valores, limite]
    );
    return linhas;
}

/** Quantidade e faturamento por dia, somados no banco (sem limite de linhas). Dia no fuso do banco, o mesmo dos filtros. */
async function porDia(filtros) {
    const { onde, valores } = filtrar(filtros);
    const [linhas] = await pool.query(
        `SELECT DATE_FORMAT(v.data_venda, '%Y-%m-%d') AS dia, COUNT(*) AS vendas, SUM(v.valor_total) AS faturamento
           FROM vendas v
           ${onde}
          GROUP BY dia
          ORDER BY dia`,
        valores
    );
    return linhas.map((l) => ({ dia: l.dia, vendas: Number(l.vendas), faturamento: Number(l.faturamento) }));
}

async function buscarPorId(idVenda) {
    const [linhas] = await pool.query(
        `SELECT v.id_venda AS idVenda, v.data_venda AS dataVenda, v.valor_total AS valorTotal,
                v.id_cliente AS idCliente, v.id_usuario AS idUsuario,
                c.nome AS cliente, u.nome_usuario AS operador
           FROM vendas v
           JOIN usuarios u ON u.id_usuario = v.id_usuario
           LEFT JOIN clientes c ON c.id_cliente = v.id_cliente
          WHERE v.id_venda = ?`,
        [idVenda]
    );
    return linhas[0] || null;
}

/** Itens com o preço da época da venda (RN06). O nome do produto vem da árvore. */
async function itens(idVenda) {
    const [linhas] = await pool.query(
        `SELECT id_produto AS idProduto, quantidade, preco_unitario AS precoUnitario
           FROM item_venda WHERE id_venda = ? ORDER BY id_itemvenda`,
        [idVenda]
    );
    return linhas;
}

/** Quantidade e valor de vendas a partir de uma data (para os cartões). */
async function totaisDesde(dataHora, idUsuario) {
    const [linhas] = await pool.query(
        `SELECT COUNT(*) AS vendas, COALESCE(SUM(valor_total), 0) AS faturamento
           FROM vendas WHERE data_venda >= ?${idUsuario ? " AND id_usuario = ?" : ""}`,
        idUsuario ? [dataHora, idUsuario] : [dataHora]
    );
    return linhas[0];
}

/** Faturamento e quantidade vendida por produto no período (base da curva ABC). */
async function totaisPorProduto({ inicio, fim }) {
    const condicoes = [];
    const valores = [];
    if (inicio) { condicoes.push("v.data_venda >= ?"); valores.push(`${inicio} 00:00:00`); }
    if (fim) { condicoes.push("v.data_venda <= ?"); valores.push(`${fim} 23:59:59`); }
    const onde = condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "";

    const [linhas] = await pool.query(
        `SELECT i.id_produto AS idProduto,
                SUM(i.quantidade) AS quantidade,
                SUM(i.quantidade * i.preco_unitario) AS faturamento
           FROM item_venda i
           JOIN vendas v ON v.id_venda = i.id_venda
           ${onde}
          GROUP BY i.id_produto`,
        valores
    );
    return linhas;
}

/**
 * Unidades vendidas por produto em três faixas de 30 dias (RF32):
 * faixa 0 = últimos 30 dias, 1 = 31 a 60 dias atrás, 2 = 61 a 90 dias atrás.
 */
async function quantidadesUltimos90Dias() {
    const [linhas] = await pool.query(
        `SELECT i.id_produto AS idProduto,
                FLOOR(DATEDIFF(CURDATE(), DATE(v.data_venda)) / 30) AS faixa,
                SUM(i.quantidade) AS quantidade
           FROM item_venda i
           JOIN vendas v ON v.id_venda = i.id_venda
          WHERE v.data_venda >= CURDATE() - INTERVAL 89 DAY
          GROUP BY i.id_produto, faixa`
    );
    return linhas;
}

/** Há quantos dias foi a primeira venda de cada produto (HU35: precisa de 3 meses de histórico). */
async function diasDesdePrimeiraVenda() {
    const [linhas] = await pool.query(
        `SELECT i.id_produto AS idProduto, DATEDIFF(CURDATE(), DATE(MIN(v.data_venda))) AS dias
           FROM item_venda i
           JOIN vendas v ON v.id_venda = i.id_venda
          GROUP BY i.id_produto`
    );
    return linhas;
}

module.exports = { porDia, quantidadesUltimos90Dias, diasDesdePrimeiraVenda, inserir, inserirItem, listar, buscarPorId, itens, totaisDesde, totaisPorProduto };
