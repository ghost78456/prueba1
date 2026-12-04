# ICE-Pilot | Detector de Restricciones y Semáforo VDC para Sesiones ICE

- **Demo interactiva en vivo:** `https://REEMPLAZAR-CON-TU-LINK.streamlit.app`
- **Video demostrativo de respaldo:** `https://REEMPLAZAR-CON-TU-VIDEO`

## 1. Problema Delimitado e Impacto (25%)
- **Dolor en obra:** En proyectos de construcción, cuadrillas completas se paralizan cuando un plano replanteado, un suministro o un permiso municipal no se libera a tiempo. La alerta suele existir, pero dispersa en chats de WhatsApp, correos y notas de campo.
- **Usuario objetivo:** Ingeniero de Producción / Coordinador VDC preparando su planificación semanal (*Lookahead* y sesiones ICE).
- **Alineamiento con ENIA 2026–2030:** IA centrada en el ser humano como herramienta de apoyo al ingeniero, nunca como reemplazo de su criterio técnico.

## 2. Producto y Arquitectura Híbrida (25%)
ICE-Pilot separa estrictamente la extracción lingüística del cálculo matemático para evitar alucinaciones:
1. `config_caso.py`: Configuración centralizada de categorías, *lead times* y datos sintéticos.
2. `seguridad_ia.py`: Función `proteger(texto)` con DLP (anonimización de RUC, DNI, correos y teléfonos), encapsulado `<datos_obra_no_confiables>` y primera barrera heurística contra *Prompt Injection*.
3. `extractor_ia.py`: Conexión a Google Gemini (`gemini-2.5-flash`) con salida estructurada validada con **Pydantic** (`response_schema`) y respaldo determinista local ante caídas de red.
4. `motor_reglas.py`: Cálculo 100 % determinista en Python de días restantes, holgura, semáforo de urgencia y **PPC Proyectado**.

## 3. Uso de IA, Seguridad y Flujo de Desarrollo (15%)
- **Rol de la IA en el producto:** Estructurar reportes desordenados y proponer borradores de RFI sujetos a aprobación humana. Nunca calcula métricas ni aprueba acciones.
- **Privacidad y datos sintéticos:** El 100 % de los ejemplos y pruebas son datos sintéticos/ficticios. El filtro DLP evita enviar identificadores sensibles a APIs externas.
- **Herramientas de IA usadas en el desarrollo** *(actualizar según lo usado por el equipo)*:
  - **Gemini / Google AI Studio:** Diseño de arquitectura híbrida, prototipado de prompts con `temperature=0.1` y validación de esquemas Pydantic.
  - **VS Code / Python:** Integración, pruebas de expresiones regulares DLP y validación de casos adversariales.

## 4. Viabilidad y Adopción (10%)
- **Cero fricción en obra:** El equipo de campo sigue reportando por WhatsApp y correo; el coordinador solo pega los mensajes y obtiene su agenda ICE priorizada en segundos.
- **Parámetros editables en vivo:** Los *lead times* y el total de actividades del plan semanal se ajustan dinámicamente desde la barra lateral.

## 5. Instalación Local y Limitaciones Declaradas
```bash
git clone https://github.com/TU-USUARIO/ice-pilot.git
cd ice-pilot
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
streamlit run app.py
```

**Limitaciones declaradas:**
- Los *lead times* iniciales son referenciales y deben calibrarse según cada obra.
- La detección heurística de *Prompt Injection* es una primera barrera de bajo costo, no una garantía absoluta contra ataques adversariales avanzados.
- Todo borrador de RFI requiere validación formal del ingeniero responsable antes de emitirse.
