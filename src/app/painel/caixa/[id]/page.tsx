import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import * as s from "@/server/db/schema";
import { exigirEquipe } from "@/server/painel/sessao";
import { catalogo, reais } from "@/server/painel/catalogo";
import { saldoCliente } from "@/server/caixa/comandas";
import { adicionar, fechar, remover } from "../../acoes-caixa";
import { nota } from "../../acoes-gestao";

export const instant = false;
const FORMAS: [string, string][] = [["pix", "Pix"], ["dinheiro", "Dinheiro"], ["debito", "Débito"], ["credito", "Crédito"], ["fiado", "Na conta (fiado)"]];

export default async function Comanda({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erro?: string; ok?: string }> }) {
  const { db, sessao } = await exigirEquipe();
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const c = await db.query.comandas.findFirst({ where: and(eq(s.comandas.id, id), eq(s.comandas.barbeariaId, sessao.barbeariaId)) });
  if (!c) notFound();
  const cli = c.clienteId ? await db.query.clientes.findFirst({ where: eq(s.clientes.id, c.clienteId) }) : null;
  const itens = await db.select({ i: s.itensComanda, p: s.profissionais.nome }).from(s.itensComanda).leftJoin(s.profissionais, eq(s.profissionais.id, s.itensComanda.profissionalId)).where(eq(s.itensComanda.comandaId, id));
  const pgs = await db.select().from(s.pagamentos).where(eq(s.pagamentos.comandaId, id));
  const cat = await catalogo(db, sessao.barbeariaId);
  const saldo = cli ? await saldoCliente(db, cli.id) : 0;
  const aberta = c.status === "aberta";
  const notaFeita = await db.query.notas.findFirst({ where: eq(s.notas.comandaId, id) });
  const total = c.totalCentavos - c.descontoCentavos;
  const v = (x: number) => (x / 100).toFixed(2).replace(".", ",");

  return (
    <div className="p-grid" style={{ maxWidth: 900 }}>
      <Link href="/painel/caixa" className="p-sub" style={{ textDecoration: "none" }}>‹ Caixa</Link>
      <div className="p-topo" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="p-h1">Comanda {cli ? `de ${cli.nome}` : "de balcão"}</h1>
          <p className="p-sub">{aberta ? "Aberta" : "Fechada"}{saldo > 0 ? ` · cliente deve ${reais(saldo)} de antes` : ""}</p>
        </div>
        <strong className="p-h1" style={{ color: "var(--y)" }}>{reais(total)}</strong>
      </div>
      {sp.erro && <p className="p-erro" role="alert">{sp.erro}</p>}
      {sp.ok && <p className="p-ok" role="status">{sp.ok}</p>}

      <div className="p-card p-wrap-tab">
        <table className="p-tab">
          <thead><tr><th>Item</th><th>Barbeiro</th><th className="n">Qtd</th><th className="n">Valor</th>{aberta && <th />}</tr></thead>
          <tbody>
            {itens.map(({ i, p }) => (
              <tr key={i.id}>
                <td>{i.descricao}</td><td>{p ?? "-"}</td><td className="n">{i.qtd}</td><td className="n">{reais(i.totalCentavos)}</td>
                {aberta && <td className="n"><form action={remover}><input type="hidden" name="comanda" value={id} /><input type="hidden" name="item" value={i.id} /><button className="p-btn sm r" aria-label={`Tirar ${i.descricao}`}>Tirar</button></form></td>}
              </tr>
            ))}
            {!itens.length && <tr><td colSpan={5} style={{ color: "var(--mute)" }}>Adicione um serviço ou produto.</td></tr>}
          </tbody>
        </table>
      </div>

      {aberta ? (
        <>
          <form action={adicionar} className="p-card p-form">
            <b>Adicionar</b>
            <input type="hidden" name="comanda" value={id} />
            <div className="p-linha">
              <label>Item<select className="p-in" name="item" required>
                <optgroup label="Serviços">{cat.servicos.map((x) => <option key={x.id} value={`servico:${x.id}`}>{x.nome} · {reais(x.precoCentavos)}</option>)}</optgroup>
                <optgroup label="Produtos">{cat.produtos.map((x) => <option key={x.id} value={`produto:${x.id}`} disabled={x.estoque <= 0}>{x.nome} · {reais(x.precoCentavos)} ({x.estoque} em estoque)</option>)}</optgroup>
              </select></label>
              <label>Qtd<input className="p-in" name="qtd" type="number" min={1} defaultValue={1} /></label>
              {!sessao.profissionalId && <label>Barbeiro<select className="p-in" name="profissional" defaultValue={c.profissionalId ?? ""}><option value="">Balcão</option>{cat.profissionais.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>}
            </div>
            <button className="p-btn">Adicionar</button>
          </form>
          <form action={fechar} className="p-card p-form">
            <b>Fechar comanda</b>
            <p className="p-sub" style={{ margin: 0 }}>Divida entre as formas como quiser. A soma tem de dar {reais(c.totalCentavos)} menos o desconto.</p>
            <input type="hidden" name="comanda" value={id} />
            <div className="p-linha">
              {FORMAS.filter(([k]) => k !== "fiado" || cli).map(([k, rot], i) => (
                <label key={k}>{rot}<input className="p-in" name={k} inputMode="decimal" placeholder="0,00" defaultValue={i === 0 && c.totalCentavos ? v(c.totalCentavos) : ""} /></label>
              ))}
              <label>Desconto<input className="p-in" name="desconto" inputMode="decimal" placeholder="0,00" /></label>
            </div>
            <button className="p-btn y">Fechar comanda</button>
          </form>
        </>
      ) : (
        <div className="p-card">
          <b>Pagamentos</b>
          <table className="p-tab" style={{ marginTop: 8 }}><tbody>
            {pgs.map((p) => <tr key={p.id}><td>{FORMAS.find(([k]) => k === p.forma)?.[1] ?? p.forma}{p.status === "pendente" ? " (em aberto)" : ""}</td><td className="n">{reais(p.valorCentavos)}</td></tr>)}
            {!pgs.length && <tr><td>Coberta pelo Plano Gold.</td></tr>}
          </tbody></table>
          {cli && total > 0 && sessao.papel !== "barbeiro" && (
            <form action={nota} style={{ marginTop: 12 }}><input type="hidden" name="comanda" value={id} /><button className="p-btn sm">{notaFeita ? `Nota fiscal: ${notaFeita.status}` : "Emitir nota fiscal (NFS-e)"}</button></form>
          )}
        </div>
      )}
    </div>
  );
}
