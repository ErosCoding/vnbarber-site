# VN Barber · site

Site novo da VN Barber (Av. Abílio Machado, 829, Dom Bosco, BH). Next.js 16, sem banco de dados.

## O que tem

- Mobile primeiro, com versão desktop.
- Agendar em 4 passos (serviço, barbeiro, dia e hora, nome). Hoje confirma pelo WhatsApp da barbearia; quando o app de agendamento (`vnbarber-app`) estiver no ar, o mesmo botão passa a gravar direto na agenda.
- Combos em destaque, tabela completa de serviços, barbeiros, Plano Gold, galeria que passa sozinha (arrastável, para no mouse), perguntas frequentes e mapa.
- Animações: título subindo palavra por palavra, foto do topo com parallax, poste de barbeiro girando, faixa de serviços correndo, contadores, cartão Gold com brilho, revelação ao rolar. Tudo desliga para quem pede menos movimento no celular.
- SEO local: metadados, Open Graph, `sitemap.xml`, `robots.txt` e dados estruturados `BarberShop` + `FAQPage` (sem nota declarada pelo próprio site, que o Google ignora).

## Dados

Tudo que muda (preços, serviços, barbeiros, horário, endereço, fotos) fica em `src/data/vn.ts`. Os preços vieram da página da VN Barber no App Barber em 27/12/2026.

Falta confirmar com o dono:
- Bairro e CEP oficiais (o Google e o App Barber dizem Dom Bosco; o site antigo dizia Glória).
- Valor do Plano Gold (hoje o botão leva ao WhatsApp).
- Fotos dos barbeiros (hoje aparece a inicial de cada um).

## Rodar

```bash
npm install
npm run dev
```

Defina `NEXT_PUBLIC_SITE_URL` com o domínio final (por exemplo `https://www.seudominio.com.br`) antes de publicar, para o sitemap e os dados estruturados saírem certos.

## App (web app instalável)

Mora em `/app`, no mesmo domínio do site, e instala na tela inicial do celular (manifest + service worker).

- `/app`: próximo horário, serviços mais pedidos, Plano Gold e convite para instalar
- `/app/agendar`: o mesmo fluxo de 4 passos do site, em tela cheia
- `/app/horarios`: próximos e anteriores, salvar na agenda (.ics), cancelar avisando no WhatsApp
- `/app/perfil`: nome, WhatsApp, visitas, intervalo entre cortes e quanto já gastou

Site e app dividem a mesma agenda (`src/lib/agenda.ts`). Hoje ela fica salva no aparelho e a
confirmação vai pelo WhatsApp; com Supabase e Asaas, só esse arquivo muda. A agenda pula domingos
e feriados nacionais e de BH (confirmar a lista com a barbearia).

## Agenda externa (Farol da Barbearia)

Se a VN usar o Farol da Barbearia (ou outro sistema) para a agenda, defina na Vercel:

- `NEXT_PUBLIC_AGENDA_URL`: o link público de agendamento da VN
- `NEXT_PUBLIC_AGENDA_NOME`: como chamar a agenda nos textos (padrão: "agenda online")

Com isso, todo botão "Agendar" do site e do app abre essa agenda. Sem a variável, vale o fluxo próprio com confirmação no WhatsApp.

## Plataforma (agenda própria, caixa, gestão e IA)

Painel da equipe em `/painel`. Sem banco configurado, tudo roda em **modo demonstração**: um Postgres em memória (PGlite) com 4 meses de dados de exemplo, que volta ao original quando o servidor reinicia. Para entrar, use o botão "Ver a demonstração" em `/painel/entrar`.

O que tem: agenda por barbeiro (sem choque de horário, barrado no próprio banco), bloqueios, remarcação, ficha e jornada do cliente, comanda e caixa (várias formas de pagamento, fiado), comissões e holerite, Plano Gold, dashboard com projeção, DRE, estoque, metas, recompra, lembretes e confirmações no WhatsApp, assistente com IA que marca direto e NFS-e pelo Asaas.

### Variáveis de ambiente

| Variável | Para quê |
|---|---|
| `DATABASE_URL` | Postgres de verdade (Supabase, Neon...). Sem ela, modo demonstração. |
| `MIGRAR_AO_INICIAR=1` | Cria as tabelas no primeiro acesso (ou rode as migrações de `drizzle/`). |
| `SESSAO_SEGREDO` | Obrigatória com banco de verdade (32+ caracteres). |
| `DONO_EMAIL`, `DONO_SENHA` | Criam a conta do dono no primeiro login do painel (senha com 8+ caracteres). Só funciona enquanto não existe nenhum usuário. |
| `NEXT_PUBLIC_AGENDA_API=1` | Site e app passam a marcar direto no banco (sem ela, seguem com a agenda no aparelho + WhatsApp). |
| `NEXT_PUBLIC_PIX=1` | Libera o Pix antecipado no agendamento. |
| `ASAAS_API_KEY`, `ASAAS_AMBIENTE=producao`, `ASAAS_WEBHOOK_TOKEN`, `ASAAS_SINAL_PCT` | Cobranças, Plano Gold e webhook (`/api/asaas/webhook`). |
| `ASAAS_NFSE_SERVICO_CODIGO`, `ASAAS_NFSE_SERVICO_NOME`, `ASAAS_NFSE_ISS` | Nota fiscal de serviço. |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET` | WhatsApp oficial da Meta (envio e webhook `/api/whatsapp/webhook`). Sem elas, as mensagens ficam registradas como "não enviada". |
| `ANTHROPIC_API_KEY` | Assistente com IA no WhatsApp (Claude Opus 5.6). |
| `CRON_SECRET`, `RECOMPRA_AUTOMATICA=1` | Crons de lembrete e de recompra (`vercel.json`). |

### Banco atual: schema `vnbarber` no Supabase

Por enquanto as tabelas ficam no schema `vnbarber` de um projeto Supabase já existente, separadas do resto. O app entra com o papel `vnbarber_app`, que só enxerga esse schema (o `search_path` do papel já aponta para `vnbarber`). As chaves públicas do Supabase (`anon`, `authenticated`) não veem nada dele. Para migrar depois, basta `pg_dump -n vnbarber` e restaurar em outro Postgres.

1. No SQL Editor do Supabase, defina a senha: `alter role vnbarber_app with password '...';`
2. Em Connect, copie a string do **Transaction pooler** (porta 6543) e troque o usuário por `vnbarber_app.<ref-do-projeto>` e a senha pela do passo 1. Essa é a `DATABASE_URL`.
3. Na Vercel, cadastre `DATABASE_URL`, `SESSAO_SEGREDO`, `DONO_EMAIL` e `DONO_SENHA` e faça um novo deploy.

Testes: `npm test` (Vitest, com Postgres em memória). Plano de execução em `docs/superpowers/plans/`.
