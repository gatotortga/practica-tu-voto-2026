import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';

const SCREENSHOT_DIR =
  'C:\\Users\\Usuario\\.gemini\\antigravity\\brain\\bbd5c3f6-6e6e-4d2a-8ad4-974e5d7e91ad\\qa-screenshots';

async function saveDesktopScreenshot(
  page: Page,
  projectName: string,
  filename: string,
): Promise<void> {
  if (projectName !== 'desktop') return;
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, filename),
    fullPage: true,
  });
}

async function scrollCenter(locator: Locator): Promise<void> {
  await locator.evaluate((el) => {
    el.scrollIntoView({ block: 'center', inline: 'center' });
  });
}

async function drawLine(
  page: Page,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  steps = 12,
): Promise<void> {
  await page.mouse.move(x1, y1);
  await page.mouse.down();
  await page.mouse.move(x2, y2, { steps });
  await page.mouse.up();
}

async function drawXInsideCasilla(page: Page, casilla: Locator): Promise<void> {
  await scrollCenter(casilla);
  const box = await casilla.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;

  const left = box.x + box.width * 0.25;
  const right = box.x + box.width * 0.75;
  const top = box.y + box.height * 0.25;
  const bottom = box.y + box.height * 0.75;

  await drawLine(page, left, top, right, bottom, 10);
  await drawLine(page, right, top, left, bottom, 10);
}

async function navigateToPapeleta(page: Page): Promise<void> {
  await page.goto('/');

  // Pantalla 1: Consentimiento + perfil anónimo
  const btnIniciar = page.getByTestId('btn-iniciar-simulador');
  await expect(btnIniciar).toBeDisabled();

  await page.getByTestId('checkbox-consentimiento').click();
  await expect(btnIniciar).toBeEnabled();

  await btnIniciar.click();

  // Pantalla 2: Filtro territorial
  await expect(page.getByTestId('pantalla-filtro_territorial')).toBeVisible();
  await page.getByTestId('btn-continuar-priming').click();

  // Pantalla 3: Priming procedimental
  await expect(page.getByTestId('pantalla-priming_procedimental')).toBeVisible();
  await page.getByTestId('btn-ir-papeleta').click();

  // Pantalla 4: Papeleta
  await expect(page.getByTestId('pantalla-simulador_papeleta')).toBeVisible();
  await expect(page.getByTestId('papeleta-canvas')).toBeVisible();
}

test.describe('Practica tu Voto Bolivia 2026 - E2E QA', () => {
  test('1) Flujo completo: consentimiento -> filtro territorial -> priming -> papeleta', async ({
    page,
  }) => {
    await page.goto('/');

    // Pantalla 1: Privacidad, consentimiento obligatorio, edad y área
    await expect(page.getByTestId('pantalla-bienvenida_privacidad')).toBeVisible();
    await expect(page.getByTestId('banner-privacidad')).toContainText(
      'No pide carnet de identidad',
    );

    const btnIniciar = page.getByTestId('btn-iniciar-simulador');
    await expect(btnIniciar).toBeDisabled();

    await page.getByTestId('checkbox-consentimiento').click();
    await expect(btnIniciar).toBeEnabled();

    await page.getByTestId('select-grupo-etario').click();
    await page.getByTestId('option-etario-30-44').click();

    await page.getByTestId('radio-area-rural').click();
    await btnIniciar.click();

    // Pantalla 2: Filtro territorial (departamento + circunscripción + preview)
    await expect(page.getByTestId('pantalla-filtro_territorial')).toBeVisible();
    await page.getByTestId('select-departamento').click();
    await page.getByTestId('option-depto-CB').click();
    await expect(page.getByTestId('preview-franjas')).toContainText('Cochabamba');
    await expect(page.getByTestId('preview-franjas')).toContainText('Franja 1');
    await expect(page.getByTestId('preview-franjas')).toContainText('Franja 2');
    await page.getByTestId('btn-continuar-priming').click();

    // Pantalla 3: Priming procedimental
    await expect(page.getByTestId('pantalla-priming_procedimental')).toBeVisible();
    await expect(page.getByTestId('priming-illustrations')).toBeVisible();
    await page.getByTestId('btn-ir-papeleta').click();

    // Pantalla 4: Papeleta lista para marcar
    await expect(page.getByTestId('pantalla-simulador_papeleta')).toBeVisible();
    await expect(page.getByTestId('badge-intento')).toContainText('Intento 1 de 2');
    await expect(page.getByTestId('papeleta-canvas')).toBeVisible();
  });

  test('2) Voto Válido + Voto Cruzado (ORG_A en Franja 1 y ORG_C en Franja 2)', async ({
    page,
  }, testInfo) => {
    await navigateToPapeleta(page);

    await drawXInsideCasilla(page, page.getByTestId('casilla-franja_1-ORG_A'));
    await drawXInsideCasilla(page, page.getByTestId('casilla-franja_2-ORG_C'));

    await saveDesktopScreenshot(page, testInfo.project.name, 'papeleta-voto-cruzado-desktop.png');

    await page.getByTestId('btn-evaluar-voto').click();

    await expect(page.getByTestId('pantalla-diagnostico_resultado')).toBeVisible();

    const diagF1 = page.getByTestId('diagnostico-franja_1');
    const diagF2 = page.getByTestId('diagnostico-franja_2');

    await expect(diagF1).toHaveAttribute('data-color', 'green');
    await expect(diagF1).toHaveAttribute('data-codigo', 'VALIDO');
    await expect(diagF1).toContainText('Art. 161.I, inc. a, Ley N° 026');

    await expect(diagF2).toHaveAttribute('data-color', 'green');
    await expect(diagF2).toHaveAttribute('data-codigo', 'VALIDO');

    await saveDesktopScreenshot(page, testInfo.project.name, 'diagnostico-valido-desktop.png');
  });

  test('3) Voto Blanco al evaluar sin dibujar marcas', async ({ page }) => {
    await navigateToPapeleta(page);

    await page.getByTestId('btn-evaluar-voto').click();

    await expect(page.getByTestId('pantalla-diagnostico_resultado')).toBeVisible();

    const diagF1 = page.getByTestId('diagnostico-franja_1');
    const diagF2 = page.getByTestId('diagnostico-franja_2');

    await expect(diagF1).toHaveAttribute('data-color', 'gray');
    await expect(diagF1).toHaveAttribute('data-codigo', 'BLANCO');
    await expect(diagF1).toContainText('Art. 161.I, inc. b, Ley N° 026');

    await expect(diagF2).toHaveAttribute('data-color', 'gray');
    await expect(diagF2).toHaveAttribute('data-codigo', 'BLANCO');
  });

  test('4) Doble Marca + Independencia de Franja (F1 NULO_DOBLE_MARCA, F2 VALIDO)', async ({
    page,
  }) => {
    await navigateToPapeleta(page);

    // Doble marca en Franja 1: ORG_A y ORG_B
    await drawXInsideCasilla(page, page.getByTestId('casilla-franja_1-ORG_A'));
    await drawXInsideCasilla(page, page.getByTestId('casilla-franja_1-ORG_B'));

    // Marca válida única en Franja 2: ORG_D
    await drawXInsideCasilla(page, page.getByTestId('casilla-franja_2-ORG_D'));

    await page.getByTestId('btn-evaluar-voto').click();

    await expect(page.getByTestId('pantalla-diagnostico_resultado')).toBeVisible();

    const diagF1 = page.getByTestId('diagnostico-franja_1');
    const diagF2 = page.getByTestId('diagnostico-franja_2');

    await expect(diagF1).toHaveAttribute('data-color', 'red');
    await expect(diagF1).toHaveAttribute('data-codigo', 'NULO_DOBLE_MARCA');
    await expect(diagF1).toContainText('Art. 161.I, inc. c, Ley N° 026');

    await expect(diagF2).toHaveAttribute('data-color', 'green');
    await expect(diagF2).toHaveAttribute('data-codigo', 'VALIDO');
  });

  test('5) Invasión de Casilla Vecina (trazo continuo de ORG_A hacia ORG_B)', async ({
    page,
  }) => {
    await navigateToPapeleta(page);

    const boxA = await (async () => {
      const loc = page.getByTestId('casilla-franja_1-ORG_A');
      await scrollCenter(loc);
      return loc.boundingBox();
    })();
    const boxB = await page.getByTestId('casilla-franja_1-ORG_B').boundingBox();

    expect(boxA).not.toBeNull();
    expect(boxB).not.toBeNull();
    if (!boxA || !boxB) return;

    // Trazo continuo que inicia dentro de ORG_A (mayor parte en A) e invade ORG_B
    const startX = boxA.x + boxA.width * 0.4;
    const startY = boxA.y + boxA.height * 0.5;
    const endX = boxB.x + boxB.width * 0.4;
    const endY = boxB.y + boxB.height * 0.5;
    await drawLine(page, startX, startY, endX, endY, 20);

    await page.getByTestId('btn-evaluar-voto').click();

    await expect(page.getByTestId('pantalla-diagnostico_resultado')).toBeVisible();

    const diagF1 = page.getByTestId('diagnostico-franja_1');
    await expect(diagF1).toHaveAttribute('data-color', 'red');
    await expect(diagF1).toHaveAttribute('data-codigo', 'NULO_INVASION_CASILLA');
    await expect(diagF1).toContainText('Art. 161.I, inc. c, Ley N° 026');
  });

  test('6) Fuera de Recuadro (trazo en margen/encabezado de Franja 1)', async ({ page }) => {
    await navigateToPapeleta(page);

    const headerF1 = page.getByTestId('franja-header-franja_1');
    await scrollCenter(headerF1);
    const headerBox = await headerF1.boundingBox();
    expect(headerBox).not.toBeNull();
    if (!headerBox) return;

    await drawLine(
      page,
      headerBox.x + headerBox.width * 0.25,
      headerBox.y + headerBox.height * 0.5,
      headerBox.x + headerBox.width * 0.65,
      headerBox.y + headerBox.height * 0.5,
      12,
    );

    await page.getByTestId('btn-evaluar-voto').click();

    await expect(page.getByTestId('pantalla-diagnostico_resultado')).toBeVisible();

    const diagF1 = page.getByTestId('diagnostico-franja_1');
    await expect(diagF1).toHaveAttribute('data-color', 'red');
    await expect(diagF1).toHaveAttribute('data-codigo', 'NULO_FUERA_DE_RECUADRO');
    await expect(diagF1).toContainText('Art. 161.I, inc. c, Ley N° 026');
  });

  test('7) Modo Jurado y Accesibilidad (Alto Contraste + evaluación de casos)', async ({
    page,
  }, testInfo) => {
    await page.goto('/');

    // Verificar toggle de Alto Contraste en AccessibilityBar
    const htmlEl = page.locator('html');
    await expect(htmlEl).not.toHaveClass(/alto-contraste/);

    const switchContraste = page.getByTestId('switch-alto-contraste');
    await switchContraste.click();
    await expect(htmlEl).toHaveClass(/alto-contraste/);

    await switchContraste.click();
    await expect(htmlEl).not.toHaveClass(/alto-contraste/);

    // Cambiar a pestaña Modo Jurado de Mesa
    await page.getByTestId('tab-modo-jurado').click();
    await expect(page.getByTestId('jurado-caso-actual')).toContainText('J01');
    await expect(page.getByTestId('jurado-score')).toContainText('0 / 10');

    // Caso J01: X limpia -> VALIDO
    await page.getByTestId('jurado-btn-VALIDO').click();
    await expect(page.getByTestId('jurado-feedback')).toContainText('¡Correcto!');
    await expect(page.getByTestId('jurado-feedback')).toContainText('Art. 161.I.a');
    await expect(page.getByTestId('jurado-score')).toContainText('1 / 10');

    // Navegar a J08 (mixto_nulo_valido -> VALIDO_PARCIAL)
    await page.getByTestId('jurado-nav-J08').click();
    await expect(page.getByTestId('jurado-caso-actual')).toContainText('J08');
    await page.getByTestId('jurado-btn-VALIDO_PARCIAL').click();
    await expect(page.getByTestId('jurado-feedback')).toContainText('¡Correcto!');
    await expect(page.getByTestId('jurado-feedback')).toContainText('Art. 161.II');
    await expect(page.getByTestId('jurado-score')).toContainText('2 / 10');

    await saveDesktopScreenshot(page, testInfo.project.name, 'modo-jurado-desktop.png');
  });
});
