// 29-11-2026 · Plan de mejora de captación (él: «¿los reels de la semana son suficientes o es demasiado poco? Darle una vuelta en
// profundidad a todo… con recomendaciones y pasos a seguir para ir mejorando día a día»). Sale en el panel de Juanky →
// «Instagram y web» → «Plan de mejora». Cada mejora: por qué (con los números de hoy), pasos marcables (quién: tú / Claude /
// automático), cómo se mide y cuándo se revisa. Se puede volver a pasar: los pasos ya marcados se conservan (por su texto).
// Números de partida (29-11): 12 reels en 3 semanas, 5-125 visualizaciones, 5-22 s vistos de media en vídeos de 35-49 s,
// 0 guardados y 0 compartidos (10-13 s vistos de media por semana); 35 historias con 0-5 personas de alcance; 32 seguidores; web 50 visitas la última semana,
// 0 citas y 0 contactos en 30 días. Sin precios en nada público (esto es privado).
// Uso: node --env-file=.env.local n8n/plan-mejora-2026-11-29.mjs
import postgres from 'postgres';
const sql = postgres(process.env.DATABASE_URL, { ssl: 'require' });
const tu = (texto, fecha) => ({ texto, quien: 'tu', ...(fecha ? { fecha } : {}) });
const cl = (texto, fecha) => ({ texto, quien: 'claude', ...(fecha ? { fecha } : {}) });
const au = (texto, hecho = false) => ({ texto, quien: 'auto', hecho });

const MEJORAS = [
  { id: 'conversaciones', area: 'Clientes', titulo: 'Hablar con empresas cada semana (lo que de verdad trae clientes)',
    por_que: 'En 30 días: 0 citas, 0 contactos por la web y 0 correos enviados. Un gerente de industria no le compra un programa a una cuenta de 32 seguidores sin que alguien le haya hablado antes. El correo 1:1 a empresas verificadas de la Región es lo más rápido que tenemos, y no depende del algoritmo.',
    medida: '3 conversaciones con empresas a la semana y 1 diagnóstico antes de fin de año.', revisar: '2026-12-21',
    pasos: [cl('Primera tanda: 25 correos de 4 líneas, sin precios, como borradores en Gmail', '2026-12-07'), tu('Enviar 5 al día, por la mañana', '2026-12-09'),
      tu('Recordatorio corto a los que no contestan', '2026-12-15'), cl('Segunda tanda: 15 empresas más de la Cantera', '2026-12-15'),
      tu('Llamar a los que tienen teléfono (5 como mucho)', '2026-12-17'), tu('Cada tarde, escribir a las de «Para escribir hoy»'),
      tu('Felicitar las fiestas a las empresas con las que has hablado', '2026-12-22'), cl('Tercera tanda con lo aprendido', '2027-01-11')] },
  { id: 'reels-gancho', area: 'Instagram', titulo: 'Reels más cortos y con el gancho en el primer segundo',
    por_que: 'De reels de 35-49 s se ven de media 10-13 s a la semana (entre 5 y 22 s según el reel): casi nadie llega al final, y por eso Instagram no los enseña a más gente. En 12 reels hay 0 guardados y 0 compartidos. El problema no es cuántos subimos, es que no se ven enteros. Los que más retienen (21 s) son los que van directos a un ejemplo concreto.',
    medida: '15 s vistos de media por reel y al menos 2 guardados o compartidos a la semana.', revisar: '2027-01-25',
    pasos: [cl('Los reels de enero, de 20-30 s (35 como mucho)', '2026-12-14'), cl('Primer segundo: el problema escrito en grande y dicho, sin presentación ni marca', '2026-12-14'),
      cl('Una sola idea por reel y un final que invite a guardarlo («guárdalo para…»)', '2026-12-14'),
      au('Cada domingo, el resumen compara la retención de cada reel con la media'), tu('Si un reel pasa de 15 s de media, dímelo: se repite ese formato')] },
  { id: 'reels-ritmo', area: 'Instagram', titulo: 'Mantener 4 reels por semana (no subir más)',
    por_que: 'Para una cuenta pequeña, 3-4 reels por semana es lo recomendado y lo que podemos hacer bien. Subir a diario con la retención de hoy solo multiplica vídeos que no se ven. Los sábados a las 22:30 han dado 2 de los 3 mejores reels (125 y 60 visualizaciones): ese hueco se queda.',
    medida: '300 visualizaciones de reels a la semana sin pagar promoción.', revisar: '2027-01-25',
    pasos: [au('Diciembre programado: lunes, miércoles y viernes a las 21:00 + sábado a las 22:30', true), cl('Enero con el mismo ritmo', '2026-12-14'),
      cl('Si la retención llega a 15 s, probar un 5.º reel el domingo por la noche', '2027-01-25')] },
  { id: 'prueba-visible', area: 'Web e Instagram', titulo: 'Enseñar pruebas reales: el programa, un ejemplo y quién está detrás',
    por_que: 'Todo lo que se ve es Tuerqui en dibujos: ni una pantalla del programa de verdad, ni un resultado, ni una persona. Sin pruebas, nadie da el paso de pedir una cita a un desconocido.',
    medida: 'Una pieza de prueba al mes y más clics en «Pide tu diagnóstico».', revisar: '2027-01-29',
    pasos: [cl('Reels de enero con la pantalla real del programa y Tuerqui en la esquina', '2026-12-14'), tu('Escribir 3 líneas de quién está detrás, sin cara', '2027-01-05'),
      cl('Diagnóstico de ejemplo (empresa inventada, 1 página) enlazado desde /diagnostico/', '2027-01-05'), cl('Carrusel con ese diagnóstico de ejemplo', '2027-01-12')] },
  { id: 'primer-paso', area: 'Web', titulo: 'Que sea fácil dar el primer paso',
    por_que: 'La única puerta es una cita de 30 minutos por videollamada y solo por la tarde (19:00-20:30). Un gerente decide por la mañana, en la oficina, y prefiere algo más corto o un WhatsApp.',
    medida: '1 cita al mes (ahora 0) y más clics en «Pide tu diagnóstico».', revisar: '2027-01-15',
    pasos: [tu('Decidir si abres huecos de mañana (martes y jueves de 9:00 a 13:00)', '2026-12-04'), cl('Ponerlos en la reserva cuando digas'),
      tu('Decidir si quieres una opción de llamada de 15 minutos además de la de 30', '2026-12-04'), tu('Decidir si pones un WhatsApp de empresa', '2027-01-07'),
      cl('Botón de WhatsApp en la web y en la bio si hay número')] },
  { id: 'perfil', area: 'Instagram', titulo: 'Un perfil que dé confianza en 3 segundos',
    por_que: 'Hoy sale «Perfil generado con IA», no hay destacadas, el enlace enseña el utm y en la cuadrícula se mezclan tiendas online, chatbots y ERP. Quien entra desde un reel decide en segundos si somos de fiar.',
    medida: 'Más visitas a la web desde Instagram (objetivo: 15 a la semana).', revisar: '2026-12-14',
    pasos: [tu('Subir las 3 destacadas', '2026-11-30'), tu('Quitar la etiqueta «Perfil generado con IA»', '2026-11-30'), tu('Revisar la bio y el enlace', '2026-12-01'),
      tu('Decidir si archivas el post de Flownexion', '2026-12-01'), tu('Fijar los 3 mejores posts', '2026-12-02')] },
  { id: 'colaboraciones', area: 'Instagram', titulo: 'Publicaciones en colaboración con clientes y empresas de la Región',
    por_que: 'Una publicación «en colaboración» sale en los dos perfiles a la vez: llega a sus seguidores, que son justo empresas y gente de la zona. Es la forma más rápida de salir de los 32 seguidores sin pagar anuncios.',
    medida: '1 colaboración al mes.', revisar: '2027-02-15',
    pasos: [tu('Preguntar al taller cliente si quiere salir como colaborador en un reel de su caso (sin datos privados)', '2027-01-12'),
      cl('Preparar ese reel para su visto bueno', '2027-01-19'), tu('Invitarle como colaborador al publicarlo (Etiquetar personas → Invitar colaborador)')] },
  { id: 'google', area: 'Google', titulo: 'Salir en Google cuando buscan en Murcia',
    por_que: 'Google trajo 26 visitas en 30 días y las búsquedas de cliente («consultoría IA Murcia», «automatizar facturas de proveedores») están en la página 3-7. La ficha de Google Business es lo primero que sale en búsquedas locales, y las reseñas pesan mucho.',
    medida: 'Ficha verificada en diciembre, 2 reseñas en enero y 15 visitas a la semana desde Google.', revisar: '2027-01-29',
    pasos: [tu('Crear la ficha', '2026-12-03'), tu('Verificarla', '2026-12-09'), tu('Altas en 2 directorios', '2026-12-10'), tu('Primera reseña de un cliente real', '2026-12-16'),
      tu('Altas en 2 directorios más', '2026-12-18'), tu('Una novedad en la ficha cada martes'), tu('Segunda reseña', '2027-01-08'),
      au('El blog publica una guía cada 3 días', true), cl('En enero, reforzar los artículos que traen visitas de empresas', '2027-01-04')] },
  { id: 'historias', area: 'Instagram', titulo: 'Historias: automáticas y sin gastar más tiempo en ellas',
    por_que: 'Las historias solo las ven tus seguidores: con 32, cada una llega a entre 0 y 5 personas (35 medidas, 0 respuestas). Sirven para el que ya te sigue y para avisar del reel, no para crecer. Hoy no merecen más esfuerzo que el que ya hace el sistema.',
    medida: 'Volver a mirarlas cuando pasemos de 100 seguidores.', revisar: '2027-01-29',
    pasos: [au('Hasta el 30-12 salen solas, del mismo tema que el reel del día', true),
      tu('Opcional: los días de reel, añadir a mano una encuesta a la historia «Nuevo vídeo» (10 s desde el móvil)')] },
  { id: 'medir', area: 'Todo', titulo: 'Medir cada semana lo que cuenta: conversaciones y citas',
    por_que: 'Hasta ahora mirábamos alcance y seguidores. Lo que paga las facturas son conversaciones con empresas y citas de diagnóstico; el resto solo sirve si acerca a eso.',
    medida: 'La pestaña «Cómo vamos» en verde en conversaciones y citas.', revisar: '2027-01-04',
    pasos: [au('Pestaña «Cómo vamos» con los números de cada semana y su objetivo', true), tu('Mirarla los lunes, 5 minutos'),
      cl('Revisar este plan en el balance de diciembre', '2027-01-04'), cl('Y en el de enero', '2027-01-29')] },
  { id: 'promocion', area: 'Instagram', titulo: 'Promoción pagada: parada hasta tener un reel que retenga',
    por_que: 'La prueba de 15 € (23-25-11) dio 300-521 de alcance pero 0 conversaciones y 0 guardados: pagar por enseñar un reel que se deja a los 5 s no trae clientes. Se retoma cuando un reel orgánico pase de 15 s de media.',
    medida: 'Retomar solo con un reel que pase de 15 s vistos de media.', revisar: '2027-01-25', estado: 'aparcada', pasos: [] },
];

const actuales = new Map((await sql`select id, pasos from seo.mejoras`).map((m) => [m.id, m.pasos]));
let orden = 0;
for (const m of MEJORAS) {
  orden++;
  const antes = actuales.get(m.id) ?? [];
  const pasos = m.pasos.map((p) => { const v = antes.find((x) => x.texto === p.texto); return { ...p, hecho: v?.hecho ?? p.hecho ?? false, hecho_at: v?.hecho_at ?? null }; });
  await sql`insert into seo.mejoras (id, orden, area, titulo, por_que, medida, revisar, estado, pasos)
    values (${m.id}, ${orden}, ${m.area}, ${m.titulo}, ${m.por_que}, ${m.medida}, ${m.revisar}, ${m.estado ?? 'en_marcha'}, ${sql.json(pasos)})
    on conflict (id) do update set orden = excluded.orden, area = excluded.area, titulo = excluded.titulo, por_que = excluded.por_que, medida = excluded.medida,
      revisar = excluded.revisar, pasos = excluded.pasos, updated_at = now()`;
}
await sql`insert into seo.actions (origin, action, target_type, target_id, summary, after) values ('sistema', 'plan_mejora', 'mejoras', 'plan-mejora-2026-11-29',
  ${`Plan de mejora cargado (n8n/plan-mejora-2026-11-29.mjs): ${MEJORAS.length} mejoras, ${MEJORAS.reduce((a, m) => a + m.pasos.length, 0)} pasos`}, ${sql.json({ mejoras: MEJORAS.map((m) => m.id) })})`;
console.log(`Plan de mejora: ${MEJORAS.length} mejoras.`);
await sql.end();
