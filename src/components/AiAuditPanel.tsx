import React, { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  FileUp,
  OctagonAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { CoarseRawInput, FineRawInput, MixDesignTarget } from '../lib/ntpEngine';
import { RedactionSummary } from '../lib/cyberShield';

interface AuditFinding {
  norma: string;
  estado: string;
  evidencia: string;
  recomendacion: string;
}

export interface AuditResponsePayload {
  audit: {
    semaforo: 'APROBADO' | 'OBSERVADO' | 'DETENER_PARTIDA';
    resumenEjecutivo: string;
    accionInmediata: string;
    trazaAgentes: {
      ciberSanitizador: string;
      auditorNormativo: string;
      orquestadorObra: string;
    };
    hallazgos: AuditFinding[];
  };
  dlp: {
    sanitizedText: string;
    redactions: RedactionSummary[];
    totalRedacted: number;
  };
  computedAt: string;
}

interface AiAuditPanelProps {
  coarse: CoarseRawInput;
  fine: FineRawInput;
  mix: MixDesignTarget;
  useExactWaterDensity: boolean;
  notes: string;
  auditResult: AuditResponsePayload | null;
  loading: boolean;
  error: string | null;
  onRunAudit: (attachment: { name: string; mimeType: string; data: string } | null) => Promise<void>;
}

export const AiAuditPanel: React.FC<AiAuditPanelProps> = ({
  auditResult,
  loading,
  error,
  onRunAudit,
}) => {
  const [attachment, setAttachment] = useState<{
    name: string;
    mimeType: string;
    data: string;
  } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setFileError('Solo se permiten archivos PDF o imágenes (PNG, JPG, WEBP).');
      return;
    }
    if (file.size > 9 * 1024 * 1024) {
      setFileError('El archivo supera el límite de 9 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : '';
      if (!base64) {
        setFileError('No se pudo leer el contenido del archivo.');
        return;
      }
      setAttachment({
        name: file.name,
        mimeType: file.type,
        data: base64,
      });
    };
    reader.readAsDataURL(file);
  };

  const semaforoStyles = (semaforo: string) => {
    if (semaforo === 'APROBADO') {
      return {
        box: 'bg-emerald-50 border-emerald-200 text-emerald-900',
        icon: <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />,
        label: 'APROBADO — Apto con verificación profesional',
      };
    }
    if (semaforo === 'DETENER_PARTIDA') {
      return {
        box: 'bg-rose-50 border-rose-200 text-rose-900',
        icon: <OctagonAlert className="w-5 h-5 text-rose-700 shrink-0" />,
        label: 'DETENER PARTIDA — Riesgo estructural o inconsistencia crítica',
      };
    }
    return {
      box: 'bg-amber-50 border-amber-200 text-amber-900',
      icon: <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />,
      label: 'OBSERVADO — Requiere ajuste operativo en obra',
    };
  };

  return (
    <div className="space-y-6">
      {/* Barra de ejecución multimodal */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Auditoría Multi-Agente con IA Verificable (NTP / RNE / Ciber-DLP)
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Combina los cálculos deterministas del laboratorio con revisión multimodal opcional de un informe PDF o fotografía de obra.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRunAudit(attachment)}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-sky-700 text-white text-sm font-medium hover:bg-sky-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <Bot className="w-4 h-4" />
            {loading ? 'Ejecutando agentes...' : 'Ejecutar auditoría IA'}
          </button>
        </div>

        {/* Carga opcional de PDF o Foto de obra */}
        <div className="mt-5 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="audit-file-upload"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-slate-300 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileUp className="w-4 h-4 text-slate-500" />
              Adjuntar informe PDF o foto de obra (opcional)
            </label>
            <input
              id="audit-file-upload"
              type="file"
              accept="application/pdf,image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="sr-only"
            />
            {attachment && (
              <div className="inline-flex items-center gap-2 text-xs text-slate-700 bg-sky-50 border border-sky-200 rounded px-2.5 py-1">
                <span className="font-mono truncate max-w-[220px]">{attachment.name}</span>
                <button
                  type="button"
                  onClick={() => setAttachment(null)}
                  className="text-slate-500 hover:text-slate-900"
                  aria-label="Quitar archivo adjunto"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {fileError && <span className="text-xs text-rose-600">{fileError}</span>}
          </div>
          <span className="text-xs text-slate-500">
            El texto pasa primero por el filtro DLP antes de consultarse en servidor.
          </span>
        </div>
      </div>

      {/* Estado de Error */}
      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-4 text-sm text-rose-900 flex items-start gap-3">
          <OctagonAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Error al ejecutar auditoría</div>
            <p className="mt-0.5 text-xs">{error}</p>
          </div>
        </div>
      )}

      {/* Estado de Carga */}
      {loading && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="h-5 w-64 bg-slate-100 rounded animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="h-24 bg-slate-100 rounded animate-pulse" />
            <div className="h-24 bg-slate-100 rounded animate-pulse" />
            <div className="h-24 bg-slate-100 rounded animate-pulse" />
          </div>
          <div className="h-32 bg-slate-100 rounded animate-pulse" />
        </div>
      )}

      {/* Estado Vacío */}
      {!loading && !auditResult && !error && (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
          <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-800">
            Listo para auditar el expediente técnico actual
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Presione «Ejecutar auditoría IA» para activar los 3 agentes (Ciber-Sanitizador, Auditor NTP/RNE y Orquestador de Obra) sobre los datos cargados o un PDF adjunto.
          </p>
        </div>
      )}

      {/* Resultado Estructurado */}
      {!loading && auditResult && (
        <div className="space-y-6">
          {/* Semáforo de Acción */}
          {(() => {
            const style = semaforoStyles(auditResult.audit.semaforo);
            return (
              <div className={`border rounded-lg p-5 ${style.box}`}>
                <div className="flex items-start gap-3">
                  {style.icon}
                  <div className="space-y-1">
                    <div className="text-sm font-semibold">{style.label}</div>
                    <p className="text-sm opacity-90">{auditResult.audit.resumenEjecutivo}</p>
                    <div className="pt-2 text-xs font-medium">
                      Acción recomendada en obra: {auditResult.audit.accionInmediata}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Traza de los 3 Agentes */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500 mb-1">
                01. Agente Ciber-Sanitizador
              </div>
              <p className="text-xs text-slate-800 leading-relaxed">
                {auditResult.audit.trazaAgentes.ciberSanitizador}
              </p>
              <div className="mt-2 text-[11px] font-mono text-slate-500">
                Redacciones DLP aplicadas: {auditResult.dlp.totalRedacted}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500 mb-1">
                02. Agente Auditor Normativo
              </div>
              <p className="text-xs text-slate-800 leading-relaxed">
                {auditResult.audit.trazaAgentes.auditorNormativo}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500 mb-1">
                03. Agente Orquestador de Obra
              </div>
              <p className="text-xs text-slate-800 leading-relaxed">
                {auditResult.audit.trazaAgentes.orquestadorObra}
              </p>
            </div>
          </div>

          {/* Tabla verificable de hallazgos */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Matriz de Hallazgos Verificables
              </h3>
              <span className="text-xs text-slate-500 font-mono">
                {auditResult.audit.hallazgos.length} registros
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-4 font-medium">Norma / Regla</th>
                    <th className="py-2.5 px-4 font-medium">Estado</th>
                    <th className="py-2.5 px-4 font-medium">Evidencia</th>
                    <th className="py-2.5 px-4 font-medium">Acción sugerida</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditResult.audit.hallazgos.map((item, idx) => (
                    <tr key={`${item.norma}-${idx}`} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-medium text-slate-900 whitespace-nowrap">
                        {item.norma}
                      </td>
                      <td className="py-3 px-4 font-medium whitespace-nowrap">
                        <span
                          className={
                            item.estado.toUpperCase().includes('OK') ||
                            item.estado.toUpperCase().includes('CUMPLE')
                              ? 'text-emerald-700'
                              : item.estado.toUpperCase().includes('CRIT') ||
                                  item.estado.toUpperCase().includes('NO')
                                ? 'text-rose-700'
                                : 'text-amber-700'
                          }
                        >
                          {item.estado}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{item.evidencia}</td>
                      <td className="py-3 px-4 text-slate-700">{item.recomendacion}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
