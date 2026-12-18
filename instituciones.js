/* Datos de cuentas de ahorro en México.
 * IMPORTANTE: son tasas ANUNCIADAS (brutas, antes de impuestos), recopiladas de comparativas de terceros
 * el 18-dic-2026. Cambian con frecuencia, casi todas las altas tienen TOPE de saldo y condiciones, y las
 * fuentes no siempre coinciden. Edita este archivo para actualizar cifras; la página las ordena sola.
 *  modal: 'diario' (retiro diario / a la vista)  |  'plazo' (plazo fijo)
 *  tipo : 'Fintech / SOFIPO' | 'Banco digital' | 'Banco tradicional'
 *  tasa : % anual anunciado (null = no confirmada)   tope: saldo máximo que gana esa tasa (null = sin tope conocido)
 */
const INST_FECHA = '18 de diciembre de 2026';
const PROT_BANCO = 'IPAB: hasta 400,000 UDIS por persona y banco';
const PROT_SOFIPO = 'Si es SOFIPO: Prosofipo hasta 25,000 UDIS. Confirma en la app';
const INST = [
  { n: 'DiDi Cuenta', p: 'Cuenta con rendimiento', tipo: 'Fintech / SOFIPO', modal: 'diario', plazo: 'Retiro diario', tasa: 15, tope: 10000, cond: 'Promoción; una fuente la reporta sobre los primeros $10,000. Confirma vigencia en la app.', prot: PROT_SOFIPO, f: 'Tracción' },
  { n: 'Ualá', p: 'Cuenta con rendimiento', tipo: 'Banco digital', modal: 'diario', plazo: 'Retiro diario', tasa: 15, tope: 30000, cond: 'Pide gastar $6,000 al mes con sus tarjetas o recibir nómina; sin eso baja a ~6.75%.', prot: PROT_BANCO, f: 'Tracción' },
  { n: 'Revolut', p: 'Cuenta con rendimiento', tipo: 'Banco digital', modal: 'diario', plazo: 'Retiro diario', tasa: 15, tope: 25000, cond: 'Tasa máxima sobre los primeros $25,000 (una comparativa).', prot: PROT_BANCO, f: 'Rankia' },
  { n: 'Stori', p: 'Ahorro a 60 días', tipo: 'Fintech / SOFIPO', modal: 'plazo', plazo: '60 días', tasa: 14.14, tope: 10000, cond: 'Por invitación y con gasto mensual en su tarjeta.', prot: PROT_SOFIPO, f: 'Tracción' },
  { n: 'Nu', p: 'Cajita Turbo', tipo: 'Fintech / SOFIPO', modal: 'diario', plazo: 'Retiro diario', tasa: 13, tope: 25000, cond: 'Requiere compras mensuales con tarjeta Nu. Fuera de la Turbo, las cajitas pagan bastante menos (~6.25% según una fuente).', prot: PROT_SOFIPO, f: 'Raisket / Rankia' },
  { n: 'Mercado Pago (Mercado Libre)', p: 'Rendimiento en tu cuenta', tipo: 'Fintech / SOFIPO', modal: 'diario', plazo: 'Retiro diario', tasa: 13, tope: 25000, cond: 'Fuentes reportan entre 13% y 15%; tope de saldo. Verifica si tu saldo está protegido o es un fondo de inversión.', prot: 'Verifica en la app: puede no ser un depósito protegido', f: 'Finantres / MetaLyft' },
  { n: 'Kubo.financiero', p: 'Inversión a 2 años', tipo: 'Fintech / SOFIPO', modal: 'plazo', plazo: '2 años', tasa: 13, tope: null, cond: 'Desde $50. Tu dinero queda bloqueado 2 años.', prot: PROT_SOFIPO, f: 'Tracción' },
  { n: 'Klar', p: 'Klar Ahorro', tipo: 'Fintech / SOFIPO', modal: 'diario', plazo: 'Retiro diario', tasa: 9.5, tope: null, cond: 'Las fuentes difieren: una la ubica sin tope y otra solo para clientes Plus. Confirma condiciones.', prot: PROT_SOFIPO, f: 'Tracción / Rankia' },
  { n: 'Plata Card', p: 'Ahorro Fijo (con Plata+) · 90 días', tipo: 'Banco digital', modal: 'plazo', plazo: '30 a 360 días', tasa: 9.25, tope: null, cond: 'Mínimo $1,000. Con membresía Plata+. Sin ella: 7% a 30 días y 7.25% a 90 días.', prot: PROT_BANCO, f: 'Plata / Finkarma' },
  { n: 'Plata Card', p: 'Ahorro Fijo (sin Plata+) · 90 días', tipo: 'Banco digital', modal: 'plazo', plazo: '90 a 179 días', tasa: 7.25, tope: null, cond: 'Mínimo $1,000; depósitos extra solo los primeros 7 días. GAT real ~3.6%.', prot: PROT_BANCO, f: 'Plata / Finkarma' },
  { n: 'Banorte', p: 'Enlace Ahorro', tipo: 'Banco tradicional', modal: 'diario', plazo: 'Retiro diario', tasa: 6.5, tope: null, cond: 'Monto mínimo de $1,000. Cifra de una comparativa; verifica en Banorte.', prot: PROT_BANCO, f: 'Rankia' },
  { n: 'HSBC', p: 'Pagaré a 182 días', tipo: 'Banco tradicional', modal: 'plazo', plazo: '182 días', tasa: 2.97, tope: null, cond: 'Pagaré; la tasa de su cuenta de ahorro no está confirmada.', prot: PROT_BANCO, f: 'Comparativa' },
  { n: 'BBVA', p: 'Cuenta de ahorro con rendimiento', tipo: 'Banco tradicional', modal: 'diario', plazo: 'Retiro diario', tasa: 2.7, tope: null, cond: 'Pide abono mensual mínimo ($100) y saldo mínimo; producto exacto por confirmar.', prot: PROT_BANCO, f: 'Rankia' },
  { n: 'Santander', p: 'Dinero Creciente', tipo: 'Banco tradicional', modal: 'diario', plazo: 'Retiro diario', tasa: null, tope: null, cond: 'Tasa no publicada: consulta en la app o sucursal.', prot: PROT_BANCO, f: 'Rankia' },
  { n: 'HSBC', p: 'Cuenta de ahorro flexible', tipo: 'Banco tradicional', modal: 'diario', plazo: 'Retiro diario', tasa: null, tope: null, cond: 'Sin monto mínimo de apertura; tasa no confirmada.', prot: PROT_BANCO, f: 'Raisket' },
  { n: 'Banco Azteca', p: 'Guardadito', tipo: 'Banco tradicional', modal: 'diario', plazo: 'Retiro diario', tasa: 0.01, tope: null, cond: 'Rendimiento casi nulo; puede cobrar comisión mensual si el saldo promedio es bajo.', prot: PROT_BANCO, f: 'Finantres / Banco Azteca' }
];
const INST_FUENTES = [
  ['Tracción: rendimientos Nu, Mercado Pago, SOFIPOs y CETES', 'https://traccionmedia.com/rendimientos-de-nu-mercado-pago-sofipos-y-cetes'],
  ['Raisket: mejores cuentas SOFIPO 2026', 'https://www.raisket.mx/cuentas-bancarias/mejores/sofipo'],
  ['Raisket: cuentas con alto rendimiento', 'https://www.raisket.mx/cuentas-bancarias/mejores/alto-rendimiento'],
  ['Rankia: comparativa de cuentas de ahorro', 'https://www.rankia.mx/blog/mejores-cuentas-mexico/2738108-mejores-cuentas-ahorro'],
  ['Plata Card: folleto de Ahorro Fijo', 'https://prime.platacard.mx/file-service/static/eula/ahorro_fijo_booklet.pdf'],
  ['Finkarma: Plata Ahorro Fijo', 'https://finkarma.mx/savings/plata-card-ahorro-fijo-sin-plata-222'],
  ['Finantres: Banco Azteca vs Mercado Pago', 'https://finantres.mx/banco-azteca-vs-mercado-pago/'],
  ['MetaLyft: tasas de bancos, SOFIPOs y fintech', 'https://metalyft.org/tasas'],
  ['Banco Azteca: Guardadito', 'https://www.bancoazteca.com.mx/productos/cuentas/guardadito-ahorrador.html']
];
