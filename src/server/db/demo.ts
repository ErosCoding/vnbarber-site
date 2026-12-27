// Histórico de exemplo para o modo demonstração: ~4 meses de agenda, caixa, Plano Gold, despesas e metas.
// Determinístico (mesma semente = mesmos dados) para a demo ficar igual a cada vez que sobe.
import { eq } from "drizzle-orm";
import * as s from "./schema";
import type { Db } from "./tipos";
import { type IdsVN, idFixo } from "./seed";
import { diaSemana, diaUtil, hhmm, hojeLocal, localParaUtc, mesDe, minutos, somarDias, utcParaLocal } from "../agenda/tempo";

const NOMES = ["Lucas", "Gabriel", "Pedro", "Matheus", "Rafael", "Gustavo", "Felipe", "Bruno", "Thiago", "Leonardo", "Rodrigo", "Diego", "André", "João", "Vinícius", "Caio", "Henrique", "Daniel", "Marcelo", "Eduardo", "Igor", "Renan", "Otávio", "Arthur", "Samuel", "Davi", "Murilo", "Enzo", "Breno", "Wesley", "Alan", "Fábio", "Ricardo", "Júlio", "Victor", "Hugo", "Paulo", "Sérgio", "Nicolas", "Heitor"];
const SOBRE = ["Silva", "Souza", "Oliveira", "Santos", "Lima", "Pereira", "Costa", "Almeida", "Ferreira", "Rodrigues", "Gomes", "Martins", "Araújo", "Ribeiro", "Barbosa", "Carvalho", "Rocha", "Moreira", "Mendes", "Teixeira"];

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export async function seedDemo(db: Db, vn: IdsVN, agora: Date) {
  const { barbeariaId } = vn;
  if ((await db.select({ id: s.clientes.id }).from(s.clientes).where(eq(s.clientes.barbeariaId, barbeariaId)).limit(1)).length) return;
  const r = rng(27122026);
  const pick = <T,>(l: T[]) => l[Math.floor(r() * l.length)];
  const hoje = hojeLocal(agora);
  const pros = await db.select().from(s.profissionais).where(eq(s.profissionais.barbeariaId, barbeariaId));
  const sv = await db.select().from(s.servicos).where(eq(s.servicos.barbeariaId, barbeariaId));
  const porSlug = (x: string) => sv.find((y) => y.slug === x)!;
  const [plano] = await db.select().from(s.planos).where(eq(s.planos.barbeariaId, barbeariaId));
  const ale = pros.find((p) => p.slug === "ale")!;
  await db.update(s.profissionais).set({ salarioFixoCentavos: 150000 }).where(eq(s.profissionais.barbeariaId, barbeariaId));
  await db.insert(s.regrasComissao).values({ barbeariaId, profissionalId: ale.id, servicoId: porSlug("corte-barba").id, tipo: "servico", pct: 55 });

  const produtos = await db.insert(s.produtos).values([
    { barbeariaId, nome: "Pomada modeladora", precoCentavos: 4500, custoCentavos: 1800, estoque: 12, estoqueMinimo: 4 },
    { barbeariaId, nome: "Óleo para barba", precoCentavos: 3900, custoCentavos: 1500, estoque: 3, estoqueMinimo: 4 },
    { barbeariaId, nome: "Shampoo para barba", precoCentavos: 4900, custoCentavos: 2000, estoque: 9, estoqueMinimo: 3 },
    { barbeariaId, nome: "Balm pós-barba", precoCentavos: 4200, custoCentavos: 1600, estoque: 7, estoqueMinimo: 3 },
    { barbeariaId, nome: "Cera matte", precoCentavos: 3500, custoCentavos: 1400, estoque: 2, estoqueMinimo: 3 },
    { barbeariaId, nome: "Minoxidil 60 ml", precoCentavos: 8900, custoCentavos: 4500, estoque: 5, estoqueMinimo: 2 },
  ]).returning();

  // Clientes: ritmo de volta, barbeiro preferido e alguns que pararam de vir.
  const perfis = Array.from({ length: 440 }, (_, i) => ({
    nome: `${NOMES[i % NOMES.length]} ${SOBRE[(i * 7 + Math.floor(i / NOMES.length)) % SOBRE.length]}`,
    telefone: `55009${String(10000000 + i * 7919).slice(-8)}`, // DDD 00 não existe: nenhum número de verdade
    ritmo: 14 + Math.floor(r() * 24),
    pro: pick(pros).id,
    parou: i % 15 === 4 ? 45 + Math.floor(r() * 25) : 0,
    gold: i < 7,
    pacote: pick(["corte", "corte", "corte", "corte-barba", "corte-barba", "completo", "barba"]),
  }));
  const clientes = await db.insert(s.clientes).values(perfis.map((p, i) => ({ id: idFixo(7, i + 1), barbeariaId, nome: p.nome, telefone: p.telefone, criadoEm: new Date(agora.getTime() - Math.floor(r() * 130) * 86400000) }))).returning();

  // Ocupação por barbeiro e dia, em blocos de 30 min.
  const ocupado = new Map<string, Set<number>>();
  const livre = (pro: string, dia: string, ini: number, dur: number) => {
    const k = `${pro}|${dia}`;
    const set = ocupado.get(k) ?? new Set<number>();
    const fecha = diaSemana(dia) === 6 ? 18 * 60 : 20 * 60;
    if (ini + dur > fecha) return false;
    for (let m = ini; m < ini + dur; m += 30) if (set.has(m)) return false;
    for (let m = ini; m < ini + dur; m += 30) set.add(m);
    ocupado.set(k, set);
    return true;
  };

  type Ag = typeof s.agendamentos.$inferInsert & { _sv: typeof sv; _cli: number; _passado: boolean };
  const ags: Ag[] = [];
  const inicio = somarDias(hoje, -118);
  clientes.forEach((c, ci) => {
    const p = perfis[ci];
    let dia = somarDias(inicio, Math.floor(r() * p.ritmo));
    const fimHistorico = p.parou ? somarDias(hoje, -p.parou) : somarDias(hoje, 7);
    while (dia <= fimHistorico) {
      if (diaUtil(dia)) {
        const lista = [porSlug(p.pacote)];
        if (r() < 0.06) lista.push(porSlug(pick(["sobrancelha", "limpeza", "acabamento"])));
        const dur = lista.reduce((t, x) => t + x.duracaoMin, 0);
        const durBloco = Math.ceil(dur / 30) * 30;
        const pro = r() < 0.8 ? p.pro : pick(pros).id;
        for (let tent = 0; tent < 8; tent++) {
          const ini = 9 * 60 + Math.floor(r() * 21) * 30;
          if (!livre(pro, dia, ini, durBloco)) continue;
          const i0 = localParaUtc(dia, hhmm(ini));
          const passado = i0.getTime() + dur * 60000 < agora.getTime();
          const futuro = i0.getTime() > agora.getTime();
          const status: s.StatusAgendamento = passado ? (r() < 0.04 ? "faltou" : "concluido") : futuro ? (r() < 0.4 ? "confirmado" : "agendado") : "chegou";
          ags.push({
            id: idFixo(8, ags.length + 1), barbeariaId, profissionalId: pro, clienteId: c.id, inicio: i0, fim: new Date(i0.getTime() + dur * 60000), status,
            origem: pick(["painel", "painel", "painel", "site", "site", "app", "ia"]), valorCentavos: lista.reduce((t, x) => t + x.precoCentavos, 0),
            criadoEm: new Date(i0.getTime() - (1 + Math.floor(r() * 6)) * 86400000), lembreteEm: passado ? new Date(i0.getTime() - 7200000) : null,
            _sv: lista, _cli: ci, _passado: passado,
          });
          break;
        }
      }
      dia = somarDias(dia, Math.max(7, p.ritmo + Math.floor(r() * 7) - 3));
    }
  });

  for (let i = 0; i < ags.length; i += 400) {
    const parte = ags.slice(i, i + 400);
    const feitos = await db.insert(s.agendamentos).values(parte.map(({ _sv, _cli, _passado, ...a }) => { void _sv; void _cli; void _passado; return a; })).returning({ id: s.agendamentos.id });
    await db.insert(s.agendamentoServicos).values(parte.flatMap((a, j) => a._sv.map((x) => ({ agendamentoId: feitos[j].id, servicoId: x.id, precoCentavos: x.precoCentavos, duracaoMin: x.duracaoMin }))));
    parte.forEach((a, j) => ((a as Ag & { id?: string }).id = feitos[j].id));
  }

  // Plano Gold: 7 assinantes (1 atrasado), cobrados todo mês pelo Asaas.
  const golds = clientes.filter((_, i) => perfis[i].gold);
  const assinaturas = await db.insert(s.assinaturas).values(golds.map((c, i) => ({ barbeariaId, planoId: plano.id, clienteId: c.id, status: i === 6 ? ("inadimplente" as const) : ("ativa" as const), asaasId: `sub_demo_${i}`, desde: somarDias(hoje, -110) }))).returning();
  const pgAss: (typeof s.pagamentos.$inferInsert)[] = [];
  for (const a of assinaturas) for (let m = 0; m < 4; m++) {
    const quando = localParaUtc(somarDias(hoje, -110 + m * 30), "10:00");
    if (quando > agora || (a.status === "inadimplente" && m === 3)) continue;
    pgAss.push({ barbeariaId, assinaturaId: a.id, clienteId: a.clienteId, forma: "asaas", valorCentavos: plano.precoCentavos, status: "confirmado", asaasId: `pay_demo_${a.id.slice(0, 8)}_${m}`, criadoEm: quando, confirmadoEm: quando });
  }
  if (pgAss.length) await db.insert(s.pagamentos).values(pgAss);
  const goldIds = new Set(golds.filter((_, i) => i !== 6).map((c) => c.id));

  // Caixa: cada atendimento concluído vira comanda fechada com pagamento.
  const concluidos = ags.filter((a) => a.status === "concluido") as (Ag & { id: string })[];
  for (let i = 0; i < concluidos.length; i += 300) {
    const parte = concluidos.slice(i, i + 300);
    const extras = parte.map(() => (r() < 0.12 ? pick(produtos) : null));
    const linhas = parte.map((a, j) => {
      const coberto = goldIds.has(a.clienteId);
      const servs = a._sv.reduce((t, x) => t + (coberto && plano.servicoIds.includes(x.id) ? 0 : x.precoCentavos), 0);
      return { id: idFixo(9, i + j + 1), barbeariaId, agendamentoId: a.id, clienteId: a.clienteId, profissionalId: a.profissionalId, status: "fechada" as const, totalCentavos: servs + (extras[j]?.precoCentavos ?? 0), abertaEm: a.inicio, fechadaEm: a.fim };
    });
    const cmds = await db.insert(s.comandas).values(linhas).returning();
    await db.insert(s.itensComanda).values(parte.flatMap((a, j) => {
      const coberto = goldIds.has(a.clienteId);
      const its: (typeof s.itensComanda.$inferInsert)[] = a._sv.map((x) => {
        const cob = coberto && plano.servicoIds.includes(x.id);
        return { barbeariaId, comandaId: cmds[j].id, tipo: "servico" as const, servicoId: x.id, profissionalId: a.profissionalId, descricao: cob ? `${x.nome} (Plano Gold)` : x.nome, qtd: 1, precoUnitCentavos: x.precoCentavos, totalCentavos: cob ? 0 : x.precoCentavos, cobertoPlano: cob };
      });
      const e = extras[j];
      if (e) its.push({ barbeariaId, comandaId: cmds[j].id, tipo: "produto", produtoId: e.id, profissionalId: a.profissionalId, descricao: e.nome, qtd: 1, precoUnitCentavos: e.precoCentavos, totalCentavos: e.precoCentavos });
      return its;
    }));
    const pgs = cmds.filter((c) => c.totalCentavos > 0).map((c) => {
      const fiado = r() < 0.02;
      return { barbeariaId, comandaId: c.id, clienteId: c.clienteId, forma: fiado ? ("fiado" as const) : pick(["pix", "pix", "pix", "pix", "pix", "credito", "credito", "debito", "debito", "dinheiro"] as const), valorCentavos: c.totalCentavos, status: fiado ? ("pendente" as const) : ("confirmado" as const), criadoEm: c.fechadaEm!, confirmadoEm: fiado ? null : c.fechadaEm };
    });
    if (pgs.length) await db.insert(s.pagamentos).values(pgs);
  }

  // Despesas fixas de cada mês e metas do mês atual.
  const meses = [...new Set([somarDias(hoje, -118), somarDias(hoje, -90), somarDias(hoje, -60), somarDias(hoje, -30), hoje].map(mesDe))];
  const desp: (typeof s.lancamentos.$inferInsert)[] = [];
  for (const m of meses) {
    const atual = m === mesDe(hoje);
    for (const [cat, desc, v, d] of [["Aluguel", "Aluguel da loja", 350000, "05"], ["Energia e água", "Cemig e Copasa", 52000, "12"], ["Internet e telefone", "Internet", 15000, "15"], ["Contador", "Honorários do contador", 40000, "20"], ["Marketing", "Anúncios no Instagram", 30000, "10"]] as const) {
      const dia = `${m}-${d}`;
      desp.push({ barbeariaId, tipo: "despesa", categoria: cat, descricao: `${desc} (${m.slice(5)}/${m.slice(0, 4)})`, valorCentavos: v, competencia: dia, vencimento: dia, pagoEm: atual && dia > hoje ? null : dia });
    }
  }
  const prox = mesDe(somarDias(`${mesDe(hoje)}-28`, 7));
  desp.push({ barbeariaId, tipo: "despesa", categoria: "Aluguel", descricao: `Aluguel da loja (${prox.slice(5)}/${prox.slice(0, 4)})`, valorCentavos: 350000, competencia: `${prox}-05`, vencimento: `${prox}-05`, pagoEm: null });
  desp.push({ barbeariaId, tipo: "despesa", categoria: "Compra de produtos", descricao: "Fornecedor de pomadas e óleos", valorCentavos: 86000, competencia: hoje, vencimento: somarDias(hoje, 3), pagoEm: null });
  await db.insert(s.lancamentos).values(desp);
  const mes = mesDe(hoje);
  await db.insert(s.metas).values([
    { barbeariaId, profissionalId: null, mes, tipo: "faturamento", alvo: 3800000 },
    ...pros.map((p) => ({ barbeariaId, profissionalId: p.id, mes, tipo: "atendimentos" as const, alvo: 95 })),
    { barbeariaId, profissionalId: null, mes, tipo: "produtos", alvo: 40 },
  ]);

  // Algumas mensagens recentes, como sairiam do sistema.
  const recentes = ags.filter((a) => Math.abs(a.inicio.getTime() - agora.getTime()) < 3 * 86400000).slice(0, 14);
  if (recentes.length) await db.insert(s.mensagens).values(recentes.map((a) => ({
    barbeariaId, telefone: clientes[a._cli].telefone, direcao: "saida" as const, tipo: a.inicio < agora ? "lembrete" : "confirmacao",
    texto: a.inicio < agora ? `${clientes[a._cli].nome.split(" ")[0]}, passando para lembrar: hoje às ${utcParaLocal(a.inicio).hhmm} na VN Barber.` : `Fala, ${clientes[a._cli].nome.split(" ")[0]}! Seu horário na VN Barber está marcado.`,
    status: "simulado" as const, criadoEm: new Date(Math.min(agora.getTime(), a.inicio.getTime() - 7200000)),
  })));
  void minutos;
}
