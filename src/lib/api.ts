// Agenda no servidor (plataforma própria). Liga com NEXT_PUBLIC_AGENDA_API=1.
export const API_LIGADA = process.env.NEXT_PUBLIC_AGENDA_API === "1";
export const PIX_LIGADO = process.env.NEXT_PUBLIC_PIX === "1";

export const diaIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

async function chamar<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) }, cache: "no-store" });
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(dados.erro ?? "Não deu certo. Tente de novo."), { status: r.status, motivo: dados.motivo });
  return dados as T;
}

export const apiHorarios = (dia: string, servicos: string[], barbeiro: string) =>
  chamar<{ horarios: string[] }>(`/api/disponibilidade?dia=${dia}&servicos=${servicos.join(",")}&barbeiro=${barbeiro}`).then((r) => r.horarios);

export type Criado = { id: string; inicio: string; fim: string; barbeiro: string; total: number; pix: { link: string; valorCentavos: number } | null };
export const apiAgendar = (p: { servicos: string[]; barbeiro: string; dia: string; hora: string; nome: string; telefone: string; origem: "site" | "app"; pagamento: "local" | "pix"; cpf?: string }) =>
  chamar<Criado>("/api/agendamentos", { method: "POST", body: JSON.stringify(p) });

export type Meus = {
  cliente: { nome: string; telefone: string };
  ficha: { visitas: number; ultimaVisita: string | null; intervaloMedioDias: number | null; gastoCentavos: number; faltas: number };
  assinatura: { status: string } | null;
  horarios: { id: string; inicio: string; fim: string; status: string; total: number; barbeiro: string; barbeiroSlug: string; servicos: { slug: string; nome: string }[] }[];
};
export const apiMeus = () => chamar<Meus>("/api/cliente/agendamentos");
export const apiPedirCodigo = (telefone: string) => chamar<{ ok: true; demo?: string }>("/api/cliente/codigo", { method: "POST", body: JSON.stringify({ telefone }) });
export const apiEntrar = (telefone: string, codigo: string) => chamar<{ ok: true; nome: string }>("/api/cliente/entrar", { method: "POST", body: JSON.stringify({ telefone, codigo }) });
export const apiSair = () => chamar("/api/cliente/sair", { method: "POST" });
export const apiCancelar = (id: string) => chamar(`/api/cliente/agendamentos/${id}`, { method: "DELETE" });
