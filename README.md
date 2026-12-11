# BINGO · The Game Awards / GTA VI Edition

Aplicación web minimalista y en tiempo real para jugar **Bingo cooperativo** y votar las **30 categorías de The Game Awards 2026**, con cursores en vivo, portadas de Metacritic, tarjetas 3D, diseño editable (TGA 2026 y GTA VI — *THE GTA AWARDS*) y radio personal en bucle.

## Características
- **Bingo cooperativo con Drag & Drop:** Tarjetas visuales con portadas de Metacritic, 43 tarjetas por defecto, búsqueda en vivo y subida de imágenes personalizadas (límite 350 KB, WebP/JPEG).
- **Votaciones 2026 con cartas 3D giratorias:** Las 30 categorías con portadas, resultados en vivo, cierre de votaciones, marcado de ganadores oficiales y registro desplegable de aciertos/errores por participante.
- **Cursores y presencia en vivo:** Cursores agrupados en lotes (`cursors:batch`) y optimizado para alta concurrencia.
- **Diseño editable:** Selector entre **TGA 2026** y **GTA VI (`THE GTA AWARDS`)** con colores y subtítulo editables + fondo 3D con Three.js y radio personal de YouTube en bucle.

## Ejecutar en local
```bash
npm install
npm start
```
Abre `http://localhost:3000`. Para exponerlo públicamente:
```bash
npm run tunnel
```

## Login con Discord
Los usuarios entran con OAuth2 de Discord (scope `identify`). Usuarios, sesiones y salas se guardan en SQLite (`bingo.db` dentro de `STORAGE_DIR`, usando `node:sqlite`). Sin sesión la sala se ve en modo solo lectura y los cursores aparecen como `Anónimo-N`. Cerrar votaciones, marcar ganadores y borrar cartas queda solo para admins.

Variables de entorno (en el VPS van en `~/workspace/gta-awards-bingo/app.env`):
- `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_REDIRECT_URI`: credenciales de la app de Discord. Sin ellas el login queda deshabilitado.
- `ADMIN_DISCORD_IDS`: IDs de Discord de los admins, separados por coma.
- `LEGACY_VOTER_MAP`: mapeo `voterId=discordId` separado por comas para vincular perfiles anteriores al login (se aplica una sola vez al arrancar).

- `SHOW_START` (ISO, por defecto `2026-12-11T00:30:00Z`): inicio del show. A esa hora el Live cambia solo al stream oficial.
- `VOTING_DEADLINE` (ISO, por defecto 30 minutos antes de `SHOW_START`): a esa hora se cierran las votaciones. Nadie puede reabrirlas.
- `LIVE_CONTROLLER_IDS`: IDs de Discord (separados por coma) que pueden controlar el Live. Deben ser admins. Si no se define, cualquier admin puede controlarlo.
- `GIPHY_API_KEY`: API key de GIPHY (https://developers.giphy.com) para buscar GIFs en el chat del Live. Sin ella el botón GIF no aparece.
- `BOARD_DEADLINE` (ISO, por defecto igual a `VOTING_DEADLINE`): a esa hora se cierra el tablero (se pueden seguir marcando casillas y votando 👍/👎).

Puntuación: 1 punto por premio acertado, 1 por cada tarjeta propia marcada en el tablero y 1 por cada 👍 que reciben tus tarjetas del tablero (no cuentan los propios).

El Live solo lo controlan los admins incluidos en `LIVE_CONTROLLER_IDS` (o todos los admins si no se define). Si el video es un stream en vivo, cada espectador reporta su posición y todos se alinean con el que va más adelante (tolerancia 1.2 s), para que todos vean el mismo momento lo más cerca posible del directo.

Para desarrollo local, registra `http://localhost:3000/auth/discord/callback` como redirect en la app de Discord.

## CI/CD
El flujo `.github/workflows/ci-cd.yml` valida sintaxis y ejecuta pruebas de humo en cada push y PR. En cada push a `main` construye la imagen, la publica en Docker Hub (`ksprwhite/gta-awards-bingo`, tags `latest` y SHA del commit) y despliega en el VPS vía SSH con una llave restringida que solo puede ejecutar `deploy/deploy.sh`. La app queda en https://game-awards.andresdev.xyz detrás de Caddy.

Secretos requeridos en GitHub: `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`, `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_KNOWN_HOSTS`.

En el VPS, `~/workspace/gta-awards-bingo` contiene `docker-compose.yml` y `deploy.sh` (copias de `deploy/`). La base de datos (`bingo.db`) y las imágenes subidas persisten en el volumen `gta-awards-bingo_storage`. Durante cada deploy el contenedor se recrea (~1-2 s); el bloque de Caddy usa `lb_try_duration 30s` para retener y reintentar las peticiones en ese intervalo en vez de devolver 502, y el websocket se reconecta solo. Despliegue manual o rollback: `~/workspace/gta-awards-bingo/deploy.sh <sha|latest>`.
