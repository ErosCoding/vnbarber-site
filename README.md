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
