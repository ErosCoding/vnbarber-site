import Image from "next/image";
import { BookButton } from "./Booking";

// Cabeçalho de 64px que acompanha a página. Sem menu escondido: no celular ficam a marca e o botão.
const LINKS = [
  ["#servicos", "Preços"],
  ["#barbeiros", "Barbeiros"],
  ["#gold", "Plano Gold"],
  ["#placa", "Onde fica"],
];

export default function Header() {
  return (
    <header className="cab">
      <div className="cab__barra">
        <a href="#topo" className="cab__marca" aria-label="VN Barber, voltar ao topo">
          <Image src="/images/logo-simbolo.webp" alt="" width={44} height={44} style={{ borderRadius: 99 }} priority />
          VN Barber
        </a>
        <nav aria-label="Seções" className="cab__nav">
          {LINKS.map(([h, t]) => (
            <a key={h} href={h}>{t}</a>
          ))}
        </nav>
        <BookButton cartao data-cta="">Agendar</BookButton>
      </div>
    </header>
  );
}
