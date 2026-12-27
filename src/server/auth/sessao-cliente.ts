import "server-only";
import { cookies } from "next/headers";
import { COOKIE_CLIENTE, lerTokenCliente } from "./cliente";
export async function clienteLogado() {
  return lerTokenCliente((await cookies()).get(COOKIE_CLIENTE)?.value);
}
