import { NextResponse, type NextRequest } from "next/server";
import { mismaClave } from "@/lib/sesion";
import { claveCalendario } from "@/lib/calendario";
import { marcarPaso, mejoras, numeros } from "@/lib/mejora";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

// Plan de mejora y números semanales para el panel de Juanky (29-11-2026). Misma clave que el calendario (x-cal-key).
const autorizado = (req: NextRequest) => mismaClave(req.headers.get("x-cal-key"), claveCalendario());

export async function GET(req: NextRequest) {
  if (!autorizado(req)) return NextResponse.json({ error: "no autorizado" }, { status: 401 });
  const [n, m, historial] = await Promise.all([
    numeros(6),
    mejoras(),
    sql<{ at: string; resumen: string }[]>`select created_at at, summary resumen from seo.actions where target_type = 'mejoras' order by created_at desc limit 30`,
  ]);
  return NextResponse.json({ generado: new Date().toISOString(), ...n, mejoras: m, historial }, { headers: { "cache-control": "no-store" } });
}

export async function POST(req: NextRequest) {
  if (!autorizado(req)) return NextResponse.json({ error: "no autorizado" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { id?: string; paso?: number; hecho?: boolean; desde?: string };
  if (!b.id || typeof b.paso !== "number" || typeof b.hecho !== "boolean") return NextResponse.json({ error: "faltan id, paso y hecho" }, { status: 400 });
  return (await marcarPaso(b.id.slice(0, 80), b.paso, b.hecho, b.desde)) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "ese paso no existe" }, { status: 404 });
}
