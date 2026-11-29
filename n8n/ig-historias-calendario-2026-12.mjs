// 29-11-2026 · Historias y actividad del agente hasta final de año (él: «anda todo hasta final del año, con todo organizado»).
// Mismo modelo que ig-historias-calendario-2026-11.mjs: estilo 3 (claras), 2 historias de lunes a viernes a las 20:30, cada
// una con su fecha en seo.ig_cola.fecha, y en el plan diario (seo.ig_plan) las historias + seguir y comentar.
// Los temas acompañan al reel de cada día. Las funciones que se nombran son las que ya salen en los reels (sin prometer nada nuevo).
// Sin historias ni agente el 24 y el 31 (Nochebuena y Nochevieja: una cuenta de empresa no va siguiendo gente esa noche)
// ni el 25 (festivo). Sin precios.
// Uso: node --env-file=.env.local n8n/ig-historias-calendario-2026-12.mjs
import postgres from 'postgres';
const sql = postgres(process.env.DATABASE_URL, { ssl: 'require' });
const BASE = 'https://experto-en-seo.vercel.app/api/ig/historia?id=';
const CTA = 'Diagnóstico gratis · enlace en el perfil';
const P = (o) => ({ v: 3, plantilla: 'problema', etiqueta: '¿Te pasa?', cierre: CTA, ...o });
const T = (o) => ({ v: 3, plantilla: 'truco', etiqueta: 'Truco del día', tuerqui: 'senala', ...o });
const IA = (o) => ({ v: 3, plantilla: 'ia', etiqueta: 'IA que ya puedes usar', tuerqui: 'malabares', ...o });

const NUEVAS = [
  // 14-12 · reel «Presupuestos que se enfrían»
  ['h3-presu-olvidados', P({ etiqueta: '¿Te suena?', tuerqui: 'piensa', titulo: '¿Mandas presupuestos y no sabes nada más?', acento: 'no sabes nada más',
    antes: 'Lo mandas y te olvidas hasta que ya es tarde', ahora: 'Te avisa antes de que caduque para que llames', dice: 'Un presupuesto sin seguimiento es un cliente regalado.' })],
  ['h3-truco-caducidad', T({ titulo: 'Ponle fecha de caducidad a tus presupuestos', acento: 'fecha de caducidad',
    puntos: ['Dale 15 días de validez', 'Llama al cliente 3 días antes de que caduque'], dice: 'Con fecha, el cliente decide antes. ¡Y tú lo sabes antes!' })],
  // 15-12
  ['h3-albaran-perdido', P({ tuerqui: 'agobiado', titulo: '¿Buscas un albarán y no aparece?', acento: 'no aparece',
    antes: 'Cajones, carpetas y la guantera de la furgoneta', ahora: 'Una foto y queda guardado con su cliente', dice: 'Se acabó revolver cajones. ¡Que tienes cosas mejores que hacer!' })],
  ['h3-ia-contratos', IA({ titulo: 'Entiende un contrato largo en 5 minutos', acento: 'en 5 minutos',
    puntos: ['Pega el contrato en la IA', 'Pídele plazos, pagos y penalizaciones'], dice: 'Y lo importante, que te lo mire siempre tu asesor.' })],
  // 16-12 · reel «La agenda que también cobra»
  ['h3-dias-cobro', P({ tuerqui: 'celebra', titulo: '¿Se te pasan los días de cobro?', acento: 'días de cobro',
    antes: 'Te acuerdas cuando la factura ya ha vencido', ahora: 'Te sale en la agenda el mismo día que vence', dice: 'Cobrar a tiempo también es trabajar. ¡Y del bueno!' })],
  ['h3-truco-vencimiento', T({ titulo: 'Pide el pago con fecha, no «cuando puedas»', acento: 'con fecha',
    puntos: ['Pon el vencimiento en cada factura', 'El día antes, un mensaje corto de recuerdo'], dice: '«Cuando puedas» suele ser «nunca». ¡Palabra de tuerca!' })],
  // 17-12
  ['h3-papeles-navidad', P({ etiqueta: '¿Te suena?', tuerqui: 'agobiado', titulo: '¿Te vas de vacaciones con papeles pendientes?', acento: 'papeles pendientes',
    antes: 'Facturas y albaranes amontonados para enero', ahora: 'Cada papel registrado el mismo día que llega', dice: 'Vete tranquilo: a la vuelta, todo estará en su sitio.' })],
  ['h3-ia-felicitar', IA({ titulo: 'Felicita las fiestas sin copiar y pegar', acento: 'sin copiar y pegar',
    puntos: ['Dile a la IA a quién va y qué habéis hecho este año', 'Pídele un mensaje corto y personal, y repásalo'], dice: 'Un mensaje con nombre vale más que cien tarjetas.' })],
  // 18-12 · reel «¿Precio a ojo?»
  ['h3-truco-tarifas', T({ titulo: 'Revisa tus precios cuando sube el material', acento: 'cuando sube',
    puntos: ['Apunta el precio del material en cada presupuesto', 'Si sube, cambia tu tarifa antes del siguiente'], dice: 'Que la subida la pague el material, no tu margen.' })],
  ['h3-ia-pendientes', IA({ titulo: 'Ordena tus pendientes en un minuto', acento: 'en un minuto',
    puntos: ['Dicta al móvil todo lo que tienes pendiente', 'Pide a la IA una lista ordenada por urgencia'], dice: 'Tú dictas, la IA ordena y yo te aplaudo.' })],
  // 21-12 · reel «Tu mostrador, sin papeles» (ferretería)
  ['h3-mostrador', P({ tuerqui: 'senala', titulo: '¿El mostrador se te llena de papeles?', acento: 'de papeles',
    antes: 'Tickets, albaranes y pedidos por todas partes', ahora: 'Se registran solos y los encuentras al momento', dice: 'Un mostrador despejado vende más. ¡Y se limpia mejor!' })],
  ['h3-truco-enero', T({ titulo: 'Deja enero preparado antes de irte', acento: 'enero preparado',
    puntos: ['Apunta los 3 trabajos que arrancan en enero', 'Deja pedido el material que vas a necesitar'], dice: 'Así el día 7 no empiezas apagando fuegos.' })],
  // 22-12
  ['h3-ia-resumen-anio', IA({ titulo: 'Haz el resumen de tu año en 5 minutos', acento: 'en 5 minutos',
    puntos: ['Pasa a la IA tus ventas de cada mes', 'Pídele cuáles fueron tus mejores meses y clientes'], dice: 'Saber qué funcionó es la mitad del plan del año que viene.' })],
  ['h3-truco-ausencia', T({ etiqueta: 'Truco para Navidad', titulo: 'Activa en el correo la respuesta de vacaciones', acento: 'de vacaciones',
    puntos: ['Di hasta qué día estás fuera', 'Deja un teléfono solo para lo urgente'], dice: 'Descansar también es trabajo. ¡Y del importante!' })],
  // 23-12 · reel «Tu clínica, atendiendo 24/7»
  ['h3-citas-noche', P({ tuerqui: 'saluda', titulo: '¿Pierdes citas porque no contestas a tiempo?', acento: 'a tiempo',
    antes: 'El mensaje llega de noche y se queda sin respuesta', ahora: 'Un asistente contesta y da la cita al momento', dice: 'Yo no duermo, así que contesto yo. ¡Hasta en Nochebuena!' })],
  ['h3-truco-whatsapp-ausencia', T({ titulo: 'Deja un mensaje de ausencia en WhatsApp', acento: 'en WhatsApp',
    puntos: ['En WhatsApp Business, activa el mensaje de ausencia', 'Pon el día que vuelves y cómo pedir cita'], dice: 'Que nadie se quede hablando solo estas fiestas.' })],
  // 28-12 · reel «Cobra sin apuros» (ferretería, clientes de obra)
  ['h3-obra-paga-tarde', P({ etiqueta: '¿Te suena?', tuerqui: 'piensa', titulo: '¿Tus clientes de obra pagan tarde?', acento: 'pagan tarde',
    antes: 'Persigues cada factura a base de llamadas', ahora: 'Ves quién te debe y cuánto, y avisas a tiempo', dice: 'Lo vendido no está ganado hasta que se cobra.' })],
  ['h3-ia-semana', IA({ titulo: 'Planifica la semana con la IA', acento: 'la semana',
    puntos: ['Escríbele los trabajos y sus fechas de entrega', 'Pídele un reparto por días y por persona'], dice: 'Y el lunes, cada uno sabe lo suyo sin preguntar.' })],
  // 29-12
  ['h3-trimestre-prisas', P({ tuerqui: 'celebra', titulo: '¿Cierras el trimestre con prisas?', acento: 'con prisas',
    antes: 'Buscando facturas en el correo el último día', ahora: 'Todo revisado y listo para tu asesoría', dice: 'El último día, a tomar café. ¡Que ya está todo hecho!' })],
  ['h3-truco-limpieza', T({ titulo: 'Limpia tu lista de clientes antes de enero', acento: 'antes de enero',
    puntos: ['Quita los repetidos y los que ya no trabajan', 'Revisa que sus datos fiscales estén bien'], dice: 'Datos limpios, facturas sin devoluciones.' })],
  // 30-12 · reel «¿Qué tal el año?»
  ['h3-truco-objetivos', T({ etiqueta: 'Truco para el año nuevo', titulo: 'Ponte 3 objetivos para 2027', acento: '3 objetivos',
    puntos: ['Uno de ventas, uno de tiempo y uno de orden', 'Apúntalos donde los veas cada lunes'], dice: 'Y si uno es «menos papeles», ya sabes a quién llamar.' })],
  ['h3-ia-automatizar', IA({ titulo: 'Pregúntale a la IA qué automatizar primero', acento: 'qué automatizar',
    puntos: ['Escríbele las tareas que más horas te quitan', 'Pídele cuáles se pueden automatizar y cómo'], dice: '¿Quieres la opinión de un experto? El diagnóstico es gratis.' })],
];

const CALENDARIO = [
  ['2026-12-14', ['h3-presu-olvidados', 'h3-truco-caducidad']],
  ['2026-12-15', ['h3-albaran-perdido', 'h3-ia-contratos']],
  ['2026-12-16', ['h3-dias-cobro', 'h3-truco-vencimiento']],
  ['2026-12-17', ['h3-papeles-navidad', 'h3-ia-felicitar']],
  ['2026-12-18', ['h3-truco-tarifas', 'h3-ia-pendientes']],
  ['2026-12-21', ['h3-mostrador', 'h3-truco-enero']],
  ['2026-12-22', ['h3-ia-resumen-anio', 'h3-truco-ausencia']],
  ['2026-12-23', ['h3-citas-noche', 'h3-truco-whatsapp-ausencia']],
  ['2026-12-28', ['h3-obra-paga-tarde', 'h3-ia-semana']],
  ['2026-12-29', ['h3-trimestre-prisas', 'h3-truco-limpieza']],
  ['2026-12-30', ['h3-truco-objetivos', 'h3-ia-automatizar']],
];

// 1) las nuevas, en la cola, detrás de todo
const [m] = await sql`select coalesce(max(orden), 0)::int n from seo.ig_cola where tipo = 'historia'`;
let orden = m.n;
const titulos = {};
const fechaDe = Object.fromEntries(CALENDARIO.flatMap(([f, ids]) => ids.map((id) => [id, f])));
for (const [id, datos] of NUEVAS) {
  if (!fechaDe[id]) throw new Error(`sin día: ${id}`);
  orden++;
  titulos[id] = datos.titulo;
  await sql`insert into seo.ig_cola (id, tipo, titulo, texto, estado, datos, historia_url, orden, fecha)
    values (${id}, 'historia', ${datos.titulo}, '', 'pendiente', ${sql.json(datos)}, ${BASE + id}, ${orden}, ${fechaDe[id]})
    on conflict (id) do update set titulo = excluded.titulo, datos = excluded.datos, historia_url = excluded.historia_url, fecha = excluded.fecha
    where seo.ig_cola.estado in ('pendiente', 'propuesto')`;
}

// 2) el plan diario: historias + la actividad del agente (la misma que el último día programado: 12 seguir / 6 comentarios)
const [modelo] = await sql`select tareas from seo.ig_plan where fecha = '2026-12-11'`;
const actividad = modelo.tareas.filter((t) => t.tipo === 'seguir' || t.tipo === 'comentar');
if (!actividad.length) throw new Error('el día modelo no tiene actividad');
for (const [fecha, ids] of CALENDARIO) {
  const detalle = `Historias 20:30: ${ids.map((id) => `«${titulos[id]}»`).join(' + ')}`;
  const [d] = await sql`select tareas from seo.ig_plan where fecha = ${fecha}`;
  if (d) {
    const reel = d.tareas.find((t) => t.ref);
    let tareas = d.tareas.filter((t) => t.tipo !== 'historia' && t.tipo !== 'seguir' && t.tipo !== 'comentar');
    const hist = { tipo: 'historia', detalle: reel ? `${detalle} + aviso del reel` : detalle };
    const i = tareas.findIndex((t) => t.ref);
    tareas.splice(i + 1, 0, hist);
    tareas = [...tareas, ...actividad];
    const titulo = [reel ? (reel.detalle.startsWith('Carrusel') ? 'Carrusel' : 'Reel') : null, reel ? 'historias' : 'Historias', 'seguir y comentar'].filter(Boolean).join(', ');
    await sql`update seo.ig_plan set tareas = ${sql.json(tareas)}, titulo = ${titulo} where fecha = ${fecha}`;
  } else {
    await sql`insert into seo.ig_plan (fecha, titulo, tareas) values (${fecha}, 'Historias, seguir y comentar', ${sql.json([{ tipo: 'historia', detalle }, ...actividad])})`;
  }
}

// 3) trazabilidad: queda en el historial del panel SEO
await sql`insert into seo.actions (origin, action, target_type, target_id, summary, after) values ('sistema', 'plan_instagram', 'ig_plan', 'ig-historias-calendario-2026-12',
  ${`Instagram hasta fin de año (n8n/ig-historias-calendario-2026-12.mjs): ${NUEVAS.length} historias nuevas del 14 al 30-12 y seguir/comentar del agente en ${CALENDARIO.length} días`},
  ${sql.json({ historias: Object.fromEntries(CALENDARIO), actividad: actividad.map((t) => t.detalle) })})`;

for (const d of await sql`select fecha::text f, titulo, tareas from seo.ig_plan where fecha between '2026-12-14' and '2026-12-31' order by fecha`)
  console.log(d.f, '|', d.titulo, '\n    ', d.tareas.map((t) => `${t.tipo}: ${t.detalle.slice(0, 110)}`).join('\n     '));
await sql.end();
