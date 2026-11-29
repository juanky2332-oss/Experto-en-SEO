// Plan de captación de Juanky, diciembre 2026 a enero 2027 (29-11-2026): lo que le toca hacer a ÉL, poco a poco,
// para que la web e Instagram traigan clientes (citas en /diagnostico/ y conversaciones). Sale en el panel de Juanky →
// «Instagram y web». Lo que sale solo (reels, historias, agente) no va aquí: se lee de ig_plan/ig_cola.
// Base: marketing/analisis-captacion-2026-11-27.md (Radar) y agente-ig/GUIA-CONTENIDO.md. Sin precios en nada público.
// Uso: node --env-file=.env.local n8n/plan-tareas-2026-12.mjs   (vuelve a pasar sin perder lo marcado como hecho)
import postgres from "postgres";

const T = (fecha, area, minutos, titulo, detalle, enlace = null) => ({ fecha, area, minutos, titulo, detalle, enlace });
const BIO = "🔩 Quitamos papeles a talleres e industria: facturas, presupuestos y albaranes / 🤖 Con Tuerqui / 📍 Murcia · toda España / 👇 Diagnóstico gratis 30 min";

const PLAN = [
  // ── Semana 1 (30-11 → 4-12): que el perfil y la web den confianza al primer vistazo
  T("2026-11-30", "instagram", 15, "Sube las 3 destacadas del perfil",
    "En la carpeta «INSTAGRAM destacadas» del escritorio: Qué hacemos (indunexia.png), Cómo trabajamos (como-trabajamos.png) y Diagnóstico (diagnostico.png). Desde el móvil: Perfil → «+» Nueva destacada. Quien entra tiene que ver en 3 segundos qué hacemos y cómo pedirlo.",
    "https://www.instagram.com/transformaconia.oficial/"),
  T("2026-11-30", "instagram", 5, "Quita la etiqueta «Perfil generado con IA» si se puede",
    "Editar perfil → mira si sale «Información de IA» o «Etiqueta de IA» y desactívala. A un gerente de taller le dice «esto no es una empresa de verdad»."),
  T("2026-12-01", "instagram", 10, "Revisa la bio y el enlace",
    `Nombre: «Transforma con IA | Automatización industria». Texto (4 líneas): ${BIO}. Enlace principal con el título «Diagnóstico gratis 30 min».`),
  T("2026-12-01", "instagram", 5, "Decide si archivas el post de Flownexion de la cuadrícula",
    "Despista: ¿somos de industria o de tiendas online? Archivar (no borrar) lo quita de la cuadrícula y se puede recuperar. Decisión tuya."),
  T("2026-12-02", "instagram", 5, "Fija arriba los 3 mejores posts",
    "«Del plano a la factura» (el que más se ha visto), el carrusel «5 errores que se comen tu margen» (sale el 30-11) y el reel «Tu web, pieza a pieza» (sale hoy a las 21:00; fíjalo mañana). En cada uno: ··· → Fijar en el perfil."),
  T("2026-12-03", "google", 30, "Crea la ficha de Google Business",
    "Textos para copiar y pegar en «ficha-google-business.md» y fotos en la carpeta «fotos-google» (las dos en la carpeta del Radar). Sin dirección visible: zona de servicio. Es lo que más ayuda a salir en «consultoría IA Murcia».",
    "https://business.google.com/create"),
  // (la tarea «prepara dos semanas de Instagram» del 3-12 ya no hace falta: el 29-11 se dejó todo programado hasta el 30-12)
  T("2026-12-04", "web", 5, "Decide si abres huecos de mañana para el diagnóstico",
    "Ahora solo hay de 19:00 a 20:30 (viernes desde las 16:00) y un gerente decide por la mañana. Propuesta: martes y jueves de 9:00 a 13:00. Si te va bien, díselo a Claude («abre huecos de mañana en la reserva»).",
    "https://transformaconia.com/diagnostico/"),

  T("2026-12-04", "web", 5, "Decide si quieres una llamada de 15 minutos además de la de 30",
    "Para el que no quiere comprometer media hora con un desconocido: «llamada de 15 min» como primer paso. Si te parece, díselo a Claude y la pone en la reserva y en la web. (Plan de mejora: «Que sea fácil dar el primer paso».)"),
  // ── Semana 2 (7-12 → 11-12): hablar con empresas de verdad (correo 1:1)
  T("2026-12-07", "clientes", 5, "Dile a Claude: «prepara la tanda de correos 1:1»",
    "Unas 20-25 empresas de la Región verificadas (fuera las de otros países y los correos mal guardados). Correo de 4 líneas, sin precios: un problema de su oficio, el vídeo de 1 minuto y «te mando gratis por escrito qué automatizaría en tu empresa». Quedan como borradores en Gmail: Claude nunca envía nada."),
  T("2026-12-09", "clientes", 10, "Envía 5 correos de la tanda (por la mañana)",
    "Gmail → Borradores. Léelos antes de enviar y cambia lo que no te suene a ti. Mejor de 9:00 a 11:00.", "https://mail.google.com/mail/u/0/#drafts"),
  T("2026-12-10", "clientes", 10, "Envía otros 5 correos de la tanda", "Gmail → Borradores, por la mañana.", "https://mail.google.com/mail/u/0/#drafts"),
  T("2026-12-11", "clientes", 10, "Envía otros 5 correos de la tanda", "Gmail → Borradores, por la mañana.", "https://mail.google.com/mail/u/0/#drafts"),
  T("2026-12-09", "google", 10, "Verifica la ficha de Google",
    "Google pide verificarla (vídeo corto, código por correo o por teléfono). Hasta que no está verificada no sale en Maps.", "https://business.google.com/"),
  T("2026-12-10", "web", 15, "Da de alta la empresa en 2 directorios gratis",
    "Páginas Amarillas (alta gratuita) y Cylex. Mismos datos que la ficha de Google (nombre, web, sin dirección, mismo teléfono si pones). Un enlace más hacia la web y más confianza para Google.",
    "https://www.paginasamarillas.es/"),

  // ── Semana 3 (14-12 → 18-12): seguimiento y primeras reseñas
  T("2026-12-14", "clientes", 10, "Envía los últimos correos de la tanda", "Gmail → Borradores, por la mañana.", "https://mail.google.com/mail/u/0/#drafts"),
  T("2026-12-14", "instagram", 2, "Dile a Claude: «prepara los reels de enero»",
    "Los reels programados llegan hasta el 30-12. Así enero está listo antes de Navidad."),
  T("2026-12-15", "clientes", 10, "Recordatorio a los que no han contestado",
    "Dile a Claude «prepara los recordatorios de la tanda» (2 líneas, sin agobiar) y envíalos desde Borradores. Solo a los que llevan 4-5 días sin contestar."),
  T("2026-12-16", "google", 5, "Pide la primera reseña de Google a un cliente real",
    "Al taller que ya trabaja con nosotros: el enlace «Pedir reseñas» de la ficha, por WhatsApp, con una frase tuya. Nunca reseñas inventadas ni de amigos que no nos conocen de trabajo."),
  T("2026-12-17", "clientes", 20, "Llama a los de la tanda que tienen teléfono y no contestaron",
    "Como mucho 5 llamadas cortas: «te escribí sobre…, ¿te lo llegaste a ver?». Si interesa, se le da cita por videollamada en /diagnostico/. Apunta lo que digan en el Radar."),
  // 29-11-2026 (él: «¿es poco movimiento?»): el contenido de Instagram ya es mucho para la cuenta; lo que falta son
  // conversaciones con empresas. Se adelanta una segunda tanda de correos a diciembre (antes de las fiestas) y se felicita.
  T("2026-12-15", "clientes", 5, "Dile a Claude: «prepara la segunda tanda de correos»",
    "Otras 15 empresas de la Región del Radar (las de la Cantera, con Instagram y web verificados). Mismo formato de 4 líneas y sin precios. Quedan como borradores; tú las mandas del 16 al 18."),
  T("2026-12-16", "clientes", 10, "Envía 5 correos de la segunda tanda", "Gmail → Borradores, por la mañana.", "https://mail.google.com/mail/u/0/#drafts"),
  T("2026-12-17", "clientes", 10, "Envía otros 5 correos de la segunda tanda", "Gmail → Borradores, por la mañana.", "https://mail.google.com/mail/u/0/#drafts"),
  T("2026-12-18", "clientes", 10, "Envía los últimos 5 de la segunda tanda", "Gmail → Borradores, por la mañana.", "https://mail.google.com/mail/u/0/#drafts"),
  T("2026-12-22", "clientes", 15, "Felicita las fiestas a las empresas con las que has hablado",
    "Un mensaje corto y con su nombre (por Instagram o por correo) a quien te haya contestado, te siga o hayas escrito este mes. Nada de vender: «gracias por el año, nos vemos en enero». Es lo que hace que se acuerden de ti. La historia del 17-12 explica cómo hacerlo con la IA."),
  T("2027-01-08", "clientes", 10, "Recordatorio a los de la segunda tanda que no contestaron",
    "Dile a Claude «prepara los recordatorios de la segunda tanda» y envíalos desde Borradores. Después de Reyes es buen momento: vuelven a la oficina."),
  T("2026-12-18", "web", 15, "Da de alta la empresa en 2 directorios más", "Hotfrog e Infoisinfo, con los mismos datos.", "https://www.hotfrog.es/"),

  // ── Navidad (21-12 → 31-12): poco, lo justo para no perder ritmo
  T("2026-12-21", "instagram", 10, "Mira cómo va Instagram en el Radar",
    "Radar → Instagram → «Semana a semana» y «Lo que recibimos»: seguidores nuevos y por qué, qué reels se han visto más y si alguien ha escrito.", "https://radar-tiendas.vercel.app/instagram"),
  T("2026-12-22", "web", 10, "Mira las visitas y las citas de la web",
    "Panel SEO → Resultados y Visitas: cuántas visitas tuvo /diagnostico/ este mes y si hay alguna reserva.", "https://experto-en-seo.vercel.app/resultados"),
  T("2026-12-29", "clientes", 10, "Contesta y cierra lo pendiente del año",
    "Repasa mensajes de Instagram, correos de la tanda y el Radar: que nadie que haya escrito se quede sin respuesta antes de Reyes."),

  // ── Enero, semana 1 (4-01 → 8-01): balance y prueba visible
  T("2027-01-04", "instagram", 5, "Dile a Claude: «balance de diciembre y plan de enero»",
    "Con los números de Instagram, la web, la ficha de Google y los correos, ajusta lo que no ha funcionado. El plan nuevo sale aquí solo."),
  T("2027-01-05", "web", 15, "Escribe 3 líneas de quién está detrás (sin cara)",
    "Para la web y el perfil: tu nombre, desde dónde trabajas y por qué haces esto (por ejemplo, lo que has visto en talleres). La gente compra a personas, aunque no salga la cara. Pásaselo a Claude y lo coloca."),
  T("2027-01-07", "web", 5, "Decide si pones un WhatsApp de empresa",
    "Un botón de WhatsApp en la web y en la bio hace mucho más fácil dar el primer paso que reservar 30 minutos. Solo si tienes un número que quieras dar."),
  T("2027-01-08", "google", 5, "Pide otra reseña de Google",
    "A alguien que nos conozca de trabajo de verdad (cliente o empresa con la que se haya hecho algo)."),

  // ── Enero, semanas 2-3 (11-01 → 22-01): segunda tanda de correos
  T("2027-01-11", "clientes", 5, "Dile a Claude: «prepara la tercera tanda de correos»",
    "Otras 20-25 empresas nuevas del Radar, con lo aprendido de las dos primeras (qué asunto y qué oficio contestó más)."),
  T("2027-01-12", "clientes", 10, "Envía 5 correos de la tercera tanda", "Gmail → Borradores, por la mañana.", "https://mail.google.com/mail/u/0/#drafts"),
  T("2027-01-13", "clientes", 10, "Envía otros 5 correos", "Gmail → Borradores, por la mañana.", "https://mail.google.com/mail/u/0/#drafts"),
  T("2027-01-14", "clientes", 10, "Envía otros 5 correos", "Gmail → Borradores, por la mañana.", "https://mail.google.com/mail/u/0/#drafts"),
  T("2027-01-15", "clientes", 10, "Envía los últimos 5 correos", "Gmail → Borradores, por la mañana.", "https://mail.google.com/mail/u/0/#drafts"),
  T("2027-01-12", "instagram", 10, "Pregunta al taller cliente si quiere salir en un reel en colaboración",
    "Un reel de su caso (sin datos privados) publicado «en colaboración»: sale en su perfil y en el nuestro, y llega a sus seguidores. Si dice que sí, Claude lo prepara para su visto bueno. (Plan de mejora: «Publicaciones en colaboración».)"),
  T("2027-01-14", "web", 15, "Pide información para asociarte a FREMM o a la Cámara",
    "FREMM (metal de Murcia) y la Cámara de Comercio tienen directorio de socios y eventos con empresas de la Región. Solo pedir información y condiciones; decides tú.", "https://www.fremm.es/"),
  T("2027-01-20", "clientes", 10, "Recordatorio a los que no han contestado (3.ª tanda)",
    "Dile a Claude «prepara los recordatorios de la tercera tanda» y envíalos desde Borradores."),
  T("2027-01-21", "clientes", 20, "Llamadas a los que tienen teléfono (3.ª tanda)", "Como mucho 5, cortas. Lo que digan, al Radar."),

  // ── Final de enero
  T("2027-01-27", "instagram", 10, "Mira cómo va Instagram en el Radar", "Radar → Instagram → «Semana a semana».", "https://radar-tiendas.vercel.app/instagram"),
  T("2027-01-29", "instagram", 5, "Dile a Claude: «balance de enero y plan de febrero»",
    "Así febrero queda planificado aquí antes de empezar."),
];

const sql = postgres(process.env.DATABASE_URL, { prepare: false, ssl: "require" });
const slug = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
const vivos = [];
let n = 0;
for (const t of PLAN) {
  const id = `p-${t.fecha}-${slug(t.titulo)}`; // id por fecha + título: reordenar el plan no mueve lo marcado
  vivos.push(id);
  await sql`insert into seo.mis_tareas (id, fecha, area, titulo, detalle, enlace, minutos) values (${id}, ${t.fecha}::date, ${t.area}, ${t.titulo}, ${t.detalle}, ${t.enlace}, ${t.minutos})
    on conflict (id) do update set fecha = excluded.fecha, area = excluded.area, titulo = excluded.titulo, detalle = excluded.detalle, enlace = excluded.enlace, minutos = excluded.minutos`;
  n++;
}
if (new Set(vivos).size !== vivos.length) throw new Error("dos tareas con el mismo día y título");
// las que ya no están en el plan (y no se hicieron) se quitan
const quitadas = await sql`delete from seo.mis_tareas where id like 'p-%' and fecha between '2026-11-30' and '2027-01-31' and not hecho and not (id = any(${vivos})) returning id`;
// trazabilidad: queda en el historial del panel SEO y abajo del calendario de Juanky
await sql`insert into seo.actions (origin, action, target_type, target_id, summary, after) values ('sistema', 'plan_tareas', 'mis_tareas', 'plan-tareas-2026-12',
  ${`Plan de captación cargado (n8n/plan-tareas-2026-12.mjs): ${n} tareas del 30-11 al 29-01${quitadas.length ? `, ${quitadas.length} quitadas` : ""}`}, ${sql.json({ tareas: vivos, quitadas: quitadas.map((q) => q.id) })})`;
console.log(`Plan guardado: ${n} tareas (${quitadas.length} viejas quitadas).`);
await sql.end();
