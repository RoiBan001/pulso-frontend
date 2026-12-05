# Pulso · frontend

**Pulso** es una app de votación en vivo. El backend ya está corriendo en la nube; esta es la página donde la gente vota.
Funciona en el equipo de quien la escribió… y nada más: tiene errores, nadie corre sus pruebas y publicarla es un proceso manual.

```
 navegador ──► GitHub Pages (esta página) ──► backend en la nube (API + Postgres)
                    ▲
   tu repositorio ──┘  workflows: pruebas en cada PR · publicar con comprobación · revertir
```

## El reto

> Lleven Pulso a producción en **GitHub Pages**, conectada al backend real, y dejen la publicación **automática**:
> cada cambio se prueba en un Pull Request, cada versión se publica sola y se comprueba en vivo,
> y si una versión sale mal, se puede **volver a la anterior** en minutos.

**Al terminar, su equipo muestra:**
1. La página pública recibiendo votos (aparece en el tablero del salón).
2. Un Pull Request en rojo detenido por las pruebas, y uno en verde.
3. Una versión que falló en producción y la **reversión** a la última que funcionaba.

**Criterios con los que se revisa:**
- **Se detiene:** una versión rota no se queda publicada, y hay evidencia de ello.
- **Se repite:** otra persona puede publicar siguiendo lo que dejaron en el repositorio.
- **Se reconocen los límites:** saben decir qué comprueban sus workflows y qué **no**.

## Prepárate (10 min)

**Una persona del equipo** hace la copia del repositorio:

1. **Fork** (arriba a la derecha). **Desmarca «Copy the main branch only»**: necesitan también la rama `nueva-version`.
2. En su fork: **Settings → Collaborators → Add people**, y agreguen al resto del equipo.
3. En su fork, abran la pestaña **Actions** y, si GitHub lo pide, actívenla («I understand my workflows, go ahead and enable them»).

Después, cada quien elige **una** forma de trabajar:

| Opción | Necesitas | Cómo |
|---|---|---|
| **Codespaces** (recomendada) | Solo el navegador | En el repositorio: **Code → Codespaces → Create codespace on main**. Trae Git, Node, Python y Docker |
| **Tu equipo** | Git, Node 20 o más reciente, Python 3. Docker es opcional | `git clone` de tu repositorio |

Levanta todo en local. Cada comando va en su propia terminal:

```bash
docker compose up -d                 # backend local (Postgres + API) en http://localhost:8000
python3 -m http.server 5500          # la página en http://localhost:5500
node --test                          # las pruebas
```

¿Sin Docker? Apunta `apiUrl` en `config.js` a la dirección del backend en la nube que te da el profesor.
No lo dejes así en un commit: esa dirección la pone el workflow al publicar.

## El recorrido

| # | Hito | Cómo saben que lo lograron |
|---|---|---|
| 1 | **Corregir los dos errores.** `node --test` falla. Lean qué esperan las pruebas y arreglen el código (no las pruebas) | `node --test` en verde y se puede votar en local |
| 2 | **Pruebas en cada PR.** Creen `.github/workflows/pruebas.yml`. Suban la corrección en una rama y abran un PR **hacia su propio `main`** | El PR muestra la marca verde. Antes de corregir, la mostraba roja |
| 3 | **Publicar con comprobación.** Creen el workflow que, al empujar una etiqueta `v*`, prueba, publica en Pages y comprueba en vivo. Publiquen `v1.0.0` | La comprobación pasa y su equipo aparece en el tablero |
| 4 | **Llega una versión nueva.** Abran un PR desde la rama `nueva-version`, intégrenlo y publiquen `v1.1.0`. Observen qué pasa | Las pruebas pasan… ¿y la comprobación? Si falla: **reviertan** a `v1.0.0` |
| 5 | **Corregir y volver a publicar.** Encuentren por qué `v1.1.0` funciona en local y no en Pages. Corrijan y publiquen `v1.1.1` | `v1.1.1` en vivo, comprobada |

## Rutas: el mismo reto, distinta profundidad

| Ruta | Para quién | Qué hacen |
|---|---|---|
| **Básica** | Primera vez con GitHub Actions | Copian `ayudas/ruta-basica/*.yml` a `.github/workflows/` y completan los huecos `___`. La reversión es **manual**: *Actions → publicar → Run workflow* y en **Use workflow from** eligen la pestaña *Tags* y la etiqueta a la que quieren volver |
| **Intermedia** | Ya usaron Actions | Escriben los workflows desde cero con lo que pide la tabla de abajo. Separan *desplegar una versión* en su propio workflow, reutilizable para revertir |
| **Avanzada** | Ya manejan CI/CD | Todo lo anterior y además: **reversión automática** (si la comprobación falla, se vuelve a publicar la última versión verificada; pista: una etiqueta `ultima-verificada` que se mueve sola), una **prueba de integración** en el PR contra el backend levantado como contenedor (`services:` del workflow con Postgres y la imagen del backend) y **protección de la rama** `main` para que nadie integre sin pruebas en verde |

**Lo que debe lograr la publicación (todas las rutas):**
- Se dispara al empujar una etiqueta `v*` y corre las pruebas antes de publicar.
- Publica en Pages **solo** los archivos de la página, con un `config.js` generado con la dirección del backend (`API_URL`), el nombre del equipo (`EQUIPO`) y la versión.
- Comprueba la publicación con `node scripts/comprobar-publicacion.mjs <url> --version <etiqueta>`.
- Permite volver a publicar una etiqueta anterior.

## Configurar el repositorio (una vez)

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. **Settings → Secrets and variables → Actions → Variables**: creen `API_URL` (la dirección del backend que da el profesor) y `EQUIPO` (el nombre de su equipo, en minúsculas y con guiones).
3. Si al publicar desde una etiqueta sale *"Tag v1.0.0 is not allowed to deploy to github-pages"*: **Settings → Environments → github-pages → Deployment branches and tags → Add rule**, de tipo *Tag* y patrón `v*`.

## La comprobación en vivo

`scripts/comprobar-publicacion.mjs` hace lo que haría una persona con el navegador, pero sin navegador:
la página responde, **cada archivo que pide** (JS, CSS) responde, `config.js` apunta a un backend público con HTTPS,
el backend está sano, y **un voto real** con el `api.js` publicado funciona, CORS incluido.

```bash
node scripts/comprobar-publicacion.mjs https://<usuario>.github.io/<repositorio>/ --version v1.0.0
node scripts/comprobar-publicacion.mjs http://localhost:5500 --local     # ensayo en tu equipo
```

Cada comprobación deja un voto del equipo en el tablero. ¿Qué **no** comprueba? Pensarlo es parte del reto.

## El backend (contrato de la API)

| Método y ruta | Qué hace |
|---|---|
| `GET /salud` | `{"estado":"ok","version":...}` si la API y la base de datos responden |
| `GET /pregunta` | La pregunta activa: `{"id", "texto", "opciones": [{"id", "texto"}]}` |
| `POST /equipos/<equipo>/votos` | Cuerpo `{"opcion_id": 3}`. Responde `201` con `{"total": ...}` |
| `GET /equipos/<equipo>/resultados` | `{"pregunta", "opciones": [{"id", "texto", "votos"}], "total"}` |
| `GET /tablero` | El tablero del salón |

Acepta peticiones desde `https://*.github.io` y desde `localhost`. Limita los votos por IP.

## Problemas frecuentes

| Síntoma | Causa probable |
|---|---|
| El PR propone fusionar en otro repositorio | Al abrir el PR, cambien **base repository** al de su equipo (su fork), no al original |
| Revertí a mano, salió en verde, pero la página sigue mostrando la versión rota | Lo lanzaron desde `main`, que es justo la versión rota, y Pages ignora un despliegue del mismo commit. Vuelvan a lanzarlo eligiendo la **etiqueta** en *Use workflow from* |
| `Deployment failed, try again later` al publicar | Falla momentánea de GitHub Pages. Abran la ejecución y usen **Re-run failed jobs** |
| El workflow no aparece en *Actions* | El archivo no está en `.github/workflows/` o no está en la rama `main` |
| `Resource not accessible by integration` | Faltan `permissions:` (`pages: write`, `id-token: write`) |
| La página carga pero no vota | Abran la consola del navegador (F12): ¿a qué dirección llama? ¿hay un error de CORS? |
| La comprobación espera y termina sin la versión | Pages tarda un poco. Si pasan 3 minutos, revisen que el job de publicar terminó bien |
