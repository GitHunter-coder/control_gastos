'use strict';
window.APP_VERSION = 16;
const W = 52 / 12;                   // semanas por mes
const KEY = 'saludFinanciera.v2';

/* ================= Datos ================= */
const PERIODOS = [['mensual', 'Mensual', 1], ['bimestral', 'Bimestral', 2], ['trimestral', 'Trimestral', 3], ['anual', 'Anual', 12]];
const perDiv = k => (PERIODOS.find(x => x[0] === k) || PERIODOS[0])[2];
const PK = ['super', 'meds', 'servicios', 'comida', 'cafe', 'impulso', 'subs', 'otros', 'trans_trab', 'trans_desp', 'viajes'];
const PKL = { super: 'Supermercado', meds: 'Medicamentos', servicios: 'Servicios del hogar', comida: 'Comida fuera o a domicilio', cafe: 'Café, snacks y antojos', impulso: 'Compras impulsivas o en línea', subs: 'Suscripciones y apps', otros: 'Otros gastos no necesarios', trans_trab: 'Transporte al trabajo', trans_desp: 'Transporte para despensa', viajes: 'Viajes y salidas' };
const METODO = { efd: 'Efectivo o débito', tdc: 'Tarjeta de crédito (un pago)', msi: 'Tarjeta a MSI' };
const DEF = () => ({
  pago: Object.fromEntries(PK.map(k => [k, { m: 'efd', pct: '100' }])),
  imp: { archivos: [] },
  ingreso: { mensual: '', periodo: '' },
  renta: { si: '', monto: '' },
  hipoteca: { si: '', alias: '', saldo: '', pago: '', tasa: '', anios: '' },
  auto: { si: '', alias: '', saldo: '', pago: '', tasa: '', meses: '', seguro: '' },
  tarjetas: { si: '', lista: [] },
  semanal: { super: '', meds: '', otros: '' },
  servicios: { luz: '', agua: '', gas: '', internet: '', celular: '', otros: '' },
  servicios_per: { luz: 'mensual', agua: 'mensual', gas: 'mensual', internet: 'mensual', celular: 'mensual', otros: 'mensual' },
  hormiga: { comida: { si: '', veces: '', costo: '' }, cafe: { si: '', veces: '', costo: '' }, impulso: { si: '', monto: '' }, subs: { si: '', monto: '' } },
  trabajo: { medio: '', costoDia: '', dias: 5 },
  despensa: { costoViaje: '', viajes: '' },
  viajes: { si: '', veces: '', gasto: '' },
  ahorros: { si: '', monto: '' },
  otras: { si: '', alias: '', saldo: '', pago: '', tasa: '' },
  verif: { sobra: '' }
});
const DEMO = () => ({
  ingreso: { mensual: 25000, periodo: 'quincenal' },
  renta: { si: 'no', monto: '' },
  hipoteca: { si: 'si', alias: 'Infonavit', saldo: 650000, pago: 6200, tasa: 10.5, anios: 18 },
  auto: { si: 'si', alias: 'Auto sedán', saldo: 90000, pago: 3100, tasa: 14, meses: 30, seguro: 650 },
  tarjetas: { si: 'si', lista: [{ alias: 'BBVA azul', dia: 15, saldo: 18000, pago: 5200, tasa: 60 }, { alias: 'Nu', dia: 28, saldo: 6000, pago: '', tasa: '' }] },
  semanal: { super: 900, meds: 200, otros: 150 },
  servicios: { luz: 900, agua: 250, gas: 300, internet: 499, celular: 350, otros: '' },
  servicios_per: { luz: 'bimestral', agua: 'mensual', gas: 'mensual', internet: 'mensual', celular: 'mensual', otros: 'mensual' },
  hormiga: { comida: { si: 'si', veces: 3, costo: 150 }, cafe: { si: 'si', veces: 5, costo: 55 }, impulso: { si: 'si', monto: 200 }, subs: { si: 'si', monto: 480 } },
  trabajo: { medio: 'publico', costoDia: 60, dias: 5 },
  despensa: { costoViaje: 80, viajes: 1 },
  viajes: { si: 'si', veces: 3, gasto: 3000 },
  ahorros: { si: 'si', monto: 15000 },
  otras: { si: 'si', alias: 'Crédito de tienda', saldo: 8000, pago: 800, tasa: 45 },
  verif: { sobra: 0 },
  pago: { super: { m: 'tdc', pct: '50' }, meds: { m: 'efd', pct: '100' }, servicios: { m: 'tdc', pct: '100' }, comida: { m: 'tdc', pct: '100' }, cafe: { m: 'efd', pct: '100' }, impulso: { m: 'msi', pct: '100' }, subs: { m: 'tdc', pct: '100' }, otros: { m: 'efd', pct: '100' }, trans_trab: { m: 'efd', pct: '100' }, trans_desp: { m: 'efd', pct: '100' }, viajes: { m: 'tdc', pct: '100' } }
});
const merge = (a, b) => { for (const k in b) { if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue; if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) merge(a[k] ??= {}, b[k]); else a[k] = b[k]; } return a; };
const HIST_KEY = 'saludFinanciera.historial', PRIV_KEY = 'saludFinanciera.privado';
const privado = () => { try { return localStorage.getItem(PRIV_KEY) === '1'; } catch (e) { return false; } };
function load() { if (privado()) return DEF(); try { return merge(DEF(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { return DEF(); } }
const save = () => { if (privado()) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
const PASO_KEY = 'saludFinanciera.paso';
let S = load(), cur = 'ing', R = null, charts = {}, tasas = null;

const $ = id => document.getElementById(id);
const n = v => { const x = parseFloat(v); return isFinite(x) && x > 0 ? x : 0; };
const mxn = v => v.toLocaleString('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
const pct = v => (v * 100).toFixed(1) + '%';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const getP = p => p.split('.').reduce((o, k) => o?.[k], S);
function setP(p, v) { const k = p.split('.'), l = k.pop(); k.reduce((o, x) => o[x], S)[l] = v; }
const si = o => o && o.si === 'si';

/* ================= Cuestionario ================= */
const BLOQUES = [['💼', 'Ingresos'], ['🏠', 'Vivienda y créditos'], ['💳', 'Tarjetas'], ['🛒', 'Día a día'], ['🐜', 'Gastos hormiga'], ['🚌', 'Transporte'], ['✈️', 'Viajes'], ['✅', 'Cierre']];
const F = (p, l, o = {}) => ({ p, l, pre: '$', t: 'number', ...o });
const SINO = [['si', 'Sí', '✅'], ['no', 'No', '🚫']];

const Q = [
  // --- Ingresos
  { id: 'ing', b: 0, ic: '💼', t: '¿Cuánto dinero recibes al mes?', h: 'Usa tu ingreso neto: lo que realmente llega a tu cuenta, sumando todas tus fuentes.', tipo: 'campos', campos: [F('ingreso.mensual', 'Ingreso mensual neto', { ph: 'Ej. 20000' })], req: ['ingreso.mensual'], por: 'Es la base de todo el análisis: con él medimos cuánto pesa cada gasto y cuánto puedes ahorrar.' },
  { id: 'per', b: 0, ic: '📅', t: '¿Cada cuándo te pagan?', h: 'Así te sugerimos cuándo apartar tu ahorro y pagar tus deudas.', tipo: 'choice', p: 'ingreso.periodo', ops: [['semanal', 'Cada semana', '🗓️'], ['quincenal', 'Cada quincena', '📆'], ['mensual', 'Una vez al mes', '🗒️']], req: true },
  { id: 'importar', b: 0, ic: '📥', t: '¿Quieres llenar todo más rápido?', h: 'Si tienes el estado de cuenta de tu tarjeta o de tu cuenta de débito en PDF, CSV o Excel, lo analizamos aquí mismo y llenamos tus gastos por ti. Los pagos a tarjeta se excluyen para no duplicar.', tipo: 'importar', por: 'El archivo se procesa solo en tu navegador y no se envía a ningún servidor. De él solo guardamos promedios mensuales por categoría, nunca tus movimientos ni números de cuenta.' },
  { id: 'ahorros', b: 0, ic: '🐷', t: '¿Tienes dinero ahorrado hoy?', h: 'Suma cuentas de ahorro, efectivo guardado e inversiones (CETES, fondos, SOFIPOs). No incluyas tu AFORE, tu casa ni tu auto.', tipo: 'sino', p: 'ahorros', campos: [F('ahorros.monto', 'Total ahorrado', { ph: 'Ej. 25000' })], por: 'Con esto calculamos cuántos meses de gastos tienes cubiertos si un día dejas de recibir ingresos.' },
  // --- Vivienda y créditos
  { id: 'renta', b: 1, ic: '🔑', t: '¿Pagas renta?', h: 'Si vives en casa rentada, cuéntanos cuánto pagas al mes.', tipo: 'sino', p: 'renta', campos: [F('renta.monto', 'Renta mensual', { ph: 'Ej. 6500' })], por: 'La vivienda suele ser el gasto más grande. Lo ideal es que no pase de ~30% de tu ingreso.' },
  { id: 'hip', b: 1, ic: '🏠', t: '¿Tienes un crédito hipotecario?', h: 'Incluye bancario, Infonavit, Fovissste o cualquier crédito para tu casa. No captures números de cuenta.', tipo: 'sino', p: 'hipoteca',
    campos: [F('hipoteca.alias', 'Institución o apodo', { t: 'text', pre: '', opt: 1, ph: 'Ej. Infonavit' }), F('hipoteca.saldo', 'Saldo pendiente', { ph: 'Ej. 650000' }), F('hipoteca.pago', 'Pago mensual', { ph: 'Ej. 6200' }), F('hipoteca.tasa', 'Tasa anual (%)', { pre: '%', opt: 1, ph: 'Ej. 10.5' }), F('hipoteca.anios', 'Años que te faltan', { pre: '', opt: 1, ph: 'Ej. 18' })],
    por: 'Con tu pago, saldo y plazo estimamos cuánto pagarás en intereses y si tu deuda total es sana.' },
  { id: 'auto', b: 1, ic: '🚗', t: '¿Tienes un crédito de auto?', h: 'Si aún pagas mensualidades de tu auto, regístralo aquí.', tipo: 'sino', p: 'auto',
    campos: [F('auto.alias', 'Auto o financiera', { t: 'text', pre: '', opt: 1, ph: 'Ej. Sedán 2022' }), F('auto.saldo', 'Saldo pendiente', { ph: 'Ej. 90000' }), F('auto.pago', 'Mensualidad', { ph: 'Ej. 3100' }), F('auto.tasa', 'Tasa anual (%)', { pre: '%', opt: 1, ph: 'Ej. 14' }), F('auto.meses', 'Meses que te faltan', { pre: '', opt: 1, ph: 'Ej. 30' }), F('auto.seguro', 'Seguro y mantenimiento al mes', { opt: 1, ph: 'Ej. 650' })],
    por: 'El auto cuesta más que la mensualidad: seguro, mantenimiento y gasolina. Lo medimos completo.' },
  { id: 'otras', b: 1, ic: '🏦', t: '¿Tienes otros créditos o préstamos?', h: 'Préstamo personal, de nómina, crédito de tienda departamental, deuda con familiares… Suma todos en uno solo.', tipo: 'sino', p: 'otras',
    campos: [F('otras.alias', 'Cuál o cuáles', { t: 'text', pre: '', opt: 1, ph: 'Ej. Préstamo personal' }), F('otras.saldo', 'Saldo pendiente total', { ph: 'Ej. 12000' }), F('otras.pago', 'Pago mensual total', { ph: 'Ej. 1100' }), F('otras.tasa', 'Tasa anual promedio (%)', { pre: '%', opt: 1, ph: 'Ej. 40' })],
    por: 'Estos pagos pesan igual que una tarjeta o el auto en tu carga de deuda, aunque sean pequeños.' },
  // --- Tarjetas
  { id: 'tarj', b: 2, ic: '💳', t: '¿Usas tarjetas de crédito?', h: 'Registra cada una con un apodo (no el número). Si pagas el total cada mes, el saldo puede ser cero. Con el día límite te ayudamos a no pagar recargos.', tipo: 'tarjetas', por: 'El saldo y la tasa nos dicen cuál deuda conviene pagar primero.' },
  // --- Día a día
  { id: 'super', b: 3, ic: '🛒', t: '¿Cuánto gastas en el súper cada semana?', h: 'Despensa, abarrotes, limpieza y mercado. Truco: suma los tickets de un mes y divide entre 4.', tipo: 'campos', campos: [F('semanal.super', 'Súper por semana', { ph: 'Ej. 900' })], pay: 'super' },
  { id: 'meds', b: 3, ic: '💊', t: '¿Y en medicamentos por semana?', h: 'Medicinas, recetas y vitaminas. Si casi no compras, déjalo en cero.', tipo: 'campos', campos: [F('semanal.meds', 'Medicamentos por semana', { ph: 'Ej. 200' })], pay: 'meds' },
  { id: 'serv', b: 3, ic: '💡', t: '¿Cuánto pagas de servicios y cada cuándo?', h: 'Captura el monto de tu recibo y elige cada cuánto lo pagas (luz y agua suelen ser bimestrales). Lo convertimos a mensual. Deja en blanco lo que no pagues.', tipo: 'campos', campos: [['luz', 'Luz'], ['agua', 'Agua'], ['gas', 'Gas'], ['internet', 'Internet / TV'], ['celular', 'Celular'], ['otros', 'Otros (mantenimiento, cuotas)']].map(([k, l]) => F('servicios.' + k, l, { opt: 1, per: 'servicios_per.' + k })), pay: 'servicios' },
  // --- Gastos hormiga
  { id: 'comida', b: 4, ic: '🍔', t: '¿Pides comida a domicilio o comes fuera?', h: 'Restaurantes, apps de comida, tacos de la esquina, comida en la oficina… todo lo que no preparas en casa.', tipo: 'sino', pay: 'comida', p: 'hormiga.comida', campos: [F('hormiga.comida.veces', 'Veces por semana', { pre: '', ph: 'Ej. 3' }), F('hormiga.comida.costo', 'Gasto promedio por vez', { ph: 'Ej. 150' })], grid: 2, por: 'Es uno de los “gastos hormiga” más comunes y de los que más ahorro liberan.' },
  { id: 'cafe', b: 4, ic: '☕', t: '¿Compras café, snacks, refrescos o antojos?', h: 'Café de cadena, botanas, botellas de agua, dulces, cigarros u otros pequeños gustos diarios.', tipo: 'sino', pay: 'cafe', p: 'hormiga.cafe', campos: [F('hormiga.cafe.veces', 'Veces por semana', { pre: '', ph: 'Ej. 5' }), F('hormiga.cafe.costo', 'Gasto promedio por vez', { ph: 'Ej. 55' })], grid: 2 },
  { id: 'imp', b: 4, ic: '🛍️', t: '¿Haces compras impulsivas o en línea?', h: 'Ropa, gadgets, ofertas, “nomás se me antojó”, compras en apps o páginas web.', tipo: 'sino', pay: 'impulso', p: 'hormiga.impulso', campos: [F('hormiga.impulso.monto', 'Gasto promedio por semana', { ph: 'Ej. 200' })] },
  { id: 'subs', b: 4, ic: '📺', t: '¿Pagas suscripciones o apps?', h: 'Streaming, música, juegos, almacenamiento, gimnasio que no usas, membresías…', tipo: 'sino', pay: 'subs', p: 'hormiga.subs', campos: [F('hormiga.subs.monto', 'Total al mes en suscripciones', { ph: 'Ej. 480' })], por: 'Muchas suscripciones se siguen pagando sin usarse. Revisarlas es ahorro rápido.' },
  { id: 'otros', b: 4, ic: '🎁', t: '¿Algún otro gasto no necesario que hagas seguido?', h: 'Regalos, apuestas, salidas, caprichos… cualquier gasto que no sea indispensable.', tipo: 'campos', campos: [F('semanal.otros', 'Otros gastos no necesarios por semana', { opt: 1, ph: 'Ej. 150' })], pay: 'otros' },
  // --- Transporte
  { id: 'medio', b: 5, ic: '🚌', t: '¿Cómo llegas a tu trabajo?', h: 'Elige tu medio principal.', tipo: 'choice', p: 'trabajo.medio', ops: [['publico', 'Transporte público', '🚌'], ['auto', 'Auto propio', '🚗'], ['app', 'Taxi o app', '🚕'], ['nada', 'Caminando, bici o home office', '🚲']], req: true },
  { id: 'trab', b: 5, ic: '🧾', t: '¿Cuánto gastas para ir al trabajo?', h: 'Pasajes, gasolina, estacionamiento o apps. Considera ida y vuelta.', tipo: 'campos', campos: [F('trabajo.costoDia', 'Costo por día (ida y vuelta)', { ph: 'Ej. 60' }), F('trabajo.dias', 'Días por semana que vas', { pre: '', ph: 'Ej. 5' })], grid: 2, cond: s => s.trabajo.medio && s.trabajo.medio !== 'nada', pay: 'trans_trab' },
  { id: 'desp', b: 5, ic: '🛺', t: '¿Y para ir a hacer la despensa?', h: 'Costo de ida y vuelta al súper o mercado. Si vas cada 15 días, pon 0.5 viajes por semana. Si compras en línea o caminando, déjalo en cero.', tipo: 'campos', campos: [F('despensa.costoViaje', 'Costo por viaje (ida y vuelta)', { ph: 'Ej. 80' }), F('despensa.viajes', 'Viajes por semana', { pre: '', ph: 'Ej. 1' })], grid: 2, pay: 'trans_desp' },
  // --- Viajes
  { id: 'viaj', b: 6, ic: '✈️', t: '¿Viajas o sales de paseo durante el año?', h: 'Escapadas, vacaciones, fines de semana fuera de la ciudad.', tipo: 'sino', pay: 'viajes', p: 'viajes', campos: [F('viajes.veces', 'Veces al año', { pre: '', ph: 'Ej. 3' }), F('viajes.gasto', 'Gasto promedio por viaje', { ph: 'Ej. 3000' })], grid: 2, por: 'Incluye transporte, hospedaje y comida. Lo repartimos mes a mes para ver su peso real.' },
  { id: 'verif', b: 7, ic: '🧮', t: '¿Cuánto dinero te queda o apartas cada mes?', h: 'Piensa en los últimos meses: lo que sobra en tu cuenta más lo que apartas a propósito para ahorrar. Si no lo sabes, omite esta pregunta.', tipo: 'campos', campos: [F('verif.sobra', 'Te queda o apartas al mes', { opt: 1, ph: 'Ej. 1500' })], por: 'Casi todos olvidamos algún gasto. Comparamos lo que calculamos contra lo que realmente te queda para detectar gastos que no registraste.' },
  { id: 'rev', b: 7, ic: '✅', t: 'Revisa tu resumen', h: 'Esto es lo que detectamos. Si algo falta o se ve raro, regresa y corrígelo.', tipo: 'revision' }
];

const visibles = () => Q.filter(q => !q.cond || q.cond(S));
const qActual = () => Q.find(q => q.id === cur);

function campoHTML(f) {
  const v = getP(f.p) ?? '';
  if (f.per) {
    const pv = getP(f.per) || 'mensual', div = perDiv(pv), m = n(v) / div;
    return `<div class="fld"><label>${f.l}${f.opt ? ' <span class="opt">(opcional)</span>' : ''}</label>
    <div class="inp"><span>$</span><input data-p="${f.p}" type="number" min="0" step="any" inputmode="decimal" placeholder="Monto de cada recibo" value="${esc(v)}">
      <select data-p="${f.per}" class="per" aria-label="Periodicidad">${PERIODOS.map(([k, l]) => `<option value="${k}" ${pv === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    ${n(v) && div > 1 ? `<span class="xs">≈ ${mxn(m)} al mes</span>` : ''}</div>`;
  }
  return `<div class="fld"><label>${f.l}${f.opt ? ' <span class="opt">(opcional)</span>' : ''}</label>
    <div class="inp">${f.pre ? `<span>${f.pre}</span>` : ''}<input data-p="${f.p}" type="${f.t}" ${f.t === 'number' ? 'min="0" step="any" inputmode="decimal"' : ''} placeholder="${f.ph || ''}" value="${esc(v)}"></div></div>`;
}
const camposHTML = (cs, grid) => grid ? `<div class="row2">${cs.map(campoHTML).join('')}</div>` : cs.map(campoHTML).join('');
const chipsHTML = (ops, val, path, cls = '') => `<div class="chips ${cls}">${ops.map(([v, l, i]) => `<button class="chip ${val === v ? 'sel' : ''}" aria-pressed="${val === v}" data-ch="${path}" data-v="${v}"><em>${i}</em>${l}</button>`).join('')}</div>`;

function tarjetasHTML() {
  const L = S.tarjetas.lista;
  return chipsHTML(SINO, S.tarjetas.si, 'tarjetas.si', 'sino') + (S.tarjetas.si === 'si' ? `<div class="sub">${L.map((t, i) => `
    <div class="tj"><h4>Tarjeta ${i + 1}<button class="btn sm del" data-del="${i}">Quitar</button></h4>
      <div class="fld"><label>Nombre o apodo</label><div class="inp"><input data-t="${i}.alias" type="text" placeholder="Ej. BBVA azul" value="${esc(t.alias)}"></div></div>
      <div class="row3">
        <div class="fld"><label>Día límite (1-31)</label><div class="inp"><input data-t="${i}.dia" type="number" min="1" max="31" placeholder="15" value="${esc(t.dia ?? '')}"></div></div>
        <div class="fld"><label>Saldo deudor total</label><div class="inp"><span>$</span><input data-t="${i}.saldo" type="number" min="0" placeholder="18000" value="${esc(t.saldo ?? '')}"></div></div>
        <div class="fld"><label>Pagas al mes (todo) <span class="opt">(opc.)</span></label><div class="inp"><span>$</span><input data-t="${i}.pago" type="number" min="0" placeholder="1500" value="${esc(t.pago ?? '')}"></div></div>
        <div class="fld"><label>Tasa anual % <span class="opt">(opc.)</span></label><div class="inp"><input data-t="${i}.tasa" type="number" min="0" placeholder="60" value="${esc(t.tasa ?? '')}"></div></div>
      </div></div>`).join('')}
    <button class="btn sec" id="addT">+ Agregar ${L.length ? 'otra ' : ''}tarjeta</button></div>` : '');
}

function revisionHTML() {
  const k = calc();
  const rows = Object.entries(k.c).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  return `<table><thead><tr><th>Concepto</th><th class="r">Al mes</th><th class="r">Al año</th></tr></thead><tbody>` +
    (rows.map(([a, v]) => `<tr><td>${a}</td><td class="r">${mxn(v)}</td><td class="r">${mxn(v * 12)}</td></tr>`).join('') || '<tr><td colspan="3">Aún no capturas gastos.</td></tr>') +
    `<tr class="tot"><td>Total detectado</td><td class="r">${mxn(k.total)}</td><td class="r">${mxn(k.total * 12)}</td></tr></tbody></table>
    ${conciliacionHTML(k)}<p class="qh" style="margin-top:14px">Ingreso mensual: <b>${mxn(k.ing)}</b> · Te quedarían: <b style="color:${k.ing - k.total < 0 ? 'var(--bad)' : 'var(--ok)'}">${mxn(k.ing - k.total)}</b></p>`;
}

const PAYOPS = [['efd', 'Efectivo o débito', '💵'], ['tdc', 'Tarjeta de crédito (un solo pago)', '💳'], ['msi', 'Tarjeta a meses sin intereses (MSI)', '🗓️']];
function payHTML(k) {
  if (!k) return '';
  const p = S.pago[k], m = p.m || 'efd';
  return `<div class="paybox"><label>¿Con qué pagas esto normalmente?</label>
    <div class="chips">${PAYOPS.map(([v, l, i]) => `<button class="chip sm ${m === v ? 'sel' : ''}" aria-pressed="${m === v}" data-pay="pago.${k}.m" data-v="${v}"><em>${i}</em>${l}</button>`).join('')}</div>
    ${m !== 'efd' ? `<div class="fld" style="margin:14px 0 0"><label>¿Qué parte aproximada va a la tarjeta?</label><div class="inp"><select data-p="pago.${k}.pct">${['100', '75', '50', '25'].map(x => `<option value="${x}" ${String(p.pct) === x ? 'selected' : ''}>${x}%${x === '100' ? ' (todo)' : ''}</option>`).join('')}</select></div></div>` : ''}
    <p class="xs" style="margin:10px 0 0">Así evitamos contar dos veces lo que después pagas en tu tarjeta. Si no eliges, asumimos efectivo o débito.</p></div>`;
}
function conciliacionHTML(k) {
  if (!k.lista.length && !k.Ctdc) return '';
  let h = '<div class="banner" style="margin-top:14px">🔗 <b>Sin duplicados.</b> ';
  h += k.Pprov > 0
    ? `Pagas ${mxn(k.Pprov)} al mes a tus tarjetas; ${mxn(Math.min(k.Ctdc, k.Pprov))} de eso son compras con tarjeta que ya están en tus gastos (súper, medicinas…), así que solo sumamos ${mxn(k.tarj)} como deuda.`
    : `Compras con tarjeta: ${mxn(k.Ctdc)} al mes (ya incluidas en tus gastos). Como no indicaste cuánto pagas a tus tarjetas, estimamos su deuda como 5% del saldo.`;
  h += '</div>';
  if (k.crece > 0) h += `<div class="aviso">⚠ Compras ${mxn(k.Ctdc)} con tarjeta pero pagas ${mxn(k.Pprov)}: tu deuda crece unos ${mxn(k.crece)} al mes.</div>`;
  if (k.sinTarjetas) h += '<div class="aviso">⚠ Marcaste compras con tarjeta de crédito pero no registraste ninguna. Regresa a “Tarjetas” para agregarla.</div>';
  if (k.msi > 0) h += `<p class="xs">Compras a MSI: ${mxn(k.msi)} al mes. Comprometen tu ingreso de los próximos meses.</p>`;
  return h;
}
/* ---- Plantita que crece con cada paso, confeti y detalles ---- */
const PLANTA_TXT = ['Una semillita 🌱', '¡Ya brotó!', '¡Sigue creciendo!', 'Le salió una hojita', 'Se está fortaleciendo', '¡Casi florece!', '¡Qué bonita va! 🌿'];
let pPrev = 0;
function plantar(p, animar) {
  const svg = $('planta'); if (!svg) return;
  const stem = svg.querySelector('.stem');
  stem.style.transform = `scaleY(${(0.18 + 0.82 * p).toFixed(3)})`;
  [['.l1', .12], ['.l2', .3], ['.l3', .5], ['.l4', .7], ['.flor', .97]].forEach(([c, t]) => svg.querySelector(c).classList.toggle('on', p >= t));
  $('plantaTxt').textContent = p >= .97 ? '¡Floreció! 🌸' : PLANTA_TXT[Math.min(PLANTA_TXT.length - 1, Math.floor(p * PLANTA_TXT.length))];
  if (animar && p > pPrev) { svg.classList.remove('bump'); void svg.getBoundingClientRect(); svg.classList.add('bump'); }
  pPrev = p;
}
function confeti() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const em = ['✨', '🌱', '💚', '🌸'];
  for (let i = 0; i < 18; i++) {
    const e = document.createElement('span'); e.className = 'confeti'; e.textContent = em[i % em.length];
    e.style.left = Math.random() * 100 + 'vw'; e.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px'); e.style.setProperty('--t', (2.4 + Math.random() * 2) + 's');
    e.style.animationDelay = (Math.random() * .8) + 's'; e.style.fontSize = (1 + Math.random() * 1.2) + 'rem';
    document.body.appendChild(e); setTimeout(() => e.remove(), 5500);
  }
}
function contar(el, a, b, ms = 900) {
  const t0 = performance.now(); el.textContent = a;
  (function paso(t) { const k = Math.min(1, (t - t0) / ms); el.textContent = Math.round(a + (b - a) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(paso); })(t0);
}
function reiniciar() { if (confirm('¿Borrar todos los datos capturados y empezar de nuevo? También se borrarán tus resúmenes mensuales guardados.')) { localStorage.removeItem(KEY); localStorage.removeItem(PASO_KEY); localStorage.removeItem(HIST_KEY); location.href = location.pathname; } }
document.addEventListener('click', e => {
  const b = e.target.closest('.btn'); if (!b) return;
  const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height), s = document.createElement('span');
  s.className = 'rp'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
  b.appendChild(s); setTimeout(() => s.remove(), 650);
});

function renderQ(anim = true, foco = true) {
  const vis = visibles(), q = qActual(), i = vis.findIndex(x => x.id === cur);
  let body = '';
  if (q.tipo === 'campos') body = camposHTML(q.campos, q.grid) + payHTML(q.pay);
  else if (q.tipo === 'choice') body = chipsHTML(q.ops, getP(q.p), q.p);
  else if (q.tipo === 'sino') body = chipsHTML(SINO, getP(q.p + '.si'), q.p + '.si', 'sino') + (si(getP(q.p)) ? `<div class="sub">${camposHTML(q.campos, q.grid)}${payHTML(q.pay)}</div>` : '');
  else if (q.tipo === 'tarjetas') body = tarjetasHTML();
  else if (q.tipo === 'importar') body = IMPORT.html();
  else if (q.tipo === 'revision') body = revisionHTML();
  const card = $('qcard');
  card.innerHTML = `<span class="qtag">${BLOQUES[q.b][0]} ${BLOQUES[q.b][1]} · ${i + 1} de ${vis.length}</span>
    <div class="qic">${q.ic}</div><h2>${q.t}</h2><p class="qh">${q.h || ''}</p>${body}
    <div class="err" id="err" role="alert"></div>
    ${q.por ? `<details class="por"><summary>¿Por qué preguntamos esto?</summary><p>${q.por}</p></details>` : ''}`;
  if (anim && !(window.FX && FX.movOn())) { card.style.animation = 'none'; void card.offsetWidth; card.style.animation = ''; }
  if (window.FX) FX.bloque(q.b);
  $('prev').style.visibility = i === 0 ? 'hidden' : 'visible';
  const ultima = q.id === 'rev';
  $('next').textContent = ultima ? 'Ver mi diagnóstico ✔' : 'Continuar →';
  $('skip').style.visibility = (q.tipo === 'revision' || q.req) ? 'hidden' : 'visible';
  $('bloques').innerHTML = BLOQUES.map((b, j) => `<button class="pill ${j === q.b ? 'on' : j < q.b ? 'done' : ''}" aria-current="${j === q.b ? 'step' : 'false'}" data-b="${j}">${b[0]} ${b[1]}</button>`).join('');
  $('bloques').querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  if (!privado()) try { localStorage.setItem(PASO_KEY, cur); } catch (e) { }
  $('barFill').style.width = (i / (vis.length - 1) * 100) + '%';
  plantar(i / (vis.length - 1), anim);
  updLive();
  const f = card.querySelector('input'); if (foco && f && !matchMedia('(pointer:coarse)').matches) f.focus();
}

const MAXD = 100000000;
function limiteCampo(k, pre) {
  if (/(^|\.)dia$/.test(k)) return [1, 31];
  if (/(^|\.)dias$/.test(k)) return [0, 7];
  if (/tasa$/.test(k) || pre === '%') return [0, 200];
  if (/anios$/.test(k)) return [0, 50];
  if (/meses$/.test(k)) return [0, 480];
  if (/(^|\.)veces$/.test(k)) return [0, 100];
  if (/despensa\.viajes$/.test(k)) return [0, 21];
  return [0, MAXD];
}
function validarLimites() {
  const card = $('qcard'); card.querySelectorAll('.malo').forEach(e => e.classList.remove('malo'));
  for (const el of card.querySelectorAll('input[type=number]')) {
    if (el.value === '') continue;
    const x = parseFloat(el.value), k = el.dataset.p || (el.dataset.t || '').split('.')[1] || '';
    const etq = (el.closest('.fld')?.querySelector('label')?.firstChild?.textContent || 'Este campo').trim();
    const pre = el.previousElementSibling?.textContent?.trim();
    const [lo, hi] = limiteCampo(k, pre);
    if (!isFinite(x) || x < 0) return { el, msg: `${etq}: no uses valores negativos ni texto.` };
    if (/(^|\.)dia$/.test(k) && (x < 1 || x > 31)) return { el, msg: `${etq}: escribe un día entre 1 y 31.` };
    if (x > hi) return { el, msg: `${etq}: el máximo razonable es ${hi.toLocaleString('es-MX')}. Revisa que no sobren ceros.` };
  }
  return null;
}
function validar() {
  const q = qActual(); let msg = '';
  const lim = validarLimites(); if (lim) { lim.el.classList.add('malo'); lim.el.focus(); msg = lim.msg; }
  if (!msg && q.tipo === 'choice' && q.req && !getP(q.p)) msg = 'Elige una opción para continuar.';
  if (!msg && q.tipo === 'campos' && q.req && q.req.some(p => !n(getP(p)))) msg = 'Escribe un monto mayor a cero para continuar.';
  if (!msg && q.tipo === 'sino' && !getP(q.p + '.si')) msg = 'Responde Sí o No para continuar.';
  if (!msg && q.tipo === 'tarjetas' && !S.tarjetas.si) msg = 'Responde Sí o No para continuar.';
  if (!msg && q.tipo === 'tarjetas' && S.tarjetas.si === 'si' && !S.tarjetas.lista.length) msg = 'Agrega al menos una tarjeta o responde “No”.';
  if (!msg && q.tipo === 'sino' && si(getP(q.p))) {
    const falta = q.campos.find(f => !f.opt && f.t === 'number' && f.pre !== '' && !n(getP(f.p)) && /monto|saldo|pago|costo|gasto/i.test(f.p));
    if (falta) msg = `Falta: ${falta.l}. Si no aplica, responde “No”.`;
  }
  if (msg) { $('err').textContent = msg; const c = $('qcard'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); return false; }
  return true;
}
function next() {
  if (!validar()) return;
  const vis = visibles(), i = vis.findIndex(x => x.id === cur);
  if (window.FX) FX.confirmar($('next'));
  if (cur === 'rev') return showResults(true);
  const ir = () => { cur = vis[i + 1].id; renderQ(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  if (window.FX) FX.transicion(1, ir); else ir();
}
function prev() { const vis = visibles(), i = vis.findIndex(x => x.id === cur); if (i > 0) { const ir = () => { cur = vis[i - 1].id; renderQ(); }; if (window.FX) FX.transicion(-1, ir); else ir(); } }
function irBloque(b) { const q = visibles().find(x => x.b === b); if (q) { const dir = b >= qActual().b ? 1 : -1; const ir = () => { cur = q.id; mostrarCuestionario(); }; if (window.FX) FX.transicion(dir, ir); else ir(); } }
function mostrarCuestionario() { $('rview').classList.add('hidden'); $('qview').classList.remove('hidden'); renderQ(); window.scrollTo({ top: 0 }); }

/* ================= Cálculo ================= */
function calc() {
  const ing = n(S.ingreso.mensual);
  const renta = si(S.renta) ? n(S.renta.monto) : 0;
  const hip = si(S.hipoteca) ? n(S.hipoteca.pago) : 0;
  const autoP = si(S.auto) ? n(S.auto.pago) : 0, autoS = si(S.auto) ? n(S.auto.seguro) : 0;
  const lista = S.tarjetas.si === 'si' ? S.tarjetas.lista : [];
  const serv = Object.entries(S.servicios).reduce((a, [k, v]) => a + n(v) / perDiv(S.servicios_per?.[k]), 0);
  const h = S.hormiga;
  const horm = {
    'Comida fuera o a domicilio': si(h.comida) ? n(h.comida.veces) * n(h.comida.costo) * W : 0,
    'Café, snacks y antojos': si(h.cafe) ? n(h.cafe.veces) * n(h.cafe.costo) * W : 0,
    'Compras impulsivas o en línea': si(h.impulso) ? n(h.impulso.monto) * W : 0,
    'Suscripciones y apps': si(h.subs) ? n(h.subs.monto) : 0,
    'Otros gastos no necesarios': n(S.semanal.otros) * W
  };
  const hormTotal = Object.values(horm).reduce((a, b) => a + b, 0);
  const trab = S.trabajo.medio === 'nada' ? 0 : n(S.trabajo.costoDia) * n(S.trabajo.dias) * W;
  const viajes = si(S.viajes) ? n(S.viajes.veces) * n(S.viajes.gasto) / 12 : 0;
  // --- Método de pago: separar consumo con tarjeta de la deuda real (evita contar dos veces) ---
  const amts = { super: n(S.semanal.super) * W, meds: n(S.semanal.meds) * W, servicios: serv, comida: horm['Comida fuera o a domicilio'], cafe: horm['Café, snacks y antojos'], impulso: horm['Compras impulsivas o en línea'], subs: horm['Suscripciones y apps'], otros: horm['Otros gastos no necesarios'], trans_trab: trab, trans_desp: n(S.despensa.costoViaje) * n(S.despensa.viajes) * W, viajes };
  let tdcU = 0, msi = 0, efd = 0;
  PK.forEach(k => {
    const a = amts[k] || 0, p = S.pago[k] || {};
    if (p.m === 'tdc' || p.m === 'msi') { const sh = (n(p.pct) || 100) / 100; if (p.m === 'msi') msi += a * sh; else tdcU += a * sh; efd += a * (1 - sh); } else efd += a;
  });
  const Ctdc = tdcU + msi;
  let Pprov = 0, Dest = 0;
  lista.forEach(t => { if (n(t.pago)) Pprov += n(t.pago); else Dest += n(t.saldo) * 0.05; });
  const tarj = Math.max(0, Pprov - Ctdc) + Dest;          // deuda real: lo que pagas MENOS las compras del mes ya contadas
  const crece = Pprov > 0 ? Math.max(0, Ctdc - Pprov) : 0; // compras con tarjeta que no alcanzas a pagar
  const sinTarjetas = Ctdc > 0 && !lista.length;
  const otrasP = si(S.otras) ? n(S.otras.pago) : 0;
  const sinPago = lista.filter(t => n(t.saldo) && !n(t.pago)).map(t => t.alias || 'Tarjeta');
  const c = {
    'Vivienda (renta o hipoteca)': renta + hip,
    'Auto (crédito y seguro)': autoP + autoS,
    'Otros créditos (pagos)': otrasP,
    'Deuda de tarjetas (pagos)': tarj,
    'Servicios del hogar': serv,
    'Supermercado': n(S.semanal.super) * W,
    'Medicamentos': n(S.semanal.meds) * W,
    'Transporte al trabajo': trab,
    'Transporte para despensa': n(S.despensa.costoViaje) * n(S.despensa.viajes) * W,
    'Gastos no necesarios': hormTotal,
    'Viajes y salidas': viajes
  };
  const total = Object.values(c).reduce((a, b) => a + b, 0);
  const nec = c['Vivienda (renta o hipoteca)'] + autoS + serv + c['Supermercado'] + c['Medicamentos'] + trab + c['Transporte para despensa'];
  const deseos = hormTotal + viajes;
  const deuda = tarj + autoP + otrasP;
  return { ing, renta, hip, autoP, autoS, tarj, serv, horm, hormTotal, trab, viajes, c, total, nec, deseos, deuda, lista, otrasP, sinPago, amts, tdcU, msi, efd, Ctdc, Pprov, crece, sinTarjetas };
}
function updLive() {
  const k = calc(), r = k.ing - k.total;
  $('live').innerHTML = `<div><small>Ingreso mensual</small><b>${mxn(k.ing)}</b></div><div><small>Gastos detectados</small><b>${mxn(k.total)}</b></div>
    <div><small>Te quedarían</small><b style="color:${r < 0 ? 'var(--bad)' : 'var(--ok)'}">${mxn(r)}</b></div>`;
}

/* ================= Análisis ================= */
function analizar() {
  const k = calc(), ing = k.ing, base = ing || k.total || 1;
  const ahorro = ing - k.total;
  const saldoTarj = k.lista.reduce((a, t) => a + n(t.saldo), 0);
  const saldoHip = si(S.hipoteca) ? n(S.hipoteca.saldo) : 0, saldoAuto = si(S.auto) ? n(S.auto.saldo) : 0;
  const saldoOtras = si(S.otras) ? n(S.otras.saldo) : 0;
  const saldoTotal = saldoTarj + saldoHip + saldoAuto + saldoOtras;
  const dti = (k.tarj + k.hip + k.autoP + k.otrasP) / base;
  const viv = (k.renta + k.hip) / base;
  const r = {
    ...k, ahorro, saldoTarj, saldoHip, saldoAuto, saldoOtras, saldoTotal, dti, viv,
    ord: Object.entries(k.c).sort((a, b) => b[1] - a[1]),
    pNec: k.nec / base, pDes: k.deseos / base, pDeu: k.deuda / base, pAho: ahorro / base,
    fondoMeta: k.total * 3, fondoIdeal: k.total * 6,
    mesesFondo: ahorro > 0 ? (k.total * 3) / ahorro : null
  };
  // ahorros actuales, ahorro declarado y brecha
  r.ahorros = si(S.ahorros) ? n(S.ahorros.monto) : 0;
  r.mesesCub = S.ahorros.si && k.total > 0 ? r.ahorros / k.total : null;
  const dv = String(S.verif.sobra ?? '').trim();
  r.declarado = dv !== '' && isFinite(parseFloat(dv)) && parseFloat(dv) >= 0 ? parseFloat(dv) : null;
  r.brecha = r.declarado !== null ? ahorro - r.declarado : null;
  r.ahorroBase = r.declarado !== null ? Math.min(ahorro, r.declarado) : ahorro;
  r.faltaFondo = Math.max(0, r.fondoMeta - r.ahorros);
  r.mesesFondo = r.faltaFondo <= 0 ? 0 : r.ahorroBase > 0 ? r.faltaFondo / r.ahorroBase : null;
  r.intMes = k.lista.reduce((a, t) => a + (n(t.tasa) ? n(t.saldo) * n(t.tasa) / 1200 : 0), 0);
  // intereses restantes (estimación simple pago × plazo − saldo)
  r.intHip = si(S.hipoteca) && n(S.hipoteca.anios) && k.hip ? Math.max(0, k.hip * n(S.hipoteca.anios) * 12 - saldoHip) : null;
  r.intAuto = si(S.auto) && n(S.auto.meses) && k.autoP ? Math.max(0, k.autoP * n(S.auto.meses) - saldoAuto) : null;

  let s = 100; const d = [];
  const add = (cond, pts, nivel, txt) => { if (cond) { s -= pts; d.push({ nivel, txt }); } };
  if (!ing) { r.score = 0; r.nivel = ['Sin datos', 't-bad']; r.diag = [{ nivel: 'bad', txt: 'No capturaste ingresos: no se puede evaluar tu salud financiera.' }]; r.sug = sugerencias(r); return r; }
  const llenos = Object.entries(k.c).filter(([nm, v]) => v > 0 && nm !== 'Deuda de tarjetas (pagos)' && nm !== 'Otros créditos (pagos)').length;
  if (k.total <= 0 || llenos < 3) {
    r.incompleto = true; r.score = 0; r.nivel = ['Análisis incompleto', 't-warn'];
    r.diag = [{ nivel: 'warn', txt: `Solo capturaste ${llenos} categoría(s) de gasto, y con tan pocos datos el puntaje no es confiable. Completa al menos vivienda, súper y servicios (o importa un estado de cuenta) para obtener tu diagnóstico.` }];
    r.sug = sugerencias(r); return r;
  }
  add(r.pAho < 0, 35, 'bad', `Gastas más de lo que ganas: déficit de ${mxn(-ahorro)} al mes. Se financia con deuda o ahorro previo.`);
  if (r.pAho >= 0 && r.pAho < 0.10) add(true, 15, 'warn', `Tu ahorro es ${pct(r.pAho)} del ingreso; el mínimo sano es 10% y lo ideal 20%.`);
  if (r.pAho >= 0.10 && r.pAho < 0.20) add(true, 5, 'warn', `Ahorras ${pct(r.pAho)} del ingreso: vas bien; acércate al 20%.`);
  if (r.pAho >= 0.20) d.push({ nivel: 'ok', txt: `Ahorras ${pct(r.pAho)} del ingreso (≥20%). ¡Excelente hábito!` });
  if (k.tarj + k.hip + k.autoP + k.otrasP > 0) {
    add(dti > 0.43, 25, 'bad', `Tus pagos de deuda (tarjetas, hipoteca, auto y otros créditos) son ${pct(dti)} del ingreso. Más de 43% se considera de alto riesgo.`);
    if (dti > 0.36 && dti <= 0.43) add(true, 15, 'warn', `Tus pagos de deuda son ${pct(dti)} del ingreso. Lo sano es no pasar de 36%.`);
    if (dti > 0.20 && dti <= 0.36) add(true, 5, 'warn', `Tus pagos de deuda son ${pct(dti)} del ingreso: manejable, pero conviene bajarlo.`);
    if (dti <= 0.20) d.push({ nivel: 'ok', txt: `Tus pagos de deuda son ${pct(dti)} del ingreso: nivel saludable.` });
  }
  add(viv > 0.35, 10, 'bad', `Tu vivienda (renta o hipoteca) pesa ${pct(viv)} del ingreso; lo recomendable es ≤30%.`);
  if (viv > 0.30 && viv <= 0.35) add(true, 5, 'warn', `Tu vivienda pesa ${pct(viv)} del ingreso: está en el límite recomendado (30%).`);
  add(k.autoP / base > 0.15, 5, 'warn', `La mensualidad de tu auto es ${pct(k.autoP / base)} del ingreso; conviene que el auto completo (pago, seguro, gasolina) no pase de ~20%.`);
  add(k.deseos / base > 0.30, 10, 'warn', `Tus gustos (gastos no necesarios + viajes) son ${pct(r.pDes)} del ingreso; la guía 50/30/20 sugiere máx. 30%.`);
  add(k.hormTotal / base > 0.10, 5, 'warn', `Tus gastos hormiga suman ${mxn(k.hormTotal)} al mes (${mxn(k.hormTotal * 12)} al año), ${pct(k.hormTotal / base)} de tu ingreso.`);
  add(r.pNec > 0.55, 5, 'warn', `Tus necesidades (vivienda, servicios, súper, medicinas, transporte) son ${pct(r.pNec)}; la guía es ≈50%.`);
  add(saldoTarj + saldoAuto + saldoOtras > ing * 6, 10, 'bad', `Tus deudas de tarjetas, auto y otros créditos (${mxn(saldoTarj + saldoAuto + saldoOtras)}) superan 6 meses de ingreso.`);
  add(k.crece > 0, 10, 'bad', `Estás financiando ${mxn(k.crece)} al mes con tarjeta: compras ${mxn(k.Ctdc)} con ella pero pagas ${mxn(k.Pprov)}. Tu deuda crece.`);
  add(k.msi / base > 0.15, 5, 'warn', `Compras a meses sin intereses por ${mxn(k.msi)} al mes (${pct(k.msi / base)} de tu ingreso): comprometen tus próximos meses.`);
  if (k.Ctdc > 0 && k.Pprov >= k.Ctdc) d.push({ nivel: 'ok', txt: `Tu pago a tarjetas (${mxn(k.Pprov)}) cubre lo que compras con ellas (${mxn(k.Ctdc)}): no estás aumentando tu deuda.` });
  if (r.mesesCub !== null) {
    const m = r.mesesCub, mm = m.toFixed(1);
    add(m < 1, 8, 'bad', `Tus ahorros (${mxn(r.ahorros)}) cubren menos de 1 mes de gastos. Un imprevisto te obligaría a endeudarte.`);
    if (m >= 1 && m < 3) add(true, 4, 'warn', `Tus ahorros cubren ${mm} meses de gastos; la meta mínima son 3 y lo ideal 6.`);
    if (m >= 3 && m < 6) d.push({ nivel: 'ok', txt: `Tus ahorros cubren ${mm} meses de gastos: ya superas el mínimo de 3 meses.` });
    if (m >= 6) d.push({ nivel: 'ok', txt: `Tus ahorros cubren ${mm} meses de gastos: colchón sólido (≥6 meses).` });
  }
  if (r.brecha !== null) {
    const tol = Math.max(1000, ing * 0.05);
    if (r.brecha > tol) add(true, 5, 'warn', `Según tus gastos te sobrarían ${mxn(ahorro)} al mes, pero dices que solo te quedan ${mxn(r.declarado)}. Probablemente hay ~${mxn(r.brecha)} al mes de gastos sin registrar: importa un estado de cuenta o revisa tus respuestas.`);
    else if (r.brecha < -tol) d.push({ nivel: 'warn', txt: `Dices que te quedan ${mxn(r.declarado)} al mes, más de lo que calculamos (${mxn(ahorro)}): quizá sobreestimaste algún gasto o tienes ingresos extra no registrados.` });
    else d.push({ nivel: 'ok', txt: 'Lo que calculamos coincide con lo que dices que te queda: buena señal de que no falta ningún gasto importante.' });
  }
  if (k.sinPago.length) d.push({ nivel: 'warn', txt: `No indicaste cuánto pagas a ${k.sinPago.join(', ')}: estimamos 5% del saldo. Si pagas menos que los intereses, la deuda nunca baja.` });
  if (r.intMes > 0) d.push({ nivel: 'warn', txt: `Tus tarjetas generan ~${mxn(r.intMes)} al mes solo en intereses (${mxn(r.intMes * 12)} al año). Mira el simulador para ver cómo bajarlo.` });
  if (k.sinTarjetas) d.push({ nivel: 'warn', txt: 'Marcaste compras con tarjeta de crédito pero no registraste tarjetas: la deuda puede estar subestimada.' });
  r.score = Math.max(0, Math.min(100, Math.round(s)));
  r.nivel = r.score >= 75 ? ['Saludable', 't-ok'] : r.score >= 50 ? ['Regular: hay áreas de mejora', 't-warn'] : ['Requiere atención', 't-bad'];
  r.diag = d; r.sug = sugerencias(r);
  return r;
}

function sugerencias(r) {
  const out = [], P = (p, t) => out.push({ prioridad: p, texto: t });
  if (!r.ing) return [{ prioridad: 'Alta', texto: 'Captura tu ingreso mensual para generar sugerencias.' }];
  if (r.ahorro < 0) P('Alta', `Cierra primero el déficit de ${mxn(-r.ahorro)}/mes: recorta gastos no necesarios y viajes antes de tocar necesidades.`);
  // hormiga
  const hm = Object.entries(r.horm).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  if (r.hormTotal > 0) P(r.hormTotal / r.ing > 0.08 ? 'Alta' : 'Media', `Gastos hormiga: ${mxn(r.hormTotal)}/mes (${mxn(r.hormTotal * 12)} al año). El mayor es “${hm[0][0]}” con ${mxn(hm[0][1])}/mes. Recortar 30% libera ${mxn(r.hormTotal * 0.3)}/mes (${mxn(r.hormTotal * 0.3 * 12)} al año).`);
  if (r.horm['Comida fuera o a domicilio'] > 0) P('Media', `Comida fuera: cocina por lotes el fin de semana y deja la comida a domicilio para ocasiones especiales (el costo por servicio suele duplicar el de cocinar). Meta: bajar a la mitad = ${mxn(r.horm['Comida fuera o a domicilio'] / 2)}/mes.`);
  if (r.horm['Suscripciones y apps'] > 0) P('Media', `Suscripciones: ${mxn(r.horm['Suscripciones y apps'])}/mes. Haz una lista, cancela las que no usaste el último mes y comparte planes familiares.`);
  if (r.horm['Compras impulsivas o en línea'] > 0) P('Media', 'Compras impulsivas: espera 48 horas antes de comprar, quita tu tarjeta guardada en las apps y usa listas de deseos.');
  // créditos
  if (si(S.hipoteca) && r.hip > 0) {
    P(r.viv > 0.35 ? 'Alta' : 'Media', `Hipoteca: pagas ${mxn(r.hip)}/mes (${pct(r.hip / r.ing)} del ingreso) y debes ${mxn(r.saldoHip)}.` + (r.intHip ? ` Con tu plan actual, de aquí al final pagarías unos ${mxn(r.intHip)} extra sobre el saldo (estimación simple).` : '') + ' Los abonos extra a capital reducen plazo e intereses: confirma con tu institución que se apliquen a capital y no a mensualidades futuras.');
    if (n(S.hipoteca.tasa)) P('Baja', `Tu tasa hipotecaria es ${S.hipoteca.tasa}%. Si hoy te ofrecen una tasa claramente menor, cotiza cambiar de institución o reestructurar, considerando los costos de la operación.`);
  }
  if (si(S.auto) && r.autoP > 0) {
    P(r.autoP / r.ing > 0.15 ? 'Alta' : 'Media', `Auto: mensualidad ${mxn(r.autoP)} + seguro/mantenimiento ${mxn(r.autoS)} = ${mxn(r.autoP + r.autoS)}/mes, y aún debes ${mxn(r.saldoAuto)}.` + (r.intAuto ? ` Estimas pagar ~${mxn(r.intAuto)} en intereses restantes.` : '') + ' Evita refinanciarlo o cambiarlo por uno más caro; cotiza tu seguro cada año.');
    if (n(S.auto.meses) && n(S.auto.meses) <= 12) P('Baja', `Te faltan ${S.auto.meses} meses para liquidar tu auto: al terminar liberarás ${mxn(r.autoP)}/mes. Destina ese dinero directo a ahorro desde ahora.`);
  }
  if (r.saldoTarj > 0) {
    const t = [...r.lista].filter(t => n(t.saldo)).sort((a, b) => n(b.tasa) - n(a.tasa) || n(a.saldo) - n(b.saldo));
    const hayTasa = r.lista.some(t => n(t.tasa));
    P('Alta', `Tarjetas: deuda ${mxn(r.saldoTarj)}. Método ${hayTasa ? 'avalancha: liquida primero “' + (t[0].alias || 'la de mayor tasa') + '” (tasa más alta)' : 'bola de nieve: liquida primero la de menor saldo “' + (t[0].alias || 'la menor') + '”'} y paga el mínimo en las demás. ${hayTasa ? '' : 'Captura la tasa de cada tarjeta para afinar este consejo. '}`);
    P('Alta', 'Paga siempre el total para no generar intereses. Una deuda de tarjeta casi siempre cuesta más de lo que rinde cualquier inversión: págala antes de invertir.');
    const fechas = r.lista.filter(t => n(t.dia)).map(t => `${t.alias || 'Tarjeta'} (día ${t.dia})`).join(', ');
    if (fechas) P('Media', `Calendario de pagos: ${fechas}. Programa el pago 2-3 días antes y alinéalo con tu día de cobro (${S.ingreso.periodo || 'tu periodo de pago'}) para evitar recargos.`);
  }
  if (r.dti > 0.36) P('Alta', 'Tu carga de deuda es alta: evita nuevos créditos y compras a meses sin intereses. Si no alcanza, pide reestructurar o consolidar con una tasa menor.');
  if (r.serv > 0) P('Baja', `Servicios: ${mxn(r.serv)}/mes. Revisa tu plan de celular e internet (renegociar suele bajarlo), y apaga o desconecta aparatos para reducir luz.`);
  if (r.c['Supermercado'] > 0) P('Media', `Súper: ${mxn(r.c['Supermercado'])}/mes. Planea menú semanal con lista, compara precio por unidad y evita ir con hambre. Meta realista −10% = ${mxn(r.c['Supermercado'] * 0.1)}/mes.`);
  if (r.c['Medicamentos'] > 0) P('Baja', 'Medicinas: pregunta por genéricos o similares y compara farmacias.');
  const tr = r.trab + r.c['Transporte para despensa'];
  if (tr > 0) P(tr / r.ing > 0.10 ? 'Media' : 'Baja', `Transporte: ${mxn(tr)}/mes. Agrupa viajes de despensa, considera compra en línea con envío gratis o compartir ruta.`);
  if (r.viajes > 0) P(r.pDes > 0.30 ? 'Media' : 'Baja', `Viajes: ${mxn(r.viajes)}/mes. Crea una “bolsa de viajes” con aporte mensual automático para pagar en efectivo y no endeudarte.`);
  P('Alta', `Fondo de emergencia: meta de 3 meses de gastos = ${mxn(r.fondoMeta)} (ideal 6 meses = ${mxn(r.fondoIdeal)}).${r.ahorros > 0 ? ` Ya tienes ${mxn(r.ahorros)}${r.faltaFondo > 0 ? ` y te faltan ${mxn(r.faltaFondo)}` : ': ¡meta mínima cumplida!'}.` : ''}${r.mesesFondo ? ` Con tu ahorro mensual lo alcanzas en ~${Math.ceil(r.mesesFondo)} meses.` : ''}`);
  P('Media', 'Automatiza: transfiere tu ahorro el mismo día que cobras (“págate primero”), no al final del mes.');
  return out;
}

/* ================= Resultados ================= */
const COLORS = ['#3b5bdb', '#7c93e8', '#2b8a6e', '#c77700', '#d64545', '#8a6fd1', '#5f6675', '#a9b4c7', '#e0a458', '#3f8fb5'];
function showResults(auto) {
  R = analizar();
  updLive();
  if (window.FX) FX.nivel(R.incompleto ? null : R.score);
  $('qview').classList.add('hidden'); $('rview').classList.remove('hidden');
  if (window.FX) FX.revelar();
  $('bloques').innerHTML = BLOQUES.map((b, j) => `<button class="pill done" data-b="${j}">${b[0]} ${b[1]}</button>`).join('');
  $('barFill').style.width = '100%';
  window.scrollTo({ top: 0, behavior: 'smooth' });
  $('ringFill').style.strokeDashoffset = 402 - 402 * R.score / 100;
  if (R.incompleto) { $('scoreTxt').textContent = '—'; $('ringFill').style.strokeDashoffset = 402; } else { contar($('scoreTxt'), 0, R.score); confeti(); }
  const t = $('nivel'); t.textContent = R.nivel[0]; t.className = 'tag ' + R.nivel[1];
  $('heroTxt').textContent = R.ing ? `Gastas ${mxn(R.total)} de ${mxn(R.ing)} al mes. ${R.ahorro >= 0 ? 'Te quedan ' + mxn(R.ahorro) + ' para ahorrar.' : 'Te faltan ' + mxn(-R.ahorro) + ' cada mes.'}` : 'Captura tu ingreso para obtener tu diagnóstico.';
  $('kpis').innerHTML = [
    ['Ingreso mensual', mxn(R.ing)], ['Gasto mensual', mxn(R.total)],
    ['Ahorro posible', `<span style="color:${R.ahorro < 0 ? 'var(--bad)' : 'var(--ok)'}">${mxn(R.ahorro)}</span>`],
    ['Deuda total', mxn(R.saldoTotal)], ['Deuda / ingreso', pct(R.dti)], ['Fondo emergencia (3 m)', mxn(R.fondoMeta)],
    ...(R.mesesCub !== null ? [['Tus ahorros', `${mxn(R.ahorros)} <small style="font-weight:500">· ${R.mesesCub.toFixed(1)} meses</small>`]] : []),
    ...(R.declarado !== null ? [['Te queda (tú dices)', mxn(R.declarado)]] : [])
  ].map(([a, b]) => `<div class="kpi"><span>${a}</span><b>${b}</b></div>`).join('');
  $('diag').innerHTML = R.diag.map(x => `<li class="${x.nivel}">${esc(x.txt)}</li>`).join('');
  const top = R.ord[0];
  $('mayor').innerHTML = top && top[1] > 0 ? `El grupo que más pesa es <b>${top[0]}</b>: ${mxn(top[1])}/mes (${pct(top[1] / (R.ing || R.total))} de tu ingreso).` : 'Captura gastos para ver las gráficas.';
  const ord = R.ord.filter(x => x[1] > 0), labels = ord.map(x => x[0]), data = ord.map(x => Math.round(x[1]));
  const tx = getComputedStyle(document.body).color, gr = getComputedStyle(document.documentElement).getPropertyValue('--line');
  Chart.defaults.color = tx; Chart.defaults.borderColor = gr; Chart.defaults.font.family = 'Segoe UI, system-ui, sans-serif';
  draw('pie', { type: 'pie', data: { labels, datasets: [{ data, backgroundColor: COLORS, borderWidth: 0 }] }, options: { maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 12 } }, title: { display: true, text: 'Distribución del gasto mensual' }, tooltip: { callbacks: { label: c => `${c.label}: ${mxn(c.parsed)}` } } } } });
  draw('bar', { type: 'bar', data: { labels, datasets: [{ label: 'MXN / mes', data, backgroundColor: COLORS, borderRadius: 6 }] }, options: { maintainAspectRatio: false, indexAxis: 'y', plugins: { legend: { display: false }, title: { display: true, text: 'Gasto mensual por grupo' } }, scales: { y: { ticks: { font: { size: 10 } } } } } });
  draw('regla', { type: 'bar', data: { labels: ['Necesidades', 'Gustos', 'Ahorro + deudas'], datasets: [{ label: 'Tu situación %', data: [R.pNec, R.pDes, R.pDeu + Math.max(R.pAho, 0)].map(x => +(x * 100).toFixed(1)), backgroundColor: '#3b5bdb', borderRadius: 6 }, { label: 'Ideal %', data: [50, 30, 20], backgroundColor: '#c9cfdb', borderRadius: 6 }] }, options: { maintainAspectRatio: false } });
  creditosHTML(); hormigaHTML();
  pintarResumen(); escInit(); histPintar(); pintarPriv();
  $('sug').innerHTML = R.sug.map(s => `<li class="${s.prioridad.toLowerCase()}"><b>${s.prioridad}:</b> ${esc(s.texto)}</li>`).join('');
  SL = construirSlides(R);
  $('planTop').innerHTML = (R.pasos || []).map((p, i) => `<span><b>${i + 1}</b>${esc(p)}</span>`).join('');
  $('invMonto').value = Math.max(0, Math.round(R.ahorro));
  $('begMonto').value = Math.round(R.fondoMeta / 1000) * 1000 || 10000;
  renderBeg(); renderInversion(); cargarTasas();
  if (R.incompleto) $('heroTxt').textContent = 'Faltan datos de gastos para calcular tu puntaje. Pulsa “Editar mis respuestas” y completa más categorías.';
  if (auto === true && !R.incompleto) setTimeout(abrirHistoria, 450);   // la historia se muestra sola tras el diagnóstico
}

/* ================= Fase para principiantes ================= */
let begF = 'todas';
const BDG = { 'Fintech / SOFIPO': 'bd-f', 'Banco digital': 'bd-d', 'Banco tradicional': 'bd-t' };
function renderBeg() {
  const monto = n($('begMonto').value);
  const filtra = i => begF === 'todas' || (begF === 'fintech' && i.tipo !== 'Banco tradicional') || (begF === 'banco' && i.tipo === 'Banco tradicional');
  const ord = (a, b) => (b.tasa ?? -1) - (a.tasa ?? -1);
  const tabla = (modal, titulo, desc) => {
    const L = INST.filter(i => i.modal === modal && filtra(i)).sort(ord);
    if (!L.length) return '';
    return `<div class="sect">${titulo}<small>${desc}</small></div><div style="overflow-x:auto"><table><thead><tr><th>Institución</th><th class="r">Tasa anual*</th><th>Plazo y tope</th><th>Condiciones</th><th>Protección</th><th class="r">Ganarías al año**</th></tr></thead><tbody>` +
      L.map(i => {
        const base = i.tope ? Math.min(monto, i.tope) : monto;
        return `<tr><td><b>${esc(i.n)}</b><br><span class="xs">${esc(i.p)}</span><br><span class="bdg ${BDG[i.tipo]}">${i.tipo}</span></td>
        <td class="r">${i.tasa != null ? `<span class="tasa">${i.tasa}%</span>` : '<span class="xs">No confirmada</span>'}</td>
        <td>${esc(i.plazo)}${i.tope ? `<br><span class="xs">Hasta ${mxn(i.tope)}</span>` : ''}</td>
        <td class="xs">${esc(i.cond)}</td><td class="xs">${esc(i.prot)}</td>
        <td class="r">${i.tasa != null && monto ? mxn(i.tasa / 100 * base) : '—'}</td></tr>`;
      }).join('') + '</tbody></table></div>';
  };
  $('begTablas').innerHTML = tabla('diario', '🟢 Retiro diario', 'Puedes sacar tu dinero cuando quieras · ideal para tu fondo de emergencia') +
    tabla('plazo', '🔒 Plazo fijo', 'Tu dinero queda bloqueado un tiempo · ordenadas de mayor a menor rendimiento');
  $('begAviso').innerHTML = `⚠ <b>Tasas anunciadas el ${INST_FECHA}</b> según comparativas de terceros que no siempre coinciden. Son promociones que cambian seguido: <b>confirma tasa, tope y condiciones en la app o sitio oficial</b> antes de depositar. *Tasa bruta anual, antes de impuestos. **Estimación simple sobre el monto que entra en el tope, sin impuestos ni inflación. No es asesoría financiera.`;
  $('begFuentes').innerHTML = INST_FUENTES.map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('');
  document.querySelectorAll('#begFiltro button').forEach(b => b.classList.toggle('on', b.dataset.bf === begF));
}
const cfgs = {};
function draw(id, cfg) { charts[id]?.destroy(); cfgs[id] = cfg; charts[id] = new Chart($(id), cfg); }
/* ---- Modo día / noche / automático ---- */
const TEMA_KEY = 'saludFinanciera.tema', TEMAS = [['auto', '🖥️ Auto'], ['light', '☀️ Día'], ['dark', '🌙 Noche']];
const temaGuardado = () => { try { const t = localStorage.getItem(TEMA_KEY); return t === 'light' || t === 'dark' ? t : 'auto'; } catch (e) { return 'auto'; } };
const esOscuro = () => { const t = temaGuardado(); return t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches); };
function aplicarTema(t) {
  const h = document.documentElement;
  if (t === 'light' || t === 'dark') h.setAttribute('data-tema', t); else h.removeAttribute('data-tema');
  const b = $('tema'); if (b) { b.textContent = TEMAS.find(x => x[0] === t)[1]; b.title = esOscuro() ? 'Ahora: modo noche' : 'Ahora: modo día'; }
  if (window.Chart) {
    Chart.defaults.color = getComputedStyle(document.body).color; Chart.defaults.borderColor = getComputedStyle(h).getPropertyValue('--line');
    Object.keys(cfgs).forEach(id => { if ($(id) && charts[id]) { charts[id].destroy(); charts[id] = new Chart($(id), cfgs[id]); } });
  }
}
function ciclarTema() {
  const t = TEMAS[(TEMAS.findIndex(x => x[0] === temaGuardado()) + 1) % TEMAS.length][0];
  try { t === 'auto' ? localStorage.removeItem(TEMA_KEY) : localStorage.setItem(TEMA_KEY, t); } catch (e) { }
  aplicarTema(t);
}

/* ================= Resumen inicial ================= */
function pintarResumen() {
  const c = $('cResumen');
  if (R.incompleto) { c.classList.add('hidden'); return; }
  c.classList.remove('hidden');
  const frase = R.ahorro < 0 ? `Gastas ${mxn(-R.ahorro)} más de lo que ganas cada mes.` : `Te sobran ${mxn(R.ahorro)} al mes (${pct(R.pAho)} de tu ingreso).`;
  const reto = R.ahorro < 0 ? 'cerrar el déficit mensual' : R.crece > 0 ? 'dejar de financiar compras con tarjeta' : R.dti > 0.36 ? 'bajar tu carga de deuda'
    : ((R.mesesCub !== null && R.mesesCub < 3) || (R.mesesCub === null && R.faltaFondo > 0)) ? 'construir tu fondo de emergencia' : 'mantener el rumbo y hacer crecer tu ahorro';
  const orden = [...R.sug.filter(s => s.prioridad === 'Alta'), ...R.sug.filter(s => s.prioridad === 'Media')].slice(0, 3);
  const corta = t => { let p = ''; for (const f of t.split(/(?<=\.)\s/)) { p += (p ? ' ' : '') + f; if (p.length >= 90) break; } return p.length > 190 ? p.slice(0, 187) + '…' : p; };
  c.innerHTML = `<h3>📌 Lo más importante</h3><p class="resumen-f">${esc(frase)} Tu prioridad ahora: <b>${reto}</b>.</p>
    <ol>${orden.map(s => `<li>${esc(corta(s.texto))}</li>`).join('')}</ol>
    <button class="link" id="verTodas">Ver todas las sugerencias</button>`;
}
document.addEventListener('click', e => { if (e.target.id === 'verTodas') $('cPlan').scrollIntoView({ behavior: 'smooth' }); });

/* ================= Escenarios ¿y si…? ================= */
function escenario(pH, pS, extra) {
  const bak = S; S = JSON.parse(JSON.stringify(bak));
  try {
    const h = S.hormiga, f = 1 - pH / 100;
    ['comida', 'cafe'].forEach(k => { if (si(h[k])) h[k].costo = n(h[k].costo) * f; });
    if (si(h.impulso)) h.impulso.monto = n(h.impulso.monto) * f;
    if (si(h.subs)) h.subs.monto = n(h.subs.monto) * f;
    S.semanal.otros = n(S.semanal.otros) * f; S.semanal.super = n(S.semanal.super) * (1 - pS / 100);
    S.ingreso.mensual = n(S.ingreso.mensual) + extra;
    return analizar();
  } finally { S = bak; }
}
function escInit() { $('escH').value = 30; $('escS').value = 0; $('escI').value = 0; pintarEsc(); }
function pintarEsc() {
  const pH = n($('escH').value), pS = n($('escS').value), ex = n($('escI').value);
  $('escHt').textContent = pH + '%'; $('escSt').textContent = pS + '%'; $('escIt').textContent = mxn(ex);
  const out = $('escOut');
  if (R.incompleto) { out.innerHTML = '<p class="qh">Completa más gastos para poder simular escenarios.</p>'; return; }
  const r2 = escenario(pH, pS, ex), mf = a => R.faltaFondo <= 0 ? 'Ya cumplida' : a > 0 ? Math.ceil(R.faltaFondo / a) + ' meses' : '—';
  const d = r2.ahorro - R.ahorro, ds = r2.score - R.score;
  out.innerHTML = [
    ['Ahorro posible al mes', `${mxn(R.ahorro)} → <span style="color:${r2.ahorro < 0 ? 'var(--bad)' : 'var(--ok)'}">${mxn(r2.ahorro)}</span>`],
    ['Ahorro extra en un año', mxn(d * 12)],
    ['Puntaje', `${R.score} → ${r2.score}${ds ? ` <small style="color:${ds > 0 ? 'var(--ok)' : 'var(--bad)'}">(${ds > 0 ? '+' : ''}${ds})</small>` : ''}`],
    ['Para tu fondo de emergencia', `${mf(R.ahorro)} → ${mf(r2.ahorro)}`]
  ].map(([a, b]) => `<div class="kpi"><span>${a}</span><b>${b}</b></div>`).join('');
  out.className = 'kpis';
}

/* ================= Seguimiento mensual ================= */
const leerHist = () => { try { const h = JSON.parse(localStorage.getItem(HIST_KEY) || '[]'); return Array.isArray(h) ? h.filter(x => x && /^\d{4}-\d{2}$/.test(x.mes)) : []; } catch (e) { return []; } };
const mesTxt = m => new Date(+m.slice(0, 4), +m.slice(5) - 1, 1).toLocaleDateString('es-MX', { month: 'short', year: 'numeric' });
function guardarMes() {
  const msg = $('histMsg');
  if (privado()) { msg.textContent = 'El modo privado está activo: no se guarda nada. Desactívalo para llevar tu seguimiento.'; return; }
  if (R.incompleto) { msg.textContent = 'Completa tu análisis antes de guardar el resumen del mes.'; return; }
  const d = new Date(), mes = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  const h = leerHist().filter(x => x.mes !== mes);
  h.push({ mes, score: R.score, ingreso: Math.round(R.ing), gasto: Math.round(R.total), ahorro: Math.round(R.ahorro), deuda: Math.round(R.saldoTotal), ahorros: Math.round(R.ahorros) });
  h.sort((a, b) => a.mes.localeCompare(b.mes));
  try { localStorage.setItem(HIST_KEY, JSON.stringify(h.slice(-60))); msg.textContent = `Guardado: ${mesTxt(mes)}.`; } catch (e) { msg.textContent = 'No pude guardar en este navegador.'; }
  histPintar(true);
}
function histPintar(keepMsg) {
  const h = leerHist(); if (!keepMsg) $('histMsg').textContent = '';
  if (!h.length) { $('histTabla').innerHTML = '<p class="qh">Aún no tienes resúmenes guardados. Guarda el de este mes para empezar tu historial.</p>'; $('histBox').classList.add('hidden'); charts.histChart?.destroy(); delete charts.histChart; delete cfgs.histChart; return; }
  const dlt = (a, b, mejorSube = true) => { if (b === undefined) return ''; const x = a - b; return x ? ` <small style="color:${(x > 0) === mejorSube ? 'var(--ok)' : 'var(--bad)'}">${x > 0 ? '▲' : '▼'}</small>` : ''; };
  $('histTabla').innerHTML = `<table><thead><tr><th>Mes</th><th class="r">Puntaje</th><th class="r">Ahorro posible</th><th class="r">Deuda total</th><th class="r">Ahorros</th><th></th></tr></thead><tbody>${h.map((x, i) => { const p = h[i - 1] || {}; return `<tr><td>${mesTxt(x.mes)}</td><td class="r">${x.score}${dlt(x.score, p.score)}</td><td class="r">${mxn(x.ahorro)}${dlt(x.ahorro, p.ahorro)}</td><td class="r">${mxn(x.deuda)}${dlt(x.deuda, p.deuda, false)}</td><td class="r">${mxn(x.ahorros)}${dlt(x.ahorros, p.ahorros)}</td><td><button class="btn sm del" data-hd="${x.mes}">Quitar</button></td></tr>`; }).join('')}</tbody></table>`;
  if (h.length < 2) { $('histBox').classList.add('hidden'); return; }
  $('histBox').classList.remove('hidden');
  draw('histChart', { type: 'line', data: { labels: h.map(x => mesTxt(x.mes)), datasets: [{ label: 'Puntaje', data: h.map(x => x.score), borderColor: '#3b5bdb', backgroundColor: '#3b5bdb', tension: .25, yAxisID: 'y' }, { label: 'Ahorro posible (MXN)', data: h.map(x => x.ahorro), borderColor: '#2b8a6e', backgroundColor: '#2b8a6e', tension: .25, yAxisID: 'y1' }] }, options: { maintainAspectRatio: false, scales: { y: { min: 0, max: 100, title: { display: true, text: 'Puntaje' } }, y1: { position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: 'MXN' } } } } });
}
document.addEventListener('click', e => { const m = e.target.dataset?.hd; if (m) { localStorage.setItem(HIST_KEY, JSON.stringify(leerHist().filter(x => x.mes !== m))); histPintar(); } });

/* ================= Respaldo y modo privado ================= */
function exportarJSON() {
  const blob = new Blob([JSON.stringify({ app: 'salud-financiera', version: window.APP_VERSION, fecha: new Date().toISOString(), datos: S, historial: leerHist() }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'salud-financiera-avance.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function importarJSON(file) {
  if (file.size > 2e6) { alert('El archivo es demasiado grande para ser un avance guardado.'); return; }
  const fr = new FileReader();
  fr.onload = () => {
    const bak = S;
    try {
      const d = JSON.parse(fr.result);
      if (!d || d.app !== 'salud-financiera' || !d.datos || typeof d.datos !== 'object') throw new Error('Este archivo no es un avance guardado de esta app.');
      if (!confirm('Esto reemplazará los datos que tienes ahora. ¿Continuar?')) return;
      const nuevo = merge(DEF(), d.datos);
      if (!Array.isArray(nuevo.tarjetas.lista)) nuevo.tarjetas.lista = [];
      if (!Array.isArray(nuevo.imp.archivos)) nuevo.imp.archivos = [];
      S = nuevo; save();
      if (Array.isArray(d.historial) && !privado()) {
        const h = d.historial.filter(x => x && /^\d{4}-\d{2}$/.test(String(x.mes))).slice(-60).map(x => ({ mes: String(x.mes), score: +x.score || 0, ingreso: +x.ingreso || 0, gasto: +x.gasto || 0, ahorro: +x.ahorro || 0, deuda: +x.deuda || 0, ahorros: +x.ahorros || 0 }));
        localStorage.setItem(HIST_KEY, JSON.stringify(h));
      }
      if (n(S.ingreso.mensual)) showResults(false); else { cur = 'ing'; mostrarCuestionario(); }
    } catch (err) { S = bak; alert(err.message || 'No pude leer el archivo.'); }
  };
  fr.readAsText(file);
}
function pintarPriv() {
  const p = privado();
  $('savedTxt').textContent = p ? `🕶️ Modo privado: nada se guarda · v${window.APP_VERSION}` : `🔒 Datos solo en tu navegador · v${window.APP_VERSION}`;
  $('privBtn').textContent = p ? '🔒 Desactivar modo privado' : '🕶️ Activar modo privado';
  $('privTxt').textContent = p ? 'Modo privado activo: lo que captures no se guarda y se pierde al cerrar o recargar la página. Descarga tu avance si quieres conservarlo.' : 'Útil en computadoras compartidas: no guarda nada en el navegador.';
}
function togglePrivado() {
  if (!privado()) {
    if (!confirm('Modo privado: no se guardará nada en este navegador y se borrarán los datos guardados (tu avance y tus resúmenes mensuales). Lo que captures se perderá al recargar. ¿Activarlo?')) return;
    [KEY, PASO_KEY, HIST_KEY].forEach(k => localStorage.removeItem(k)); localStorage.setItem(PRIV_KEY, '1');
  } else { localStorage.removeItem(PRIV_KEY); save(); }
  pintarPriv(); if (R) histPintar();
}

function creditosHTML() {
  const f = [];
  if (si(S.hipoteca)) f.push(['🏠 Hipoteca', S.hipoteca.alias, R.saldoHip, R.hip, S.hipoteca.tasa, n(S.hipoteca.anios) ? S.hipoteca.anios + ' años' : '—', R.intHip]);
  if (si(S.auto)) f.push(['🚗 Auto', S.auto.alias, R.saldoAuto, R.autoP, S.auto.tasa, n(S.auto.meses) ? S.auto.meses + ' meses' : '—', R.intAuto]);
  if (si(S.otras) && R.otrasP) f.push(['🏦 Otros créditos', S.otras.alias, R.saldoOtras, R.otrasP, S.otras.tasa, '—', null]);
  R.lista.forEach(t => f.push(['💳 Tarjeta', t.alias, n(t.saldo), n(t.pago) || n(t.saldo) * 0.05, t.tasa, t.dia ? 'vence día ' + t.dia : '—', null]));
  if (!f.length) { $('creditos').innerHTML = '<p class="qh">No registraste créditos ni tarjetas con saldo. ¡Excelente!</p>'; return; }
  const pos = Math.min(100, R.dti * 100 / 60 * 100);  // escala 0-60%
  $('creditos').innerHTML = `<div style="overflow-x:auto"><table><thead><tr><th>Tipo</th><th>Nombre</th><th class="r">Saldo</th><th class="r">Pago mensual</th><th class="r">Tasa</th><th>Plazo</th><th class="r">Intereses restantes*</th></tr></thead><tbody>` +
    f.map(x => `<tr><td>${x[0]}</td><td>${esc(x[1]) || '—'}</td><td class="r">${mxn(x[2])}</td><td class="r">${mxn(x[3])}</td><td class="r">${n(x[4]) ? x[4] + '%' : '—'}</td><td>${x[5]}</td><td class="r">${x[6] ? mxn(x[6]) : '—'}</td></tr>`).join('') +
    `<tr class="tot"><td colspan="2">Total</td><td class="r">${mxn(R.saldoTotal)}</td><td class="r">${mxn(R.tarj + R.hip + R.autoP + R.otrasP)}</td><td colspan="3"></td></tr></tbody></table></div>
    <p class="xs">*Estimación simple: pago mensual × plazo restante − saldo.</p>${R.Ctdc > 0 && R.Pprov > 0 ? `<p class="xs">Tus pagos a tarjetas incluyen ${mxn(Math.min(R.Ctdc, R.Pprov))} de compras ya contadas en tus gastos; la deuda real que sumamos es ${mxn(R.tarj)}.</p>` : ''}
    <h4 style="margin:16px 0 0">Tus pagos de deuda: ${pct(R.dti)} de tu ingreso</h4>
    <div class="meter"><i style="left:calc(${pos}% - 2px)"></i></div>
    <div class="xs" style="display:flex;justify-content:space-between"><span>0%</span><span>36% límite sano</span><span>43% riesgo alto</span><span>60%+</span></div>` + simHTML();
  pintarSim();
}
/* ---- Simulador de pago de tarjetas ---- */
function simTarj(saldo, tasa, pago) {
  if (!saldo) return { m: 0, int: 0 };
  const i = tasa / 1200;
  if (i > 0 && pago <= saldo * i) return { m: Infinity, int: Infinity };
  let s = saldo, m = 0, tot = 0;
  while (s > 0.5 && m < 1200) { const it = s * i, p = Math.min(pago, s + it); s = s + it - p; tot += it; m++; }
  return { m, int: tot };
}
const fmtMeses = m => !isFinite(m) ? 'Nunca' : m >= 12 ? `${Math.floor(m / 12)} a ${m % 12} m` : `${m} meses`;
// Lo que realmente baja la deuda = pago − compras del mes hechas con tarjeta (repartidas según lo que pagas a cada una)
function tarjetasSim() {
  return R.lista.filter(t => n(t.saldo)).map(t => {
    const pago = n(t.pago) || n(t.saldo) * 0.05, compras = n(t.pago) && R.Pprov > 0 ? R.Ctdc * n(t.pago) / R.Pprov : 0;
    return { alias: t.alias || 'Tarjeta', saldo: n(t.saldo), tasa: n(t.tasa), pago, compras, abono: Math.max(0, pago - compras), estimado: !n(t.pago) };
  });
}
function simHTML() {
  const T = tarjetasSim(); if (!T.length) return '';
  const sinTasa = T.filter(t => !t.tasa);
  return `<h4 style="margin:22px 0 4px">🧮 Simulador: ¿cuándo sales de tus tarjetas?</h4>
    <p class="qh" style="margin:0 0 10px">Mueve el control para ver cuánto tiempo e intereses te ahorra pagar un poco más cada mes.</p>
    <div class="fld" style="max-width:420px"><label>Pago extra al mes: <b id="simExtraTxt">${mxn(0)}</b></label><input type="range" id="simExtra" min="0" max="5000" step="100" value="0" style="width:100%"></div>
    <div id="simOut"></div>${sinTasa.length ? `<p class="xs">Captura la tasa anual de ${sinTasa.map(t => esc(t.alias)).join(', ')} para incluirla en la simulación.</p>` : ''}
    <p class="xs">“Abona a la deuda” es lo que pagas menos las compras del mes que haces con esa tarjeta: solo eso baja tu saldo. Supone que las compras y la tasa se mantienen. El pago extra se aplica a la tarjeta de mayor tasa. Es una estimación, no un cálculo oficial de tu banco.</p>`;
}
function pintarSim() {
  const out = $('simOut'); if (!out) return;
  const extra = n($('simExtra').value); $('simExtraTxt').textContent = mxn(extra);
  const T = tarjetasSim().filter(t => t.tasa); if (!T.length) { out.innerHTML = ''; return; }
  const top = T.reduce((a, b) => b.tasa > a.tasa ? b : a);
  let ahorroInt = 0, hayInf = false;
  const rows = T.map(t => {
    const a = simTarj(t.saldo, t.tasa, t.abono), b = simTarj(t.saldo, t.tasa, t.abono + (t === top ? extra : 0));
    if (isFinite(a.int) && isFinite(b.int)) ahorroInt += a.int - b.int; else if (!isFinite(a.int) && isFinite(b.int)) hayInf = true;
    return `<tr><td>${esc(t.alias)}${t.estimado ? ' <span class="xs">(pago estimado)</span>' : ''}</td><td class="r">${mxn(t.saldo)}</td><td class="r">${mxn(t.pago)}</td><td class="r">${mxn(t.abono)}</td><td class="r">${fmtMeses(a.m)}</td><td class="r">${isFinite(a.int) ? mxn(a.int) : '—'}</td>${extra ? `<td class="r">${t === top ? '+' + mxn(extra) : '—'}</td><td class="r">${fmtMeses(b.m)}</td><td class="r">${isFinite(b.int) ? mxn(b.int) : '—'}</td>` : ''}</tr>`;
  });
  out.innerHTML = `<div style="overflow-x:auto"><table><thead><tr><th>Tarjeta</th><th class="r">Saldo</th><th class="r">Pagas</th><th class="r">Abona a la deuda</th><th class="r">Liquidas en</th><th class="r">Intereses</th>${extra ? '<th class="r">Extra</th><th class="r">Liquidas en</th><th class="r">Intereses</th>' : ''}</tr></thead><tbody>${rows.join('')}</tbody></table></div>` +
    (extra ? `<div class="banner" style="margin-top:12px">💡 Con <b>${mxn(extra)}</b> extra al mes en “${esc(top.alias)}” ${hayInf ? 'por fin empiezas a bajar la deuda' : `te ahorras <b>${mxn(ahorroInt)}</b> en intereses`}.</div>` : '');
}
document.addEventListener('input', e => { if (e.target.id === 'simExtra') pintarSim(); });
function hormigaHTML() {
  const rows = Object.entries(R.horm).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  if (!rows.length) { $('hormiga').innerHTML = '<p class="qh">No registraste gastos hormiga. ¡Muy bien!</p>'; return; }
  $('hormiga').innerHTML = `<table><thead><tr><th>Concepto</th><th class="r">Al mes</th><th class="r">Al año</th><th class="r">% ingreso</th></tr></thead><tbody>` +
    rows.map(([a, v]) => `<tr><td>${a}</td><td class="r">${mxn(v)}</td><td class="r">${mxn(v * 12)}</td><td class="r">${R.ing ? pct(v / R.ing) : '—'}</td></tr>`).join('') +
    `<tr class="tot"><td>Total</td><td class="r">${mxn(R.hormTotal)}</td><td class="r">${mxn(R.hormTotal * 12)}</td><td class="r">${R.ing ? pct(R.hormTotal / R.ing) : '—'}</td></tr></tbody></table>
    <div class="banner" style="margin-top:14px">💡 Si reduces estos gastos <b>30%</b>, ahorrarías <b>${mxn(R.hormTotal * 0.3 * 12)} al año</b>.</div>`;
}

/* ================= Inversión ================= */
const INSTR = [
  { n: 'CETES (vía CETES Directo, bancos o casas de bolsa)', p: 'Corto / Mediano', plazo: '28 a 364 días', riesgo: 'Muy bajo (deuda del Gobierno Federal)', u: 'Fondo de emergencia y metas < 1 año', l: 'https://www.cetesdirecto.com' },
  { n: 'Pagarés con rendimiento liquidable al vencimiento (bancos)', p: 'Corto / Mediano', plazo: '1 a 12+ meses', riesgo: 'Bajo (protección IPAB hasta 400,000 UDIS por banco)', u: 'Metas a plazo fijo conocido', l: 'https://www.ipab.gob.mx' },
  { n: 'Cuentas / cajitas de ahorro remunerado (Nu, Mercado Pago, Hey Banco, etc.)', p: 'Corto', plazo: 'Liquidez inmediata', riesgo: 'Bajo; revisa si es banco (IPAB) o SOFIPO (Prosofipo, tope menor)', u: 'Fondo de emergencia', l: 'https://www.nu.com.mx' },
  { n: 'Fondos de inversión en deuda (GBM, bancos)', p: 'Mediano', plazo: '1 a 3 años', riesgo: 'Bajo-medio (puede variar el valor)', u: 'Metas a 1-3 años', l: 'https://gbm.com' },
  { n: 'BONDES F / BONOS M / UDIBONOS (gobierno)', p: 'Mediano / Largo', plazo: '3 a 30 años', riesgo: 'Medio (precio fluctúa antes del vencimiento)', u: 'Largo plazo; UDIBONOS protegen contra inflación', l: 'https://www.cetesdirecto.com' },
  { n: 'ETFs / fondos indizados (renta variable)', p: 'Largo', plazo: '5+ años', riesgo: 'Alto (puede perder valor a corto plazo)', u: 'Retiro y metas muy lejanas, solo con dinero que no necesitarás', l: 'https://gbm.com' },
  { n: 'Aportaciones voluntarias a tu Afore', p: 'Largo', plazo: 'Hasta el retiro', riesgo: 'Medio', u: 'Retiro con posible beneficio fiscal', l: 'https://www.consar.gob.mx' }
];
function renderInversion() {
  $('invIntro').innerHTML = (R.saldoTarj + R.saldoAuto) > 0
    ? '<b>Primero deuda, luego inversión:</b> mientras tengas saldo en tarjetas o un auto financiado con tasa alta, liquidarlo suele rendir más que invertir. Después arma tu fondo de emergencia y solo entonces invierte a mediano y largo plazo.'
    : 'Ordena tu dinero así: <b>1)</b> fondo de emergencia (corto plazo, líquido), <b>2)</b> metas de 1-3 años (mediano), <b>3)</b> retiro y metas lejanas (largo).' + (si(S.hipoteca) ? ' Con hipoteca, compara el costo de tu tasa contra el rendimiento antes de decidir entre abonar a capital o invertir.' : '');
  $('tablaInv').innerHTML = `<table><thead><tr><th>Instrumento</th><th>Horizonte</th><th>Plazo</th><th>Riesgo / protección</th><th>Útil para</th><th>Info</th></tr></thead><tbody>` +
    INSTR.map(i => `<tr><td>${i.n}</td><td>${i.p}</td><td>${i.plazo}</td><td>${i.riesgo}</td><td>${i.u}</td><td><a href="${i.l}" target="_blank" rel="noopener">sitio</a></td></tr>`).join('') + '</tbody></table>';
  proyectar();
}
function proyectar() {
  const m = n($('invMonto').value), t = n($('invTasa').value) / 100 / 12;
  const f = y => { const k = y * 12; return t ? m * ((Math.pow(1 + t, k) - 1) / t) : m * k; };
  $('proy').innerHTML = m ? `<table><thead><tr><th>Horizonte</th><th class="r">Aportado</th><th class="r">Estimado con ${$('invTasa').value}% anual</th></tr></thead><tbody>` +
    [[1, 'Corto (1 año)'], [3, 'Mediano (3 años)'], [10, 'Largo (10 años)']].map(([y, l]) => `<tr><td>${l}</td><td class="r">${mxn(m * y * 12)}</td><td class="r">${mxn(f(y))}</td></tr>`).join('') + '</tbody></table><p class="xs">Proyección ilustrativa, sin impuestos ni inflación; las tasas reales cambian.</p>' : '';
}
async function cargarTasas() {
  const el = $('tasasEstado');
  try {
    const r = await fetch('/api/tasas', { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    tasas = await r.json();
    if (tasas.cetes && Object.keys(tasas.cetes).length) {
      el.className = 'aviso good';
      el.innerHTML = `<b>Tasas CETES en vivo</b> (Banxico, consultado ${new Date(tasas.consulta).toLocaleString('es-MX')}): ` + Object.entries(tasas.cetes).map(([k, v]) => `${k} días: <b>${v.dato}%</b> (${v.fecha})`).join(' · ') + '. Compara con la tasa vigente de cada banco antes de decidir.';
      const t28 = tasas.cetes['28']; if (t28) { $('invTasa').value = t28.dato; proyectar(); }
    } else {
      el.className = 'aviso';
      el.innerHTML = `⚠ No se pudieron obtener tasas en vivo (${esc(tasas.error || 'sin respuesta')}). Para activarlas define <code>BANXICO_TOKEN</code> (gratis en banxico.org.mx/SieAPIRest) y reinicia el servidor. Los bancos no publican una API pública de tasas: verifica la vigente en el sitio de cada institución.`;
    }
  } catch (e) {
    el.className = 'aviso';
    el.innerHTML = '⚠ Abre la página con <code>iniciar.bat</code> (servidor local) para consultar tasas en vivo. Mientras tanto usa la tabla como guía y verifica tasas vigentes en cada sitio.';
  }
}

/* ================= Excel ================= */
/* ================= Excel con estilo (ExcelJS) ================= */
let exceljsP = null;
function cargarExcelJS() {
  if (window.ExcelJS) return Promise.resolve();
  return exceljsP ??= new Promise((ok, mal) => {
    const s = document.createElement('script'); s.src = 'vendor/exceljs.min.js?v=16';
    s.onload = ok; s.onerror = () => { exceljsP = null; mal(new Error('No pude cargar el generador de Excel con estilo.')); };
    document.head.appendChild(s);
  });
}
function paletaExcel() {
  const cs = getComputedStyle(document.documentElement), el = document.createElement('span'); document.body.appendChild(el);
  const g = v => { el.style.color = cs.getPropertyValue(v) || '#000'; const m = getComputedStyle(el).color.match(/[\d.]+/g) || [0, 0, 0]; return [0, 1, 2].map(i => Math.round(+m[i]).toString(16).padStart(2, '0')).join('').toUpperCase(); };
  const p = { bg: g('--bg'), card: g('--card'), ink: g('--ink'), soft: g('--soft'), line: g('--line'), pri: g('--pri'), ok: g('--ok'), warn: g('--warn'), bad: g('--bad'), chip: g('--chip'), tint: g('--tint'), tintInk: g('--tint-ink') };
  el.remove();
  const lum = h => (parseInt(h.slice(0, 2), 16) * .299 + parseInt(h.slice(2, 4), 16) * .587 + parseInt(h.slice(4, 6), 16) * .114);
  p.dark = lum(p.bg) < 128;
  p.mez = (a, b, t) => [0, 2, 4].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * t + parseInt(b.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, '0')).join('').toUpperCase();
  return p;
}
async function exportar() {
  if (!R) R = analizar();
  const btns = ['excel', 'excel2'].map($).filter(Boolean), txt = btns.map(b => b.textContent);
  btns.forEach(b => { b.disabled = true; b.textContent = '⏳ Preparando tu Excel…'; });
  try {
    await cargarExcelJS();
    await excelEstilo();
  } catch (err) {
    console.error(err);
    alert('No pude crear el Excel con estilo (' + (err.message || err) + '). Te descargo la versión sencilla.');
    exportarPlano();
  }
  btns.forEach((b, i) => { b.disabled = false; b.textContent = txt[i]; });
}
async function excelEstilo() {
  const P = paletaExcel(), A = h => 'FF' + h;
  const fill = h => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: A(h) } });
  const lado = (h, st = 'thin') => ({ style: st, color: { argb: A(h) } });
  const FONT = 'Segoe UI';
  const MONEY = '"$"#,##0;-"$"#,##0', PCT = '0.0"%"';
  const wb = new ExcelJS.Workbook(); wb.creator = 'Mi Salud Financiera'; wb.created = new Date();
  const fechaTxt = new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
  const modo = P.dark ? '🌙 Modo noche' : '☀️ Modo día';
  const nuevaHoja = (nombre, ncols, tab) => {
    const ws = wb.addWorksheet(nombre.slice(0, 31), { views: [{ showGridLines: false }], properties: { tabColor: { argb: A(tab || P.pri) } } });
    for (let c = 1; c <= 30; c++) ws.getColumn(c).style = { fill: fill(P.bg), font: { name: FONT, color: { argb: A(P.ink) } } };
    return ws;
  };
  const banda = (ws, titulo, ncols) => {
    ws.mergeCells(1, 1, 1, ncols); ws.mergeCells(2, 1, 2, ncols);
    const t = ws.getCell(1, 1); t.value = titulo; t.font = { name: FONT, size: 18, bold: true, color: { argb: 'FFFFFFFF' } }; t.fill = fill(P.pri); t.alignment = { vertical: 'middle', indent: 1 };
    const s = ws.getCell(2, 1); s.value = `Generado el ${fechaTxt} · ${modo} · Mi Salud Financiera`; s.font = { name: FONT, size: 9, italic: true, color: { argb: A(P.soft) } }; s.fill = fill(P.bg); s.alignment = { indent: 1, vertical: 'middle' };
    for (let c = 1; c <= ncols; c++) { ws.getCell(1, c).fill = fill(P.pri); ws.getCell(2, c).fill = fill(P.bg); }
    ws.getRow(1).height = 38; ws.getRow(2).height = 20;
  };
  const tinte = (nivel) => { const k = /bad/.test(nivel) ? P.bad : /warn/.test(nivel) ? P.warn : P.ok; return { fondo: P.mez(k, P.card, P.dark ? .28 : .16), texto: P.dark ? P.mez(k, 'FFFFFF', .75) : P.mez(k, '000000', .8) }; };

  /* ---------- Resumen tipo tablero ---------- */
  {
    const ws = nuevaHoja('Resumen', 8, P.pri); for (let c = 1; c <= 8; c++) ws.getColumn(c).width = 17;
    banda(ws, '💰  Mi Salud Financiera · Resumen', 8);
    const borde = { top: lado(P.line), bottom: lado(P.line), left: lado(P.line), right: lado(P.line) };
    const tile = (fila, col, etq, val, fmt, color) => {
      ws.mergeCells(fila, col, fila, col + 1); ws.mergeCells(fila + 1, col, fila + 1, col + 1);
      const a = ws.getCell(fila, col), b = ws.getCell(fila + 1, col);
      a.value = etq; a.font = { name: FONT, size: 9, color: { argb: A(P.soft) } }; a.alignment = { horizontal: 'left', vertical: 'bottom', indent: 1 };
      b.value = val; b.font = { name: FONT, size: 20, bold: true, color: { argb: A(color || P.ink) } }; b.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 }; if (fmt) b.numFmt = fmt;
      for (const r of [fila, fila + 1]) for (const c of [col, col + 1]) {
        const x = ws.getCell(r, c); x.fill = fill(P.card);
        x.border = { top: r === fila ? lado(P.line, 'medium') : undefined, bottom: r === fila + 1 ? lado(P.line) : undefined, left: c === col ? lado(P.line) : undefined, right: c === col + 1 ? lado(P.line) : undefined };
      }
      ws.getRow(fila).height = 20; ws.getRow(fila + 1).height = 36;
    };
    const lvl = tinte(R.nivel[1]);
    tile(4, 1, 'Ingreso mensual', R.ing, MONEY);
    tile(4, 3, 'Gasto mensual', Math.round(R.total), MONEY);
    tile(4, 5, 'Ahorro posible al mes', Math.round(R.ahorro), MONEY, R.ahorro >= 0 ? P.ok : P.bad);
    tile(4, 7, 'Deuda total', R.saldoTotal, MONEY, R.saldoTotal > 0 ? P.warn : P.ok);
    tile(7, 1, 'Puntaje de salud (0-100)', R.incompleto ? 'Incompleto' : R.score, '0', R.incompleto ? P.soft : (R.score >= 70 ? P.ok : R.score >= 45 ? P.warn : P.bad));
    tile(7, 3, 'Nivel', R.nivel[0], null, lvl.texto);
    tile(7, 5, 'Pagos de deuda / ingreso', +(R.dti * 100).toFixed(1), PCT, R.dti > .4 ? P.bad : R.dti > .2 ? P.warn : P.ok);
    tile(7, 7, 'Meses de gasto cubiertos', R.mesesCub !== null ? +R.mesesCub.toFixed(1) : '—', '0.0', R.mesesCub !== null && R.mesesCub >= 3 ? P.ok : P.warn);
    const seccion = (fila, t) => { ws.mergeCells(fila, 1, fila, 8); const c = ws.getCell(fila, 1); c.value = t; c.font = { name: FONT, size: 12, bold: true, color: { argb: A(P.pri) } }; c.alignment = { vertical: 'bottom' }; ws.getRow(fila).height = 26; for (let i = 1; i <= 8; i++) ws.getCell(fila, i).border = { bottom: lado(P.pri, 'medium') }; };
    seccion(10, 'Indicadores');
    const ind = [['Periodo de cobro', S.ingreso.periodo, null], ['Vivienda / ingreso', +(R.viv * 100).toFixed(1), PCT], ['Fondo de emergencia · 3 meses', Math.round(R.fondoMeta), MONEY], ['Fondo de emergencia · 6 meses', Math.round(R.fondoIdeal), MONEY], ['Ahorros actuales', Math.round(R.ahorros), MONEY],
      ['Te queda al mes (según tú)', R.declarado !== null ? Math.round(R.declarado) : '—', MONEY], ['Brecha vs. calculado (gastos sin registrar)', R.brecha !== null ? Math.round(R.brecha) : '—', MONEY], ['Intereses mensuales de tarjetas (est.)', Math.round(R.intMes), MONEY], ['Gastos hormiga al año', Math.round(R.hormTotal * 12), MONEY]];
    let f = 11;
    ind.forEach((r, i) => {
      ws.mergeCells(f, 1, f, 5); ws.mergeCells(f, 6, f, 8);
      const a = ws.getCell(f, 1), b = ws.getCell(f, 6);
      a.value = r[0]; b.value = r[1]; if (r[2]) b.numFmt = r[2];
      a.font = { name: FONT, size: 10, color: { argb: A(P.ink) } }; b.font = { name: FONT, size: 10, bold: true, color: { argb: A(P.ink) } }; b.alignment = { horizontal: 'right', indent: 1 }; a.alignment = { indent: 1 };
      for (let c = 1; c <= 8; c++) { const x = ws.getCell(f, c); x.fill = fill(i % 2 ? P.chip : P.card); x.border = { bottom: lado(P.line, 'hair') }; }
      ws.getRow(f).height = 21; f++;
    });
    f++; seccion(f, 'Regla 50 / 30 / 20 (tu situación vs. ideal)'); f++;
    const hd = [['Categoría', 1, 3], ['Tú %', 4, 4], ['Ideal %', 5, 5], ['Comparación', 6, 8]];
    hd.forEach(([t, c1, c2]) => { if (c2 > c1) ws.mergeCells(f, c1, f, c2); const c = ws.getCell(f, c1); c.value = t; c.font = { name: FONT, size: 10, bold: true, color: { argb: 'FFFFFFFF' } }; c.alignment = { indent: 1, horizontal: c1 >= 4 && c1 <= 5 ? 'right' : 'left' }; for (let i = c1; i <= c2; i++) ws.getCell(f, i).fill = fill(P.pri); });
    ws.getRow(f).height = 22; f++;
    [['Necesidades', R.pNec, 50], ['Gustos', R.pDes, 30], ['Deuda + ahorro', R.pDeu + Math.max(R.pAho, 0), 20]].forEach((r, i) => {
      const tu = +(r[1] * 100).toFixed(1); ws.mergeCells(f, 1, f, 3); ws.mergeCells(f, 6, f, 8);
      ws.getCell(f, 1).value = r[0]; ws.getCell(f, 4).value = tu; ws.getCell(f, 5).value = r[2];
      ws.getCell(f, 4).numFmt = PCT; ws.getCell(f, 5).numFmt = PCT;
      const exc = (i === 2 ? tu < r[2] : tu > r[2]);
      ws.getCell(f, 6).value = '█'.repeat(Math.max(0, Math.min(20, Math.round(tu / 5)))) + '  ' + (exc ? (i === 2 ? 'bajo la meta' : 'por encima') : 'dentro de la meta');
      ws.getCell(f, 6).font = { name: FONT, size: 10, color: { argb: A(exc ? P.warn : P.ok) } };
      for (let c = 1; c <= 8; c++) { const x = ws.getCell(f, c); x.fill = fill(i % 2 ? P.chip : P.card); x.border = { bottom: lado(P.line, 'hair') }; if (c !== 6) x.font = { name: FONT, size: 10, color: { argb: A(P.ink) } }; if (c === 4 || c === 5) x.alignment = { horizontal: 'right', indent: 1 }; if (c === 1) x.alignment = { indent: 1 }; if (c === 6) x.alignment = { indent: 1 }; }
      ws.getCell(f, 6).font = { name: FONT, size: 10, color: { argb: A(exc ? P.warn : P.ok) } };
      ws.getRow(f).height = 21; f++;
    });
    f++; ws.mergeCells(f, 1, f, 8); const nt = ws.getCell(f, 1);
    nt.value = 'Estimaciones basadas en tus respuestas. No es asesoría financiera.'; nt.font = { name: FONT, size: 9, italic: true, color: { argb: A(P.soft) } }; nt.alignment = { indent: 1 };
  }

  /* ---------- Gráficas (imágenes con los colores del tema) ---------- */
  {
    const ids = ['pie', 'bar', 'regla'].concat(leerHist().length > 1 ? ['histChart'] : []).filter(id => charts[id] && charts[id].canvas && charts[id].canvas.width > 0);
    if (ids.length) {
      const ws = nuevaHoja('Gráficas', 12, P.ok); banda(ws, '📊  Tus gráficas', 12);
      let fila = 3;
      for (const id of ids) {
        const src = charts[id].canvas, off = document.createElement('canvas'); off.width = src.width; off.height = src.height;
        const g = off.getContext('2d'); g.fillStyle = '#' + P.card; g.fillRect(0, 0, off.width, off.height); g.drawImage(src, 0, 0);
        const w = 640, h = Math.round(w * off.height / off.width), img = wb.addImage({ base64: off.toDataURL('image/png'), extension: 'png' });
        ws.addImage(img, { tl: { col: 0.3, row: fila }, ext: { width: w, height: h } });
        fila += Math.ceil(h / 20) + 2;
      }
    }
  }

  /* ---------- Tablas generales (mismo contenido que el Excel sencillo) ---------- */
  const hojas = hojasExcel().filter(h => h.name !== 'Resumen');
  const colores = { 'Detalle gastos': P.pri, 'Gastos hormiga': P.warn, 'Créditos y tarjetas': P.bad, 'Diagnóstico': P.warn, 'Sugerencias': P.ok };
  for (const h of hojas) {
    const aoa = h.aoa, ncols = Math.max(...aoa.map(r => r.length), (h.w || []).length, 2);
    const ws = nuevaHoja(h.name, ncols, colores[h.name]);
    const anchos = (h.w || []).slice(); while (anchos.length < ncols) anchos.push(18);
    anchos.forEach((w, i) => ws.getColumn(i + 1).width = w);
    banda(ws, h.name, ncols);
    let fila = 4, z = 0, hdr = null;
    for (let ri = 0; ri < aoa.length; ri++) {
      const r = aoa[ri], cel = r.filter(x => x !== '' && x != null);
      if (!cel.length) { fila++; hdr = null; z = 0; continue; }
      if (ri === 0 || (hdr === null && cel.length > 1 && ri > 0 && aoa[ri - 1].length === 0 && false)) {
        hdr = r; r.forEach((v, c) => { const x = ws.getCell(fila, c + 1); x.value = v; x.font = { name: FONT, size: 10, bold: true, color: { argb: 'FFFFFFFF' } }; x.fill = fill(P.pri); x.alignment = { vertical: 'middle', horizontal: typeof aoa[1]?.[c] === 'number' ? 'right' : 'left', indent: 1, wrapText: true }; });
        for (let c = r.length; c < ncols; c++) ws.getCell(fila, c + 1).fill = fill(P.pri);
        ws.getRow(fila).height = 26; ws.views = [{ showGridLines: false, state: 'frozen', ySplit: fila }]; fila++; continue;
      }
      if (cel.length === 1 && r.length === 1) { // nota o subtítulo
        ws.mergeCells(fila, 1, fila, ncols); const x = ws.getCell(fila, 1); x.value = r[0];
        const sub = String(r[0]).length < 30; x.font = { name: FONT, size: sub ? 11 : 9, bold: sub, italic: !sub, color: { argb: A(sub ? P.pri : P.soft) } }; x.alignment = { wrapText: true, vertical: 'top', indent: 1 };
        ws.getRow(fila).height = sub ? 22 : Math.max(20, 14 * Math.ceil(String(r[0]).length / (anchos.reduce((a, b) => a + b, 0) * 1.05))); fila++; continue;
      }
      const total = /^total/i.test(String(r[0])); let lineas = 1;
      for (let c = 0; c < ncols; c++) {
        const v = r[c] ?? '', x = ws.getCell(fila, c + 1), tit = String(hdr?.[c] ?? '');
        x.value = (typeof v === 'string' && /^https?:\/\//.test(v)) ? { text: v.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40), hyperlink: v } : v;
        x.fill = fill(total ? P.tint : (z % 2 ? P.chip : P.card));
        x.border = { bottom: lado(P.line, 'hair') };
        x.font = { name: FONT, size: 10, bold: total, color: { argb: A(total ? P.tintInk : P.ink) } };
        x.alignment = { vertical: 'top', indent: 1, wrapText: true };
        if (typeof v === 'number') {
          x.alignment = { vertical: 'top', horizontal: 'right', indent: 1 };
          if (/%/.test(tit)) x.numFmt = PCT; else if (/mxn|saldo|pago|ingreso|gasto|ahorro|deuda|intereses|tope|a[ñn]o/i.test(tit) && !/d[ií]a|plazo/i.test(tit)) x.numFmt = MONEY; else x.numFmt = '#,##0.##';
        } else if (v && typeof v === 'object') { x.font = { name: FONT, size: 10, underline: true, color: { argb: A(P.pri) } }; }
        else if (typeof v === 'string') {
          lineas = Math.max(lineas, Math.ceil(v.length / Math.max(6, (anchos[c] || 18) * 1.05)));
          if (h.name === 'Diagnóstico' && c === 0 || h.name === 'Sugerencias' && c === 0) {
            const t = tinte(/Cr[ií]tico|Alta/.test(v) ? 'bad' : /Atenci|Media/.test(v) ? 'warn' : 'ok');
            x.fill = fill(t.fondo); x.font = { name: FONT, size: 10, bold: true, color: { argb: A(t.texto) } }; x.alignment = { vertical: 'top', horizontal: 'center' };
          }
        }
      }
      ws.getRow(fila).height = Math.max(21, 14.5 * lineas + 6); fila++; z++;
    }
  }

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `salud-financiera-${P.dark ? 'noche' : 'dia'}-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function exportarPlano() {
  const wb = XLSX.utils.book_new();
  hojasExcel().forEach(h => { const ws = XLSX.utils.aoa_to_sheet(h.aoa); ws['!cols'] = (h.w || [38, 18, 18, 18, 18, 18, 22]).map(x => ({ wch: x })); XLSX.utils.book_append_sheet(wb, ws, h.name); });
  XLSX.writeFile(wb, `salud-financiera-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

function hojasExcel() {
  if (!R) R = analizar();
  const hojas = [];
  const add = (name, aoa, w) => hojas.push({ name, aoa, w });
  const fecha = new Date().toLocaleDateString('es-MX');
  add('Resumen', [['Salud financiera – Resumen', fecha], [],
    ['Ingreso mensual', R.ing], ['Periodo de cobro', S.ingreso.periodo], ['Gasto mensual estimado', Math.round(R.total)], ['Ahorro posible al mes', Math.round(R.ahorro)],
    ['Deuda total (tarjetas+hipoteca+auto)', R.saldoTotal], ['Pagos de deuda / ingreso %', +(R.dti * 100).toFixed(1)], ['Vivienda / ingreso %', +(R.viv * 100).toFixed(1)],
    ['Fondo emergencia 3 meses', Math.round(R.fondoMeta)], ['Fondo emergencia 6 meses', Math.round(R.fondoIdeal)], ['Ahorros actuales', Math.round(R.ahorros)], ['Meses de gasto cubiertos por ahorros', R.mesesCub !== null ? +R.mesesCub.toFixed(1) : ''], ['Te queda al mes (declarado)', R.declarado !== null ? Math.round(R.declarado) : ''], ['Brecha vs. calculado (gastos sin registrar)', R.brecha !== null ? Math.round(R.brecha) : ''], ['Intereses mensuales de tarjetas (est.)', Math.round(R.intMes)], ['Puntaje (0-100)', R.incompleto ? 'Incompleto' : R.score], ['Nivel', R.nivel[0]], [],
    ['Regla 50/30/20', 'Tu %', 'Ideal %'], ['Necesidades', +(R.pNec * 100).toFixed(1), 50], ['Gustos', +(R.pDes * 100).toFixed(1), 30], ['Deuda (tarjetas + auto)', +(R.pDeu * 100).toFixed(1), '(deuda+ahorro=20)'], ['Ahorro', +(R.pAho * 100).toFixed(1), '']]);
  add('Detalle gastos', [['Grupo', 'MXN / mes', 'MXN / año', '% del ingreso'], ...R.ord.map(([k, v]) => [k, Math.round(v), Math.round(v * 12), R.ing ? +(v / R.ing * 100).toFixed(1) : 0]), ['TOTAL', Math.round(R.total), Math.round(R.total * 12), R.ing ? +(R.total / R.ing * 100).toFixed(1) : 0]]);
  add('Gastos hormiga', [['Concepto', 'MXN / mes', 'MXN / año', '% del ingreso'], ...Object.entries(R.horm).map(([k, v]) => [k, Math.round(v), Math.round(v * 12), R.ing ? +(v / R.ing * 100).toFixed(1) : 0]), ['TOTAL', Math.round(R.hormTotal), Math.round(R.hormTotal * 12), R.ing ? +(R.hormTotal / R.ing * 100).toFixed(1) : 0], ['Ahorro anual si se reduce 30%', '', Math.round(R.hormTotal * 0.3 * 12)]]);
  const cre = [['Tipo', 'Nombre', 'Día límite', 'Saldo', 'Pago mensual', 'Tasa anual %', 'Plazo restante', 'Intereses restantes (est.)']];
  if (si(S.hipoteca)) cre.push(['Hipoteca', S.hipoteca.alias, '', n(S.hipoteca.saldo), n(S.hipoteca.pago), n(S.hipoteca.tasa), n(S.hipoteca.anios) ? S.hipoteca.anios + ' años' : '', R.intHip ? Math.round(R.intHip) : '']);
  if (si(S.auto)) cre.push(['Auto', S.auto.alias, '', n(S.auto.saldo), n(S.auto.pago), n(S.auto.tasa), n(S.auto.meses) ? S.auto.meses + ' meses' : '', R.intAuto ? Math.round(R.intAuto) : '']);
  if (si(S.otras)) cre.push(['Otros créditos', S.otras.alias, '', n(S.otras.saldo), n(S.otras.pago), n(S.otras.tasa), '', '']);
  R.lista.forEach(t => {
    const sm = n(t.tasa) ? simTarj(n(t.saldo), n(t.tasa), n(t.pago) || n(t.saldo) * 0.05) : null;
    cre.push(['Tarjeta', t.alias, n(t.dia) || '', n(t.saldo), n(t.pago), n(t.tasa), sm ? 'Se liquida en ' + fmtMeses(sm.m) : '', sm && isFinite(sm.int) ? Math.round(sm.int) : '']);
  });
  add('Créditos y tarjetas', cre, [14, 24, 12, 16, 16, 14, 16, 24]);
  const cap = [['Concepto', 'Valor'], ['Ingreso mensual', n(S.ingreso.mensual)], ['Renta mensual', si(S.renta) ? n(S.renta.monto) : 0], ['Súper semanal', n(S.semanal.super)], ['Medicinas semanal', n(S.semanal.meds)]];
  Object.entries(S.servicios).forEach(([k, v]) => cap.push(['Servicio – ' + k + ' (recibo, ' + (S.servicios_per?.[k] || 'mensual') + ')', n(v)], ['Servicio – ' + k + ' (equivalente mensual)', Math.round(n(v) / perDiv(S.servicios_per?.[k]))]));
  cap.push(['Comida fuera: veces/sem', si(S.hormiga.comida) ? n(S.hormiga.comida.veces) : 0], ['Comida fuera: costo por vez', si(S.hormiga.comida) ? n(S.hormiga.comida.costo) : 0],
    ['Café/snacks: veces/sem', si(S.hormiga.cafe) ? n(S.hormiga.cafe.veces) : 0], ['Café/snacks: costo por vez', si(S.hormiga.cafe) ? n(S.hormiga.cafe.costo) : 0],
    ['Compras impulsivas semanal', si(S.hormiga.impulso) ? n(S.hormiga.impulso.monto) : 0], ['Suscripciones mensual', si(S.hormiga.subs) ? n(S.hormiga.subs.monto) : 0], ['Otros no necesarios semanal', n(S.semanal.otros)],
    ['Medio de transporte al trabajo', S.trabajo.medio], ['Transporte trabajo por día', n(S.trabajo.costoDia)], ['Días a la semana al trabajo', n(S.trabajo.dias)],
    ['Transporte despensa por viaje', n(S.despensa.costoViaje)], ['Viajes de despensa por semana', n(S.despensa.viajes)], ['Viajes/salidas por año', si(S.viajes) ? n(S.viajes.veces) : 0], ['Gasto por viaje/salida', si(S.viajes) ? n(S.viajes.gasto) : 0]);
  const mp = [['Gasto', 'MXN / mes', 'Método de pago', '% que va a tarjeta', 'MXN / mes con tarjeta'],
    ...PK.map(k => { const p = S.pago[k] || {}, a = R.amts[k] || 0, t = (p.m === 'tdc' || p.m === 'msi') ? (n(p.pct) || 100) / 100 : 0; return [PKL[k], Math.round(a), METODO[p.m] || METODO.efd, t ? Math.round(t * 100) : 0, Math.round(a * t)]; }),
    [], ['Consumo con tarjeta (un pago)', Math.round(R.tdcU)], ['Consumo con tarjeta a MSI', Math.round(R.msi)], ['Consumo en efectivo o débito', Math.round(R.efd)],
    ['Pago mensual a tarjetas (informado)', Math.round(R.Pprov)], ['Deuda real sumada (pago − consumo con tarjeta)', Math.round(R.tarj)], ['Deuda que crece cada mes', Math.round(R.crece)]];
  add('Método de pago', mp, [44, 16, 30, 20, 22]);
  const hh = leerHist(); if (hh.length) add('Seguimiento mensual', [['Mes', 'Puntaje', 'Ingreso', 'Gasto', 'Ahorro posible', 'Deuda total', 'Ahorros'], ...hh.map(x => [x.mes, x.score, x.ingreso, x.gasto, x.ahorro, x.deuda, x.ahorros])], [12, 10, 14, 14, 16, 16, 14]);
  add('Captura', cap, [38, 22]);
  add('Diagnóstico', [['Nivel', 'Hallazgo'], ...R.diag.map(d => [d.nivel === 'bad' ? 'Crítico' : d.nivel === 'warn' ? 'Atención' : 'Bien', d.txt])], [12, 120]);
  add('Sugerencias', [['Prioridad', 'Sugerencia'], ...R.sug.map(s => [s.prioridad, s.texto])], [12, 130]);
  const ex = [['Modalidad', 'Institución', 'Producto', 'Tipo', 'Tasa anual % (anunciada)', 'Plazo', 'Tope de saldo', 'Condiciones', 'Protección', 'Fuente'],
    ...[...INST].sort((a, b) => (a.modal === b.modal ? 0 : a.modal === 'diario' ? -1 : 1) || (b.tasa ?? -1) - (a.tasa ?? -1))
      .map(i => [i.modal === 'diario' ? 'Retiro diario' : 'Plazo fijo', i.n, i.p, i.tipo, i.tasa ?? 'No confirmada', i.plazo, i.tope ?? '', i.cond, i.prot, i.f]),
    [], [`Tasas anunciadas según comparativas de terceros (${INST_FECHA}). Cambian con frecuencia y casi todas tienen tope y condiciones: confirma en la app oficial. No es asesoría financiera.`], [], ['Fuentes'], ...INST_FUENTES];
  add('Cuentas para principiantes', ex, [14, 28, 34, 18, 18, 16, 14, 60, 44, 22]);
  const inv = [['Instrumento', 'Horizonte', 'Plazo', 'Riesgo / protección', 'Útil para', 'Sitio']];
  if (tasas?.cetes) Object.entries(tasas.cetes).forEach(([k, v]) => inv.push([`CETES ${k} días (tasa Banxico ${v.fecha})`, '', '', '', v.dato + '%', '']));
  INSTR.forEach(i => inv.push([i.n, i.p, i.plazo, i.riesgo, i.u, i.l]));
  inv.push([], ['Tasas orientativas; verifica la vigente con cada institución. No es asesoría financiera.']);
  add('Dónde invertir', inv, [50, 16, 18, 50, 45, 32]);
  return hojas;
}

/* ================= Historia (plan en diapositivas) ================= */
let SL = [], sIdx = 0;
const TIPS = {
  'Comida fuera o a domicilio': 'Cocina por lotes el fin de semana y deja la comida a domicilio para ocasiones especiales.',
  'Café, snacks y antojos': 'Lleva tu café y botana de casa al menos 3 días por semana.',
  'Compras impulsivas o en línea': 'Espera 48 horas antes de comprar y quita tu tarjeta guardada de las apps.',
  'Suscripciones y apps': 'Cancela las que no usaste este mes y comparte planes familiares.',
  'Otros gastos no necesarios': 'Ponte un tope semanal en efectivo para estos gastos.'
};
function construirSlides(r) {
  const out = [], add = o => out.push(o);
  if (!r.ing) return [{ tone: 'blue', emo: '📝', deco: ['💰', '✨', '📈'], kick: 'Falta un dato', t: 'Necesito tu ingreso mensual', b: 'Sin él no puedo armar tu plan. Vuelve al cuestionario y captúralo.', cierre: true, prio: 9 }];
  const bar = (rows, max) => ({ k: 'bars', rows, max: max ?? Math.max(...rows.map(x => x[1]), 1) });

  add({ tone: 'purple', emo: '📖', deco: ['💰', '✨', '📈'], kick: 'Tu historia financiera', t: r.incompleto ? 'Tu análisis está incompleto' : `Tu puntaje es ${r.score} de 100`, b: r.incompleto ? 'Faltan datos de gastos para calificar tu salud financiera. Completa más preguntas y vuelve.' : `${r.nivel[0]}. Te cuento lo más importante en pocas pantallas, sin prisa.`, viz: { k: 'big', v: r.incompleto ? '—' : `${r.score}/100`, cap: 'Salud financiera' }, prio: 9 });

  add({ tone: r.ahorro >= 0 ? 'green' : 'red', emo: r.ahorro >= 0 ? '🐷' : '⚠️', deco: ['💵', '🪙', '✨'], kick: 'Panorama del mes',
    t: r.ahorro >= 0 ? `Te quedan ${mxn(r.ahorro)} al mes` : `Te faltan ${mxn(-r.ahorro)} al mes`,
    b: `Ganas ${mxn(r.ing)} y gastas ${mxn(r.total)}.`,
    viz: { k: 'split', a: Math.min(r.total, r.ing), b: Math.max(r.ahorro, 0), la: 'Gastos', lb: 'Ahorro posible' },
    act: r.ahorro >= 0 ? 'Aparta tu ahorro el mismo día que cobras: “págate primero”.' : 'Primero recorta gustos y viajes antes de tocar lo necesario.',
    paso: r.ahorro >= 0 ? 'Apartar tu ahorro al cobrar' : 'Cerrar el déficit mensual', prio: r.ahorro < 0 ? 1 : 3 });

  const top = r.ord.filter(x => x[1] > 0).slice(0, 4);
  if (top.length) add({ tone: 'blue', emo: '🔎', deco: ['🛒', '🏠', '🚌'], kick: 'Tu mayor gasto', t: `${top[0][0]} es lo que más pesa`, b: `${mxn(top[0][1])} al mes, ${pct(top[0][1] / r.ing)} de tu ingreso.`, viz: bar(top.map(x => [x[0], x[1]])), prio: 9 });

  const deudaPagos = r.tarj + r.hip + r.autoP;
  if (deudaPagos > 0) add({ tone: r.dti > 0.43 ? 'red' : r.dti > 0.36 ? 'orange' : 'green', emo: r.dti > 0.36 ? '🏋️' : '✅', deco: ['💳', '🏠', '🚗'], kick: 'Tu carga de deuda',
    t: `Tus deudas se llevan ${pct(r.dti)} de tu ingreso`, b: r.dti > 0.36 ? 'Es más de lo sano (36%). Conviene bajarlo antes de adquirir nuevas deudas.' : 'Está dentro de lo sano (hasta 36%). ¡Mantenlo así!',
    viz: { k: 'meter', v: r.dti }, act: r.dti > 0.36 ? 'Evita nuevos créditos y compras a meses sin intereses por ahora.' : 'Evita endeudarte más para conservar este margen.', paso: r.dti > 0.36 ? 'Reducir tu carga de deuda' : 'Mantener tu deuda bajo control', prio: r.dti > 0.36 ? 1 : 4 });

  if (si(S.hipoteca) && r.hip > 0) add({ tone: r.viv > 0.35 ? 'orange' : 'blue', emo: '🏠', deco: ['🔑', '🧱', '✨'], kick: 'Tu hipoteca', t: `Pagas ${mxn(r.hip)} al mes`,
    b: `Es ${pct(r.hip / r.ing)} de tu ingreso y aún debes ${mxn(r.saldoHip)}.` + (r.intHip ? ` De aquí al final pagarías unos ${mxn(r.intHip)} extra en intereses (estimación).` : ''),
    viz: { k: 'big', v: pct(r.viv), cap: 'del ingreso se va en vivienda (lo recomendable: 30% o menos)' },
    act: 'Cuando puedas, haz abonos extra a capital: reducen plazo e intereses.', paso: 'Abonar a capital de tu hipoteca', prio: r.viv > 0.35 ? 2 : 4 });

  if (si(S.auto) && r.autoP > 0) add({ tone: r.autoP / r.ing > 0.15 ? 'orange' : 'teal', emo: '🚗', deco: ['⛽', '🔧', '🛡️'], kick: 'Tu auto', t: `Tu auto cuesta ${mxn(r.autoP + r.autoS)} al mes`,
    b: `Mensualidad ${mxn(r.autoP)} + seguro y mantenimiento ${mxn(r.autoS)}. Aún debes ${mxn(r.saldoAuto)}.` + (n(S.auto.meses) && n(S.auto.meses) <= 12 ? ` Te faltan ${S.auto.meses} meses: después se liberan ${mxn(r.autoP)} al mes.` : ''),
    viz: bar([['Mensualidad', r.autoP], ['Seguro y mant.', r.autoS]]),
    act: n(S.auto.meses) && n(S.auto.meses) <= 12 ? 'Cuando termines de pagarlo, manda esa mensualidad directo a tu ahorro.' : 'Cotiza tu seguro cada año y evita cambiar a un auto más caro.', paso: 'Cuidar el costo de tu auto', prio: r.autoP / r.ing > 0.15 ? 2 : 4 });

  if (r.Ctdc > 0) add({ tone: r.crece > 0 ? 'red' : 'blue', emo: '💳', deco: ['🧾', '🔁', '✨'], kick: 'Cómo pagas', t: `Pagas ${mxn(r.Ctdc)} al mes con tarjeta`,
    b: r.crece > 0 ? `Tu pago no alcanza a cubrirlo: tu deuda crece unos ${mxn(r.crece)} al mes.` : 'Tu pago a tarjetas cubre estas compras, por eso no las contamos dos veces.',
    viz: bar([['Tarjeta, un pago', r.tdcU], ['Tarjeta a MSI', r.msi], ['Efectivo o débito', r.efd]].filter(x => x[1] > 0)),
    act: r.msi > 0 ? 'Evita nuevos meses sin intereses hasta liberar los actuales.' : 'Paga el total del estado de cuenta cada mes para no generar intereses.', paso: 'Pagar con tarjeta solo lo que puedes liquidar', prio: r.crece > 0 ? 1 : 4 });

  if (r.saldoTarj > 0) {
    const L = [...r.lista].filter(t => n(t.saldo)).sort((a, b) => n(b.tasa) - n(a.tasa) || n(a.saldo) - n(b.saldo)), hayTasa = r.lista.some(t => n(t.tasa));
    const fechas = r.lista.filter(t => n(t.dia)).map(t => `${t.alias || 'Tarjeta'} día ${t.dia}`).join(' · ');
    add({ tone: 'pink', emo: '💳', deco: ['📅', '✂️', '✨'], kick: 'Tus tarjetas', t: `Debes ${mxn(r.saldoTarj)} en tarjetas`,
      b: hayTasa ? `Paga primero “${L[0].alias || 'la de mayor tasa'}”: es la que más intereses cobra.` : `Empieza por la de menor saldo, “${L[0].alias || 'la menor'}”, y sigue con las demás.`,
      viz: bar(L.map(t => [t.alias || 'Tarjeta', n(t.saldo)])),
      act: 'Paga el total siempre que puedas' + (fechas ? ` y programa el pago 2-3 días antes (${fechas}).` : '.'), paso: 'Liquidar tus tarjetas (la más cara primero)', prio: 1 });
  }

  if (r.hormTotal > 0) {
    const hm = Object.entries(r.horm).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    add({ tone: 'orange', emo: '🐜', deco: ['☕', '🍔', '🛍️'], kick: 'Gastos hormiga', t: `Suman ${mxn(r.hormTotal * 12)} al año`,
      b: `El más grande es “${hm[0][0]}”: ${mxn(hm[0][1])} al mes.`, viz: bar(hm.map(([a, v]) => [a, v])),
      act: `${TIPS[hm[0][0]]} Con un 30% menos ahorrarías ${mxn(r.hormTotal * 0.3 * 12)} al año.`, paso: 'Recortar 30% de gastos hormiga', prio: r.hormTotal / r.ing > 0.08 ? 1 : 2 });
  }

  const cot = [];
  if (r.c['Supermercado'] > 0) cot.push(`Súper: planea menú y lista; −10% libera ${mxn(r.c['Supermercado'] * 0.1)}/mes.`);
  const tr = r.trab + r.c['Transporte para despensa'];
  if (tr > 0) cot.push(`Transporte (${mxn(tr)}/mes): agrupa viajes de despensa o compra en línea.`);
  if (r.serv > 0) cot.push(`Servicios (${mxn(r.serv)}/mes): renegocia tu plan de celular e internet.`);
  if (r.viajes > 0) cot.push(`Viajes (${mxn(r.viajes)}/mes): crea una bolsa con aporte mensual y paga en efectivo.`);
  if (r.c['Medicamentos'] > 0) cot.push('Medicinas: pregunta por genéricos y compara farmacias.');
  if (cot.length) add({ tone: 'teal', emo: '🛒', deco: ['🧾', '🚌', '💡'], kick: 'Ajustes del día a día', t: 'Pequeños cambios, gran efecto', b: 'Sin renunciar a lo importante:', viz: { k: 'list', items: cot.slice(0, 3) }, paso: 'Ajustar súper, transporte, servicios y viajes', prio: 3 });

  add({ tone: 'teal', emo: '🛡️', deco: ['🧯', '💧', '✨'], kick: 'Tu colchón', t: `Meta: ${mxn(r.fondoMeta)} de emergencia`,
    b: `Equivale a 3 meses de gastos (lo ideal son 6: ${mxn(r.fondoIdeal)}).` + (r.ahorros > 0 ? ` Ya tienes ${mxn(r.ahorros)}.` : '') + (r.mesesFondo ? ` Con tu ahorro mensual lo logras en ~${Math.ceil(r.mesesFondo)} meses.` : ''),
    act: 'Guárdalo en CETES o en una cuenta remunerada: seguro y disponible.', paso: 'Construir tu fondo de emergencia', prio: 2 });

  const hayDeuda = (r.saldoTarj + r.saldoAuto) > 0;
  const topF = INST.filter(i => i.modal === 'diario' && i.tipo !== 'Banco tradicional' && i.tasa != null).sort((a, b) => b.tasa - a.tasa).slice(0, 3);
  const topB = Math.max(...INST.filter(i => i.tipo === 'Banco tradicional' && i.modal === 'diario' && i.tasa != null).map(i => i.tasa));
  add({ tone: 'green', emo: '🌱', deco: ['🏦', '🐷', '📱'], kick: 'Empieza a ahorrar', t: 'Tu primera cuenta con rendimiento',
    b: `Las SOFIPOs y bancos digitales pagan más que los bancos grandes (que dan hasta ${topB}% en esta lista) y puedes retirar cuando quieras.` + (hayDeuda ? ' Eso sí: primero liquida tus tarjetas.' : ''),
    viz: { k: 'bars', pct: true, rows: topF.map(i => [`${i.n} (tope ${mxn(i.tope || 0)})`, i.tasa]) },
    act: 'Empieza con tu fondo de emergencia en una cuenta de retiro diario. Revisa topes y condiciones antes de depositar.',
    cta: { label: 'Ver cuentas para principiantes', fn: 'beg' }, paso: 'Abrir una cuenta de ahorro con retiro diario', prio: hayDeuda ? 3 : 2 });
  add({ tone: 'purple', emo: '🚀', deco: ['📈', '💹', '✨'], kick: 'Siguiente nivel', t: hayDeuda ? 'Primero deudas, luego inversión' : 'Cuando domines el ahorro, invierte',
    b: hayDeuda ? 'Pagar una tarjeta casi siempre rinde más que cualquier inversión.' : 'Con tu fondo listo, explora CETES y otros instrumentos para metas de 1 a 3 años y retiro.',
    cta: { label: 'Ver CETES y proyección', fn: 'inv' }, paso: 'Invertir con orden: corto, mediano y largo plazo', prio: 4 });

  const pasos = out.filter(s => s.paso && s.prio < 9).sort((a, b) => a.prio - b.prio).slice(0, 3).map(s => s.paso);
  r.pasos = pasos;
  add({ tone: 'green', emo: '🎯', deco: ['✅', '🌟', '💪'], kick: 'Tu plan', t: 'Empieza solo con 3 pasos', b: 'No necesitas hacerlo todo hoy. Empieza por aquí:', viz: { k: 'list', items: pasos.map((p, i) => `${i + 1}. ${p}`) }, cierre: true, prio: 9 });
  return out;
}

function vizHTML(v) {
  if (!v) return '';
  if (v.k === 'big') return `<div class="st-viz"><div class="big">${v.v}</div><div class="cap">${v.cap || ''}</div></div>`;
  if (v.k === 'list') return `<div class="st-viz"><ul style="list-style:none;padding:0">${v.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`;
  if (v.k === 'bars') return `<div class="st-viz">${v.rows.map(([a, b]) => `<div class="row"><span>${esc(a)}</span><div class="trk"><i style="width:${Math.max(3, b / v.max * 100)}%"></i></div><b>${v.pct ? b + '%' : mxn(b)}</b></div>`).join('')}</div>`;
  if (v.k === 'split') { const t = (v.a + v.b) || 1; return `<div class="st-viz"><div class="split"><i style="width:${v.a / t * 100}%;background:#fff"></i><i style="width:${v.b / t * 100}%;background:#86efac"></i></div><div class="lg"><span>⬜ ${v.la}: ${mxn(v.a)}</span><span>🟩 ${v.lb}: ${mxn(v.b)}</span></div></div>`; }
  if (v.k === 'meter') return `<div class="st-viz"><div class="meter"><i style="left:calc(${Math.min(100, v.v * 100 / 60 * 100)}% - 2px)"></i></div><div class="lg"><span>0%</span><span>36% sano</span><span>43% riesgo</span><span>60%+</span></div></div>`;
  return '';
}
function pintarSlide() {
  const s = SL[sIdx], st = $('story'), ult = sIdx === SL.length - 1;
  st.className = `story g-${s.tone}`;
  st.innerHTML = `<div class="st-top"><div class="segs">${SL.map((_, i) => `<i class="${i <= sIdx ? 'on' : ''}"></i>`).join('')}</div><button class="st-x" id="stX" aria-label="Cerrar">✕</button></div>
  <div class="st-body" id="stBody">
    <div class="ilus"><div class="m">${s.emo}</div>${s.deco.map(d => `<span class="d">${d}</span>`).join('')}</div>
    <span class="st-kick">${s.kick}</span><h2>${s.t}</h2><p>${s.b}</p>${vizHTML(s.viz)}
    ${s.act ? `<div class="st-act"><span>✅</span><div>${s.act}</div></div>` : ''}
    ${s.cta ? `<button class="st-cta" id="stCta">${s.cta.label}</button>` : ''}
    ${s.cierre && R.ing ? `<div class="acciones" style="justify-content:center"><button class="st-cta" id="stXls">⬇ Descargar mi Excel</button></div>` : ''}
  </div>
  <div class="st-nav"><button id="stPrev" ${sIdx === 0 ? 'disabled' : ''}>‹ Atrás</button><small>${sIdx + 1} / ${SL.length}</small><button class="go" id="stNext">${ult ? 'Ver mis resultados' : 'Siguiente ›'}</button></div>`;
}
function abrirHistoria() { if (!R) R = analizar(); SL = construirSlides(R); sIdx = 0; if (location.hash !== '#historia') location.hash = 'historia'; else mostrarHistoria(); }
function mostrarHistoria() { if (!SL.length) { if (!R) return; SL = construirSlides(R); } $('story').classList.remove('hidden'); document.body.style.overflow = 'hidden'; pintarSlide(); }
let irArriba = false;
function ocultarHistoria() { $('story').classList.add('hidden'); document.body.style.overflow = ''; if (irArriba) { irArriba = false; $('rview').scrollIntoView({ behavior: 'smooth', block: 'start' }); window.scrollTo({ top: 0, behavior: 'smooth' }); } }
function cerrarHistoria() { if (location.hash === '#historia') history.back(); else ocultarHistoria(); }
function irSlide(d) { const j = sIdx + d; if (j < 0) return; if (j >= SL.length) { irArriba = true; return cerrarHistoria(); } sIdx = j; pintarSlide(); }

/* ================= Eventos ================= */
document.addEventListener('DOMContentLoaded', () => {
  const Qs = new URLSearchParams(location.search);
  if (Qs.get('demo')) S = merge(DEF(), DEMO());
  const card = $('qcard');
  card.addEventListener('input', e => {
    const p = e.target.dataset.p, t = e.target.dataset.t;
    if (p) setP(p, e.target.value);
    else if (t) { const [i, k] = t.split('.'); S.tarjetas.lista[i][k] = e.target.value; }
    else return;
    save(); updLive(); $('err').textContent = '';
  });
  card.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); next(); } });
  card.addEventListener('click', e => {
    const py = e.target.closest('[data-pay]');
    if (py) { setP(py.dataset.pay, py.dataset.v); save(); renderQ(false, false); return; }
    const ch = e.target.closest('[data-ch]');
    if (ch) {
      setP(ch.dataset.ch, ch.dataset.v); save();
      const q = qActual(), auto = q.tipo === 'choice' || ch.dataset.v === 'no';
      if (q.tipo === 'tarjetas' && ch.dataset.v === 'si' && !S.tarjetas.lista.length) S.tarjetas.lista.push({ alias: '', dia: '', saldo: '', pago: '', tasa: '' });
      if (auto) { renderQ(false); setTimeout(next, 220); } else renderQ(false);
      return;
    }
    if (e.target.id === 'addT') { S.tarjetas.lista.push({ alias: '', dia: '', saldo: '', pago: '', tasa: '' }); save(); renderQ(false); card.querySelectorAll('.tj:last-of-type input')[0]?.focus(); }
    const d = e.target.dataset.del; if (d !== undefined) { S.tarjetas.lista.splice(+d, 1); save(); renderQ(false); }
  });
  $('next').onclick = next; $('prev').onclick = prev;
  $('skip').onclick = () => { $('err').textContent = ''; const q = qActual(); if (q.tipo === 'sino' && !getP(q.p + '.si')) setP(q.p + '.si', 'no'); if (q.tipo === 'tarjetas' && !S.tarjetas.si) S.tarjetas.si = 'no'; save(); next(); };
  $('bloques').onclick = e => { const b = e.target.closest('[data-b]'); if (b) irBloque(+b.dataset.b); };
  $('editar').onclick = () => irBloque(0);
  $('excel').onclick = exportar; $('excel2').onclick = exportar;
  $('verHistoria').onclick = abrirHistoria; $('verHistoria0').onclick = abrirHistoria;
  const st = $('story');
  st.addEventListener('click', e => {
    const id = e.target.id;
    if (id === 'stX') cerrarHistoria();
    else if (id === 'stNext') irSlide(1);
    else if (id === 'stPrev') irSlide(-1);
    else if (id === 'stXls') exportar();
    else if (id === 'stCta') { const fn = SL[sIdx].cta.fn; cerrarHistoria(); setTimeout(() => (fn === 'beg' ? $('cBeg') : $('invMonto')).scrollIntoView({ behavior: 'smooth', block: fn === 'beg' ? 'start' : 'center' }), 350); }
  });
  $('begFiltro').addEventListener('click', e => { const b = e.target.closest('[data-bf]'); if (b) { begF = b.dataset.bf; renderBeg(); } });
  $('begMonto').oninput = renderBeg;
  document.addEventListener('keydown', e => {
    if (st.classList.contains('hidden')) return;
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); irSlide(1); }
    else if (e.key === 'ArrowLeft') irSlide(-1);
    else if (e.key === 'Escape') cerrarHistoria();
  });
  let tx = null;
  st.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  st.addEventListener('touchend', e => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 60) irSlide(dx < 0 ? 1 : -1); });
  window.addEventListener('hashchange', () => { if (location.hash === '#historia' && R) mostrarHistoria(); else ocultarHistoria(); });
  if (location.hash === '#historia') history.replaceState(null, '', location.pathname + location.search);
  $('invMonto').oninput = proyectar; $('invTasa').oninput = proyectar;
  $('bkExp').onclick = exportarJSON; $('bkImp').onclick = $('bkImp0').onclick = () => $('jsonFile').click(); $('jsonFile').onchange = e => { if (e.target.files[0]) importarJSON(e.target.files[0]); e.target.value = ''; };
  $('privBtn').onclick = togglePrivado; $('histGuardar').onclick = guardarMes; pintarPriv();
  ['escH', 'escS', 'escI'].forEach(id => $(id).addEventListener('input', pintarEsc));
  $('tema').onclick = ciclarTema; aplicarTema(temaGuardado());
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { if (temaGuardado() === 'auto') aplicarTema('auto'); });
  $('reset').onclick = reiniciar; $('reset2').onclick = reiniciar;
  if (Qs.get('r')) showResults(); else if (Qs.get('q') && Q.some(x => x.id === Qs.get('q'))) { cur = Qs.get('q'); renderQ(); } else { let g = null; try { g = localStorage.getItem(PASO_KEY); } catch (e) { } const q = Q.find(x => x.id === g); if (q && (!q.cond || q.cond(S)) && n(S.ingreso.mensual)) cur = g; renderQ(); }
});
