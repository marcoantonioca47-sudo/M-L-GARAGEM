import type { VercelRequest, VercelResponse } from '@vercel/node';
import { db, respond } from './_db';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const sql = db();
    if (req.method === 'POST') {
      const b = req.body || {};
      const descricao = String(b.descricao || '').trim();
      const quantidade = Number(b.quantidade ?? 1);
      const unitario = Number(b.valor_unitario ?? 0);
      const tipo = b.tipo || 'outro';
      if (!b.moto_id || !descricao) return respond(res, 400, { error: 'Informe a moto e a descrição.' });
      if (!['peca', 'mao_de_obra', 'pintura', 'documento', 'outro'].includes(tipo)) return respond(res, 400, { error: 'Tipo de gasto inválido.' });
      if (!Number.isFinite(quantidade) || quantidade <= 0 || !Number.isFinite(unitario) || unitario < 0) return respond(res, 400, { error: 'Quantidade ou valor inválido.' });
      const total = quantidade * unitario;
      const rows = await sql`INSERT INTO lancamentos (moto_id, tipo, descricao, quantidade, valor_unitario, valor_total, categoria, fornecedor, data, observacoes)
        VALUES (${b.moto_id}, ${tipo}, ${descricao}, ${quantidade}, ${unitario}, ${total}, ${b.categoria || null}, ${b.fornecedor || null}, ${b.data || new Date().toISOString().slice(0,10)}, ${b.observacoes || null}) RETURNING *`;
      return respond(res, 201, { lancamento: rows[0] });
    }
    return respond(res, 405, { error: 'Método não permitido.' });
  } catch (e: any) {
    console.error('lancamentos API:', e);
    return respond(res, 500, { error: 'Não foi possível salvar o gasto.' });
  }
}