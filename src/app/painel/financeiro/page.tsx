import { exigirEquipe } from "@/server/painel/sessao";
import { contasAbertas, dre } from "@/server/gestao/financeiro";
import { diaExtenso, reais } from "@/server/painel/catalogo";
import { hojeLocal, mesDe } from "@/server/agenda/tempo";
import { novoLancamento, pagarLancamento } from "../acoes-gestao";
import MesNav from "../MesNav";

export const instant = false;
const CATS = ["Aluguel", "Energia e água", "Internet e telefone", "Compra de produtos", "Marketing", "Contador", "Manutenção", "Impostos", "Outros"];

export default async function Financeiro({ searchParams }: { searchParams: Promise<{ mes?: string; erro?: string; ok?: string }> }) {
  const { db, sessao } = await exigirEquipe({ gestao: true });
  const sp = await searchParams;
  const hoje = hojeLocal();
  const mes = /^\d{4}-\d{2}$/.test(sp.mes ?? "") ? sp.mes! : mesDe(hoje);
  const [d, contas] = await Promise.all([dre(db, sessao.barbeariaId, mes, hoje), contasAbertas(db, sessao.barbeariaId)]);
  const L = ({ nome, v, forte, menos }: { nome: string; v: number; forte?: boolean; menos?: boolean }) => (
    <tr><td style={{ fontWeight: forte ? 700 : 400, paddingLeft: forte ? 10 : 24 }}>{nome}</td><td className="n" style={{ fontWeight: forte ? 700 : 400, color: menos ? "#ff9b8f" : undefined }}>{menos && v ? "- " : ""}{reais(v)}</td></tr>
  );
  return (
    <>
      <div className="p-topo">
        <div><h1 className="p-h1">Financeiro</h1><p className="p-sub">Resultado do mês e contas em aberto.</p></div>
        <MesNav mes={mes} base="/painel/financeiro" />
      </div>
      {sp.erro && <p className="p-erro" role="alert" style={{ marginBottom: 14 }}>{sp.erro}</p>}
      {sp.ok && <p className="p-ok" role="status" style={{ marginBottom: 14 }}>{sp.ok}</p>}
      <div className="p-linha" style={{ alignItems: "start", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))" }}>
        <div className="p-card">
          <b>DRE do mês</b>
          <table className="p-tab" style={{ marginTop: 8 }}><tbody>
            {d.linhas.map((l) => <L key={l.nome} nome={l.nome} v={l.v} />)}
            <L nome="Receita bruta" v={d.receitaBruta} forte />
            <L nome="Descontos" v={d.descontos} menos />
            <L nome="Custo dos produtos vendidos" v={d.cmv} menos />
            <L nome="Comissões" v={d.comissoes} menos />
            <L nome="Margem" v={d.margem} forte />
            {d.despesas.map((x) => <L key={x.nome} nome={x.nome} v={x.v} menos />)}
            <tr><td style={{ fontWeight: 700, paddingLeft: 10, fontSize: 17 }}>Resultado</td><td className="n" style={{ fontWeight: 700, fontSize: 17, color: d.resultado >= 0 ? "#8be3a4" : "#ff9b8f" }}>{reais(d.resultado)}</td></tr>
          </tbody></table>
        </div>
        <div className="p-grid">
          <form action={novoLancamento} className="p-card p-form">
            <b>Lançar conta</b>
            <div className="p-linha">
              <label>Tipo<select className="p-in" name="tipo"><option value="despesa">Despesa</option><option value="receita">Receita</option></select></label>
              <label>Categoria<select className="p-in" name="categoria">{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
            </div>
            <label>Descrição<input className="p-in" name="descricao" required placeholder="Aluguel de janeiro" /></label>
            <div className="p-linha">
              <label>Valor<input className="p-in" name="valor" inputMode="decimal" required placeholder="0,00" /></label>
              <label>Mês de referência<input className="p-in" name="competencia" type="date" defaultValue={hoje} /></label>
              <label>Vence em<input className="p-in" name="vencimento" type="date" /></label>
            </div>
            <label style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}><input type="checkbox" name="pago" /> Já está paga</label>
            <button className="p-btn y">Lançar</button>
          </form>
          <div className="p-card">
            <b>Em aberto</b>
            <table className="p-tab" style={{ marginTop: 8 }}><tbody>
              {contas.map((c) => (
                <tr key={c.id}>
                  <td>{c.descricao}<br /><span style={{ fontSize: 13, color: c.vencimento && c.vencimento < hoje ? "#ff9b8f" : "var(--mute)" }}>{c.vencimento ? `vence ${diaExtenso(c.vencimento, true)}` : c.categoria}</span></td>
                  <td className="n">{c.tipo === "despesa" ? "- " : ""}{reais(c.valorCentavos)}</td>
                  <td className="n"><form action={pagarLancamento}><input type="hidden" name="id" value={c.id} /><button className="p-btn sm">Paga</button></form></td>
                </tr>
              ))}
              {!contas.length && <tr><td style={{ color: "var(--mute)" }}>Nada em aberto.</td></tr>}
            </tbody></table>
          </div>
        </div>
      </div>
    </>
  );
}
