# Guía de la demo (rama `SAP_demo`)

## Puesta en marcha
1. MongoDB: `docker start dnd-mongo` (o `docker run -d --name dnd-mongo -p 27017:27017 mongo:7`).
2. Backend: `cp .env.example .env`, `npm install`, `npm run seed`, `npm start` (puerto 3000).
3. Frontend (`dnd_front`): `cp .env.example .env`, `npm install`, `npm run dev` (puerto 5173).

`DEMO_AUTH=true` (backend) y `VITE_DEMO_AUTH=true` (frontend) usan JWT propio en lugar de Firebase.
`npm run seed` borra la base y la deja en el estado inicial de la demo.

## Usuarios (contraseña `demo1234`)
- `dm@demo.com`: DM de la campaña "La Maldición de Strahd".
- `ana@demo.com` y `luis@demo.com`: jugadores. Código de invitación: `DEMO2026`.

## Recorrido sugerido
**Sesiones (CU-004-001), como DM**
1. Campaña: panel "Sesiones" con la tarjeta "+ Nueva Sesión".
2. Crear una sesión (título y descripción) → diálogo "Trasladar notas" → detalle de la sesión.
3. "Planificar fechas": agregar fechas, ver votos y la fecha sugerida, seleccionar una y "Confirmar fecha".
4. "Iniciar", "Pausar", "Reanudar", "Reprogramar" (con la sesión pausada o planificada) y "Finalizar".

**Votación, como jugador (Ana)**: sesión #3 → "Votar fechas" → Sí / Tal vez / No. Con la fecha confirmada, la votación se cierra.

**Diálogo de NPC (CU-007-001), como DM**: abrir la sesión #2 (en curso) → "Tablero de sesión":
1. Ícono de generar → elegir raza, clase, estado e idea → "Generar diálogo".
2. "Guardar en bitácora", "Regenerar", "Cambiar parámetros" o "Descartar".
3. Ícono de la bitácora → "Diálogos guardados".
4. Falla del servicio: marcar "Demo: simular caída del servicio de IA" y generar → "Servicio no disponible" con "Reintentar".

## Generador de diálogos
Por defecto es un generador simulado (`DIALOGUE_PROVIDER=mock`). Para usar un LLM real, definir en `.env`
`DIALOGUE_PROVIDER=llm`, `LLM_API_URL`, `LLM_API_KEY` y `LLM_MODEL` (cualquier servicio compatible con la API de OpenAI):
- Groq (plan gratuito): `https://api.groq.com/openai/v1`, modelo `llama-3.1-8b-instant`.
- Ollama local: `http://localhost:11434/v1`, modelo `llama3.2`, sin clave.

El generador está detrás de la interfaz `IDialogueGenerator`, así que reemplazarlo no afecta al resto.

## Qué está simulado
Respuestas de la IA (en modo mock), imágenes de raza (íconos), listas cortas de razas/clases/estados y las fichas de jugador del tablero. No hay tiempo real. Persistencia: MongoDB (no SQL Server ni Prisma).
