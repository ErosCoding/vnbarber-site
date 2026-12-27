// Esquema da plataforma. Toda tabela de negócio tem barbearia_id (várias barbearias desde o começo).
// Dinheiro em centavos. Horários em timestamptz; a barbearia usa o fuso de Brasília (-03:00).
import { sql } from "drizzle-orm";
import { boolean, date, integer, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

const id = () => uuid("id").primaryKey().default(sql`gen_random_uuid()`);
const criadoEm = () => timestamp("criado_em", { withTimezone: true }).notNull().defaultNow();
const barbeariaId = () => uuid("barbearia_id").notNull().references(() => barbearias.id, { onDelete: "cascade" });
const ts = (n: string) => timestamp(n, { withTimezone: true });

export const barbearias = pgTable("barbearias", {
  id: id(),
  slug: text("slug").notNull().unique(),
  nome: text("nome").notNull(),
  whatsapp: text("whatsapp"),
  comissaoServicoPct: integer("comissao_servico_pct").notNull().default(50),
  comissaoProdutoPct: integer("comissao_produto_pct").notNull().default(10),
  avaliacaoUrl: text("avaliacao_url"),
  asaasWalletId: text("asaas_wallet_id"),
  criadoEm: criadoEm(),
});

export const unidades = pgTable("unidades", {
  id: id(),
  barbeariaId: barbeariaId(),
  nome: text("nome").notNull(),
  endereco: text("endereco"),
});

export const profissionais = pgTable("profissionais", {
  id: id(),
  barbeariaId: barbeariaId(),
  unidadeId: uuid("unidade_id").references(() => unidades.id),
  slug: text("slug").notNull(),
  nome: text("nome").notNull(),
  ativo: boolean("ativo").notNull().default(true),
  ordem: integer("ordem").notNull().default(0),
  salarioFixoCentavos: integer("salario_fixo_centavos").notNull().default(0),
}, (t) => [unique().on(t.barbeariaId, t.slug)]);

export const servicos = pgTable("servicos", {
  id: id(),
  barbeariaId: barbeariaId(),
  slug: text("slug").notNull(),
  nome: text("nome").notNull(),
  duracaoMin: integer("duracao_min").notNull(),
  precoCentavos: integer("preco_centavos").notNull(),
  aPartir: boolean("a_partir").notNull().default(false),
  ativo: boolean("ativo").notNull().default(true),
  ordem: integer("ordem").notNull().default(0),
}, (t) => [unique().on(t.barbeariaId, t.slug)]);

// dia_semana: 0 = domingo ... 6 = sábado. profissional_id nulo = vale para a loja toda.
export const expedientes = pgTable("expedientes", {
  id: id(),
  barbeariaId: barbeariaId(),
  profissionalId: uuid("profissional_id").references(() => profissionais.id, { onDelete: "cascade" }),
  diaSemana: integer("dia_semana").notNull(),
  abre: text("abre").notNull(),
  fecha: text("fecha").notNull(),
});

export const bloqueios = pgTable("bloqueios", {
  id: id(),
  barbeariaId: barbeariaId(),
  profissionalId: uuid("profissional_id").references(() => profissionais.id, { onDelete: "cascade" }),
  inicio: ts("inicio").notNull(),
  fim: ts("fim").notNull(),
  motivo: text("motivo"),
  criadoEm: criadoEm(),
});

export const clientes = pgTable("clientes", {
  id: id(),
  barbeariaId: barbeariaId(),
  nome: text("nome").notNull(),
  telefone: text("telefone").notNull(),
  email: text("email"),
  cpf: text("cpf"),
  observacoes: text("observacoes"),
  asaasId: text("asaas_id"),
  criadoEm: criadoEm(),
}, (t) => [unique().on(t.barbeariaId, t.telefone)]);

export const STATUS_AGENDAMENTO = ["agendado", "confirmado", "chegou", "concluido", "faltou", "cancelado"] as const;
export type StatusAgendamento = (typeof STATUS_AGENDAMENTO)[number];

export const agendamentos = pgTable("agendamentos", {
  id: id(),
  barbeariaId: barbeariaId(),
  profissionalId: uuid("profissional_id").notNull().references(() => profissionais.id),
  clienteId: uuid("cliente_id").notNull().references(() => clientes.id),
  inicio: ts("inicio").notNull(),
  fim: ts("fim").notNull(),
  status: text("status").$type<StatusAgendamento>().notNull().default("agendado"),
  origem: text("origem").notNull().default("site"),
  valorCentavos: integer("valor_centavos").notNull().default(0),
  sinalCentavos: integer("sinal_centavos").notNull().default(0),
  observacao: text("observacao"),
  lembreteEm: ts("lembrete_em"),
  canceladoEm: ts("cancelado_em"),
  criadoEm: criadoEm(),
});

export const agendamentoServicos = pgTable("agendamento_servicos", {
  id: id(),
  agendamentoId: uuid("agendamento_id").notNull().references(() => agendamentos.id, { onDelete: "cascade" }),
  servicoId: uuid("servico_id").notNull().references(() => servicos.id),
  precoCentavos: integer("preco_centavos").notNull(),
  duracaoMin: integer("duracao_min").notNull(),
});

export const usuarios = pgTable("usuarios", {
  id: id(),
  barbeariaId: barbeariaId(),
  email: text("email").notNull().unique(),
  nome: text("nome").notNull(),
  senhaHash: text("senha_hash").notNull(),
  papel: text("papel").$type<"dono" | "gerente" | "barbeiro">().notNull(),
  profissionalId: uuid("profissional_id").references(() => profissionais.id),
  criadoEm: criadoEm(),
});

export const codigosAcesso = pgTable("codigos_acesso", {
  id: id(),
  barbeariaId: barbeariaId(),
  telefone: text("telefone").notNull(),
  codigoHash: text("codigo_hash").notNull(),
  expiraEm: ts("expira_em").notNull(),
  tentativas: integer("tentativas").notNull().default(0),
  usadoEm: ts("usado_em"),
  criadoEm: criadoEm(),
});

export const comandas = pgTable("comandas", {
  id: id(),
  barbeariaId: barbeariaId(),
  agendamentoId: uuid("agendamento_id").unique().references(() => agendamentos.id),
  clienteId: uuid("cliente_id").references(() => clientes.id),
  profissionalId: uuid("profissional_id").references(() => profissionais.id),
  status: text("status").$type<"aberta" | "fechada" | "cancelada">().notNull().default("aberta"),
  totalCentavos: integer("total_centavos").notNull().default(0),
  descontoCentavos: integer("desconto_centavos").notNull().default(0),
  abertaEm: criadoEm(),
  fechadaEm: ts("fechada_em"),
});

export const itensComanda = pgTable("itens_comanda", {
  id: id(),
  barbeariaId: barbeariaId(),
  comandaId: uuid("comanda_id").notNull().references(() => comandas.id, { onDelete: "cascade" }),
  tipo: text("tipo").$type<"servico" | "produto">().notNull(),
  servicoId: uuid("servico_id").references(() => servicos.id),
  produtoId: uuid("produto_id").references(() => produtos.id),
  profissionalId: uuid("profissional_id").references(() => profissionais.id),
  descricao: text("descricao").notNull(),
  qtd: integer("qtd").notNull().default(1),
  precoUnitCentavos: integer("preco_unit_centavos").notNull(),
  totalCentavos: integer("total_centavos").notNull(),
  cobertoPlano: boolean("coberto_plano").notNull().default(false),
});

export const FORMAS = ["dinheiro", "pix", "credito", "debito", "fiado", "plano", "asaas"] as const;
export type Forma = (typeof FORMAS)[number];

export const pagamentos = pgTable("pagamentos", {
  id: id(),
  barbeariaId: barbeariaId(),
  comandaId: uuid("comanda_id").references(() => comandas.id),
  agendamentoId: uuid("agendamento_id").references(() => agendamentos.id),
  assinaturaId: uuid("assinatura_id"),
  clienteId: uuid("cliente_id").references(() => clientes.id),
  forma: text("forma").$type<Forma>().notNull(),
  valorCentavos: integer("valor_centavos").notNull(),
  status: text("status").$type<"pendente" | "confirmado" | "estornado" | "vencido">().notNull().default("confirmado"),
  asaasId: text("asaas_id").unique(),
  link: text("link"),
  criadoEm: criadoEm(),
  confirmadoEm: ts("confirmado_em"),
});

export const planos = pgTable("planos", {
  id: id(),
  barbeariaId: barbeariaId(),
  nome: text("nome").notNull(),
  precoCentavos: integer("preco_centavos").notNull(),
  servicoIds: uuid("servico_ids").array().notNull(),
  cotaMensal: integer("cota_mensal"), // nulo = ilimitado
  ativo: boolean("ativo").notNull().default(true),
});

export const assinaturas = pgTable("assinaturas", {
  id: id(),
  barbeariaId: barbeariaId(),
  planoId: uuid("plano_id").notNull().references(() => planos.id),
  clienteId: uuid("cliente_id").notNull().references(() => clientes.id),
  status: text("status").$type<"pendente" | "ativa" | "inadimplente" | "cancelada">().notNull().default("pendente"),
  asaasId: text("asaas_id").unique(),
  desde: date("desde").notNull().defaultNow(),
  criadoEm: criadoEm(),
});

export const usoAssinatura = pgTable("uso_assinatura", {
  id: id(),
  assinaturaId: uuid("assinatura_id").notNull().references(() => assinaturas.id, { onDelete: "cascade" }),
  itemComandaId: uuid("item_comanda_id").notNull().references(() => itensComanda.id, { onDelete: "cascade" }),
  mes: text("mes").notNull(),
  criadoEm: criadoEm(),
});

export const regrasComissao = pgTable("regras_comissao", {
  id: id(),
  barbeariaId: barbeariaId(),
  profissionalId: uuid("profissional_id").references(() => profissionais.id, { onDelete: "cascade" }),
  servicoId: uuid("servico_id").references(() => servicos.id, { onDelete: "cascade" }),
  tipo: text("tipo").$type<"servico" | "produto">().notNull(),
  pct: integer("pct").notNull(),
});

export const produtos = pgTable("produtos", {
  id: id(),
  barbeariaId: barbeariaId(),
  nome: text("nome").notNull(),
  precoCentavos: integer("preco_centavos").notNull(),
  custoCentavos: integer("custo_centavos").notNull().default(0),
  estoque: integer("estoque").notNull().default(0),
  estoqueMinimo: integer("estoque_minimo").notNull().default(0),
  ativo: boolean("ativo").notNull().default(true),
});

export const movimentosEstoque = pgTable("movimentos_estoque", {
  id: id(),
  barbeariaId: barbeariaId(),
  produtoId: uuid("produto_id").notNull().references(() => produtos.id, { onDelete: "cascade" }),
  qtd: integer("qtd").notNull(),
  motivo: text("motivo").$type<"venda" | "compra" | "ajuste">().notNull(),
  refId: uuid("ref_id"),
  criadoEm: criadoEm(),
});

export const lancamentos = pgTable("lancamentos", {
  id: id(),
  barbeariaId: barbeariaId(),
  tipo: text("tipo").$type<"receita" | "despesa">().notNull(),
  categoria: text("categoria").notNull(),
  descricao: text("descricao").notNull(),
  valorCentavos: integer("valor_centavos").notNull(),
  competencia: date("competencia").notNull(),
  vencimento: date("vencimento"),
  pagoEm: date("pago_em"),
  refTipo: text("ref_tipo"),
  refId: uuid("ref_id"),
  criadoEm: criadoEm(),
});

export const metas = pgTable("metas", {
  id: id(),
  barbeariaId: barbeariaId(),
  profissionalId: uuid("profissional_id").references(() => profissionais.id, { onDelete: "cascade" }),
  mes: text("mes").notNull(),
  tipo: text("tipo").$type<"faturamento" | "atendimentos" | "produtos">().notNull(),
  alvo: integer("alvo").notNull(),
});

export const mensagens = pgTable("mensagens", {
  id: id(),
  barbeariaId: barbeariaId(),
  telefone: text("telefone").notNull(),
  direcao: text("direcao").$type<"saida" | "entrada">().notNull(),
  tipo: text("tipo").notNull(),
  texto: text("texto").notNull(),
  refId: uuid("ref_id"),
  status: text("status").$type<"enviado" | "simulado" | "erro" | "recebido">().notNull(),
  dados: jsonb("dados"),
  criadoEm: criadoEm(),
});

export const notas = pgTable("notas", {
  id: id(),
  barbeariaId: barbeariaId(),
  comandaId: uuid("comanda_id").notNull().references(() => comandas.id),
  asaasId: text("asaas_id"),
  status: text("status").notNull(),
  valorCentavos: integer("valor_centavos").notNull(),
  criadoEm: criadoEm(),
});
