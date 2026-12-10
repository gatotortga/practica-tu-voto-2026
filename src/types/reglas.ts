export type PantallaId =
  | 'bienvenida_privacidad'
  | 'filtro_territorial'
  | 'priming_procedimental'
  | 'simulador_papeleta'
  | 'diagnostico_resultado'
  | 'cierre_usabilidad_beta';

export type FranjaId = 'franja_1' | 'franja_2';

export type OrganizacionId = 'ORG_A' | 'ORG_B' | 'ORG_C' | 'ORG_D';

export type CodigoResultadoVoto =
  | 'BLANCO'
  | 'NULO_DOBLE_MARCA'
  | 'NULO_INVASION_CASILLA'
  | 'NULO_FUERA_DE_RECUADRO'
  | 'NULO_TRAZO_EXCESIVO_O_EXPRESION'
  | 'VALIDO';

export type ColorSemaforo = 'gray' | 'red' | 'green';

export type IdiomaInterfaz = 'castellano' | 'quechua' | 'aymara' | 'guarani';

export type EscalaFuente = 'normal' | 'grande' | 'extra_grande';

export type RespuestaJurado = 'VALIDO' | 'NULO' | 'BLANCO' | 'VALIDO_PARCIAL';

export type TipoSvgJurado =
  | 'x_limpia'
  | 'circulo_interno'
  | 'punto_o_check'
  | 'roce_borde'
  | 'invasion_vecino'
  | 'doble_marca'
  | 'voto_cruzado'
  | 'mixto_nulo_valido'
  | 'frase_ofensiva'
  | 'blanco';

export interface MetaSistema {
  nombre_sistema: string;
  version: string;
  base_normativa: string[];
  requisitos_tecnicos: {
    arquitectura: string;
    peso_maximo_objetivo_mb: number;
    procesamiento_trazos: string;
    sin_backend_obligatorio: boolean;
  };
}

export interface ConsentimientoBeta {
  titulo: string;
  texto: string;
  casilla_obligatoria: string;
}

export interface MensajesClave {
  aviso_privacidad_institucional: string;
  consentimiento_beta_academica: ConsentimientoBeta;
  aclaracion_valor_estadistico: string;
  advertencia_post_voto_secreto: string;
}

export interface PantallaFlujo {
  orden: number;
  id: PantallaId | string;
  titulo: string;
  componentes?: string[];
  fundamento?: string;
  reglas_visuales?: string[];
}

export interface ReglaEvaluacionFranja {
  prioridad: number;
  codigo: CodigoResultadoVoto | string;
  condicion: string;
  color_semaforo: ColorSemaforo | string;
  estado: string;
  base_legal: string;
  mensaje_pedagogico: string;
}

export interface GeometriaValidacion {
  unidad: string;
  franjas_independientes: boolean;
  margen_tolerancia_borde_interno_px: number;
  longitud_minima_trazo_valido_px: number;
  porcentaje_maximo_puntos_fuera_casilla_sin_invadir_vecino: number;
  umbral_invasion_casilla_vecina_puntos: number;
  umbral_trazos_fuera_de_toda_casilla_ratio: number;
  reglas_evaluacion_por_franja: ReglaEvaluacionFranja[];
}

export interface CausalNoGrafica {
  id: string;
  titulo: string;
  base_legal: string;
  instruccion: string;
}

export interface DepartamentoBeta {
  id: string;
  nombre: string;
  idioma_sugerido: IdiomaInterfaz | string;
  circunscripciones: string[];
}

export interface FranjaInfo {
  id: FranjaId | string;
  nombre: string;
}

export interface OrganizacionFicticia {
  id: OrganizacionId | string;
  sigla: string;
  nombre: string;
  color: string;
  candidato_f1: string;
  candidato_f2: string;
}

export interface DatosFicticiosBeta {
  departamentos: DepartamentoBeta[];
  franjas: FranjaInfo[];
  organizaciones_ficticias: OrganizacionFicticia[];
}

export interface CasoJurado {
  id: string;
  descripcion: string;
  tipo_svg: TipoSvgJurado | string;
  respuesta_correcta: RespuestaJurado | string;
  explicacion: string;
}

export interface ModoJuradoCasos {
  fundamento: string;
  casos: CasoJurado[];
}

export interface IdiomaTexto {
  etiqueta: string;
  saludo: string;
}

export interface AccesibilidadEIdiomas {
  alto_contraste: boolean;
  escalas_fuente: (EscalaFuente | string)[];
  lectura_voz_web_speech_api: boolean;
  idiomas_interfaz: Record<IdiomaInterfaz, IdiomaTexto>;
}

export interface TelemetriaBetaConfig {
  activa_solo_en_beta: boolean;
  endpoint_env_var: string;
  respaldo_offline: string;
  campos_permitidos: string[];
  campos_prohibidos: string[];
}

export interface ReglasVoto {
  meta: MetaSistema;
  mensajes_clave: MensajesClave;
  flujo_pantallas: PantallaFlujo[];
  geometria_validacion: GeometriaValidacion;
  causales_no_graficas_priming: CausalNoGrafica[];
  datos_ficticios_beta: DatosFicticiosBeta;
  modo_jurado_casos: ModoJuradoCasos;
  accesibilidad_e_idiomas: AccesibilidadEIdiomas;
  telemetria_beta_anonima: TelemetriaBetaConfig;
}

export interface PuntoTrazo {
  x: number;
  y: number;
}

export interface TrazoPapeleta {
  id: string;
  franjaId?: FranjaId;
  puntos: PuntoTrazo[];
}

export interface RectCaja {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RectCasilla extends RectCaja {
  franjaId: FranjaId;
  organizacionId: OrganizacionId;
}

export interface ResultadoEvaluacionFranja {
  franjaId: FranjaId;
  codigo: CodigoResultadoVoto;
  color_semaforo: ColorSemaforo;
  estado: string;
  base_legal: string;
  mensaje_pedagogico: string;
}

export interface RegistroTelemetriaBeta {
  session_id_aleatorio: string;
  timestamp_iso: string;
  grupo_etario: string;
  area_residencia: string;
  departamento_elegido: string;
  idioma_usado: IdiomaInterfaz | string;
  modo_accesibilidad: string;
  intento_1_franja_1_codigo: CodigoResultadoVoto | string;
  intento_1_franja_2_codigo: CodigoResultadoVoto | string;
  intento_2_franja_1_codigo: CodigoResultadoVoto | string;
  intento_2_franja_2_codigo: CodigoResultadoVoto | string;
  tiempo_segundos: number;
  puntaje_claridad_guia_1_5: number;
  puntaje_facilidad_1_5: number;
  puntaje_utilidad_offline_1_5: number;
}
