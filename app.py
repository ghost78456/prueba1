"""
INTERFAZ UNIFICADA STREAMLIT CON ESCUDO DE SEGURIDAD DLP
Panel reactivo para ingestión segura, parametrización en vivo de lead times,
métricas deterministas y descarga de agenda ICE.
"""

import os
from datetime import date
import pandas as pd
import streamlit as st

import config_caso
from extractor_ia import extraer_restricciones_ia
from motor_reglas import evaluar_plan_determinista


def obtener_api_key() -> str:
    """Lee GEMINI_API_KEY desde st.secrets o entorno sin fallar en ejecución local."""
    try:
        if "GEMINI_API_KEY" in st.secrets:
            return str(st.secrets["GEMINI_API_KEY"])
    except Exception:
        pass
    return os.getenv("GEMINI_API_KEY", "")


st.set_page_config(
    page_title=config_caso.APP_TITULO,
    page_icon="🏗️",
    layout="wide",
)

# Estado inicial del área de texto
if "texto_input" not in st.session_state:
    st.session_state["texto_input"] = config_caso.TEXTO_DEMO_OBRA.strip()

# Barra lateral: Parametrización en tiempo real
with st.sidebar:
    st.header("⚙️ Parámetros de Control")
    st.markdown(f"**Usuario Objetivo:**\n{config_caso.PERSONA_OBJETIVO}")
    st.caption(
        "Arquitectura híbrida: la IA estructura el texto caótico; el motor en Python "
        "calcula holguras y PPC determinísticamente (0% alucinación)."
    )

    st.subheader("Lead Times de Mitigación (Días)")
    st.caption("Modifica cualquier valor y el semáforo se recalcula al instante.")
    lead_times_modificados = {}
    for cat, valor in config_caso.LEAD_TIMES_ESTANDAR.items():
        lead_times_modificados[cat] = st.number_input(
            f"LT: {cat}",
            min_value=1,
            max_value=30,
            value=valor,
            step=1,
        )

    actividades_totales = st.number_input(
        "Actividades totales del plan semanal:",
        min_value=1,
        max_value=100,
        value=config_caso.ACTIVIDADES_DEMO_TOTAL,
        step=1,
    )

    st.markdown("---")
    key_env = obtener_api_key()
    key_input = st.text_input(
        "Gemini API Key (opcional en local):",
        type="password",
        value="",
        help="Si ya la configuraste en Streamlit Secrets, déjalo vacío.",
    )
    api_key_activa = key_input.strip() if key_input.strip() else key_env
    if api_key_activa:
        st.caption("✅ API Key detectada.")
    else:
        st.caption("⚠️ Sin API Key: correrá en Modo Respaldo Local.")

# Pantalla Principal
st.title(config_caso.APP_TITULO)
st.markdown(config_caso.APP_SUBTITULO)

col_btn1, col_btn2 = st.columns(2)
with col_btn1:
    if st.button("📥 Cargar Reporte Demo (datos sintéticos)", use_container_width=True):
        st.session_state["texto_input"] = config_caso.TEXTO_DEMO_OBRA.strip()
        st.session_state.pop("ultimo_analisis", None)
        st.rerun()

with col_btn2:
    if st.button("🛡️ Probar Barrera de Seguridad (Prompt Injection)", use_container_width=True):
        st.session_state["texto_input"] = config_caso.TEXTO_DEMO_INYECCION.strip()
        st.session_state.pop("ultimo_analisis", None)
        st.rerun()

texto_obra = st.text_area(
    "Reporte crudo de obra (pega mensajes de WhatsApp, correos o minutas):",
    key="texto_input",
    height=180,
)

analizar_btn = st.button("🚀 Analizar y Priorizar Agenda ICE", type="primary", use_container_width=True)

if analizar_btn:
    fecha_hoy = date.today()
    with st.spinner("Ejecutando escudo de seguridad y estructurando restricciones..."):
        restricciones, es_fallback, bloqueado_seguridad, rep_seg, detalle_estado = extraer_restricciones_ia(
            texto_obra,
            api_key_activa,
            fecha_hoy,
        )
    st.session_state["ultimo_analisis"] = {
        "restricciones": restricciones,
        "es_fallback": es_fallback,
        "bloqueado_seguridad": bloqueado_seguridad,
        "rep_seg": rep_seg,
        "detalle_estado": detalle_estado,
        "fecha_hoy": fecha_hoy,
    }

# Renderizado reactivo: al cambiar Lead Times en la barra lateral, el motor determinista recalcula al instante
if "ultimo_analisis" in st.session_state:
    data = st.session_state["ultimo_analisis"]
    restricciones = data["restricciones"]
    es_fallback = data["es_fallback"]
    bloqueado_seguridad = data["bloqueado_seguridad"]
    rep_seg = data["rep_seg"]
    detalle_estado = data["detalle_estado"]
    fecha_hoy = data["fecha_hoy"]

    st.markdown("### 🛡️ Escudo de Privacidad y Uso Responsable de IA")
    if bloqueado_seguridad:
        st.error(
            "⛔ **Procesamiento Interrumpido por Seguridad:** Se detectó una directiva heurística "
            f"incompatible con el rol técnico asignado (patrón: `{rep_seg['patron_inyeccion_detectado']}`). "
            "El sistema bloqueó la consulta antes del modelo para proteger el flujo determinista. "
            "Se requiere validación directa del ingeniero responsable."
        )
        st.caption(rep_seg["nota_transparencia"])
    else:
        if rep_seg["total_redacciones"] > 0:
            resumen_dlp = ", ".join(
                [f"{count} {cat}" for cat, count in rep_seg["dlp_aplicado"].items()]
            )
            st.success(
                f"🔒 **DLP Activo:** Se anonimizaron preventivamente {rep_seg['total_redacciones']} "
                f"datos sensibles ({resumen_dlp}) antes de enviar el texto a la IA."
            )
        else:
            st.info(
                "ℹ️ **Escudo de Privacidad:** No se detectaron patrones de datos sensibles según "
                "las reglas DLP vigentes."
            )

        with st.expander("🔍 Ver texto sanitizado y encapsulado que recibió la IA"):
            st.code(rep_seg["payload_aislado"], language="xml")
            st.caption(rep_seg["nota_transparencia"])

        if es_fallback:
            st.warning(f"ℹ️ **Modo Respaldo Local:** {detalle_estado}")
        else:
            st.caption(f"✨ {detalle_estado}")

        # Motor determinista recalculado en tiempo real con los parámetros actuales de la barra lateral
        resultados = evaluar_plan_determinista(
            restricciones,
            actividades_totales,
            lead_times_modificados,
            fecha_hoy,
        )
        kpis = resultados["kpis"]
        items = resultados["items_priorizados"]

        # Bloque 1: Métricas de Control
        st.subheader("1. Indicadores de Impacto Semanal")
        m1, m2, m3, m4 = st.columns(4)
        m1.metric(config_caso.NOMBRE_KPI_PRINCIPAL, f"{kpis['ppc_proyectado']}%")
        m2.metric("Restricciones Críticas", f"{kpis['criticas']}")
        m3.metric("En Alerta (Holgura <= 3d)", f"{kpis['alertas']}")
        m4.metric("Total Identificadas", f"{kpis['total_restricciones']}")

        # Bloque 2: Tabla Priorizada
        st.subheader("2. Matriz de Priorización de Restricciones")
        if items:
            df = pd.DataFrame(items)
            df_mostrar = df[
                [
                    "semaforo",
                    "actividad",
                    "categoria",
                    "responsable",
                    "fecha_inicio",
                    "fecha_limite_gestion",
                    "holgura",
                ]
            ].copy()
            mapeo_icono = {
                "CRITICO": "🔴 CRÍTICO",
                "ALERTA": "🟡 ALERTA",
                "CONTROLADO": "🟢 CONTROLADO",
            }
            df_mostrar["semaforo"] = df_mostrar["semaforo"].map(mapeo_icono)
            df_mostrar.columns = [
                "Estado",
                "Actividad Afectada",
                "Categoría",
                "Responsable",
                "Inicio Obra",
                "Límite Gestión",
                "Holgura (días)",
            ]
            st.dataframe(df_mostrar, use_container_width=True, hide_index=True)
        else:
            st.write("No se detectaron restricciones en el texto suministrado.")

        # Bloque 3: Agenda Ejecutiva y Borradores de RFI
        st.subheader("3. Agenda Ejecutiva y Borradores de RFI")
        markdown_export = f"# Agenda para Sesión ICE - {fecha_hoy.strftime('%Y-%m-%d')}\n\n"
        markdown_export += f"**{config_caso.NOMBRE_KPI_PRINCIPAL}:** {kpis['ppc_proyectado']}%\n"
        markdown_export += f"**Restricciones Críticas Detectadas:** {kpis['criticas']}\n\n"

        for idx, item in enumerate(items, 1):
            color_tag = (
                "🔴"
                if item["semaforo"] == "CRITICO"
                else ("🟡" if item["semaforo"] == "ALERTA" else "🟢")
            )
            with st.expander(
                f"{color_tag} Item #{idx}: {item['actividad']} ({item['categoria']}) — Holgura: {item['holgura']} días"
            ):
                st.write(f"**Descripción del Problema:** {item['descripcion']}")
                st.write(f"**Responsable Asignado:** {item['responsable']}")
                st.write(f"**Fecha Límite de Liberación:** {item['fecha_limite_gestion']}")
                st.text_area(
                    "Borrador de Solicitud / RFI para Sesión ICE (requiere validación humana):",
                    value=item["borrador_accion"],
                    height=80,
                    key=f"rfi_{idx}",
                )

            markdown_export += f"## Item #{idx}: {item['actividad']} [{item['semaforo']}]\n"
            markdown_export += f"- **Categoría:** {item['categoria']}\n"
            markdown_export += f"- **Responsable:** {item['responsable']}\n"
            markdown_export += f"- **Fecha Límite:** {item['fecha_limite_gestion']}\n"
            markdown_export += f"- **Detalle:** {item['descripcion']}\n"
            markdown_export += f"- **Propuesta RFI:** {item['borrador_accion']}\n\n"

        st.download_button(
            "📥 Descargar Agenda ICE (Markdown)",
            data=markdown_export,
            file_name=f"Agenda_Sesion_ICE_{fecha_hoy.strftime('%Y%m%d')}.md",
            mime="text/markdown",
            use_container_width=True,
        )

        # Bloque 4: Transparencia y Limitaciones
        st.markdown("---")
        st.caption(
            "**Transparencia Metodológica y Limitaciones del Sistema:** "
            f"{resultados['nota_metodologica']} Los lead times predeterminados son estimaciones "
            "paramétricas configurables por el equipo de obra. La IA opera únicamente como "
            "extractor semántico de texto desestructurado; no reemplaza el criterio del ingeniero "
            "ni aprueba solicitudes de manera autónoma."
        )
