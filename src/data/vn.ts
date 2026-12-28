// Dados da VN Barber. Fonte: página da VN Barber no App Barber e ficha no Google (27/12/2026).
export const VN = {
  nome: "VN Barber",
  slogan: "A barbearia com o seu estilo.",
  whatsapp: "5531991747547",
  telefone: "(31) 99174-7547",
  instagram: "vnbarber_",
  endereco: {
    rua: "Av. Abílio Machado, 829",
    bairro: "Dom Bosco",
    cidade: "Belo Horizonte",
    uf: "MG",
    cep: "30830-233",
  },
  google: { nota: 5.0, avaliacoes: 294 },
  horarios: [
    { dias: "Segunda a sexta", hora: "9h às 20h", abre: "09:00", fecha: "20:00", spec: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] },
    { dias: "Sábado", hora: "9h às 18h", abre: "09:00", fecha: "18:00", spec: ["Saturday"] },
  ],
  pagamento: ["Dinheiro", "Cartão de crédito", "Cartão de débito"],
};

export type Servico = { id: string; nome: string; min: number; preco: number; aPartir?: boolean; desc?: string; destaque?: boolean };

export const SERVICOS: Servico[] = [
  { id: "corte", nome: "Corte", min: 40, preco: 50, desc: "Clássico, degradê ou social, com acabamento na navalha.", destaque: true },
  { id: "corte-barba", nome: "Corte e barba", min: 60, preco: 90, desc: "O combo da casa.", destaque: true },
  { id: "completo", nome: "Corte, barba e sobrancelha", min: 60, preco: 110, desc: "Saia pronto para tudo.", destaque: true },
  { id: "barba", nome: "Barba", min: 20, preco: 40, desc: "Modelagem, toalha quente e finalização." },
  { id: "barboterapia", nome: "Barboterapia", min: 20, preco: 50, desc: "Barba com hidratação e massagem." },
  { id: "acabamento", nome: "Acabamento", min: 20, preco: 15, desc: "Pezinho e contorno entre um corte e outro." },
  { id: "cavanhaque", nome: "Cavanhaque", min: 20, preco: 20 },
  { id: "sobrancelha", nome: "Sobrancelha", min: 20, preco: 20 },
  { id: "camuflagem", nome: "Camuflagem de fios brancos", min: 20, preco: 40 },
  { id: "tintura", nome: "Tintura", min: 20, preco: 25 },
  { id: "limpeza", nome: "Limpeza de pele", min: 20, preco: 35 },
  { id: "nariz", nome: "Depilação do nariz", min: 20, preco: 25 },
  { id: "selagem", nome: "Selagem", min: 60, preco: 80, aPartir: true },
  { id: "redutor", nome: "Redutor de volume", min: 20, preco: 50, aPartir: true },
  { id: "luzes", nome: "Luzes", min: 20, preco: 140, aPartir: true },
  { id: "protese-manut", nome: "Manutenção de prótese capilar", min: 60, preco: 100 },
  { id: "protese", nome: "Aplicação de prótese capilar", min: 180, preco: 1500 },
];

export const BARBEIROS = [
  { id: "ale", nome: "Ale", foto: "/images/barbeiros/ale.webp" },
  { id: "geovanne", nome: "Geovanne", foto: "/images/barbeiros/geovanne.webp" },
  { id: "mikael", nome: "Mikael", foto: "/images/barbeiros/mikael.webp" },
  { id: "vinicius", nome: "Vinicius", foto: "/images/barbeiros/vinicius.webp" },
];

export const GALERIA = [
  { src: "/images/cliente-2.webp", alt: "Cliente de perfil com degradê baixo e barba desenhada, fundo amarelo", w: 900, h: 900 },
  { src: "/images/atendimento-1.webp", alt: "Barbeiro sorrindo enquanto corta o cabelo de um cliente na VN Barber", w: 738, h: 945 },
  { src: "/images/cliente-3.webp", alt: "Corte social com volume penteado para trás, visto de perfil", w: 709, h: 945 },
  { src: "/images/interior-1.webp", alt: "Salão da VN Barber com cadeiras pretas, bancadas de madeira e parede amarela", w: 800, h: 600 },
  { src: "/images/cliente-1.webp", alt: "Cliente careca com barba cheia sorrindo depois do atendimento", w: 756, h: 945 },
  { src: "/images/interior-2.webp", alt: "Balcão de produtos para barba e cabelo na entrada da barbearia", w: 800, h: 600 },
  { src: "/images/cliente-4.webp", alt: "Cliente com cabelo texturizado e barba curta sorrindo", w: 709, h: 945 },
  { src: "/images/interior-3.webp", alt: "Área de espera com sofá de couro e frigobar", w: 800, h: 600 },
];

export const FAQ = [
  { q: "Preciso agendar?", a: "É o melhor jeito de garantir o horário. Pelo site você escolhe serviço, barbeiro, dia e hora em menos de um minuto e confirma pelo WhatsApp." },
  { q: "Quais as formas de pagamento?", a: "Dinheiro, cartão de crédito e cartão de débito." },
  { q: "Vocês atendem crianças?", a: "Sim, atendemos crianças." },
  { q: "Qual o horário de funcionamento?", a: "Segunda a sexta das 9h às 20h e sábado das 9h às 18h. Domingo fechado." },
  { q: "Como funciona o Plano Gold?", a: "Você paga um valor fixo por mês e corta e faz a barba quantas vezes quiser, de segunda a sábado, sem fidelidade. Chame no WhatsApp para saber o valor." },
  { q: "Onde fica a VN Barber?", a: "Na Av. Abílio Machado, 829, no Dom Bosco, em Belo Horizonte." },
];

export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
export const waLink = (texto: string) => `https://wa.me/${VN.whatsapp}?text=${encodeURIComponent(texto)}`;

// Agenda externa (ex.: o link público da VN no Farol da Barbearia).
// Com NEXT_PUBLIC_AGENDA_URL definido, todo botão de agendar do site e do app abre essa agenda.
// Sem ele, o site usa o fluxo próprio de 4 passos com confirmação no WhatsApp.
export const AGENDA_URL = process.env.NEXT_PUBLIC_AGENDA_URL || "";
export const AGENDA_NOME = process.env.NEXT_PUBLIC_AGENDA_NOME || "agenda online";
