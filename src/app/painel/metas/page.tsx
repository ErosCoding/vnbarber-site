import { exigirEquipe } from "@/server/painel/sessao";
import { progressoMetas } from "@/server/gestao/metas";
import { catalogo, reais0 } from "@/server/painel/catalogo";
import { hojeLocal, mesDe } from "@/server/agenda/tempo";
import { novaMeta } from "../acoes-gestao";
import MesNav from "../MesNav";

export const instant = false;
const TIPO = { faturamento: "Faturamento", atendimentos: "Atendimentos", produtos: "Produtos vendidos" };

export default async function Metas({ searchParams }: { searchParams: Promise<{ mes?: string; erro?: string; ok?: string }> }) {
  const { db, sessao } = await exigirEquipe();
  const sp = await searchParams;
  const mes = /^\d{4}-\d{2}$/.test(sp.mes ?? "") ? sp.mes! : mesDe(hojeLocal());
  const ms = await progressoMetas(db, sessao.barbeariaId, mes);
  const cat = await catalogo(db, sessao.barbeariaId);
  const fmt = (tipo: string, v: number) => (tipo === "faturamento" ? reais0(v) : String(v));
  return (
    <>
      <div className="p-topo">
        <div><h1 className="p-h1">Metas</h1><p className="p-sub">Quem está mais perto de bater a meta aparece primeiro.</p></div>
        <MesNav mes={mes} base="/painel/metas" />
      </div>
      {sp.erro && <p className="p-erro" role="alert" style={{ marginBottom: 14 }}>{sp.erro}</p>}
      {sp.ok && <p className="p-ok" role="status" style={{ marginBottom: 14 }}>{sp.ok}</p>}
      <div className="p-card p-grid">
        {ms.map((m) => (
          <div key={m.id}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <span><b>{m.nome}</b> · {TIPO[m.tipo]}</span>
              <span>{fmt(m.tipo, m.feito)} de {fmt(m.tipo, m.alvo)} <b style={{ color: m.pct >= 100 ? "#8be3a4" : "var(--y)" }}>{m.pct}%</b></span>
            </div>
            <div className="p-barra" style={{ marginTop: 6 }}><i style={{ width: `${Math.min(100, m.pct)}%`, background: m.pct >= 100 ? "#4ade80" : undefined }} /></div>
          </div>
        ))}
        {!ms.length && <p className="p-sub" style={{ margin: 0 }}>Nenhuma meta para esse mês.</p>}
      </div>
      {sessao.papel !== "barbeiro" && (
        <form action={novaMeta} className="p-card p-form" style={{ marginTop: 14, maxWidth: 640 }}>
          <b>Nova meta</b>
          <input type="hidden" name="mes" value={mes} />
          <div className="p-linha">
            <label>Para<select className="p-in" name="profissional"><option value="">Barbearia toda</option>{cat.profissionais.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
            <label>Medida<select className="p-in" name="tipo"><option value="faturamento">Faturamento (R$)</option><option value="atendimentos">Atendimentos</option><option value="produtos">Produtos vendidos</option></select></label>
            <label>Alvo<input className="p-in" name="alvo" inputMode="decimal" required /></label>
          </div>
          <button className="p-btn y">Criar meta</button>
        </form>
      )}
    </>
  );
}
