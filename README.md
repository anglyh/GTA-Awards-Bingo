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

## CI/CD
El flujo `.github/workflows/ci-cd.yml` valida sintaxis y ejecuta pruebas de humo en cada push y PR. En cada push a `main` construye la imagen, la publica en Docker Hub (`ksprwhite/gta-awards-bingo`, tags `latest` y SHA del commit) y despliega en el VPS vía SSH con una llave restringida que solo puede ejecutar `deploy/deploy.sh`. La app queda en https://game-awards.andresdev.xyz detrás de Caddy.

Secretos requeridos en GitHub: `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`, `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_KNOWN_HOSTS`.

En el VPS, `~/workspace/gta-awards-bingo` contiene `docker-compose.yml` y `deploy.sh` (copias de `deploy/`). Las salas (`rooms.json`) y las imágenes subidas persisten en el volumen `gta-awards-bingo_storage`. Despliegue manual o rollback: `~/workspace/gta-awards-bingo/deploy.sh <sha|latest>`.
