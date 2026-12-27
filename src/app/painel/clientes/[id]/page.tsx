import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import * as s from "@/server/db/schema";
import { exigirEquipe } from "@/server/painel/sessao";
import { fichaCliente } from "@/server/clientes/clientes";
import { saldoCliente } from "@/server/caixa/comandas";
import { diaExtenso, reais, reais0 } from "@/server/painel/catalogo";
import { utcParaLocal } from "@/server/agenda/tempo";
import { assinarGold, quitar } from "../../acoes-caixa";

export const instant = false;
const TIPO_MSG: Record<string, string> = { confirmacao: "confirmação do horário", lembrete: "lembrete", avaliacao: "pedido de avaliação", recompra: "convite para voltar", codigo: "código de acesso", cancelamento: "aviso de cancelamento", ia: "resposta do assistente", equipe: "passou para a equipe" };
const NOME: Record<string, string> = { agendado: "Marcado", confirmado: "Confirmado", chegou: "Chegou", concluido: "Atendido", faltou: "Faltou", cancelado: "Cancelado" };

export default async function Ficha({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const { db, sessao } = await exigirEquipe();
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const c = await db.query.clientes.findFirst({ where: and(eq(s.clientes.id, id), eq(s.clientes.barbeariaId, sessao.barbeariaId)) });
  if (!c) notFound();
  const [f, saldo] = await Promise.all([fichaCliente(db, id), saldoCliente(db, id)]);
  const pros = await db.select().from(s.profissionais).where(eq(s.profissionais.barbeariaId, sessao.barbeariaId));
  const pref = pros.find((p) => p.id === f.profissionalPreferido)?.nome;
  const ags = await db.select({ a: s.agendamentos, p: s.profissionais.nome }).from(s.agendamentos).innerJoin(s.profissionais, eq(s.profissionais.id, s.agendamentos.profissionalId)).where(eq(s.agendamentos.clienteId, id)).orderBy(desc(s.agendamentos.inicio)).limit(30);
  const msgs = await db.select().from(s.mensagens).where(and(eq(s.mensagens.barbeariaId, sessao.barbeariaId), eq(s.mensagens.telefone, c.telefone))).orderBy(desc(s.mensagens.criadoEm)).limit(30);
  const ass = await db.select({ a: s.assinaturas, p: s.planos }).from(s.assinaturas).innerJoin(s.planos, eq(s.planos.id, s.assinaturas.planoId)).where(eq(s.assinaturas.clienteId, id)).orderBy(desc(s.assinaturas.criadoEm)).limit(1);
  const [plano] = await db.select().from(s.planos).where(and(eq(s.planos.barbeariaId, sessao.barbeariaId), eq(s.planos.ativo, true))).limit(1);
  const diasSemVir = f.ultimaVisita ? Math.floor((Date.now() - f.ultimaVisita.getTime()) / 86400000) : null;
  const jornada = [
    ...ags.map((x) => ({ t: x.a.inicio.getTime(), texto: `${NOME[x.a.status]}: ${utcParaLocal(x.a.inicio).hhmm} com ${x.p}`, valor: x.a.valorCentavos, status: x.a.status })),
    ...msgs.map((m) => ({ t: m.criadoEm.getTime(), texto: m.direcao === "entrada" ? "Mandou mensagem no WhatsApp" : `WhatsApp: ${TIPO_MSG[m.tipo] ?? "mensagem"}`, valor: 0, status: "msg" })),
  ].sort((a, b) => b.t - a.t);

  return (
    <div className="p-grid" style={{ maxWidth: 980 }}>
      <Link href="/painel/clientes" className="p-sub" style={{ textDecoration: "none" }}>‹ Clientes</Link>
      <div className="p-topo" style={{ marginBottom: 0 }}>
        <div><h1 className="p-h1">{c.nome}</h1><p className="p-sub">{c.telefone.replace(/^55(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3")}{pref ? ` · prefere o ${pref}` : ""}</p></div>
        <a className="p-btn" href={`https://wa.me/${c.telefone}`} target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a>
      </div>
      {sp.erro && <p className="p-erro" role="alert">{sp.erro}</p>}
      {sp.ok && <p className="p-ok" role="status">{sp.ok}</p>}
      <div className="p-kpis">
        <div className="p-card p-kpi"><strong>{f.visitas}</strong><span>visitas</span></div>
        <div className="p-card p-kpi"><strong>{f.intervaloMedioDias ? `${f.intervaloMedioDias} dias` : "-"}</strong><span>entre um corte e outro</span></div>
        <div className="p-card p-kpi"><strong>{reais0(f.gastoCentavos)}</strong><span>já deixou na VN</span></div>
        <div className="p-card p-kpi"><strong>{diasSemVir ?? "-"}</strong><span>dias desde a última visita</span>{f.faltas ? <small>{f.faltas} {f.faltas === 1 ? "falta" : "faltas"}</small> : null}</div>
      </div>

      <div className="p-linha" style={{ alignItems: "start" }}>
        <div className="p-card p-grid">
          <b>Conta do cliente</b>
          {saldo > 0 ? (
            <form action={quitar} className="p-grid">
              <p style={{ margin: 0 }}>Deve {reais(saldo)}.</p>
              <input type="hidden" name="cliente" value={id} />
              <div className="p-btns">
                <select className="p-in" name="forma" aria-label="Forma"><option value="pix">Pix</option><option value="dinheiro">Dinheiro</option><option value="debito">Débito</option><option value="credito">Crédito</option></select>
                <button className="p-btn y">Receber {reais(saldo)}</button>
              </div>
            </form>
          ) : <p style={{ margin: 0, color: "var(--mute)" }}>Nada em aberto.</p>}
        </div>
        <div className="p-card p-grid">
          <b>Plano Gold</b>
          {ass[0] && ass[0].a.status !== "cancelada" ? (
            <p style={{ margin: 0 }}><span className={`p-chip ${ass[0].a.status}`}>{ass[0].a.status === "ativa" ? "Em dia" : ass[0].a.status === "pendente" ? "Esperando o 1º pagamento" : "Pagamento atrasado"}</span> {ass[0].p.nome}, {reais(ass[0].p.precoCentavos)} por mês</p>
          ) : plano ? (
            <form action={assinarGold} className="p-grid">
              <input type="hidden" name="cliente" value={id} /><input type="hidden" name="plano" value={plano.id} />
              <p style={{ margin: 0, color: "var(--mute)" }}>Ainda não assina. {plano.nome}: {reais(plano.precoCentavos)} por mês.</p>
              <button className="p-btn">Oferecer o {plano.nome}</button>
            </form>
          ) : null}
        </div>
      </div>

      <div className="p-card">
        <b>Jornada</b>
        <table className="p-tab" style={{ marginTop: 8 }}><tbody>
          {jornada.map((j, i) => (
            <tr key={i}><td style={{ whiteSpace: "nowrap", color: "var(--mute)" }}>{diaExtenso(utcParaLocal(new Date(j.t)).dia, true)}</td><td>{j.texto}</td><td className="n">{j.valor ? reais0(j.valor) : ""}</td></tr>
          ))}
          {!jornada.length && <tr><td style={{ color: "var(--mute)" }}>Sem histórico ainda.</td></tr>}
        </tbody></table>
      </div>
    </div>
  );
}
