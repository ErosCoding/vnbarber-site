import Link from "next/link";
import { exigirEquipe } from "@/server/painel/sessao";
import { listarClientes } from "@/server/clientes/lista";
import { diaExtenso, reais0 } from "@/server/painel/catalogo";
import { utcParaLocal } from "@/server/agenda/tempo";

export const instant = false;

export default async function Clientes({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { db, sessao } = await exigirEquipe();
  const q = (await searchParams).q ?? "";
  const lista = await listarClientes(db, sessao.barbeariaId, q);
  return (
    <>
      <div className="p-topo">
        <div><h1 className="p-h1">Clientes</h1><p className="p-sub">{lista.length} {q ? "encontrados" : "mais recentes"}</p></div>
        <form style={{ display: "flex", gap: 8 }}>
          <input className="p-in" name="q" defaultValue={q} placeholder="Nome ou telefone" aria-label="Buscar cliente" />
          <button className="p-btn">Buscar</button>
        </form>
      </div>
      <div className="p-card p-wrap-tab">
        <table className="p-tab">
          <thead><tr><th>Cliente</th><th className="n">Visitas</th><th>Última visita</th><th>Próximo horário</th><th className="n">Já gastou</th></tr></thead>
          <tbody>
            {lista.map((c) => (
              <tr key={c.id}>
                <td><Link href={`/painel/clientes/${c.id}`}><b>{c.nome}</b></Link><br /><span style={{ color: "var(--mute)", fontSize: 13 }}>{c.telefone.replace(/^55(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3")}</span></td>
                <td className="n">{c.visitas}</td>
                <td>{c.ultima ? diaExtenso(utcParaLocal(new Date(c.ultima)).dia, true) : "Ainda não veio"}</td>
                <td>{c.proximo ? diaExtenso(utcParaLocal(new Date(c.proximo)).dia, true) : "-"}</td>
                <td className="n">{reais0(c.gasto)}</td>
              </tr>
            ))}
            {!lista.length && <tr><td colSpan={5} style={{ color: "var(--mute)" }}>Nenhum cliente com esse nome ou telefone.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
