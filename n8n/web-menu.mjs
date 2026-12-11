// Solo el menú principal (extraído de web-estructura.mjs, sin tocar redirecciones ni autores). Uso: node --env-file=.env.local n8n/web-menu.mjs
import { wp } from './gw.mjs';
const log = console.log;
const MENU = 2;
await wp('POST', `/wp/v2/menus/${MENU}`, { name: 'Principal', locations: ['top_nav'] });
const viejos = (await wp('GET', `/wp/v2/menu-items?menus=${MENU}&per_page=100&_fields=id`)).data || [];
for (const v of viejos) await wp('DELETE', `/wp/v2/menu-items/${v.id}?force=true`);
const S = 'https://transformaconia.com';
const arbol = [
  ['Industria', '/industria/', [['IA para la industria', '/industria/'], ['Talleres industriales', '/ia-talleres-industriales/'], ['Distribución industrial', '/distribucion-industrial/'], ['Mantenimiento industrial', '/ia-mantenimiento-industrial/'], ['Instaladoras', '/ia-empresas-instaladoras/'], ['Fabricación industrial', '/ia-fabricacion-industrial/'], ['Consultoría de IA en Murcia', '/consultor-ia-murcia/'], ['Dónde trabajamos', '/consultor-ia-murcia/#donde-trabajamos']]],
  ['Apps IndunexIA', '/soluciones/#familia', [['IndunexIA Gestión · ERP', '/erp-industria/'], ['IndunexIA Presupuestos', '/presupuestos-desde-plano/'], ['IndunexIA Documentos', '/gestion-documental-ia/'], ['Todas las apps', '/soluciones/#familia']]],
  ['Servicios', '/soluciones/', [['Automatización de procesos', '/automatizacion-procesos-ia/'], ['Asistentes técnicos y chatbots', '/agentes-chatbots-ia/'], ['Herramientas a medida y SAP', '/desarrollo-a-medida-ia/'], ['Cómo trabajamos', '/soluciones/'], ['Diagnóstico gratis', '/contacto/'], ['Colaboraciones', '/colaboraciones/']]],
  ['Casos', '/casos/', [['Casos', '/casos/'], ['Otros sectores', '/otros-sectores/'], ['Quiénes somos', '/quienes-somos/']]],
  ['Blog', '/blog/', [['IA en la industria', '/category/ia-en-la-industria/'], ['Gestión y facturación', '/category/gestion-y-facturacion/'], ['Actualidad IA', '/category/actualidad-ia/'], ['Todo el blog', '/blog/']]],
  ['Prueba gratis', '/prueba/', null, ['tc-menu-cta']], // 11-12-2026: el botón destacado pasa a la prueba de 14 días
];
let orden = 1;
for (const [t, u, hijos, clases] of arbol) {
  const r = await wp('POST', '/wp/v2/menu-items', { title: t, url: S + u, menus: MENU, menu_order: orden++, status: 'publish', type: 'custom', classes: clases || [] });
  log('menú', t, r.status, r.data.id);
  for (const [ht, hu] of hijos || []) {
    const h = await wp('POST', '/wp/v2/menu-items', { title: ht, url: S + hu, menus: MENU, parent: r.data.id, menu_order: orden++, status: 'publish', type: 'custom' });
    if (h.status >= 300) log('  error', ht, JSON.stringify(h.data).slice(0, 200));
  }
}
log('ubicaciones', JSON.stringify((await wp('GET', '/wp/v2/menu-locations/top_nav')).data.menu));
