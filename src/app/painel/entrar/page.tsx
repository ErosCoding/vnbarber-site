import FormEntrar from "./FormEntrar";

export default function Entrar() {
  const demo = !process.env.DATABASE_URL;
  return (
    <div style={{ maxWidth: 400, margin: "8vh auto 0", display: "grid", gap: 18 }}>
      <h1 className="p-h1">Entrar no painel</h1>
      <p className="p-sub" style={{ margin: 0 }}>Agenda, caixa e clientes da VN Barber.</p>
      <FormEntrar demo={demo} />
    </div>
  );
}
