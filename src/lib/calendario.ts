import "server-only";
import { createHmac } from "node:crypto";
import { sql } from "@/lib/db";
import { hoyMadrid } from "@/lib/ritmo";
import { registrar } from "@/lib/acciones";

// Calendario de Juanky (29-11-2026, él: «quiero meterme y saber directamente lo que tengo que hacer, sin preguntar»).
// Lo lee el apartado «Instagram y web» del panel de Juanky (agente-juanky-app) por /api/ig/calendario.
// - Lo que SALE SOLO: reels/carruseles (ig_plan + ig_cola) e historias (ig_cola con fecha), con su vídeo, portada y texto.
// - Lo que hace EL AGENTE solo: seguir, me gusta y comentarios (tareas del ig_plan sin pieza).
// - Lo que le toca a ÉL: seo.mis_tareas (plan de captación) + rutinas diarias generadas aquí.
// Trazabilidad (él: «hazlo súper trazable»): cada marca/desmarca queda en seo.actions (target_type 'mis_tareas', se ve en
// Historial del panel SEO y abajo del calendario), cada tarea lleva cuándo se hizo y de dónde sale, y cada pieza su origen.

export const claveCalendario = () => createHmac("sha256", process.env.CRON_SECRET ?? "").update("calendario-juanky").digest("hex").slice(0, 32);

type TareaPlan = { tipo: string; ref?: string | null; detalle: string };
type Pieza = { id: string; tipo: string; titulo: string; texto: string; video_url: string | null; portada_url: string | null; historia_url: string | null; estado: string; ig_url: string | null; fecha: string | null; orden: number | null; publicado_at: string | null; datos: { imagenes?: string[] } | null };
type MiTarea = { id: string; fecha: string; area: string; titulo: string; detalle: string | null; enlace: string | null; minutos: number | null; hecho: boolean; hecho_at: string | null; created_at: string };

export type Publicacion = { id: string; tipo: string; hora: string; titulo: string; texto: string; video: string | null; portada: string | null; imagenes: string[]; estado: string; enlace: string | null; publicadoAt: string | null; origen: string };
export type Tarea = { id: string; area: string; titulo: string; detalle: string | null; enlace: string | null; minutos: number | null; hora: string | null; hecho: boolean; rutina: boolean; hechoAt: string | null; origen: string };
export type DiaCal = { fecha: string; festivo: string | null; publicaciones: Publicacion[]; historias: Publicacion[]; agente: string[]; tareas: Tarea[]; avisos: string[] };

const FESTIVOS: Record<string, string> = {
  "2026-12-08": "Inmaculada", "2026-12-24": "Nochebuena", "2026-12-25": "Navidad", "2026-12-31": "Nochevieja", "2027-01-01": "Año Nuevo", "2027-01-06": "Reyes",
  "2027-03-19": "San José", "2027-04-01": "Jueves Santo", "2027-04-02": "Viernes Santo",
};
const dm = (f: string | null) => (f ? `${Number(f.slice(8))}-${Number(f.slice(5, 7))}` : "—");
const sumar = (f: string, n: number) => { const d = new Date(f + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const diaSemana = (f: string) => new Date(f + "T12:00:00Z").getUTCDay(); // 0 domingo
const horaDe = (detalle: string, f: string) => detalle.match(/(\d{1,2}:\d{2})/)?.[1] ?? (diaSemana(f) === 6 ? "22:30" : "21:00");

const aPub = (p: Pieza, hora: string, origen: string): Publicacion => ({
  id: p.id, tipo: p.tipo, hora, titulo: p.titulo, texto: p.texto, video: p.video_url, portada: p.portada_url ?? p.historia_url,
  imagenes: p.datos?.imagenes ?? [], estado: p.estado, enlace: p.ig_url, publicadoAt: p.publicado_at, origen,
});

/** Rutinas de cada día (no hace falta sembrarlas): id fijo por día para poder marcarlas. */
function rutinas(f: string, hayReel: Publicacion | undefined): Omit<Tarea, "hecho" | "hechoAt" | "origen">[] {
  const d = diaSemana(f);
  const out: Omit<Tarea, "hecho" | "hechoAt" | "origen">[] = [];
  const laborable = d >= 1 && d <= 5 && !FESTIVOS[f];
  if (laborable) out.push({ id: `r-${f}-mensajes`, area: "clientes", hora: "19:00", minutos: 10, rutina: true, enlace: null,
    titulo: "Escribe a las empresas de «Para escribir hoy»",
    detalle: "Te llegan a Telegram a las 19:00 (hasta 3, con el mensaje sugerido). Mándalos tú desde Instagram, retocándolos a tu manera. Si no llega ninguna, nada que hacer." });
  if (hayReel) {
    const [h, m] = hayReel.hora.split(":").map(Number);
    const despues = `${String(h).padStart(2, "0")}:${String(m + 5).padStart(2, "0")}`;
    out.push({ id: `r-${f}-reel`, area: "instagram", hora: despues, minutos: 5, rutina: true, enlace: "https://www.instagram.com/transformaconia.oficial/",
      titulo: `Mira que ha salido «${hayReel.titulo}» y contesta`,
      detalle: "Comprueba que se ve bien en el perfil. Durante la primera hora contesta los comentarios y mensajes que lleguen: es cuando más ayuda a que Instagram lo enseñe." });
  }
  if (laborable && d === 1) out.push({ id: `r-${f}-numeros`, area: "web", hora: null, minutos: 5, rutina: true, enlace: null,
    titulo: "Mira «Cómo vamos» (pestaña de arriba)",
    detalle: "Los números de la semana pasada con su objetivo: reels, web, conversaciones y citas. Si algo está en rojo dos semanas seguidas, díselo a Claude." });
  if (laborable && d === 2 && f >= "2026-12-15") out.push({ id: `r-${f}-google`, area: "google", hora: null, minutos: 10, rutina: true, enlace: "https://business.google.com/",
    titulo: "Publica una novedad en la ficha de Google",
    detalle: "Una frase sobre el reel de la semana (o un problema que resolvemos) + la portada + botón «Reservar» al diagnóstico. Sin precios." });
  return out;
}

/** El calendario de `desde` a `hasta` (ambos incluidos). */
export async function calendario(desde: string, hasta: string) {
  const plan = await sql<{ f: string; tareas: TareaPlan[] }[]>`select fecha::text f, tareas from seo.ig_plan where fecha between ${desde}::date and ${hasta}::date`;
  const piezas = await sql<Pieza[]>`select id, tipo, titulo, texto, video_url, portada_url, historia_url, estado, ig_url, fecha::text fecha, orden, publicado_at, datos from seo.ig_cola
    where estado <> 'descartado' and (fecha between ${desde}::date and ${hasta}::date or id in (select t->>'ref' from seo.ig_plan, jsonb_array_elements(tareas) t where fecha between ${desde}::date and ${hasta}::date))`;
  const mias = await sql<MiTarea[]>`select id, fecha::text fecha, area, titulo, detalle, enlace, minutos, hecho, hecho_at, created_at::text created_at from seo.mis_tareas where fecha between ${desde}::date and ${hasta}::date order by fecha, created_at`;
  const porId = new Map(piezas.map((p) => [p.id, p]));
  const planDe = new Map(plan.map((p) => [p.f, p.tareas]));
  const [{ ultHist }] = await sql<{ ultHist: string | null }[]>`select max(fecha)::text "ultHist" from seo.ig_cola where tipo = 'historia' and estado in ('pendiente', 'propuesto')`;
  const [{ ultSeguir }] = await sql<{ ultSeguir: string | null }[]>`select max(fecha)::text "ultSeguir" from seo.ig_plan, jsonb_array_elements(tareas) t where t->>'tipo' = 'seguir'`;
  const hoy = hoyMadrid();
  // hasta dónde hay reels SEGUIDOS (sin un hueco de más de 7 días): un reel suelto en enero no cuenta como «enero hecho»
  const fechasReel = (await sql<{ f: string }[]>`select distinct fecha::text f from seo.ig_plan, jsonb_array_elements(tareas) t
    where t->>'ref' is not null and fecha >= ${hoy}::date and estado <> 'rechazado' order by 1`).map((x) => x.f);
  let ultReel: string | null = null;
  for (const f of fechasReel) { if (ultReel && f > sumar(ultReel, 7)) break; ultReel = f; }
  const enPlan = new Set((await sql<{ ref: string }[]>`select distinct t->>'ref' ref from seo.ig_plan, jsonb_array_elements(tareas) t where t->>'ref' is not null`).map((x) => x.ref));

  const dias: DiaCal[] = [];
  for (let f = desde; f <= hasta; f = sumar(f, 1)) {
    const tareasPlan = planDe.get(f) ?? [];
    const publicaciones: Publicacion[] = [];
    const usadas = new Set<string>();
    for (const t of tareasPlan) {
      if (!t.ref) continue;
      const p = porId.get(t.ref);
      usadas.add(t.ref);
      if (p) publicaciones.push(aPub(p, horaDe(t.detalle, f), `plan del día (ig_plan ${f}) → pieza «${p.id}» de la cola`));
      else publicaciones.push({ id: t.ref, tipo: "reel", hora: horaDe(t.detalle, f), titulo: `⚠️ ${t.ref} no está en la cola`, texto: "", video: null, portada: null, imagenes: [], estado: "falta", enlace: null, publicadoAt: null, origen: `plan del día (ig_plan ${f}) → «${t.ref}» no está en la cola` });
    }
    // piezas con fecha que no están en el plan del día (por si acaso)
    // (el plan diario es el que manda: si la pieza está en algún día del plan, sale ese día y no el de la cola)
    for (const p of piezas) if (p.fecha === f && p.tipo !== "historia" && !usadas.has(p.id) && !enPlan.has(p.id)) publicaciones.push(aPub(p, diaSemana(f) === 6 ? "22:30" : "21:00", `cola (ig_cola «${p.id}», fecha ${f}), sin día en el plan`));
    const historias = piezas.filter((p) => p.tipo === "historia" && p.fecha === f).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)).map((p) => aPub(p, "20:30", `banco de historias (ig_cola «${p.id}», n.º ${p.orden ?? "—"})`));
    const agente = tareasPlan.filter((t) => !t.ref && t.tipo !== "historia").map((t) => (t.tipo === "preparar" ? `Para Claude: ${t.detalle}` : t.detalle));
    // 29-11-2026: el aviso sale SIEMPRE justo al publicarse la pieza (reelNoche → avisoHistoria), también los sábados
    const pieza = publicaciones.find((p) => p.estado !== "falta");
    if (pieza) agente.unshift(`${pieza.hora}: sale ${pieza.tipo === "carrusel" ? "el carrusel" : "el reel"} y, justo al publicarse, la historia «${pieza.tipo === "carrusel" ? "Nuevo en el perfil" : "Nuevo vídeo"}» que lleva a él`);

    const guardadas = new Map(mias.filter((m) => m.fecha === f).map((m) => [m.id, m]));
    // rutinas: de hoy en adelante (en días pasados solo las que se marcaron)
    const tareas: Tarea[] = rutinas(f, publicaciones[0]).filter((r) => f >= hoy || guardadas.has(r.id)).map((r) => ({ ...r, hecho: guardadas.get(r.id)?.hecho ?? false, hechoAt: guardadas.get(r.id)?.hecho_at ?? null, origen: `rutina diaria (${r.id})` }));
    for (const m of guardadas.values()) if (!m.id.startsWith("r-")) tareas.push({ id: m.id, area: m.area, titulo: m.titulo, detalle: m.detalle, enlace: m.enlace, minutos: m.minutos, hora: null, hecho: m.hecho, rutina: false, hechoAt: m.hecho_at, origen: `plan de captación (${m.id}, en el plan desde el ${dm(m.created_at.slice(0, 10))})` });
    // primero las del plan (lo importante del día), luego las rutinas por hora
    tareas.sort((a, b) => Number(a.rutina) - Number(b.rutina) || (a.hora ?? "").localeCompare(b.hora ?? ""));

    const avisos: string[] = [];
    const laborable = diaSemana(f) >= 1 && diaSemana(f) <= 5 && !FESTIVOS[f];
    if (laborable && f >= hoy && !historias.length && (!ultHist || f > ultHist)) avisos.push("Sin historias programadas");
    if (laborable && f >= hoy && (!ultSeguir || f > ultSeguir)) avisos.push("El agente no tiene empresas para seguir este día");
    dias.push({ fecha: f, festivo: FESTIVOS[f] ?? null, publicaciones, historias, agente, tareas, avisos });
  }

  // Avisos generales: lo que hay que pedirle a Claude con tiempo (2 semanas por delante)
  const generales: string[] = [];
  const en14 = sumar(hoy, 14);
  if (!ultHist || ultHist < en14) generales.push(`Las historias programadas llegan hasta el ${dm(ultHist)}. Dile a Claude «prepara dos semanas de Instagram» antes de esa fecha.`);
  if (!ultSeguir || ultSeguir < en14) generales.push(`El plan de seguir y comentar del agente llega hasta el ${dm(ultSeguir)}. Entra en la misma frase: «prepara dos semanas de Instagram».`);
  if (!ultReel || ultReel < sumar(hoy, 21)) generales.push(`Los reels programados llegan hasta el ${dm(ultReel)}. Dile a Claude «prepara los reels del mes siguiente».`);
  // historial: las últimas marcas (quién, cuándo y qué), y cómo va el rango
  const historial = await sql<{ at: string; accion: string; resumen: string; tarea: string | null }[]>`select created_at at, action accion, summary resumen, target_id tarea
    from seo.actions where target_type in ('mis_tareas', 'ig_plan') order by created_at desc limit 40`;
  const todas = dias.flatMap((d) => d.tareas.filter((t) => d.fecha <= hoy));
  const resumen = { hastaHoy: todas.length, hechasHastaHoy: todas.filter((t) => t.hecho).length, pendientesAtrasadas: dias.filter((d) => d.fecha < hoy).flatMap((d) => d.tareas.filter((t) => !t.hecho).map((t) => ({ fecha: d.fecha, id: t.id, titulo: t.titulo }))) };
  return { generado: new Date().toISOString(), hoy, desde, hasta, dias, avisos: generales, historial, resumen, hasta_historias: ultHist, hasta_seguir: ultSeguir, hasta_reels: ultReel };
}

export async function marcar(id: string, hecho: boolean, extra?: { area?: string; titulo?: string; desde?: string }) {
  const cuando = hecho ? new Date().toISOString() : null;
  const desde = (extra?.desde ?? "panel de Juanky").slice(0, 60);
  const apuntar = async (titulo: string, fecha: string, antes: boolean | null) => {
    await registrar({ origin: "app", action: hecho ? "tarea_hecha" : "tarea_desmarcada", target_type: "mis_tareas", target_id: id,
      summary: `${hecho ? "✓ Hecha" : "↺ Desmarcada"}: «${titulo}» (día ${dm(fecha)}) · desde ${desde}`, before: { hecho: antes }, after: { hecho, at: cuando } });
  };
  const [previa] = await sql<{ hecho: boolean; titulo: string; fecha: string }[]>`select hecho, titulo, fecha::text fecha from seo.mis_tareas where id = ${id}`;
  const r = await sql`update seo.mis_tareas set hecho = ${hecho}, hecho_at = ${cuando} where id = ${id} returning id`;
  if (r.length) { await apuntar(previa.titulo, previa.fecha, previa.hecho); return true; }
  // rutina (id «r-<fecha>-<tipo>»): se guarda la primera vez que se marca
  const m = id.match(/^r-(\d{4}-\d{2}-\d{2})-([a-z]+)$/);
  if (!m) return false;
  await sql`insert into seo.mis_tareas (id, fecha, area, titulo, hecho, hecho_at) values (${id}, ${m[1]}::date, ${extra?.area && ["instagram", "web", "google", "clientes"].includes(extra.area) ? extra.area : "instagram"}, ${(extra?.titulo ?? m[2]).slice(0, 200)}, ${hecho}, ${cuando})
    on conflict (id) do update set hecho = excluded.hecho, hecho_at = excluded.hecho_at`;
  await apuntar((extra?.titulo ?? m[2]).slice(0, 200), m[1], null);
  return true;
}
