import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db, respond } from '../_db';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'DELETE') return respond(res, 405, { error: 'Método não permitido.' });
    const id = String(req.query.id || '');
    if (!id) return respond(res, 400, { error: 'Identificador do lançamento inválido.' });
    const sql = db();
    const rows = await sql`DELETE FROM lancamentos WHERE id=${id} RETURNING id`;
    if (!rows.length) return respond(res, 404, { error: 'Gasto não encontrado.' });
    return respond(res, 200, { success: true });
  } catch (e) {
    console.error('delete lancamento:', e);
    return respond(res, 500, { error: 'Não foi possível excluir o gasto.' });
  }
}