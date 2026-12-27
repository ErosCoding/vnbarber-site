import Link from "next/link";

export default function NaoAchou() {
  return (
    <div className="p-grid" style={{ maxWidth: 520 }}>
      <h1 className="p-h1">Não encontrado</h1>
      <p className="p-sub" style={{ margin: 0 }}>Esse horário, cliente ou comanda não existe mais. Na demonstração, os dados voltam ao original de tempos em tempos.</p>
      <Link className="p-btn y" href="/painel" style={{ justifySelf: "start" }}>Voltar para a agenda</Link>
    </div>
  );
}
