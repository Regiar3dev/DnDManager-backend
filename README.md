# DnDManager — Backend

API de DnDManager (Node.js, TypeScript, Express y Socket.IO). Implementa los casos de uso núcleo del Trabajo Final:
**Gestionar Sesiones** (CU-004), **Generar Diálogo de NPC** (CU-007), **Administrar Campañas** (CU-002),
**Personalizar RuleSet de Campaña** (CU-006) y **Gestionar Eventos de Sesión** (CU-005).

## Arquitectura

Sistema estratificado y modularizado por dominio. Cada módulo (`src/modules/<dominio>`) replica las capas:

```
Routes → Controller → Service → Repository (interfaz) → implementación Mongoose
```

| Capa | Responsabilidad |
|---|---|
| `*.routes.ts` | Endpoints y middleware (autenticación, rol en la campaña, validación Joi). |
| `*.controller.ts` | Adapta HTTP; sin lógica de negocio. |
| `*.service.ts` | Lógica de negocio. Depende de **interfaces** de repositorio, no del motor de datos. |
| `*.repository.ts` | Interfaz `I…Repository` (oculta la persistencia) y su implementación `Mongo…Repository`. |
| `*.model.ts` | Esquemas de Mongoose; solo los usan los repositorios. |

`src/container.ts` es la raíz de composición: único lugar donde se conectan las implementaciones con las interfaces.
`src/app.ts` arma las rutas y `src/server.ts` levanta HTTP y WebSocket.

### Módulos

| Módulo | Contenido |
|---|---|
| `auth` | Usuarios, JWT propio (`DEMO_AUTH=true`) o Firebase. |
| `campaign` | `CampaignService`: crear, vista por rol, editar, eliminar en cascada, código de invitación, jugadores. |
| `character` | `CharacterService`; rechaza ítems prohibidos por el RuleSet de la campaña. |
| `session` | `SessionService` (ciclo de vida, notas, planificación de fechas) y `DateSuggestionPolicy`. |
| `event` | `SessionEventService` y la Strategy `IEventEffect` (Damage, Healing, Xp, Loot, Custom); `IEventPublisher` / `SocketEventPublisher`. |
| `session-log` | Bitácora: `SessionLogEntry` con `GeneralEntry`, `CombatEntry` y `ActionEntry`. |
| `ruleset` | Strategy `IRuleSetProvider` (`DnD5eRuleSetProvider`), Decorator `CampaignRuleSetDecorator`, Factory `RuleSetProviderFactory`. |
| `npc-dialogue` | `NpcDialogueService` e `IDialogueGenerator` (mock o LLM). |

### Patrones de diseño

- **Strategy + Decorator + Factory (RuleSet):** `providers/` en `modules/ruleset`. Para soportar un sistema de reglas nuevo se escribe
  una clase que implemente `IRuleSetProvider` y se registra en `RuleSetProviderFactory.register(...)`; el Decorator, los overrides y los
  servicios no cambian.
- **Strategy (eventos):** `effects/` en `modules/event`. Un tipo de evento nuevo es una clase `IEventEffect` más; no se modifican las existentes.
- **Repository:** permite cambiar el motor (por ejemplo, a SQL Server) reescribiendo solo las clases `Mongo…Repository`, y probar los servicios con repositorios en memoria (`src/test/fakes.ts`).
- **Publisher:** `IEventPublisher` oculta la tecnología de tiempo real; la base de datos sigue siendo la fuente de verdad.

## Puesta en marcha

```bash
cp .env.example .env
npm install
npm run seed     # datos de la demo (borra la base)
npm start        # http://localhost:3000
```

Usuarios de la demo (contraseña `demo1234`): `dm@demo.com`, `ana@demo.com`, `luis@demo.com`. Código de invitación: `DEMO2026`.

## Pruebas

```bash
npm test         # pruebas unitarias (Vitest), con repositorios en memoria
npm run smoke    # prueba de humo de la API completa (requiere el servidor y un seed; usar una base de pruebas)
```

La prueba de humo recorre los cinco casos de uso, los permisos por rol, los caminos de error y la entrega en tiempo real. Ejecutarla contra
una base de pruebas: `MONGO_URI=mongodb://localhost:27017/dndTest npm run seed` y luego iniciar el servidor con esa misma variable.

## Tiempo real

Socket.IO. El cliente se conecta con `auth: { token }`, emite `session:join` con el id de la sesión (solo miembros de la campaña) y recibe
`session:event` con el evento, los personajes actualizados y la entrada de bitácora.

Más detalles de la demo en [`DEMO.md`](DEMO.md).
