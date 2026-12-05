import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileWarning,
  KeyRound,
  Lock,
  QrCode,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { computeClientSha256, sanitizeTextForAI } from '../lib/cyberShield';
import { CoarseRawInput, FineRawInput, FullNtpAnalysis, MixDesignTarget } from '../lib/ntpEngine';

export interface SealedCertificate {
  hash: string;
  issuedAt: string;
  qrDataUrl: string;
  sealedRecord: {
    dossier: Record<string, unknown>;
    decisionHumana: string;
    observacionIngeniero: string;
    issuedAt: string;
  };
}

interface CyberShieldPanelProps {
  notes: string;
  onNotesChange: (next: string) => void;
  coarse: CoarseRawInput;
  fine: FineRawInput;
  mix: MixDesignTarget;
  analysis: FullNtpAnalysis;
}

export const CyberShieldPanel: React.FC<CyberShieldPanelProps> = ({
  notes,
  onNotesChange,
  coarse,
  fine,
  mix,
  analysis,
}) => {
  const [decisionHumana, setDecisionHumana] = useState<'APROBADO_CON_CRITERIO' | 'RECHAZADO_REENSAYO'>(
    'APROBADO_CON_CRITERIO'
  );
  const [observacionIngeniero, setObservacionIngeniero] = useState(
    'Verificado conforme NTP 400.021/400.022/400.017. Aplicar corrección de agua en tanda antes del vaciado.'
  );
  const [sealing, setSealing] = useState(false);
  const [sealError, setSealError] = useState<string | null>(null);
  const [certificate, setCertificate] = useState<SealedCertificate | null>(null);

  // Estado para verificación anti-fraude / simulación de alteración
  const [tamperedGmbFino, setTamperedGmbFino] = useState<string>('');
  const [verifyStatus, setVerifyStatus] = useState<{
    checked: boolean;
    isValid: boolean;
    computedHash: string;
    reason?: string;
  } | null>(null);

  const dlpPreview = useMemo(() => sanitizeTextForAI(notes), [notes]);

  const currentDossier = useMemo(
    () => ({
      grueso: {
        gmb: Number(analysis.grueso.gmb.toFixed(4)),
        gsss: Number(analysis.grueso.gsss.toFixed(4)),
        gsa: Number(analysis.grueso.gsa.toFixed(4)),
        absorcionPct: Number(analysis.grueso.absorcionPct.toFixed(3)),
        pucKgM3: Number(analysis.grueso.pucKgM3.toFixed(0)),
      },
      fino: {
        gmb: Number(analysis.fino.gmb.toFixed(4)),
        gsss: Number(analysis.fino.gsss.toFixed(4)),
        gsa: Number(analysis.fino.gsa.toFixed(4)),
        absorcionPct: Number(analysis.fino.absorcionPct.toFixed(3)),
        pucKgM3: Number(analysis.fino.pucKgM3.toFixed(0)),
      },
      obra: {
        humedadFinoPct: fine.humedadObraPct,
        humedadGruesoPct: coarse.humedadObraPct,
        aguaTandaL: Number(analysis.fieldMix.aguaTandaL.toFixed(2)),
        semaforo: analysis.fieldMix.semaforoObra,
      },
      disenoFcKgCm2: mix.fcKgCm2,
    }),
    [analysis, coarse.humedadObraPct, fine.humedadObraPct, mix.fcKgCm2]
  );

  const handleIssueSeal = async () => {
    setSealing(true);
    setSealError(null);
    setVerifyStatus(null);
    try {
      const res = await fetch('/api/seal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dossier: currentDossier,
          decisionHumana,
          observacionIngeniero,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo emitir el sello criptográfico.');
      }
      setCertificate(data);
      setTamperedGmbFino(String(currentDossier.fino.gmb));
    } catch (err) {
      setSealError(err instanceof Error ? err.message : 'Error inesperado al sellar.');
    } finally {
      setSealing(false);
    }
  };

  const handleVerifyIntegrity = async (simulateTamper: boolean) => {
    if (!certificate) return;

    const recordToVerify = structuredClone(certificate.sealedRecord);
    const finoObj = recordToVerify.dossier.fino as Record<string, number>;

    if (simulateTamper) {
      const parsed = Number(tamperedGmbFino);
      finoObj.gmb = Number.isFinite(parsed) && parsed !== finoObj.gmb ? parsed : Number((finoObj.gmb + 0.08).toFixed(4));
      setTamperedGmbFino(String(finoObj.gmb));
    } else {
      setTamperedGmbFino(String(finoObj.gmb));
    }

    const res = await fetch('/api/verify-seal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sealedRecord: recordToVerify,
        expectedHash: certificate.hash,
      }),
    });
    const data = await res.json();
    const clientHash = await computeClientSha256(recordToVerify);

    setVerifyStatus({
      checked: true,
      isValid: Boolean(data.isValid) && clientHash === certificate.hash,
      computedHash: data.computedHash || clientHash,
      reason:
        !data.isValid
          ? `Discrepancia detectada en Gmb fino (${finoObj.gmb} vs valor sellado ${(certificate.sealedRecord.dossier.fino as Record<string, number>).gmb}). Posible alteración de informe.`
          : 'Todos los parámetros coinciden bit a bit con el certificado emitido.',
    });
  };

  return (
    <div className="space-y-6">
      {/* Módulo 1: Filtro DLP antes de IA */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-sky-700" />
              <h2 className="text-base font-semibold text-slate-900">
                1. Protección DLP y Privacidad Antes de la IA
              </h2>
            </div>
            <p className="text-sm text-slate-600 mt-1">
              Elimina automáticamente DNI, códigos universitarios, correos, teléfonos, coordenadas GPS y credenciales antes de enviar datos a Gemini (alineado a ENIA 2026-2030).
            </p>
          </div>
          <div className="text-xs font-mono text-slate-600 bg-slate-100 px-3 py-1.5 rounded-md whitespace-nowrap shrink-0">
            {dlpPreview.totalRedacted} elementos protegidos
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-5">
          <div>
            <label htmlFor="raw-notes-input" className="block text-xs font-medium text-slate-700 mb-2">
              Texto de cabecera o bitácora de obra (editable)
            </label>
            <textarea
              id="raw-notes-input"
              rows={5}
              value={notes}
              onChange={(e) => onNotesChange(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-600 font-mono"
              placeholder="Pegue notas de obra, nombres, códigos o coordenadas para probar la sanitización..."
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-700">
                Carga útil sanitizada que sale hacia la IA
              </span>
              <span className="text-xs text-emerald-700 font-medium flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Lista para envío seguro
              </span>
            </div>
            <div className="w-full min-h-[126px] rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 font-mono whitespace-pre-wrap break-words">
              {dlpPreview.sanitizedText || 'Sin texto ingresado.'}
            </div>
          </div>
        </div>

        {dlpPreview.redactions.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="text-xs font-medium text-slate-500 mb-2">Reglas activadas</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {dlpPreview.redactions.map((item) => (
                <div
                  key={item.type}
                  className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded px-3 py-1.5"
                >
                  <span className="text-slate-700 truncate">{item.type}</span>
                  <span className="font-mono font-medium text-slate-900 ml-2 shrink-0">
                    {item.count} × {item.mask}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Módulo 2: Decisión Humana + Sello SHA-256 + Verificador Anti-Fraude */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-sky-700" />
              <h2 className="text-base font-semibold text-slate-900">
                2. Firma Técnica Humana, Sello SHA-256 y Verificación Anti-Fraude
              </h2>
            </div>
            <p className="text-sm text-slate-600 mt-1">
              La decisión final queda en el ingeniero responsable. Al emitir el acta se genera un hash SHA-256 y un código QR para detectar cualquier alteración en obra.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-5">
          {/* Formulario de decisión profesional */}
          <div className="lg:col-span-7 space-y-4">
            <div>
              <span className="block text-xs font-medium text-slate-700 mb-2">
                Decisión profesional del responsable técnico
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDecisionHumana('APROBADO_CON_CRITERIO')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-md border text-sm font-medium text-left transition-colors ${
                    decisionHumana === 'APROBADO_CON_CRITERIO'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">Aprobar uso en obra</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDecisionHumana('RECHAZADO_REENSAYO')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-md border text-sm font-medium text-left transition-colors ${
                    decisionHumana === 'RECHAZADO_REENSAYO'
                      ? 'border-rose-600 bg-rose-50 text-rose-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <FileWarning className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">Rechazar / repetir ensayo</span>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="obs-ingeniero" className="block text-xs font-medium text-slate-700 mb-1.5">
                Sustento y criterio del ingeniero
              </label>
              <input
                id="obs-ingeniero"
                type="text"
                value={observacionIngeniero}
                onChange={(e) => setObservacionIngeniero(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleIssueSeal}
                disabled={sealing}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <QrCode className="w-4 h-4" />
                {sealing ? 'Generando sello...' : 'Emitir acta sellada con QR'}
              </button>
              {sealError && <span className="text-xs text-rose-600">{sealError}</span>}
            </div>

            {/* Simulador de verificación anti-fraude */}
            {certificate && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="text-xs font-semibold text-slate-800">
                  Prueba de integridad en obra (simulador de alteración de certificado)
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label htmlFor="tamper-gmb" className="block text-xs text-slate-500 mb-1">
                      Gmb fino en documento recibido
                    </label>
                    <input
                      id="tamper-gmb"
                      type="number"
                      step="0.0001"
                      value={tamperedGmbFino}
                      onChange={(e) => setTamperedGmbFino(e.target.value)}
                      className="w-36 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm font-mono text-slate-900"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleVerifyIntegrity(false)}
                    className="px-3.5 py-2 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Verificar documento original
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVerifyIntegrity(true)}
                    className="px-3.5 py-2 rounded-md border border-amber-300 bg-amber-50 text-xs font-medium text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0"
                  >
                    Simular alteración maliciosa
                  </button>
                </div>

                {verifyStatus?.checked && (
                  <div
                    className={`p-3 rounded-md border text-xs ${
                      verifyStatus.isValid
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold">
                      {verifyStatus.isValid ? (
                        <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 text-rose-700" />
                      )}
                      <span>
                        {verifyStatus.isValid
                          ? 'DOCUMENTO ÍNTEGRO — Hash SHA-256 verificado'
                          : 'ALERTA DE INTEGRIDAD — Certificado alterado o desactualizado'}
                      </span>
                    </div>
                    <p className="mt-1">{verifyStatus.reason}</p>
                    <div className="mt-1.5 font-mono text-[11px] break-all opacity-80">
                      Hash recalculado: {verifyStatus.computedHash}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Tarjeta de QR y Hash generado */}
          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
            {certificate ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Certificado digital emitido</span>
                  <span className="font-mono">{new Date(certificate.issuedAt).toLocaleTimeString('es-PE')}</span>
                </div>
                <div className="flex justify-center bg-white border border-slate-200 rounded-md p-4">
                  <img
                    src={certificate.qrDataUrl}
                    alt="Código QR de verificación criptográfica del expediente"
                    className="w-40 h-40 object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-600 mb-1">Sello SHA-256 oficial</div>
                  <div className="font-mono text-[11px] text-slate-800 bg-white border border-slate-200 rounded p-2 break-all">
                    {certificate.hash}
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center py-8 px-4">
                <QrCode className="w-10 h-10 text-slate-300 mb-3" />
                <div className="text-sm font-medium text-slate-700">Acta sin sellar</div>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                  Confirme su criterio técnico y presione «Emitir acta sellada con QR» para generar la huella criptográfica verificable en obra.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
