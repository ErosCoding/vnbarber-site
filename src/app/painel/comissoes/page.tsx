import { eq } from "drizzle-orm";
import * as s from "@/server/db/schema";
import { exigirEquipe } from "@/server/painel/sessao";
import { BASE_PLANO_PCT, holerite } from "@/server/caixa/comissoes";
import { limitesMes } from "@/server/gestao/dashboard";
import { catalogo, reais } from "@/server/painel/catalogo";
import { hojeLocal, mesDe } from "@/server/agenda/tempo";
import { apagarRegra, novaRegra } from "../acoes-gestao";
import MesNav from "../MesNav";

export const instant = false;

export default async function Comissoes({ searchParams }: { searchParams: Promise<{ mes?: string; erro?: string; ok?: string }> }) {
  const { db, sessao } = await exigirEquipe();
  const sp = await searchParams;
  const mes = /^\d{4}-\d{2}$/.test(sp.mes ?? "") ? sp.mes! : mesDe(hojeLocal());
  const { de, ate } = limitesMes(mes);
  const cat = await catalogo(db, sessao.barbeariaId);
  const pros = cat.profissionais.filter((p) => !sessao.profissionalId || sessao.papel !== "barbeiro" || p.id === sessao.profissionalId);
  const linhas = await Promise.all(pros.map((p) => holerite(db, sessao.barbeariaId, p.id, de, ate)));
  const b = (await db.select().from(s.barbearias).where(eq(s.barbearias.id, sessao.barbeariaId)))[0];
  const regras = await db.select().from(s.regrasComissao).where(eq(s.regrasComissao.barbeariaId, sessao.barbeariaId));
  const gestao = sessao.papel !== "barbeiro";
  return (
    <>
      <div className="p-topo">
        <div><h1 className="p-h1">Comissões</h1><p className="p-sub">Fechamento do mês e holerite de cada barbeiro.</p></div>
        <MesNav mes={mes} base="/painel/comissoes" />
      </div>
      {sp.erro && <p className="p-erro" role="alert" style={{ marginBottom: 14 }}>{sp.erro}</p>}
      {sp.ok && <p className="p-ok" role="status" style={{ marginBottom: 14 }}>{sp.ok}</p>}
      <div className="p-card p-wrap-tab">
        <table className="p-tab">
          <thead><tr><th>Barbeiro</th><th className="n">Atendimentos</th><th className="n">Serviços</th><th className="n">Produtos</th><th className="n">Comissão</th><th className="n">Fixo</th><th className="n">A receber</th></tr></thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.profissionalId}>
                <td><b>{l.nome}</b></td><td className="n">{l.atendimentos}</td><td className="n">{reais(l.servicosCentavos)}</td><td className="n">{reais(l.produtosCentavos)}</td>
                <td className="n">{reais(l.comissaoCentavos)}</td><td className="n">{reais(l.fixoCentavos)}</td><td className="n"><b style={{ color: "var(--y)" }}>{reais(l.totalCentavos)}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="p-sub" style={{ fontSize: 14 }}>Padrão: {b.comissaoServicoPct}% em serviço e {b.comissaoProdutoPct}% em produto. Corte de assinante do Plano Gold conta {BASE_PLANO_PCT}% do preço de tabela como base.</p>
      </div>
      {gestao && (
        <div className="p-linha" style={{ marginTop: 14, alignItems: "start", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
          <div className="p-card">
            <b>Regras especiais</b>
            <table className="p-tab" style={{ marginTop: 8 }}><tbody>
              {regras.map((r) => (
                <tr key={r.id}>
                  <td>{cat.profissionais.find((p) => p.id === r.profissionalId)?.nome ?? "Todos"} · {r.servicoId ? cat.servicos.find((x) => x.id === r.servicoId)?.nome : r.tipo === "produto" ? "produtos" : "todos os serviços"}</td>
                  <td className="n">{r.pct}%</td>
                  <td className="n"><form action={apagarRegra}><input type="hidden" name="id" value={r.id} /><button className="p-btn sm r">Tirar</button></form></td>
                </tr>
              ))}
              {!regras.length && <tr><td style={{ color: "var(--mute)" }}>Todos seguem o padrão.</td></tr>}
            </tbody></table>
          </div>
          <form action={novaRegra} className="p-card p-form">
            <b>Nova regra</b>
            <div className="p-linha">
              <label>Barbeiro<select className="p-in" name="profissional"><option value="">Todos</option>{cat.profissionais.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
              <label>Vale para<select className="p-in" name="tipo"><option value="servico">Serviços</option><option value="produto">Produtos</option></select></label>
            </div>
            <div className="p-linha">
              <label>Serviço específico<select className="p-in" name="servico"><option value="">Qualquer</option>{cat.servicos.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></label>
              <label>Percentual<input className="p-in" name="pct" type="number" min={0} max={100} required placeholder="50" /></label>
            </div>
            <button className="p-btn y">Salvar regra</button>
          </form>
        </div>
      )}
    </>
  );
}
