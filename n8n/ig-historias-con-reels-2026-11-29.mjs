// 29-11-2026 · Historias que acompañan al reel de su día (él: «que la historia que suba junto con los reels tenga sentido»).
// Orden de la noche en un día de reel: 20:30 las 2 historias del día (las dos del MISMO tema que el reel, para preparar),
// 21:00 el reel (sábados 22:30) y, justo al publicarse, la historia automática «Nuevo vídeo» que lleva al reel (reelNoche →
// avisoHistoria). Los días sin reel llevan historias de otros temas. Las que se quedan sin día pasan a la reserva (sin fecha
// ni orden: no salen solas) para enero.
// Uso: node --env-file=.env.local n8n/ig-historias-con-reels-2026-11-29.mjs
import postgres from 'postgres';
const sql = postgres(process.env.DATABASE_URL, { ssl: 'require' });
const BASE = 'https://experto-en-seo.vercel.app/api/ig/historia?id=';
const CTA = 'Diagnóstico gratis · enlace en el perfil';
const P = (o) => ({ v: 3, plantilla: 'problema', etiqueta: '¿Te pasa?', cierre: CTA, ...o });
const T = (o) => ({ v: 3, plantilla: 'truco', etiqueta: 'Truco del día', tuerqui: 'senala', ...o });

// nuevas, para los reels que no tenían historias de su tema
const NUEVAS = [
  // 07-12 · reel «Eso a mí no me llegó» (albaranes firmados)
  ['h3-truco-firma-entrega', T({ titulo: 'Que firmen el albarán en la entrega', acento: 'en la entrega',
    puntos: ['Llévalo en el móvil o en papel', 'Haz una foto del firmado antes de irte'], dice: 'Firmado y con foto, se acabó el «eso a mí no me llegó».' })],
  // 11-12 · reel «Tu oficina en un audio» (notas de voz al bot)
  ['h3-audio-notas', P({ etiqueta: '¿Te suena?', tuerqui: 'agobiado', titulo: '¿Apuntas las cosas en mil sitios?', acento: 'mil sitios',
    antes: 'Papelitos, notas y mensajes a ti mismo', ahora: 'Mandas un audio y queda apuntado donde toca', dice: 'Tú habla, que yo lo apunto todo en su sitio.' })],
  ['h3-truco-dictar', T({ titulo: 'Dicta en vez de escribir', acento: 'Dicta',
    puntos: ['Pulsa el micrófono del teclado del móvil', 'Habla con calma y repásalo antes de enviar'], dice: 'Con las manos ocupadas, la voz no falla.' })],
  // 18-12 · reel «¿Precio a ojo?» (calculadora con el precio del metal de hoy)
  ['h3-precio-metal', P({ tuerqui: 'piensa', titulo: '¿Presupuestas con precios viejos?', acento: 'precios viejos',
    antes: 'El metal ha subido y tu presupuesto no', ahora: 'Calcula con el precio del material de hoy', dice: 'Precio de hoy, margen de verdad.' })],
  // 28-12 · reel «Cobra sin apuros» (clientes de obra que pagan tarde)
  ['h3-truco-obra-a-cuenta', T({ titulo: 'Cobra las obras largas por partes', acento: 'por partes',
    puntos: ['Una parte al empezar, otra a mitad y el resto al final', 'Déjalo por escrito en el presupuesto'], dice: 'Así nunca adelantas tú todo el dinero.' })],
];

// día → [historias] (la primera sale primero). R = el reel o carrusel de ese día.
const DIAS = [
  ['2026-11-30', ['h3-margen', 'h3-planos']],                       // R carrusel «5 errores que se comen tu margen»
  ['2026-12-01', ['h3-ia-correos', 'h3-citas']],
  ['2026-12-02', ['h-web-v2', 'h3-truco-maps']],                    // R «Tu web, pieza a pieza»
  ['2026-12-03', ['h3-stock', 'h3-ia-manual']],
  ['2026-12-04', ['h-documentos-v2', 'h3-truco-correo']],           // R «Tu equipo de IA» (la oficina: correos y papeles)
  ['2026-12-07', ['h3-firmas', 'h3-truco-firma-entrega']],          // R «Eso a mí no me llegó» (albaranes firmados)
  ['2026-12-08', ['h3-vacaciones', 'h3-truco-copias']],
  ['2026-12-09', ['h3-mes', 'h3-excel']],                           // R «¿Cómo va el mes? Bien… creo» (informes)
  ['2026-12-10', ['h3-truco-whatsapp', 'h3-ia-fichas']],
  ['2026-12-11', ['h3-audio-notas', 'h3-truco-dictar']],            // R «Tu oficina en un audio»
  ['2026-12-14', ['h3-presu-olvidados', 'h3-truco-caducidad']],     // R «Presupuestos que se enfrían»
  ['2026-12-15', ['h3-truco-enero', 'h3-ia-contratos']],
  ['2026-12-16', ['h3-dias-cobro', 'h3-truco-vencimiento']],        // R «La agenda que también cobra»
  ['2026-12-17', ['h3-papeles-navidad', 'h3-ia-felicitar']],
  ['2026-12-18', ['h3-precio-metal', 'h3-truco-tarifas']],          // R «¿Precio a ojo?»
  ['2026-12-21', ['h3-mostrador', 'h3-albaran-perdido']],           // R ferretería «Tu mostrador, sin papeles»
  ['2026-12-22', ['h3-ia-resumen-anio', 'h3-truco-ausencia']],
  ['2026-12-23', ['h3-citas-noche', 'h3-truco-whatsapp-ausencia']], // R clínica «atendiendo 24/7»
  ['2026-12-28', ['h3-obra-paga-tarde', 'h3-truco-obra-a-cuenta']], // R ferretería «Cobra sin apuros»
  ['2026-12-29', ['h3-trimestre-prisas', 'h3-truco-limpieza']],
  ['2026-12-30', ['h3-truco-objetivos', 'h3-ia-automatizar']],      // R «¿Qué tal el año?»
];
const DESDE = DIAS[0][0], HASTA = '2026-12-31';

// 1) las nuevas
const [m] = await sql`select coalesce(max(orden), 0)::int n from seo.ig_cola where tipo = 'historia'`;
let orden = m.n;
for (const [id, datos] of NUEVAS) {
  orden++;
  await sql`insert into seo.ig_cola (id, tipo, titulo, texto, estado, datos, historia_url, orden)
    values (${id}, 'historia', ${datos.titulo}, '', 'pendiente', ${sql.json(datos)}, ${BASE + id}, ${orden})
    on conflict (id) do update set titulo = excluded.titulo, datos = excluded.datos, historia_url = excluded.historia_url
    where seo.ig_cola.estado in ('pendiente', 'propuesto')`;
}

// 2) cada historia a su día y en su orden; las que no están en el reparto pasan a la reserva
const asignadas = DIAS.flatMap(([, ids]) => ids);
if (new Set(asignadas).size !== asignadas.length) throw new Error('una historia está en dos días');
const titulos = {};
for (const [fecha, ids] of DIAS) for (const id of ids) {
  orden++;
  const r = await sql`update seo.ig_cola set fecha = ${fecha}, orden = ${orden} where id = ${id} and tipo = 'historia' and estado in ('pendiente', 'propuesto') returning titulo`;
  if (!r.length) throw new Error(`no está pendiente: ${id}`);
  titulos[id] = r[0].titulo;
}
const reserva = await sql`update seo.ig_cola set fecha = null, orden = null where tipo = 'historia' and estado in ('pendiente', 'propuesto')
  and fecha between ${DESDE}::date and ${HASTA}::date and not (id = any(${asignadas})) returning id`;

// 3) el plan diario: la línea de historias de cada día
for (const [fecha, ids] of DIAS) {
  const [d] = await sql`select tareas from seo.ig_plan where fecha = ${fecha}`;
  if (!d) throw new Error(`sin día de plan ${fecha}`);
  const reel = d.tareas.some((t) => t.ref);
  const detalle = `Historias 20:30: ${ids.map((id) => `«${titulos[id]}»`).join(' + ')}${reel ? ' + aviso del reel (sale solo al publicarse)' : ''}`;
  const tareas = d.tareas.map((t) => (t.tipo === 'historia' ? { ...t, detalle } : t));
  if (!tareas.some((t) => t.tipo === 'historia')) tareas.splice(reel ? 1 : 0, 0, { tipo: 'historia', detalle });
  await sql`update seo.ig_plan set tareas = ${sql.json(tareas)} where fecha = ${fecha}`;
}

// 4) trazabilidad
await sql`insert into seo.actions (origin, action, target_type, target_id, summary, after) values ('sistema', 'plan_instagram', 'ig_plan', 'ig-historias-con-reels-2026-11-29',
  ${`Historias recolocadas para que acompañen al reel de su día (30-11 al 30-12): ${NUEVAS.length} nuevas, ${reserva.length} a la reserva para enero`},
  ${sql.json({ dias: Object.fromEntries(DIAS), nuevas: NUEVAS.map(([id]) => id), reserva: reserva.map((r) => r.id) })})`;

console.log('reserva:', reserva.map((r) => r.id).join(', '));
for (const d of await sql`select fecha::text f, tareas from seo.ig_plan where fecha between ${DESDE}::date and ${HASTA}::date order by fecha`) {
  const r = d.tareas.find((t) => t.ref), h = d.tareas.find((t) => t.tipo === 'historia');
  console.log(d.f, r ? `🎬 ${r.detalle.replace(/^.*?: /, '').slice(0, 45)}` : '—', '\n    ', h ? h.detalle : '(sin historias)');
}
await sql.end();
