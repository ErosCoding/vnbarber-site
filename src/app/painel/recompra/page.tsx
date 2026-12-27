import Link from "next/link";
import { exigirEquipe } from "@/server/painel/sessao";
import { clientesSumindo } from "@/server/crescimento/recompra";
import { reais0 } from "@/server/painel/catalogo";
import { chamarSumidos } from "../acoes-gestao";

export const instant = false;

export default async function Recompra({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string }> }) {
  const { db, sessao } = await exigirEquipe({ gestao: true });
  const sp = await searchParams;
  const l = await clientesSumindo(db, sessao.barbeariaId);
  const valor = l.reduce((t, c) => t + Math.round(c.gastoCentavos / Math.max(1, c.visitas)), 0);
  return (
    <>
      <div className="p-topo"><div><h1 className="p-h1">Recompra</h1><p className="p-sub">{l.length} clientes passaram do ritmo de costume e ainda não marcaram. Se cada um voltar uma vez, são cerca de {reais0(valor)}.</p></div></div>
      {sp.erro && <p className="p-erro" role="alert" style={{ marginBottom: 14 }}>{sp.erro}</p>}
      {sp.ok && <p className="p-ok" role="status" style={{ marginBottom: 14 }}>{sp.ok}</p>}
      <form action={chamarSumidos} className="p-card p-wrap-tab">
        <table className="p-tab">
          <thead><tr><th><span className="sr-only">Chamar</span></th><th>Cliente</th><th className="n">Costuma voltar</th><th className="n">Sem vir há</th><th className="n">Já gastou</th><th>Último convite</th></tr></thead>
          <tbody>
            {l.map((c) => (
              <tr key={c.clienteId}>
                <td><input type="checkbox" name="cliente" value={c.clienteId} defaultChecked={c.ultimaMensagemDias == null || c.ultimaMensagemDias >= 30} disabled={c.ultimaMensagemDias != null && c.ultimaMensagemDias < 30} aria-label={`Chamar ${c.nome}`} /></td>
                <td><Link href={`/painel/clientes/${c.clienteId}`}><b>{c.nome}</b></Link></td>
                <td className="n">a cada {c.intervaloMedioDias} dias</td>
                <td className="n">{c.diasSemVir} dias</td>
                <td className="n">{reais0(c.gastoCentavos)}</td>
                <td>{c.ultimaMensagemDias == null ? "Nunca" : `há ${c.ultimaMensagemDias} dias`}</td>
              </tr>
            ))}
            {!l.length && <tr><td colSpan={6} style={{ color: "var(--mute)" }}>Ninguém sumido agora.</td></tr>}
          </tbody>
        </table>
        {!!l.length && <button className="p-btn y" style={{ marginTop: 12 }}>Chamar no WhatsApp os marcados</button>}
        <p className="p-sub" style={{ fontSize: 14 }}>A mensagem convida para marcar pelo app. Quem recebeu convite nos últimos 30 dias fica de fora.</p>
      </form>
    </>
  );
}
