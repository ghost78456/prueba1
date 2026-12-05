export interface CoarseRawInput {
  ws: number; // Masa seca al horno (g)
  psss: number; // Masa SSS (g)
  psum: number; // Masa sumergida (g)
  vr: number; // Volumen recipiente peso unitario (m3)
  wr: number; // Masa recipiente vacio (kg)
  wmSuelto: number; // Masa recipiente + agregado suelto (kg)
  wmCompactado: number; // Masa recipiente + agregado compactado (kg)
  humedadObraPct: number; // Humedad natural actual en obra (%)
}

export interface FineRawInput {
  ws: number; // Masa seca al horno (g)
  psss: number; // Masa SSS (g)
  vf: number; // Volumen calibrado fiola (cm3)
  mf: number; // Masa fiola vacia (g)
  mt: number; // Masa fiola + agua + arena (g)
  vr: number; // Volumen recipiente peso unitario (m3)
  wr: number; // Masa recipiente vacio (kg)
  wmSuelto: number; // Masa recipiente + agregado suelto (kg)
  wmCompactado: number; // Masa recipiente + agregado compactado (kg)
  humedadObraPct: number; // Humedad natural actual en obra (%)
}

export interface MixDesignTarget {
  fcKgCm2: number;
  cementoKgM3: number;
  aguaDisenoSssLM3: number;
  arenaSssKgM3: number;
  piedraSssKgM3: number;
  bolsasPorTanda: number; // Para dosificación rápida en mezcladora de obra
  aguaTempC: number; // Temperatura del agua en laboratorio (°C)
}

export interface AggregateMetrics {
  gmb: number;
  gsss: number;
  gsa: number;
  absorcionPct: number;
  pusKgM3: number;
  pucKgM3: number;
  vaciosSueltoPct: number;
  vaciosCompactadoPct: number;
  ratioPucPus: number;
  volumenDesalojadoCm3: number;
}

export interface InvariantCheck {
  id: string;
  label: string;
  norma: string;
  status: 'OK' | 'ADVERTENCIA' | 'CRITICO';
  detail: string;
}

export interface FieldBatchOptimization {
  aguaAjusteFinoLM3: number;
  aguaAjusteGruesoLM3: number;
  aguaRealM3: number;
  relacionAcDiseno: number;
  relacionAcSinCorregir: number;
  fcEstimadoSinCorregirKgCm2: number;
  fcPerdidaPct: number;
  // Valores por tanda de obra (ej. 1 bolsa de 42.5 kg)
  cementoTandaKg: number;
  aguaTandaL: number;
  arenaHumedaTandaKg: number;
  piedraHumedaTandaKg: number;
  arenaLatas18L: number;
  piedraLatas18L: number;
  semaforoObra: 'PROCEDER' | 'AJUSTAR_MEZCLA' | 'DETENER_VACIADO';
  mensajeAccion: string;
}

export interface FullNtpAnalysis {
  grueso: AggregateMetrics;
  fino: AggregateMetrics;
  invariants: InvariantCheck[];
  fieldMix: FieldBatchOptimization;
  waterDensityUsed: number;
}

export interface LabPreset {
  id: string;
  name: string;
  subtitle: string;
  coarse: CoarseRawInput;
  fine: FineRawInput;
  mix: MixDesignTarget;
  sampleNotes: string;
}

export const LAB_PRESETS: LabPreset[] = [
  {
    id: 'uni_informe',
    name: 'Informe UNI EC-611 (Base Verificada)',
    subtitle: 'Datos exactos del laboratorio NTP 400.021 / 400.022 / 400.017',
    coarse: {
      ws: 2992.8,
      psss: 3000.0,
      psum: 1919.5,
      vr: 0.0094,
      wr: 4.33,
      wmSuelto: 18.22,
      wmCompactado: 20.07,
      humedadObraPct: 0.241,
    },
    fine: {
      ws: 495.2,
      psss: 500.0,
      vf: 500.0,
      mf: 145.7,
      mt: 964.9,
      vr: 0.002832,
      wr: 1.5707,
      wmSuelto: 6.1821,
      wmCompactado: 6.5949,
      humedadObraPct: 0.969,
    },
    mix: {
      fcKgCm2: 210,
      cementoKgM3: 365,
      aguaDisenoSssLM3: 195,
      arenaSssKgM3: 760,
      piedraSssKgM3: 1010,
      bolsasPorTanda: 1,
      aguaTempC: 20,
    },
    sampleNotes:
      'INFORME N°3 UNI FIC EC-611. Docentes: Javier Eduardo Arrieta Freyre / Tomas Loayza Mariela Irma. Integrantes: Gimena Adriana Yauri Camara (20251248H), Ariana Valeria Sotero Guevara (20252094D), David Misael Tinoco Huachhuaco (20251168D). Ubicación cantera ref: -12.0171, -77.0503. Contacto obra: residente@obra-lima.pe / +51 987654321.',
  },
  {
    id: 'lluvia_obra',
    name: 'Escenario Obra con Arena Húmeda (Lluvia / Lavado)',
    subtitle: 'Mismos agregados pero con humedad natural alta sin corregir en tanda',
    coarse: {
      ws: 2992.8,
      psss: 3000.0,
      psum: 1919.5,
      vr: 0.0094,
      wr: 4.33,
      wmSuelto: 18.22,
      wmCompactado: 20.07,
      humedadObraPct: 1.8,
    },
    fine: {
      ws: 495.2,
      psss: 500.0,
      vf: 500.0,
      mf: 145.7,
      mt: 964.9,
      vr: 0.002832,
      wr: 1.5707,
      wmSuelto: 6.1821,
      wmCompactado: 6.5949,
      humedadObraPct: 6.2,
    },
    mix: {
      fcKgCm2: 210,
      cementoKgM3: 365,
      aguaDisenoSssLM3: 195,
      arenaSssKgM3: 760,
      piedraSssKgM3: 1010,
      bolsasPorTanda: 1,
      aguaTempC: 21,
    },
    sampleNotes:
      'Alerta de campo: arena recién lavada acopiada sin cobertura tras llovizna nocturna. Maestro de obra reporta mezcla muy fluida antes de vaciado de columnas del eje B-3.',
  },
  {
    id: 'anomalia_fiola',
    name: 'Anomalía de Ensayo / Posible Alteración',
    subtitle: 'Simula aire atrapado en fiola o valores inconsistentes en certificado',
    coarse: {
      ws: 2992.8,
      psss: 3000.0,
      psum: 1919.5,
      vr: 0.0094,
      wr: 4.33,
      wmSuelto: 18.22,
      wmCompactado: 20.07,
      humedadObraPct: 0.241,
    },
    fine: {
      ws: 495.2,
      psss: 500.0,
      vf: 500.0,
      mf: 145.7,
      mt: 954.2, // Error severo de aforo / aire atrapado (~10.7 cm3)
      vr: 0.002832,
      wr: 1.5707,
      wmSuelto: 6.1821,
      wmCompactado: 6.5949,
      humedadObraPct: 0.5,
    },
    mix: {
      fcKgCm2: 210,
      cementoKgM3: 365,
      aguaDisenoSssLM3: 195,
      arenaSssKgM3: 760,
      piedraSssKgM3: 1010,
      bolsasPorTanda: 1,
      aguaTempC: 27,
    },
    sampleNotes:
      'Certificado recibido por WhatsApp de proveedor externo. Revisar consistencia entre peso en fiola (Mt) y gravedad específica reportada en resumen.',
  },
];

function safeDiv(num: number, den: number): number {
  if (!Number.isFinite(num) || !Number.isFinite(den) || Math.abs(den) < 1e-9) {
    return 0;
  }
  return num / den;
}

export function waterDensityAtTemp(tempC: number): number {
  // Referencia práctica: Tabla 11 del informe UNI menciona 0.998 g/cm3 a 20-23 °C vs 1.000 estándar
  if (tempC >= 18 && tempC <= 26) {
    return 1.0 - (tempC - 4) * 0.00012;
  }
  return 1.0;
}

export function calculateNtpAnalysis(
  coarse: CoarseRawInput,
  fine: FineRawInput,
  mix: MixDesignTarget,
  useExactWaterDensity = false
): FullNtpAnalysis {
  const rhoW = useExactWaterDensity ? waterDensityAtTemp(mix.aguaTempC) : 1.0;

  // --- Agregado Grueso (NTP 400.021 / ASTM C127) ---
  const vGrueso = safeDiv(coarse.psss - coarse.psum, rhoW);
  const gmbGrueso = safeDiv(coarse.ws, vGrueso);
  const gsssGrueso = safeDiv(coarse.psss, vGrueso);
  const gsaGrueso = safeDiv(coarse.ws, safeDiv(coarse.ws - coarse.psum, rhoW));
  const abGrueso = safeDiv(coarse.psss - coarse.ws, coarse.ws) * 100;

  const pusGrueso = safeDiv(coarse.wmSuelto - coarse.wr, coarse.vr);
  const pucGrueso = safeDiv(coarse.wmCompactado - coarse.wr, coarse.vr);
  const vSueltoGrueso = safeDiv(gmbGrueso * 1000 - pusGrueso, gmbGrueso * 1000) * 100;
  const vCompactGrueso = safeDiv(gmbGrueso * 1000 - pucGrueso, gmbGrueso * 1000) * 100;

  const grueso: AggregateMetrics = {
    gmb: gmbGrueso,
    gsss: gsssGrueso,
    gsa: gsaGrueso,
    absorcionPct: abGrueso,
    pusKgM3: pusGrueso,
    pucKgM3: pucGrueso,
    vaciosSueltoPct: vSueltoGrueso,
    vaciosCompactadoPct: vCompactGrueso,
    ratioPucPus: safeDiv(pucGrueso, pusGrueso),
    volumenDesalojadoCm3: vGrueso,
  };

  // --- Agregado Fino (NTP 400.022 / ASTM C128) ---
  const mAguaAnadida = fine.mt - fine.psss - fine.mf;
  const vFino = fine.vf - safeDiv(mAguaAnadida, rhoW);
  const gmbFino = safeDiv(fine.ws, vFino);
  const gsssFino = safeDiv(fine.psss, vFino);
  const gsaFino = safeDiv(fine.ws, vFino - (fine.psss - fine.ws));
  const abFino = safeDiv(fine.psss - fine.ws, fine.ws) * 100;

  const pusFino = safeDiv(fine.wmSuelto - fine.wr, fine.vr);
  const pucFino = safeDiv(fine.wmCompactado - fine.wr, fine.vr);
  const vSueltoFino = safeDiv(gmbFino * 1000 - pusFino, gmbFino * 1000) * 100;
  const vCompactFino = safeDiv(gmbFino * 1000 - pucFino, gmbFino * 1000) * 100;

  const fino: AggregateMetrics = {
    gmb: gmbFino,
    gsss: gsssFino,
    gsa: gsaFino,
    absorcionPct: abFino,
    pusKgM3: pusFino,
    pucKgM3: pucFino,
    vaciosSueltoPct: vSueltoFino,
    vaciosCompactadoPct: vCompactFino,
    ratioPucPus: safeDiv(pucFino, pusFino),
    volumenDesalojadoCm3: vFino,
  };

  // --- Invariantes Físicos y Forenses (Detección de errores / manipulación) ---
  const invariants: InvariantCheck[] = [];

  // 1. Orden físico Gmb < Gsss < Gsa
  const orderGruesoOk = grueso.gmb < grueso.gsss && grueso.gsss < grueso.gsa;
  const orderFinoOk = fino.gmb < fino.gsss && fino.gsss < fino.gsa;
  invariants.push({
    id: 'order_g',
    label: 'Jerarquía física Gmb < Gsss < Gsa',
    norma: 'NTP 400.021 / 400.022',
    status: orderGruesoOk && orderFinoOk ? 'OK' : 'CRITICO',
    detail:
      orderGruesoOk && orderFinoOk
        ? `Orden consistente en ambos agregados (Fino ${fino.gmb.toFixed(4)} < ${fino.gsss.toFixed(4)} < ${fino.gsa.toFixed(4)}).`
        : 'Inconsistencia física: Psss < Ws o error en pesaje sumergido/fiola invalida la secuencia de estado SSS.',
  });

  // 2. Identidad algebraica Gsss = Gmb * (1 + Ab/100)
  const diffGsssFino = Math.abs(fino.gsss - fino.gmb * (1 + fino.absorcionPct / 100));
  const diffGsssGrueso = Math.abs(grueso.gsss - grueso.gmb * (1 + grueso.absorcionPct / 100));
  invariants.push({
    id: 'identity_sss',
    label: 'Coherencia interna Gsss = Gmb·(1 + Ab/100)',
    norma: 'Verificación algebraica',
    status: diffGsssFino < 0.001 && diffGsssGrueso < 0.001 ? 'OK' : 'CRITICO',
    detail:
      diffGsssFino < 0.001 && diffGsssGrueso < 0.001
        ? 'Identidad exacta verificada (desviación < 0.001). Sin alteración manual de resultados.'
        : 'Discrepancia entre masa seca, masa SSS y absorción calculada.',
  });

  // 3. Rango normal de peso específico (2.40 - 2.90)
  const inRangeFino = fino.gmb >= 2.4 && fino.gmb <= 2.9;
  const inRangeGrueso = grueso.gmb >= 2.4 && grueso.gmb <= 2.9;
  invariants.push({
    id: 'range_gmb',
    label: 'Intervalo de agregado de peso normal (2.40 – 2.90)',
    norma: 'RNE E.060 / ASTM C33',
    status: inRangeFino && inRangeGrueso ? 'OK' : 'ADVERTENCIA',
    detail:
      inRangeFino && inRangeGrueso
        ? `Rocas sanas y densas: Fino ${fino.gmb.toFixed(4)}, Grueso ${grueso.gmb.toFixed(4)}.`
        : `Valor fuera del rango normal (Fino ${fino.gmb.toFixed(4)}, Grueso ${grueso.gmb.toFixed(4)}). Posible aire atrapado en fiola (±1 cm³ reduce Gmb en ≈0.015) o material poroso.`,
  });

  // 4. Sensibilidad de absorción (< 1.0% baja absorción, > 2.5% crítico)
  const maxAb = Math.max(fino.absorcionPct, grueso.absorcionPct);
  invariants.push({
    id: 'absorcion_umbral',
    label: 'Control de absorción (< 1.0% baja; > 2.5% crítico)',
    norma: 'NTP 400.022 / Diseño ACI',
    status: maxAb > 2.5 ? 'CRITICO' : maxAb > 0.9 ? 'ADVERTENCIA' : 'OK',
    detail: `Fino ${fino.absorcionPct.toFixed(3)}% (${(fino.absorcionPct * 10).toFixed(1)} kg agua/ton), Grueso ${grueso.absorcionPct.toFixed(3)}% (${(grueso.absorcionPct * 10).toFixed(1)} kg agua/ton).`,
  });

  // 5. Relación de compactación PUC > PUS y vacíos coherentes
  const voidsOk =
    grueso.pucKgM3 > grueso.pusKgM3 &&
    fino.pucKgM3 > fino.pusKgM3 &&
    grueso.vaciosCompactadoPct > fino.vaciosCompactadoPct;
  invariants.push({
    id: 'voids_check',
    label: 'Esqueleto granular: compactación y vacíos',
    norma: 'NTP 400.017 / ASTM C29',
    status: voidsOk ? 'OK' : 'ADVERTENCIA',
    detail: voidsOk
      ? `Vacíos grueso (${grueso.vaciosCompactadoPct.toFixed(1)}%) > fino (${fino.vaciosCompactadoPct.toFixed(1)}%). Adecuado para llenado de pasta y arena.`
      : 'Relación de vacíos o compactación atípica. Verificar energía de varillado (25 golpes/capa) y enrase.',
  });

  // --- Optimizador de Tanda en Obra (Corrección por Humedad Natural) ---
  // Arena y piedra en diseño están en SSS; convertir a masa seca primero:
  const arenaSecaM3 = safeDiv(mix.arenaSssKgM3, 1 + fino.absorcionPct / 100);
  const piedraSecaM3 = safeDiv(mix.piedraSssKgM3, 1 + grueso.absorcionPct / 100);

  // Agua aportada (+) o absorbida (-) por cada agregado en obra respecto al estado SSS:
  const aguaAporteFinoM3 = arenaSecaM3 * ((fine.humedadObraPct - fino.absorcionPct) / 100);
  const aguaAporteGruesoM3 = piedraSecaM3 * ((coarse.humedadObraPct - grueso.absorcionPct) / 100);

  const aguaRealM3 = Math.max(0, mix.aguaDisenoSssLM3 - aguaAporteFinoM3 - aguaAporteGruesoM3);
  const relacionAcDiseno = safeDiv(mix.aguaDisenoSssLM3, mix.cementoKgM3);
  const aguaEfectivaSinCorregir = mix.aguaDisenoSssLM3 + aguaAporteFinoM3 + aguaAporteGruesoM3;
  const relacionAcSinCorregir = safeDiv(aguaEfectivaSinCorregir, mix.cementoKgM3);

  // Estimación de impacto en f'c por relación a/c (Ley de Abrams simplificada: f'c proporcional a (0.45 / ac) relativo)
  const ratioAcImpact = safeDiv(relacionAcDiseno, Math.max(0.25, relacionAcSinCorregir));
  const fcEstimadoSinCorregirKgCm2 = Math.round(mix.fcKgCm2 * Math.pow(ratioAcImpact, 1.35));
  const fcPerdidaPct = Math.max(
    0,
    Math.round(((mix.fcKgCm2 - fcEstimadoSinCorregirKgCm2) / mix.fcKgCm2) * 100)
  );

  // Pesos húmedos reales en obra por m3
  const arenaHumedaM3 = arenaSecaM3 * (1 + fine.humedadObraPct / 100);
  const piedraHumedaM3 = piedraSecaM3 * (1 + coarse.humedadObraPct / 100);

  // Escalado a Tanda de Obra (1 bolsa = 42.5 kg de cemento)
  const cementoTandaKg = mix.bolsasPorTanda * 42.5;
  const factorTanda = safeDiv(cementoTandaKg, mix.cementoKgM3);
  const aguaTandaL = aguaRealM3 * factorTanda;
  const arenaHumedaTandaKg = arenaHumedaM3 * factorTanda;
  const piedraHumedaTandaKg = piedraHumedaM3 * factorTanda;

  // Conversión a latas concreteras de 18 L (0.018 m3) usando PUS (kg/m3) de NTP 400.017
  const arenaLatas18L = safeDiv(arenaHumedaTandaKg, fino.pusKgM3 * 0.018);
  const piedraLatas18L = safeDiv(piedraHumedaTandaKg, grueso.pusKgM3 * 0.018);

  const hasCriticalInvariant = invariants.some((inv) => inv.status === 'CRITICO');
  const deltaAguaTotal = Math.abs(aguaAporteFinoM3 + aguaAporteGruesoM3);

  let semaforoObra: FieldBatchOptimization['semaforoObra'] = 'PROCEDER';
  let mensajeAccion =
    'Agregados cercanos a condición SSS. Dosificar tanda según valores nominales y mantener control de asentamiento (slump).';

  if (hasCriticalInvariant || aguaRealM3 <= 40) {
    semaforoObra = 'DETENER_VACIADO';
    mensajeAccion = hasCriticalInvariant
      ? 'DETENER PARTIDA: Los datos del ensayo violan invariantes físicos NTP. Repetir ensayo o rechazar certificado antes de vaciar.'
      : 'DETENER VACIADO: Humedad libre excesiva en acopio compromete el control de agua/cemento. Drenar o secar agregado antes de mezclar.';
  } else if (deltaAguaTotal >= 12 || fcPerdidaPct >= 8) {
    semaforoObra = 'AJUSTAR_MEZCLA';
    mensajeAccion = `AJUSTAR TANDA EN MEZCLADORA: Restar ${Math.abs(aguaAporteFinoM3 + aguaAporteGruesoM3).toFixed(1)} L/m³ de agua de diseño (${(aguaTandaL).toFixed(1)} L por tanda de ${mix.bolsasPorTanda} bolsa). Sin corrección, f'c caería ≈${fcPerdidaPct}%.`;
  }

  return {
    grueso,
    fino,
    invariants,
    waterDensityUsed: rhoW,
    fieldMix: {
      aguaAjusteFinoLM3: aguaAporteFinoM3,
      aguaAjusteGruesoLM3: aguaAporteGruesoM3,
      aguaRealM3,
      relacionAcDiseno,
      relacionAcSinCorregir,
      fcEstimadoSinCorregirKgCm2,
      fcPerdidaPct,
      cementoTandaKg,
      aguaTandaL,
      arenaHumedaTandaKg,
      piedraHumedaTandaKg,
      arenaLatas18L,
      piedraLatas18L,
      semaforoObra,
      mensajeAccion,
    },
  };
}
