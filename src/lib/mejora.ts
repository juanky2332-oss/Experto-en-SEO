import "server-only";
import { sql } from "@/lib/db";
import { registrar } from "@/lib/acciones";
import { hoyMadrid } from "@/lib/ritmo";

// Plan de mejora y números (29-11-2026, él: «darle una vuelta en profundidad… con recomendaciones y pasos a seguir para ir
// mejorando día a día»). Lo lee el panel de Juanky → «Instagram y web» (pestañas «Cómo vamos» y «Plan de mejora»).
// Los números salen de lo que ya se guarda (ig_metricas, ig_semanas, visitas, reservas, contactos, ig_acciones):
// nada se escribe a mano.

export type Paso = { texto: string; quien: "tu" | "claude" | "auto"; fecha?: string; hecho: boolean; hecho_at?: string | null };
export type Mejora = { id: string; orden: number; area: string; titulo: string; por_que: string; medida: string | null; revisar: string | null; estado: string; resultado: string | null; pasos: Paso[] };

/** Objetivos de cada número (semáforo): «bien» si llega, «cerca» si va por la mitad. */
export const OBJETIVOS = {
  reels: { min: 3, txt: "3-4 por semana (más no ayuda si no se ven enteros)" },
  vistas: { min: 300, txt: "300 visualizaciones de reels a la semana sin promoción" },
  retencion: { min: 15, txt: "15 s vistos de media (casi la mitad de un reel de 30-35 s)" },
  guardados: { min: 2, txt: "2 guardados + compartidos a la semana (lo que más mueve Instagram)" },
  seguidoresNuevos: { min: 5, txt: "5 seguidores nuevos a la semana" },
  visitasIg: { min: 15, txt: "15 visitas a la web desde Instagram a la semana" },
  diagnostico: { min: 5, txt: "5 visitas a /diagnostico/ a la semana" },
  conversaciones: { min: 3, txt: "3 conversaciones con empresas a la semana (mensajes o correos)" },
  citas: { min: 1, txt: "1 cita de diagnóstico al mes (la que de verdad cuenta)" },
} as const;

const lunes = (f: string) => { const d = new Date(f + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
const sumar = (f: string, n: number) => { const d = new Date(f + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** Los números de las últimas `n` semanas (lunes a domingo, la actual incluida aunque no haya acabado). */
export async function numeros(n = 8) {
  const hoy = hoyMadrid();
  const ini = sumar(lunes(hoy), -7 * (n - 1));
  const reels = await sql<{ s: string; n: number; vistas: number; ret: number | null; gs: number; com: number }[]>`
    select to_char(date_trunc('week', publicado_at at time zone 'Europe/Madrid'), 'YYYY-MM-DD') s, count(*)::int n,
      coalesce(sum((datos->>'vistas')::int), 0)::int vistas,
      avg(nullif((datos->>'retencionMs')::numeric, 0)) / 1000 ret,
      coalesce(sum((datos->>'guardados')::int + (datos->>'compartidos')::int), 0)::int gs,
      coalesce(sum((datos->>'comentarios')::int), 0)::int com
    from seo.ig_metricas where tipo in ('reel', 'carrusel') and publicado_at >= ${ini}::date group by 1`;
  const web = await sql<{ s: string; ig: number; diag: number; total: number }[]>`
    select to_char(date_trunc('week', created_at at time zone 'Europe/Madrid'), 'YYYY-MM-DD') s,
      count(*) filter (where ref ilike '%instagram%')::int ig, count(*) filter (where ruta = '/diagnostico/')::int diag, count(*)::int total
    from seo.visitas where evento = 'visita' and created_at >= ${ini}::date group by 1`;
  const citas = await sql<{ s: string; n: number }[]>`select to_char(date_trunc('week', created_at at time zone 'Europe/Madrid'), 'YYYY-MM-DD') s, count(*)::int n
    from seo.reservas where not coalesce(es_prueba, false) and created_at >= ${ini}::date group by 1`;
  const contactos = await sql<{ s: string; n: number }[]>`select to_char(date_trunc('week', created_at at time zone 'Europe/Madrid'), 'YYYY-MM-DD') s, count(*)::int n
    from seo.contactos where not coalesce(es_prueba, false) and created_at >= ${ini}::date group by 1`;
  const mensajes = await sql<{ s: string; n: number }[]>`select to_char(date_trunc('week', fecha), 'YYYY-MM-DD') s, count(*)::int n
    from seo.ig_acciones where tipo = 'mensaje' and fecha >= ${ini}::date group by 1`.catch(() => []);
  const semanas = await sql<{ s: string; seg: { inicio?: number; fin?: number; nuevos?: string[] } | null }[]>`
    select to_char(semana, 'YYYY-MM-DD') s, datos->'seguidores' seg from seo.ig_semanas where semana >= ${ini}::date`;
  const de = <T extends { s: string }>(l: T[], s: string) => l.find((x) => x.s === s);

  const filas = [];
  for (let s = ini; s <= hoy; s = sumar(s, 7)) {
    const r = de(reels, s), w = de(web, s), sem = de(semanas, s);
    filas.push({
      semana: s, enCurso: sumar(s, 6) >= hoy,
      reels: r?.n ?? 0, vistas: r?.vistas ?? 0, retencion: r?.ret != null ? Math.round(Number(r.ret) * 10) / 10 : null,
      guardados: r?.gs ?? 0, comentarios: r?.com ?? 0,
      seguidores: sem?.seg?.fin ?? null, seguidoresNuevos: sem?.seg?.nuevos?.length ?? null,
      visitasWeb: w?.total ?? 0, visitasIg: w?.ig ?? 0, diagnostico: w?.diag ?? 0,
      conversaciones: (de(mensajes, s)?.n ?? 0) + (de(contactos, s)?.n ?? 0), citas: de(citas, s)?.n ?? 0,
    });
  }
  // las semanas de antes de empezar en Instagram (sin ninguna publicación) no cuentan: solo meterían rojos sin sentido
  while (filas.length > 1 && filas[0].reels === 0 && filas[0].vistas === 0) filas.shift();
  return { semanas: filas, objetivos: OBJETIVOS };
}

export async function mejoras() {
  return sql<Mejora[]>`select id, orden, area, titulo, por_que, medida, revisar::text revisar, estado, resultado, pasos from seo.mejoras order by orden, id`;
}

/** Marca o desmarca un paso de una mejora (y queda en el historial). */
export async function marcarPaso(id: string, i: number, hecho: boolean, desde = "panel de Juanky") {
  const [m] = await sql<Mejora[]>`select id, titulo, pasos from seo.mejoras where id = ${id}`;
  if (!m || !m.pasos[i]) return false;
  const pasos = m.pasos.map((p, k) => (k === i ? { ...p, hecho, hecho_at: hecho ? new Date().toISOString() : null } : p));
  await sql`update seo.mejoras set pasos = ${sql.json(pasos as never)}, updated_at = now() where id = ${id}`;
  await registrar({ origin: "app", action: hecho ? "paso_hecho" : "paso_desmarcado", target_type: "mejoras", target_id: `${id}#${i + 1}`,
    summary: `${hecho ? "✓ Paso hecho" : "↺ Paso desmarcado"} en «${m.titulo}»: ${m.pasos[i].texto.slice(0, 120)} · desde ${desde.slice(0, 60)}`,
    before: { hecho: m.pasos[i].hecho }, after: { hecho } });
  return true;
}
