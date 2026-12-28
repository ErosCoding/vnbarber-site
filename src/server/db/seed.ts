// Dados da VN Barber (fonte: src/data/vn.ts) e, no modo demo, um histórico de exemplo.
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { BARBEIROS, SERVICOS, VN } from "@/data/vn";
import * as s from "./schema";
import type { Db } from "./tipos";

// Ids fixos: a demonstração sobe igual em toda instância, e o login continua valendo entre elas.
export const idFixo = (grupo: number, n: number) => `00000000-0000-4000-8${String(grupo).padStart(3, "0")}-${String(n).padStart(12, "0")}`;

export type IdsVN = { barbeariaId: string; unidadeId: string };

export async function seedVN(db: Db, opcoes: { donoDemo?: boolean } = { donoDemo: true }): Promise<IdsVN> {
  const ja = await db.query.barbearias.findFirst({ where: eq(s.barbearias.slug, "vn-barber") });
  if (ja) {
    const u = await db.query.unidades.findFirst({ where: eq(s.unidades.barbeariaId, ja.id) });
    return { barbeariaId: ja.id, unidadeId: u!.id };
  }
  const [b] = await db.insert(s.barbearias).values({
    id: idFixo(1, 1), slug: "vn-barber", nome: VN.nome, whatsapp: VN.whatsapp,
    avaliacaoUrl: "https://search.google.com/local/writereview?placeid=VN_PLACE_ID",
  }).returning();
  const e = VN.endereco;
  const [u] = await db.insert(s.unidades).values({ id: idFixo(2, 1), barbeariaId: b.id, nome: "Dom Bosco", endereco: `${e.rua}, ${e.bairro}, ${e.cidade}/${e.uf}` }).returning();
  await db.insert(s.profissionais).values(BARBEIROS.map((p, i) => ({ id: idFixo(3, i + 1), barbeariaId: b.id, unidadeId: u.id, slug: p.id, nome: p.nome, ordem: i, salarioFixoCentavos: 0 })));
  const sv = await db.insert(s.servicos).values(SERVICOS.map((x, i) => ({
    id: idFixo(4, i + 1), barbeariaId: b.id, slug: x.id, nome: x.nome, duracaoMin: x.min, precoCentavos: x.preco * 100, aPartir: !!x.aPartir, ordem: i,
  }))).returning();
  const exp = [1, 2, 3, 4, 5].map((d) => ({ barbeariaId: b.id, diaSemana: d, abre: "09:00", fecha: "20:00" }));
  exp.push({ barbeariaId: b.id, diaSemana: 6, abre: "09:00", fecha: "18:00" });
  await db.insert(s.expedientes).values(exp);
  const cobre = sv.filter((x) => ["corte", "barba", "corte-barba"].includes(x.slug)).map((x) => x.id);
  await db.insert(s.planos).values({ id: idFixo(5, 1), barbeariaId: b.id, nome: "Plano Gold", precoCentavos: 14990, servicoIds: cobre, cotaMensal: null });
  if (opcoes.donoDemo) await db.insert(s.usuarios).values({ id: idFixo(6, 1), barbeariaId: b.id, email: "dono@vnbarber.demo", nome: "Dono da VN", senhaHash: await bcrypt.hash("vn-demo", 8), papel: "dono" });
  return { barbeariaId: b.id, unidadeId: u.id };
}

export { seedDemo } from "./demo";
