import type { Partido } from '../api/types';

/** "/Date(1773511200000)/" → Date */
export function parseNetDate(s: string | null | undefined): Date | null {
  const m = /\/Date\((-?\d+)\)\//.exec(s ?? '');
  return m ? new Date(Number(m[1])) : null;
}

/** "14/03/2026" + "18:00:00" → Date (hora local de Argentina) */
export function fechaPartido(p: Pick<Partido, 'Fecha' | 'Hora' | 'FechaHora'>): Date | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(p.Fecha ?? '');
  if (m) {
    const [hh = '0', mm = '0'] = (p.Hora ?? '').split(':');
    return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(hh), Number(mm));
  }
  return parseNetDate(p.FechaHora);
}

const fmtDia = new Intl.DateTimeFormat('es-AR', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtHora = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function diaCorto(d: Date | null): string {
  return d ? fmtDia.format(d).replace('.', '') : 'Sin fecha';
}
export function hora(d: Date | null): string {
  return d && (d.getHours() || d.getMinutes()) ? fmtHora.format(d) : '';
}

/** "MARTINEZ MOSQUERA, FACUNDO" → "Facundo Martinez Mosquera" */
export function nombrePersona(s: string | null | undefined): string {
  if (!s) return '';
  const [ap, nom] = s.split(',').map((x) => x.trim());
  return titleCase(nom ? `${nom} ${ap}` : ap);
}

const MINUS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e']);
export function titleCase(s: string | null | undefined): string {
  if (!s) return '';
  return s
    .toLowerCase()
    .split(/(\s+|-|\/|\()/)
    .map((w, i) => (i > 0 && MINUS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join('')
    .replace(/\b(Cabb|Cab|Fba|Ii|Iii|Iv|Apb|Abp|Acb|Lnb|Lfb|Tfn|Febamba|Fbpba|Afmb|Abb|Fbm|Ucb|Cpb)\b/g, (m) => m.toUpperCase())
    .replace(/\b(U)(\d{2})\b/gi, (_, u, n) => u.toUpperCase() + n)
    .replace(/\b3x3\b/gi, '3x3')
    .replace(/(["'(])([a-z])(["')])/g, (_, a, l, b) => a + l.toUpperCase() + b);
}

export function num(v: unknown, dec = 1): string {
  const n = typeof v === 'string' ? parseFloat(v) : (v as number);
  if (n == null || Number.isNaN(n)) return '–';
  return Number.isInteger(n) ? String(n) : n.toFixed(dec).replace('.', ',');
}

export function pct(a: number, b: number): string {
  return b ? `${Math.round((a / b) * 100)}%` : '–';
}

export type EstadoCorto = 'final' | 'vivo' | 'proximo' | 'otro';
/**
 * Normaliza el estado. "Comenzado" se toma como en vivo solo si el partido es de las últimas 4 h;
 * si es más viejo es un acta que quedó sin cerrar.
 */
export function estadoPartido(estado: string, fecha?: Date | null): EstadoCorto {
  const e = (estado ?? '').toLowerCase();
  if (e.startsWith('termin') || e.startsWith('finaliz')) return 'final';
  if (e.includes('no comenz') || e.includes('pendiente') || e.includes('sin comenz')) return 'proximo';
  if (e.includes('vivo') || e.includes('juego') || e.includes('curso') || e.includes('comenz')) {
    if (fecha && Date.now() - fecha.getTime() > 4 * 3600_000) return 'otro';
    return 'vivo';
  }
  return 'otro';
}

/** "Libre" = fecha libre (el equipo no juega). */
export function esLibre(p: Pick<Partido, 'NombreEquipoLocal' | 'NombreEquipoVisitante'>): boolean {
  return [p.NombreEquipoLocal, p.NombreEquipoVisitante].some((n) => /^\s*libre\s*$/i.test(n ?? ''));
}

function tieneResultado(p: Partido): boolean {
  const l = Number(p.Resultados?.ResultadoLocal), v = Number(p.Resultados?.ResultadoVisitante);
  return l > 0 || v > 0;
}

/**
 * Separa en jugados (más reciente primero), en vivo y próximos (más cercano primero).
 * Las fechas libres no cuentan. Un partido "No comenzado" con fecha de hace más de un día
 * no es próximo: quedó sin cargar o se suspendió (va a `sinResultado`).
 */
export function separarPartidos<T extends Partido>(ps: T[]) {
  const ahora = Date.now();
  const AYER = ahora - 24 * 3600_000;
  const con = ps.filter((p) => !esLibre(p)).map((p) => {
    const d = fechaPartido(p);
    return { p, d, t: d?.getTime(), e: estadoPartido(p.Estado, d) };
  });
  const jugados: typeof con = [], vivos: typeof con = [], proximos: typeof con = [], sinResultado: typeof con = [];
  for (const x of con) {
    if (x.e === 'vivo') vivos.push(x);
    else if (x.e === 'final' || tieneResultado(x.p)) jugados.push(x);
    else if (x.t == null || x.t >= AYER) proximos.push(x);
    else sinResultado.push(x);
  }
  const desc = (a: typeof con[0], b: typeof con[0]) => (b.t ?? 0) - (a.t ?? 0);
  const asc = (a: typeof con[0], b: typeof con[0]) => (a.t ?? Infinity) - (b.t ?? Infinity);
  return {
    jugados: jugados.sort(desc).map((x) => x.p),
    vivos: vivos.map((x) => x.p),
    proximos: proximos.sort(asc).map((x) => x.p),
    sinResultado: sinResultado.sort(desc).map((x) => x.p),
  };
}

const PREFIJOS_CLUB = /^(club\s+)?(atl[eé]tico\s+|social\s+|deportivo\s+|y\s+|cultural\s+|sportivo\s+|recreativo\s+|biblioteca\s+|asociaci[oó]n\s+)+/i;

/** "CLUB ATLETICO Y SOCIAL SAN BENITO 'A'" → "San Benito 'A'" (para filas angostas). */
export function nombreCorto(nombre: string | null | undefined): string {
  if (!nombre) return '';
  const sin = nombre.replace(PREFIJOS_CLUB, '').trim();
  return titleCase(sin.length >= 3 ? sin : nombre);
}

/** Parte que distingue a un equipo dentro de su club: "'A'", "B", "Azul"… o "" si es el único. */
export function sufijoEquipo(nombreEquipo: string, nombreClub: string): string {
  const e = nombreEquipo.trim().toUpperCase(), c = nombreClub.trim().toUpperCase();
  const resto = e.startsWith(c) ? e.slice(c.length) : '';
  return resto.replace(/['"()]/g, ' ').trim();
}

/** "TORNEO APB CLAUSURA 2026" → "Clausura 2026"; si no reconoce, el nombre completo. */
export function torneoCorto(comp: string | null | undefined): string {
  if (!comp) return '';
  const m = /(apertura|clausura|anual|oficial|copa[^0-9]*|liga[^0-9]*|torneo[^0-9]*)\s*(\d{4})?/i.exec(comp);
  if (m && /apertura|clausura|anual|oficial/i.test(m[1])) return titleCase(`${m[1]} ${m[2] ?? ''}`.trim());
  return titleCase(comp);
}

/** Récord G-P de un equipo a partir de sus partidos terminados. */
export function recordDe(ps: Partido[], nombre: string) {
  let g = 0, p = 0;
  const n = nombre.trim().toUpperCase();
  for (const x of ps) {
    if (estadoPartido(x.Estado) !== 'final' || !x.Resultados) continue;
    const l = Number(x.Resultados.ResultadoLocal), v = Number(x.Resultados.ResultadoVisitante);
    if (!Number.isFinite(l) || !Number.isFinite(v) || l === v || (!l && !v)) continue;
    const esLocal = x.NombreEquipoLocal?.trim().toUpperCase() === n;
    if ((l > v) === esLocal) g++; else p++;
  }
  return { g, p };
}
