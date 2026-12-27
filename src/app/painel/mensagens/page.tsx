import { and, desc, eq } from "drizzle-orm";
import * as s from "@/server/db/schema";
import { exigirEquipe } from "@/server/painel/sessao";
import { diaExtenso } from "@/server/painel/catalogo";
import { utcParaLocal } from "@/server/agenda/tempo";
import { nfseConfigurada } from "@/server/asaas/nfse";
import { testarAssistente } from "../acoes-gestao";

export const instant = false;
const TIPO: Record<string, string> = { confirmacao: "Confirmação", lembrete: "Lembrete", avaliacao: "Pedido de avaliação", recompra: "Convite para voltar", codigo: "Código de acesso", cancelamento: "Cancelamento", ia: "Assistente", cliente: "Cliente", equipe: "Para a equipe" };

export default async function Mensagens({ searchParams }: { searchParams: Promise<{ erro?: string; teste?: string }> }) {
  const { db, sessao } = await exigirEquipe({ gestao: true });
  const sp = await searchParams;
  const ms = await db.select().from(s.mensagens).where(and(eq(s.mensagens.barbeariaId, sessao.barbeariaId), sp.teste ? eq(s.mensagens.telefone, "5531900000000") : undefined)).orderBy(desc(s.mensagens.criadoEm)).limit(80);
  const ligado = (ok: boolean, nome: string, falta: string) => <li style={{ display: "flex", justifyContent: "space-between", gap: 10 }}><span>{nome}</span><span className={`p-chip ${ok ? "ativa" : "agendado"}`}>{ok ? "Ligado" : falta}</span></li>;
  return (
    <>
      <div className="p-topo"><div><h1 className="p-h1">WhatsApp</h1><p className="p-sub">Tudo que a VN mandou e recebeu, e o que está ligado.</p></div></div>
      {sp.erro && <p className="p-erro" role="alert" style={{ marginBottom: 14 }}>{sp.erro}</p>}
      <div className="p-linha" style={{ alignItems: "start", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", marginBottom: 14 }}>
        <div className="p-card">
          <b>Integrações</b>
          <ul style={{ listStyle: "none", padding: 0, margin: "10px 0 0", display: "grid", gap: 10 }}>
            {ligado(!!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID), "WhatsApp oficial (Meta)", "Simulado")}
            {ligado(!!process.env.ANTHROPIC_API_KEY, "Assistente com IA", "Falta a chave")}
            {ligado(!!process.env.ASAAS_API_KEY, `Asaas ${process.env.ASAAS_AMBIENTE === "producao" ? "(produção)" : "(teste)"}`, "Falta a chave")}
            {ligado(nfseConfigurada(), "Nota fiscal (NFS-e)", "Falta configurar")}
          </ul>
        </div>
        <form action={testarAssistente} className="p-card p-form">
          <b>Testar o assistente</b>
          <p className="p-sub" style={{ margin: 0, fontSize: 14 }}>Escreva como um cliente escreveria. A resposta aparece abaixo e nada sai para ninguém.</p>
          <input className="p-in" name="texto" required placeholder="Tem horário amanhã de tarde pra corte e barba?" />
          <button className="p-btn y">Enviar</button>
        </form>
      </div>
      <div className="p-card p-wrap-tab">
        <table className="p-tab">
          <thead><tr><th>Quando</th><th>Para / de</th><th>Tipo</th><th>Mensagem</th><th>Situação</th></tr></thead>
          <tbody>
            {ms.map((m) => (
              <tr key={m.id}>
                <td style={{ whiteSpace: "nowrap", color: "var(--mute)" }}>{diaExtenso(utcParaLocal(m.criadoEm).dia, true)} {utcParaLocal(m.criadoEm).hhmm}</td>
                <td style={{ whiteSpace: "nowrap" }}>{m.direcao === "entrada" ? "De " : ""}{m.telefone.replace(/^55(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3")}</td>
                <td>{TIPO[m.tipo] ?? m.tipo}</td>
                <td style={{ maxWidth: 520 }}>{m.texto}</td>
                <td><span className={`p-chip ${m.status === "enviado" ? "ativa" : m.status === "erro" ? "faltou" : ""}`}>{m.status === "simulado" ? "Não enviada (demonstração)" : m.status === "recebido" ? "Recebida" : m.status === "erro" ? "Erro" : "Enviada"}</span></td>
              </tr>
            ))}
            {!ms.length && <tr><td colSpan={5} style={{ color: "var(--mute)" }}>Nenhuma mensagem ainda.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
