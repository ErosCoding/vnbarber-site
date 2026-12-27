import { asc, eq } from "drizzle-orm";
import * as s from "@/server/db/schema";
import { exigirEquipe } from "@/server/painel/sessao";
import { reais } from "@/server/painel/catalogo";
import { entrada, novoProduto } from "../acoes-gestao";

export const instant = false;

export default async function Estoque({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string }> }) {
  const { db, sessao } = await exigirEquipe({ gestao: true });
  const sp = await searchParams;
  const ps = await db.select().from(s.produtos).where(eq(s.produtos.barbeariaId, sessao.barbeariaId)).orderBy(asc(s.produtos.nome));
  const baixos = ps.filter((p) => p.estoque <= p.estoqueMinimo).length;
  const valor = ps.reduce((t, p) => t + p.estoque * p.custoCentavos, 0);
  return (
    <>
      <div className="p-topo">
        <div><h1 className="p-h1">Estoque</h1><p className="p-sub">{ps.length} produtos · {reais(valor)} parados em estoque (pelo custo){baixos ? ` · ${baixos} acabando` : ""}</p></div>
      </div>
      {sp.erro && <p className="p-erro" role="alert" style={{ marginBottom: 14 }}>{sp.erro}</p>}
      {sp.ok && <p className="p-ok" role="status" style={{ marginBottom: 14 }}>{sp.ok}</p>}
      <div className="p-card p-wrap-tab">
        <table className="p-tab">
          <thead><tr><th>Produto</th><th className="n">Em estoque</th><th className="n">Mínimo</th><th className="n">Custo</th><th className="n">Preço</th><th className="n">Margem</th></tr></thead>
          <tbody>
            {ps.map((p) => (
              <tr key={p.id}>
                <td>{p.nome} {p.estoque <= p.estoqueMinimo && <span className="p-chip faltou">{p.estoque <= 0 ? "Acabou" : "Repor"}</span>}</td>
                <td className="n">{p.estoque}</td><td className="n">{p.estoqueMinimo}</td><td className="n">{reais(p.custoCentavos)}</td><td className="n">{reais(p.precoCentavos)}</td>
                <td className="n">{p.precoCentavos ? `${Math.round(((p.precoCentavos - p.custoCentavos) / p.precoCentavos) * 100)}%` : "-"}</td>
              </tr>
            ))}
            {!ps.length && <tr><td colSpan={6} style={{ color: "var(--mute)" }}>Cadastre os produtos que a VN vende no balcão.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="p-linha" style={{ marginTop: 14, alignItems: "start", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
        <form action={entrada} className="p-card p-form">
          <b>Chegou mercadoria</b>
          <label>Produto<select className="p-in" name="produto" required>{ps.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
          <div className="p-linha">
            <label>Quantidade<input className="p-in" name="qtd" type="number" min={1} required /></label>
            <label>Custo de cada<input className="p-in" name="custo" inputMode="decimal" placeholder="0,00" /></label>
          </div>
          <p className="p-sub" style={{ margin: 0, fontSize: 14 }}>Com o custo preenchido, a compra entra como despesa no financeiro.</p>
          <button className="p-btn y">Dar entrada</button>
        </form>
        <form action={novoProduto} className="p-card p-form">
          <b>Novo produto</b>
          <label>Nome<input className="p-in" name="nome" required /></label>
          <div className="p-linha">
            <label>Preço de venda<input className="p-in" name="preco" inputMode="decimal" required placeholder="0,00" /></label>
            <label>Custo<input className="p-in" name="custo" inputMode="decimal" placeholder="0,00" /></label>
          </div>
          <div className="p-linha">
            <label>Estoque inicial<input className="p-in" name="estoque" type="number" min={0} defaultValue={0} /></label>
            <label>Avisar com<input className="p-in" name="minimo" type="number" min={0} defaultValue={3} /></label>
          </div>
          <button className="p-btn">Cadastrar</button>
        </form>
      </div>
    </>
  );
}
