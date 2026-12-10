import { useState } from 'react';
import { Download, Scale, Vote } from 'lucide-react';
import reglasData from '@/data/reglas_voto.json';
import { AccessibilityBar } from '@/components/AccessibilityBar';
import { ModoJurado } from '@/components/ModoJurado';
import { SimuladorCiudadano } from '@/components/SimuladorCiudadano';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { exportarRegistrosCSV, obtenerRegistrosLocales } from '@/lib/telemetriaBeta';
import type { EscalaFuente, IdiomaInterfaz } from '@/types/reglas';

type TabActiva = 'simulador' | 'modo_jurado';

export function App() {
  const [tabActiva, setTabActiva] = useState<TabActiva>('simulador');
  const [altoContraste, setAltoContraste] = useState(false);
  const [escalaFuente, setEscalaFuente] = useState<EscalaFuente>('normal');
  const [idioma, setIdioma] = useState<IdiomaInterfaz>('castellano');
  const [textoLecturaSimulador, setTextoLecturaSimulador] = useState<string>(
    reglasData.mensajes_clave.aviso_privacidad_institucional,
  );
  const [totalRegistrosLocales, setTotalRegistrosLocales] = useState<number>(() =>
    obtenerRegistrosLocales().length,
  );
  const [mensajeCsv, setMensajeCsv] = useState<string | null>(null);

  const textoLecturaActual =
    tabActiva === 'simulador'
      ? textoLecturaSimulador
      : `Modo Jurado de Mesa, artículo 173 de la Ley 026. ${reglasData.modo_jurado_casos.fundamento}`;

  const handleExportarCsv = () => {
    const cantidad = exportarRegistrosCSV();
    setTotalRegistrosLocales(cantidad);
    setMensajeCsv(
      cantidad > 0
        ? `CSV exportado (${cantidad} registro${cantidad === 1 ? '' : 's'}).`
        : 'CSV exportado (0 registros guardados aún).',
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <AccessibilityBar
        altoContraste={altoContraste}
        onAltoContrasteChange={setAltoContraste}
        escalaFuente={escalaFuente}
        onEscalaFuenteChange={setEscalaFuente}
        idioma={idioma}
        onIdiomaChange={setIdioma}
        textoLecturaActual={textoLecturaActual}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-3 py-4 sm:px-4 sm:py-6">
        <Tabs
          value={tabActiva}
          onValueChange={(val) => setTabActiva(val as TabActiva)}
          className="space-y-4"
        >
          <TabsList className="grid h-auto w-full grid-cols-2 p-1">
            <TabsTrigger
              value="simulador"
              data-testid="tab-simulador"
              className="gap-2 py-2.5 text-xs font-bold sm:text-sm"
            >
              <Vote className="size-4 shrink-0" aria-hidden="true" />
              <span>Simulador Ciudadano</span>
            </TabsTrigger>
            <TabsTrigger
              value="modo_jurado"
              data-testid="tab-modo-jurado"
              className="gap-2 py-2.5 text-xs font-bold sm:text-sm"
            >
              <Scale className="size-4 shrink-0" aria-hidden="true" />
              <span>Modo Jurado (Art. 173)</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="simulador">
            <SimuladorCiudadano
              idioma={idioma}
              altoContraste={altoContraste}
              escalaFuente={escalaFuente}
              onTextoLecturaChange={setTextoLecturaSimulador}
              onRegistroGuardado={() =>
                setTotalRegistrosLocales(obtenerRegistrosLocales().length)
              }
            />
          </TabsContent>

          <TabsContent value="modo_jurado">
            <ModoJurado />
          </TabsContent>
        </Tabs>
      </main>

      <footer className="border-t bg-muted/30 py-4 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-3 px-3 sm:flex-row sm:items-center sm:px-4">
          <div className="space-y-1">
            <p className="font-semibold text-foreground/80">
              {reglasData.meta.nombre_sistema} · v{reglasData.meta.version}
            </p>
            <p>Base normativa: {reglasData.meta.base_normativa.join(' · ')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mensajeCsv && (
              <span data-testid="csv-status" className="text-[11px] font-medium">
                {mensajeCsv}
              </span>
            )}
            <Button
              type="button"
              variant="ghost"
              size="xs"
              data-testid="btn-exportar-csv"
              onClick={handleExportarCsv}
              className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <Download className="size-3.5" aria-hidden="true" />
              Exportar registros beta (CSV)
              {totalRegistrosLocales > 0 ? ` (${totalRegistrosLocales})` : ''}
            </Button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
