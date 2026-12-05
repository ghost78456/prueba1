import React from 'react';
import { FullNtpAnalysis } from '../lib/ntpEngine';

interface NtpChartsProps {
  analysis: FullNtpAnalysis;
  humedadFinoPct: number;
  humedadGruesoPct: number;
}

export const NtpCharts: React.FC<NtpChartsProps> = ({
  analysis,
  humedadFinoPct,
  humedadGruesoPct,
}) => {
  const { fino, grueso } = analysis;

  // Escala horizontal para Figura 2 (2.40 a 2.90 rango normal)
  const minG = 2.4;
  const maxG = 2.95;
  const toX = (val: number) => {
    const clamped = Math.max(minG, Math.min(maxG, val));
    return 95 + ((clamped - minG) / (maxG - minG)) * 370;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Gráfico 1: Comparación de Pesos Específicos (estilo Figura 2 del informe UNI) */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Perfil de Densidad Relativa (Gmb · Gsss · Gsa)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Rango estructural de peso normal 2.40 – 2.90 · Jerarquía esperada Gmb &lt; Gsss &lt; Gsa
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 whitespace-nowrap shrink-0">
            Adimensional
          </span>
        </div>

        <svg
          viewBox="0 0 500 155"
          className="w-full h-auto"
          role="img"
          aria-label="Gráfico de pesos específicos de agregados fino y grueso"
        >
          {/* Banda de rango normal 2.40 - 2.90 */}
          <rect
            x={toX(2.4)}
            y={18}
            width={toX(2.9) - toX(2.4)}
            height={92}
            fill="#f8fafc"
            stroke="#e2e8f0"
            strokeDasharray="3 3"
          />
          <text x={toX(2.6)} y={13} textAnchor="middle" className="fill-slate-400 text-[9px] font-mono">
            Ref. regional 2.60
          </text>
          <line
            x1={toX(2.6)}
            y1={18}
            x2={toX(2.6)}
            y2={110}
            stroke="#cbd5e1"
            strokeDasharray="3 3"
          />

          {/* Eje Grueso */}
          <text x={8} y={48} className="fill-slate-700 text-[11px] font-medium">
            Grueso
          </text>
          <line
            x1={toX(grueso.gmb)}
            y1={44}
            x2={toX(grueso.gsa)}
            y2={44}
            stroke="#0284c7"
            strokeWidth={2}
          />
          <circle cx={toX(grueso.gmb)} cy={44} r={4.5} fill="#0f172a" />
          <rect x={toX(grueso.gsss) - 4} y={40} width={8} height={8} fill="#0284c7" />
          <polygon
            points={`${toX(grueso.gsa)},39 ${toX(grueso.gsa) + 5},44 ${toX(grueso.gsa)},49 ${toX(grueso.gsa) - 5},44`}
            fill="#0369a1"
          />
          <text
            x={toX(grueso.gmb)}
            y={34}
            textAnchor="middle"
            className="fill-slate-700 text-[9px] font-mono"
          >
            {grueso.gmb.toFixed(3)}
          </text>
          <text
            x={toX(grueso.gsa)}
            y={60}
            textAnchor="middle"
            className="fill-sky-700 text-[9px] font-mono"
          >
            {grueso.gsa.toFixed(3)}
          </text>

          {/* Eje Fino */}
          <text x={8} y={89} className="fill-slate-700 text-[11px] font-medium">
            Fino
          </text>
          <line
            x1={toX(fino.gmb)}
            y1={85}
            x2={toX(fino.gsa)}
            y2={85}
            stroke="#0f766e"
            strokeWidth={2}
          />
          <circle cx={toX(fino.gmb)} cy={85} r={4.5} fill="#0f172a" />
          <rect x={toX(fino.gsss) - 4} y={81} width={8} height={8} fill="#0d9488" />
          <polygon
            points={`${toX(fino.gsa)},80 ${toX(fino.gsa) + 5},85 ${toX(fino.gsa)},90 ${toX(fino.gsa) - 5},85`}
            fill="#115e59"
          />
          <text
            x={toX(fino.gmb)}
            y={75}
            textAnchor="middle"
            className="fill-slate-700 text-[9px] font-mono"
          >
            {fino.gmb.toFixed(3)}
          </text>
          <text
            x={toX(fino.gsa)}
            y={101}
            textAnchor="middle"
            className="fill-teal-700 text-[9px] font-mono"
          >
            {fino.gsa.toFixed(3)}
          </text>

          {/* Marcas del eje X */}
          {[2.4, 2.5, 2.6, 2.7, 2.8, 2.9].map((tick) => (
            <g key={tick}>
              <line x1={toX(tick)} y1={110} x2={toX(tick)} y2={115} stroke="#94a3b8" />
              <text
                x={toX(tick)}
                y={127}
                textAnchor="middle"
                className="fill-slate-500 text-[9px] font-mono"
              >
                {tick.toFixed(1)}
              </text>
            </g>
          ))}

          {/* Leyenda inferior */}
          <g transform="translate(95, 143)">
            <circle cx={0} cy={0} r={3.5} fill="#0f172a" />
            <text x={8} y={3} className="fill-slate-600 text-[9px]">
              Gmb (masa)
            </text>
            <rect x={82} y={-3.5} width={7} height={7} fill="#0284c7" />
            <text x={94} y={3} className="fill-slate-600 text-[9px]">
              Gsss (SSS)
            </text>
            <polygon points="168,-4 172,0 168,4 164,0" fill="#0369a1" />
            <text x={177} y={3} className="fill-slate-600 text-[9px]">
              Gsa (aparente)
            </text>
          </g>
        </svg>
      </div>

      {/* Gráfico 2: Absorción vs Humedad de Obra & Contenido de Vacíos */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Balance Hídrico (Absorción vs. Humedad en Obra) y Vacíos
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Comparativa respecto al estado de referencia SSS y volumen intergranular
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 whitespace-nowrap shrink-0">%</span>
        </div>

        <div className="space-y-4">
          {/* Barras de Humedad vs Absorción */}
          <div className="space-y-2.5">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-700 font-medium">
                  Arena (Fino) — Absorción {fino.absorcionPct.toFixed(2)}% vs. Obra{' '}
                  {humedadFinoPct.toFixed(2)}%
                </span>
                <span className="font-mono text-slate-600">
                  Δ {(humedadFinoPct - fino.absorcionPct >= 0 ? '+' : '')}
                  {(humedadFinoPct - fino.absorcionPct).toFixed(2)}%
                </span>
              </div>
              <div className="h-3 bg-slate-100 rounded-sm overflow-hidden flex">
                <div
                  className="bg-sky-700 h-full transition-all duration-200"
                  style={{ width: `${Math.min(100, fino.absorcionPct * 12)}%` }}
                  title={`Absorción: ${fino.absorcionPct.toFixed(2)}%`}
                />
                {humedadFinoPct > fino.absorcionPct && (
                  <div
                    className="bg-amber-500 h-full transition-all duration-200"
                    style={{
                      width: `${Math.min(100 - fino.absorcionPct * 12, (humedadFinoPct - fino.absorcionPct) * 12)}%`,
                    }}
                    title="Humedad libre superficial"
                  />
                )}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-700 font-medium">
                  Piedra (Grueso) — Absorción {grueso.absorcionPct.toFixed(2)}% vs. Obra{' '}
                  {humedadGruesoPct.toFixed(2)}%
                </span>
                <span className="font-mono text-slate-600">
                  Δ {(humedadGruesoPct - grueso.absorcionPct >= 0 ? '+' : '')}
                  {(humedadGruesoPct - grueso.absorcionPct).toFixed(2)}%
                </span>
              </div>
              <div className="h-3 bg-slate-100 rounded-sm overflow-hidden flex">
                <div
                  className="bg-sky-700 h-full transition-all duration-200"
                  style={{ width: `${Math.min(100, grueso.absorcionPct * 12)}%` }}
                />
                {humedadGruesoPct > grueso.absorcionPct && (
                  <div
                    className="bg-amber-500 h-full transition-all duration-200"
                    style={{
                      width: `${Math.min(100 - grueso.absorcionPct * 12, (humedadGruesoPct - grueso.absorcionPct) * 12)}%`,
                    }}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 grid grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-slate-500 mb-1">Vacíos Fino (Suelto / Compactado)</div>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-mono font-semibold text-slate-900">
                  {fino.vaciosSueltoPct.toFixed(1)}%
                </span>
                <span className="text-xs text-slate-400">/</span>
                <span className="text-lg font-mono font-semibold text-sky-700">
                  {fino.vaciosCompactadoPct.toFixed(1)}%
                </span>
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-1">Vacíos Grueso (Suelto / Compactado)</div>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-mono font-semibold text-slate-900">
                  {grueso.vaciosSueltoPct.toFixed(1)}%
                </span>
                <span className="text-xs text-slate-400">/</span>
                <span className="text-lg font-mono font-semibold text-sky-700">
                  {grueso.vaciosCompactadoPct.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
