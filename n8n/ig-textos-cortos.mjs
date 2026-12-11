// 11-12-2026 (dueño: «mucho texto sin iconos… sutil, más profesional y orientado a lo que hacemos»): textos cortos
// (gancho + 3 puntos con icono + prueba gratis + 5 hashtags) para la cola, marcados texto_fijo para que el editor IA no los reescriba.
// Uso: node --env-file=.env.local n8n/ig-textos-cortos.mjs [aplicar]   (sin «aplicar» solo enseña lo que haría)
import fs from 'node:fs';
import postgres from 'postgres';
const T = JSON.parse(fs.readFileSync(new URL('./ig-textos-cortos.json', import.meta.url), 'utf8'));
const sql = postgres(process.env.DATABASE_URL, { ssl: 'require', max: 1 });
for (const [id, texto] of Object.entries(T)) {
  const [e] = await sql`select estado, datos from seo.ig_cola where id = ${id}`;
  if (!e || !['pendiente', 'propuesto'].includes(e.estado)) { console.log(id, 'NO (', e?.estado ?? 'no existe', ')'); continue; }
  if (process.argv[2] === 'aplicar') await sql`update seo.ig_cola set texto = ${texto}, datos = coalesce(datos, '{}'::jsonb) || '{"texto_fijo": true}'::jsonb where id = ${id} and estado in ('pendiente', 'propuesto')`;
  console.log(id, process.argv[2] === 'aplicar' ? 'aplicado' : 'listo', texto.length);
}
await sql.end();
