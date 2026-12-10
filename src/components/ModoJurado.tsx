import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  RotateCcw,
  Scale,
  XCircle,
} from 'lucide-react';
import reglasData from '@/data/reglas_voto.json';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { CasoJurado, RespuestaJurado, TipoSvgJurado } from '@/types/reglas';

const MODO_JURADO = reglasData.modo_jurado_casos;
const CASOS = MODO_JURADO.casos as CasoJurado[];

const OPCIONES_CLASIFICACION: Array<{
  valor: RespuestaJurado;
  etiqueta: string;
}> = [
  { valor: 'VALIDO', etiqueta: 'Válido' },
  { valor: 'NULO', etiqueta: 'Nulo' },
  { valor: 'BLANCO', etiqueta: 'Blanco' },
  { valor: 'VALIDO_PARCIAL', etiqueta: 'Válido parcial' },
];

const ETIQUETA_RESPUESTA: Record<RespuestaJurado, string> = {
  VALIDO: 'Válido',
  NULO: 'Nulo',
  BLANCO: 'Blanco',
  VALIDO_PARCIAL: 'Válido parcial',
};

function IlustracionCasoJurado({
  tipo,
  descripcion,
}: {
  tipo: TipoSvgJurado | string;
  descripcion: string;
}) {
  const renderContenido = () => {
    switch (tipo) {
      case 'x_limpia':
        return (
          <g>
            <rect x="20" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#1e293b" strokeWidth="2.5" />
            <rect x="112" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" />
            <rect x="204" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" />
            <g stroke="#0f172a" strokeWidth="5" strokeLinecap="round">
              <line x1="38" y1="45" x2="78" y2="95" />
              <line x1="78" y1="45" x2="38" y2="95" />
            </g>
          </g>
        );
      case 'circulo_interno':
        return (
          <g>
            <rect x="20" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" />
            <rect x="112" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#1e293b" strokeWidth="2.5" />
            <rect x="204" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" />
            <circle cx="150" cy="70" r="24" fill="none" stroke="#0f172a" strokeWidth="5" />
          </g>
        );
      case 'punto_o_check':
        return (
          <g>
            <rect x="20" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" />
            <rect x="112" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" />
            <rect x="204" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#1e293b" strokeWidth="2.5" />
            <polyline
              points="222,72 236,88 264,50"
              fill="none"
              stroke="#0f172a"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        );
      case 'roce_borde':
        return (
          <g>
            <rect x="20" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#1e293b" strokeWidth="2.5" />
            <rect x="112" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" />
            <rect x="204" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" />
            <g stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round">
              <line x1="48" y1="42" x2="94" y2="95" />
              <line x1="94" y1="42" x2="48" y2="95" />
            </g>
          </g>
        );
      case 'invasion_vecino':
        return (
          <g>
            <rect x="20" y="25" width="82" height="90" rx="3" fill="#fff" stroke="#475569" strokeWidth="2" />
            <rect x="110" y="25" width="82" height="90" rx="3" fill="#fff" stroke="#475569" strokeWidth="2" />
            <rect x="200" y="25" width="80" height="90" rx="3" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" />
            <g stroke="#b91c1c" strokeWidth="5.5" strokeLinecap="round">
              <line x1="45" y1="36" x2="145" y2="104" />
              <line x1="145" y1="36" x2="45" y2="104" />
            </g>
          </g>
        );
      case 'doble_marca':
        return (
          <g>
            <rect x="20" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#b91c1c" strokeWidth="2.5" />
            <rect x="112" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" />
            <rect x="204" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#b91c1c" strokeWidth="2.5" />
            <g stroke="#b91c1c" strokeWidth="5" strokeLinecap="round">
              <line x1="38" y1="45" x2="78" y2="95" />
              <line x1="78" y1="45" x2="38" y2="95" />
              <line x1="222" y1="45" x2="262" y2="95" />
              <line x1="262" y1="45" x2="222" y2="95" />
            </g>
          </g>
        );
      case 'voto_cruzado':
        return (
          <g>
            {/* Franja superior */}
            <text x="16" y="16" fontSize="10" fontWeight="700" fill="#334155">
              FRANJA SUPERIOR
            </text>
            <rect x="16" y="20" width="80" height="44" rx="3" fill="#fff" stroke="#1e293b" strokeWidth="2" />
            <rect x="108" y="20" width="80" height="44" rx="3" fill="#fff" stroke="#94a3b8" />
            <rect x="200" y="20" width="80" height="44" rx="3" fill="#fff" stroke="#94a3b8" />
            <g stroke="#0f172a" strokeWidth="4" strokeLinecap="round">
              <line x1="38" y1="28" x2="74" y2="56" />
              <line x1="74" y1="28" x2="38" y2="56" />
            </g>

            {/* Franja inferior */}
            <text x="16" y="82" fontSize="10" fontWeight="700" fill="#334155">
              FRANJA INFERIOR
            </text>
            <rect x="16" y="86" width="80" height="44" rx="3" fill="#fff" stroke="#94a3b8" />
            <rect x="108" y="86" width="80" height="44" rx="3" fill="#fff" stroke="#94a3b8" />
            <rect x="200" y="86" width="80" height="44" rx="3" fill="#fff" stroke="#1e293b" strokeWidth="2" />
            <g stroke="#0f172a" strokeWidth="4" strokeLinecap="round">
              <line x1="222" y1="94" x2="258" y2="122" />
              <line x1="258" y1="94" x2="222" y2="122" />
            </g>
          </g>
        );
      case 'mixto_nulo_valido':
        return (
          <g>
            {/* Franja superior: doble marca */}
            <text x="16" y="16" fontSize="10" fontWeight="700" fill="#b91c1c">
              FRANJA SUPERIOR (DOBLE MARCA)
            </text>
            <rect x="16" y="20" width="80" height="44" rx="3" fill="#fff" stroke="#b91c1c" strokeWidth="2" />
            <rect x="108" y="20" width="80" height="44" rx="3" fill="#fff" stroke="#b91c1c" strokeWidth="2" />
            <rect x="200" y="20" width="80" height="44" rx="3" fill="#fff" stroke="#94a3b8" />
            <g stroke="#b91c1c" strokeWidth="4" strokeLinecap="round">
              <line x1="38" y1="28" x2="74" y2="56" />
              <line x1="74" y1="28" x2="38" y2="56" />
              <line x1="130" y1="28" x2="166" y2="56" />
              <line x1="166" y1="28" x2="130" y2="56" />
            </g>

            {/* Franja inferior: limpia */}
            <text x="16" y="82" fontSize="10" fontWeight="700" fill="#15803d">
              FRANJA INFERIOR (LIMPIA)
            </text>
            <rect x="16" y="86" width="80" height="44" rx="3" fill="#fff" stroke="#94a3b8" />
            <rect x="108" y="86" width="80" height="44" rx="3" fill="#fff" stroke="#15803d" strokeWidth="2" />
            <rect x="200" y="86" width="80" height="44" rx="3" fill="#fff" stroke="#94a3b8" />
            <g stroke="#0f172a" strokeWidth="4" strokeLinecap="round">
              <line x1="130" y1="94" x2="166" y2="122" />
              <line x1="166" y1="94" x2="130" y2="122" />
            </g>
          </g>
        );
      case 'frase_ofensiva':
        return (
          <g>
            <rect x="20" y="25" width="76" height="90" rx="4" fill="#f8fafc" stroke="#94a3b8" />
            <rect x="112" y="25" width="76" height="90" rx="4" fill="#f8fafc" stroke="#94a3b8" />
            <rect x="204" y="25" width="76" height="90" rx="4" fill="#f8fafc" stroke="#94a3b8" />
            <circle cx="58" cy="48" r="14" fill="#cbd5e1" />
            <circle cx="150" cy="48" r="14" fill="#cbd5e1" />
            <circle cx="242" cy="48" r="14" fill="#cbd5e1" />
            <path
              d="M28,88 Q90,50 150,82 T272,62"
              fill="none"
              stroke="#b91c1c"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <text x="64" y="106" fontSize="13" fontWeight="800" fill="#b91c1c">
              “ANULADO / PROTESTA”
            </text>
          </g>
        );
      case 'blanco':
      default:
        return (
          <g>
            <rect x="20" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" />
            <rect x="112" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" />
            <rect x="204" y="25" width="76" height="90" rx="4" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" />
            <text x="150" y="75" textAnchor="middle" fontSize="12" fill="#64748b">
              (Sin ninguna marca)
            </text>
          </g>
        );
    }
  };

  return (
    <div className="rounded-lg border bg-slate-50 p-3">
      <svg
        viewBox="0 0 300 140"
        className="mx-auto h-40 w-full max-w-md rounded-md border bg-white"
        role="img"
        aria-label={descripcion}
        data-testid={`jurado-svg-${tipo}`}
      >
        {renderContenido()}
      </svg>
    </div>
  );
}

export const ModoJurado: React.FC = () => {
  const [indiceActual, setIndiceActual] = useState(0);
  const [respuestas, setRespuestas] = useState<Record<string, RespuestaJurado>>({});

  const casoActual = CASOS[indiceActual];
  const respuestaUsuario = respuestas[casoActual.id];
  const respondido = Boolean(respuestaUsuario);
  const esCorrecto = respuestaUsuario === casoActual.respuesta_correcta;

  const { totalRespondidos, aciertos } = useMemo(() => {
    let ok = 0;
    let count = 0;
    for (const c of CASOS) {
      const r = respuestas[c.id];
      if (r) {
        count += 1;
        if (r === c.respuesta_correcta) ok += 1;
      }
    }
    return { totalRespondidos: count, aciertos: ok };
  }, [respuestas]);

  const progresoPorcentaje = Math.round((totalRespondidos / CASOS.length) * 100);

  const handleClasificar = (valor: RespuestaJurado) => {
    setRespuestas((prev) => ({
      ...prev,
      [casoActual.id]: valor,
    }));
  };

  const handleReiniciar = () => {
    setRespuestas({});
    setIndiceActual(0);
  };

  return (
    <section className="space-y-4" aria-label="Modo Jurado de Mesa" data-testid="modo-jurado-section">
      {/* Encabezado y puntaje */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scale className="size-5 text-primary" aria-hidden="true" />
              <CardTitle className="text-lg font-bold">
                Modo Jurado de Mesa (Art. 173, Ley N° 026)
              </CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant="secondary"
                className="gap-1.5 px-3 py-1 text-sm font-bold"
                data-testid="jurado-score"
              >
                <Award className="size-4 text-primary" aria-hidden="true" />
                Puntaje: {aciertos} / {CASOS.length}
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="jurado-btn-reiniciar"
                onClick={handleReiniciar}
                className="gap-1.5"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reiniciar
              </Button>
            </div>
          </div>
          <CardDescription>{MODO_JURADO.fundamento}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 pt-0">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Respondidos: {totalRespondidos} de {CASOS.length} casos
            </span>
            <span>{progresoPorcentaje}%</span>
          </div>
          <Progress value={progresoPorcentaje} aria-label="Progreso en casos de jurado" />

          {/* Selector rápido de casos J01..J10 */}
          <div className="flex flex-wrap gap-1.5 pt-1" role="navigation" aria-label="Lista de casos">
            {CASOS.map((caso, idx) => {
              const r = respuestas[caso.id];
              const ok = r === caso.respuesta_correcta;
              const activo = idx === indiceActual;
              return (
                <Button
                  key={caso.id}
                  type="button"
                  size="xs"
                  variant={activo ? 'default' : r ? 'secondary' : 'outline'}
                  data-testid={`jurado-nav-${caso.id}`}
                  onClick={() => setIndiceActual(idx)}
                  className={
                    r && !activo
                      ? ok
                        ? 'border-emerald-500 text-emerald-700'
                        : 'border-red-500 text-red-700'
                      : ''
                  }
                >
                  {caso.id}
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Tarjeta del caso actual */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="outline" data-testid="jurado-caso-actual">
              Caso {indiceActual + 1} de {CASOS.length} ({casoActual.id})
            </Badge>
            <span className="text-xs font-medium text-muted-foreground">
              ¿Cómo calificarías esta papeleta en el escrutinio?
            </span>
          </div>
          <CardTitle className="mt-1 text-base font-semibold sm:text-lg" data-testid="jurado-caso-descripcion">
            {casoActual.descripcion}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <IlustracionCasoJurado tipo={casoActual.tipo_svg} descripcion={casoActual.descripcion} />

          {/* Botones de clasificación */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {OPCIONES_CLASIFICACION.map((opcion) => {
              const seleccionada = respuestaUsuario === opcion.valor;
              const esLaCorrecta = casoActual.respuesta_correcta === opcion.valor;
              let variant: 'default' | 'outline' | 'secondary' | 'destructive' = 'outline';
              if (respondido) {
                if (esLaCorrecta) variant = 'default';
                else if (seleccionada) variant = 'destructive';
              }
              return (
                <Button
                  key={opcion.valor}
                  type="button"
                  variant={variant}
                  data-testid={`jurado-btn-${opcion.valor}`}
                  onClick={() => handleClasificar(opcion.valor)}
                  className="h-auto min-h-11 py-2.5 text-sm font-semibold"
                >
                  {opcion.etiqueta}
                </Button>
              );
            })}
          </div>

          {/* Feedback legal inmediato */}
          {respondido && (
            <Alert
              data-testid="jurado-feedback"
              variant={esCorrecto ? 'default' : 'destructive'}
              className={
                esCorrecto
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                  : 'border-red-500 bg-red-50 text-red-950'
              }
            >
              {esCorrecto ? (
                <CheckCircle2 className="size-4 text-emerald-700" />
              ) : (
                <XCircle className="size-4 text-red-700" />
              )}
              <AlertTitle className="font-bold">
                {esCorrecto
                  ? `¡Correcto! (${ETIQUETA_RESPUESTA[casoActual.respuesta_correcta as RespuestaJurado]})`
                  : `Respuesta oficial: ${ETIQUETA_RESPUESTA[casoActual.respuesta_correcta as RespuestaJurado]}`}
              </AlertTitle>
              <AlertDescription className="mt-1 text-sm">
                {casoActual.explicacion}
              </AlertDescription>
            </Alert>
          )}

          {/* Navegación entre casos */}
          <div className="flex items-center justify-between pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="jurado-btn-anterior"
              disabled={indiceActual === 0}
              onClick={() => setIndiceActual((i) => Math.max(0, i - 1))}
              className="gap-1.5"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Anterior
            </Button>

            <Button
              type="button"
              size="sm"
              data-testid="jurado-btn-siguiente"
              disabled={indiceActual === CASOS.length - 1}
              onClick={() => setIndiceActual((i) => Math.min(CASOS.length - 1, i + 1))}
              className="gap-1.5"
            >
              Siguiente caso
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </section>
  );
};
