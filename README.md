# Practica tu Voto Bolivia 2026 (Beta)

Simulador educativo ciudadano y **Modo Jurado de Mesa** (Ley N° 026 del Régimen Electoral) diseñado como aplicación web estática 100 % *offline-first* (PWA + Capacitor), con peso total inferior a 3 MB.

> **Aviso de privacidad:** Herramienta exclusivamente educativa y de práctica. No solicita carnet de identidad, no almacena preferencias políticas ni emite constancia de voto. Todos los trazos se procesan localmente en el navegador.

---

## Arquitectura y dependencias

- **Frontend:** React 19 + TypeScript + Vite 6
- **Estilos y UI:** Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`, `clsx`, `tailwind-merge`, `class-variance-authority` (compatible con `shadcn/ui`)
- **Offline / Móvil:** `vite-plugin-pwa` (`registerType: 'autoUpdate'`, Workbox precache `**/*.{js,css,html,svg,json}`) + `@capacitor/core` (`webDir: 'dist'`)
- **Pruebas E2E:** `@playwright/test` (Chromium en escritorio 1280×800 y móvil 390×844)
- **Fuente única de reglas:** `src/data/reglas_voto.json`

---

## Desarrollo local

1. Instalar dependencias:

   ```bash
   npm install
   ```

2. Iniciar servidor de desarrollo:

   ```bash
   npm run dev
   ```

3. Compilar y verificar tipos para producción:

   ```bash
   npm run build
   ```

4. Previsualizar compilación local (incluye Service Worker PWA):

   ```bash
   npm run preview
   ```

5. Ejecutar pruebas E2E con Playwright (asegura Chromium instalado con `npx playwright install chromium`):

   ```bash
   npx playwright test
   ```

---

## Despliegue en GitHub Pages

El proyecto está configurado con `base: './'` en `vite.config.ts` para funcionar tanto en subrutas de GitHub Pages (`https://<usuario>.github.io/<repo>/`) como empaquetado en Capacitor.

1. Compilar los artefactos estáticos en `dist/`:

   ```bash
   npm run build
   ```

2. Publicar el contenido de `dist/` en la rama `gh-pages` o mediante GitHub Actions (`actions/upload-pages-artifact` + `actions/deploy-pages`).

---

## Empaquetado móvil con Capacitor

El archivo `capacitor.config.ts` apunta a `webDir: 'dist'` (`appId: 'bo.edu.usfx.practicatuvoto'`). Tras ejecutar `npm run build`, sincroniza con tus plataformas nativas (`npx cap sync`).

---

## Telemetría Beta Anónima (`VITE_BETA_WEBHOOK_URL`)

Durante la prueba piloto académica, la aplicación guarda localmente los registros anónimos en `localStorage` (con descarga manual en CSV desde el pie de página) y, si existe conexión y la variable `VITE_BETA_WEBHOOK_URL` está configurada, envía un `POST` (`mode: 'no-cors'`) con los campos permitidos definidos en `src/data/reglas_voto.json`.

### Configuración con Google Apps Script + Google Drive / Sheets

1. Crea una hoja de cálculo en Google Sheets y abre **Extensiones → Apps Script**.
2. Implementa una función `doPost(e)` que parsee `JSON.parse(e.postData.contents)` y agregue una fila con los 15 campos anónimos permitidos (`session_id_aleatorio`, `timestamp_iso`, `grupo_etario`, `area_residencia`, `departamento_elegido`, `idioma_usado`, `modo_accesibilidad`, `intento_1_franja_1_codigo`, `intento_1_franja_2_codigo`, `intento_2_franja_1_codigo`, `intento_2_franja_2_codigo`, `tiempo_segundos`, `puntaje_claridad_guia_1_5`, `puntaje_facilidad_1_5`, `puntaje_utilidad_offline_1_5`).
3. Despliega como **Aplicación web** (*Ejecutar como: Yo*; *Quién tiene acceso: Cualquier usuario*).
4. Configura la URL generada en tu entorno de compilación (por ejemplo `.env.local` o secreto de GitHub Actions):

   ```env
   VITE_BETA_WEBHOOK_URL=https://script.google.com/macros/s/TU_DEPLOYMENT_ID/exec
   ```
