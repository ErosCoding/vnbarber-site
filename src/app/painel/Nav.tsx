"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const I = {
  agenda: "M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  clientes: "M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM21 19v-1a4 4 0 0 0-3-3.9M15.5 4.1a3 3 0 0 1 0 5.8",
  caixa: "M3 7h18v12H3zM3 11h18M7 15h3",
  resumo: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  financeiro: "M12 3v18M17 7H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H6",
  estoque: "M21 8 12 3 3 8v8l9 5 9-5V8ZM3 8l9 5 9-5M12 13v8",
  comissoes: "M19 5 5 19M7 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  planos: "M12 3l2.6 5.5 6 .8-4.4 4.2 1 6L12 16.6 6.8 19.5l1-6L3.4 9.3l6-.8L12 3Z",
  metas: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 12h.01",
  recompra: "M3 12a9 9 0 0 1 15.5-6.3L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.3L3 16M3 21v-5h5",
  mensagens: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z",
};
const ITENS: [string, string, keyof typeof I, boolean][] = [
  ["/painel", "Agenda", "agenda", false],
  ["/painel/clientes", "Clientes", "clientes", false],
  ["/painel/caixa", "Caixa", "caixa", false],
  ["/painel/resumo", "Resumo", "resumo", true],
  ["/painel/financeiro", "Financeiro", "financeiro", true],
  ["/painel/estoque", "Estoque", "estoque", true],
  ["/painel/comissoes", "Comissões", "comissoes", false],
  ["/painel/planos", "Plano Gold", "planos", true],
  ["/painel/metas", "Metas", "metas", false],
  ["/painel/recompra", "Recompra", "recompra", true],
  ["/painel/mensagens", "WhatsApp", "mensagens", true],
];

export default function Nav() {
  const p = usePathname();
  if (p === "/painel/entrar") return null;
  return (
    <nav className="p-nav" aria-label="Painel">
      {ITENS.map(([href, nome, ic]) => {
        const on = href === "/painel" ? p === "/painel" || p.startsWith("/painel/agendamento") : p.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={I[ic]} /></svg>
            {nome}
          </Link>
        );
      })}
    </nav>
  );
}

export function Sair({ acao }: { acao: () => Promise<void> }) {
  const p = usePathname();
  if (p === "/painel/entrar") return null;
  return <form action={acao} className="p-sair"><button className="p-btn sm" style={{ width: "100%" }}>Sair</button></form>;
}
