// Textos que a barbearia manda no WhatsApp. Curtos, no tom da VN, sem travessão.
const SEM = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function quando(d: Date) {
  const l = new Date(d.getTime() - 3 * 3600_000);
  const h = `${String(l.getUTCHours()).padStart(2, "0")}:${String(l.getUTCMinutes()).padStart(2, "0")}`;
  return `${SEM[l.getUTCDay()]}, ${l.getUTCDate()} de ${MES[l.getUTCMonth()]} às ${h}`;
}
const primeiro = (nome: string) => nome.trim().split(/\s+/)[0] || "tudo bem";

export const textoConfirmacao = (p: { nome: string; servicos: string; barbeiro: string; inicio: Date }) =>
  `Fala, ${primeiro(p.nome)}! Seu horário na VN Barber está marcado: ${p.servicos} com ${p.barbeiro}, ${quando(p.inicio)}. Para remarcar ou cancelar, é só responder aqui ou abrir o app da VN.`;

export const textoLembrete = (p: { nome: string; barbeiro: string; inicio: Date }) =>
  `${primeiro(p.nome)}, passando para lembrar: hoje às ${quando(p.inicio).split(" às ")[1]} com ${p.barbeiro} na VN Barber (Av. Abílio Machado, 829). Se não puder vir, responda aqui para liberar o horário.`;

export const textoAvaliacao = (p: { nome: string; link: string }) =>
  `Valeu pela visita, ${primeiro(p.nome)}! Se curtiu o resultado, deixa sua avaliação no Google? Ajuda demais a VN: ${p.link}`;

export const textoRecompra = (p: { nome: string; dias: number; link: string }) =>
  `E aí, ${primeiro(p.nome)}! Já faz ${p.dias} dias desde o seu último corte na VN. Bora deixar na régua? Escolha o horário aqui: ${p.link}`;

export const textoCancelado = (p: { nome: string; inicio: Date }) =>
  `${primeiro(p.nome)}, seu horário de ${quando(p.inicio)} na VN Barber foi cancelado. Quando quiser marcar de novo, é só chamar.`;
