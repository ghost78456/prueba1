"""
MOTOR DETERMINISTA (0% Alucinación)
Ejecuta la lógica matemática, temporal y de semaforización.
Define los contratos de datos estrictos con Pydantic.
"""

from datetime import date, timedelta
from typing import Any, Dict, List
from pydantic import BaseModel, Field


class RestriccionExtraida(BaseModel):
    actividad: str = Field(description="Nombre de la actividad constructiva impactada")
    fecha_inicio_planificada: date = Field(description="Fecha estimada de inicio en formato YYYY-MM-DD")
    descripcion: str = Field(description="Detalle técnico de la restricción")
    categoria: str = Field(description="Categoría estandarizada según configuración")
    responsable_sugerido: str = Field(description="Responsable sugerido para el levantamiento")
    borrador_accion: str = Field(description="Borrador formal para RFI o gestión en sesión ICE")


class ListaRestricciones(BaseModel):
    items: List[RestriccionExtraida]


def evaluar_plan_determinista(
    restricciones: List[RestriccionExtraida],
    total_actividades: int,
    lead_times: Dict[str, int],
    fecha_hoy: date,
) -> Dict[str, Any]:
    """
    Calcula holguras, clasifica criticidad y proyecta el cumplimiento del plan semanal.
    100% determinista en Python (sin LLM).
    """
    analisis_items: List[Dict[str, Any]] = []
    actividades_criticas = set()
    total_criticas = 0
    total_alertas = 0
    lead_time_default = 5

    for r in restricciones:
        categoria_norm = r.categoria.strip().upper()
        lt = lead_times.get(categoria_norm, lead_time_default)
        dias_restantes = (r.fecha_inicio_planificada - fecha_hoy).days
        holgura = dias_restantes - lt
        fecha_limite = r.fecha_inicio_planificada - timedelta(days=lt)

        if holgura < 0:
            semaforo = "CRITICO"
            total_criticas += 1
            actividades_criticas.add(r.actividad.strip().lower())
        elif holgura <= 3:
            semaforo = "ALERTA"
            total_alertas += 1
        else:
            semaforo = "CONTROLADO"

        analisis_items.append(
            {
                "actividad": r.actividad,
                "categoria": categoria_norm,
                "fecha_inicio": r.fecha_inicio_planificada.strftime("%Y-%m-%d"),
                "lead_time": lt,
                "fecha_limite_gestion": fecha_limite.strftime("%Y-%m-%d"),
                "dias_restantes": dias_restantes,
                "holgura": holgura,
                "semaforo": semaforo,
                "responsable": r.responsable_sugerido,
                "descripcion": r.descripcion,
                "borrador_accion": r.borrador_accion,
            }
        )

    # Priorización: CRITICO primero, luego ALERTA, luego CONTROLADO; desempatado por menor holgura
    orden_peso = {"CRITICO": 0, "ALERTA": 1, "CONTROLADO": 2}
    analisis_items.sort(key=lambda x: (orden_peso[x["semaforo"]], x["holgura"]))

    # Cálculo determinista del Porcentaje de Plan Cumplido (PPC) Proyectado
    actividades_bloqueadas = len(actividades_criticas)
    base_actividades = max(total_actividades, actividades_bloqueadas, 1)
    actividades_viables = max(base_actividades - actividades_bloqueadas, 0)
    ppc_proyectado = round((actividades_viables / base_actividades) * 100, 1)

    return {
        "kpis": {
            "ppc_proyectado": ppc_proyectado,
            "criticas": total_criticas,
            "actividades_criticas": actividades_bloqueadas,
            "alertas": total_alertas,
            "total_restricciones": len(analisis_items),
            "actividades_base": base_actividades,
        },
        "items_priorizados": analisis_items,
        "nota_metodologica": (
            "Evaluación matemática determinista: Holgura = Días Restantes - Lead Time. "
            "CRÍTICO asignado cuando Holgura < 0; ALERTA cuando 0 <= Holgura <= 3."
        ),
    }
