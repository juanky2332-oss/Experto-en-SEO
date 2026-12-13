import "server-only";
import { json, MODELO } from "@/lib/ai";

// Control de calidad ANTES de subir nada a Instagram (decidido el 27-10-2026: «antes de subir nada, piénsalo bien, que no sea
// repetitivo y que el conjunto de la cuenta quede bien»). Guía completa: agente-ig/ESTILO-CUENTA.md.
//  1) Reglas fijas de la marca (se comprueban con código, nunca las decide la IA).
//  2) Un editor IA compara el texto con las últimas publicaciones y, si repite gancho, estructura, emojis o llamada a la
//     acción, lo reescribe conservando los datos. Lo reescrito vuelve a pasar las reglas fijas; si no las pasa, se queda el original.
//  Si el original incumple las reglas fijas, NO se publica.

const PROHIBIDO: [RegExp, string][] = [
  [
    // 11-12-2026: la prueba gratis de 14 días (Gestión y Documentos) es la llamada principal; «demo gratis» o un «pruébalo» suelto, no
    /demo gratis|pru[eé]ba(lo|la|nos)\b(?![^.\n]{0,30}14 d[ií]as)/i,
    "«demo gratis» o un «pruébalo» suelto (se dice «Pruébalo gratis 14 días»)",
  ],
  // 11-12-2026: el gasto o los topes de la IA no se cuentan nunca en público
  [
    /c[eé]ntimos?\b|l[ií]mites? (de|del) (uso de (la )?)?(IA|inteligencia artificial)|topes? (de|del) (uso de (la )?)?(IA|inteligencia artificial)|uso limitado/i,
    "céntimos o límites de uso de la IA (no se anuncian nunca)",
  ],
  // clientes, casos o resultados que no se pueden demostrar (no inventar: CLAUDE.md)
  [
    /ya funciona en|nuestros clientes|clientes (satisfechos|contentos)|trabajamos con empresas de|(cientos|miles|decenas) de (empresas|clientes)|empresas (como la tuya )?ya (lo )?usan/i,
    "clientes, casos o resultados sin comprobar",
  ],
  // Flownexion: permitido desde el 15-11-2026 (colaborador, lo pidió el dueño), pero siempre marcado como publicidad (ver abajo).
  [
    /solo por escrito|sin llamadas/i,
    "«solo por escrito / sin llamadas» (se dice en positivo: «te lo enviamos por escrito»)",
  ],
  [/para el metal\b/i, "«para el metal» (IndunexIA Gestión es para la industria)"],
  [
    /\b(n8n|openai|chatgpt|anthropic|claude)\b|\bgpt[-\s]?\d/i,
    "herramientas internas por su marca",
  ],
  // «IndunexIA Gestión cumple Verifactu», «adaptado a Verifactu», «Verifactu: homologado»… (en cualquier orden, dentro de la misma frase)
  [
    /(cumple|cumplimos|homologad\w*|adaptad\w*)[^.\n]{0,60}verifactu|verifactu[^.\n]{0,60}(cumple|cumplimos|homologad\w*|adaptad\w*)/i,
    "afirmar que cumplimos Verifactu",
  ],
];

const hashtags = (t: string) => t.match(/#[\p{L}\p{N}_]+/gu) ?? [];
const PALABRAS = ["dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"];
// Cifras del texto: sin los emojis numerados (1️⃣ 2️⃣…), sin los números de una lista («1.», «2)» al empezar línea) y sin
// hashtags, que son forma y no datos. Con `letras`, «tres» cuenta como 3 (para no dar por perdida una cifra que se ha escrito con letra).
const cifras = (t: string, letras: boolean) => {
  let x = t
    .replace(/\d️?⃣/g, "")
    .replace(/(^|\n)\s*\d{1,2}[.)]\s/g, "$1")
    .replace(/#[\p{L}\p{N}_]+/gu, "");
  if (letras) x = x.replace(/\b(dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\b/gi, (p) => String(PALABRAS.indexOf(p.toLowerCase()) + 2));
  return [...new Set(x.match(/\d+(?:[.,]\d+)?/g) ?? [])];
};

/** Problemas de reglas fijas. `noticia`: el texto viene del blog ya revisado; ahí se permite nombrar herramientas (es actualidad). */
export function reglasFijas(texto: string, tipo: string): string[] {
  const p: string[] = [];
  for (const [re, que] of PROHIBIDO) {
    if (tipo === "noticia" && que === "herramientas internas por su marca")
      continue;
    if (re.test(texto)) p.push(`Incluye ${que}`);
  }
  // Publicaciones de un colaborador (Flownexion): la Ley General de Comunicación Audiovisual y el código de Autocontrol obligan a marcarlo.
  if (/flownexion/i.test(texto) && !/#publi\b|#colaboraci[oó]n|publicidad/i.test(texto))
    p.push("Menciona a Flownexion sin marcarlo como publicidad (#publi)");
  // Sin precios nuestros en público (16-11-2026): ni cuotas, ni puestas en marcha, ni «desde X €» (las noticias pueden citar ayudas)
  // Solo lo nuestro: las piezas de valor pueden citar ayudas o precios de apps de terceros
  if (/(IndunexIA|Transforma con IA|nuestr[oa]s? (programa|ERP|app|aplicación|asistente|plan|planes|servicio|automatización)|con nosotros|puesta en marcha)[^.\n]{0,100}\d[\d.]*\s?€|\d[\d.]*\s?€[^.\n]{0,60}(IndunexIA|nuestr[oa]s? (programa|ERP|app|asistente|plan))/i.test(texto))
    p.push("Da precios (no se publican precios: presupuesto gratis tras el diagnóstico)");
  if (hashtags(texto).length > 5) p.push("Más de 5 hashtags");
  // GUIA-CONTENIDO.md (18-11-2026): hashtags siempre con sentido; nada genérico ni de la marca
  const SIN_SENTIDO = /^#(love|fyp|foryou|parati|viral|instagood|photooftheday|explore|explorepage|reels|reel|trending|tuerqui|like4like|follow)$/i;
  const malos = hashtags(texto).filter((h) => SIN_SENTIDO.test(h));
  if (malos.length) p.push(`Hashtags sin relación con el contenido: ${malos.join(" ")}`);
  // los vídeos de Flownexion no van como reel (0-2 visualizaciones): por historias y en la web
  if (tipo === "reel" && /flownexion/i.test(texto)) p.push("Reel de un colaborador (Flownexion): va por historias con enlace, no como reel");
  if (texto.length > 2200) p.push("Más de 2.200 caracteres");
  // 11-12-2026 (dueño: «cualquier publicación… profesional, que se lea bien, que no sea costoso de leer, que no sea tanto texto»):
  // reels y carruseles cortos: gancho + 3 puntos con icono + llamada + hashtags (ESTILO-CUENTA «Textos»)
  if (tipo === "reel" || tipo === "carrusel") {
    const cuerpo = texto.replace(/#[\p{L}\p{N}_]+/gu, "").trim();
    if (cuerpo.length > 600) p.push(`Texto demasiado largo (${cuerpo.length} caracteres sin hashtags; máximo 600: gancho + 3 puntos con icono + llamada)`);
    if (/(^|\n)\s*[—–-]\s/.test(cuerpo)) p.push("Listas con guiones «—»: cada punto empieza por un icono");
  }
  // 09-11-2026: «sale al final muchas veces Transforma con IA». La cuenta ya se llama así y el vídeo lleva la firma:
  // como mucho UNA mención de la marca o el dominio en el texto (hashtags aparte).
  const marca = (texto.replace(/#[\p{L}\p{N}_]+/gu, "").match(/transforma\s*con\s*ia|transformaconia/gi) ?? []).length;
  if (marca > 1) p.push(`Nombra la marca ${marca} veces (máximo 1: la cuenta ya se llama así)`);
  return p;
}

/** Arreglos mecánicos que no cambian el sentido: como mucho 5 hashtags y terminar en espacio (para que Instagram no autocomplete). */
function pulir(texto: string) {
  let t = texto;
  const hs = hashtags(t);
  if (hs.length > 5)
    for (const h of hs.slice(5))
      t = t.replace(new RegExp(`\\s*${h}(?![\\p{L}\\p{N}_])`, "u"), "");
  return t.trimEnd() + " ";
}

// Repeticiones que se miden con código (el editor IA, solo, tiende a decir que todo está bien)
const empiezaPregunta = (t: string) => /^\s*\S{0,3}\s*¿/.test(t);
const tieneLista = (t: string) => /(^|\n)\s*(1[.)]|1\uFE0F?\u20E3)/.test(t);
const ctaDiagnostico = (t: string) =>
  /diagn[oó]stico/i.test(t.split("\n").slice(-4).join(" "));
const flechas = (t: string) => /👇/.test(t) && /👉/.test(t);

function repeticiones(t: string, recientes: string[]) {
  const r: string[] = [];
  const [a, b] = recientes;
  if (ctaDiagnostico(t) && a && b && ctaDiagnostico(a) && ctaDiagnostico(b))
    r.push(
      "termina con la misma llamada al diagnóstico que las 2 últimas: usa otra de la lista",
    );
  if (ctaDiagnostico(t) && a && ctaDiagnostico(a))
    r.push(
      "la última ya terminaba con el diagnóstico: usa otra llamada a la acción",
    );
  if (
    empiezaPregunta(t) &&
    recientes.slice(0, 4).filter(empiezaPregunta).length >= 2
  )
    r.push(
      "otra vez arranca con una pregunta: arranca con una afirmación, una situación concreta o un ejemplo",
    );
  if (tieneLista(t) && a && tieneLista(a))
    r.push(
      "la última ya era una lista numerada: cuéntalo de otra forma (párrafo corto, antes/después o 2-3 frases)",
    );
  if (flechas(t) && recientes.slice(0, 3).filter(flechas).length >= 2)
    r.push("repite los 👇 y 👉 de las últimas: quítalos o usa otros");
  return [...new Set(r)];
}

export type Revision = {
  ok: boolean;
  texto: string;
  cambios: string[];
  problemas: string[];
  nota?: string;
};

/** 11-12-2026: portadas de reel siempre PortadaDemo con Tuerqui (nunca caras de personas). Las buenas viven en /ig/portadas-tuerqui/. */
export function portadaSinCaras(tipo: string, portada?: string | null): string[] {
  if (tipo !== "reel" || !portada) return [];
  // 13-12-2026: también las portadas «de qué va» (PortadaTema, Tuerqui + lo que pasa en el vídeo) en /ig/portadas-tema/
  return /\/ig\/portadas-(tuerqui|tema)\//.test(portada) ? [] : ["Portada que no es de Tuerqui (PortadaTema en /ig/portadas-tema/ o PortadaDemo en /ig/portadas-tuerqui/): puede llevar caras de personas"];
}

export async function revisarTexto(
  texto: string,
  tipo: string,
  recientes: string[],
  portada?: string | null,
  fijo = false,
): Promise<Revision> {
  const original = pulir(texto);
  const problemas = [...reglasFijas(original, tipo), ...portadaSinCaras(tipo, portada)];
  if (problemas.length)
    return { ok: false, texto: original, cambios: [], problemas };
  // 11-12-2026: los textos que el dueño ya ha visto en la vista previa (datos.texto_fijo) salen tal cual: el editor IA los
  // reescribía en párrafos largos sin iconos y les cambiaba la llamada a la prueba gratis. Las reglas fijas se siguen aplicando.
  if (fijo)
    return { ok: true, texto: original, cambios: [], problemas: [], nota: "texto aprobado en la vista previa: sale tal cual" };
  if (!recientes.length || tipo === "historia")
    return {
      ok: true,
      texto: original,
      cambios: [],
      problemas: [],
      nota: "sin publicaciones con las que comparar",
    };

  const obligatorio = repeticiones(original, recientes);
  try {
    // hasta 2 intentos: si su versión cambia cifras o rompe reglas, se le dice qué ha fallado
    let fallo = "";
    for (let intento = 0; intento < 2; intento++) {
      const r = await json<{
        repetitivo: boolean;
        motivos: string[];
        texto: string;
      }>({
        nombre: "editor_instagram",
        modelo: MODELO,
        esfuerzo: "medium",
        maxTokens: 4000,
        sistema:
          "Eres el editor de la cuenta de Instagram de Transforma con IA (Murcia): IA y automatización para talleres, industria y pymes; producto estrella IndunexIA Gestión (programa de gestión). " +
          "Te paso el texto que se va a publicar y los de las últimas publicaciones. Tu trabajo: que la cuenta NO se vea repetitiva. " +
          "Marca repetitivo=true solo si el texto nuevo repite claramente lo de las anteriores: el mismo tipo de gancho de arranque (p. ej. otra pregunta «¿Sabes…?» tras varias), la misma estructura (gancho + lista con emojis + «👇»), la misma llamada a la acción final que las 2 últimas, o los mismos emojis. " +
          "Si es repetitivo, reescríbelo cambiando SOLO la forma: otro tipo de gancho (una afirmación rotunda, una situación concreta del taller, un «Ejemplo:», un antes/después), otra estructura y otra llamada a la acción de esta lista, la que no se haya usado en las 2 últimas: " +
          "«Pruébalo gratis 14 días: enlace en el perfil» (solo si habla de IndunexIA Gestión o Documentos) · «Pide tu diagnóstico gratis (enlace en el perfil)» ·«Guárdalo para cuando lo necesites» · «Cuéntanos en comentarios cómo lo hacéis vosotros» · «Mándaselo a quien lleva los papeles en tu empresa» · «Te lo enviamos por escrito: enlace en el perfil». " +
          "Reglas: castellano de España natural, como se habla en Murcia; cercano y profesional; mismos datos, precios, cifras y nombres que el original (no inventes nada ni quites un precio); formato fijo y corto (máximo 600 caracteres sin hashtags): gancho de una línea con un emoji, como mucho 3 puntos cortos de una línea que empiezan por un icono (nunca guiones «—»), una nota de una línea si hace falta y la llamada; nada de párrafos largos; 5 hashtags específicos al final; nada de «demo gratis»; nunca nombres de herramientas internas; no firmes con el nombre de la marca ni repitas el dominio (la cuenta ya se llama así y el vídeo lleva la firma); el diagnóstico siempre gratis y por escrito, dicho en positivo. " +
          "Si no es repetitivo, devuelve el texto original tal cual.",
        usuario: `${fallo ? `TU VERSIÓN ANTERIOR NO VALÍA: ${fallo}. Corrígelo.\n\n` : ""}${obligatorio.length ? `REPETICIONES DETECTADAS (tienes que corregirlas: repetitivo=true y reescríbelo):\n- ${obligatorio.join("\n- ")}\n\n` : ""}TEXTO NUEVO (${tipo}):\n${original}\n\nÚLTIMAS PUBLICACIONES (de la más reciente a la más antigua):\n${recientes.map((t, i) => `--- ${i + 1}\n${t.slice(0, 700)}`).join("\n")}`,
        esquema: {
          type: "object",
          additionalProperties: false,
          required: ["repetitivo", "motivos", "texto"],
          properties: {
            repetitivo: { type: "boolean" },
            motivos: { type: "array", items: { type: "string" } },
            texto: { type: "string" },
          },
        },
      });
      if (
        (!r.repetitivo && !obligatorio.length) ||
        !r.texto.trim() ||
        r.texto.trim() === original.trim()
      )
        return {
          ok: true,
          texto: original,
          cambios: [],
          problemas: [],
          nota: `editor: no lo ve repetitivo (${r.motivos.join("; ") || "sin motivos"})`,
        };
      const nuevo = pulir(r.texto);
      // lo reescrito tiene que cumplir las reglas y conservar todas las cifras del original
      const rotas = reglasFijas(nuevo, tipo);
      // los datos escritos con números (precios, horas, %) tienen que seguir; y no puede aparecer ninguna cifra nueva
      const faltan = cifras(original, false).filter((x) => !cifras(nuevo, true).includes(x));
      const sobran = cifras(nuevo, false).filter((x) => !cifras(original, true).includes(x));
      if (!rotas.length && !faltan.length && !sobran.length)
        return {
          ok: true,
          texto: nuevo,
          cambios: [...obligatorio, ...r.motivos].slice(0, 4),
          problemas: [],
        };
      fallo = [
        ...rotas,
        faltan.length
          ? `faltan estas cifras del original, escritas con números: ${faltan.join(", ")}`
          : "",
        sobran.length
          ? `sobran estas cifras que no estaban: ${sobran.join(", ")}`
          : "",
      ]
        .filter(Boolean)
        .join("; ");
    }
    return {
      ok: true,
      texto: original,
      cambios: [],
      problemas: [],
      nota: `editor: tras 2 intentos su versión no cuadraba (${fallo}); se queda el original`,
    };
  } catch (e) {
    console.error("editor_instagram", e);
    return {
      ok: true,
      texto: original,
      cambios: [],
      problemas: [],
      nota: `editor con error: ${(e as Error).message}`,
    }; // el editor es una mejora: si falla, vale el original (ya cumple las reglas)
  }
}
