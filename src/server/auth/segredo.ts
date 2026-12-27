// Segredo das sessões. Em produção, defina SESSAO_SEGREDO (32+ caracteres).
export function segredo() {
  const v = process.env.SESSAO_SEGREDO;
  if (!v && process.env.DATABASE_URL) throw new Error("Defina SESSAO_SEGREDO para usar o banco de verdade.");
  return new TextEncoder().encode(v || "vn-demo-segredo-nao-usar-em-producao-000000");
}
