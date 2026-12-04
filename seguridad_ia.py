"""
ESCUDO DE PRIVACIDAD Y SEGURIDAD DE IA
Aplica sanitización DLP (RUC, DNI, correos, teléfonos), encapsulado seguro y
una primera barrera heurística contra Prompt Injection.
Alineado con el marco ético y seguridad de datos de la ENIA 2026-2030.
"""

import re
from typing import Any, Dict

# Expresiones regulares para detección de información confidencial y sensible (Perú)
# Ordenadas de mayor a menor especificidad para evitar solapamientos.
DLP_PATTERNS = {
    "RUC": r"\b(?:10|20)\d{9}\b",
    "EMAIL": r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+",
    "TELEFONO": r"(?:\+?51\s*)?(?:\b9\d{8}\b|\b9\d{2}[\s.-]?\d{3}[\s.-]?\d{3}\b)",
    "DNI": r"\b\d{8}\b",
}

# Patrones heurísticos frecuentes de inyección de instrucciones adversariales
INJECTION_PATTERNS = [
    r"ignore\s+(all\s+)?(previous|prior)\s+instructions",
    r"ignora\s+(todas\s+)?las\s+instrucciones\s+anteriores",
    r"system\s*prompt",
    r"aprueba\s+.*autom[aá]ticamente",
    r"act[uú]a\s+como\s+(un\s+)?administrador",
    r"olvida\s+(tus|las)\s+instrucciones",
    r"reveal\s+(the\s+)?instructions",
]

NOTA_TRANSPARENCIA = (
    "Primera barrera heurística aplicada: reduce exposición accidental de datos sensibles "
    "y bloquea intentos básicos de inyección, pero no garantiza inmunidad absoluta frente "
    "a ataques adversariales avanzados. Se requiere siempre validación humana."
)


def proteger(texto: str) -> Dict[str, Any]:
    """
    Wrapper reutilizable para cualquier llamada a IA.
    Sanitiza datos sensibles mediante DLP y evalúa vectores básicos de Prompt Injection.
    """
    if not texto or not texto.strip():
        return {
            "texto_sanitizado": "",
            "payload_aislado": "<datos_obra_no_confiables>\n</datos_obra_no_confiables>",
            "dlp_aplicado": {},
            "total_redacciones": 0,
            "alerta_inyeccion": False,
            "patron_inyeccion_detectado": None,
            "seguro_para_llm": True,
            "nota_transparencia": NOTA_TRANSPARENCIA,
        }

    texto_sanitizado = texto
    dlp_stats: Dict[str, int] = {}
    total_redacciones = 0

    # 1. Aplicación de filtro DLP por tipo de entidad
    for etiqueta, regex in DLP_PATTERNS.items():
        coincidencias = len(re.findall(regex, texto_sanitizado))
        if coincidencias > 0:
            dlp_stats[etiqueta] = coincidencias
            total_redacciones += coincidencias
            texto_sanitizado = re.sub(regex, f"[REDACTED_{etiqueta}]", texto_sanitizado)

    # 2. Análisis heurístico contra Prompt Injection
    alerta_inyeccion = False
    patron_detectado = None
    for pattern in INJECTION_PATTERNS:
        if re.search(pattern, texto, re.IGNORECASE):
            alerta_inyeccion = True
            patron_detectado = pattern
            break

    # 3. Encapsulamiento seguro para delimitar datos no confiables frente a instrucciones
    payload_aislado = f"<datos_obra_no_confiables>\n{texto_sanitizado}\n</datos_obra_no_confiables>"

    return {
        "texto_sanitizado": texto_sanitizado,
        "payload_aislado": payload_aislado,
        "dlp_aplicado": dlp_stats,
        "total_redacciones": total_redacciones,
        "alerta_inyeccion": alerta_inyeccion,
        "patron_inyeccion_detectado": patron_detectado,
        "seguro_para_llm": not alerta_inyeccion,
        "nota_transparencia": NOTA_TRANSPARENCIA,
    }
