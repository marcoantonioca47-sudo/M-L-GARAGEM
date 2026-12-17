import { neon } from '@neondatabase/serverless';

interface Env { DATABASE_URL: string; ALLOWED_ORIGIN?: string }
const json=(data:unknown,status=200,origin='*')=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET,POST,PATCH,DELETE,OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'}});
export default { async fetch(request:Request,env:Env):Promise<Response>{
 const origin=request.headers.get('Origin')||'';
 const allowed=env.ALLOWED_ORIGIN||'https://marcoantonioca47-sudo.github.io';
 if(origin && origin!==allowed)return json({error:'Origem não autorizada.'},403,allowed);
 const corsOrigin=allowed;
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':corsOrigin,'Access-Control-Allow-Methods':'GET,POST,PATCH,DELETE,OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'86400','Vary':'Origin'}});
 if(!env.DATABASE_URL)return json({error:'Banco de dados não configurado.'},500,corsOrigin);
 try{
  const sql=neon(env.DATABASE_URL);
  const url=new URL(request.url); const segments=url.pathname.split('/').filter(Boolean); const path='/'+segments.join('/');
  const body=async()=>await request.json() as any;
  if(path==='/api/health'&&request.method==='GET'){await sql`SELECT 1`;return json({ok:true,service:'MR GARAGEM API'},200,corsOrigin)}
  if(path==='/api/motos'&&request.method==='GET'){
   const motos=await sql`SELECT m.*,COALESCE(g.total_gastos,0) AS total_gastos,COALESCE(v.valor_venda,0) AS valor_venda,v.data_venda FROM motos m LEFT JOIN (SELECT moto_id,SUM(valor_total) AS total_gastos FROM lancamentos GROUP BY moto_id) g ON g.moto_id=m.id LEFT JOIN vendas v ON v.moto_id=m.id ORDER BY m.created_at DESC`;
   return json({motos},200,corsOrigin);
  }
  if(path==='/api/motos'&&request.method==='POST'){
   const b=await body();const nome=String(b.nome||'').trim();const valor=Number(b.valor_compra??0);const status=b.status||'em_montagem';
   if(!nome||!Number.isFinite(valor)||valor<0||!['em_montagem','pronta'].includes(status))return json({error:'Confira nome, valor e status da moto.'},400,corsOrigin);
   const rows=await sql`INSERT INTO motos(nome,valor_compra,data_compra,status,imagem_url) VALUES(${nome},${valor},${b.data_compra||null},${status},${b.imagem_url||null}) RETURNING *`;
   return json({moto:rows[0]},201,corsOrigin);
  }
  const motoId=segments[0]==='api'&&segments[1]==='motos'&&segments.length===3?segments[2]:null;
  if(motoId){
   const id=motoId;
   if(request.method==='GET'){
    const motos=await sql`SELECT * FROM motos WHERE id=${id} LIMIT 1`;if(!motos.length)return json({error:'Moto não encontrada.'},404,corsOrigin);
    const lancamentos=await sql`SELECT * FROM lancamentos WHERE moto_id=${id} ORDER BY data DESC,created_at DESC`;
    const vendas=await sql`SELECT * FROM vendas WHERE moto_id=${id} LIMIT 1`;
    return json({moto:motos[0],lancamentos,venda:vendas[0]||null},200,corsOrigin);
   }
   if(request.method==='PATCH'){
    const b=await body();const nome=String(b.nome||'').trim();const status=b.status;const valor=Number(b.valor_compra);
    if(!nome||!Number.isFinite(valor)||valor<0||!['em_montagem','pronta','vendida'].includes(status))return json({error:'Confira nome, valor e status da moto.'},400,corsOrigin);
    const rows=await sql`UPDATE motos SET nome=${nome},valor_compra=${valor},status=${status},data_compra=COALESCE(${b.data_compra||null},data_compra),imagem_url=COALESCE(${b.imagem_url||null},imagem_url),updated_at=NOW() WHERE id=${id} RETURNING *`;
    if(!rows.length)return json({error:'Moto não encontrada.'},404,corsOrigin);return json({moto:rows[0]},200,corsOrigin);
   }
   if(request.method==='DELETE'){const rows=await sql`DELETE FROM motos WHERE id=${id} RETURNING id`;if(!rows.length)return json({error:'Moto não encontrada.'},404,corsOrigin);return json({success:true},200,corsOrigin)}
  }
  if(path==='/api/lancamentos'&&request.method==='POST'){
   const b=await body();const descricao=String(b.descricao||'').trim();const quantidade=Number(b.quantidade??1);const unitario=Number(b.valor_unitario??0);const tipo=b.tipo||'outro';
   if(!b.moto_id||!descricao||!['peca','mao_de_obra','pintura','documento','outro'].includes(tipo)||!Number.isFinite(quantidade)||quantidade<=0||!Number.isFinite(unitario)||unitario<0)return json({error:'Confira os dados da peça ou despesa.'},400,corsOrigin);
   const total=quantidade*unitario;
   const rows=await sql`INSERT INTO lancamentos(moto_id,tipo,descricao,quantidade,valor_unitario,valor_total,fornecedor,data) VALUES(${b.moto_id},${tipo},${descricao},${quantidade},${unitario},${total},${b.fornecedor||null},${b.data||new Date().toISOString().slice(0,10)}) RETURNING *`;
   return json({lancamento:rows[0]},201,corsOrigin);
  }
  const lancamentoId=segments[0]==='api'&&segments[1]==='lancamentos'&&segments.length===3?segments[2]:null;
  if(lancamentoId&&request.method==='DELETE'){const rows=await sql`DELETE FROM lancamentos WHERE id=${lancamentoId} RETURNING id`;if(!rows.length)return json({error:'Gasto não encontrado.'},404,corsOrigin);return json({success:true},200,corsOrigin)}
  if(path==='/api/vendas'&&request.method==='POST'){
   const b=await body();const valor=Number(b.valor_venda);if(!b.moto_id||!Number.isFinite(valor)||valor<=0)return json({error:'Informe um valor de venda válido.'},400,corsOrigin);
   const rows=await sql`INSERT INTO vendas(moto_id,valor_venda,data_venda,comprador) VALUES(${b.moto_id},${valor},${b.data_venda||new Date().toISOString().slice(0,10)},${b.comprador||null}) RETURNING *`;
   await sql`UPDATE motos SET status='vendida',updated_at=NOW() WHERE id=${b.moto_id}`;return json({venda:rows[0]},201,corsOrigin);
  }
  return json({error:'Rota não encontrada.'},404,corsOrigin);
 }catch(e){console.error('MR GARAGEM API error',e);return json({error:'Erro ao acessar o banco. Confira os dados e tente novamente.'},500,corsOrigin)}
}};
