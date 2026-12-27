"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import BookingFlow from "@/components/BookingFlow";

export default function Agendar() {
  const router = useRouter();
  const [ini, setIni] = useState<{ s?: string; b?: string } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setIni({ s: q.get("s") ?? undefined, b: q.get("b") ?? undefined });
  }, []);
  return (
    <div className="app-full">
      {ini && <BookingFlow servico={ini.s} barbeiro={ini.b} origem="app" onClose={() => (history.length > 1 ? router.back() : router.push("/app"))} />}
    </div>
  );
}
