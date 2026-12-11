// 11-12-2026 · Prueba gratis de 14 días en Instagram: cambios en la cola (seo.ig_cola) de los reels hasta fin de año.
//   node --env-file=.env.local n8n/ig-prueba14.mjs            → escribe n8n/ig-prueba14-cambios.json (propuesta; no toca nada)
//   node --env-file=.env.local n8n/ig-prueba14.mjs aplicar    → aplica la propuesta (SOLO cuando él la haya visto en la vista previa
//                                                                y con ig-calidad ya desplegado, que antes bloqueaba «pruébalo»)
// Vídeos nuevos en demo.transformaconia.com/ig/prueba14/, portadas Tuerqui en /ig/portadas-tuerqui/.
import fs from 'node:fs';
import postgres from 'postgres';

const IG = 'https://demo.transformaconia.com/ig';
const VIEJO = '👉 ¿Lo quieres en tu empresa? Pide tu diagnóstico gratis de 30 min por videollamada: enlace en el perfil.';
const PRUEBA = '👉 Pruébalo gratis 14 días: enlace en el perfil. Sin tarjeta y sin instalar nada.';
const GESTION = ['oficina-audio-v2', 'fiscal-gestor-v2', 'presupuestos-frios-v2', 'agenda-cobra-v2', 'calculadora-ojo-v2', 'ferreteria-mostrador-v2', 'navidad-sigue-v2', 'ferreteria-obras-v2', 'anio-2026-v2'];
const SOLO_PORTADA = ['clinica-noche-v2', 'distribucion-equivalencias-v2'];
const F = new URL('./ig-prueba14-cambios.json', import.meta.url);

const sql = postgres(process.env.DATABASE_URL, { ssl: 'require', max: 1 });
if (process.argv[2] === 'aplicar') {
  const cambios = JSON.parse(fs.readFileSync(F, 'utf8'));
  for (const c of cambios) {
    const r = await sql`update seo.ig_cola set texto = ${c.texto}, video_url = ${c.video_url}, portada_url = ${c.portada_url}
      where id = ${c.id} and estado in ('pendiente', 'propuesto') returning id`;
    console.log(c.id, r.length ? 'aplicado' : 'NO (ya publicado o no existe)');
  }
} else {
  const ids = [...GESTION, ...SOLO_PORTADA, 'presupuesto-noche', 'c-erp-preguntas'];
  const filas = await sql`select id, tipo, texto, video_url, portada_url, estado from seo.ig_cola where id in ${sql(ids)}`;
  const copia = `_backups/prueba-2026-12-11/ig_cola-antes.json`;
  if (!fs.existsSync(copia)) fs.writeFileSync(copia, JSON.stringify(filas, null, 1));
  const cambios = filas.filter((x) => ['pendiente', 'propuesto'].includes(x.estado)).map((x) => {
    const c = { id: x.id, texto: x.texto, video_url: x.video_url, portada_url: x.portada_url };
    if (GESTION.includes(x.id)) {
      if (!x.texto.includes(VIEJO)) throw new Error(x.id + ': no encuentro el cierre viejo');
      c.texto = x.texto.replace(VIEJO, PRUEBA);
      c.video_url = `${IG}/prueba14/${x.id}.mp4`;
    }
    if (x.id === 'presupuesto-noche') c.texto = x.texto.replace('👉 ¿Lo quieres en tu taller? Pide tu diagnóstico gratis de 30 min por videollamada: enlace en el perfil.', '👉 ¿Te interesa? Comenta PRESUPUESTOS y te aviso en cuanto puedas probarlo gratis.');
    if (x.id === 'c-erp-preguntas') c.texto = x.texto.replace('👉 ¿Lo quieres en tu empresa? Pide tu diagnóstico gratis de 30 min (enlace en el perfil).', '👉 IndunexIA Gestión: pruébalo gratis 14 días (enlace en el perfil).');
    if (x.tipo === 'reel') c.portada_url = `${IG}/portadas-tuerqui/${x.id}.jpg`;
    return c;
  });
  fs.writeFileSync(F, JSON.stringify(cambios, null, 1));
  console.log(cambios.length, 'cambios propuestos en', F.pathname);
}
await sql.end();
