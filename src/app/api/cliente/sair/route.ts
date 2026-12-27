import { cookies } from "next/headers";
import { json } from "@/server/publico";
import { COOKIE_CLIENTE } from "@/server/auth/cliente";
export async function POST() {
  (await cookies()).delete(COOKIE_CLIENTE);
  return json({ ok: true });
}
