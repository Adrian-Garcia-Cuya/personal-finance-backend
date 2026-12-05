# personal_finance

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

This project was created using `bun init` in bun v1.3.4. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.

## Chat de movimientos

Configura `OPENROUTER_API_KEY` en el entorno del servidor. `OPENROUTER_MODEL` es opcional y debe identificar un modelo que admita herramientas. Sin clave, la ruta de chat devuelve `503`; el registro manual sigue disponible.

Envía `POST /api/agent/chat` con `Authorization: Bearer <token>`, `Content-Type: application/json` y un cuerpo como:

```json
{
  "message": "Registra un gasto de 45 el 2026-11-23 desde Efectivo en Supermercado"
}
```

La respuesta incluye `answer` y `transactionId`. El ID es `null` si no se guardó un movimiento, por ejemplo, si el asistente necesita una aclaración. Para continuar, envía el nuevo `message` y los mensajes previos en `history` como objetos `{ "role": "user" | "assistant", "content": "..." }`. No se guarda el historial en el servidor.

Los mensajes y los resultados de herramienta del turno se envían a OpenRouter. Se permite un registro exitoso por petición; volver a enviar la petición no es idempotente.
