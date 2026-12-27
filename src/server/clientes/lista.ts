import { sql } from "drizzle-orm";
import type { Db } from "../db/tipos";
import { linhas } from "../db/migrar";

export type LinhaCliente = { id: string; nome: string; telefone: string; visitas: number; ultima: string | null; gasto: number; proximo: string | null };

export async function listarClientes(db: Db, barbeariaId: string, busca = "", limite = 200): Promise<LinhaCliente[]> {
  const q = `%${busca.trim().toLowerCase()}%`;
  const dig = busca.replace(/\D/g, "");
  const r = await db.execute(sql`
    select c.id, c.nome, c.telefone,
      (select count(*)::int from agendamentos a where a.cliente_id = c.id and a.status = 'concluido') as visitas,
      (select max(a.inicio) from agendamentos a where a.cliente_id = c.id and a.status = 'concluido') as ultima,
      (select min(a.inicio) from agendamentos a where a.cliente_id = c.id and a.status in ('agendado','confirmado') and a.inicio > now()) as proximo,
      coalesce((select sum(m.total_centavos - m.desconto_centavos)::int from comandas m where m.cliente_id = c.id and m.status = 'fechada'), 0) as gasto
    from clientes c
    where c.barbearia_id = ${barbeariaId} and (lower(c.nome) like ${q} ${dig.length >= 3 ? sql`or c.telefone like ${"%" + dig + "%"}` : sql``})
    order by ultima desc nulls last, c.nome
    limit ${limite}`);
  return linhas<LinhaCliente>(r).map((x) => ({ ...x, ultima: x.ultima ? new Date(x.ultima).toISOString() : null, proximo: x.proximo ? new Date(x.proximo).toISOString() : null }));
}
