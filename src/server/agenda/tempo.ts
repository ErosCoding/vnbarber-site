// Datas no fuso da barbearia (Brasília, -03:00 fixo desde 2019). "dia" = "AAAA-MM-DD", "hhmm" = "HH:MM".
export const OFFSET = "-03:00";
const OFF_MS = -3 * 3600_000;

export const localParaUtc = (dia: string, hhmm: string) => new Date(`${dia}T${hhmm}:00${OFFSET}`);

export function utcParaLocal(d: Date) {
  const l = new Date(d.getTime() + OFF_MS);
  const iso = l.toISOString();
  return { dia: iso.slice(0, 10), hhmm: iso.slice(11, 16) };
}

export const hojeLocal = (agora = new Date()) => utcParaLocal(agora).dia;

export function somarDias(dia: string, n: number) {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const diaSemana = (dia: string) => new Date(`${dia}T12:00:00Z`).getUTCDay();
export const minutos = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
export const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
export const mesDe = (dia: string) => dia.slice(0, 7);

export function diasDoMes(mes: string) {
  const [a, m] = mes.split("-").map(Number);
  const n = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => `${mes}-${String(i + 1).padStart(2, "0")}`);
}

// Feriados nacionais e de Belo Horizonte em que a barbearia fecha (confirmar com o dono).
const FIXOS = ["01-01", "04-21", "05-01", "08-15", "09-07", "10-12", "11-02", "11-15", "11-20", "12-08", "12-25"];

export function pascoa(ano: number) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

export function ehFeriado(dia: string) {
  if (FIXOS.includes(dia.slice(5))) return true;
  const p = pascoa(Number(dia.slice(0, 4)));
  const dif = Math.round((Date.parse(`${dia}T12:00:00Z`) - Date.parse(`${p}T12:00:00Z`)) / 86400000);
  return dif === -48 || dif === -47 || dif === -2 || dif === 60; // carnaval, sexta santa, corpus christi
}

export const diaUtil = (dia: string) => diaSemana(dia) !== 0 && !ehFeriado(dia);
