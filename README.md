# Panel de casa

Dashboard familiar para un iPad en horizontal: reloj, fase lunar, tiempo, calendario de dos semanas y accesos rápidos.

Es una app web instalable (PWA): funciona sin conexión y se actualiza sola.

## Instalar en el iPad

1. Abre la web en **Safari**.
2. Toca **Compartir → Añadir a pantalla de inicio**.
3. Abre la app desde el icono nuevo y entra en **Ajustes** (la rueda dentada) para configurar la ciudad y el calendario.

Los ajustes (incluida la conexión al calendario) se guardan solo en ese iPad, nunca en este repositorio.

## Cumpleaños

El panel lee los cumpleaños de una hoja de Google (columnas: familia, nombre, fecha
`dd/mm/aaaa`, edad) a través del mismo Apps Script del calendario (`?accion=cumples`).
El ID de la hoja va en la constante `ID_HOJA_CUMPLES` del Apps Script, nunca en este
repositorio. Tras cambiar el Apps Script: Implementar → Gestionar implementaciones →
editar → Nueva versión (Google pedirá permiso para leer hojas de cálculo).

## Publicar cambios

La app comprueba `version.json` al abrirse, al volver a ella y cada 30 minutos. Si el número no coincide con `APP_V` (al final de `app.js`), se recarga con la versión nueva.
Al publicar un cambio, sube el número en `version.json` y en `APP_V`.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | Estructura de la página |
| `app.css` | Estilos |
| `app.js` | Lógica: reloj, tiempo, calendario, ajustes |
| `sw.js` | Service worker (funcionamiento sin conexión) |
| `manifest.webmanifest` | Nombre, icono y modo pantalla completa |
| `version.json` | Número de versión publicado |
