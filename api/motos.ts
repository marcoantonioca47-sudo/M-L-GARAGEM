import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db, respond } from './_db';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const sql = db();
    if (req.method === 'GET') {
      const motos = await sql`SELECT m.*,
        COALESCE(g.total_gastos, 0) AS total_gastos,
        COALESCE(v.valor_venda, 0) AS valor_venda,
        v.data_venda
        FROM motos m
        LEFT JOIN (SELECT moto_id, SUM(valor_total) AS total_gastos FROM lancamentos GROUP BY moto_id) g ON g.moto_id=m.id
        LEFT JOIN vendas v ON v.moto_id=m.id
        ORDER BY m.created_at DESC`;
      return respond(res, 200, { motos });
    }
    if (req.method === 'POST') {
      const b = req.body || {};
      const nome = String(b.nome || '').trim();
      const valor = Number(b.valor_compra ?? 0);
      const status = b.status || 'em_montagem';
      if (!nome) return respond(res, 400, { error: 'Informe o nome da moto.' });
      if (!Number.isFinite(valor) || valor < 0) return respond(res, 400, { error: 'Valor de compra inválido.' });
      if (!['em_montagem', 'pronta'].includes(status)) return respond(res, 400, { error: 'Status inválido.' });
      const rows = await sql`INSERT INTO motos (nome, marca, modelo, ano, valor_compra, data_compra, status, observacoes, imagem_url)
        VALUES (${nome}, ${b.marca || null}, ${b.modelo || null}, ${b.ano ? Number(b.ano) : null}, ${valor}, ${b.data_compra || null}, ${status}, ${b.observacoes || null}, ${b.imagem_url || null}) RETURNING *`;
      return respond(res, 201, { moto: rows[0] });
    }
    return respond(res, 405, { error: 'Método não permitido.' });
  } catch (e: any) {
    console.error('motos API:', e);
    return respond(res, 500, { error: 'Não foi possível acessar as motos. Confira a conexão com o banco.' });
  }
}