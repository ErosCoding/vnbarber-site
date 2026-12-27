import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import * as s from "@/server/db/schema";
import { exigirEquipe } from "@/server/painel/sessao";
import { catalogo, diaExtenso, reais } from "@/server/painel/catalogo";
import { utcParaLocal } from "@/server/agenda/tempo";
import { remarcar, status } from "../../acoes";

export const instant = false;
const NOME: Record<string, string> = { agendado: "Marcado", confirmado: "Confirmado", chegou: "Chegou", concluido: "Concluído", faltou: "Faltou", cancelado: "Cancelado" };

export default async function Detalhe({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erro?: string; ok?: string }> }) {
  const { db, sessao } = await exigirEquipe();
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [r] = await db.select({ a: s.agendamentos, c: s.clientes, p: s.profissionais }).from(s.agendamentos)
    .innerJoin(s.clientes, eq(s.clientes.id, s.agendamentos.clienteId)).innerJoin(s.profissionais, eq(s.profissionais.id, s.agendamentos.profissionalId))
    .where(and(eq(s.agendamentos.id, id), eq(s.agendamentos.barbeariaId, sessao.barbeariaId)));
  if (!r) notFound();
  const sv = await db.select({ nome: s.servicos.nome, preco: s.agendamentoServicos.precoCentavos }).from(s.agendamentoServicos).innerJoin(s.servicos, eq(s.servicos.id, s.agendamentoServicos.servicoId)).where(eq(s.agendamentoServicos.agendamentoId, id));
  const comanda = await db.query.comandas.findFirst({ where: eq(s.comandas.agendamentoId, id) });
  const cat = await catalogo(db, sessao.barbeariaId);
  const ini = utcParaLocal(r.a.inicio), fim = utcParaLocal(r.a.fim);
  const acoes: [string, string][] = ([["confirmado", "Confirmar"], ["chegou", "Chegou"], ["concluido", comanda ? "Abrir comanda" : "Concluir e abrir comanda"], ["faltou", "Faltou"], ["cancelado", "Cancelar"]] as [string, string][]).filter(([k]) => k !== r.a.status);
  const fechado = r.a.status === "cancelado" || comanda?.status === "fechada";

  return (
    <div className="p-grid" style={{ maxWidth: 820 }}>
      <Link href={`/painel?dia=${ini.dia}`} className="p-sub" style={{ textDecoration: "none" }}>‹ Agenda de {diaExtenso(ini.dia)}</Link>
      <div className="p-topo" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="p-h1">{ini.hhmm} {r.c.nome}</h1>
          <p className="p-sub">{diaExtenso(ini.dia)}, {ini.hhmm} às {fim.hhmm} com {r.p.nome}</p>
        </div>
        <span className={`p-chip ${r.a.status}`}>{NOME[r.a.status]}</span>
      </div>
      {sp.erro && <p className="p-erro" role="alert">{sp.erro}</p>}
      {sp.ok && <p className="p-ok" role="status">{sp.ok}</p>}

      <div className="p-card p-grid">
        <table className="p-tab"><tbody>
          {sv.map((x) => <tr key={x.nome}><td>{x.nome}</td><td className="n">{reais(x.preco)}</td></tr>)}
          <tr><td><b>Total</b></td><td className="n"><b>{reais(r.a.valorCentavos)}</b></td></tr>
        </tbody></table>
        {r.a.observacao && <p style={{ margin: 0 }}>Obs.: {r.a.observacao}</p>}
        <p style={{ margin: 0, color: "var(--mute)", fontSize: 14 }}>Marcado pelo {r.a.origem === "painel" ? "painel" : r.a.origem === "ia" ? "assistente no WhatsApp" : r.a.origem}.</p>
        <div className="p-btns">
          <Link className="p-btn sm" href={`/painel/clientes/${r.c.id}`}>Ficha do cliente</Link>
          <a className="p-btn sm" href={`https://wa.me/${r.c.telefone}`} target="_blank" rel="noopener noreferrer">WhatsApp do cliente</a>
          {comanda && <Link className="p-btn sm y" href={`/painel/caixa/${comanda.id}`}>Comanda {comanda.status === "fechada" ? "fechada" : "aberta"}</Link>}
        </div>
      </div>

      {!fechado && (
        <div className="p-card p-grid">
          <b>Mudar situação</b>
          <div className="p-btns">
            {acoes.map(([k, rot]) => (
              <form key={k} action={status}><input type="hidden" name="id" value={id} /><input type="hidden" name="status" value={k} />
                <button className={`p-btn sm ${k === "concluido" ? "y" : k === "cancelado" ? "r" : ""}`}>{rot}</button></form>
            ))}
          </div>
        </div>
      )}

      {!fechado && r.a.status !== "concluido" && (
        <form action={remarcar} className="p-card p-form">
          <b>Remarcar</b>
          <input type="hidden" name="id" value={id} />
          <div className="p-linha">
            <label>Dia<input className="p-in" type="date" name="dia" defaultValue={ini.dia} required /></label>
            <label>Hora<input className="p-in" type="time" name="hora" step={1800} defaultValue={ini.hhmm} required /></label>
            {sessao.papel !== "barbeiro" && <label>Barbeiro<select className="p-in" name="profissional" defaultValue={r.p.id}>{cat.profissionais.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>}
          </div>
          <button className="p-btn">Remarcar</button>
        </form>
      )}
    </div>
  );
}
