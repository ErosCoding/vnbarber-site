import type { Metadata, Viewport } from "next";
import { Archivo, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import { VN, SERVICOS, FAQ } from "@/data/vn";

// Título: Archivo (grotesca firme de placa de comércio, com eixo de largura). Texto: Source Sans 3 (humanista, lê bem em qualquer idade).
const titulo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-titulo", display: "swap" });
const texto = Source_Sans_3({ subsets: ["latin"], variable: "--font-texto", display: "swap" });

import { SITE } from "@/lib/site";
const local = `${VN.endereco.bairro}, ${VN.endereco.cidade}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: `VN Barber | Barbearia no ${local}`,
  description: `Barbearia no ${VN.endereco.bairro}, BH. Corte, barba, barboterapia e Plano Gold com corte e barba ilimitados. Agende online em menos de um minuto. Nota 5,0 no Google.`,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    title: "VN Barber | A barbearia com o seu estilo",
    description: `Corte, barba e Plano Gold no ${local}. Agende online.`,
    images: [{ url: "/images/fachada-1.webp", width: 1260, height: 945, alt: "Fachada da VN Barber na Av. Abílio Machado" }],
  },
  icons: { icon: "/images/logo-simbolo.webp", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "VN Barber", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#eceae4", width: "device-width", initialScale: 1, viewportFit: "cover" };

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BarberShop",
      "@id": `${SITE}/#barbearia`,
      name: VN.nome,
      url: SITE,
      image: `${SITE}/images/fachada-1.webp`,
      logo: `${SITE}/images/logo-simbolo.webp`,
      telephone: "+55-31-99174-7547",
      priceRange: "R$ 15 - R$ 1.500",
      paymentAccepted: VN.pagamento.join(", "),
      address: {
        "@type": "PostalAddress",
        streetAddress: VN.endereco.rua,
        addressLocality: VN.endereco.cidade,
        addressRegion: VN.endereco.uf,
        postalCode: VN.endereco.cep,
        addressCountry: "BR",
      },
      areaServed: [VN.endereco.bairro, VN.endereco.cidade],
      openingHoursSpecification: VN.horarios.map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: h.spec, opens: h.abre, closes: h.fecha })),
      sameAs: [`https://www.instagram.com/${VN.instagram}`],
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Serviços",
        itemListElement: SERVICOS.map((s) => ({
          "@type": "Offer",
          itemOffered: { "@type": "Service", name: s.nome },
          priceSpecification: { "@type": "PriceSpecification", price: s.preco, priceCurrency: "BRL", ...(s.aPartir ? { minPrice: s.preco } : {}) },
        })),
      },
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ],
};

// Guarda o convite de instalação do Chrome e registra o service worker.
const PWA = `window.__vnPrompt=null;window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__vnPrompt=e;window.dispatchEvent(new Event("vn:prompt"))});if("serviceWorker" in navigator){window.addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})})}`;

// Revelação ao rolar em JS puro: funciona mesmo antes do React carregar.
const REVEAL = `(function(){var d=document.documentElement;if(!("IntersectionObserver" in window))return;d.classList.add("js");function go(){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}})},{rootMargin:"0px 0px -8% 0px",threshold:0.08});document.querySelectorAll(".rv").forEach(function(el){io.observe(el)})}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",go);else go();})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${texto.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: PWA + REVEAL }} />
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
