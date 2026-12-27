import Link from "next/link";
import { exigirEquipe } from "@/server/painel/sessao";
import { agendaDoDia } from "@/server/agenda/agendamentos";
import { filtroProfissional } from "@/server/auth/equipe";
import { catalogo, diaExtenso, reais0 } from "@/server/painel/catalogo";
import { diaUtil, hojeLocal, minutos, somarDias, utcParaLocal } from "@/server/agenda/tempo";
import { bloquear, novoAgendamento } from "./acoes";

export const instant = false;
const INI = 9 * 60, FIM = 20 * 60, PX = 1.7;

export default async function Agenda({ searchParams }: { searchParams: Promise<{ dia?: string; erro?: string }> }) {
  const { db, sessao } = await exigirEquipe();
  const sp = await searchParams;
  const hoje = hojeLocal();
  // Domingo ou feriado: abre no próximo dia de funcionamento.
  let aberto = hoje;
  while (!diaUtil(aberto)) aberto = somarDias(aberto, 1);
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(sp.dia ?? "") ? sp.dia! : aberto;
  const cols = await agendaDoDia(db, sessao.barbeariaId, dia, filtroProfissional(sessao));
  const cat = await catalogo(db, sessao.barbeariaId);
  const total = cols.reduce((t, c) => t + c.itens.length, 0);
  const valor = cols.reduce((t, c) => t + c.itens.reduce((x, i) => x + i.valorCentavos, 0), 0);
  const agora = utcParaLocal(new Date());
  const yAgora = dia === hoje ? (minutos(agora.hhmm) - INI) * PX : -1;
  const altura = (FIM - INI) * PX;
  const eBarbeiro = sessao.papel === "barbeiro";

  return (
    <>
      <div className="p-topo">
        <div>
          <h1 className="p-h1">Agenda</h1>
          <p className="p-sub">{!diaUtil(dia) ? "A VN não abre nesse dia. " : !sp.dia && aberto !== hoje ? "Hoje a VN está fechada; esta é a agenda do próximo dia. " : ""}{total} {total === 1 ? "horário" : "horários"} · {reais0(valor)} previstos</p>
        </div>
        <div className="ag-nav">
          <Link className="p-btn sm" href={`/painel?dia=${somarDias(dia, -1)}`} aria-label="Dia anterior">‹</Link>
          <span className="ag-dia">{dia === hoje ? "Hoje" : diaExtenso(dia, true)}</span>
          <Link className="p-btn sm" href={`/painel?dia=${somarDias(dia, 1)}`} aria-label="Próximo dia">›</Link>
          {dia !== hoje && <Link className="p-btn sm" href="/painel">Hoje</Link>}
        </div>
      </div>
      {sp.erro && <p className="p-erro" role="alert" style={{ marginBottom: 14 }}>{sp.erro}</p>}

      <div className="p-btns" style={{ marginBottom: 14, alignItems: "flex-start" }}>
        <details className="p-card" style={{ flex: "1 1 420px" }}>
          <summary>Marcar horário</summary>
          <form action={novoAgendamento} className="p-form">
            <input type="hidden" name="dia" value={dia} />
            <div className="p-linha">
              <label>Cliente<input className="p-in" name="nome" required placeholder="Nome" /></label>
              <label>WhatsApp<input className="p-in" name="telefone" required type="tel" placeholder="(31) 99999-9999" /></label>
            </div>
            <div className="p-linha">
              <label>Serviço<select className="p-in" name="servicos" required>{cat.servicos.map((x) => <option key={x.id} value={x.id}>{x.nome} · {x.duracaoMin} min</option>)}</select></label>
              {!eBarbeiro && <label>Barbeiro<select className="p-in" name="profissional"><option value="">Quem estiver livre</option>{cat.profissionais.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>}
              <label>Hora<input className="p-in" name="hora" type="time" step={1800} min="09:00" max="19:30" required /></label>
            </div>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}><input type="checkbox" name="avisar" defaultChecked /> Mandar confirmação no WhatsApp</label>
            <button className="p-btn y">Marcar</button>
          </form>
        </details>
        <details className="p-card" style={{ flex: "1 1 300px" }}>
          <summary>Bloquear horário</summary>
          <form action={bloquear} className="p-form">
            <input type="hidden" name="dia" value={dia} />
            {!eBarbeiro && <label>Quem<select className="p-in" name="profissional"><option value="">Barbearia toda</option>{cat.profissionais.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>}
            <div className="p-linha">
              <label>De<input className="p-in" name="de" type="time" required defaultValue="12:00" /></label>
              <label>Até<input className="p-in" name="ate" type="time" required defaultValue="13:00" /></label>
            </div>
            <label>Motivo<input className="p-in" name="motivo" placeholder="Almoço, médico..." /></label>
            <button className="p-btn">Bloquear</button>
          </form>
        </details>
      </div>

      <div className="ag" style={{ ["--cols" as string]: cols.length }}>
        <div className="ag-cab vazio" />
        {cols.map((c) => (
          <div key={c.profissional.id} className="ag-cab">{c.profissional.nome}<small>{c.itens.length}</small></div>
        ))}
        <div className="ag-regua" style={{ height: altura, position: "sticky" }}>
          <div style={{ position: "relative", height: altura }}>
            {Array.from({ length: (FIM - INI) / 60 + 1 }, (_, i) => <span key={i} style={{ top: i * 60 * PX }}>{String(9 + i).padStart(2, "0")}h</span>)}
          </div>
        </div>
        {cols.map((c) => (
          <div key={c.profissional.id} className="ag-col" style={{ height: altura, ["--px" as string]: `${PX}px` }}>
            {yAgora >= 0 && yAgora <= altura && <div className="ag-agora" style={{ top: yAgora }} aria-hidden />}
            {c.bloqueios.map((b) => (
              <div key={b.id} className="ag-bloq" style={{ top: Math.max(0, (minutos(b.hora) - INI) * PX), height: (minutos(b.ate) - minutos(b.hora)) * PX }}>{b.motivo || "Bloqueado"} · {b.hora} às {b.ate}</div>
            ))}
            {c.itens.map((i) => (
              <Link key={i.id} href={`/painel/agendamento/${i.id}`} className={`ag-item ${i.status}`} style={{ top: (minutos(i.hora) - INI) * PX + 1, height: Math.max(28, (minutos(i.ate) - minutos(i.hora)) * PX - 3) }}>
                <b>{i.hora} {i.cliente.nome}</b>
                {i.servicos.join(" + ")}
              </Link>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
