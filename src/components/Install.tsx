"use client";

import { useEffect, useState } from "react";

// Convite para instalar o app (PWA). O evento do Chrome é guardado cedo, no layout.
type PromptEvt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
declare global {
  interface Window { __vnPrompt?: PromptEvt | null }
}

export function useInstall() {
  const [pronto, setPronto] = useState(false);
  const [instalado, setInstalado] = useState(false);
  const [ios, setIos] = useState(false);
  const [podePrompt, setPodePrompt] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalado(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    setPodePrompt(!!window.__vnPrompt);
    const on = () => setPodePrompt(!!window.__vnPrompt);
    const fim = () => { setInstalado(true); setPodePrompt(false); };
    window.addEventListener("vn:prompt", on);
    window.addEventListener("appinstalled", fim);
    setPronto(true);
    return () => { window.removeEventListener("vn:prompt", on); window.removeEventListener("appinstalled", fim); };
  }, []);

  async function instalar() {
    const p = window.__vnPrompt;
    if (!p) return false;
    await p.prompt();
    const r = await p.userChoice;
    window.__vnPrompt = null;
    setPodePrompt(false);
    return r.outcome === "accepted";
  }

  return { pronto, instalado, ios, podePrompt, instalar };
}

export function InstallButton({ className = "btn btn-y", style, label = "Instalar o app" }: { className?: string; style?: React.CSSProperties; label?: string }) {
  const { pronto, instalado, ios, podePrompt, instalar } = useInstall();
  const [ajuda, setAjuda] = useState(false);
  if (!pronto) return null;
  if (instalado) return <a href="/app" className={className} style={style}>Abrir o app</a>;
  return (
    <>
      <button type="button" className={className} style={style} onClick={async () => { if (podePrompt) await instalar(); else setAjuda(true); }}>{label}</button>
      {ajuda && <InstallHelp ios={ios} onClose={() => setAjuda(false)} />}
    </>
  );
}

function InstallHelp({ ios, onClose }: { ios: boolean; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const passos = ios
    ? ["Toque no botão Compartilhar do Safari, o quadrado com a seta para cima.", "Role e toque em Adicionar à Tela de Início.", "Toque em Adicionar. O ícone da VN aparece junto dos seus apps."]
    : ["Abra o menu do navegador, os três pontinhos no canto.", "Toque em Instalar app ou Adicionar à tela inicial.", "Confirme. O ícone da VN aparece junto dos seus apps."];
  return (
    <div role="dialog" aria-modal="true" aria-label="Como instalar o app" style={{ position: "fixed", inset: 0, zIndex: 120, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "rgb(23 21 15 / .55)", animation: "fadeIn .3s ease" }} />
      <div style={{ position: "relative", width: "100%", maxWidth: 480, background: "var(--superficie)", color: "var(--ink)", border: "1px solid var(--line)", borderRadius: "28px 28px 0 0", padding: "24px 22px calc(24px + env(safe-area-inset-bottom))", animation: "sheetIn .45s cubic-bezier(.16,1,.3,1)" }}>
        <p className="display" style={{ fontSize: 30, margin: "0 0 6px" }}>Fixe a VN na tela</p>
        <p style={{ color: "var(--mute)", margin: "0 0 18px" }}>Sem loja de apps e sem ocupar espaço. Leva 10 segundos.</p>
        <ol style={{ listStyle: "none", padding: 0, margin: "0 0 20px", display: "grid", gap: 12 }}>
          {passos.map((p, i) => (
            <li key={i} style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
              <span className="display" style={{ flex: "none", width: 34, height: 34, borderRadius: 99, background: "var(--tinta)", color: "var(--acao-texto)", display: "grid", placeItems: "center", fontSize: 18 }}>{i + 1}</span>
              <span style={{ paddingTop: 5 }}>{p}</span>
            </li>
          ))}
        </ol>
        <button className="btn btn-y" style={{ width: "100%" }} onClick={onClose}>Entendi</button>
      </div>
    </div>
  );
}
