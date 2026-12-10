import React, { useEffect, useState } from 'react';
import { Contrast, Globe, Type, Volume2, VolumeX } from 'lucide-react';
import reglasData from '@/data/reglas_voto.json';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { EscalaFuente, IdiomaInterfaz, IdiomaTexto } from '@/types/reglas';

export interface AccessibilityBarProps {
  altoContraste: boolean;
  onAltoContrasteChange: (valor: boolean) => void;
  escalaFuente: EscalaFuente;
  onEscalaFuenteChange: (escala: EscalaFuente) => void;
  idioma: IdiomaInterfaz;
  onIdiomaChange: (idioma: IdiomaInterfaz) => void;
  textoLecturaActual: string;
}

const IDIOMAS = reglasData.accesibilidad_e_idiomas.idiomas_interfaz as Record<
  IdiomaInterfaz,
  IdiomaTexto
>;

const ESCALAS_ETIQUETAS: Record<EscalaFuente, { corto: string; aria: string }> = {
  normal: { corto: 'A', aria: 'Tamaño de texto normal' },
  grande: { corto: 'A+', aria: 'Tamaño de texto grande' },
  extra_grande: { corto: 'A++', aria: 'Tamaño de texto extra grande' },
};

export function leerTextoEnVozAlta(texto: string, onEnd?: () => void): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(texto);
    const voces = window.speechSynthesis.getVoices();
    const vozBo =
      voces.find((v) => v.lang.toLowerCase() === 'es-bo') ||
      voces.find((v) => v.lang.toLowerCase().startsWith('es-')) ||
      voces.find((v) => v.lang.toLowerCase().startsWith('es'));
    if (vozBo) {
      utterance.voice = vozBo;
      utterance.lang = vozBo.lang;
    } else {
      utterance.lang = 'es-BO';
    }
    utterance.rate = 0.95;
    if (onEnd) {
      utterance.onend = onEnd;
      utterance.onerror = onEnd;
    }
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export const AccessibilityBar: React.FC<AccessibilityBarProps> = ({
  altoContraste,
  onAltoContrasteChange,
  escalaFuente,
  onEscalaFuenteChange,
  idioma,
  onIdiomaChange,
  textoLecturaActual,
}) => {
  const [leyendo, setLeyendo] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    if (altoContraste) {
      root.classList.add('alto-contraste');
      body.classList.add('alto-contraste');
    } else {
      root.classList.remove('alto-contraste');
      body.classList.remove('alto-contraste');
    }
  }, [altoContraste]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('fuente-normal', 'fuente-grande', 'fuente-extra_grande');
    root.classList.add(`fuente-${escalaFuente}`);
  }, [escalaFuente]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggleLectura = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (leyendo) {
      window.speechSynthesis.cancel();
      setLeyendo(false);
      return;
    }
    const saludo = IDIOMAS[idioma]?.saludo ?? '';
    const contenido = `${saludo}. ${textoLecturaActual}`.trim();
    const ok = leerTextoEnVozAlta(contenido, () => setLeyendo(false));
    setLeyendo(ok);
  };

  const escalas = reglasData.accesibilidad_e_idiomas.escalas_fuente as EscalaFuente[];

  return (
    <header
      data-testid="accessibility-bar"
      className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-4">
        {/* Marca institucional compacta + saludo intercultural */}
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
            2026
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold tracking-tight sm:text-sm">
              {reglasData.meta.nombre_sistema}
            </p>
            <p
              data-testid="saludo-intercultural"
              className="truncate text-[11px] text-muted-foreground"
            >
              {IDIOMAS[idioma]?.saludo}
            </p>
          </div>
        </div>

        {/* Controles de accesibilidad */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Selector de idioma intercultural */}
          <div className="flex items-center gap-1.5">
            <Globe className="size-3.5 text-muted-foreground" aria-hidden="true" />
            <Select
              value={idioma}
              onValueChange={(val) => onIdiomaChange(val as IdiomaInterfaz)}
            >
              <SelectTrigger
                size="sm"
                data-testid="select-idioma"
                aria-label="Idioma de interfaz intercultural"
                className="h-8 min-w-[110px] text-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(IDIOMAS) as IdiomaInterfaz[]).map((key) => (
                  <SelectItem
                    key={key}
                    value={key}
                    data-testid={`option-idioma-${key}`}
                  >
                    {IDIOMAS[key].etiqueta}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Escala de fuente */}
          <div
            className="flex items-center rounded-md border bg-muted/40 p-0.5"
            role="group"
            aria-label="Tamaño de fuente"
          >
            <Type className="mx-1.5 size-3.5 text-muted-foreground" aria-hidden="true" />
            {escalas.map((esc) => {
              const info = ESCALAS_ETIQUETAS[esc] ?? { corto: esc, aria: esc };
              const activo = escalaFuente === esc;
              return (
                <Button
                  key={esc}
                  type="button"
                  size="xs"
                  variant={activo ? 'default' : 'ghost'}
                  data-testid={`btn-fuente-${esc}`}
                  aria-label={info.aria}
                  aria-pressed={activo}
                  onClick={() => onEscalaFuenteChange(esc)}
                  className="h-6 px-2 text-xs font-semibold"
                >
                  {info.corto}
                </Button>
              );
            })}
          </div>

          {/* Alto contraste */}
          <label
            htmlFor="switch-alto-contraste"
            className="flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium"
          >
            <Contrast className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Alto contraste</span>
            <Switch
              id="switch-alto-contraste"
              size="sm"
              data-testid="switch-alto-contraste"
              aria-label="Activar modo alto contraste"
              checked={altoContraste}
              onCheckedChange={onAltoContrasteChange}
            />
          </label>

          {/* Lectura en voz alta (Web Speech API) */}
          <Button
            type="button"
            size="sm"
            variant={leyendo ? 'destructive' : 'outline'}
            data-testid="btn-leer-voz"
            onClick={handleToggleLectura}
            aria-label={leyendo ? 'Detener lectura en voz alta' : 'Escuchar pantalla en voz alta'}
            className="h-8 gap-1.5 text-xs"
          >
            {leyendo ? (
              <>
                <VolumeX className="size-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Detener voz</span>
              </>
            ) : (
              <>
                <Volume2 className="size-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Escuchar</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </header>
  );
};
