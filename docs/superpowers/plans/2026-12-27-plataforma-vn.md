# Plataforma VN (agenda, dinheiro, gestão, crescimento) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar a agenda em localStorage por uma plataforma própria (várias barbearias, VN primeiro) com agenda, comanda, caixa, comissões, Asaas, Plano Gold, gestão e IA no WhatsApp, tudo testado.

**Architecture:** Next.js 16 no mesmo repo do site. Código de servidor em `src/server/` (serviços puros + Drizzle). Banco Postgres via `DATABASE_URL`; sem ele, PGlite em memória com dados de demonstração (modo demo, com faixa avisando). Rotas em `src/app/api/*` e telas da equipe em `src/app/painel/*`. Integrações externas (Asaas, WhatsApp, Claude) ficam atrás de interfaces com versão falsa nos testes e só ligam com as chaves no ambiente.

**Tech Stack:** Next.js 16.5, React 19, Tailwind 4, Drizzle ORM 0.45 (postgres-js e pglite), PGlite 0.6 + btree_gist, zod 4, jose (sessão), bcryptjs, vitest 5.

**Spec:** `ErosCoding/vnbarber-app/PLANO.md` (fases 1 a 4).

## Global Constraints

- Dinheiro sempre em centavos (`integer`), nunca float.
- Horário da barbearia: `America/Sao_Paulo`, offset fixo `-03:00` (sem horário de verão desde 2019). Banco guarda `timestamptz`.
- Toda tabela de negócio tem `barbearia_id` e toda consulta filtra por ele.
- Choque de horário é barrado no banco: `EXCLUDE USING gist (profissional_id WITH =, periodo WITH &&) WHERE status <> 'cancelado'`.
- Sem `DATABASE_URL` o site no ar continua com a agenda local de hoje; a agenda nova só liga com `NEXT_PUBLIC_AGENDA_API=1`.
- Nenhuma chamada real a Asaas, Meta ou Claude sem a chave no ambiente; testes usam versões falsas.
- Textos para o cliente em português, sem travessão.

## Review Focus

1. Dois clientes pedindo o mesmo horário ao mesmo tempo: só um grava, o outro recebe "horário acabou de ser ocupado".
2. Horário no passado, domingo, feriado, fora do expediente ou que passa do fechamento: não aparece e é recusado no servidor.
3. Webhook do Asaas repetido ou com token errado: não duplica pagamento e responde 401 no token errado.
4. Assinante Gold inadimplente ou sem cota no mês: serviço do plano volta a ser cobrado.
5. Cliente digitando telefone com máscara, +55 ou sem 9: vira o mesmo cliente (`normalizarTelefone`).

---

### Task 1: Banco, esquema e dados da VN

**Files:** Create `drizzle.config.ts`, `src/server/db/schema.ts`, `src/server/db/index.ts`, `src/server/db/seed.ts`, `drizzle/*.sql` (gerado + `0001_regras.sql` manual), `vitest.config.ts`, `src/server/test/db.ts`. Test `src/server/db/db.test.ts`.

**Interfaces — Produces:**
- `type Db` (drizzle com `schema`); `getDb(): Promise<Db>`; `criarDbTeste(): Promise<Db>` (PGlite novo, migrado, com seed).
- `seedVN(db): Promise<{ barbeariaId: string; unidadeId: string }>` (17 serviços e 4 barbeiros de `src/data/vn.ts`, expediente seg-sex 09:00-20:00, sáb 09:00-18:00).
- Tabelas: barbearias, unidades, profissionais, servicos, expedientes, bloqueios, clientes, agendamentos, agendamento_servicos, usuarios, codigos_acesso, comandas, itens_comanda, pagamentos, planos, assinaturas, uso_assinatura, regras_comissao, produtos, movimentos_estoque, lancamentos, metas, mensagens.

- [ ] Teste: `seedVN` cria 17 serviços e 4 profissionais; inserir dois agendamentos sobrepostos do mesmo profissional falha com código `23P01`.
- [ ] Implementar esquema, migração manual (btree_gist + exclusão), `getDb` (postgres-js com `DATABASE_URL`, senão PGlite global com seed demo).
- [ ] `npx vitest run src/server/db` passa. Commit.

### Task 2: Motor de horários livres

**Files:** Create `src/server/agenda/tempo.ts`, `src/server/agenda/disponibilidade.ts`. Test `disponibilidade.test.ts`.

**Interfaces — Produces:**
- `localParaUtc(dia: string, hhmm: string): Date`; `utcParaLocal(d: Date): { dia: string; hhmm: string }`; `ehFeriado(dia: string): boolean` (mover de `src/lib/agenda.ts`, que passa a importar daqui).
- `horariosLivres(p: { dia: string; duracaoMin: number; expediente: {abre:string; fecha:string} | null; ocupados: {inicio: Date; fim: Date}[]; agora: Date; passoMin?: number /*30*/ }): string[]` (hh:mm).

- [ ] Testes: sábado fecha 18:00 e serviço de 60 min não oferece 17:30; ocupado 10:00-11:00 tira 10:00 e 10:30 para serviço de 40 min; dia de hoje esconde horários antes de `agora`+30 min; feriado (25/12) e domingo dão `[]`.
- [ ] Implementar; `npx vitest run src/server/agenda` passa. Commit.

### Task 3: Serviço de agendamento e clientes

**Files:** Create `src/server/agenda/agendamentos.ts`, `src/server/clientes/clientes.ts`. Tests ao lado.

**Interfaces — Produces:**
- `normalizarTelefone(t: string): string` (só dígitos com 55; aceita sem 9 e completa).
- `obterOuCriarCliente(db, barbeariaId, { nome, telefone }): Promise<Cliente>`.
- `disponibilidade(db, { barbeariaId, dia, servicoIds, profissionalId|null }): Promise<{ profissionalId: string; horarios: string[] }[]>`.
- `criarAgendamento(db, { barbeariaId, servicoIds, profissionalId|null, dia, hora, cliente:{nome,telefone}, origem }): Promise<Agendamento>`; erros `ErroAgenda('ocupado'|'fora_do_horario'|'passado')`. Sem profissional escolhido, pega o primeiro livre.
- `cancelarAgendamento`, `remarcarAgendamento`, `mudarStatus(db, id, 'confirmado'|'chegou'|'concluido'|'faltou')`.
- `fichaCliente(db, clienteId): Promise<{ visitas; ultimaVisita; intervaloMedioDias; gastoCentavos; profissionalPreferido }>`.

- [ ] Testes: `normalizarTelefone('(31) 99174-7547') === normalizarTelefone('+55 31 991747547')`; duas chamadas concorrentes (`Promise.allSettled`) no mesmo horário → 1 ok e 1 `ocupado`; horário no passado → `passado`; ficha soma só concluídos.
- [ ] Implementar; testes passam. Commit.

### Task 4: API pública e site ligado ao banco

**Files:** Create `src/app/api/disponibilidade/route.ts`, `src/app/api/agendamentos/route.ts`, `src/app/api/cliente/{codigo,entrar,agendamentos}/route.ts`, `src/server/auth/cliente.ts`, `src/lib/api.ts`. Modify `src/components/BookingFlow.tsx`, `src/app/app/horarios/page.tsx`.

**Interfaces — Produces:** `pedirCodigo(db, telefone)`, `entrarComCodigo(db, telefone, codigo): Promise<string /*jwt*/>`; cookie `vn_cliente`. Em modo demo a resposta de `codigo` traz o código (`demo: true`).

- [ ] Teste: código errado 3x bloqueia; código certo devolve sessão do cliente certo.
- [ ] BookingFlow usa `/api/disponibilidade` e `/api/agendamentos` quando `NEXT_PUBLIC_AGENDA_API=1`; senão segue local. Build passa nos dois modos. Commit.

### Task 5: Painel da equipe (agenda e clientes)

**Files:** Create `src/server/auth/equipe.ts`, `src/app/painel/**` (entrar, layout, agenda do dia com coluna por barbeiro, novo horário, bloqueio, clientes e ficha), `src/server/painel/acoes.ts` (server actions).

**Interfaces — Produces:** `entrarEquipe(db, email, senha): Promise<Sessao|null>`; `sessaoEquipe(): Promise<{usuarioId; barbeariaId; papel:'dono'|'barbeiro'} | null>`. Demo: `dono@vnbarber.demo` / `vn-demo`.

- [ ] Teste: senha errada → null; barbeiro só vê a própria coluna quando `papel==='barbeiro'`.
- [ ] Telas; conferir no navegador em 1440 e 390. Commit.

### Task 6: WhatsApp e lembretes

**Files:** Create `src/server/whatsapp/{provedor.ts,mensagens.ts}`, `src/app/api/cron/lembretes/route.ts`, `vercel.json` (cron). Test `lembretes.test.ts`.

**Interfaces — Produces:** `interface ProvedorWhatsApp { enviar(telefone: string, texto: string): Promise<void> }`; `provedorWhatsApp()` (Meta Cloud API com `WHATSAPP_TOKEN`/`WHATSAPP_PHONE_ID`, senão grava em `mensagens` com status `simulado`); `enviarLembretes(db, agora, provedor): Promise<number>` (2 h antes, uma vez só).

- [ ] Teste: rodar duas vezes envia um lembrete só; cancelado não recebe. Commit.

### Task 7: Comanda, caixa e conta do cliente

**Files:** `src/server/caixa/{comandas.ts,caixa.ts}`, telas `src/app/painel/caixa/**`.

**Interfaces — Produces:** `abrirComanda(db, agendamentoId)`, `adicionarItem(db, comandaId, {tipo:'servico'|'produto', refId, qtd})`, `fecharComanda(db, comandaId, pagamentos: {forma:'dinheiro'|'pix'|'credito'|'debito'|'fiado'|'plano', valorCentavos}[])` (soma tem de bater; produto dá baixa no estoque; `fiado` vira saldo do cliente), `resumoCaixa(db, barbeariaId, dia)`.

- [ ] Testes: pagamento que não fecha o total é recusado; fiado aparece em `saldoCliente`; produto baixa estoque. Commit.

### Task 8: Comissões

**Files:** `src/server/caixa/comissoes.ts`, tela `src/app/painel/comissoes/page.tsx`.

**Interfaces — Produces:** `extratoComissoes(db, barbeariaId, de, ate): Promise<{ profissionalId; servicosCentavos; produtosCentavos; comissaoCentavos }[]>`; regra mais específica vence (profissional+serviço > profissional > padrão da barbearia, 50% serviço e 10% produto).

- [ ] Teste: regra específica de 60% num serviço vence a padrão. Commit.

### Task 9: Asaas e Plano Gold

**Files:** `src/server/asaas/{cliente.ts,webhook.ts}`, `src/app/api/asaas/webhook/route.ts`, `src/server/planos/assinaturas.ts`.

**Interfaces — Produces:** `criarCobranca(agendamentoId, forma:'PIX'|'CREDIT_CARD', valorCentavos)` → link; `assinarPlano(clienteId, planoId)`; `processarWebhook(db, corpo, token)` idempotente por `payment.id` (`PAYMENT_RECEIVED`/`CONFIRMED` confirma; `PAYMENT_OVERDUE` em assinatura marca `inadimplente`); `coberturaPlano(db, clienteId, servicoId, dia): 'coberto'|'sem_cota'|'inadimplente'|'sem_plano'`.

- [ ] Testes com `fetch` falso: webhook repetido grava um pagamento; token errado → 401; inadimplente não cobre. Commit.

### Task 10: Gestão (dashboard, DRE, estoque, holerite, metas)

**Files:** `src/server/gestao/{dashboard.ts,financeiro.ts,estoque.ts,metas.ts}`, telas `src/app/painel/{inicio,financeiro,estoque,metas}`.

**Interfaces — Produces:** `indicadores(db, barbeariaId, mes)` → faturamento, ticket médio, ocupação, projeção; `dre(db, barbeariaId, mes)`; `alertasEstoque`; `holerite(db, profissionalId, mes)`; `rankingMetas`.

- [ ] Testes: projeção = faturado / dias úteis passados × dias úteis do mês; DRE fecha receita − despesas. Commit.

### Task 11: Crescimento (recompra, IA, avaliações, NFS-e)

**Files:** `src/server/crescimento/{recompra.ts,avaliacao.ts}`, `src/server/ia/assistente.ts`, `src/app/api/whatsapp/webhook/route.ts`, `src/server/asaas/nfse.ts`.

**Interfaces — Produces:** `clientesSumindo(db, barbeariaId, hoje)` (passou 1,5× o intervalo médio); `responderMensagem(db, telefone, texto, ia)` com ferramentas `ver_horarios`, `marcar`, `remarcar`, `cancelar`, `meus_horarios`; `pedirAvaliacao` após comanda fechada (uma vez a cada 90 dias); `emitirNfse(comandaId)`.

- [ ] Testes: cliente com intervalo de 20 dias e 31 sem vir entra na lista; IA falsa que chama `marcar` grava agendamento real. Commit.
