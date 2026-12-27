"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import BookingFlow from "@/components/BookingFlow";
import { AGENDA_NOME, AGENDA_URL } from "@/data/vn";

export default function Agendar() {
  const router = useRouter();
  const [ini, setIni] = useState<{ s?: string; b?: string } | null>(null);
  useEffect(() => {
    if (AGENDA_URL) {
      window.location.replace(AGENDA_URL);
      return;
    }
    const q = new URLSearchParams(window.location.search);
    setIni({ s: q.get("s") ?? undefined, b: q.get("b") ?? undefined });
  }, []);
  return (
    <div className="app-full">
      {AGENDA_URL && <p style={{ margin: "auto", padding: 24, textAlign: "center", color: "var(--mute)" }}>Abrindo a {AGENDA_NOME} da VN…</p>}
      {ini && <BookingFlow servico={ini.s} barbeiro={ini.b} origem="app" onClose={() => (history.length > 1 ? router.back() : router.push("/app"))} />}
    </div>
  );
}
