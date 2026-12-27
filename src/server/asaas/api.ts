// Cliente da API do Asaas (v3). Liga com ASAAS_API_KEY; ASAAS_AMBIENTE=producao usa a API de produção, senão o sandbox.
export type Asaas = <T = Record<string, unknown>>(metodo: "GET" | "POST" | "DELETE", caminho: string, corpo?: unknown) => Promise<T>;

export class ErroAsaas extends Error {
  constructor(msg: string, public status?: number) { super(msg); }
}

export function criarAsaas(chave: string, producao: boolean, f: typeof fetch = fetch): Asaas {
  const base = producao ? "https://api.asaas.com/v3" : "https://api-sandbox.asaas.com/v3";
  return async (metodo, caminho, corpo) => {
    const r = await f(base + caminho, {
      method: metodo,
      headers: { access_token: chave, "Content-Type": "application/json", "User-Agent": "vn-plataforma" },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    const dados = (await r.json().catch(() => ({}))) as { errors?: { description: string }[] };
    if (!r.ok) throw new ErroAsaas(dados.errors?.map((e) => e.description).join(" ") || `Asaas respondeu ${r.status}`, r.status);
    return dados as never;
  };
}

export function asaasDoAmbiente(): Asaas | null {
  const k = process.env.ASAAS_API_KEY;
  return k ? criarAsaas(k, process.env.ASAAS_AMBIENTE === "producao") : null;
}
