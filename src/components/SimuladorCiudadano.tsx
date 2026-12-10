import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import reglasData from '@/data/reglas_voto.json';
import { leerTextoEnVozAlta } from '@/components/AccessibilityBar';
import { PapeletaCanvas } from '@/components/PapeletaCanvas';
import { PrimingIllustrations } from '@/components/PrimingIllustrations';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { registrarTelemetriaBeta, type ResultadoEnvioTelemetria } from '@/lib/telemetriaBeta';
import type { ResultadoEvaluacionVoto, ResultadoFranja } from '@/lib/validadorVoto';
import type {
  DepartamentoBeta,
  EscalaFuente,
  FranjaInfo,
  IdiomaInterfaz,
  PantallaFlujo,
  PantallaId,
} from '@/types/reglas';

export interface SimuladorCiudadanoProps {
  idioma: IdiomaInterfaz;
  altoContraste: boolean;
  escalaFuente: EscalaFuente;
  onIdiomaSugerido?: (idioma: IdiomaInterfaz) => void;
  onTextoLecturaChange?: (texto: string) => void;
  onRegistroGuardado?: () => void;
}

const PANTALLAS = reglasData.flujo_pantallas as PantallaFlujo[];
const DEPARTAMENTOS = reglasData.datos_ficticios_beta.departamentos as DepartamentoBeta[];
const FRANJAS = reglasData.datos_ficticios_beta.franjas as FranjaInfo[];
const MENSAJES = reglasData.mensajes_clave;

const GRUPOS_ETARIOS = ['18-29', '30-44', '45-59', '60+'] as const;
const AREAS_RESIDENCIA = ['Urbana', 'Rural'] as const;

function obtenerEstilosSemaforo(color: string) {
  if (color === 'green') {
    return {
      card: 'border-emerald-500 bg-emerald-50/70 text-emerald-950',
      badge: 'bg-emerald-700 text-white',
      dot: 'bg-emerald-600',
      etiqueta: 'VERDE · Voto Válido',
    };
  }
  if (color === 'gray') {
    return {
      card: 'border-slate-400 bg-slate-100/80 text-slate-900',
      badge: 'bg-slate-600 text-white',
      dot: 'bg-slate-500',
      etiqueta: 'GRIS · Voto en Blanco',
    };
  }
  return {
    card: 'border-red-500 bg-red-50/70 text-red-950',
    badge: 'bg-red-700 text-white',
    dot: 'bg-red-600',
    etiqueta: 'ROJO · Voto Nulo',
  };
}

export const SimuladorCiudadano: React.FC<SimuladorCiudadanoProps> = ({
  idioma,
  altoContraste,
  escalaFuente,
  onTextoLecturaChange,
  onRegistroGuardado,
}) => {
  const [pantalla, setPantalla] = useState<PantallaId>('bienvenida_privacidad');
  const [aceptaConsentimiento, setAceptaConsentimiento] = useState(false);
  const [grupoEtario, setGrupoEtario] = useState<string>('18-29');
  const [areaResidencia, setAreaResidencia] = useState<string>('Urbana');

  const [departamentoId, setDepartamentoId] = useState<string>(DEPARTAMENTOS[0]?.id ?? 'LP');
  const deptoActual = useMemo(
    () => DEPARTAMENTOS.find((d) => d.id === departamentoId) ?? DEPARTAMENTOS[0],
    [departamentoId],
  );
  const [circunscripcion, setCircunscripcion] = useState<string>(
    DEPARTAMENTOS[0]?.circunscripciones[0] ?? 'C-6 Urbana',
  );

  const [intentoActual, setIntentoActual] = useState<1 | 2>(1);
  const [resultadoIntento1, setResultadoIntento1] = useState<ResultadoEvaluacionVoto | null>(null);
  const [resultadoIntento2, setResultadoIntento2] = useState<ResultadoEvaluacionVoto | null>(null);

  const [puntajeClaridad, setPuntajeClaridad] = useState<number>(5);
  const [puntajeFacilidad, setPuntajeFacilidad] = useState<number>(5);
  const [puntajeUtilidad, setPuntajeUtilidad] = useState<number>(5);
  const [enviandoEncuesta, setEnviandoEncuesta] = useState(false);
  const [resultadoEnvio, setResultadoEnvio] = useState<ResultadoEnvioTelemetria | null>(null);

  const inicioSesionRef = useRef<number>(Date.now());

  const indicePantalla = useMemo(
    () => Math.max(0, PANTALLAS.findIndex((p) => p.id === pantalla)),
    [pantalla],
  );
  const infoPantalla = PANTALLAS[indicePantalla] ?? PANTALLAS[0];
  const progreso = Math.round(((indicePantalla + 1) / PANTALLAS.length) * 100);

  const ultimoResultado = intentoActual === 2 && resultadoIntento2 ? resultadoIntento2 : resultadoIntento1;

  // Texto accesible para Web Speech API según la pantalla actual
  const textoPantallaActual = useMemo(() => {
    switch (pantalla) {
      case 'bienvenida_privacidad':
        return `${infoPantalla.titulo}. ${MENSAJES.aviso_privacidad_institucional} ${MENSAJES.consentimiento_beta_academica.titulo}. ${MENSAJES.consentimiento_beta_academica.texto}`;
      case 'filtro_territorial':
        return `${infoPantalla.titulo}. Departamento seleccionado: ${deptoActual.nombre}, circunscripción ${circunscripcion}. La papeleta tiene dos franjas independientes.`;
      case 'priming_procedimental': {
        const p3 = PANTALLAS.find((p) => p.id === 'priming_procedimental');
        return `${infoPantalla.titulo}. ${(p3?.reglas_visuales ?? []).join(' ')}`;
      }
      case 'simulador_papeleta':
        return `${infoPantalla.titulo}. Intento ${intentoActual}. Dibuja una sola marca clara dentro del recuadro de tu preferencia en cada franja y luego presiona Evaluar mi voto.`;
      case 'diagnostico_resultado': {
        if (!ultimoResultado) return infoPantalla.titulo;
        return `${infoPantalla.titulo}. Franja 1: ${ultimoResultado.franja_1.estado}. ${ultimoResultado.franja_1.mensaje_pedagogico} Franja 2: ${ultimoResultado.franja_2.estado}. ${ultimoResultado.franja_2.mensaje_pedagogico} ${MENSAJES.advertencia_post_voto_secreto}`;
      }
      case 'cierre_usabilidad_beta':
        return `${infoPantalla.titulo}. Responde las tres preguntas de valoración del 1 al 5 y envía tu registro anónimo beta.`;
      default:
        return infoPantalla.titulo;
    }
  }, [circunscripcion, deptoActual.nombre, infoPantalla.titulo, intentoActual, pantalla, ultimoResultado]);

  useEffect(() => {
    onTextoLecturaChange?.(textoPantallaActual);
  }, [onTextoLecturaChange, textoPantallaActual]);

  const handleDepartamentoChange = (nuevoId: string) => {
    setDepartamentoId(nuevoId);
    const depto = DEPARTAMENTOS.find((d) => d.id === nuevoId);
    if (depto && depto.circunscripciones.length > 0) {
      setCircunscripcion(depto.circunscripciones[0]);
    }
  };

  const handleEvaluarPapeleta = (resultado: ResultadoEvaluacionVoto) => {
    if (intentoActual === 1) {
      setResultadoIntento1(resultado);
    } else {
      setResultadoIntento2(resultado);
    }
    setPantalla('diagnostico_resultado');
  };

  const handleIniciarIntento2 = () => {
    setIntentoActual(2);
    setPantalla('simulador_papeleta');
  };

  const handleEnviarEncuesta = async () => {
    setEnviandoEncuesta(true);
    try {
      const tiempoSegundos = Math.max(
        1,
        Math.round((Date.now() - inicioSesionRef.current) / 1000),
      );
      const modoAccesibilidad = [
        altoContraste ? 'alto_contraste' : 'contraste_normal',
        `fuente_${escalaFuente}`,
      ].join('|');

      const res = await registrarTelemetriaBeta({
        grupo_etario: grupoEtario,
        area_residencia: areaResidencia,
        departamento_elegido: deptoActual.nombre,
        idioma_usado: idioma,
        modo_accesibilidad: modoAccesibilidad,
        intento_1_franja_1_codigo: resultadoIntento1?.franja_1.codigo ?? 'NO_REALIZADO',
        intento_1_franja_2_codigo: resultadoIntento1?.franja_2.codigo ?? 'NO_REALIZADO',
        intento_2_franja_1_codigo: resultadoIntento2?.franja_1.codigo ?? 'NO_REALIZADO',
        intento_2_franja_2_codigo: resultadoIntento2?.franja_2.codigo ?? 'NO_REALIZADO',
        tiempo_segundos: tiempoSegundos,
        puntaje_claridad_guia_1_5: puntajeClaridad,
        puntaje_facilidad_1_5: puntajeFacilidad,
        puntaje_utilidad_offline_1_5: puntajeUtilidad,
      });
      setResultadoEnvio(res);
      onRegistroGuardado?.();
    } finally {
      setEnviandoEncuesta(false);
    }
  };

  const handleReiniciarSimulador = () => {
    setPantalla('bienvenida_privacidad');
    setAceptaConsentimiento(false);
    setIntentoActual(1);
    setResultadoIntento1(null);
    setResultadoIntento2(null);
    setResultadoEnvio(null);
    inicioSesionRef.current = Date.now();
  };

  const renderTarjetaDiagnostico = (tituloFranja: string, res: ResultadoFranja) => {
    const estilos = obtenerEstilosSemaforo(res.color_semaforo);
    return (
      <Card
        key={res.franjaId}
        data-testid={`diagnostico-${res.franjaId}`}
        data-color={res.color_semaforo}
        data-codigo={res.codigo}
        className={`border-2 ${estilos.card}`}
      >
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-sm font-bold sm:text-base">{tituloFranja}</CardTitle>
            <Badge className={`gap-1.5 font-bold ${estilos.badge}`}>
              <span className={`inline-block size-2.5 rounded-full bg-white`} aria-hidden="true" />
              {estilos.etiqueta}
            </Badge>
          </div>
          <CardDescription className="font-semibold text-current">
            {res.estado} — <span className="underline">{res.base_legal}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed">
          <p>{res.mensaje_pedagogico}</p>
          <p className="mt-2 text-xs font-mono opacity-75">Código técnico: {res.codigo}</p>
        </CardContent>
      </Card>
    );
  };

  const reglasPriming = PANTALLAS.find((p) => p.id === 'priming_procedimental')?.reglas_visuales ?? [];
  const fundamentoPriming = PANTALLAS.find((p) => p.id === 'priming_procedimental')?.fundamento;

  return (
    <div className="space-y-4" data-testid="simulador-ciudadano">
      {/* Indicador de progreso de las 6 pantallas */}
      <Card className="alto-contraste-card">
        <CardContent className="space-y-2 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold sm:text-sm">
            <span data-testid="simulador-paso-actual">
              Paso {indicePantalla + 1} de {PANTALLAS.length}: {infoPantalla.titulo}
            </span>
            <span className="text-muted-foreground">{progreso}%</span>
          </div>
          <Progress value={progreso} aria-label="Progreso del simulador ciudadano" />
        </CardContent>
      </Card>

      {/* PANTALLA 1: Bienvenida & Privacidad */}
      {pantalla === 'bienvenida_privacidad' && (
        <Card className="alto-contraste-card" data-testid="pantalla-bienvenida_privacidad">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-6 text-primary" aria-hidden="true" />
              <CardTitle className="text-lg font-bold sm:text-xl">
                {infoPantalla.titulo}
              </CardTitle>
            </div>
            <CardDescription>
              Herramienta educativa ciudadana basada en la Ley N° 026 del Régimen Electoral.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Banner visible de privacidad estilo TSJE */}
            <Alert data-testid="banner-privacidad" className="border-primary/40 bg-primary/5">
              <ShieldCheck className="size-4 text-primary" />
              <AlertTitle className="font-bold">Aviso de privacidad institucional</AlertTitle>
              <AlertDescription className="text-sm">
                {MENSAJES.aviso_privacidad_institucional}
              </AlertDescription>
            </Alert>

            {/* Consentimiento informado beta académica */}
            <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
              <h3 className="text-sm font-bold sm:text-base">
                {MENSAJES.consentimiento_beta_academica.titulo}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {MENSAJES.consentimiento_beta_academica.texto}
              </p>

              <label
                htmlFor="checkbox-consentimiento"
                className="flex cursor-pointer items-start gap-3 rounded-md border bg-background p-3 text-sm font-medium"
              >
                <Checkbox
                  id="checkbox-consentimiento"
                  data-testid="checkbox-consentimiento"
                  checked={aceptaConsentimiento}
                  onCheckedChange={(checked) => setAceptaConsentimiento(checked === true)}
                  className="mt-0.5"
                />
                <span>{MENSAJES.consentimiento_beta_academica.casilla_obligatoria}</span>
              </label>
            </div>

            {/* Perfil anónimo mínimo (grupo etario + área urbana/rural) */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="select-grupo-etario" className="block text-sm font-semibold">
                  Grupo etario (anónimo)
                </label>
                <Select value={grupoEtario} onValueChange={setGrupoEtario}>
                  <SelectTrigger
                    id="select-grupo-etario"
                    data-testid="select-grupo-etario"
                    className="w-full"
                  >
                    <SelectValue placeholder="Selecciona un rango de edad" />
                  </SelectTrigger>
                  <SelectContent>
                    {GRUPOS_ETARIOS.map((rango) => (
                      <SelectItem
                        key={rango}
                        value={rango}
                        data-testid={`option-etario-${rango}`}
                      >
                        {rango === '60+' ? '60 años o más' : `${rango} años`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <span className="block text-sm font-semibold">Área de residencia (anónimo)</span>
                <RadioGroup
                  value={areaResidencia}
                  onValueChange={setAreaResidencia}
                  className="flex gap-4 pt-1"
                >
                  {AREAS_RESIDENCIA.map((area) => {
                    const id = `area-${area.toLowerCase()}`;
                    return (
                      <label
                        key={area}
                        htmlFor={id}
                        className="flex flex-1 cursor-pointer items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm font-medium"
                      >
                        <RadioGroupItem
                          id={id}
                          value={area}
                          data-testid={`radio-area-${area.toLowerCase()}`}
                        />
                        <span>{area}</span>
                      </label>
                    );
                  })}
                </RadioGroup>
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex justify-end">
            <Button
              type="button"
              size="lg"
              data-testid="btn-iniciar-simulador"
              disabled={!aceptaConsentimiento}
              onClick={() => setPantalla('filtro_territorial')}
              className="w-full gap-2 sm:w-auto"
            >
              Comenzar práctica
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* PANTALLA 2: Filtro territorial */}
      {pantalla === 'filtro_territorial' && (
        <Card className="alto-contraste-card" data-testid="pantalla-filtro_territorial">
          <CardHeader>
            <div className="flex items-center gap-2">
              <MapPin className="size-6 text-primary" aria-hidden="true" />
              <CardTitle className="text-lg font-bold sm:text-xl">
                {infoPantalla.titulo}
              </CardTitle>
            </div>
            <CardDescription>
              Elige tu departamento y circunscripción ficticia para visualizar las 2 franjas de tu
              papeleta.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="select-departamento" className="block text-sm font-semibold">
                  Departamento (9 departamentos)
                </label>
                <Select value={departamentoId} onValueChange={handleDepartamentoChange}>
                  <SelectTrigger
                    id="select-departamento"
                    data-testid="select-departamento"
                    className="w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DEPARTAMENTOS.map((dep) => (
                      <SelectItem
                        key={dep.id}
                        value={dep.id}
                        data-testid={`option-depto-${dep.id}`}
                      >
                        {dep.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label htmlFor="select-circunscripcion" className="block text-sm font-semibold">
                  Circunscripción (Uninominal / Especial IOC)
                </label>
                <Select value={circunscripcion} onValueChange={setCircunscripcion}>
                  <SelectTrigger
                    id="select-circunscripcion"
                    data-testid="select-circunscripcion"
                    className="w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {deptoActual.circunscripciones.map((circ) => (
                      <SelectItem key={circ} value={circ}>
                        {circ}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Vista previa de las 2 franjas */}
            <div
              data-testid="preview-franjas"
              className="space-y-2.5 rounded-lg border bg-muted/30 p-4"
            >
              <p className="text-sm font-bold">
                Vista previa de tu papeleta ({deptoActual.nombre} · {circunscripcion}):
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {FRANJAS.map((franja, idx) => (
                  <div
                    key={franja.id}
                    className="rounded-md border bg-background p-3 text-sm"
                  >
                    <Badge variant="secondary" className="mb-1">
                      Franja {idx + 1}
                    </Badge>
                    <p className="font-semibold">{franja.nombre}</p>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-wrap justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPantalla('bienvenida_privacidad')}
              className="gap-1.5"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Atrás
            </Button>
            <Button
              type="button"
              size="lg"
              data-testid="btn-continuar-priming"
              onClick={() => setPantalla('priming_procedimental')}
              className="gap-2"
            >
              Ver guía rápida antes de marcar
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* PANTALLA 3: Priming procedimental */}
      {pantalla === 'priming_procedimental' && (
        <Card className="alto-contraste-card" data-testid="pantalla-priming_procedimental">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sparkles className="size-6 text-primary" aria-hidden="true" />
              <CardTitle className="text-lg font-bold sm:text-xl">
                {infoPantalla.titulo}
              </CardTitle>
            </div>
            {fundamentoPriming && <CardDescription>{fundamentoPriming}</CardDescription>}
          </CardHeader>

          <CardContent className="space-y-5">
            <ul className="space-y-2 rounded-lg border bg-muted/30 p-4 text-sm">
              {reglasPriming.map((regla, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>{regla}</span>
                </li>
              ))}
            </ul>

            <PrimingIllustrations />
          </CardContent>

          <CardFooter className="flex flex-wrap justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPantalla('filtro_territorial')}
              className="gap-1.5"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Atrás
            </Button>
            <Button
              type="button"
              size="lg"
              data-testid="btn-ir-papeleta"
              onClick={() => setPantalla('simulador_papeleta')}
              className="gap-2"
            >
              Ir a la papeleta de práctica
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* PANTALLA 4: Simulador de papeleta */}
      {pantalla === 'simulador_papeleta' && (
        <div className="space-y-4" data-testid="pantalla-simulador_papeleta">
          <Card className="alto-contraste-card">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-lg font-bold sm:text-xl">
                  {infoPantalla.titulo}
                </CardTitle>
                <Badge variant="default" data-testid="badge-intento">
                  Intento {intentoActual} de 2{intentoActual === 2 ? ' (Práctica guiada)' : ''}
                </Badge>
              </div>
              <CardDescription>
                Dibuja con tu dedo o ratón una sola marca clara dentro del recuadro blanco de tu
                elección en cada franja.
              </CardDescription>
            </CardHeader>

            {intentoActual === 2 && resultadoIntento1 && (
              <CardContent className="pt-0">
                <Alert className="border-amber-400 bg-amber-50 text-amber-950">
                  <AlertTriangle className="size-4 text-amber-700" />
                  <AlertTitle className="font-bold">Práctica guiada (Intento 2)</AlertTitle>
                  <AlertDescription className="text-xs sm:text-sm">
                    En el Intento 1 obtuviste: Franja 1 ({resultadoIntento1.franja_1.estado}) y
                    Franja 2 ({resultadoIntento1.franja_2.estado}). Recuerda marcar dentro de una
                    sola casilla sin cruzar las líneas.
                  </AlertDescription>
                </Alert>
              </CardContent>
            )}
          </Card>

          <PapeletaCanvas
            intentoActual={intentoActual}
            departamentoNombre={deptoActual.nombre}
            circunscripcion={circunscripcion}
            onEvaluar={handleEvaluarPapeleta}
            onEscucharInstrucciones={() => leerTextoEnVozAlta(textoPantallaActual)}
          />
        </div>
      )}

      {/* PANTALLA 5: Diagnóstico independiente por franja */}
      {pantalla === 'diagnostico_resultado' && ultimoResultado && (
        <Card className="alto-contraste-card" data-testid="pantalla-diagnostico_resultado">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-lg font-bold sm:text-xl">
                {infoPantalla.titulo}
              </CardTitle>
              <Badge variant="outline">Resultado del Intento {intentoActual}</Badge>
            </div>
            <CardDescription>
              Principio de independencia de franjas (Art. 161.II, Ley N° 026): cada franja se
              evalúa por separado.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {renderTarjetaDiagnostico(
                FRANJAS[0]?.nombre ?? 'Franja 1',
                ultimoResultado.franja_1,
              )}
              {renderTarjetaDiagnostico(
                FRANJAS[1]?.nombre ?? 'Franja 2',
                ultimoResultado.franja_2,
              )}
            </div>

            {/* Aclaración sobre valor estadístico del nulo/blanco */}
            <Alert data-testid="aclaracion-estadistica" className="border-blue-300 bg-blue-50/70 text-blue-950">
              <BarChart3 className="size-4 text-blue-700" />
              <AlertTitle className="font-bold">Valor estadístico del voto nulo y blanco</AlertTitle>
              <AlertDescription className="text-sm">
                {MENSAJES.aclaracion_valor_estadistico}
              </AlertDescription>
            </Alert>

            {/* Advertencia sobre secreto del voto y prohibición de fotos */}
            <Alert data-testid="advertencia-secreto" className="border-amber-400 bg-amber-50/80 text-amber-950">
              <Smartphone className="size-4 text-amber-700" />
              <AlertTitle className="font-bold">Prohibido fotografiar o mostrar la papeleta</AlertTitle>
              <AlertDescription className="text-sm">
                {MENSAJES.advertencia_post_voto_secreto}
              </AlertDescription>
            </Alert>
          </CardContent>

          <CardFooter className="flex flex-wrap justify-between gap-2">
            {intentoActual === 1 ? (
              <Button
                type="button"
                variant="outline"
                data-testid="btn-intento-2"
                onClick={handleIniciarIntento2}
                className="gap-2"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                Intentar de nuevo (Intento 2)
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                data-testid="btn-volver-priming"
                onClick={() => setPantalla('priming_procedimental')}
                className="gap-2"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                Repasar guía visual
              </Button>
            )}

            <Button
              type="button"
              size="lg"
              data-testid="btn-ir-encuesta"
              onClick={() => setPantalla('cierre_usabilidad_beta')}
              className="gap-2"
            >
              Continuar a encuesta breve
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* PANTALLA 6: Cierre y usabilidad beta */}
      {pantalla === 'cierre_usabilidad_beta' && (
        <Card className="alto-contraste-card" data-testid="pantalla-cierre_usabilidad_beta">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ClipboardCheck className="size-6 text-primary" aria-hidden="true" />
              <CardTitle className="text-lg font-bold sm:text-xl">
                {infoPantalla.titulo}
              </CardTitle>
            </div>
            <CardDescription>
              Ayúdanos a evaluar esta prueba piloto académica respondiendo 3 preguntas rápidas
              (escala 1 = muy bajo, 5 = excelente). Tus datos son 100% anónimos.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Pregunta 1 */}
            <div className="space-y-2 rounded-lg border p-3">
              <p className="text-sm font-semibold">
                1. Claridad de la guía visual y explicaciones legales (1 a 5)
              </p>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Button
                    key={n}
                    type="button"
                    size="sm"
                    variant={puntajeClaridad === n ? 'default' : 'outline'}
                    data-testid={`encuesta-claridad-${n}`}
                    onClick={() => setPuntajeClaridad(n)}
                  >
                    {n}
                  </Button>
                ))}
              </div>
            </div>

            {/* Pregunta 2 */}
            <div className="space-y-2 rounded-lg border p-3">
              <p className="text-sm font-semibold">
                2. Facilidad para marcar la papeleta en pantalla (1 a 5)
              </p>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Button
                    key={n}
                    type="button"
                    size="sm"
                    variant={puntajeFacilidad === n ? 'default' : 'outline'}
                    data-testid={`encuesta-facilidad-${n}`}
                    onClick={() => setPuntajeFacilidad(n)}
                  >
                    {n}
                  </Button>
                ))}
              </div>
            </div>

            {/* Pregunta 3 */}
            <div className="space-y-2 rounded-lg border p-3">
              <p className="text-sm font-semibold">
                3. Utilidad de contar con esta práctica sin internet (offline) (1 a 5)
              </p>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Button
                    key={n}
                    type="button"
                    size="sm"
                    variant={puntajeUtilidad === n ? 'default' : 'outline'}
                    data-testid={`encuesta-utilidad-${n}`}
                    onClick={() => setPuntajeUtilidad(n)}
                  >
                    {n}
                  </Button>
                ))}
              </div>
            </div>

            {resultadoEnvio && (
              <Alert
                data-testid="confirmacion-envio-beta"
                className="border-emerald-500 bg-emerald-50 text-emerald-950"
              >
                <CheckCircle2 className="size-4 text-emerald-700" />
                <AlertTitle className="font-bold">¡Gracias por participar!</AlertTitle>
                <AlertDescription className="text-sm">
                  Tu valoración anónima se guardó correctamente en el dispositivo
                  {resultadoEnvio.enviadoRemoto
                    ? ' y se envió al registro piloto.'
                    : ' (modo offline local). Puedes exportarla en CSV desde el pie de página.'}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>

          <CardFooter className="flex flex-wrap justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              data-testid="btn-reiniciar-simulador"
              onClick={handleReiniciarSimulador}
              className="gap-2"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Nueva práctica
            </Button>

            {!resultadoEnvio && (
              <Button
                type="button"
                size="lg"
                data-testid="btn-enviar-encuesta"
                disabled={enviandoEncuesta}
                onClick={handleEnviarEncuesta}
                className="gap-2"
              >
                <CheckCircle2 className="size-4" aria-hidden="true" />
                {enviandoEncuesta ? 'Guardando...' : 'Guardar valoración anónima'}
              </Button>
            )}
          </CardFooter>
        </Card>
      )}
    </div>
  );
};
