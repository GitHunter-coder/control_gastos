'use strict';
/* Importador de estados de cuenta (CSV / Excel). Todo se procesa en el navegador: el archivo no se envía a ningún lado.
 * Solo se guardan promedios mensuales por categoría. Los pagos a tarjeta se EXCLUYEN para no duplicar gastos. */
const IMPORT = (() => {
  const CATS = {
    super: 'Supermercado', meds: 'Medicamentos', comida: 'Comida fuera o a domicilio', cafe: 'Café, snacks y antojos',
    impulso: 'Compras impulsivas o en línea', subs: 'Suscripciones y apps', transporte: 'Transporte (apps, gasolina, pasajes)',
    luz: 'Luz', agua: 'Agua', gas: 'Gas', internet: 'Internet / TV', celular: 'Celular', viajes: 'Viajes y salidas', otros: 'Otros gastos no necesarios'
  };
  const KEYS = Object.keys(CATS);
  const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  // Orden importa: lo más específico primero
  const REGLAS = [
    ['pago_tdc', /pago\s*(a\s*)?(tarjeta|tdc|t\.?c\.?)|abono\s*(a\s*)?tarjeta|pago\s*de\s*tu\s*tarjeta|pago\s*recibido|gracias\s*por\s*su\s*pago|pago\s*tdc|tarjeta\s*de\s*credito.*pago|pago.*tarjeta\s*de\s*credito/],
    ['intereses', /interes|comision|iva\s*(sobre\s*)?(interes|comision)|anualidad|cargo\s*por\s*(falta|pago\s*tard)/],
    ['luz', /\bcfe\b|comision federal de elec/],
    ['agua', /sacmex|agua\s*(y\s*)?drenaje|\bsapa|interapas|\bsimas\b|\bcaev\b|\bjmas\b/],
    ['gas', /naturgy|gas\s*natural|gas\s*l\.?p|zeta\s*gas|tomza|gasomatico/],
    ['internet', /telmex|izzi|totalplay|megacable|\bdish\b|\bsky\b|infinitum|axtel/],
    ['celular', /telcel|at\s*&\s*t|\batt\b|movistar|unefon|\bbait\b|virgin mobile|\bweex\b|\baltan\b|recarga/],
    ['subs', /netflix|spotify|disney|\bhbo\b|\bmax\b|prime video|amazon prime|youtube|apple\.com\/bill|apple music|icloud|google (one|storage)|paramount|\bvix\b|crunchyroll|smart ?fit|sportcity|gimnasio|\bgym\b|adobe|microsoft|chatgpt|openai|patreon|xbox|playstation|\bpsn\b|nintendo|duolingo|canva/],
    ['comida', /uber\s*eats|ubereats|didi\s*food|rappi|restaurante|restaurant|mcdonald|burger|\bkfc\b|domino|pizza|taqueria|\btacos?\b|sushi|\bvips\b|sanborns|\btoks\b|chili|italianni|wings|carl'?s|subway|little caesars|cocina|fonda|marisco|cenaduria/],
    ['cafe', /starbucks|cafe\b|cafeteria|\boxxo\b|7[ -]?eleven|circle k|dunkin|panaderia|nieves|helado|kiosko|\bextra\b/],
    ['meds', /farmacia|benavides|similares|del ahorro|san pablo|fragua|farmatodo|medic|laboratorio|hospital|clinica|doctor|dental|optica|consulta/],
    ['super', /walmart|wal-?mart|wal mart|aurrera|soriana|chedraui|costco|\bsams\b|sam'?s club|\bheb\b|h-e-b|la comer|city market|superama|alsuper|calimax|smart (&|and) final|abarrotes|\bmercado\b(?! ?(libre|pago))/],
    ['transporte', /\buber\b|\bdidi\b|cabify|indrive|gasolin|pemex|\bshell\b|\bbp\b|mobil|g500|repsol|metrobus|\bmetro\b|suburbano|estacionamiento|parking|caseta|capufe|\biave\b|ecobici|movilidad/],
    ['viajes', /aeromexico|volaris|viva ?aerobus|interjet|airbnb|booking|expedia|despegar|\bhotel|hostal|\bado\b|autobus|primera plus|estrella blanca|trivago|\btour|hertz|\bavis\b|renta de auto/],
    ['impulso', /amazon|mercado ?libre|mercadolibre|shein|\btemu\b|liverpool|coppel|elektra|palacio de hierro|aliexpress|linio|\bzara\b|h&m|pull ?& ?bear|\bnike\b|adidas|best buy|\bsteam\b|cinepolis|cinemex|ticketmaster|apuesta|caliente|codere|playdoit/]
  ];
  const clasificar = d => { for (const [k, re] of REGLAS) if (re.test(d)) return k; return 'sin'; };

  const MESES = { ene: 0, feb: 1, mar: 2, abr: 3, may: 4, jun: 5, jul: 6, ago: 7, sep: 8, set: 8, oct: 9, nov: 10, dic: 11 };
  function parseFecha(v) {
    let d = null;
    if (v instanceof Date) d = v;
    else if (typeof v === 'number' && v > 30000 && v < 80000) d = new Date(Math.round((v - 25569) * 86400000));
    else {
      const s = norm(v); let m;
      if (!s) return null;
      if ((m = s.match(/(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/))) d = new Date(+m[1], +m[2] - 1, +m[3]);
      else if ((m = s.match(/(\d{1,2})[\/\-. ](\d{1,2})[\/\-. ](\d{2,4})/))) { let y = +m[3]; if (y < 100) y += 2000; d = new Date(y, +m[2] - 1, +m[1]); }
      else if ((m = s.match(/(\d{1,2})[\/\-. ]?([a-z]{3})[a-z]*[\/\-. ,]*(\d{2,4})?/)) && MESES[m[2]] !== undefined) { let y = m[3] ? +m[3] : new Date().getFullYear(); if (y < 100) y += 2000; d = new Date(y, MESES[m[2]], +m[1]); }
    }
    return d && !isNaN(d) && d.getFullYear() > 2000 && d.getFullYear() < 2100 ? d : null;
  }
  function parseMonto(v) {
    if (typeof v === 'number') return v;
    let s = String(v ?? '').trim(); if (!s) return null;
    const neg = /^\(.*\)$/.test(s) || /-\s*$/.test(s) || /^\$?\s*-/.test(s);
    s = s.replace(/[^0-9.,]/g, '');
    if (/^\d+,\d{2}$/.test(s)) s = s.replace(',', '.');
    else if (/,\d{2}$/.test(s) && /\./.test(s.slice(0, s.lastIndexOf(',')))) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/,/g, '');
    const x = parseFloat(s); return isFinite(x) ? (neg ? -x : x) : null;
  }
  const H = {
    fecha: /fecha|date/, desc: /descripci|concepto|detalle|movimiento|comercio|establecimiento|referencia|beneficiario|leyenda/,
    cargo: /cargo|retiro|debito|egreso|salida|withdraw/, abono: /abono|deposito|ingreso|entrada|deposit/, monto: /monto|importe|cantidad|valor|amount/
  };
  function detectar(rows) {
    for (let i = 0; i < Math.min(rows.length, 40); i++) {
      const col = {}; rows[i].map(norm).forEach((c, j) => { for (const k in H) if (col[k] === undefined && c && H[k].test(c)) col[k] = j; });
      if (col.desc !== undefined && (col.cargo !== undefined || col.monto !== undefined)) return { fila: i, col };
    }
    return null;
  }
  function extraer(rows, h) {
    const { col } = h, tx = [];
    let signo = 'pos';
    if (col.cargo === undefined) {
      const vals = rows.slice(h.fila + 1).map(r => parseMonto(r[col.monto])).filter(x => x);
      if (vals.length && vals.filter(x => x < 0).length / vals.length >= 0.2) signo = 'neg';
    }
    for (let i = h.fila + 1; i < rows.length; i++) {
      const r = rows[i], o = String(r[col.desc] ?? '').trim(); if (!o) continue;
      const d = norm(o); if (/saldo (inicial|final|anterior)|^total\b/.test(d)) continue;
      let cargo = 0, abono = 0;
      if (col.cargo !== undefined) { cargo = Math.abs(parseMonto(r[col.cargo]) || 0); if (col.abono !== undefined) abono = Math.abs(parseMonto(r[col.abono]) || 0); }
      else { const m = parseMonto(r[col.monto]); if (!m) continue; if (signo === 'neg') { cargo = m < 0 ? -m : 0; abono = m > 0 ? m : 0; } else { cargo = m > 0 ? m : 0; abono = m < 0 ? -m : 0; } }
      if (!cargo && !abono) continue;
      tx.push({ f: col.fecha !== undefined ? parseFecha(r[col.fecha]) : null, d, o, cargo, abono });
    }
    return tx;
  }

  /* ---- Estado ---- */
  let st = { estado: 'subir', tipo: 'credito', cuenta: '', error: '', nombre: '', tx: [], meses: 1, porCat: {}, grupos: {}, asign: {}, ingreso: 0, pagoTdc: 0, intereses: 0, f1: null, f2: null };
  function procesar() {
    const porCat = {}, grupos = {}; let ingreso = 0, pagoTdc = 0, intereses = 0;
    st.tx.forEach(t => {
      if (t.cargo > 0) {
        const cat = clasificar(t.d);
        if (cat === 'pago_tdc') { pagoTdc += t.cargo; return; }
        if (cat === 'intereses') { intereses += t.cargo; return; }
        if (cat === 'sin') {
          const key = t.d.replace(/[0-9]+/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 26) || '(sin descripción)';
          const g = grupos[key] ??= { o: t.o, total: 0, n: 0 }; g.total += t.cargo; g.n++;
        } else porCat[cat] = (porCat[cat] || 0) + t.cargo;
      } else if (t.abono > 0 && st.tipo === 'debito' && /nomina|sueldo|salario|payroll|quincena/.test(t.d)) ingreso += t.abono;
      if (t.abono > 0 && st.tipo === 'credito' && /gracias|pago recibido|su pago|pago (en )?(linea|spei|interbancario|sucursal|ventanilla|app)/.test(t.d)) pagoTdc += t.abono;
    });
    Object.assign(st, { porCat, grupos, ingreso, pagoTdc, intereses });
    const fs = st.tx.map(t => t.f).filter(Boolean);
    st.f1 = fs.length ? new Date(Math.min(...fs)) : null; st.f2 = fs.length ? new Date(Math.max(...fs)) : null;
    st.meses = st.f1 ? Math.max(1, Math.round(((st.f2 - st.f1) / 86400000 + 1) / 30.44 * 2) / 2) : 1;
  }
  function mensual() {
    const out = {}; for (const k in st.porCat) out[k] = st.porCat[k] / st.meses;
    for (const key in st.grupos) { const a = st.asign[key]; if (a && a !== 'ignorar') out[a] = (out[a] || 0) + st.grupos[key].total / st.meses; }
    return out;
  }

  /* ---- Lector de PDF (pdf.js, todo local) ---- */
  const AMT = /(?<![\d.,])[-(]?\$?\s?\d{1,3}(?:,\d{3})*\.\d{2}\)?-?(?:\s?(?:CR|DR))?(?!\d)/gi;
  const AMT1 = new RegExp('^' + AMT.source + '$', 'i');
  const MES3 = { ene: 0, feb: 1, mar: 2, abr: 3, may: 4, jun: 5, jul: 6, ago: 7, sep: 8, set: 8, oct: 9, nov: 10, dic: 11, jan: 0, apr: 3, aug: 7, dec: 11 };
  const montoPDF = s => { const t = s.trim(); return { v: parseFloat(t.replace(/[^0-9.]/g, '')) || 0, neg: /^[-(]/.test(t) || /[-)]$/.test(t) || /CR$/i.test(t) }; };
  const fechaOk = (f, d, m) => f && !isNaN(f) && f.getFullYear() > 2000 && f.getFullYear() < 2100 && f.getDate() === d && f.getMonth() === m;
  function fechaInicio(txt, anio) {
    let m;
    if ((m = txt.match(/^\s*(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})(?=\s)\s*/))) { let y = +m[3]; if (y < 100) y += 2000; const f = new Date(y, +m[2] - 1, +m[1]); return fechaOk(f, +m[1], +m[2] - 1) ? { f, resto: txt.slice(m[0].length) } : null; }
    if ((m = txt.match(/^\s*(\d{1,2})[\/\- ]?([A-Za-z]{3})[A-Za-z]*\.?(?:[\/\-,]\s?(\d{2,4})|\s(20\d{2}))?(?=\s)\s*/)) && MES3[norm(m[2])] !== undefined) {
      let y = m[3] || m[4] ? +(m[3] || m[4]) : anio; if (y < 100) y += 2000; const mes = MES3[norm(m[2])], f = new Date(y, mes, +m[1]);
      return fechaOk(f, +m[1], mes) ? { f, resto: txt.slice(m[0].length) } : null;
    }
    if ((m = txt.match(/^\s*(\d{1,2})\/(\d{1,2})(?=\s)\s*/))) { const f = new Date(anio, +m[2] - 1, +m[1]); return fechaOk(f, +m[1], +m[2] - 1) ? { f, resto: txt.slice(m[0].length) } : null; }
    return null;
  }
  const SALTAR = /pago (minimo|total|para no generar)|monto (minimo|a pagar)|limite de credito|fecha (de )?(corte|limite)|saldo (anterior|inicial|final|total|al corte|promedio|disponible)|^total|resumen|cat sin iva|periodo|pagos? y abonos? del periodo|compras y cargos/;
  const ABONO_TDC = /gracias|pago recibido|su pago|pago (en )?(linea|spei|interbancario|sucursal|ventanilla|app)|abono|bonificaci|devoluci|reembols|cancelaci/;
  const ABONO_DEB = /deposito|abono|nomina|sueldo|recibido|devoluci|reembols|intereses a favor|rendimiento/;
  function movimientosPDF(lineas, tipo) {
    const anios = {}; lineas.slice(0, 80).forEach(l => (l.text.match(/\b20\d{2}\b/g) || []).forEach(a => anios[a] = (anios[a] || 0) + 1));
    const anio = +(Object.keys(anios).sort((a, b) => anios[b] - anios[a])[0] || new Date().getFullYear());
    let cols = null;
    for (const l of lineas) {
      const t = norm(l.text); if (!(/cargo|retiro|debito|egreso/.test(t) && /abono|deposito|ingreso/.test(t))) continue;
      const c = {}; l.items.forEach(i => { const s = norm(i.s), xc = i.x + (i.w || 0) / 2; if (/cargo|retiro|debito|egreso/.test(s) && c.cargo === undefined) c.cargo = xc; else if (/abono|deposito|ingreso/.test(s) && c.abono === undefined) c.abono = xc; else if (/saldo/.test(s) && c.saldo === undefined) c.saldo = xc; });
      if (c.cargo !== undefined && c.abono !== undefined) { cols = c; break; }
    }
    const tx = []; let prevSaldo = null;
    for (const l of lineas) {
      let fi = fechaInicio(l.text, anio); if (!fi) continue;
      const f = fi.f; let resto = fi.resto; const f2 = fechaInicio(resto, anio); if (f2) resto = f2.resto;
      if (SALTAR.test(norm(resto))) continue;
      let ams = l.items.filter(i => AMT1.test(i.s.trim())).map(i => ({ ...montoPDF(i.s), x: i.x + (i.w || 0) / 2 }));
      if (!ams.length) ams = [...resto.matchAll(AMT)].map(m => ({ ...montoPDF(m[0]), x: undefined }));
      if (!ams.length) continue;
      const desc = resto.replace(AMT, ' ').replace(/\$/g, ' ').replace(/\s+/g, ' ').trim();
      if (!/[A-Za-z]{3}/.test(desc)) continue;
      const d = norm(desc); let cargo = 0, abono = 0;
      if (cols && ams.every(a => a.x !== undefined)) {
        ams.forEach(a => { const ks = Object.keys(cols).sort((p, q) => Math.abs(cols[p] - a.x) - Math.abs(cols[q] - a.x)); const k = ks[0]; if (k === 'cargo') cargo += a.v; else if (k === 'abono') abono += a.v; });
      } else if (tipo === 'debito' && ams.length >= 2) {
        const m = ams[0], saldo = ams[ams.length - 1].v;
        if (prevSaldo !== null && Math.abs(Math.abs(saldo - prevSaldo) - m.v) < 0.02) { if (saldo > prevSaldo) abono = m.v; else cargo = m.v; }
        else if (m.neg || ABONO_DEB.test(d)) abono = m.v; else cargo = m.v;
        prevSaldo = saldo;
      } else {
        const a = ams[0];
        if (a.neg || (tipo === 'credito' ? ABONO_TDC : ABONO_DEB).test(d)) abono = a.v; else cargo = a.v;
      }
      if (!cargo && !abono) continue;
      tx.push({ f, d, o: desc, cargo, abono });
    }
    return tx;
  }
  let pdfCargado = null;
  function cargarPDFJS() {
    if (window.pdfjsLib) return Promise.resolve();
    return pdfCargado ??= new Promise((ok, mal) => {
      const s = document.createElement('script'); s.src = 'vendor/pdf.min.js?v=14';
      s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js?v=14'; ok(); };
      s.onerror = () => { pdfCargado = null; mal(new Error('No pude cargar el lector de PDF. Descarga el estado de cuenta en CSV o Excel.')); };
      document.head.appendChild(s);
    });
  }
  async function leerPDF(file, pass) {
    st.error = ''; st.needPass = false; st.estado = 'subir'; st.leyendo = true; renderQ(false, false);
    try {
      await cargarPDFJS();
      const task = pdfjsLib.getDocument({ data: await file.arrayBuffer(), password: pass || undefined, isEvalSupported: false });
      const pdf = await task.promise, lineas = []; let chars = 0;
      for (let p = 1; p <= Math.min(pdf.numPages, 60); p++) {
        const tc = await (await pdf.getPage(p)).getTextContent();
        const its = tc.items.filter(i => i.str && i.str.trim()).map(i => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width }));
        its.sort((a, b) => b.y - a.y || a.x - b.x);
        let cur = null;
        its.forEach(i => { if (!cur || Math.abs(cur.y - i.y) > 2.5) { cur = { y: i.y, items: [] }; lineas.push(cur); } cur.items.push(i); });
      }
      lineas.forEach(l => { l.items.sort((a, b) => a.x - b.x); let t = '', px = null; l.items.forEach(i => { if (px !== null && i.x - px > 1.5) t += ' '; t += i.s; px = i.x + (i.w || 0); }); l.text = t.replace(/\s+/g, ' ').trim(); chars += l.text.length; });
      if (chars < 60) throw new Error('Este PDF parece una imagen escaneada (no tiene texto). Descarga el estado de cuenta en CSV o Excel desde la banca en línea.');
      const tx = movimientosPDF(lineas, st.tipo);
      if (!tx.length) throw new Error('Pude abrir el PDF pero no encontré movimientos con fecha y monto. Revisa que sea el estado de cuenta (no un resumen) o prueba con CSV/Excel.');
      st.nombre = file.name; st.tx = tx; st.asign = {}; st.fuente = 'pdf'; st.pend = null; st.invertido = false; procesar(); st.estado = 'revisar';
    } catch (err) {
      if (err && err.name === 'PasswordException') { st.needPass = true; st.pend = file; st.error = err.code === 2 ? 'La contraseña no es correcta. Intenta de nuevo.' : 'Este PDF tiene contraseña. Escríbela abajo: solo se usa para abrirlo en tu navegador y no se guarda.'; }
      else if (err && err.name === 'InvalidPDFException') st.error = 'El archivo no es un PDF válido o está dañado. Descárgalo de nuevo desde la app de tu banco.';
      else st.error = err.message || 'No pude leer el PDF.';
      st.estado = 'subir';
    }
    st.pass = ''; st.leyendo = false; renderQ(false, false);
  }
  function invertir() { st.tx = st.tx.map(t => ({ ...t, cargo: t.abono, abono: t.cargo })); st.invertido = !st.invertido; st.asign = {}; procesar(); }
  // CSV propio: evita que Excel/SheetJS reinterprete fechas dd/mm como mm/dd
  function parseCSV(texto) {
    const lineas = texto.split(/\r?\n/).filter(l => l.trim()).slice(0, 15);
    const cnt = ch => lineas.reduce((a, l) => a + (l.split(ch).length - 1), 0);
    const delim = cnt(';') > cnt(',') ? ';' : (cnt('\t') > cnt(',') ? '\t' : ',');
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < texto.length; i++) {
      const ch = texto[i];
      if (q) { if (ch === '"') { if (texto[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === delim) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && texto[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  function decodificar(buf) {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^\uFEFF/, ''); }
    catch (e) { return new TextDecoder('windows-1252').decode(buf); }
  }
  function leer(file) {
    st.error = ''; st.fuente = '';
    if (/\.pdf$/i.test(file.name)) { leerPDF(file); return; }
    const fr = new FileReader();
    fr.onload = () => {
      try {
        let rows;
        if (/\.(csv|txt)$/i.test(file.name)) rows = parseCSV(decodificar(fr.result));
        else {
          const wb = XLSX.read(new Uint8Array(fr.result), { type: 'array', cellDates: true });
          rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
        }
        const h = detectar(rows);
        if (!h) throw new Error('No reconocí las columnas. Necesito al menos una columna de descripción y otra de monto (o cargo/abono).');
        const tx = extraer(rows, h);
        if (!tx.length) throw new Error('No encontré movimientos en el archivo.');
        st.nombre = file.name; st.tx = tx; st.asign = {}; procesar(); st.estado = 'revisar';
      } catch (err) { st.error = err.message || 'No pude leer el archivo.'; st.estado = 'subir'; }
      renderQ(false, false);
    };
    fr.readAsArrayBuffer(file);
  }

  /* ---- Aplicar a las respuestas del cuestionario ---- */
  // Varios meses de la MISMA cuenta se promedian; cuentas DISTINTAS se suman (así no se duplica nada)
  function agrupar() {
    const grupos = {};
    S.imp.archivos.forEach((a, i) => {
      const key = a.tipo + '|' + norm(a.cuenta || ('archivo ' + i));
      const g = grupos[key] ??= { tipo: a.tipo, cuenta: a.cuenta || a.nombre, meses: 0, suma: {}, n: 0 };
      g.meses += a.meses; g.n++;
      for (const k in a.cat) g.suma[k] = (g.suma[k] || 0) + a.cat[k] * a.meses;
    });
    return Object.values(grupos);
  }
  function reaplicar() {
    const amt = {}, tdc = {};
    agrupar().forEach(g => { for (const k in g.suma) { const v = g.suma[k] / g.meses; amt[k] = (amt[k] || 0) + v; if (g.tipo === 'credito') tdc[k] = (tdc[k] || 0) + v; } });
    const sem = x => Math.round(x / W);
    const setPay = (pk, keys) => {
      const A = keys.reduce((s, k) => s + (amt[k] || 0), 0), T = keys.reduce((s, k) => s + (tdc[k] || 0), 0), sh = A ? T / A : 0, p = S.pago[pk];
      if (sh < 0.125) { p.m = 'efd'; p.pct = '100'; } else { if (p.m !== 'msi') p.m = 'tdc'; p.pct = String(sh > 0.875 ? 100 : sh > 0.625 ? 75 : sh > 0.375 ? 50 : 25); }
    };
    if (amt.super) { S.semanal.super = sem(amt.super); setPay('super', ['super']); }
    if (amt.meds) { S.semanal.meds = sem(amt.meds); setPay('meds', ['meds']); }
    if (amt.otros) { S.semanal.otros = sem(amt.otros); setPay('otros', ['otros']); }
    ['luz', 'agua', 'gas', 'internet', 'celular'].forEach(k => { if (amt[k]) { S.servicios[k] = Math.round(amt[k]); S.servicios_per[k] = 'mensual'; } });
    if (['luz', 'agua', 'gas', 'internet', 'celular'].some(k => amt[k])) setPay('servicios', ['luz', 'agua', 'gas', 'internet', 'celular']);
    [['comida', 'comida'], ['cafe', 'cafe']].forEach(([k, pk]) => { if (amt[k]) { S.hormiga[k] = { si: 'si', veces: 1, costo: sem(amt[k]) }; setPay(pk, [k]); } });
    if (amt.impulso) { S.hormiga.impulso = { si: 'si', monto: sem(amt.impulso) }; setPay('impulso', ['impulso']); }
    if (amt.subs) { S.hormiga.subs = { si: 'si', monto: amt.subs }; setPay('subs', ['subs']); }
    if (amt.transporte) { if (!S.trabajo.medio || S.trabajo.medio === 'nada') S.trabajo.medio = 'publico'; const d = n(S.trabajo.dias) || 5; S.trabajo.dias = d; S.trabajo.costoDia = Math.round(amt.transporte / (d * W)); setPay('trans_trab', ['transporte']); }
    if (amt.viajes) { S.viajes = { si: 'si', veces: 1, gasto: amt.viajes * 12 }; setPay('viajes', ['viajes']); }
  }
  function aplicar() {
    const m = mensual(), cat = {};
    KEYS.forEach(k => { if (m[k] > 0) cat[k] = Math.round(m[k]); });
    const mismas = new Set(S.imp.archivos.filter(a => a.tipo === st.tipo).map(a => norm(a.cuenta || a.nombre))).size;
    const cuenta = (st.cuenta || '').trim() || `${st.tipo === 'credito' ? 'Tarjeta de crédito' : 'Cuenta de débito'} ${mismas + 1}`;
    S.imp.archivos.push({ nombre: st.nombre, cuenta, tipo: st.tipo, meses: st.meses, cat, pagoTdc: Math.round(st.pagoTdc / st.meses), intereses: Math.round(st.intereses / st.meses), ingreso: Math.round(st.ingreso / st.meses) });
    reaplicar(); save(); st.estado = 'hecho'; st.cuenta = '';
  }

  /* ---- Vistas ---- */
  const fmtF = d => d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
  function archivosHTML() {
    return S.imp.archivos.map((a, i) => `<div class="tj"><h4>📄 ${esc(a.cuenta || a.nombre)} · ${a.tipo === 'credito' ? 'Tarjeta de crédito' : 'Débito'} · ${a.meses} mes(es) <span class="xs">(${esc(a.nombre)})</span><button class="btn sm del" data-imp="quitar" data-i="${i}">Quitar</button></h4></div>`).join('');
  }
  function html() {
    if (st.estado === 'subir') return `
      <div class="drop" data-imp="elegir">📄 <b>Elige tu archivo</b> (PDF, CSV, XLSX o XLS)<br><span class="xs">Se procesa solo en tu navegador. No se envía a ningún servidor.</span>
        <input type="file" id="impFile" accept=".pdf,application/pdf,.csv,.xlsx,.xls,.txt" hidden></div>
      <div class="fld" style="margin-top:14px;max-width:340px"><label>¿De qué cuenta es el archivo?</label>
        <div class="inp"><select data-imp-tipo><option value="credito" ${st.tipo === 'credito' ? 'selected' : ''}>Tarjeta de crédito</option><option value="debito" ${st.tipo === 'debito' ? 'selected' : ''}>Cuenta de débito o nómina</option></select></div></div>
      <div class="fld" style="max-width:340px"><label>Nombre de esta cuenta <span class="opt">(para agrupar meses)</span></label>
        <div class="inp"><input type="text" list="ctas" data-imp-cuenta value="${esc(st.cuenta)}" placeholder="Ej. BBVA azul"></div>
        <datalist id="ctas">${agrupar().map(g => `<option value="${esc(g.cuenta)}">`).join('')}</datalist>
        <span class="xs">Si cargas varios meses de la <b>misma cuenta</b>, usa el mismo nombre: se promedian. Con nombres distintos se suman.</span></div>
      ${st.leyendo ? '<div class="aviso good">⏳ Leyendo el PDF en tu navegador…</div>' : ''}
      ${st.error ? `<div class="aviso">⚠ ${esc(st.error)}</div>` : ''}
      ${st.needPass ? '<div class="fld" style="max-width:340px"><label>Contraseña del PDF</label><div class="inp"><input type="password" data-imp-pass autocomplete="off" placeholder="Contraseña"></div><div class="acciones" style="margin-top:8px"><button class="btn main sm" data-imp="abrir">Abrir PDF</button></div></div>' : ''}
      ${S.imp.archivos.length ? `<div class="aviso good">📚 Llevas <b>${S.imp.archivos.length}</b> archivo(s) cargado(s). Carga el siguiente o termina.</div>` : ''}
      ${archivosHTML()}
      ${S.imp.archivos.length ? '<div class="acciones" style="margin-bottom:12px"><button class="btn sec" data-imp="fin">✅ Ya no cargaré más, continuar</button></div>' : ''}
      <p class="xs">Cómo obtenerlo: en la <b>app de tu banco</b> descarga tu <b>estado de cuenta en PDF</b> y súbelo aquí (también acepta CSV o Excel de la banca en línea). Funciona mejor con 1 a 3 meses. Puedes importar uno de tarjeta y otro de débito. Si prefieres no hacerlo, pulsa <b>Omitir</b>.</p>`;
    if (st.estado === 'hecho') return `<div class="aviso good">✅ <b>Listo.</b> Llené tus respuestas de gastos con el promedio mensual y el método de pago (efectivo/débito o tarjeta). En las siguientes pantallas puedes revisarlas y ajustarlas.</div>
      <h3 style="margin:18px 0 6px">Cuentas cargadas</h3>
      ${agrupar().map(g => `<div class="xs" style="margin-bottom:4px">• <b>${esc(g.cuenta)}</b> (${g.tipo === 'credito' ? 'tarjeta de crédito' : 'débito'}): ${g.n} archivo(s), ${g.meses} mes(es) en total</div>`).join('')}
      ${archivosHTML()}
      <h3 style="margin:20px 0 10px">¿Quieres cargar otro estado de cuenta?</h3>
      <div class="chips sino"><button class="chip" data-imp="otro"><em>➕</em>Sí, cargar otro</button><button class="chip" data-imp="fin"><em>✅</em>No, ya terminé</button></div>
      <p class="xs">Puedes cargar otro mes de la misma cuenta (se promedia) o una cuenta distinta (se suma). Repite hasta que ya no tengas más.</p>`;
    // revisar
    const m = mensual(), rows = Object.entries(m).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const sin = Object.entries(st.grupos).sort((a, b) => b[1].total - a[1].total).slice(0, 8);
    const opts = ['<option value="">— elegir —</option>', ...KEYS.map(k => `<option value="${k}">${CATS[k]}</option>`), '<option value="ignorar">Ignorar (no es gasto)</option>'].join('');
    return `<p class="qh">Encontré <b>${st.tx.length}</b> movimientos${st.f1 ? ` del ${fmtF(st.f1)} al ${fmtF(st.f2)}` : ''}.</p>
      <div class="fld" style="max-width:340px"><label>Nombre de esta cuenta</label><div class="inp"><input type="text" data-imp-cuenta value="${esc(st.cuenta)}" placeholder="Ej. BBVA azul"></div></div>
      <div class="fld" style="max-width:260px"><label>Meses que cubre el archivo</label><div class="inp"><input type="number" min="0.5" step="0.5" data-imp-meses value="${st.meses}"></div></div>
      <table><thead><tr><th>Categoría</th><th class="r">Promedio al mes</th></tr></thead><tbody>${rows.map(([k, v]) => `<tr><td>${CATS[k]}</td><td class="r">${mxn(v)}</td></tr>`).join('') || '<tr><td colspan="2">No se clasificó ningún gasto.</td></tr>'}</tbody></table>
      ${st.pagoTdc ? `<div class="aviso good">🔗 Detecté ${mxn(st.pagoTdc / st.meses)} al mes de pagos a tarjetas: no se cuentan como gasto para <b>no duplicar</b>.</div>` : ''}
      ${st.intereses ? `<div class="aviso">💸 Pagas cerca de ${mxn(st.intereses / st.meses)} al mes en intereses y comisiones (no se cuenta como gasto del hogar).</div>` : ''}
      ${st.fuente === 'pdf' ? `<div class="aviso">📄 PDF leído en tu navegador. Revisa los movimientos antes de agregarlo. <button class="btn sm sec" data-imp="invertir">↔ Invertir cargos y abonos</button></div>` : ''}
      ${st.ingreso ? `<div class="banner">💼 Ingreso por nómina detectado: ≈ ${mxn(st.ingreso / st.meses)} al mes. <button class="btn sm sec" data-imp="ingreso">Usar como mi ingreso</button></div>` : ''}
      ${sin.length ? `<h4 style="margin:16px 0 6px">Movimientos sin clasificar (asigna los más grandes)</h4><table><thead><tr><th>Descripción</th><th class="r">Total</th><th>Categoría</th></tr></thead><tbody>${sin.map(([k, g]) => `<tr><td>${esc(g.o)}${g.n > 1 ? ` <span class="xs">(${g.n} mov.)</span>` : ''}</td><td class="r">${mxn(g.total)}</td><td><div class="inp"><select data-imp-asig="${esc(k)}">${opts.replace(`value="${st.asign[k] || ''}"`, `value="${st.asign[k] || ''}" selected`)}</select></div></td></tr>`).join('')}</tbody></table>` : ''}
      <details class="por" style="margin-top:14px"><summary>Ver los ${st.tx.length} movimientos que leí</summary><div style="overflow-x:auto;max-height:320px"><table><thead><tr><th>Fecha</th><th>Descripción</th><th class="r">Cargo</th><th class="r">Abono</th></tr></thead><tbody>${st.tx.slice(0, 200).map(t => `<tr><td>${t.f ? fmtF(t.f) : '—'}</td><td>${esc(t.o)}</td><td class="r">${t.cargo ? mxn(t.cargo) : ''}</td><td class="r">${t.abono ? mxn(t.abono) : ''}</td></tr>`).join('')}</tbody></table></div><p class="xs">${st.tx.length > 200 ? 'Se muestran los primeros 200. ' : ''}Si algo se leyó mal, descarga el estado de cuenta en CSV o Excel.</p></details>
      <div class="acciones" style="margin-top:16px"><button class="btn main" data-imp="aplicar">Agregar a mi análisis</button><button class="btn sec" data-imp="cancelar">Cancelar</button></div>`;
  }

  /* ---- Eventos ---- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-imp]'); if (!b) return;
    const a = b.dataset.imp;
    if (a === 'elegir') { document.getElementById('impFile').click(); return; }
    if (a === 'fin') { next(); return; }
    if (a === 'invertir') { invertir(); renderQ(false, false); return; }
    if (a === 'abrir') { if (st.pend) leerPDF(st.pend, st.pass); return; }
    if (a === 'aplicar') aplicar();
    else if (a === 'cancelar' || a === 'otro') st.estado = 'subir';
    else if (a === 'ingreso') { S.ingreso.mensual = Math.round(st.ingreso / st.meses); save(); b.textContent = '✔ Aplicado'; b.disabled = true; updLive(); return; }
    else if (a === 'quitar') { S.imp.archivos.splice(+b.dataset.i, 1); reaplicar(); save(); }
    renderQ(false, false);
  });
  document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.impCuenta !== undefined) st.cuenta = e.target.value; if (e.target.dataset && e.target.dataset.impPass !== undefined) st.pass = e.target.value; });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'impFile' && t.files[0]) leer(t.files[0]);
    else if (t.dataset.impTipo !== undefined) st.tipo = t.value;
    else if (t.dataset.impMeses !== undefined) { st.meses = Math.max(0.5, parseFloat(t.value) || 1); renderQ(false, false); }
    else if (t.dataset.impAsig !== undefined) { st.asign[t.dataset.impAsig] = t.value; renderQ(false, false); }
  });
  return { html, clasificar, parseMonto, parseFecha, movimientosPDF, fechaInicio };
})();
