import Link from "next/link";
import { mesExtenso } from "@/server/painel/catalogo";

const mover = (mes: string, n: number) => {
  const d = new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)) - 1 + n, 15));
  return d.toISOString().slice(0, 7);
};

export default function MesNav({ mes, base }: { mes: string; base: string }) {
  return (
    <div className="ag-nav">
      <Link className="p-btn sm" href={`${base}?mes=${mover(mes, -1)}`} aria-label="Mês anterior">‹</Link>
      <span className="ag-dia" style={{ minWidth: 210 }}>{mesExtenso(mes)}</span>
      <Link className="p-btn sm" href={`${base}?mes=${mover(mes, 1)}`} aria-label="Próximo mês">›</Link>
    </div>
  );
}
