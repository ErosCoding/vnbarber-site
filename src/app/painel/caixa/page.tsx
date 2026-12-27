import Link from "next/link";
import { and, desc, eq, gte, lt, or } from "drizzle-orm";
import * as s from "@/server/db/schema";
import { exigirEquipe } from "@/server/painel/sessao";
import { resumoCaixa } from "@/server/caixa/comandas";
import { catalogo, diaExtenso, reais } from "@/server/painel/catalogo";
import { hojeLocal, localParaUtc, somarDias, utcParaLocal } from "@/server/agenda/tempo";
import { novaVenda } from "../acoes-caixa";

export const instant = false;
const FORMA: Record<string, string> = { dinheiro: "Dinheiro", pix: "Pix", credito: "Crédito", debito: "Débito", asaas: "Asaas (on-line)" };

export default async function Caixa({ searchParams }: { searchParams: Promise<{ dia?: string; erro?: string }> }) {
  const { db, sessao } = await exigirEquipe();
  const hoje = hojeLocal();
  const sp = await searchParams;
  const dia = sp.dia ?? hoje;
  const r = await resumoCaixa(db, sessao.barbeariaId, dia);
  const ini = localParaUtc(dia, "00:00"), fim = localParaUtc(somarDias(dia, 1), "00:00");
  const cmds = await db.select({ c: s.comandas, cli: s.clientes.nome }).from(s.comandas).leftJoin(s.clientes, eq(s.clientes.id, s.comandas.clienteId))
    .where(and(eq(s.comandas.barbeariaId, sessao.barbeariaId), sessao.profissionalId ? eq(s.comandas.profissionalId, sessao.profissionalId) : undefined,
      or(eq(s.comandas.status, "aberta"), and(gte(s.comandas.fechadaEm, ini), lt(s.comandas.fechadaEm, fim)))))
    .orderBy(desc(s.comandas.abertaEm)).limit(80);
  const cat = await catalogo(db, sessao.barbeariaId);
  return (
    <>
      <div className="p-topo">
        <div><h1 className="p-h1">Caixa</h1><p className="p-sub">{dia === hoje ? "Hoje" : diaExtenso(dia)}</p></div>
        <div className="ag-nav">
          <Link className="p-btn sm" href={`/painel/caixa?dia=${somarDias(dia, -1)}`} aria-label="Dia anterior">‹</Link>
          <Link className="p-btn sm" href={`/painel/caixa?dia=${somarDias(dia, 1)}`} aria-label="Próximo dia">›</Link>
        </div>
      </div>
      {sp.erro && <p className="p-erro" role="alert" style={{ marginBottom: 14 }}>{sp.erro}</p>}
      <div className="p-kpis" style={{ marginBottom: 14 }}>
        <div className="p-card p-kpi"><strong>{reais(r.recebidoCentavos)}</strong><span>entrou no caixa</span></div>
        <div className="p-card p-kpi"><strong>{r.comandas}</strong><span>comandas fechadas</span></div>
        <div className="p-card p-kpi"><strong>{reais(r.ticketMedioCentavos)}</strong><span>ticket médio</span></div>
        <div className="p-card p-kpi"><strong>{reais(r.fiadoCentavos)}</strong><span>ficou na conta (fiado)</span></div>
      </div>
      <div className="p-linha" style={{ alignItems: "start", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
        <div className="p-card">
          <b>Fechamento por forma</b>
          <table className="p-tab" style={{ marginTop: 8 }}><tbody>
            {Object.entries(r.porForma).map(([k, v]) => <tr key={k}><td>{FORMA[k] ?? k}</td><td className="n">{reais(v)}</td></tr>)}
            {!Object.keys(r.porForma).length && <tr><td style={{ color: "var(--mute)" }}>Nada recebido nesse dia.</td></tr>}
            <tr><td><b>Total</b></td><td className="n"><b>{reais(r.recebidoCentavos)}</b></td></tr>
          </tbody></table>
        </div>
        <details className="p-card">
          <summary>Venda sem agendamento</summary>
          <form action={novaVenda} className="p-form">
            <div className="p-linha">
              <label>Cliente (opcional)<input className="p-in" name="nome" placeholder="Nome" /></label>
              <label>WhatsApp<input className="p-in" name="telefone" type="tel" placeholder="(31) 99999-9999" /></label>
            </div>
            {!sessao.profissionalId && <label>Barbeiro<select className="p-in" name="profissional"><option value="">Balcão</option>{cat.profissionais.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>}
            <button className="p-btn y">Abrir comanda</button>
          </form>
        </details>
      </div>
      <div className="p-card p-wrap-tab" style={{ marginTop: 14 }}>
        <b>Comandas</b>
        <table className="p-tab" style={{ marginTop: 8 }}>
          <thead><tr><th>Cliente</th><th>Aberta</th><th>Situação</th><th className="n">Total</th></tr></thead>
          <tbody>
            {cmds.map(({ c, cli }) => (
              <tr key={c.id}>
                <td><Link href={`/painel/caixa/${c.id}`}><b>{cli ?? "Balcão"}</b></Link></td>
                <td>{utcParaLocal(c.abertaEm).hhmm}</td>
                <td><span className={`p-chip ${c.status}`}>{c.status === "aberta" ? "Aberta" : "Fechada"}</span></td>
                <td className="n">{reais(c.totalCentavos - c.descontoCentavos)}</td>
              </tr>
            ))}
            {!cmds.length && <tr><td colSpan={4} style={{ color: "var(--mute)" }}>Nenhuma comanda. Ao concluir um horário na agenda, a comanda abre sozinha.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
