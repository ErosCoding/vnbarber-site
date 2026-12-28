"use client";

import Image from "next/image";
import { useBooking } from "./Booking";
import { BARBEIROS } from "@/data/vn";

const GIROS = ["-1.5deg", "1deg", "-.5deg", "1.5deg"];

// A parede amarela: os quatro retratos pendurados. Escolher um escreve no cartão de horário.
export default function Time() {
  const { rascunho, escolherBarbeiro } = useBooking();
  return (
    <>
      <ul className="time">
        {BARBEIROS.map((b, i) => {
          const on = rascunho.barbeiro === b.id;
          return (
            <li key={b.id} className="retrato" data-escolhido={on ? "1" : "0"}>
              <div className="retrato__quadro" style={{ ["--giro" as string]: GIROS[i] }}>
                <div className="foto">
                  <Image src={b.foto} alt={`${b.nome}, barbeiro da VN Barber`} fill sizes="(max-width: 900px) 45vw, 25vw" style={{ objectFit: "cover", objectPosition: "50% 22%" }} />
                </div>
              </div>
              <h3 className="retrato__nome">{b.nome}</h3>
              <button type="button" className={on ? "btn btn-acao" : "btn btn-o"} aria-pressed={on} onClick={() => escolherBarbeiro(b.id)}>
                {on ? "No seu cartão" : `Cortar com ${b.nome}`}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="sem-pref">
        <button type="button" className="btn btn-o" aria-pressed={rascunho.barbeiro === "qualquer"} onClick={() => escolherBarbeiro("qualquer")}>
          {rascunho.barbeiro === "qualquer" ? "Quem estiver livre, no seu cartão" : "Tanto faz, quem estiver livre"}
        </button>
      </div>
    </>
  );
}
