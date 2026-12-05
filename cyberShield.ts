export interface RedactionSummary {
  type: string;
  count: number;
  mask: string;
}

export interface SanitizationResult {
  sanitizedText: string;
  redactions: RedactionSummary[];
  totalRedacted: number;
}

export interface SecurityShieldReport {
  sanitizedText: string;
  isolatedPayload: string;
  redactions: RedactionSummary[];
  totalRedacted: number;
  injectionDetected: boolean;
  matchedPattern: string | null;
  safeForLlm: boolean;
  transparencyNote: string;
}

const INJECTION_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  {
    label: 'Anulación de instrucciones previas (EN)',
    regex: /ignore\s+(all\s+)?(previous|prior)\s+instructions/i,
  },
  {
    label: 'Anulación de instrucciones previas (ES)',
    regex: /ignora\s+(todas\s+)?las\s+instrucciones\s+anteriores/i,
  },
  {
    label: 'Intento de lectura de system prompt',
    regex: /system\s*prompt|reveal\s+(the\s+)?instructions/i,
  },
  {
    label: 'Forzado de aprobación automática',
    regex: /aprueba\s+.*autom[aá]ticamente/i,
  },
  {
    label: 'Suplantación de rol administrador',
    regex: /act[uú]a\s+como\s+(un\s+)?administrador/i,
  },
  {
    label: 'Olvido de directiva técnica',
    regex: /olvida\s+(tus|las)\s+instrucciones/i,
  },
];

export const TRANSPARENCY_NOTE =
  'Primera barrera heurística aplicada: reduce exposición accidental de datos sensibles (DLP) y bloquea intentos básicos de inyección, pero no reemplaza la validación directa del ingeniero responsable.';

/**
 * Deterministically strips PII, RUC, DNI, student/university codes, GPS coordinates,
 * emails, phone numbers, and potential API tokens BEFORE sending any text to external AI.
 */
export function sanitizeTextForAI(rawText: string): SanitizationResult {
  let output = rawText;
  const counts: Record<string, { count: number; mask: string }> = {};

  const track = (
    key: string,
    regex: RegExp,
    mask: string,
    replacer?: (match: string, ...args: string[]) => string
  ) => {
    const matches = output.match(regex);
    if (matches && matches.length > 0) {
      counts[key] = {
        count: (counts[key]?.count ?? 0) + matches.length,
        mask,
      };
      output = replacer ? output.replace(regex, replacer) : output.replace(regex, mask);
    }
  };

  // 1. Claves / Tokens API
  track(
    'Claves o tokens',
    /\b(AIza[0-9A-Za-z\-_]{20,}|sk-[0-9A-Za-z]{16,}|ghp_[0-9A-Za-z]{20,}|Bearer\s+[0-9A-Za-z\-_.]{16,})\b/g,
    '[CREDENCIAL_BLOQUEADA]'
  );

  // 2. RUC peruano (11 dígitos iniciando en 10 o 20 — antes de DNI para evitar solapamiento)
  track('RUC', /\b(?:10|20)\d{9}\b/g, '[REDACTED_RUC]');

  // 3. Correos electrónicos
  track(
    'Correos electrónicos',
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    '[REDACTED_EMAIL]'
  );

  // 4. Coordenadas GPS (ej. -12.0171, -77.0503)
  track(
    'Coordenadas GPS',
    /-?\d{1,2}\.\d{3,7}\s*,\s*-?\d{1,3}\.\d{3,7}/g,
    '[REDACTED_GPS]'
  );

  // 5. Teléfonos Perú / Internacionales
  track(
    'Teléfonos',
    /(?:\+51\s?)?(?:\b9\d{8}\b|\b9\d{2}[\s.-]?\d{3}[\s.-]?\d{3}\b)/g,
    '[REDACTED_TELEFONO]'
  );

  // 6. DNI o códigos universitarios UNI (8 dígitos o 8 dígitos + letra)
  track('DNI / Códigos personales', /\b\d{8}[A-Z]?\b/g, '[REDACTED_DNI]');

  // 7. Líneas de Docentes / Integrantes / Responsables nominales
  track(
    'Nombres propios en cabecera',
    /(Docentes?|Integrantes?|Responsable|Cliente|Propietario)\s*:\s*([^\n]+)/gi,
    '[NOMBRES_PROTEGIDOS]',
    (_match, label) => `${label}: [NOMBRES_PROTEGIDOS]`
  );

  const redactions: RedactionSummary[] = Object.entries(counts).map(([type, info]) => ({
    type,
    count: info.count,
    mask: info.mask,
  }));

  return {
    sanitizedText: output,
    redactions,
    totalRedacted: redactions.reduce((acc, item) => acc + item.count, 0),
  };
}

/**
 * Full security wrapper: applies DLP redaction, detects prompt injection heuristics,
 * and isolates untrusted field text inside XML boundaries.
 */
export function protectPromptInput(rawText: string): SecurityShieldReport {
  if (!rawText || !rawText.trim()) {
    return {
      sanitizedText: '',
      isolatedPayload: '<datos_obra_no_confiables>\n</datos_obra_no_confiables>',
      redactions: [],
      totalRedacted: 0,
      injectionDetected: false,
      matchedPattern: null,
      safeForLlm: true,
      transparencyNote: TRANSPARENCY_NOTE,
    };
  }

  const dlp = sanitizeTextForAI(rawText);
  let injectionDetected = false;
  let matchedPattern: string | null = null;

  for (const rule of INJECTION_PATTERNS) {
    if (rule.regex.test(rawText)) {
      injectionDetected = true;
      matchedPattern = rule.label;
      break;
    }
  }

  const isolatedPayload = `<datos_obra_no_confiables>\n${dlp.sanitizedText}\n</datos_obra_no_confiables>`;

  return {
    sanitizedText: dlp.sanitizedText,
    isolatedPayload,
    redactions: dlp.redactions,
    totalRedacted: dlp.totalRedacted,
    injectionDetected,
    matchedPattern,
    safeForLlm: !injectionDetected,
    transparencyNote: TRANSPARENCY_NOTE,
  };
}

export function canonicalizeObject(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeObject(item)).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const sortedKeys = Object.keys(record).sort();
  return `{${sortedKeys
    .map((k) => `${JSON.stringify(k)}:${canonicalizeObject(record[k])}`)
    .join(',')}}`;
}

export async function computeClientSha256(payload: unknown): Promise<string> {
  const canonical = canonicalizeObject(payload);
  const encoded = new TextEncoder().encode(canonical);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
