-- Esquema "seo" completo (Postgres). Idempotente: se puede ejecutar varias veces.
-- Crear la base desde cero: node --env-file=.env.local n8n/crear-bd.mjs
create schema if not exists seo;

create table if not exists seo.settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Historial de todo lo que se cambia (con estado anterior para deshacer)
create table if not exists seo.actions (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  origin text not null,
  action text not null,
  target_type text,
  target_id text,
  summary text not null default '',
  before jsonb,
  after jsonb,
  status text not null default 'done',
  error text
);
create index if not exists actions_created_idx on seo.actions (created_at desc);
create index if not exists actions_target_idx on seo.actions (target_id);

-- Noticias del radar
create table if not exists seo.radar (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  url text not null unique,
  title text,
  source text,
  published_at timestamptz,
  snippet text,
  resumen text,
  score int,
  motivo text,
  keyword text,
  categoria text,
  cluster text,
  tipo text,
  status text not null default 'new',
  digest_date date
);
create index if not exists radar_created_idx on seo.radar (created_at desc);

-- Resumen diario del radar
create table if not exists seo.digests (
  fecha date primary key,
  resumen_md text,
  data jsonb,
  created_at timestamptz not null default now()
);

-- Propuestas de artículo (brief) del publicador
create table if not exists seo.briefs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  origin text,
  source_url text,
  source_title text,
  source_name text,
  source_text text,
  brief jsonb,
  radar_id bigint,
  status text not null default 'pending',
  post_id int,
  post_url text,
  seo_score int,
  error text
);
create index if not exists briefs_created_idx on seo.briefs (created_at desc);

create table if not exists seo.recommendations (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  tipo text,
  prioridad text,
  titulo text,
  detalle text,
  post_id int,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'open',
  resolved_at timestamptz
);

create table if not exists seo.audits (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  kind text not null,
  target text,
  score int,
  data jsonb
);
create index if not exists audits_kind_idx on seo.audits (kind, created_at desc);

create table if not exists seo.post_scores (
  post_id int primary key,
  title text,
  url text,
  score int,
  issues jsonb,
  metrics jsonb,
  updated_at timestamptz not null default now()
);

-- Foto diaria de la puntuación (post_id = 0 es la salud media del sitio)
create table if not exists seo.score_history (
  fecha date not null,
  post_id int not null,
  score int,
  primary key (fecha, post_id)
);

-- Confirmaciones pendientes de Telegram (botones «Sí, adelante»)
create table if not exists seo.pending_confirmations (
  token text primary key,
  payload jsonb not null,
  used boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '1 hour'
);

-- Web: contactos del formulario y suscriptores del boletín semanal (doble confirmación)
create table if not exists seo.contactos (
  id bigserial primary key,
  tipo text not null default 'contacto',
  nombre text, empresa text, sector text, email text, mensaje text, origen text,
  created_at timestamptz not null default now()
);
-- Atribución del contacto (página de entrada, procedencia y utm_* de la sesión) y seguimiento (2026-10-13)
alter table seo.contactos add column if not exists entrada text;
alter table seo.contactos add column if not exists procedencia text;
alter table seo.contactos add column if not exists utm_source text;
alter table seo.contactos add column if not exists utm_medium text;
alter table seo.contactos add column if not exists utm_campaign text;
alter table seo.contactos add column if not exists estado text not null default 'nuevo';  -- nuevo | respondido | diagnostico | no_encaja
alter table seo.contactos add column if not exists respondido_en timestamptz;
alter table seo.contactos add column if not exists token text;                              -- enlace de los botones de Telegram
alter table seo.contactos add column if not exists avisado_en timestamptz;               -- aviso de «sin respuesta» ya enviado
create index if not exists contactos_estado on seo.contactos (estado, created_at);
create index if not exists contactos_token on seo.contactos (token);
create table if not exists seo.suscriptores (
  email text primary key,
  token text not null,
  confirmado boolean not null default false,
  baja boolean not null default false,
  origen text,
  created_at timestamptz not null default now(),
  confirmado_at timestamptz,
  ultimo_envio timestamptz
);

-- Web: medición propia sin cookies ni IP (visitas, clics en botones clave y contactos enviados)
create table if not exists seo.visitas (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  evento text not null default 'visita',   -- visita | clic | contacto
  ruta text not null,
  etiqueta text,                            -- texto o destino del botón pulsado
  ref text,                                 -- dominio de procedencia (google.com, linkedin.com…) o vacío si es directo
  disp text                                 -- movil | pc
);
create index if not exists visitas_fecha on seo.visitas (created_at);

-- Web: reservas del diagnóstico gratuito (30 min) en el calendario.
-- ip_hash = HMAC-SHA256 de la IP con una sal aleatoria DIARIA que vive solo en seo.settings ('sal_ip'); nunca la IP.
-- La sal se regenera al cambiar el día y la del día anterior se borra, así que la huella deja de poder recalcularse
-- (ni por fuerza bruta) y además el flujo web-visitas la pone a null a las 48 h.
create table if not exists seo.reservas (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  nombre text, empresa text, email text, telefono text,
  modalidad text,                           -- videollamada | en tu empresa
  localidad text,
  hueco timestamptz not null,               -- inicio de los 30 min
  estado text not null default 'confirmada', -- confirmada | anulada | cancelada
  evento_id text, meet text, ip_hash text, origen text
);
create unique index if not exists reservas_hueco_unico on seo.reservas (hueco) where estado = 'confirmada';
create index if not exists reservas_email_fecha on seo.reservas (email, created_at);
create index if not exists reservas_ip_fecha on seo.reservas (ip_hash, created_at);

-- Límite de eventos por minuto del webhook de visitas: huella de IP (HMAC con la sal diaria), se borra a los 10 minutos (nunca se guarda en seo.visitas)
create table if not exists seo.visitas_limite (
  huella text not null,
  created_at timestamptz not null default now()
);
create index if not exists visitas_limite_h on seo.visitas_limite (huella, created_at);

-- Huella de IP (2026-10-13): HMAC-SHA256 con sal aleatoria diaria (día de Madrid), guardada solo aquí, nunca en el repo.
-- seo.settings 'sal_ip' = {fecha, sal}; se regenera sola cuando cambia la fecha y la limpieza de madrugada borra la del día anterior.
-- Sin la sal vieja, las huellas antiguas ya no se pueden revertir ni comparar.
create extension if not exists pgcrypto;
create or replace function seo.huella(ip text, ambito text) returns text language plpgsql set search_path = seo, public, pg_temp as $$
declare f text := to_char(now() at time zone 'Europe/Madrid', 'YYYY-MM-DD'); s text;
begin
  if coalesce(ip, '') = '' then return null; end if;
  -- se lee primero; solo se escribe cuando falta la sal del día (no se toca settings en cada visita)
  select value->>'sal' into s from seo.settings where key = 'sal_ip' and value->>'fecha' = f;
  if s is null then
    insert into seo.settings (key, value) values ('sal_ip', jsonb_build_object('fecha', f, 'sal', encode(gen_random_bytes(32), 'hex')))
      on conflict (key) do update set value = excluded.value, updated_at = now() where seo.settings.value->>'fecha' is distinct from f;
    select value->>'sal' into s from seo.settings where key = 'sal_ip';
  end if;
  return encode(hmac(convert_to(ambito || '|' || ip, 'UTF8'), convert_to(s, 'UTF8'), 'sha256'), 'hex');
end $$;

-- Límites diarios ATÓMICOS (respuestas automáticas, reservas, altas de boletín). La clave lleva una huella con la sal del día,
-- nunca el correo ni la IP en claro; las filas de días anteriores las borra la limpieza de madrugada de web-visitas.
create table if not exists seo.limite_auto (
  clave text primary key,
  dia date not null,
  n int not null
);
-- Devuelve true y cuenta 1 si aún no se ha llegado al tope de hoy; false (sin contar) si ya se alcanzó. Seguro ante peticiones simultáneas.
create or replace function seo.limite(p_clave text, p_tope int) returns boolean language plpgsql set search_path = seo, public, pg_temp as $$
declare d date := (now() at time zone 'Europe/Madrid')::date; r int;
begin
  insert into seo.limite_auto as l (clave, dia, n) values (p_clave, d, 1)
  on conflict (clave) do update set n = case when l.dia = excluded.dia then l.n + 1 else 1 end, dia = excluded.dia
    where l.dia <> excluded.dia or l.n < p_tope
  returning n into r;
  return r is not null;
end $$;

-- Cierra el acceso por la API pública de Supabase/PostgREST si existieran esos roles (no falla si no existen)
do $$ begin
  revoke all on seo.settings from public;
  revoke all on seo.limite_auto from public;
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on seo.settings, seo.limite_auto from anon; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then revoke all on seo.settings, seo.limite_auto from authenticated; end if;
end $$;

-- Contactos: huella de IP (a null a las 48 h) y si se envió la respuesta automática (límite 3/día por correo, 10/día por IP)
alter table seo.contactos add column if not exists ip_hash text;
alter table seo.contactos add column if not exists auto_resp boolean not null default false;
create index if not exists contactos_email_fecha on seo.contactos (email, created_at);
create index if not exists contactos_ip_fecha on seo.contactos (ip_hash, created_at);
alter table seo.contactos add column if not exists email_norm text;   -- correo sin +etiqueta (y sin puntos en gmail), para los límites
create index if not exists contactos_email_norm on seo.contactos (email_norm, created_at);
alter table seo.suscriptores add column if not exists confirm_enviada_en timestamptz;   -- última confirmación enviada (máx. 1 cada 24 h)

-- Tanda 5 (2026-10-13): pruebas fuera de los recuentos y conversiones medibles.
-- es_prueba = true si el correo es info@transformaconia.com o el nombre empieza por «PRUEBA» (lo rellenan los flujos web-contacto y web-reserva).
-- Los eventos de conversión se guardan en seo.visitas con evento = 'conversion' y ruta '/evento/contacto-enviado' o '/evento/reserva-hecha'
-- (etiqueta = página de entrada, ref = procedencia; sin datos personales y nunca para pruebas).
alter table seo.contactos add column if not exists es_prueba boolean not null default false;
alter table seo.reservas add column if not exists es_prueba boolean not null default false;
alter table seo.reservas add column if not exists entrada text;
alter table seo.reservas add column if not exists procedencia text;
update seo.contactos set es_prueba = true where not es_prueba and (lower(email) = 'info@transformaconia.com' or nombre ilike 'prueba%');
update seo.reservas set es_prueba = true where not es_prueba and (lower(email) = 'info@transformaconia.com' or nombre ilike 'prueba%');
create index if not exists visitas_evento_fecha on seo.visitas (evento, created_at);

-- «Qué publicar» (2026-10-14): recomendaciones del panel y lo que el usuario vota de ellas.
-- La prioridad se calcula en código (src/lib/que-publicar/prioridad.ts); la IA solo propone candidatos.
-- Preferencias en seo.settings: qp_pesos (pesos aprendidos), qp_cache (huella de las entradas del último lote),
-- qp_plazos (fechas y plazos editables). Temas a favor / en contra = radar.temas y radar.excluir.
create table if not exists seo.qp_recs (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  lote text not null,                         -- huella del lote (se generan 12-15 por lote)
  titulo text not null,
  keyword text not null,
  secundarias text[] not null default '{}',
  intencion text,                             -- informacional | comercial | transaccional | local
  publico text,                               -- a quién va dirigido
  pilar text,
  tipo text,                                  -- tipo de contenido de la guía (actualidad, guia, empresa…)
  destino text not null default 'articulo' check (destino in ('articulo', 'ampliar_pagina', 'pagina_sector', 'pagina_local', 'faq')),
  destino_ref text,                           -- /slug/ de la página que se amplía o enlaza
  enlaces jsonb not null default '[]'::jsonb, -- enlaces internos sugeridos [{url, ancla}]
  cta text,
  por_que jsonb not null default '[]'::jsonb, -- [{senal, detalle}] «por qué ahora»
  esfuerzo text,                              -- bajo | medio | alto
  prioridad int not null default 0,
  radar_id bigint,
  brief_id uuid,
  fecha_plan date,
  estado text not null default 'abierta' check (estado in ('abierta', 'interesa', 'descartada', 'publicada', 'en_brief', 'saltada'))
);
create index if not exists qp_recs_estado_prio on seo.qp_recs (estado, prioridad desc, created_at desc);

create table if not exists seo.qp_feedback (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  rec_id bigint references seo.qp_recs (id) on delete set null,
  voto text not null check (voto in ('interesa', 'no_interesa', 'publicado', 'mas_como_esto')),
  origen text not null default 'app',
  pilar text,
  destino text,
  tipo text,
  fuente text,                                -- señal principal de la recomendación (radar, hueco, sin_trafico, plazo…)
  tokens text[] not null default '{}'         -- palabras significativas de la keyword
);
create index if not exists qp_feedback_fecha on seo.qp_feedback (created_at desc);

-- Search Console: foto diaria de los últimos 28 días (fecha = final del rango). consulta = '' es la fila de la página entera.
create table if not exists seo.gsc (
  fecha date not null,
  pagina text not null,                       -- ruta /slug/
  consulta text not null default '',
  clics int not null default 0,
  impresiones int not null default 0,
  ctr real not null default 0,
  posicion real not null default 0,
  primary key (fecha, pagina, consulta)
);
create index if not exists gsc_consulta on seo.gsc (fecha desc, impresiones desc);

-- 2026-10-24 · «Dame una idea»: una idea que se salta («Otra idea») queda como 'saltada' y no se vuelve a proponer.
alter table seo.qp_recs drop constraint if exists qp_recs_estado_check;
alter table seo.qp_recs add constraint qp_recs_estado_check check (estado in ('abierta', 'interesa', 'descartada', 'publicada', 'en_brief', 'saltada'));

-- 2026-10-26 · Cola de Instagram: reels (y noticias del blog) que se proponen por Telegram y se suben con «✅ Subir».
-- estado: pendiente → propuesto (enviado a Telegram) → publicando → publicado | descartado (o vuelve a pendiente si falla)
create table if not exists seo.ig_cola (
  id text primary key,                        -- 'n1-tareas-taller' (reel) o 'blog-7825' (noticia)
  tipo text not null default 'reel' check (tipo in ('reel', 'noticia')),
  titulo text not null,
  texto text not null,                        -- descripción tal cual se publica (termina en espacio)
  video_url text,                             -- mp4 público (reel)
  portada_url text,                           -- jpg público (portada del reel o imagen de la noticia)
  historia_url text,                          -- jpg 9:16 (solo noticias)
  fecha date,                                 -- día previsto; el cron lo propone ese día
  estado text not null default 'pendiente' check (estado in ('pendiente', 'propuesto', 'publicando', 'publicado', 'descartado')),
  ig_id text,
  ig_url text,
  error text,
  propuesto_at timestamptz,
  publicado_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists ig_cola_orden on seo.ig_cola (estado, fecha);
alter table seo.ig_cola add column if not exists publicando_at timestamptz;  -- un 'publicando' de más de 6 min se puede reintentar

-- 2026-10-26 · Plan diario de Instagram: cada mañana se le propone por Telegram el plan del día («✅ Adelante» / «❌ Hoy no»).
-- Lo publicable (reels) lo hace el servidor al aprobar; seguir y comentar lo hace el agente local (Claude + Chrome) a las 13:00.
create table if not exists seo.ig_plan (
  fecha date primary key,
  titulo text not null,
  tareas jsonb not null default '[]',           -- [{tipo:'reel'|'seguir'|'comentar'|'responder'|'informe', detalle, cuentas?, ref?}]
  estado text not null default 'pendiente' check (estado in ('pendiente', 'propuesto', 'aprobado', 'rechazado', 'hecho')),
  informe text,
  propuesto_at timestamptz,
  aprobado_at timestamptz,
  hecho_at timestamptz
);
-- Lo que se ha hecho en Instagram (para no repetir cuenta y para el informe semanal)
create table if not exists seo.ig_acciones (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  fecha date not null default current_date,
  tipo text not null check (tipo in ('seguir', 'dejar', 'comentar', 'responder', 'megusta')),
  cuenta text not null,
  url text,
  texto text
);
create index if not exists ig_acciones_cuenta on seo.ig_acciones (cuenta, created_at desc);
-- 2026-10-26 · Lista del móvil: lo que la API no deja hacer (seguir y comentar en otras cuentas) se le manda cada día
-- a Telegram con el enlace y el comentario ya escrito; él lo hace desde el móvil y pulsa «✅ Hecho».
create table if not exists seo.ig_movil (
  id bigserial primary key,
  fecha date not null,
  orden int not null default 0,
  tipo text not null check (tipo in ('seguir', 'comentar')),
  cuenta text not null,
  url text,
  texto text,
  hecho boolean not null default false
);
create index if not exists ig_movil_fecha on seo.ig_movil (fecha, orden);
-- el agente local reclama cada tarea antes de hacerla (evita duplicar comentarios si coincide con otra ejecución o con el móvil)
alter table seo.ig_movil add column if not exists reclamada_at timestamptz;
-- una sola respuesta por comentario aunque coincidan dos ejecuciones
create unique index if not exists ig_acciones_respuesta_unica on seo.ig_acciones (url) where tipo = 'responder';

-- 2026-10-27 · Historias y carruseles en la cola (variedad de formatos, ver agente-ig/ESTILO-CUENTA.md)
alter table seo.ig_cola drop constraint if exists ig_cola_tipo_check;
alter table seo.ig_cola add constraint ig_cola_tipo_check check (tipo in ('reel', 'noticia', 'carrusel', 'historia'));
alter table seo.ig_cola add column if not exists datos jsonb;   -- historia: {plantilla, tema, ...}; carrusel: {imagenes: [url…]}
alter table seo.ig_cola add column if not exists orden int;     -- orden de salida de las historias

-- 2026-11-29 · Calendario de Juanky (apartado «Instagram y web» del panel de Juanky): lo que le toca hacer a ÉL cada día
-- para captar clientes (Instagram, web, Google, correo). Lo que sale solo (reels, historias, agente) se lee de ig_plan/ig_cola.
-- Las rutinas diarias se generan en código (src/lib/calendario.ts); al marcarlas se guardan aquí con su id fijo.
create table if not exists seo.mis_tareas (
  id text primary key,
  fecha date not null,
  area text not null check (area in ('instagram', 'web', 'google', 'clientes')),
  titulo text not null,
  detalle text,
  enlace text,
  minutos int,
  hecho boolean not null default false,
  hecho_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists mis_tareas_fecha on seo.mis_tareas (fecha);

-- 2026-11-29 · Plan de mejora de captación (panel de Juanky → «Instagram y web» → «Plan de mejora»): cada mejora con su porqué,
-- pasos marcables (quién: tú / Claude / automático), cómo se mide, fecha de revisión y lo que salió. Cada cambio queda en seo.actions.
create table if not exists seo.mejoras (
  id text primary key,
  orden int not null default 0,
  area text not null,
  titulo text not null,
  por_que text not null,
  medida text,
  revisar date,
  estado text not null default 'en_marcha' check (estado in ('en_marcha', 'hecha', 'funciona', 'no_funciona', 'aparcada')),
  resultado text,
  pasos jsonb not null default '[]',   -- [{texto, quien: 'tu'|'claude'|'auto', fecha?, hecho, hecho_at}]
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
