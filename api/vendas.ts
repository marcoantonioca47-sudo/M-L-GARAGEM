import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db, respond } from './_db';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    if (req.method !== 'POST') return respond(res, 405, { error: 'Método não permitido.' });
    const b = req.body || {};
    const valor = Number(b.valor_venda);
    if (!b.moto_id || !Number.isFinite(valor) || valor <= 0) return respond(res, 400, { error: 'Informe a moto e um valor de venda válido.' });
    const sql = db();
    const rows = await sql`INSERT INTO vendas (moto_id, valor_venda, data_venda, comprador, observacoes)
      VALUES (${b.moto_id}, ${valor}, ${b.data_venda || new Date().toISOString().slice(0,10)}, ${b.comprador || null}, ${b.observacoes || null}) RETURNING *`;
    await sql`UPDATE motos SET status='vendida', updated_at=NOW() WHERE id=${b.moto_id}`;
    return respond(res, 201, { venda: rows[0] });
  } catch (e: any) {
    console.error('vendas API:', e);
    return respond(res, 500, { error: 'Não foi possível registrar a venda. Verifique se ela já foi cadastrada.' });
  }
}