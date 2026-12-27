"use client";
import { useActionState } from "react";
import { entrar } from "../acoes";

export default function FormEntrar({ demo }: { demo: boolean }) {
  const [r, acao, pend] = useActionState(entrar, null);
  if (demo) {
    return (
      <form action="/painel/demo" method="post" className="p-card p-form">
        <p style={{ margin: 0 }}>Esta é a versão de demonstração, com dados de exemplo. Entre como dono da barbearia para ver tudo.</p>
        <button className="p-btn y">Ver a demonstração</button>
      </form>
    );
  }
  return (
    <form action={acao} className="p-card p-form">
      <label>E-mail<input className="p-in" name="email" type="email" autoComplete="username" required /></label>
      <label>Senha<input className="p-in" name="senha" type="password" autoComplete="current-password" required /></label>
      {r?.erro && <p className="p-erro" role="alert">{r.erro}</p>}
      <button className="p-btn y" disabled={pend}>{pend ? "Entrando..." : "Entrar"}</button>
    </form>
  );
}
