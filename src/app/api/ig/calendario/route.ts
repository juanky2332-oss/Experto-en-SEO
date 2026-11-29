import { NextResponse, type NextRequest } from "next/server";
import { mismaClave } from "@/lib/sesion";
import { calendario, claveCalendario, marcar } from "@/lib/calendario";
import { hoyMadrid } from "@/lib/ritmo";

export const dynamic = "force-dynamic";

// Calendario de Instagram y web para el panel de Juanky (29-11-2026). Clave: cabecera x-cal-key (derivada de CRON_SECRET).
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const autorizado = (req: NextRequest) => mismaClave(req.headers.get("x-cal-key"), claveCalendario());

export async function GET(req: NextRequest) {
  if (!autorizado(req)) return NextResponse.json({ error: "no autorizado" }, { status: 401 });
  const q = req.nextUrl.searchParams;
  const hoy = hoyMadrid();
  const desde = FECHA.test(q.get("desde") ?? "") ? q.get("desde")! : hoy.slice(0, 8) + "01";
  const hasta = FECHA.test(q.get("hasta") ?? "") ? q.get("hasta")! : new Date(Date.parse(desde + "T12:00:00Z") + 62 * 864e5).toISOString().slice(0, 10);
  if (hasta < desde || Date.parse(hasta) - Date.parse(desde) > 120 * 864e5) return NextResponse.json({ error: "rango de fechas no válido (máx. 120 días)" }, { status: 400 });
  return NextResponse.json(await calendario(desde, hasta), { headers: { "cache-control": "no-store" } });
}

export async function POST(req: NextRequest) {
  if (!autorizado(req)) return NextResponse.json({ error: "no autorizado" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { id?: string; hecho?: boolean; area?: string; titulo?: string; desde?: string };
  if (!b.id || typeof b.hecho !== "boolean") return NextResponse.json({ error: "faltan id y hecho" }, { status: 400 });
  const ok = await marcar(b.id.slice(0, 80), b.hecho, { area: b.area, titulo: b.titulo, desde: b.desde });
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "esa tarea no existe" }, { status: 404 });
}
