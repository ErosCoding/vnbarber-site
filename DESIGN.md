---
name: VN Barber
mundo: "papel de cartão de horário sobre a luz da vitrine; parede amarela da VN; cadeira preta"
cores:
  fundo: "#ECEAE4"        # a mesa atrás de tudo (cinza mineral, puxado 3% para o quente)
  superficie: "#FAF9F6"   # painéis da página
  papel: "#FFFFFF"        # o cartão de horário e o que é "papel na mão"
  rebaixo: "#F1EFE9"      # trilhos, campos, linha preenchível
  tinta: "#17150F"        # texto e ação (a cadeira preta)
  tinta-2: "#47433B"
  tinta-3: "#6A665D"
  marca: "#F5C518"        # a parede amarela da VN (um bloco cheio por tela)
  marca-forte: "#C99A00"
  ok: "#1F7A3D"
  erro: "#B3261E"
tipos:
  titulo: "Archivo (variável, largura 100–112, peso 650–750)"
  texto: "Source Sans 3"
  numero: "Source Sans 3 com tabular-nums"
escala: "17 · 21 · 27 · 33 · 42 · 52 · 65 · 81 (razão 1,25, corpo 17px; rótulo 14px)"
espaco: "base 8px"
raios: { botao: 999px, campo: 12px, cartao: 18px, painel: 28px }
---

# VN Barber: design

Feito com as skills **chicote** (história e conversão) e **cara-própria** (tirar a cara de IA), a pedido do Eros.
O painel da equipe segue o **estilo-mongarde** (estilo de Matheus Mongarde, ZapFlow OS, MIT) e tem o próprio CSS.

## 1. Ficha

- **O que é:** o site e o app de agendamento da VN Barber, barbearia no Dom Bosco, BH.
- **Para quem:** gente de todas as idades do bairro, quase sempre no celular, muitos vindo do Google Maps ou do Instagram. Desconfiam de site que pede cadastro.
- **O que ganha em 5 segundos:** dá para marcar o corte com o barbeiro que quer, sem ligar.
- **A ação que conta:** fechar o cartão de horário (serviço, barbeiro, dia e hora) e confirmar.
- **Prova que existe:** nota 5,0 no Google (294 avaliações), fotos reais do salão, dos cortes e dos quatro barbeiros, tabela de preços real. Nada inventado.

## 2. Mundo

- **Material:** papel branco de cartão de horário sobre uma mesa clara; a parede amarela da VN aparece uma vez por tela.
- **Luz:** luz do dia entrando pela vitrine, vinda do alto à esquerda. Sombra macia em três camadas na cor da tinta. Sem borda e sombra no mesmo objeto. Sem vidro, sem neon.
- **Ação:** a tinta quase preta (a cadeira da VN), em pílula. O amarelo é marca, não botão.
- **Voz:** Archivo no título (grotesca firme, de placa de comércio, levemente larga) e Source Sans 3 no texto (humanista, lê bem em qualquer idade).

Travas: nada do visual escuro antigo; nada de três cards iguais; nada de foto de banco no lugar de barbeiro ou corte; nenhum texto de serviço inventado.

## 3. Metáfora: o cartão de horário

O cartão que o barbeiro entrega com o próximo horário anotado. Ele é a peça que costura a página:

- **No topo** ele aparece grande, com as linhas em branco: Serviço, Barbeiro, Dia e hora.
- **Na tabela de preços**, tocar num serviço escreve na linha "Serviço" e soma o total.
- **Na parede do time**, escolher um barbeiro escreve na linha "Barbeiro".
- **Depois do topo**, o mesmo cartão vira uma barra fixa embaixo da tela (área do polegar) com o que já foi escolhido e o botão para fechar o dia e a hora.
- **No app**, cada horário marcado é um cartão desses.
- **O Plano Gold** é o cartão de membro: mesmo formato, versão escura.

Componentes derivados: card = cartão de papel com furo e faixa do poste da VN na borda; divisor = faixa fina do poste; número = hora escrita grande, como no cartão; passo a passo = as linhas do cartão sendo preenchidas.

## 4. Capítulos

| # | Capítulo | Função | Pergunta do visitante | Eixo / colunas | Peso 1 |
|---|---|---|---|---|---|
| 1 | Topo | fisgar | Consigo marcar fácil? | 7/5: texto à esquerda, foto + cartão à direita | a frase e o botão |
| 2 | Tabela de preços | explicar e ofertar | Quanto custa? | 4/8: foto fixa à esquerda, tabela à direita | o combo Corte e barba |
| 3 | Parede do time | provar e escolher | Quem vai me atender? | centro, 4 retratos pendurados | os retratos |
| 4 | Plano Gold | ofertar | Vale assinar? | 7/5, painel escuro | o cartão de membro |
| 5 | Feito aqui | provar | Eles cortam bem? | faixa de fotos que passa sozinha (pedido do Eros) | as fotos |
| 6 | Dúvidas e app | desarmar objeção | E se eu precisar remarcar? | 5/7 | a resposta aberta |
| 7 | Placa da porta | chamar e informar | Está aberto? Onde fica? | placa escura centralizada | "Aberto agora" e o botão |

## 5. Costuras

- 1 → 2: o cartão de horário sai da foto e invade a borda de baixo do topo; a primeira linha dele aponta para a tabela.
- 2 → 3: pergunta-ponte. A tabela termina em "E quem vai cortar?" e a parede amarela responde.
- 3 → 4: a parede amarela desce em gradiente longo até o painel escuro do Gold (a luz apaga, vira o ambiente de membro).
- 4 → 5: o cartão de membro atravessa a borda e as fotos começam embaixo dele.
- 6 → 7: a última resposta é "Está aberto agora?", e a placa da porta responde com o estado calculado na hora.

## 6. Regras daqui pra frente

- Só tokens de `src/app/globals.css`. Número fora deles leva comentário com o porquê.
- Texto de leitura 17px no celular, 18px no desktop. Rótulo nunca abaixo de 14px. Contraste mínimo 4,5:1 (alvo 7:1 no corpo).
- Alvo de toque mínimo 48px. O botão principal é o maior alvo da tela.
- Uma estrutura dominante por capítulo; nunca duas seguidas com a mesma forma.
- Fotos: só reais da VN, todas com o mesmo tratamento (`.foto`). Pexels ou imagem gerada só para ambiente, nunca como se fosse a VN.
- Movimento só para orientar (o cartão sendo preenchido, a barra que aparece). Tudo some com `prefers-reduced-motion`.

## 7. Verificação

Abrir em 360, 390 e 1440px: sem rolagem lateral, botão principal na primeira tela a 360×640, contraste, alvos de toque e imagens com tamanho. Passar a lista anti-IA da cara-própria olhando o print.
