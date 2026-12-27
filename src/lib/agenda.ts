// Agenda compartilhada entre o site e o app (mesmo domínio = mesmos dados no aparelho).
// Hoje os horários ficam salvos no aparelho e a confirmação vai pelo WhatsApp.
// Quando o back-end entrar (Supabase + Asaas), só este arquivo muda.
import { BARBEIROS, SERVICOS, VN, waLink } from "@/data/vn";

export const SEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
export const SEM_LONGO = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export type Agendamento = {
  id: string;
  servicos: string[];
  barbeiro: string; // id ou "qualquer"
  inicio: string; // ISO
  minutos: number;
  total: number;
  nome: string;
  pagamento: "local" | "pix";
  status: "aguardando" | "cancelado";
  criadoEm: string;
  origem: "site" | "app";
};

export type Perfil = { nome: string; telefone: string };

// Feriados nacionais e de Belo Horizonte em que a barbearia fecha (confirmar com o dono).
const FIXOS = ["01-01", "04-21", "05-01", "08-15", "09-07", "10-12", "11-02", "11-15", "11-20", "12-08", "12-25"];
function pascoa(ano: number) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia, 12);
}
export function feriado(d: Date) {
  const md = `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  if (FIXOS.includes(md)) return true;
  const p = pascoa(d.getFullYear()).getTime();
  const dif = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime() - p) / 86400000);
  return dif === -48 || dif === -47 || dif === -2 || dif === 60; // carnaval, sexta santa, corpus christi
}

export function proximosDias(n: number) {
  const out: Date[] = [];
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  while (out.length < n) {
    if (d.getDay() !== 0 && !feriado(d)) out.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export function horarios(dia: Date) {
  const agora = new Date();
  const fim = dia.getDay() === 6 ? 17.5 : 19.5;
  const out: string[] = [];
  for (let h = 9; h <= fim; h += 0.5) {
    const hh = Math.floor(h);
    const mm = h % 1 ? 30 : 0;
    const t = new Date(dia);
    t.setHours(hh, mm, 0, 0);
    if (t.getTime() > agora.getTime() + 30 * 60 * 1000) out.push(`${hh}:${mm ? "30" : "00"}`);
  }
  return out;
}

export function quandoTexto(d: Date) {
  const h = `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
  return `${SEM[d.getDay()]}, ${d.getDate()} de ${MES[d.getMonth()]} às ${h}`;
}

export const nomeServicos = (ids: string[]) => SERVICOS.filter((s) => ids.includes(s.id)).map((s) => s.nome).join(" + ");
export const nomeBarbeiro = (id: string) => (id === "qualquer" ? "quem estiver livre" : BARBEIROS.find((b) => b.id === id)?.nome ?? id);

export function mensagemAgendar(a: Pick<Agendamento, "servicos" | "barbeiro" | "inicio" | "nome">) {
  return (
    `Olá! Quero agendar na VN Barber:\n` +
    `• ${nomeServicos(a.servicos)}\n` +
    `• Barbeiro: ${nomeBarbeiro(a.barbeiro)}\n` +
    `• ${quandoTexto(new Date(a.inicio))}\n` +
    `Meu nome é ${a.nome.trim()}. Pode confirmar?`
  );
}

export function mensagemCancelar(a: Agendamento) {
  return `Olá! Preciso cancelar meu horário na VN Barber: ${nomeServicos(a.servicos)} com ${nomeBarbeiro(a.barbeiro)}, ${quandoTexto(new Date(a.inicio))}. Nome: ${a.nome}.`;
}

export const linkWhats = waLink;

// ---------- armazenamento no aparelho ----------
const K_AG = "vn:agendamentos";
const K_PERFIL = "vn:perfil";
const EVT = "vn:mudou";

function ler<T>(k: string, padrao: T): T {
  if (typeof window === "undefined") return padrao;
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : padrao;
  } catch {
    return padrao;
  }
}
function gravar(k: string, v: unknown) {
  localStorage.setItem(k, JSON.stringify(v));
  window.dispatchEvent(new Event(EVT));
}

export const listar = () => ler<Agendamento[]>(K_AG, []).sort((a, b) => a.inicio.localeCompare(b.inicio));
export const perfil = () => ler<Perfil>(K_PERFIL, { nome: "", telefone: "" });
export const salvarPerfil = (p: Perfil) => gravar(K_PERFIL, p);

export function salvar(a: Omit<Agendamento, "id" | "criadoEm" | "status">) {
  const novo: Agendamento = { ...a, id: Math.random().toString(36).slice(2, 10), criadoEm: new Date().toISOString(), status: "aguardando" };
  gravar(K_AG, [...listar(), novo]);
  const p = perfil();
  if (!p.nome && a.nome) salvarPerfil({ ...p, nome: a.nome.trim() });
  return novo;
}

export function cancelar(id: string) {
  gravar(K_AG, listar().map((a) => (a.id === id ? { ...a, status: "cancelado" as const } : a)));
}

export function ouvir(fn: () => void) {
  const on = () => fn();
  window.addEventListener(EVT, on);
  window.addEventListener("storage", on);
  return () => {
    window.removeEventListener(EVT, on);
    window.removeEventListener("storage", on);
  };
}

export function resumo(lista: Agendamento[]) {
  const agora = Date.now();
  const validos = lista.filter((a) => a.status !== "cancelado");
  const passados = validos.filter((a) => new Date(a.inicio).getTime() < agora);
  const proximos = validos.filter((a) => new Date(a.inicio).getTime() >= agora);
  const gasto = passados.reduce((s, a) => s + a.total, 0);
  let intervalo: number | null = null;
  if (passados.length > 1) {
    const t = passados.map((a) => new Date(a.inicio).getTime());
    intervalo = Math.round((t[t.length - 1] - t[0]) / (passados.length - 1) / 86400000);
  }
  return { passados, proximos, gasto, intervalo };
}

// Arquivo .ics para salvar o horário na agenda do celular.
export function ics(a: Agendamento) {
  const ini = new Date(a.inicio);
  const fim = new Date(ini.getTime() + a.minutos * 60000);
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const end = `${VN.endereco.rua}, ${VN.endereco.bairro}, ${VN.endereco.cidade}`;
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//VN Barber//PT", "BEGIN:VEVENT",
    `UID:${a.id}@vnbarber`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(ini)}`, `DTEND:${f(fim)}`,
    `SUMMARY:VN Barber: ${nomeServicos(a.servicos)}`, `LOCATION:${end.replace(/,/g, "\\,")}`,
    `DESCRIPTION:Com ${nomeBarbeiro(a.barbeiro)}`,
    "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", "DESCRIPTION:Seu horário na VN Barber", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}
