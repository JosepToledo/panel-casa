# Panel de casa

Dashboard familiar para un iPad en horizontal: reloj, fase lunar, tiempo, calendario de dos semanas y accesos rápidos.

Es una app web instalable (PWA): funciona sin conexión y se actualiza sola.

## Instalar en el iPad

1. Abre la web en **Safari**.
2. Toca **Compartir → Añadir a pantalla de inicio**.
3. Abre la app desde el icono nuevo y entra en **Ajustes** (la rueda dentada) para configurar la ciudad y el calendario.

Los ajustes (incluida la conexión al calendario) se guardan solo en ese iPad, nunca en este repositorio.

## Publicar cambios

Cada día a las 6:00 la app comprueba `version.json`. Si el número ha cambiado, se recarga con la versión nueva.
Al publicar un cambio, sube también el número de `version.json`.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | Estructura de la página |
| `app.css` | Estilos |
| `app.js` | Lógica: reloj, tiempo, calendario, ajustes |
| `sw.js` | Service worker (funcionamiento sin conexión) |
| `manifest.webmanifest` | Nombre, icono y modo pantalla completa |
| `version.json` | Número de versión publicado |
