import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Droplets,
  OctagonAlert,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { AiAuditPanel, AuditResponsePayload } from './components/AiAuditPanel';
import { CyberShieldPanel } from './components/CyberShieldPanel';
import { IcePilotPanel } from './components/IcePilotPanel';
import { NtpCharts } from './components/NtpCharts';
import {
  calculateNtpAnalysis,
  CoarseRawInput,
  FineRawInput,
  LAB_PRESETS,
  MixDesignTarget,
} from './lib/ntpEngine';

type TabId = 'laboratorio' | 'obra' | 'ice' | 'ciber' | 'ia';

export default function App() {
  const defaultPreset = LAB_PRESETS[0];

  const [activeTab, setActiveTab] = useState<TabId>('laboratorio');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(defaultPreset.id);
  const [coarse, setCoarse] = useState<CoarseRawInput>(defaultPreset.coarse);
  const [fine, setFine] = useState<FineRawInput>(defaultPreset.fine);
  const [mix, setMix] = useState<MixDesignTarget>(defaultPreset.mix);
  const [notes, setNotes] = useState<string>(defaultPreset.sampleNotes);
  const [useExactWaterDensity, setUseExactWaterDensity] = useState<boolean>(false);

  const [auditResult, setAuditResult] = useState<AuditResponsePayload | null>(null);
  const [auditLoading, setAuditLoading] = useState<boolean>(false);
  const [auditError, setAuditError] = useState<string | null>(null);

  const analysis = useMemo(
    () => calculateNtpAnalysis(coarse, fine, mix, useExactWaterDensity),
    [coarse, fine, mix, useExactWaterDensity]
  );

  const applyPreset = (presetId: string) => {
    const found = LAB_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setSelectedPresetId(found.id);
    setCoarse({ ...found.coarse });
    setFine({ ...found.fine });
    setMix({ ...found.mix });
    setNotes(found.sampleNotes);
    setAuditResult(null);
    setAuditError(null);
  };

  const updateCoarse = (field: keyof CoarseRawInput, value: string) => {
    const num = Number(value);
    if (!Number.isFinite(num)) return;
    setCoarse((prev) => ({ ...prev, [field]: num }));
  };

  const updateFine = (field: keyof FineRawInput, value: string) => {
    const num = Number(value);
    if (!Number.isFinite(num)) return;
    setFine((prev) => ({ ...prev, [field]: num }));
  };

  const updateMix = (field: keyof MixDesignTarget, value: string) => {
    const num = Number(value);
    if (!Number.isFinite(num)) return;
    setMix((prev) => ({ ...prev, [field]: num }));
  };

  const handleRunAudit = async (
    attachment: { name: string; mimeType: string; data: string } | null
  ) => {
    setActiveTab('ia');
    setAuditLoading(true);
    setAuditError(null);
    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          coarse,
          fine,
          mix,
          useExactWaterDensity,
          notes,
          attachment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Error en el servidor al ejecutar la auditoría.');
      }
      setAuditResult(data);
    } catch (err) {
      setAuditError(
        err instanceof Error ? err.message : 'Error de conexión con el agente auditor.'
      );
    } finally {
      setAuditLoading(false);
    }
  };

  const criticalCount = analysis.invariants.filter((i) => i.status === 'CRITICO').length;
  const warningCount = analysis.invariants.filter((i) => i.status === 'ADVERTENCIA').length;

  const navItems: Array<{ id: TabId; label: string }> = [
    { id: 'laboratorio', label: 'Laboratorio NTP' },
    { id: 'obra', label: 'Mezcla en Obra' },
    { id: 'ice', label: 'Agenda ICE' },
    { id: 'ciber', label: 'Escudo Ciber' },
    { id: 'ia', label: 'Auditoría IA' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Barra superior: Contrato estricto de 3 zonas */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('laboratorio');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0"
          >
            ObraLab Guard
          </a>

          <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Navegación principal">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-sky-700 text-sky-800'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => handleRunAudit(null)}
            disabled={auditLoading}
            className="px-4 py-2 text-xs font-medium text-white bg-sky-700 rounded-md hover:bg-sky-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            {auditLoading ? 'Auditando...' : 'Auditar con IA'}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 py-8 space-y-6">
        {/* Encabezado contextual de caso + selector de escenarios */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="max-w-2xl">
            <div className="text-xs text-slate-500 mb-1">
              Control de Calidad de Agregados y Concreto · NTP 400.021 · NTP 400.022 · NTP 400.017
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
              Del ensayo de laboratorio a la tanda segura en obra
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {LAB_PRESETS.map((preset) => {
              const active = selectedPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
        </section>

        {/* Tira de 4 KPIs de ancho completo */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500">Peso específico de masa (Gmb)</div>
            <div className="mt-1.5 flex items-baseline gap-2 font-mono">
              <span className="text-xl font-semibold text-slate-900">
                {analysis.fino.gmb.toFixed(4)}
              </span>
              <span className="text-xs text-slate-400">fino</span>
              <span className="text-slate-300">/</span>
              <span className="text-xl font-semibold text-sky-700">
                {analysis.grueso.gmb.toFixed(4)}
              </span>
              <span className="text-xs text-slate-400">grueso</span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500">Absorción medida (Ab)</div>
            <div className="mt-1.5 flex items-baseline gap-2 font-mono">
              <span className="text-xl font-semibold text-slate-900">
                {analysis.fino.absorcionPct.toFixed(3)}%
              </span>
              <span className="text-xs text-slate-400">fino</span>
              <span className="text-slate-300">/</span>
              <span className="text-xl font-semibold text-sky-700">
                {analysis.grueso.absorcionPct.toFixed(3)}%
              </span>
              <span className="text-xs text-slate-400">grueso</span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500">Agua real en tanda ({mix.bolsasPorTanda} bolsa)</div>
            <div className="mt-1.5 flex items-baseline gap-2 font-mono">
              <span className="text-xl font-semibold text-slate-900">
                {analysis.fieldMix.aguaTandaL.toFixed(1)}
              </span>
              <span className="text-xs text-slate-500">L / tanda</span>
              <span className="text-xs text-slate-400 ml-auto">
                a/c {analysis.fieldMix.relacionAcDiseno.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="text-xs text-slate-500">Integridad física y estado en obra</div>
            <div className="mt-1.5 flex items-center gap-2">
              {criticalCount > 0 || analysis.fieldMix.semaforoObra === 'DETENER_VACIADO' ? (
                <>
                  <OctagonAlert className="w-5 h-5 text-rose-600 shrink-0" />
                  <span className="text-sm font-semibold text-rose-700">
                    Detener partida ({criticalCount} crítico)
                  </span>
                </>
              ) : warningCount > 0 || analysis.fieldMix.semaforoObra === 'AJUSTAR_MEZCLA' ? (
                <>
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                  <span className="text-sm font-semibold text-amber-800">
                    Ajustar agua en obra
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span className="text-sm font-semibold text-emerald-700">
                    5/5 Invariantes conformes
                  </span>
                </>
              )}
            </div>
          </div>
        </section>

        {/* PESTAÑA 1: LABORATORIO NTP */}
        {activeTab === 'laboratorio' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Columna izquierda: Datos crudos de laboratorio */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-sky-700" />
                    <h2 className="text-sm font-semibold text-slate-900">
                      Datos Experimentales de Laboratorio
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyPreset('uni_informe')}
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restaurar UNI
                  </button>
                </div>

                {/* Agregado Grueso */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-slate-700">
                    Agregado Grueso · NTP 400.021 / 400.017
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <label className="block">
                      <span className="text-[11px] text-slate-500">Ws seco (g)</span>
                      <input
                        type="number"
                        step="0.1"
                        value={coarse.ws}
                        onChange={(e) => updateCoarse('ws', e.target.value)}
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-slate-500">Psss (g)</span>
                      <input
                        type="number"
                        step="0.1"
                        value={coarse.psss}
                        onChange={(e) => updateCoarse('psss', e.target.value)}
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-slate-500">Psum (g)</span>
                      <input
                        type="number"
                        step="0.1"
                        value={coarse.psum}
                        onChange={(e) => updateCoarse('psum', e.target.value)}
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-slate-500">Wm suelto (kg)</span>
                      <input
                        type="number"
                        step="0.01"
                        value={coarse.wmSuelto}
                        onChange={(e) => updateCoarse('wmSuelto', e.target.value)}
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-slate-500">Wm comp. (kg)</span>
                      <input
                        type="number"
                        step="0.01"
                        value={coarse.wmCompactado}
                        onChange={(e) => updateCoarse('wmCompactado', e.target.value)}
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-slate-500">Wr / Vr (m³)</span>
                      <input
                        type="number"
                        step="0.0001"
                        value={coarse.vr}
                        onChange={(e) => updateCoarse('vr', e.target.value)}
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                      />
                    </label>
                  </div>
                </div>

                {/* Agregado Fino */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="text-xs font-semibold text-slate-700">
                    Agregado Fino · NTP 400.022 / Fiola 500 mL
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <label className="block">
                      <span className="text-[11px] text-slate-500">Ws seco (g)</span>
                      <input
                        type="number"
                        step="0.1"
                        value={fine.ws}
                        onChange={(e) => updateFine('ws', e.target.value)}
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-slate-500">Psss (g)</span>
                      <input
                        type="number"
                        step="0.1"
                        value={fine.psss}
                        onChange={(e) => updateFine('psss', e.target.value)}
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-slate-500">Mt total (g)</span>
                      <input
                        type="number"
                        step="0.1"
                        value={fine.mt}
                        onChange={(e) => updateFine('mt', e.target.value)}
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-slate-500">Mf fiola (g)</span>
                      <input
                        type="number"
                        step="0.1"
                        value={fine.mf}
                        onChange={(e) => updateFine('mf', e.target.value)}
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-slate-500">Wm suelto (kg)</span>
                      <input
                        type="number"
                        step="0.0001"
                        value={fine.wmSuelto}
                        onChange={(e) => updateFine('wmSuelto', e.target.value)}
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-slate-500">Wm comp. (kg)</span>
                      <input
                        type="number"
                        step="0.0001"
                        value={fine.wmCompactado}
                        onChange={(e) => updateFine('wmCompactado', e.target.value)}
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                      />
                    </label>
                  </div>
                </div>

                {/* Corrección térmica Tabla 11 */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useExactWaterDensity}
                      onChange={(e) => setUseExactWaterDensity(e.target.checked)}
                      className="rounded border-slate-300 text-sky-700 focus:ring-sky-600"
                    />
                    <span>Compensar densidad real del agua por temperatura</span>
                  </label>
                  <span className="text-xs font-mono text-slate-500 shrink-0">
                    ρw = {analysis.waterDensityUsed.toFixed(4)}
                  </span>
                </div>
              </div>

              {/* Columna derecha: Tabla de Resultados + Invariantes */}
              <div className="lg:col-span-7 space-y-6">
                {/* Tabla estilo Informe UNI Tabla 10 */}
                <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Resumen Calculado de Propiedades Físicas
                    </h2>
                    <span className="text-xs text-slate-500">Cálculo determinista sin redondeo previo</span>
                  </div>
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-2.5 px-4 font-medium">Parámetro</th>
                        <th className="py-2.5 px-4 font-medium">Unidad</th>
                        <th className="py-2.5 px-4 font-medium text-right">Agregado fino</th>
                        <th className="py-2.5 px-4 font-medium text-right">Agregado grueso</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      <tr className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-sans text-slate-800">Peso específico de masa, Gmb</td>
                        <td className="py-2.5 px-4 text-slate-400">—</td>
                        <td className="py-2.5 px-4 text-right text-slate-900">{analysis.fino.gmb.toFixed(4)}</td>
                        <td className="py-2.5 px-4 text-right text-slate-900">{analysis.grueso.gmb.toFixed(4)}</td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-sans text-slate-800">Peso específico SSS, Gsss</td>
                        <td className="py-2.5 px-4 text-slate-400">—</td>
                        <td className="py-2.5 px-4 text-right text-slate-900">{analysis.fino.gsss.toFixed(4)}</td>
                        <td className="py-2.5 px-4 text-right text-slate-900">{analysis.grueso.gsss.toFixed(4)}</td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-sans text-slate-800">Peso específico aparente, Gsa</td>
                        <td className="py-2.5 px-4 text-slate-400">—</td>
                        <td className="py-2.5 px-4 text-right text-slate-900">{analysis.fino.gsa.toFixed(4)}</td>
                        <td className="py-2.5 px-4 text-right text-slate-900">{analysis.grueso.gsa.toFixed(4)}</td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-sans text-slate-800">Absorción, Ab</td>
                        <td className="py-2.5 px-4 text-slate-400">%</td>
                        <td className="py-2.5 px-4 text-right text-slate-900">{analysis.fino.absorcionPct.toFixed(3)}</td>
                        <td className="py-2.5 px-4 text-right text-slate-900">{analysis.grueso.absorcionPct.toFixed(3)}</td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-sans text-slate-800">Peso unitario suelto, PUS</td>
                        <td className="py-2.5 px-4 text-slate-400">kg/m³</td>
                        <td className="py-2.5 px-4 text-right text-slate-900">{Math.round(analysis.fino.pusKgM3)}</td>
                        <td className="py-2.5 px-4 text-right text-slate-900">{Math.round(analysis.grueso.pusKgM3)}</td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-sans text-slate-800">Peso unitario compactado, PUC</td>
                        <td className="py-2.5 px-4 text-slate-400">kg/m³</td>
                        <td className="py-2.5 px-4 text-right text-slate-900">{Math.round(analysis.fino.pucKgM3)}</td>
                        <td className="py-2.5 px-4 text-right text-slate-900">{Math.round(analysis.grueso.pucKgM3)}</td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-sans text-slate-800">Contenido de vacíos (suelto / comp.)</td>
                        <td className="py-2.5 px-4 text-slate-400">%</td>
                        <td className="py-2.5 px-4 text-right text-slate-900">
                          {analysis.fino.vaciosSueltoPct.toFixed(1)} / {analysis.fino.vaciosCompactadoPct.toFixed(1)}
                        </td>
                        <td className="py-2.5 px-4 text-right text-slate-900">
                          {analysis.grueso.vaciosSueltoPct.toFixed(1)} / {analysis.grueso.vaciosCompactadoPct.toFixed(1)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Auditoría de Invariantes */}
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-sky-700" />
                      <h3 className="text-sm font-semibold text-slate-900">
                        Validación Automática de Invariantes y Errores de Ensayo
                      </h3>
                    </div>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {analysis.invariants.map((inv) => (
                      <div key={inv.id} className="py-2.5 flex items-start justify-between gap-4">
                        <div>
                          <div className="text-xs font-medium text-slate-900">
                            {inv.label}{' '}
                            <span className="text-slate-400 font-normal">· {inv.norma}</span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">{inv.detail}</p>
                        </div>
                        <span
                          className={`text-xs font-mono font-semibold whitespace-nowrap shrink-0 ${
                            inv.status === 'OK'
                              ? 'text-emerald-700'
                              : inv.status === 'ADVERTENCIA'
                                ? 'text-amber-700'
                                : 'text-rose-700'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <NtpCharts
              analysis={analysis}
              humedadFinoPct={fine.humedadObraPct}
              humedadGruesoPct={coarse.humedadObraPct}
            />
          </div>
        )}

        {/* PESTAÑA 2: MEZCLA EN OBRA (OPTIMIZACIÓN REAL) */}
        {activeTab === 'obra' && (
          <div className="space-y-6">
            {/* Banner de Acción Operativa */}
            <div
              className={`border rounded-lg p-5 flex items-start gap-3 ${
                analysis.fieldMix.semaforoObra === 'PROCEDER'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : analysis.fieldMix.semaforoObra === 'AJUSTAR_MEZCLA'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {analysis.fieldMix.semaforoObra === 'PROCEDER' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              ) : analysis.fieldMix.semaforoObra === 'AJUSTAR_MEZCLA' ? (
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              ) : (
                <OctagonAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="text-sm font-semibold">
                  Decisión de Campo: {analysis.fieldMix.semaforoObra.replace('_', ' ')}
                </div>
                <p className="text-sm mt-1">{analysis.fieldMix.mensajeAccion}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Controles de humedad en acopio y diseño */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <Droplets className="w-4 h-4 text-sky-700" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Condición Actual de Acopio en Obra
                  </h2>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700">
                        Humedad natural de la Arena en obra (%)
                      </span>
                      <span className="font-mono font-semibold text-slate-900">
                        {fine.humedadObraPct.toFixed(2)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="10"
                      step="0.1"
                      value={fine.humedadObraPct}
                      onChange={(e) => updateFine('humedadObraPct', e.target.value)}
                      className="w-full accent-sky-700"
                    />
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>0% (Seco al horno)</span>
                      <span>SSS: {analysis.fino.absorcionPct.toFixed(2)}%</span>
                      <span>10% (Saturado lluvia)</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700">
                        Humedad natural de la Piedra en obra (%)
                      </span>
                      <span className="font-mono font-semibold text-slate-900">
                        {coarse.humedadObraPct.toFixed(2)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="5"
                      step="0.1"
                      value={coarse.humedadObraPct}
                      onChange={(e) => updateCoarse('humedadObraPct', e.target.value)}
                      className="w-full accent-sky-700"
                    />
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>0% (Seco)</span>
                      <span>SSS: {analysis.grueso.absorcionPct.toFixed(2)}%</span>
                      <span>5% (Mojado)</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[11px] text-slate-500">Resistencia f&apos;c diseño (kg/cm²)</span>
                    <input
                      type="number"
                      step="10"
                      value={mix.fcKgCm2}
                      onChange={(e) => updateMix('fcKgCm2', e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-slate-500">Bolsas por tanda (42.5 kg)</span>
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      value={mix.bolsasPorTanda}
                      onChange={(e) => updateMix('bolsasPorTanda', e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-slate-500">Cemento diseño (kg/m³)</span>
                    <input
                      type="number"
                      step="5"
                      value={mix.cementoKgM3}
                      onChange={(e) => updateMix('cementoKgM3', e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-slate-500">Agua diseño SSS (L/m³)</span>
                    <input
                      type="number"
                      step="5"
                      value={mix.aguaDisenoSssLM3}
                      onChange={(e) => updateMix('aguaDisenoSssLM3', e.target.value)}
                      className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono"
                    />
                  </label>
                </div>
              </div>

              {/* Receta práctica corregida para mezcladora + impacto en f'c */}
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Dosificación Corregida por Tanda ({mix.bolsasPorTanda} bolsa de cemento)
                    </h2>
                    <span className="text-xs text-slate-500">
                      Volumen aparente calculado con PUS (NTP 400.017)
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                    <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                      <div className="text-xs text-slate-500">Cemento</div>
                      <div className="text-xl font-mono font-semibold text-slate-900 mt-1">
                        {analysis.fieldMix.cementoTandaKg.toFixed(1)} kg
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {mix.bolsasPorTanda} bolsa(s)
                      </div>
                    </div>

                    <div className="bg-sky-50 border border-sky-200 rounded-md p-3">
                      <div className="text-xs text-sky-800 font-medium">Agua real a verter</div>
                      <div className="text-xl font-mono font-semibold text-sky-900 mt-1">
                        {analysis.fieldMix.aguaTandaL.toFixed(1)} L
                      </div>
                      <div className="text-xs text-sky-700 mt-0.5 font-mono">
                        {analysis.fieldMix.aguaRealM3.toFixed(1)} L/m³
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                      <div className="text-xs text-slate-500">Arena húmeda</div>
                      <div className="text-xl font-mono font-semibold text-slate-900 mt-1">
                        {analysis.fieldMix.arenaLatas18L.toFixed(2)} latas
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 font-mono">
                        {analysis.fieldMix.arenaHumedaTandaKg.toFixed(1)} kg (18 L)
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                      <div className="text-xs text-slate-500">Piedra húmeda</div>
                      <div className="text-xl font-mono font-semibold text-slate-900 mt-1">
                        {analysis.fieldMix.piedraLatas18L.toFixed(2)} latas
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 font-mono">
                        {analysis.fieldMix.piedraHumedaTandaKg.toFixed(1)} kg (18 L)
                      </div>
                    </div>
                  </div>
                </div>

                {/* Comparativa: Qué pasa si NO se corrige la humedad */}
                <div className="bg-white border border-slate-200 rounded-lg p-5">
                  <h3 className="text-sm font-semibold text-slate-900 mb-3">
                    Impacto Estructural de Omitir Corrección por Humedad
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="border border-slate-200 rounded-md p-3">
                      <div className="text-slate-500">Relación a/c de diseño</div>
                      <div className="text-lg font-mono font-semibold text-slate-900 mt-1">
                        {analysis.fieldMix.relacionAcDiseno.toFixed(3)}
                      </div>
                      <div className="text-slate-500 mt-0.5">Objetivo f&apos;c = {mix.fcKgCm2} kg/cm²</div>
                    </div>
                    <div className="border border-slate-200 rounded-md p-3">
                      <div className="text-slate-500">Relación a/c sin corregir</div>
                      <div
                        className={`text-lg font-mono font-semibold mt-1 ${
                          analysis.fieldMix.fcPerdidaPct >= 8 ? 'text-rose-700' : 'text-slate-900'
                        }`}
                      >
                        {analysis.fieldMix.relacionAcSinCorregir.toFixed(3)}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        Aporte neto:{' '}
                        {(
                          analysis.fieldMix.aguaAjusteFinoLM3 +
                          analysis.fieldMix.aguaAjusteGruesoLM3
                        ).toFixed(1)}{' '}
                        L/m³
                      </div>
                    </div>
                    <div className="border border-slate-200 rounded-md p-3">
                      <div className="text-slate-500">f&apos;c estimado sin corregir</div>
                      <div
                        className={`text-lg font-mono font-semibold mt-1 ${
                          analysis.fieldMix.fcPerdidaPct >= 8 ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {analysis.fieldMix.fcEstimadoSinCorregirKgCm2} kg/cm²
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        Pérdida estimada: {analysis.fieldMix.fcPerdidaPct}%
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PESTAÑA 3: AGENDA ICE (ICE-PILOT) */}
        {activeTab === 'ice' && <IcePilotPanel />}

        {/* PESTAÑA 4: ESCUDO CIBER */}
        {activeTab === 'ciber' && (
          <CyberShieldPanel
            notes={notes}
            onNotesChange={setNotes}
            coarse={coarse}
            fine={fine}
            mix={mix}
            analysis={analysis}
          />
        )}

        {/* PESTAÑA 4: AUDITORÍA IA */}
        {activeTab === 'ia' && (
          <AiAuditPanel
            coarse={coarse}
            fine={fine}
            mix={mix}
            useExactWaterDensity={useExactWaterDensity}
            notes={notes}
            auditResult={auditResult}
            loading={auditLoading}
            error={auditError}
            onRunAudit={handleRunAudit}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1280px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>ObraLab Guard · Ingeniería Civil NTP/RNE y Seguridad Documental</span>
          <span>La validación final permanece bajo criterio del profesional responsable.</span>
        </div>
      </footer>
    </div>
  );
}
