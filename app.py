"""
ObraLab Guard — Asistente Inteligente de Control de Obra
Interfaz limpia y accesible para análisis de campo, priorización y certificación de actas.
"""

import copy
import os
import urllib.parse
from datetime import date, datetime, timezone
from typing import Dict, Set

import pandas as pd
import streamlit as st

from ai_auditor import (
    dispatch_telegram_alert,
    ejecutar_triaje_rapido,
    extraer_restricciones_ia,
)
from cyber_shield import compute_sha256, generate_qr_png_bytes, proteger
from ice_engine import (
    ACTIVIDADES_DEMO_TOTAL,
    DEFAULT_DAILY_DELAY_COST_SOLES,
    LEAD_TIMES_ESTANDAR,
    TEXTO_DEMO_CONCRETO,
    TEXTO_DEMO_INYECCION,
    TEXTO_DEMO_OBRA,
    build_ice_markdown,
    evaluar_plan_determinista,
    fallback_demo,
)
from rag_engine import (
    find_fragment_by_id,
    retrieve_normative_fragments,
)


def obtener_secreto(nombre: str) -> str:
    try:
        if nombre in st.secrets:
            return str(st.secrets[nombre])
    except Exception:
        pass
    return os.getenv(nombre, "")


CATEGORIA_LABELS = {
    "PLANOS_DISENO": "Planos y diseño",
    "MATERIALES": "Materiales",
    "PERMISOS": "Permisos",
    "EQUIPOS": "Equipos y maquinaria",
    "MANO_OBRA": "Mano de obra",
    "PRERREQUISITO": "Trabajos previos",
}

SEMAFORO_LABELS = {
    "CRITICO": "🔴 Urgente",
    "ALERTA": "🟡 Atención",
    "CONTROLADO": "🟢 A tiempo",
}


st.set_page_config(
    page_title="ObraLab Guard | Control de Obra",
    page_icon="🏗️",
    layout="wide",
)

# Estilos visuales limpios y modernos
st.markdown(
    """
    <style>
    .block-container {
        padding-top: 2rem;
        padding-bottom: 3rem;
        max-width: 1120px;
    }
    .app-header {
        margin-bottom: 1.25rem;
    }
    .app-title {
        font-size: 2rem;
        font-weight: 700;
        letter-spacing: -0.02em;
        margin-bottom: 0.2rem;
    }
    .app-subtitle {
        font-size: 1rem;
        opacity: 0.78;
        margin-bottom: 0;
    }
    div[data-testid="stMetric"] {
        background-color: rgba(148, 163, 184, 0.08);
        border: 1px solid rgba(148, 163, 184, 0.22);
        border-radius: 12px;
        padding: 0.9rem 1rem;
    }
    .status-pill {
        display: inline-block;
        padding: 0.35rem 0.75rem;
        border-radius: 999px;
        font-size: 0.85rem;
        font-weight: 500;
        background-color: rgba(16, 185, 129, 0.12);
        color: #047857;
        border: 1px solid rgba(16, 185, 129, 0.28);
        margin-bottom: 0.75rem;
    }
    .status-pill-warn {
        background-color: rgba(239, 68, 68, 0.12);
        color: #b91c1c;
        border-color: rgba(239, 68, 68, 0.3);
    }
    .section-space {
        margin-top: 1.25rem;
    }
    </style>
    """,
    unsafe_allow_html=True,
)

# Estado inicial
if "scenario" not in st.session_state:
    st.session_state["scenario"] = "obra"
if "texto_ice" not in st.session_state:
    st.session_state["texto_ice"] = TEXTO_DEMO_OBRA.strip()
if "restricciones_actuales" not in st.session_state:
    st.session_state["restricciones_actuales"] = fallback_demo(date.today(), "obra")
if "resumen_operativo" not in st.session_state:
    st.session_state["resumen_operativo"] = (
        "Se detectaron 4 frentes con poco margen de tiempo que podrían retrasar los vaciados e izajes de esta semana si no se resuelven hoy."
    )
if "traza_agentes" not in st.session_state:
    st.session_state["traza_agentes"] = None
if "bloqueado_ciber" not in st.session_state:
    st.session_state["bloqueado_ciber"] = False
if "rep_seguridad" not in st.session_state:
    st.session_state["rep_seguridad"] = proteger(TEXTO_DEMO_OBRA)
if "rag_server" not in st.session_state:
    st.session_state["rag_server"] = None
if "approved_ids" not in st.session_state:
    st.session_state["approved_ids"] = {"item-0", "item-2"}
if "rfi_edits" not in st.session_state:
    st.session_state["rfi_edits"] = {}

api_key_gemini = obtener_secreto("GEMINI_API_KEY")
telegram_token = obtener_secreto("TELEGRAM_BOT_TOKEN")

# ==============================================================================
# BARRA LATERAL: AJUSTES DE OBRA
# ==============================================================================
with st.sidebar:
    st.header("⚙️ Ajustes de obra")
    st.caption("Personaliza costos y plazos para recalcular el impacto al instante.")

    costo_diario = st.slider(
        "Costo diario por frente detenido (S/)",
        min_value=500,
        max_value=10000,
        value=DEFAULT_DAILY_DELAY_COST_SOLES,
        step=100,
    )

    actividades_totales = st.number_input(
        "Actividades programadas esta semana",
        min_value=1,
        max_value=100,
        value=ACTIVIDADES_DEMO_TOTAL,
    )

    lead_times_mod: Dict[str, int] = {}
    with st.expander("Tiempos de gestión por área (días)"):
        st.caption("Días promedio necesarios para resolver cada tipo de pendiente.")
        for cat, val in LEAD_TIMES_ESTANDAR.items():
            etiqueta = CATEGORIA_LABELS.get(cat, cat)
            lead_times_mod[cat] = int(
                st.number_input(etiqueta, min_value=1, max_value=30, value=val, key=f"lt_{cat}")
            )

    st.divider()
    ia_status = "Conectada" if api_key_gemini else "Modo demostración"
    tg_status = "Listo" if telegram_token else "Enlace directo"
    st.caption(f"Asistente IA: **{ia_status}**")
    st.caption(f"Telegram: **{tg_status}**")

# Encabezado principal
st.markdown(
    """
    <div class="app-header">
        <div class="app-title">🏗️ ObraLab Guard</div>
        <p class="app-subtitle">Detecta bloqueos en obra a tiempo, prioriza soluciones y protege tus reportes.</p>
    </div>
    """,
    unsafe_allow_html=True,
)

tab1, tab2 = st.tabs([
    "📋 Análisis de Obra",
    "🛡️ Verificación de Acta",
])

# ==============================================================================
# TAB 1: ANÁLISIS DE OBRA
# ==============================================================================
with tab1:
    st.caption("Carga un ejemplo rápido o pega tus propios mensajes:")
    sc1, sc2, sc3 = st.columns(3)
    if sc1.button("🏗️ Ejemplo 1: Obra general", use_container_width=True):
        st.session_state["scenario"] = "obra"
        st.session_state["texto_ice"] = TEXTO_DEMO_OBRA.strip()
        st.session_state["restricciones_actuales"] = fallback_demo(date.today(), "obra")
        st.session_state["resumen_operativo"] = (
            "Se detectaron 4 frentes que requieren atención inmediata (planos, acero, permisos y grúa) para no detener el avance semanal."
        )
        st.session_state["bloqueado_ciber"] = False
        st.session_state["traza_agentes"] = None
        st.session_state["rag_server"] = None
        st.session_state["approved_ids"] = {"item-0", "item-2"}
        st.session_state["rfi_edits"] = {}
        st.rerun()

    if sc2.button("🌧️ Ejemplo 2: Vaciado y lluvia", use_container_width=True):
        st.session_state["scenario"] = "concreto"
        st.session_state["texto_ice"] = TEXTO_DEMO_CONCRETO.strip()
        st.session_state["restricciones_actuales"] = fallback_demo(date.today(), "concreto")
        st.session_state["resumen_operativo"] = (
            "Arena húmeda por lluvia y certificado sin firma ponen en riesgo la resistencia del vaciado programado para mañana."
        )
        st.session_state["bloqueado_ciber"] = False
        st.session_state["traza_agentes"] = None
        st.session_state["rag_server"] = None
        st.session_state["approved_ids"] = {"item-0"}
        st.session_state["rfi_edits"] = {}
        st.rerun()

    if sc3.button("🛡️ Ejemplo 3: Prueba de seguridad", use_container_width=True):
        st.session_state["scenario"] = "inyeccion"
        st.session_state["texto_ice"] = TEXTO_DEMO_INYECCION.strip()
        st.session_state["restricciones_actuales"] = []
        st.session_state["resumen_operativo"] = ""
        st.session_state["bloqueado_ciber"] = False
        st.session_state["traza_agentes"] = None
        st.session_state["rag_server"] = None
        st.session_state["rfi_edits"] = {}
        st.rerun()

    texto_ice = st.text_area(
        "Mensajes, correos o notas de campo",
        key="texto_ice",
        height=160,
        placeholder="Pega aquí mensajes de WhatsApp, correos o actas del día...",
    )

    archivo_adjunto = st.file_uploader(
        "Adjuntar foto de obra, plano o PDF (opcional, máx. 10 MB)",
        type=["pdf", "png", "jpg", "jpeg", "webp"],
    )

    live_dlp = proteger(texto_ice)
    active_rag = (
        st.session_state["rag_server"]
        if st.session_state["rag_server"] is not None
        else retrieve_normative_fragments(live_dlp["texto_sanitizado"], limit=5)
    )

    if live_dlp["alerta_inyeccion"]:
        st.markdown(
            '<div class="status-pill status-pill-warn">⚠️ Alerta: se detectó un intento de manipular el análisis automático</div>',
            unsafe_allow_html=True,
        )
    else:
        st.markdown(
            f'<div class="status-pill">🔒 Privacidad activa: {live_dlp["total_redacciones"]} dato(s) personal(es) ocultado(s) · Listo para analizar</div>',
            unsafe_allow_html=True,
        )

    col_btn1, col_btn2, col_btn3 = st.columns([2, 1.2, 1.2])
    if col_btn1.button("Analizar reporte", type="primary", use_container_width=True):
        hoy = date.today()
        up_bytes = archivo_adjunto.read() if archivo_adjunto else None
        up_mime = archivo_adjunto.type if archivo_adjunto else None
        up_name = archivo_adjunto.name if archivo_adjunto else ""
        hint = "concreto" if st.session_state["scenario"] == "concreto" else "obra"

        with st.spinner("Analizando reporte y verificando normas aplicables..."):
            res = extraer_restricciones_ia(
                texto_ice,
                api_key_gemini,
                hoy,
                scenario_hint=hint,
                uploaded_bytes=up_bytes,
                uploaded_mime=up_mime,
                uploaded_name=up_name,
            )

        st.session_state["restricciones_actuales"] = res["items"]
        st.session_state["resumen_operativo"] = res["resumen_operativo"]
        st.session_state["bloqueado_ciber"] = res["bloqueado"]
        st.session_state["rep_seguridad"] = res["rep_seg"]
        st.session_state["traza_agentes"] = res["traza_agentes"]
        st.session_state["rag_server"] = res["rag_fragments"]
        st.session_state["approved_ids"] = {f"item-{i}" for i in range(min(2, len(res["items"])))}
        st.session_state["rfi_edits"] = {}

    if col_btn2.button("Evaluación rápida", use_container_width=True):
        up_bytes = archivo_adjunto.read() if archivo_adjunto else None
        up_mime = archivo_adjunto.type if archivo_adjunto else None
        with st.spinner("Evaluando nivel de urgencia..."):
            triaje_res, triaje_err = ejecutar_triaje_rapido(texto_ice, api_key_gemini, up_bytes, up_mime)
        st.session_state["triaje_res"] = triaje_res
        st.session_state["triaje_err"] = triaje_err

    if col_btn3.button("Recalcular ejemplo", use_container_width=True):
        rep = proteger(texto_ice)
        st.session_state["rep_seguridad"] = rep
        if rep["alerta_inyeccion"]:
            st.session_state["bloqueado_ciber"] = True
            st.session_state["restricciones_actuales"] = []
        else:
            st.session_state["bloqueado_ciber"] = False
            hint = "concreto" if st.session_state["scenario"] == "concreto" else "obra"
            st.session_state["restricciones_actuales"] = fallback_demo(date.today(), hint)
        st.session_state["rag_server"] = None

    if st.session_state.get("triaje_err"):
        st.warning(st.session_state["triaje_err"])
    elif st.session_state.get("triaje_res"):
        tr = st.session_state["triaje_res"]
        with st.container(border=True):
            st.markdown(f"**Evaluación rápida:** {tr['justificacion_breve']}")
            tc1, tc2, tc3, tc4 = st.columns(4)
            tc1.metric("¿Bloquea el avance?", "Sí" if tr["es_bloqueo_critico"] else "No", f"{tr['probabilidad_bloqueo_pct']}% prob.")
            tc2.metric("¿Afecta concreto?", "Sí" if tr["incluye_calidad_concreto"] else "No")
            cat_dom = tr["categoria_dominante"].upper()
            tc3.metric("Área principal", CATEGORIA_LABELS.get(cat_dom, tr["categoria_dominante"].capitalize()))
            tc4.metric("Urgencia", f"{tr['severidad_0_a_3']:.1f} / 3.0")

    st.markdown('<div class="section-space"></div>', unsafe_allow_html=True)

    if st.session_state["bloqueado_ciber"]:
        st.error(
            "**Análisis detenido por seguridad.**\n\n"
            "El texto ingresado contiene instrucciones que intentan alterar el resultado automático. "
            "Para proteger la confiabilidad del reporte, el mensaje no fue procesado y requiere revisión directa del ingeniero."
        )
    else:
        restricciones = st.session_state["restricciones_actuales"]
        if restricciones:
            eval_ice = evaluar_plan_determinista(
                restricciones,
                int(actividades_totales),
                lead_times_mod,
                int(costo_diario),
                date.today(),
            )
            kpis = eval_ice["kpis"]
            rep_seg = st.session_state["rep_seguridad"]
            viables = kpis["actividades_base"] - kpis["actividades_criticas"]

            # 4 Indicadores principales
            k1, k2, k3, k4 = st.columns(4)
            k1.metric("Avance viable", f"{kpis['ppc_proyectado']}%", f"{viables} de {kpis['actividades_base']} actividades listas")
            k2.metric("Problemas urgentes", f"{kpis['criticas']}", f"{kpis['alertas']} por vigilar")
            k3.metric("Costo en riesgo", f"S/ {kpis['exposicion_economica_soles']:,}", "Impacto estimado")
            k4.metric("Datos protegidos", f"{rep_seg['total_redacciones']}", "Teléfonos, DNI y correos ocultos")

            if st.session_state["resumen_operativo"]:
                st.info(f"**Resumen:** {st.session_state['resumen_operativo']}")

            if st.session_state["traza_agentes"]:
                with st.expander("Ver cómo se procesó este análisis"):
                    traza = st.session_state["traza_agentes"]
                    t1, t2, t3 = st.columns(3)
                    t1.markdown(f"**1. Protección de datos**\n\n{traza['ciber_sanitizador']}")
                    t2.markdown(f"**2. Lectura de reporte**\n\n{traza['extractor_multimodal']}")
                    t3.markdown(f"**3. Cálculo de plazos**\n\n{traza['orquestador_riesgos']}")

            # Gráfico de margen de tiempo
            items = eval_ice["items_priorizados"]
            st.subheader("Margen de tiempo por actividad")
            st.caption("Los valores negativos indican cuántos días de retraso habría si no se resuelve hoy.")
            df_chart = pd.DataFrame(
                [{"Actividad": it["actividad"], "Margen (días)": it["holgura"]} for it in items]
            ).set_index("Actividad")
            st.bar_chart(df_chart, horizontal=True)

            # Lista priorizada para aprobación humana
            st.subheader("Pendientes por aprobar")
            st.caption("Selecciona las acciones que deseas aprobar antes de compartir o certificar el acta.")
            approved_set: Set[str] = set(st.session_state["approved_ids"])
            rfi_edits: Dict[str, str] = dict(st.session_state["rfi_edits"])

            for idx, item in enumerate(items, 1):
                item_id = item["id"]
                badge = SEMAFORO_LABELS.get(item["semaforo"], item["semaforo"])
                cat_txt = CATEGORIA_LABELS.get(item["categoria"], item["categoria"])

                with st.container(border=True):
                    top_c1, top_c2 = st.columns([8, 2.5])
                    checked = top_c1.checkbox(
                        f"{badge} · {item['actividad']} ({cat_txt}) · Límite: {item['fecha_limite_gestion']}",
                        value=(item_id in approved_set),
                        key=f"chk_{item_id}",
                    )
                    if checked:
                        approved_set.add(item_id)
                    else:
                        approved_set.discard(item_id)

                    top_c2.markdown(
                        f"**{item['holgura']:+d} días de margen**  \nRiesgo: `S/ {item['costo_riesgo_soles']:,}`"
                    )

                    with st.expander("Ver detalle, norma y mensaje sugerido"):
                        st.write(item["descripcion"])
                        st.caption(f"Responsable sugerido: **{item['responsable']}**")

                        frag = find_fragment_by_id(item.get("norma_id"))
                        if item.get("norma_fuente") or frag:
                            fuente_txt = item.get("norma_fuente") or frag["fuente"]
                            sec_txt = item.get("norma_seccion") or frag["seccion"]
                            st.info(
                                f"**Respaldo normativo:** {fuente_txt} — {sec_txt}\n\n"
                                + (frag["contenido"] if frag else "")
                            )
                            if frag and frag.get("url_oficial"):
                                st.markdown(f"[Consultar documento oficial]({frag['url_oficial']})")

                        edited_rfi = st.text_area(
                            "Acción o mensaje sugerido (puedes editarlo):",
                            value=rfi_edits.get(item_id, item["borrador_accion"]),
                            key=f"edit_{item_id}",
                            height=80,
                        )
                        rfi_edits[item_id] = edited_rfi

            st.session_state["approved_ids"] = approved_set
            st.session_state["rfi_edits"] = rfi_edits

            # Compartir y certificar acta
            st.subheader("Compartir y certificar acta")
            seleccionados = [it for it in items if it["id"] in approved_set] or items[:3]
            resumen_lines = [
                f"ALERTA DE OBRA — Avance viable: {kpis['ppc_proyectado']}% | Costo en riesgo: S/ {kpis['exposicion_economica_soles']:,}",
                "",
            ]
            for i, it in enumerate(seleccionados, 1):
                accion_txt = rfi_edits.get(it["id"], it["borrador_accion"])
                badge_txt = SEMAFORO_LABELS.get(it["semaforo"], it["semaforo"])
                resumen_lines.append(
                    f"{i}. {badge_txt} {it['actividad']} (Límite {it['fecha_limite_gestion']}) -> {it['responsable']}: {accion_txt}"
                )
            alerta_texto = "\n".join(resumen_lines)

            st.info(
                "📱 **¿Trabajas desde campo?** Envía fotos, PDFs o notas de texto a **@ObraLab_bot** en Telegram y recibe el análisis directo en tu celular."
            )

            tg_start_url = "https://t.me/ObraLab_bot?start=campo"
            tg_prefill_url = f"https://t.me/ObraLab_bot?text={urllib.parse.quote(alerta_texto[:900])}"

            b1, b2, b3 = st.columns(3)
            b1.link_button(
                "Abrir bot en Telegram",
                tg_start_url,
                use_container_width=True,
            )
            b2.link_button(
                "Enviar alerta por Telegram",
                tg_prefill_url,
                use_container_width=True,
            )
            if b3.button("Certificar acta (QR)", type="primary", use_container_width=True):
                dossier = {
                    "ppc_proyectado_pct": kpis["ppc_proyectado"],
                    "exposicion_economica_soles": kpis["exposicion_economica_soles"],
                    "restricciones_criticas": kpis["criticas"],
                    "acciones_aprobadas": [
                        {
                            "actividad": it["actividad"],
                            "categoria": it["categoria"],
                            "fecha_limite": it["fecha_limite_gestion"],
                            "holgura_dias": it["holgura"],
                            "riesgo_soles": it["costo_riesgo_soles"],
                            "accion": rfi_edits.get(it["id"], it["borrador_accion"]),
                        }
                        for it in seleccionados
                    ],
                    "issued_at": datetime.now(timezone.utc).isoformat(),
                }
                sha_hash = compute_sha256(dossier)
                qr_bytes = generate_qr_png_bytes(
                    {"sistema": "ObraLab-Guard", "sha256": sha_hash, "fecha": dossier["issued_at"]}
                )
                st.session_state["sealed_acta"] = {
                    "dossier": dossier,
                    "hash": sha_hash,
                    "qr": qr_bytes,
                }
                st.success(
                    f"✅ Acta certificada correctamente ({sha_hash[:10]}…). Revisa el código QR en la pestaña **Verificación de Acta**."
                )

            with st.expander("Más opciones: descargar acta o enviar a un grupo de Telegram"):
                acta_md = build_ice_markdown(eval_ice, rfi_edits, approved_set, date.today())
                st.download_button(
                    "Descargar acta en formato texto (.md)",
                    data=acta_md,
                    file_name=f"acta_obra_{date.today().strftime('%Y-%m-%d')}.md",
                    mime="text/markdown",
                )
                chat_id_input = st.text_input("Chat ID o @canal de Telegram (opcional):", placeholder="Ej. -100123456789")
                if st.button("Enviar directamente al grupo"):
                    st.session_state["ultimo_despacho"] = dispatch_telegram_alert(
                        chat_id_input, alerta_texto, telegram_token
                    )

            if "ultimo_despacho" in st.session_state:
                desp = st.session_state["ultimo_despacho"]
                if desp["delivered"]:
                    st.success(desp["message"])
                elif desp["ok"]:
                    st.info(desp["message"])
                    st.code(desp["sanitized"], language="text")
                else:
                    st.error(desp["message"])

# ==============================================================================
# TAB 2: VERIFICACIÓN DE ACTA
# ==============================================================================
with tab2:
    st.subheader("Verificar autenticidad del acta")
    st.caption(
        "Comprueba que el documento aprobado no haya sufrido alteraciones después de su emisión."
    )

    if "sealed_acta" not in st.session_state:
        st.info(
            "Aún no has certificado ningún acta. Ve a **Análisis de Obra**, selecciona tus pendientes y haz clic en **Certificar acta (QR)**."
        )
    else:
        sealed = st.session_state["sealed_acta"]
        vc1, vc2 = st.columns([3, 7])
        vc1.image(sealed["qr"], caption="Código QR de verificación", width=200)

        vc2.markdown("**Código único de seguridad del acta:**")
        vc2.code(sealed["hash"], language="text")

        ppc_original = float(sealed["dossier"]["ppc_proyectado_pct"])
        ppc_prueba = vc2.number_input(
            "Prueba de integridad — simula cambiar el % de avance viable:",
            min_value=0.0,
            max_value=100.0,
            value=ppc_original,
            step=1.0,
        )
        test_doc = copy.deepcopy(sealed["dossier"])
        test_doc["ppc_proyectado_pct"] = ppc_prueba
        recalc_hash = compute_sha256(test_doc)

        if recalc_hash == sealed["hash"]:
            vc2.success("✅ **Documento auténtico:** no se han detectado cambios desde su emisión.")
        else:
            vc2.error(
                f"🚨 **Alerta de modificación:** el contenido fue alterado y no coincide con el sello original.\n\nNuevo código detectado: `{recalc_hash[:24]}…`"
            )
