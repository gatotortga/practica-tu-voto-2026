import reglasData from '@/data/reglas_voto.json';
import type { RegistroTelemetriaBeta } from '@/types/reglas';

export type { RegistroTelemetriaBeta };

export type EntradaTelemetriaBeta = Omit<
  RegistroTelemetriaBeta,
  'session_id_aleatorio' | 'timestamp_iso'
> & {
  session_id_aleatorio?: string;
  timestamp_iso?: string;
};

export interface ResultadoEnvioTelemetria {
  registro: RegistroTelemetriaBeta;
  guardadoLocal: boolean;
  enviadoRemoto: boolean;
}

const STORAGE_KEY = 'practica_voto_beta_registros_v1';
const CAMPOS_PERMITIDOS = reglasData.telemetria_beta_anonima
  .campos_permitidos as ReadonlyArray<keyof RegistroTelemetriaBeta>;

export function generarSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const random = Math.random().toString(16).slice(2, 10);
  const stamp = Date.now().toString(16);
  return `beta-${stamp}-${random}`;
}

/**
 * Construye un registro estricto conteniendo ÚNICAMENTE los 15 campos_permitidos
 * definidos en reglas_voto.json (nunca datos personales ni preferencia política).
 */
function sanitizarRegistro(entrada: EntradaTelemetriaBeta): RegistroTelemetriaBeta {
  const completo: RegistroTelemetriaBeta = {
    session_id_aleatorio: entrada.session_id_aleatorio || generarSessionId(),
    timestamp_iso: entrada.timestamp_iso || new Date().toISOString(),
    grupo_etario: String(entrada.grupo_etario ?? ''),
    area_residencia: String(entrada.area_residencia ?? ''),
    departamento_elegido: String(entrada.departamento_elegido ?? ''),
    idioma_usado: String(entrada.idioma_usado ?? ''),
    modo_accesibilidad: String(entrada.modo_accesibilidad ?? ''),
    intento_1_franja_1_codigo: String(entrada.intento_1_franja_1_codigo ?? ''),
    intento_1_franja_2_codigo: String(entrada.intento_1_franja_2_codigo ?? ''),
    intento_2_franja_1_codigo: String(entrada.intento_2_franja_1_codigo ?? ''),
    intento_2_franja_2_codigo: String(entrada.intento_2_franja_2_codigo ?? ''),
    tiempo_segundos: Number(entrada.tiempo_segundos ?? 0),
    puntaje_claridad_guia_1_5: Number(entrada.puntaje_claridad_guia_1_5 ?? 0),
    puntaje_facilidad_1_5: Number(entrada.puntaje_facilidad_1_5 ?? 0),
    puntaje_utilidad_offline_1_5: Number(entrada.puntaje_utilidad_offline_1_5 ?? 0),
  };

  const sanitizado = {} as Record<keyof RegistroTelemetriaBeta, string | number>;
  for (const campo of CAMPOS_PERMITIDOS) {
    sanitizado[campo] = completo[campo];
  }
  return sanitizado as unknown as RegistroTelemetriaBeta;
}

export function obtenerRegistrosLocales(): RegistroTelemetriaBeta[] {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => sanitizarRegistro(item as EntradaTelemetriaBeta));
  } catch {
    return [];
  }
}

function guardarRegistroLocal(registro: RegistroTelemetriaBeta): boolean {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return false;
  }
  try {
    const existentes = obtenerRegistrosLocales();
    existentes.push(registro);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(existentes));
    return true;
  } catch {
    return false;
  }
}

function obtenerWebhookUrl(): string | undefined {
  const url = import.meta.env?.VITE_BETA_WEBHOOK_URL;
  return typeof url === 'string' && url.trim().length > 0 ? url.trim() : undefined;
}

/**
 * Registra una sesión anónima beta en localStorage y, si existe VITE_BETA_WEBHOOK_URL
 * y hay conexión, la envía por POST con mode: 'no-cors' (compatible con Google Apps Script).
 */
export async function registrarTelemetriaBeta(
  entrada: EntradaTelemetriaBeta,
): Promise<ResultadoEnvioTelemetria> {
  const registro = sanitizarRegistro(entrada);
  const guardadoLocal = guardarRegistroLocal(registro);

  let enviadoRemoto = false;
  const webhookUrl = obtenerWebhookUrl();
  const estaEnLinea = typeof navigator !== 'undefined' ? navigator.onLine : false;

  if (webhookUrl && estaEnLinea && typeof fetch === 'function') {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(registro),
      });
      enviadoRemoto = true;
    } catch {
      enviadoRemoto = false;
    }
  }

  return {
    registro,
    guardadoLocal,
    enviadoRemoto,
  };
}

function escaparCeldaCsv(valor: string | number): string {
  const texto = String(valor ?? '');
  if (/[",\r\n]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

/**
 * Genera y descarga un archivo CSV UTF-8 con todos los registros locales de la prueba piloto.
 */
export function exportarRegistrosCSV(): number {
  const registros = obtenerRegistrosLocales();
  const encabezado = CAMPOS_PERMITIDOS.join(',');
  const filas = registros.map((reg) =>
    CAMPOS_PERMITIDOS.map((campo) => escaparCeldaCsv(reg[campo])).join(','),
  );
  const contenido = `\uFEFF${[encabezado, ...filas].join('\r\n')}\r\n`;

  if (typeof document !== 'undefined' && typeof URL !== 'undefined') {
    const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `practica-voto-beta-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);
  }

  return registros.length;
}
