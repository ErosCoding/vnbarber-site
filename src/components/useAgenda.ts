"use client";

import { useEffect, useState } from "react";
import { type Agendamento, type Perfil, listar, ouvir, perfil } from "@/lib/agenda";

export function useAgenda() {
  const [lista, setLista] = useState<Agendamento[] | null>(null);
  const [p, setP] = useState<Perfil>({ nome: "", telefone: "" });
  useEffect(() => {
    const ler = () => { setLista(listar()); setP(perfil()); };
    ler();
    return ouvir(ler);
  }, []);
  return { lista, perfil: p };
}
