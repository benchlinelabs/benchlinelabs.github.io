# Benchline — Civil, Hydrology & Geosciences Software

Portal web modular alojado de forma gratuita en **GitHub Pages** (`https://benchlinelabs.github.io/`), diseñado para publicar aplicaciones científicas, manuales técnicos PDF, notas de lanzamiento y recursos abiertos de ingeniería civil, geotecnia, geología, geofísica, laboratorio e InSAR.

## Cómo publicar una nueva aplicación

1. Agrega un nuevo bloque JSON en [`assets/data/apps.json`](assets/data/apps.json) con:
   - `id`, `name`, `version`, `domain`, `category` (`hidrologia`, `geotecnia`, `geologia`, `geofisica`, `teledeteccion`)
   - `status` (`Disponible`, `En desarrollo`, `Planificado`) y `status_class` (`status-live`, `status-dev`, `status-plan`)
   - `short`, `tags`, `features`, `standards`, y opcionalmente `downloads` y `manuals`.
2. Copia las capturas o manuales PDF de la nueva app dentro de `assets/img/<app>/` o `docs/<app>/`.
3. Ejecuta `git commit` y `git push` sobre `main`: GitHub Pages compila y actualiza el sitio automáticamente en menos de un minuto sin costo de dominio ni servidor.
