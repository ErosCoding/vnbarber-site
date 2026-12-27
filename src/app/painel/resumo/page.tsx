import Link from "next/link";
import { exigirEquipe } from "@/server/painel/sessao";
import { indicadores } from "@/server/gestao/dashboard";
import { alertasEstoque } from "@/server/gestao/estoque";
import { contasAbertas } from "@/server/gestao/financeiro";
import { clientesSumindo } from "@/server/crescimento/recompra";
import { diaExtenso, reais0 } from "@/server/painel/catalogo";
import { hojeLocal, mesDe } from "@/server/agenda/tempo";
import MesNav from "../MesNav";

export const instant = false;
const ORIGEM: Record<string, string> = { site: "Site", app: "App", painel: "Balcão e telefone", ia: "Assistente no WhatsApp", whatsapp: "WhatsApp" };

export default async function Resumo({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const { db, sessao } = await exigirEquipe({ gestao: true });
  const hoje = hojeLocal();
  const mes = /^\d{4}-\d{2}$/.test((await searchParams).mes ?? "") ? (await searchParams).mes! : mesDe(hoje);
  const [ind, estoque, contas, sumindo] = await Promise.all([indicadores(db, sessao.barbeariaId, mes, hoje), alertasEstoque(db, sessao.barbeariaId), contasAbertas(db, sessao.barbeariaId), clientesSumindo(db, sessao.barbeariaId)]);
  const maxDia = Math.max(1, ...ind.porDia.map((d) => d.v));
  const maxPro = Math.max(1, ...ind.porProfissional.map((d) => d.v));
  const vencendo = contas.filter((c) => c.vencimento && c.vencimento <= hoje.slice(0, 8) + "31");
  const totalOrigem = ind.origem.reduce((t, [, n]) => t + n, 0) || 1;

  return (
    <>
      <div className="p-topo">
        <div><h1 className="p-h1">Resumo</h1><p className="p-sub">Faturamento, ocupação e o que pede atenção.</p></div>
        <MesNav mes={mes} base="/painel/resumo" />
      </div>
      <div className="p-kpis">
        <div className="p-card p-kpi"><strong>{reais0(ind.faturamentoCentavos)}</strong><span>faturado</span><small>{ind.planosCentavos ? `${reais0(ind.planosCentavos)} do Plano Gold` : "vendas no caixa"}</small></div>
        <div className="p-card p-kpi"><strong style={{ color: "var(--y)" }}>{reais0(ind.projecaoCentavos)}</strong><span>projeção do mês</span><small>no ritmo dos dias úteis</small></div>
        <div className="p-card p-kpi"><strong>{reais0(ind.ticketMedioCentavos)}</strong><span>ticket médio</span><small>{ind.atendimentos} atendimentos</small></div>
        <div className="p-card p-kpi"><strong>{ind.ocupacaoPct}%</strong><span>da agenda ocupada</span><small>{ind.faltasPct}% de faltas</small></div>
        <div className="p-card p-kpi"><strong>{ind.clientesNovos}</strong><span>clientes novos</span><small>{ind.marcadosFuturos} horários ainda por vir</small></div>
      </div>

      <div className="p-card" style={{ marginTop: 14 }}>
        <b>Faturamento por dia</b>
        <div role="img" aria-label="Faturamento de cada dia do mês" style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 150, marginTop: 14 }}>
          {ind.porDia.map((d) => (
            <div key={d.dia} title={`${diaExtenso(d.dia, true)}: ${reais0(d.v)}`} style={{ flex: 1, minWidth: 4, height: `${Math.max(2, (d.v / maxDia) * 100)}%`, borderRadius: "4px 4px 0 0", background: d.dia === hoje ? "var(--y)" : d.v ? "#5c4a0a" : "#1c1c1c" }} />
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--mute)", marginTop: 6 }}><span>dia 1</span><span>dia {ind.porDia.length}</span></div>
      </div>

      <div className="p-linha" style={{ marginTop: 14, alignItems: "start", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
        <div className="p-card p-grid">
          <b>Por barbeiro</b>
          {ind.porProfissional.map((p) => (
            <div key={p.id}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}><span>{p.nome}</span><span>{reais0(p.v)}</span></div>
              <div className="p-barra"><i style={{ width: `${(p.v / maxPro) * 100}%` }} /></div>
            </div>
          ))}
        </div>
        <div className="p-card p-grid">
          <b>De onde vieram os horários</b>
          {ind.origem.sort((a, b) => b[1] - a[1]).map(([o, n]) => (
            <div key={o}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}><span>{ORIGEM[o] ?? o}</span><span>{Math.round((n / totalOrigem) * 100)}%</span></div>
              <div className="p-barra"><i style={{ width: `${(n / totalOrigem) * 100}%` }} /></div>
            </div>
          ))}
          {!ind.origem.length && <p className="p-sub" style={{ margin: 0 }}>Sem horários nesse mês.</p>}
        </div>
        <div className="p-card p-grid">
          <b>Pede atenção</b>
          <Link href="/painel/recompra" className="p-btn" style={{ justifyContent: "space-between" }}>Clientes sumindo <span className="p-chip faltou">{sumindo.length}</span></Link>
          <Link href="/painel/estoque" className="p-btn" style={{ justifyContent: "space-between" }}>Estoque baixo <span className="p-chip faltou">{estoque.length}</span></Link>
          <Link href="/painel/financeiro" className="p-btn" style={{ justifyContent: "space-between" }}>Contas a pagar este mês <span className="p-chip agendado">{vencendo.length}</span></Link>
        </div>
      </div>
    </>
  );
}
