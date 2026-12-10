import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Eraser, PenLine, Trash2, Volume2 } from 'lucide-react';
import reglasData from '@/data/reglas_voto.json';
import { cn } from '@/lib/utils';
import {
  detectarFranjaDePunto,
  evaluarPapeleta,
  type GeometriaPapeleta,
  type MapaCasillasFranja,
  type ResultadoEvaluacionVoto,
  type Trazo,
} from '@/lib/validadorVoto';
import type {
  FranjaId,
  FranjaInfo,
  OrganizacionFicticia,
  OrganizacionId,
  PuntoTrazo,
  RectCaja,
} from '@/types/reglas';

export interface PapeletaCanvasProps {
  intentoActual?: 1 | 2;
  departamentoNombre?: string;
  circunscripcion?: string;
  deshabilitado?: boolean;
  onEvaluar: (resultado: ResultadoEvaluacionVoto) => void;
  onEscucharInstrucciones?: () => void;
  onTrazosChange?: (conteoPorFranja: Record<FranjaId, number>) => void;
  className?: string;
}

const FRANJAS = reglasData.datos_ficticios_beta.franjas as FranjaInfo[];
const ORGANIZACIONES = reglasData.datos_ficticios_beta
  .organizaciones_ficticias as OrganizacionFicticia[];

const COLOR_TRAZO = '#0f172a';
const GROSOR_TRAZO_PX = 4;

function toRectCaja(domRect: DOMRect, canvasRect: DOMRect): RectCaja {
  return {
    x: domRect.left - canvasRect.left,
    y: domRect.top - canvasRect.top,
    width: domRect.width,
    height: domRect.height,
  };
}

function dibujarTrazoEnContexto(
  ctx: CanvasRenderingContext2D,
  puntos: readonly PuntoTrazo[],
): void {
  if (puntos.length === 0) return;

  ctx.strokeStyle = COLOR_TRAZO;
  ctx.fillStyle = COLOR_TRAZO;
  ctx.lineWidth = GROSOR_TRAZO_PX;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (puntos.length === 1) {
    ctx.beginPath();
    ctx.arc(puntos[0].x, puntos[0].y, GROSOR_TRAZO_PX / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(puntos[0].x, puntos[0].y);
  for (let i = 1; i < puntos.length; i += 1) {
    ctx.lineTo(puntos[i].x, puntos[i].y);
  }
  ctx.stroke();
}

export const PapeletaCanvas: React.FC<PapeletaCanvasProps> = ({
  intentoActual = 1,
  departamentoNombre,
  circunscripcion,
  deshabilitado = false,
  onEvaluar,
  onEscucharInstrucciones,
  onTrazosChange,
  className,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const franjaRefs = useRef<Partial<Record<FranjaId, HTMLDivElement | null>>>({});
  const casillaRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [trazos, setTrazos] = useState<Trazo[]>([]);
  const activeStrokeRef = useRef<Trazo | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const dprRef = useRef<number>(1);

  const conteoPorFranja = useMemo(() => {
    let franja1 = 0;
    let franja2 = 0;
    for (const t of trazos) {
      if (t.franjaId === 'franja_1') franja1 += 1;
      else franja2 += 1;
    }
    return { franja_1: franja1, franja_2: franja2 };
  }, [trazos]);

  useEffect(() => {
    onTrazosChange?.(conteoPorFranja);
  }, [conteoPorFranja, onTrazosChange]);

  // Reinicia los trazos al cambiar de intento (p. ej. Intento 1 -> Intento 2)
  useEffect(() => {
    setTrazos([]);
    activeStrokeRef.current = null;
    activePointerIdRef.current = null;
  }, [intentoActual]);

  const medirGeometria = useCallback((): GeometriaPapeleta => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return {
        franjas: {},
        casillas: { franja_1: {}, franja_2: {} },
      };
    }

    const canvasRect = canvas.getBoundingClientRect();
    const franjas: Partial<Record<FranjaId, RectCaja>> = {};
    const casillas: Record<FranjaId, MapaCasillasFranja> = {
      franja_1: {},
      franja_2: {},
    };

    for (const f of FRANJAS) {
      const franjaId = f.id as FranjaId;
      const franjaEl = franjaRefs.current[franjaId];
      if (franjaEl) {
        franjas[franjaId] = toRectCaja(franjaEl.getBoundingClientRect(), canvasRect);
      }

      for (const org of ORGANIZACIONES) {
        const orgId = org.id as OrganizacionId;
        const casillaEl = casillaRefs.current[`${franjaId}-${orgId}`];
        if (casillaEl) {
          casillas[franjaId][orgId] = toRectCaja(
            casillaEl.getBoundingClientRect(),
            canvasRect,
          );
        }
      }
    }

    return { franjas, casillas };
  }, []);

  const redibujarCanvas = useCallback(
    (listaTrazos: readonly Trazo[], trazoActivo: Trazo | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = dprRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

      for (const trazo of listaTrazos) {
        dibujarTrazoEnContexto(ctx, trazo.puntos);
      }
      if (trazoActivo) {
        dibujarTrazoEnContexto(ctx, trazoActivo.puntos);
      }
    },
    [],
  );

  // Sincroniza dimensiones físicas del canvas con DPR y ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const actualizarTamano = () => {
      const rect = container.getBoundingClientRect();
      const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
      dprRef.current = dpr;

      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      redibujarCanvas(trazos, activeStrokeRef.current);
    };

    actualizarTamano();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(actualizarTamano);
      observer.observe(container);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', actualizarTamano);
    return () => window.removeEventListener('resize', actualizarTamano);
  }, [redibujarCanvas, trazos]);

  useEffect(() => {
    redibujarCanvas(trazos, activeStrokeRef.current);
  }, [trazos, redibujarCanvas]);

  const obtenerPuntoRelativo = (e: React.PointerEvent<HTMLCanvasElement>): PuntoTrazo => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (deshabilitado) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Algunos eventos sintéticos de prueba pueden no admitir pointer capture
    }

    const punto = obtenerPuntoRelativo(e);
    const geometria = medirGeometria();
    const franjaId = detectarFranjaDePunto(punto, geometria.franjas);

    const nuevoTrazo: Trazo = {
      id: `trazo-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
      franjaId,
      puntos: [punto],
    };

    activePointerIdRef.current = e.pointerId;
    activeStrokeRef.current = nuevoTrazo;
    redibujarCanvas(trazos, nuevoTrazo);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (deshabilitado) return;
    const activo = activeStrokeRef.current;
    if (!activo || activePointerIdRef.current !== e.pointerId) return;

    e.preventDefault();
    const punto = obtenerPuntoRelativo(e);
    const ultimo = activo.puntos[activo.puntos.length - 1];
    if (ultimo && Math.hypot(punto.x - ultimo.x, punto.y - ultimo.y) < 1) {
      return;
    }

    activo.puntos.push(punto);
    redibujarCanvas(trazos, activo);
  };

  const finalizarTrazo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const activo = activeStrokeRef.current;
    if (!activo || activePointerIdRef.current !== e.pointerId) return;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignorar si la captura ya fue liberada
    }

    activeStrokeRef.current = null;
    activePointerIdRef.current = null;

    const finalizado = {
      ...activo,
      puntos: [...activo.puntos],
    };
    setTrazos((prev) => [...prev, finalizado]);
  };

  const handleBorrarFranja = (franjaId: FranjaId) => {
    activeStrokeRef.current = null;
    activePointerIdRef.current = null;
    setTrazos((prev) => prev.filter((t) => t.franjaId !== franjaId));
  };

  const handleLimpiarTodo = () => {
    activeStrokeRef.current = null;
    activePointerIdRef.current = null;
    setTrazos([]);
  };

  const handleEscuchar = () => {
    if (onEscucharInstrucciones) {
      onEscucharInstrucciones();
      return;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const mensaje = new SpeechSynthesisUtterance(
        'Papeleta de práctica con dos franjas horizontales independientes. Haz una sola marca clara dentro del recuadro blanco de tu preferencia en cada franja y luego presiona Evaluar mi voto.',
      );
      mensaje.lang = 'es-BO';
      window.speechSynthesis.speak(mensaje);
    }
  };

  const handleEvaluar = () => {
    const geometria = medirGeometria();
    const resultado = evaluarPapeleta(trazos, geometria);
    onEvaluar(resultado);
  };

  return (
    <div className={cn('space-y-4', className)}>
      {/* Encabezado de contexto de la papeleta */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs sm:text-sm">
        <div className="flex items-center gap-2 font-medium text-slate-800">
          <PenLine className="h-4 w-4 shrink-0 text-slate-700" aria-hidden="true" />
          <span>
            Papeleta Única de Práctica — Intento {intentoActual}
            {departamentoNombre ? ` · ${departamentoNombre}` : ''}
            {circunscripcion ? ` (${circunscripcion})` : ''}
          </span>
        </div>
        <span className="text-slate-600">
          Trazos: F1 ({conteoPorFranja.franja_1}) · F2 ({conteoPorFranja.franja_2})
        </span>
      </div>

      {/* Contenedor de papeleta con 2 franjas x 4 columnas y canvas superpuesto */}
      <div
        ref={containerRef}
        className="relative select-none overflow-hidden rounded-xl border-2 border-slate-800 bg-slate-100 p-2 shadow-sm sm:p-4"
      >
        <div className="space-y-4 sm:space-y-5">
          {FRANJAS.map((franja, franjaIndex) => {
            const franjaId = franja.id as FranjaId;
            return (
              <div
                key={franjaId}
                ref={(el) => {
                  franjaRefs.current[franjaId] = el;
                }}
                data-testid={`franja-${franjaId}`}
                className="rounded-lg border border-slate-400 bg-white/95 p-2 shadow-xs sm:p-3"
              >
                {/* Encabezado / margen superior evaluable como zona fuera de recuadro */}
                <div
                  data-testid={`franja-header-${franjaId}`}
                  className="mb-2 flex min-h-[44px] items-center justify-between rounded-md border border-slate-300 bg-slate-200/80 px-2.5 py-2 sm:mb-3 sm:px-3"
                >
                  <span className="text-xs font-bold tracking-wide text-slate-900 uppercase sm:text-sm">
                    {franja.nombre}
                  </span>
                  <span className="hidden text-xs font-medium text-slate-600 sm:inline">
                    Marca 1 sola casilla
                  </span>
                </div>

                {/* 4 organizaciones ficticias en fila horizontal */}
                <div className="grid grid-cols-4 gap-2 sm:gap-3">
                  {ORGANIZACIONES.map((org) => {
                    const orgId = org.id as OrganizacionId;
                    const candidato =
                      franjaIndex === 0 ? org.candidato_f1 : org.candidato_f2;
                    return (
                      <div
                        key={`${franjaId}-${orgId}`}
                        className="flex flex-col overflow-hidden rounded-md border border-slate-400 bg-slate-50"
                      >
                        {/* Cabecera de color de la organización ficticia */}
                        <div
                          className="flex flex-col items-center justify-center px-1 py-1.5 text-center text-white sm:px-2 sm:py-2"
                          style={{ backgroundColor: org.color }}
                        >
                          <svg
                            viewBox="0 0 24 24"
                            className="mb-0.5 h-4 w-4 sm:h-5 sm:w-5"
                            aria-hidden="true"
                          >
                            <circle
                              cx="12"
                              cy="12"
                              r="10"
                              fill="rgba(255,255,255,0.22)"
                              stroke="#ffffff"
                              strokeWidth="1.5"
                            />
                            <text
                              x="12"
                              y="15.5"
                              textAnchor="middle"
                              fontSize="8"
                              fontWeight="bold"
                              fill="#ffffff"
                            >
                              {org.sigla.slice(0, 3)}
                            </text>
                          </svg>
                          <span className="text-[11px] font-extrabold leading-tight sm:text-xs">
                            {org.sigla}
                          </span>
                          <span className="line-clamp-1 text-[9px] font-medium opacity-95 sm:text-[11px]">
                            {org.nombre}
                          </span>
                        </div>

                        {/* Candidatura ficticia */}
                        <div className="border-b border-slate-300 bg-slate-100 px-1 py-1 text-center sm:px-2">
                          <p className="line-clamp-2 text-[9px] font-medium leading-tight text-slate-800 sm:text-xs">
                            {candidato}
                          </p>
                        </div>

                        {/* Recuadro blanco de marcación */}
                        <div className="p-1.5 sm:p-2">
                          <div
                            ref={(el) => {
                              casillaRefs.current[`${franjaId}-${orgId}`] = el;
                            }}
                            data-testid={`casilla-${franjaId}-${orgId}`}
                            aria-label={`Casilla ${org.nombre} en ${franja.nombre}`}
                            className="flex h-20 w-full items-center justify-center rounded border-2 border-slate-800 bg-white sm:h-28"
                          >
                            <span className="pointer-events-none text-[10px] font-semibold tracking-wider text-slate-300 select-none sm:text-xs">
                              MARCAR AQUÍ
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Lienzo HTML5 superpuesto a toda la papeleta */}
        <canvas
          ref={canvasRef}
          data-testid="papeleta-canvas"
          aria-label="Lienzo de marcación de papeleta electoral"
          style={{ touchAction: 'none' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finalizarTrazo}
          onPointerCancel={finalizarTrazo}
          className={cn(
            'absolute inset-0 z-20 h-full w-full select-none',
            deshabilitado ? 'pointer-events-none opacity-70' : 'cursor-crosshair',
          )}
        />
      </div>

      {/* Barra de controles de la papeleta */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="btn-borrar-f1"
            onClick={() => handleBorrarFranja('franja_1')}
            disabled={deshabilitado}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-xs transition hover:bg-slate-100 disabled:opacity-50 sm:text-sm"
          >
            <Eraser className="h-4 w-4" aria-hidden="true" />
            Borrar Franja 1
          </button>

          <button
            type="button"
            data-testid="btn-borrar-f2"
            onClick={() => handleBorrarFranja('franja_2')}
            disabled={deshabilitado}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-xs transition hover:bg-slate-100 disabled:opacity-50 sm:text-sm"
          >
            <Eraser className="h-4 w-4" aria-hidden="true" />
            Borrar Franja 2
          </button>

          <button
            type="button"
            data-testid="btn-limpiar-todo"
            onClick={handleLimpiarTodo}
            disabled={deshabilitado}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-xs transition hover:bg-slate-100 disabled:opacity-50 sm:text-sm"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Limpiar todo
          </button>

          <button
            type="button"
            data-testid="btn-escuchar-instrucciones"
            onClick={handleEscuchar}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-xs transition hover:bg-slate-100 sm:text-sm"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            Escuchar instrucciones
          </button>
        </div>

        <button
          type="button"
          data-testid="btn-evaluar-voto"
          onClick={handleEvaluar}
          disabled={deshabilitado}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-50"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Evaluar mi voto
        </button>
      </div>
    </div>
  );
};

export default PapeletaCanvas;
