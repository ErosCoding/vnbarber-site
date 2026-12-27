"use client";
import { useActionState } from "react";
import { entrar } from "../acoes";

export default function FormEntrar({ demo }: { demo: boolean }) {
  const [r, acao, pend] = useActionState(entrar, null);
  return (
    <form action={acao} className="p-card p-form">
      <label>E-mail<input className="p-in" name="email" type="email" autoComplete="username" required defaultValue={demo ? "dono@vnbarber.demo" : ""} /></label>
      <label>Senha<input className="p-in" name="senha" type="password" autoComplete="current-password" required defaultValue={demo ? "vn-demo" : ""} /></label>
      {r?.erro && <p className="p-erro" role="alert">{r.erro}</p>}
      <button className="p-btn y" disabled={pend}>{pend ? "Entrando..." : "Entrar"}</button>
      {demo && <p className="p-sub" style={{ margin: 0, fontSize: 14 }}>Demonstração: e-mail e senha já preenchidos.</p>}
    </form>
  );
}
