import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Lock,
  OctagonAlert,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { protectPromptInput, SecurityShieldReport } from '../lib/cyberShield';
import {
  ACTIVIDADES_DEMO_TOTAL,
  buildIceMarkdown,
  DEFAULT_LEAD_TIMES,
  evaluateIcePlan,
  getDemoFallbackRestrictions,
  IceRestriction,
  RestrictionCategory,
  TEXTO_DEMO_INYECCION,
  TEXTO_DEMO_OBRA,
} from '../lib/iceEngine';

export const IcePilotPanel: React.FC = () => {
  const [rawText, setRawText] = useState<string>(TEXTO_DEMO_OBRA);
  const [leadTimes, setLeadTimes] = useState<Record<RestrictionCategory, number>>({
    ...DEFAULT_LEAD_TIMES,
  });
  const [totalActivities, setTotalActivities] = useState<number>(ACTIVIDADES_DEMO_TOTAL);

  const [restrictions, setRestrictions] = useState<IceRestriction[] | null>(null);
  const [securityReport, setSecurityReport] = useState<SecurityShieldReport | null>(null);
  const [blockedBySecurity, setBlockedBySecurity] = useState<boolean>(false);
  const [statusSource, setStatusSource] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [expandedIdx, setExpandedIdx] = useState<number | null>(0);
  const [showIsolatedPayload, setShowIsolatedPayload] = useState<boolean>(false);
  const [rfiEdits, setRfiEdits] = useState<Record<number, string>>({});

  const evaluation = useMemo(() => {
    if (!restrictions) return null;
    return evaluateIcePlan(restrictions, totalActivities, leadTimes, new Date());
  }, [restrictions, totalActivities, leadTimes]);

  const handleLoadDemoText = () => {
    setRawText(TEXTO_DEMO_OBRA);
    setRestrictions(null);
    setSecurityReport(null);
    setBlockedBySecurity(false);
    setError(null);
  };

  const handleLoadInjectionText = () => {
    setRawText(TEXTO_DEMO_INYECCION);
    setRestrictions(null);
    setSecurityReport(null);
    setBlockedBySecurity(false);
    setError(null);
  };

  const handleAnalyzeWithAi = async () => {
    setLoading(true);
    setError(null);
    setBlockedBySecurity(false);
    setRfiEdits({});

    // Verificación previa inmediata en cliente antes de enviar por red
    const preCheck = protectPromptInput(rawText);
    if (preCheck.injectionDetected) {
      setSecurityReport(preCheck);
      setBlockedBySecurity(true);
      setRestrictions([]);
      setStatusSource('Bloqueado preventivamente por barrera de seguridad.');
      setLoading(false);
      return;
    }

    try {
      const todayStr = new Date().toISOString().slice(0, 10);
      const res = await fetch('/api/ice-extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawText,
          referenceDate: todayStr,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Error al analizar restricciones con Gemini.');
      }
      setSecurityReport(data.securityReport);
      setBlockedBySecurity(Boolean(data.blockedBySecurity));
      setRestrictions(Array.isArray(data.items) ? data.items : []);
      setStatusSource(
        data.blockedBySecurity
          ? 'Bloqueado en servidor por barrera anti-inyección.'
          : `Extraído en vivo con modelo verificado (${data.modelUsed}).`
      );
      setExpandedIdx(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado al analizar.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadOfflineSample = () => {
    const rep = protectPromptInput(rawText);
    setSecurityReport(rep);
    setError(null);
    if (rep.injectionDetected) {
      setBlockedBySecurity(true);
      setRestrictions([]);
      setStatusSource('Bloqueado por barrera heurística anti-inyección.');
      return;
    }
    setBlockedBySecurity(false);
    setRestrictions(getDemoFallbackRestrictions(new Date()));
    setStatusSource('Datos sintéticos cargados localmente (motor determinista activo).');
    setExpandedIdx(0);
  };

  const handleDownloadMarkdown = () => {
    if (!evaluation) return;
    const md = buildIceMarkdown(evaluation, rfiEdits, new Date());
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Agenda_Sesion_ICE_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateLeadTime = (cat: RestrictionCategory, val: string) => {
    const num = Number(val);
    if (!Number.isFinite(num) || num < 1 || num > 30) return;
    setLeadTimes((prev) => ({ ...prev, [cat]: Math.round(num) }));
  };

  return (
    <div className="space-y-6">
      {/* Encabezado y controles de entrada */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Panel izquierdo: Parámetros de control / Lead Times */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <CalendarClock className="w-4 h-4 text-sky-700" />
            <h2 className="text-sm font-semibold text-slate-900">
              Lead Times de Mitigación (Días)
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Modifique cualquier plazo requerido y el semáforo Lookahead y PPC Proyectado se recalculan al instante sin volver a llamar a la IA.
          </p>

          <div className="grid grid-cols-2 gap-3">
            {(Object.keys(leadTimes) as RestrictionCategory[]).map((cat) => (
              <label key={cat} className="block">
                <span className="text-[11px] text-slate-600 font-medium">{cat}</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={leadTimes[cat]}
                  onChange={(e) => updateLeadTime(cat, e.target.value)}
                  className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
                />
              </label>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">
                Actividades totales del plan semanal
              </span>
              <input
                type="number"
                min={1}
                max={100}
                value={totalActivities}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val) && val >= 1 && val <= 100) {
                    setTotalActivities(Math.round(val));
                  }
                }}
                className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs font-mono text-slate-900"
              />
            </label>
          </div>
        </aside>

        {/* Panel derecho: Ingestión segura de reportes de campo */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Detector de Restricciones y Agenda ICE (ICE-Pilot)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pegue mensajes de WhatsApp, correos o actas de campo. La IA extrae restricciones; el motor determinista calcula holguras y PPC.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLoadDemoText}
                className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Cargar reporte demo
              </button>
              <button
                type="button"
                onClick={handleLoadInjectionText}
                className="px-3 py-1.5 rounded-md border border-amber-300 bg-amber-50 text-xs font-medium text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0"
              >
                Probar Prompt Injection
              </button>
            </div>
          </div>

          <textarea
            rows={7}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-600"
            placeholder="Pegue reportes crudos de obra..."
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAnalyzeWithAi}
                disabled={loading || !rawText.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-sky-700 text-white text-xs font-medium hover:bg-sky-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <Bot className="w-4 h-4" />
                {loading ? 'Analizando restricciones...' : 'Analizar y priorizar agenda ICE'}
              </button>
              <button
                type="button"
                onClick={handleLoadOfflineSample}
                className="px-3.5 py-2 rounded-md border border-slate-300 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                Simular con matriz local
              </button>
            </div>
            {statusSource && <span className="text-xs text-slate-500">{statusSource}</span>}
          </div>
        </div>
      </div>

      {/* Error de API */}
      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-4 text-xs text-rose-900 flex items-start gap-3">
          <OctagonAlert className="w-5 h-5 text-rose-700 shrink-0" />
          <div>
            <div className="font-semibold">Error en extracción IA</div>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Reporte del Escudo de Seguridad (DLP + Anti-Inyección + Encapsulado) */}
      {securityReport && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          {blockedBySecurity ? (
            <div className="bg-rose-50 border border-rose-200 rounded-md p-4 text-rose-900">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0" />
                <span>Procesamiento interrumpido por barrera de seguridad</span>
              </div>
              <p className="text-xs mt-1">
                Se detectó una directiva incompatible con el rol técnico ({securityReport.matchedPattern}). Se bloqueó el envío al modelo para proteger el motor determinista.
              </p>
              <p className="text-[11px] text-rose-800 mt-2">{securityReport.transparencyNote}</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    {securityReport.totalRedacted > 0
                      ? `DLP activo: ${securityReport.totalRedacted} datos sensibles anonimizados antes de la IA (${securityReport.redactions.map((r) => `${r.count} ${r.type}`).join(', ')}).`
                      : 'Escudo de privacidad verificado: sin patrones sensibles detectados.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIsolatedPayload((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs text-sky-700 hover:text-sky-900 font-medium"
                >
                  <Lock className="w-3.5 h-3.5" />
                  {showIsolatedPayload ? 'Ocultar encapsulado XML' : 'Ver texto aislado enviado a IA'}
                </button>
              </div>
              {showIsolatedPayload && (
                <pre className="bg-slate-50 border border-slate-200 rounded p-3 text-[11px] font-mono text-slate-700 whitespace-pre-wrap break-words">
                  {securityReport.isolatedPayload}
                </pre>
              )}
            </div>
          )}
        </div>
      )}

      {/* Resultados deterministas Lookahead + Matriz ICE */}
      {!blockedBySecurity && evaluation && (
        <div className="space-y-6">
          {/* 4 KPIs semanales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs text-slate-500">PPC Proyectado semanal</div>
              <div className="text-2xl font-mono font-semibold text-slate-900 mt-1">
                {evaluation.kpis.ppcProyectado}%
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Base: {evaluation.kpis.actividadesBase} actividades
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs text-slate-500">Restricciones críticas (Holgura &lt; 0)</div>
              <div className="text-2xl font-mono font-semibold text-rose-700 mt-1">
                {evaluation.kpis.criticas}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Bloquean inicio planificado</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs text-slate-500">En alerta (Holgura ≤ 3 días)</div>
              <div className="text-2xl font-mono font-semibold text-amber-700 mt-1">
                {evaluation.kpis.alertas}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Requieren gestión inmediata</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs text-slate-500">Total identificadas</div>
              <div className="text-2xl font-mono font-semibold text-slate-900 mt-1">
                {evaluation.kpis.totalRestricciones}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Ordenadas por urgencia</div>
            </div>
          </div>

          {/* Tabla priorizada */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Matriz de Priorización de Restricciones
              </h3>
              <button
                type="button"
                onClick={handleDownloadMarkdown}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Descargar Agenda ICE (.md)
              </button>
            </div>

            {evaluation.itemsPriorizados.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-2.5 px-4 font-medium">Estado</th>
                      <th className="py-2.5 px-4 font-medium">Actividad afectada</th>
                      <th className="py-2.5 px-4 font-medium">Categoría</th>
                      <th className="py-2.5 px-4 font-medium">Responsable</th>
                      <th className="py-2.5 px-4 font-medium text-right">Inicio obra</th>
                      <th className="py-2.5 px-4 font-medium text-right">Límite gestión</th>
                      <th className="py-2.5 px-4 font-medium text-right">Holgura (d)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {evaluation.itemsPriorizados.map((item, idx) => (
                      <tr key={`${item.actividad}-${idx}`} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-medium whitespace-nowrap">
                          {item.semaforo === 'CRITICO' ? (
                            <span className="inline-flex items-center gap-1 text-rose-700">
                              <OctagonAlert className="w-3.5 h-3.5" /> CRÍTICO
                            </span>
                          ) : item.semaforo === 'ALERTA' ? (
                            <span className="inline-flex items-center gap-1 text-amber-700">
                              <AlertTriangle className="w-3.5 h-3.5" /> ALERTA
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" /> CONTROLADO
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-900">{item.actividad}</td>
                        <td className="py-2.5 px-4 font-mono text-slate-600">{item.categoria}</td>
                        <td className="py-2.5 px-4 text-slate-700">{item.responsable}</td>
                        <td className="py-2.5 px-4 font-mono text-right text-slate-700">
                          {item.fechaInicio}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-right text-slate-700">
                          {item.fechaLimiteGestion}
                        </td>
                        <td
                          className={`py-2.5 px-4 font-mono text-right font-semibold ${
                            item.holgura < 0
                              ? 'text-rose-700'
                              : item.holgura <= 3
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {item.holgura}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-slate-500">
                No se detectaron restricciones en el texto suministrado.
              </div>
            )}
          </div>

          {/* Borradores editables de RFI para Sesión ICE */}
          {evaluation.itemsPriorizados.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              <div className="px-5 py-3.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Borradores de RFI y Solicitudes para Sesión ICE (Validación Humana)
                </h3>
              </div>
              {evaluation.itemsPriorizados.map((item, idx) => {
                const isOpen = expandedIdx === idx;
                return (
                  <div key={`rfi-${idx}`} className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => setExpandedIdx(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 text-left"
                    >
                      <div className="text-xs font-medium text-slate-900">
                        #{idx + 1} · {item.actividad} ({item.categoria}) — Holgura {item.holgura} d
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="mt-3 space-y-2 text-xs text-slate-700">
                        <p>
                          <span className="font-medium text-slate-900">Problema:</span>{' '}
                          {item.descripcion}
                        </p>
                        <label className="block">
                          <span className="font-medium text-slate-900">
                            Borrador RFI editable (requiere aprobación del ingeniero):
                          </span>
                          <textarea
                            rows={2}
                            value={rfiEdits[idx] ?? item.borradorAccion}
                            onChange={(e) =>
                              setRfiEdits((prev) => ({ ...prev, [idx]: e.target.value }))
                            }
                            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-xs text-slate-800 font-mono"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
