import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import reglasData from '@/data/reglas_voto.json';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { CausalNoGrafica } from '@/types/reglas';

const CAUSALES_NO_GRAFICAS = reglasData.causales_no_graficas_priming as CausalNoGrafica[];

interface MarcaValidaItem {
  id: string;
  nombre: string;
  ejemplo: React.ReactNode;
}

const MARCAS_VALIDAS: MarcaValidaItem[] = [
  {
    id: 'x',
    nombre: 'Equis (X)',
    ejemplo: (
      <g stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round">
        <line x1="22" y1="18" x2="58" y2="52" />
        <line x1="58" y1="18" x2="22" y2="52" />
      </g>
    ),
  },
  {
    id: 'check',
    nombre: 'Tilde (✓)',
    ejemplo: (
      <polyline
        points="20,37 33,50 60,20"
        fill="none"
        stroke="#0f172a"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    id: 'circulo',
    nombre: 'Círculo (○)',
    ejemplo: (
      <circle cx="40" cy="35" r="16" fill="none" stroke="#0f172a" strokeWidth="4.5" />
    ),
  },
  {
    id: 'punto',
    nombre: 'Punto (●)',
    ejemplo: <circle cx="40" cy="35" r="10" fill="#0f172a" />,
  },
];

export const PrimingIllustrations: React.FC = () => {
  const causalBoleta = CAUSALES_NO_GRAFICAS.find((c) => c.id === 'CAUSAL_3_BOLETA_ALTERADA');
  const causalSecreto = CAUSALES_NO_GRAFICAS.find((c) => c.id === 'CAUSAL_4_SECRETO_VOTO');
  const causalCoaccion = CAUSALES_NO_GRAFICAS.find((c) => c.id === 'CAUSAL_5_COACCION');

  return (
    <div className="space-y-5" data-testid="priming-illustrations">
      {/* Bloque 1: Marcas válidas */}
      <Card className="border-emerald-300 bg-emerald-50/40 dark:bg-emerald-950/20">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="size-5 text-emerald-600" aria-hidden="true" />
              Marcas válidas dentro de UNA sola casilla
            </CardTitle>
            <Badge className="bg-emerald-700 text-white">Art. 161.I.a, Ley N° 026</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {MARCAS_VALIDAS.map((marca) => (
              <div
                key={marca.id}
                className="flex flex-col items-center rounded-lg border bg-white p-2.5 text-center shadow-xs"
              >
                <svg
                  viewBox="0 0 80 70"
                  className="h-16 w-20"
                  role="img"
                  aria-label={`Ejemplo de marca válida: ${marca.nombre}`}
                >
                  <rect
                    x="8"
                    y="6"
                    width="64"
                    height="58"
                    rx="6"
                    fill="#ffffff"
                    stroke="#334155"
                    strokeWidth="2.5"
                  />
                  {marca.ejemplo}
                </svg>
                <span className="mt-1 text-xs font-semibold text-slate-800">{marca.nombre}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Bloque 2: Independencia de franjas */}
      <Card className="border-blue-300 bg-blue-50/40">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base font-bold text-blue-950">
              2 franjas independientes (Voto cruzado)
            </CardTitle>
            <Badge className="bg-blue-700 text-white">Art. 161.II, Ley N° 026</Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4 sm:flex-row">
          <svg
            viewBox="0 0 220 96"
            className="h-24 w-56 shrink-0 rounded-md border bg-white p-1"
            role="img"
            aria-label="Ilustración de dos franjas independientes: un error en una franja no anula la otra"
          >
            {/* Franja 1 válida */}
            <rect x="6" y="6" width="208" height="38" rx="4" fill="#f8fafc" stroke="#94a3b8" />
            <rect x="14" y="12" width="42" height="26" rx="3" fill="#fff" stroke="#16a34a" strokeWidth="2" />
            <line x1="25" y1="17" x2="45" y2="33" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
            <line x1="45" y1="17" x2="25" y2="33" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
            <rect x="64" y="12" width="42" height="26" rx="3" fill="#fff" stroke="#cbd5e1" />
            <rect x="114" y="12" width="42" height="26" rx="3" fill="#fff" stroke="#cbd5e1" />
            <text x="166" y="29" fontSize="10" fontWeight="700" fill="#15803d">
              VÁLIDA ✓
            </text>

            {/* Franja 2 independiente */}
            <rect x="6" y="52" width="208" height="38" rx="4" fill="#f8fafc" stroke="#94a3b8" />
            <rect x="14" y="58" width="42" height="26" rx="3" fill="#fff" stroke="#dc2626" strokeWidth="2" />
            <line x1="24" y1="63" x2="44" y2="79" stroke="#dc2626" strokeWidth="2.5" />
            <line x1="44" y1="63" x2="24" y2="79" stroke="#dc2626" strokeWidth="2.5" />
            <rect x="64" y="58" width="42" height="26" rx="3" fill="#fff" stroke="#dc2626" strokeWidth="2" />
            <line x1="74" y1="63" x2="94" y2="79" stroke="#dc2626" strokeWidth="2.5" />
            <line x1="94" y1="63" x2="74" y2="79" stroke="#dc2626" strokeWidth="2.5" />
            <rect x="114" y="58" width="42" height="26" rx="3" fill="#fff" stroke="#cbd5e1" />
            <text x="166" y="75" fontSize="10" fontWeight="700" fill="#b91c1c">
              NULA ✗
            </text>
          </svg>
          <p className="text-sm text-slate-700">
            Puedes elegir partidos distintos en la franja superior y en la franja inferior (voto
            cruzado). Si te equivocas en una franja, <strong>la otra sigue siendo válida</strong>.
          </p>
        </CardContent>
      </Card>

      {/* Bloque 3: Las 5 causales de nulidad (Arts. 161 y 163) */}
      <Card className="border-red-300 bg-red-50/30">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-red-950">
              <XCircle className="size-5 text-red-600" aria-hidden="true" />
              5 errores y prohibiciones que ANULAN tu voto
            </CardTitle>
            <Badge variant="destructive">Arts. 161 y 163, Ley N° 026</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {/* Causal 1: Doble marca */}
            <div className="flex flex-col rounded-lg border bg-white p-3">
              <svg
                viewBox="0 0 140 60"
                className="mb-2 h-14 w-full"
                role="img"
                aria-label="Nulo por doble marca en la misma franja"
              >
                <rect x="10" y="8" width="52" height="44" rx="4" fill="#fff" stroke="#dc2626" strokeWidth="2" />
                <line x1="23" y1="17" x2="49" y2="43" stroke="#dc2626" strokeWidth="3.5" strokeLinecap="round" />
                <line x1="49" y1="17" x2="23" y2="43" stroke="#dc2626" strokeWidth="3.5" strokeLinecap="round" />
                <rect x="78" y="8" width="52" height="44" rx="4" fill="#fff" stroke="#dc2626" strokeWidth="2" />
                <line x1="91" y1="17" x2="117" y2="43" stroke="#dc2626" strokeWidth="3.5" strokeLinecap="round" />
                <line x1="117" y1="17" x2="91" y2="43" stroke="#dc2626" strokeWidth="3.5" strokeLinecap="round" />
              </svg>
              <p className="text-xs font-bold text-red-800">1. Doble marca (Art. 161.I.c)</p>
              <p className="mt-1 text-xs text-slate-600">
                Marcar dos o más casillas en la misma franja anula esa franja.
              </p>
            </div>

            {/* Causal 2: Invasión de casilla vecina */}
            <div className="flex flex-col rounded-lg border bg-white p-3">
              <svg
                viewBox="0 0 140 60"
                className="mb-2 h-14 w-full"
                role="img"
                aria-label="Nulo por invasión a la casilla vecina"
              >
                <rect x="14" y="8" width="54" height="44" rx="2" fill="#fff" stroke="#475569" strokeWidth="2" />
                <rect x="72" y="8" width="54" height="44" rx="2" fill="#fff" stroke="#475569" strokeWidth="2" />
                <line x1="26" y1="14" x2="94" y2="46" stroke="#dc2626" strokeWidth="4" strokeLinecap="round" />
                <line x1="94" y1="14" x2="26" y2="46" stroke="#dc2626" strokeWidth="4" strokeLinecap="round" />
              </svg>
              <p className="text-xs font-bold text-red-800">2. Invasión de casilla (Art. 161.I.c)</p>
              <p className="mt-1 text-xs text-slate-600">
                Un trazo grande que cruza la línea divisoria hacia otro partido vuelve ambiguo el voto.
              </p>
            </div>

            {/* Causal 3: Fuera de recuadro o frases */}
            <div className="flex flex-col rounded-lg border bg-white p-3">
              <svg
                viewBox="0 0 140 60"
                className="mb-2 h-14 w-full"
                role="img"
                aria-label="Nulo por marca fuera de recuadro o frases escritas"
              >
                <rect x="20" y="20" width="100" height="32" rx="3" fill="#fff" stroke="#64748b" strokeWidth="1.5" />
                <text x="24" y="14" fontSize="10" fontWeight="700" fill="#dc2626">
                  ¡FUERA / FRASE!
                </text>
                <path
                  d="M25,36 Q55,22 75,38 T118,32"
                  fill="none"
                  stroke="#dc2626"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
              <p className="text-xs font-bold text-red-800">3. Fuera de recuadro o frases (Art. 161.I.c)</p>
              <p className="mt-1 text-xs text-slate-600">
                Escribir frases, rayar la boleta o marcar fuera del cuadro de voto anula la franja.
              </p>
            </div>

            {/* Causal 4: Boleta rota o sin firma */}
            <div className="flex flex-col rounded-lg border bg-white p-3">
              <svg
                viewBox="0 0 140 60"
                className="mb-2 h-14 w-full"
                role="img"
                aria-label="Nulo por papeleta rota o sin firma de jurados"
              >
                <path
                  d="M26,8 L104,8 L96,20 L114,28 L102,52 L26,52 Z"
                  fill="#fef2f2"
                  stroke="#dc2626"
                  strokeWidth="2"
                />
                <line x1="38" y1="36" x2="88" y2="36" stroke="#94a3b8" strokeDasharray="4 3" strokeWidth="2" />
                <text x="38" y="26" fontSize="9" fontWeight="700" fill="#b91c1c">
                  SIN FIRMA / ROTA
                </text>
              </svg>
              <p className="text-xs font-bold text-red-800">
                4. {causalBoleta?.titulo ?? 'Papeleta rota o sin firma'}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                {causalBoleta?.instruccion} ({causalBoleta?.base_legal})
              </p>
            </div>

            {/* Causal 5: Foto / Secreto / Coacción */}
            <div className="flex flex-col rounded-lg border bg-white p-3 sm:col-span-2 lg:col-span-2">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <svg
                  viewBox="0 0 120 64"
                  className="h-16 w-28 shrink-0"
                  role="img"
                  aria-label="Prohibido sacar fotos con celular o votar bajo presión"
                >
                  <rect x="34" y="6" width="32" height="52" rx="5" fill="#f8fafc" stroke="#334155" strokeWidth="2.5" />
                  <circle cx="50" cy="22" r="6" fill="#94a3b8" />
                  <rect x="42" y="34" width="16" height="16" rx="2" fill="#e2e8f0" />
                  <circle cx="50" cy="32" r="24" fill="none" stroke="#dc2626" strokeWidth="4" />
                  <line x1="33" y1="15" x2="67" y2="49" stroke="#dc2626" strokeWidth="4" strokeLinecap="round" />
                </svg>
                <div className="space-y-1 text-xs text-slate-600">
                  <p className="font-bold text-red-800">
                    5. {causalSecreto?.titulo} y {causalCoaccion?.titulo}
                  </p>
                  <p>
                    {causalSecreto?.instruccion} ({causalSecreto?.base_legal}).
                  </p>
                  <p>
                    {causalCoaccion?.instruccion} ({causalCoaccion?.base_legal}).
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
