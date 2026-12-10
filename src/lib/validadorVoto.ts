import reglasData from '@/data/reglas_voto.json';
import type {
  CodigoResultadoVoto,
  ColorSemaforo,
  FranjaId,
  OrganizacionId,
  PuntoTrazo,
  RectCaja,
  ReglaEvaluacionFranja,
  ResultadoEvaluacionFranja,
  TrazoPapeleta,
} from '@/types/reglas';

export type {
  CodigoResultadoVoto,
  ColorSemaforo,
  FranjaId,
  OrganizacionId,
  PuntoTrazo,
  RectCaja,
  ResultadoEvaluacionFranja,
  TrazoPapeleta,
};

export type OrgId = OrganizacionId;
export type CodigoValidacion = CodigoResultadoVoto;
export type Punto = PuntoTrazo;
export type RectRelativo = RectCaja;

export interface Trazo extends TrazoPapeleta {
  franjaId: FranjaId;
}

export type MapaCasillasFranja = Partial<Record<OrganizacionId, RectCaja>>;

export interface GeometriaPapeleta {
  franjas: Partial<Record<FranjaId, RectCaja>>;
  casillas: Record<FranjaId, MapaCasillasFranja>;
}

export interface ResultadoFranja extends ResultadoEvaluacionFranja {
  trazos_validos: number;
}

export interface ResultadoEvaluacionVoto {
  franja_1: ResultadoFranja;
  franja_2: ResultadoFranja;
}

const GEO = reglasData.geometria_validacion;
const REGLAS = GEO.reglas_evaluacion_por_franja as ReglaEvaluacionFranja[];

const REGLAS_POR_CODIGO = new Map<CodigoResultadoVoto, ReglaEvaluacionFranja>(
  REGLAS.map((r) => [r.codigo as CodigoResultadoVoto, r]),
);

const PASO_DENSIFICACION_PX = 3;

function obtenerRegla(codigo: CodigoResultadoVoto): ReglaEvaluacionFranja {
  const regla = REGLAS_POR_CODIGO.get(codigo);
  if (!regla) {
    throw new Error(`Regla de validación no encontrada en reglas_voto.json: ${codigo}`);
  }
  return regla;
}

function construirResultado(
  franjaId: FranjaId,
  codigo: CodigoResultadoVoto,
  trazosValidos: number,
): ResultadoFranja {
  const regla = obtenerRegla(codigo);
  return {
    franjaId,
    codigo: regla.codigo as CodigoResultadoVoto,
    estado: regla.estado,
    color_semaforo: regla.color_semaforo as ColorSemaforo,
    base_legal: regla.base_legal,
    mensaje_pedagogico: regla.mensaje_pedagogico,
    trazos_validos: trazosValidos,
  };
}

/** Calcula la longitud total en píxeles de la polilínea formada por los puntos del trazo. */
export function calcularLongitudTrazo(puntos: readonly PuntoTrazo[]): number {
  let longitud = 0;
  for (let i = 1; i < puntos.length; i += 1) {
    const dx = puntos[i].x - puntos[i - 1].x;
    const dy = puntos[i].y - puntos[i - 1].y;
    longitud += Math.hypot(dx, dy);
  }
  return longitud;
}

/**
 * Densifica un trazo interpolando puntos cada ~3px para que trazos rápidos de ratón,
 * pantallas táctiles o pruebas automatizadas tengan densidad geométrica uniforme.
 */
function densificarTrazo(puntos: readonly PuntoTrazo[]): PuntoTrazo[] {
  if (puntos.length === 0) return [];
  if (puntos.length === 1) return [puntos[0]];

  const resultado: PuntoTrazo[] = [puntos[0]];
  for (let i = 1; i < puntos.length; i += 1) {
    const inicio = puntos[i - 1];
    const fin = puntos[i];
    const dist = Math.hypot(fin.x - inicio.x, fin.y - inicio.y);

    if (dist > PASO_DENSIFICACION_PX) {
      const pasos = Math.ceil(dist / PASO_DENSIFICACION_PX);
      for (let s = 1; s < pasos; s += 1) {
        const t = s / pasos;
        resultado.push({
          x: inicio.x + (fin.x - inicio.x) * t,
          y: inicio.y + (fin.y - inicio.y) * t,
        });
      }
    }
    resultado.push(fin);
  }
  return resultado;
}

function puntoEnRect(p: PuntoTrazo, r: RectCaja, margen = 0): boolean {
  return (
    p.x >= r.x - margen &&
    p.x <= r.x + r.width + margen &&
    p.y >= r.y - margen &&
    p.y <= r.y + r.height + margen
  );
}

function distanciaAlCentro(p: PuntoTrazo, r: RectCaja): number {
  const cx = r.x + r.width / 2;
  const cy = r.y + r.height / 2;
  return Math.hypot(p.x - cx, p.y - cy);
}

/**
 * Mapea un punto a una casilla dentro de la franja:
 * 1) Primero verifica inclusión estricta (para no perdonar invasiones a casillas vecinas).
 * 2) Si no está estrictamente dentro de ninguna casilla, aplica margen_tolerancia_borde_interno_px.
 */
function mapearPuntoACasilla(
  punto: PuntoTrazo,
  casillas: Array<[OrganizacionId, RectCaja]>,
  margenTolerancia: number,
): OrganizacionId | null {
  for (const [orgId, rect] of casillas) {
    if (puntoEnRect(punto, rect, 0)) {
      return orgId;
    }
  }

  let mejorOrg: OrganizacionId | null = null;
  let menorDistancia = Number.POSITIVE_INFINITY;
  for (const [orgId, rect] of casillas) {
    if (puntoEnRect(punto, rect, margenTolerancia)) {
      const d = distanciaAlCentro(punto, rect);
      if (d < menorDistancia) {
        menorDistancia = d;
        mejorOrg = orgId;
      }
    }
  }
  return mejorOrg;
}

interface AnalisisTrazo {
  puntosDensos: PuntoTrazo[];
  conteoPorCasilla: Map<OrganizacionId, number>;
  puntosFuera: number;
  casillaInicio: OrganizacionId | null;
  casillaPrimaria: OrganizacionId | null;
  casillaOrigen: OrganizacionId | null;
}

function analizarTrazo(
  trazo: TrazoPapeleta,
  casillas: Array<[OrganizacionId, RectCaja]>,
  margenTolerancia: number,
): AnalisisTrazo {
  const puntosDensos = densificarTrazo(trazo.puntos);
  const conteoPorCasilla = new Map<OrganizacionId, number>();
  let puntosFuera = 0;
  let casillaInicio: OrganizacionId | null = null;

  for (let i = 0; i < puntosDensos.length; i += 1) {
    const orgId = mapearPuntoACasilla(puntosDensos[i], casillas, margenTolerancia);
    if (i === 0) {
      casillaInicio = orgId;
    }
    if (orgId) {
      conteoPorCasilla.set(orgId, (conteoPorCasilla.get(orgId) ?? 0) + 1);
    } else {
      puntosFuera += 1;
    }
  }

  let casillaPrimaria: OrganizacionId | null = null;
  let maxConteo = 0;
  for (const [orgId, conteo] of conteoPorCasilla.entries()) {
    if (
      conteo > maxConteo ||
      (conteo === maxConteo && orgId === casillaInicio)
    ) {
      maxConteo = conteo;
      casillaPrimaria = orgId;
    }
  }

  return {
    puntosDensos,
    conteoPorCasilla,
    puntosFuera,
    casillaInicio,
    casillaPrimaria,
    casillaOrigen: casillaInicio ?? casillaPrimaria,
  };
}

/** Determina a qué franja pertenece un punto según los rectángulos relativos de ambas franjas. */
export function detectarFranjaDePunto(
  punto: PuntoTrazo,
  franjas: Partial<Record<FranjaId, RectCaja>>,
): FranjaId {
  const r1 = franjas.franja_1;
  const r2 = franjas.franja_2;
  if (r1 && puntoEnRect(punto, r1, 0)) return 'franja_1';
  if (r2 && puntoEnRect(punto, r2, 0)) return 'franja_2';
  if (r1 && r2) {
    const limiteMedio = (r1.y + r1.height + r2.y) / 2;
    return punto.y <= limiteMedio ? 'franja_1' : 'franja_2';
  }
  return 'franja_1';
}

/**
 * Evalúa una sola franja de forma 100% independiente aplicando en orden exacto
 * las prioridades de `geometria_validacion.reglas_evaluacion_por_franja`.
 */
export function evaluarFranja(
  franjaId: FranjaId,
  trazosFranja: readonly TrazoPapeleta[],
  casillasMapa: MapaCasillasFranja,
): ResultadoFranja {
  const trazosValidos = trazosFranja.filter(
    (t) => calcularLongitudTrazo(t.puntos) >= GEO.longitud_minima_trazo_valido_px,
  );

  // Prioridad 1: BLANCO
  if (trazosValidos.length === 0) {
    return construirResultado(franjaId, 'BLANCO', 0);
  }

  const casillasLista = (Object.entries(casillasMapa) as Array<[OrganizacionId, RectCaja | undefined]>)
    .filter((entry): entry is [OrganizacionId, RectCaja] => {
      const rect = entry[1];
      return Boolean(rect && rect.width > 0 && rect.height > 0);
    });

  if (casillasLista.length === 0) {
    return construirResultado(franjaId, 'NULO_FUERA_DE_RECUADRO', trazosValidos.length);
  }

  const analisis = trazosValidos.map((t) =>
    analizarTrazo(t, casillasLista, GEO.margen_tolerancia_borde_interno_px),
  );

  const casillasPrimarias = new Set<OrganizacionId>();
  const casillasOrigen = new Set<OrganizacionId>();
  const casillasMarcadas = new Set<OrganizacionId>();
  let totalPuntos = 0;
  let totalPuntosFuera = 0;
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;

  for (const a of analisis) {
    if (a.casillaPrimaria) {
      casillasPrimarias.add(a.casillaPrimaria);
    }
    if (a.casillaOrigen) {
      casillasOrigen.add(a.casillaOrigen);
    }
    for (const [orgId, conteo] of a.conteoPorCasilla.entries()) {
      if (conteo > 0) {
        casillasMarcadas.add(orgId);
      }
    }
    totalPuntos += a.puntosDensos.length;
    totalPuntosFuera += a.puntosFuera;
    for (const p of a.puntosDensos) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
    }
  }

  // Prioridad 2: NULO_DOBLE_MARCA (trazos separados en distintas casillas)
  if (casillasPrimarias.size > 1 && casillasOrigen.size > 1) {
    return construirResultado(franjaId, 'NULO_DOBLE_MARCA', trazosValidos.length);
  }

  // Prioridad 3: NULO_INVASION_CASILLA (trazo continuo que inicia/pertenece a una casilla e invade otra)
  for (const a of analisis) {
    const casillaBase = a.casillaOrigen;
    if (!casillaBase) continue;
    for (const [orgId, conteo] of a.conteoPorCasilla.entries()) {
      if (orgId !== casillaBase && conteo >= GEO.umbral_invasion_casilla_vecina_puntos) {
        return construirResultado(franjaId, 'NULO_INVASION_CASILLA', trazosValidos.length);
      }
    }
  }

  // Si múltiples casillas tienen marcas principales pero compartían origen, sigue siendo doble marca
  if (casillasPrimarias.size > 1) {
    return construirResultado(franjaId, 'NULO_DOBLE_MARCA', trazosValidos.length);
  }

  // Prioridad 4: NULO_FUERA_DE_RECUADRO
  const ratioFuera = totalPuntos > 0 ? totalPuntosFuera / totalPuntos : 1;
  if (
    ratioFuera > GEO.umbral_trazos_fuera_de_toda_casilla_ratio ||
    casillasMarcadas.size === 0
  ) {
    return construirResultado(franjaId, 'NULO_FUERA_DE_RECUADRO', trazosValidos.length);
  }

  // Prioridad 5: NULO_TRAZO_EXCESIVO_O_EXPRESION
  const anchoPromedioCasilla =
    casillasLista.reduce((acc, [, rect]) => acc + rect.width, 0) / casillasLista.length;
  const anchoTotalTrazoRatio =
    anchoPromedioCasilla > 0 ? (maxX - minX) / anchoPromedioCasilla : 0;

  if (trazosValidos.length >= 6 && anchoTotalTrazoRatio > 1.25) {
    return construirResultado(franjaId, 'NULO_TRAZO_EXCESIVO_O_EXPRESION', trazosValidos.length);
  }

  // Prioridad 6: VALIDO
  const ratioDentro = 1 - ratioFuera;
  const umbralMinDentro = 1 - GEO.porcentaje_maximo_puntos_fuera_casilla_sin_invadir_vecino;
  if (casillasMarcadas.size === 1 && ratioDentro >= umbralMinDentro) {
    return construirResultado(franjaId, 'VALIDO', trazosValidos.length);
  }

  return construirResultado(franjaId, 'NULO_FUERA_DE_RECUADRO', trazosValidos.length);
}

/**
 * Evalúa toda la papeleta manteniendo independencia total entre franja_1 y franja_2 (Art. 161.II).
 */
export function evaluarPapeleta(
  trazos: readonly Trazo[],
  geometria: GeometriaPapeleta,
): ResultadoEvaluacionVoto {
  const trazosF1 = trazos.filter((t) => t.franjaId === 'franja_1');
  const trazosF2 = trazos.filter((t) => t.franjaId === 'franja_2');

  return {
    franja_1: evaluarFranja('franja_1', trazosF1, geometria.casillas.franja_1),
    franja_2: evaluarFranja('franja_2', trazosF2, geometria.casillas.franja_2),
  };
}
