import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db, respond } from '../_db';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const sql = db();
    const id = String(req.query.id || '');
    if (!id) return respond(res, 400, { error: 'Identificador da moto inválido.' });
    if (req.method === 'GET') {
      const motos = await sql`SELECT * FROM motos WHERE id = ${id} LIMIT 1`;
      if (!motos.length) return respond(res, 404, { error: 'Moto não encontrada.' });
      const lancamentos = await sql`SELECT * FROM lancamentos WHERE moto_id = ${id} ORDER BY data DESC, created_at DESC`;
      const vendas = await sql`SELECT * FROM vendas WHERE moto_id = ${id} LIMIT 1`;
      return respond(res, 200, { moto: motos[0], lancamentos, venda: vendas[0] || null });
    }
    if (req.method === 'PATCH') {
      const b = req.body || {};
      const nome = String(b.nome || '').trim();
      const status = b.status;
      const valor = Number(b.valor_compra);
      if (!nome) return respond(res, 400, { error: 'Informe o nome da moto.' });
      if (!['em_montagem', 'pronta', 'vendida'].includes(status)) return respond(res, 400, { error: 'Status inválido.' });
      if (!Number.isFinite(valor) || valor < 0) return respond(res, 400, { error: 'Valor de compra inválido.' });
      const rows = await sql`UPDATE motos SET nome=${nome}, valor_compra=${valor}, status=${status},
        marca=${b.marca || null}, modelo=${b.modelo || null}, ano=${b.ano ? Number(b.ano) : null},
        data_compra=COALESCE(${b.data_compra || null}, data_compra), observacoes=${b.observacoes || null}, imagem_url=COALESCE(${b.imagem_url || null}, imagem_url), updated_at=NOW()
        WHERE id=${id} RETURNING *`;
      if (!rows.length) return respond(res, 404, { error: 'Moto não encontrada.' });
      return respond(res, 200, { moto: rows[0] });
    }
    if (req.method === 'DELETE') {
      const rows = await sql`DELETE FROM motos WHERE id=${id} RETURNING id`;
      if (!rows.length) return respond(res, 404, { error: 'Moto não encontrada.' });
      return respond(res, 200, { success: true });
    }
    return respond(res, 405, { error: 'Método não permitido.' });
  } catch (e: any) {
    console.error('moto detail API:', e);
    return respond(res, 500, { error: 'Não foi possível concluir a operação da moto.' });
  }
}