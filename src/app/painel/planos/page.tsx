import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import * as s from "@/server/db/schema";
import { exigirEquipe } from "@/server/painel/sessao";
import { catalogo, reais } from "@/server/painel/catalogo";
import { salvarPlano } from "../acoes-gestao";

export const instant = false;
const ST: Record<string, string> = { ativa: "Em dia", inadimplente: "Atrasado", pendente: "Esperando 1º pagamento", cancelada: "Cancelada" };

export default async function Planos({ searchParams }: { searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const { db, sessao } = await exigirEquipe({ gestao: true });
  const sp = await searchParams;
  const [plano] = await db.select().from(s.planos).where(eq(s.planos.barbeariaId, sessao.barbeariaId)).limit(1);
  const cat = await catalogo(db, sessao.barbeariaId);
  const ass = await db.select({ a: s.assinaturas, c: s.clientes }).from(s.assinaturas).innerJoin(s.clientes, eq(s.clientes.id, s.assinaturas.clienteId)).where(eq(s.assinaturas.barbeariaId, sessao.barbeariaId)).orderBy(desc(s.assinaturas.criadoEm));
  const ativas = ass.filter((x) => x.a.status === "ativa").length;
  const atrasadas = ass.filter((x) => x.a.status === "inadimplente").length;
  return (
    <>
      <div className="p-topo"><div><h1 className="p-h1">Plano Gold</h1><p className="p-sub">Assinatura mensal cobrada pelo Asaas. Assinante atrasado volta a pagar avulso no caixa.</p></div></div>
      {sp.erro && <p className="p-erro" role="alert" style={{ marginBottom: 14 }}>{sp.erro}</p>}
      {sp.ok && <p className="p-ok" role="status" style={{ marginBottom: 14 }}>{sp.ok}</p>}
      <div className="p-kpis" style={{ marginBottom: 14 }}>
        <div className="p-card p-kpi"><strong>{ativas}</strong><span>assinantes em dia</span></div>
        <div className="p-card p-kpi"><strong style={{ color: "var(--y)" }}>{reais(ativas * (plano?.precoCentavos ?? 0))}</strong><span>receita garantida por mês</span></div>
        <div className="p-card p-kpi"><strong>{atrasadas}</strong><span>com pagamento atrasado</span></div>
      </div>
      <div className="p-linha" style={{ alignItems: "start", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
        {plano && (
          <form action={salvarPlano} className="p-card p-form">
            <b>Como funciona o plano</b>
            <input type="hidden" name="id" value={plano.id} />
            <div className="p-linha">
              <label>Valor por mês<input className="p-in" name="preco" inputMode="decimal" defaultValue={(plano.precoCentavos / 100).toFixed(2).replace(".", ",")} /></label>
              <label>Usos por mês<input className="p-in" name="cota" type="number" min={1} defaultValue={plano.cotaMensal ?? ""} placeholder="Ilimitado" /></label>
            </div>
            <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 6 }}>
              <legend style={{ fontWeight: 600, fontSize: 14, marginBottom: 6 }}>Serviços incluídos</legend>
              {cat.servicos.map((x) => <label key={x.id} style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 400 }}><input type="checkbox" name="servicos" value={x.id} defaultChecked={plano.servicoIds.includes(x.id)} /> {x.nome}</label>)}
            </fieldset>
            <button className="p-btn y">Salvar</button>
          </form>
        )}
        <div className="p-card">
          <b>Assinantes</b>
          <table className="p-tab" style={{ marginTop: 8 }}><tbody>
            {ass.map(({ a, c }) => <tr key={a.id}><td><Link href={`/painel/clientes/${c.id}`}>{c.nome}</Link></td><td><span className={`p-chip ${a.status}`}>{ST[a.status]}</span></td></tr>)}
            {!ass.length && <tr><td style={{ color: "var(--mute)" }}>Ninguém ainda. Ofereça o plano pela ficha do cliente.</td></tr>}
          </tbody></table>
        </div>
      </div>
    </>
  );
}
