# Pulso · frontend

**Pulso** es una app de votación en vivo. El backend ya está corriendo en la nube; esta es la página donde la gente vota.

**Ustedes no programan la app: son el equipo DevOps.** El código ya lo dejaron los desarrolladores en cuatro ramas.
Hoy no hay nada en producción: la página nunca se ha publicado. Su trabajo es llevarla a producción con dos workflows de GitHub Actions: uno que prueba cada cambio y otro que publica, comprueba en vivo y permite volver atrás.

```
 navegador ──► GitHub Pages (esta página) ──► backend en la nube (API + Postgres)
                    ▲
   su fork ─────────┘  workflows: pruebas en cada PR · publicar con comprobación · revertir
```

## Lo que reciben

| Rama | Qué trae | Qué hacen con ella |
|---|---|---|
| `main` | El código que dejaron los desarrolladores. **Nunca se ha publicado** y trae dos errores que nadie vio: nadie corre las pruebas | Aquí agregan los workflows. Desde aquí se publica, cuando esté en verde |
| `correccion-errores` | Los dos errores, **ya corregidos** | La integran con un Pull Request |
| `nueva-version` | La v1.1. Pasa las pruebas y **funciona en local**, pero **en Pages falla**: pide 3 archivos que no encuentra (404) | La integran y la publican |
| `correccion-v1.1.1` | La corrección: con ella la página **vuelve a funcionar en Pages** | La integran y la publican al final |

`.github/workflows/` está vacía: esa parte la construyen ustedes.

## El reto

> Lleven Pulso a producción en **GitHub Pages**, conectada al backend real, y dejen la publicación **automática**.
> Si una versión sale mal, que se pueda **volver a la anterior** en minutos.

**Al terminar, su equipo muestra:**
1. La página pública recibiendo votos (aparece en el tablero del salón).
2. «pruebas» en **rojo** con los errores de `main`, y en **verde** con la corrección.
3. Una versión que falló en producción y la **reversión** a la última que funcionaba.

**Criterios con los que se revisa:**
- **Se detiene:** una versión rota no se queda publicada, y hay evidencia de ello.
- **Se repite:** otra persona puede publicar siguiendo lo que dejaron en el repositorio.
- **Se reconocen los límites:** saben decir qué comprueban sus workflows y qué **no**.

## Paso 0 · Prepárense (10 min)

**Una persona del equipo** hace la copia del repositorio:

1. **Fork** (arriba a la derecha). **Desmarquen «Copy the main branch only»**: necesitan las cuatro ramas.
2. En su fork: **Settings → Collaborators → Add people**, y agreguen al resto del equipo.
3. En su fork, abran la pestaña **Actions** y, si GitHub lo pide, actívenla («I understand my workflows, go ahead and enable them»).
4. Configuren el repositorio (sección *Configurar el repositorio*, más abajo).

Para crear etiquetas necesitan una terminal con Git: **Codespaces** (*Code → Codespaces → Create codespace on main*, solo el navegador) o su propio equipo con `git clone`.

## Los seis pasos

| # | Hagan | Deben ver |
|---|---|---|
| 1 | **Agreguen el workflow de pruebas** en `main`: `.github/workflows/pruebas.yml` | «pruebas» en **rojo**: encontró los dos errores |
| 2 | **Integren la corrección:** PR de `correccion-errores` hacia **su** `main` y *Merge* | El PR en **verde** |
| 3 | **Publiquen la v1.0.0:** agreguen `.github/workflows/publicar.yml`, y `git tag v1.0.0` + `git push origin v1.0.0` | «publicar v1.0.0» en verde: **funciona en Pages** y su equipo aparece en el tablero |
| 4 | **Publiquen la versión nueva:** PR de `nueva-version`, *Merge* y etiqueta `v1.1.0` | El PR en verde (en local funciona)… y «publicar v1.1.0» en **rojo**: en Pages, **3 archivos en 404** |
| 5 | **Reviertan** si la comprobación falló: *Actions → publicar → Run workflow → Use workflow from → Tags → v1.0.0* | La página funcionando otra vez con `v1.0.0` |
| 6 | **Corrijan:** expliquen el mensaje rojo de la comprobación; PR de `correccion-v1.1.1`, *Merge* y etiqueta `v1.1.1` | «publicar v1.1.1» en verde: **funciona en Pages** |

Si no ven lo que dice la última columna, **no sigan**: revisen o pidan ayuda. Mínimo para todos: pasos 1 a 5.

## Los dos workflows, a su medida

Elijan un alcance por equipo; pueden cambiar en el camino.

| Alcance | Para quién | Qué hacen |
|---|---|---|
| **1 · Con plantilla** | Primera vez con GitHub Actions | Copian `ayudas/pruebas.yml` y `ayudas/publicar.yml` a `.github/workflows/` y completan los huecos `___` |
| **2 · Desde cero** | Ya usaron Actions | Escriben los dos workflows sin plantilla, con lo que pide la lista de abajo |
| **3 · Con extras** | Terminaron y quieren más | **Reversión automática** (si la comprobación falla, se vuelve a publicar la última versión verificada), **prueba de integración** en el PR contra el backend como contenedor (`services:` con Postgres y la imagen del backend), **protección de la rama** `main`, o corregir el error del paso 6 sin usar la rama |

**Lo que debe lograr la publicación (todos los alcances):**
- Se dispara al empujar una etiqueta `v*` y corre las pruebas antes de publicar.
- Publica en Pages **solo** los archivos de la página, con un `config.js` generado con la dirección del backend (`API_URL`), el nombre del equipo (`EQUIPO`) y la versión.
- Comprueba la publicación con `node scripts/comprobar-publicacion.mjs <url> --version <etiqueta>`.
- Permite volver a publicar una etiqueta anterior.

## Si quieren verla en su equipo (opcional)

Con Docker y Python, cada comando en su propia terminal:

```bash
docker compose up -d                 # backend local (Postgres + API) en http://localhost:8000
python3 -m http.server 5500          # la página en http://localhost:5500
node --test                          # las pruebas
```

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
| Faltan las ramas `correccion-…` o `nueva-version` | El fork copió solo `main`: rehagan el fork desmarcando «Copy the main branch only» |
| El PR propone fusionar en otro repositorio | Al abrir el PR, cambien **base repository** al de su equipo (su fork), no al original |
| Revertí y la comprobación dice que la página no sirvió `v1.0.0` | Lo lanzaron desde `main` (que es la versión rota) o justo después de la publicación anterior: Pages ignoró ese despliegue. Lánzenlo desde la **etiqueta** en *Use workflow from*; si ya era así, esperen 2 minutos y vuelvan a lanzarlo |
| `Deployment failed, try again later` al publicar | Falla momentánea de GitHub Pages. Vuelvan a lanzarlo con **Run workflow** desde la misma etiqueta (un *Re-run* puede chocar con el artefacto anterior) |
| El workflow no aparece en *Actions* | El archivo no está en `.github/workflows/` o no está en la rama `main` |
| `Resource not accessible by integration` | Faltan `permissions:` (`pages: write`, `id-token: write`) |
| La página carga pero no vota | Abran la consola del navegador (F12): ¿a qué dirección llama? ¿hay un error de CORS? |
| La comprobación espera y termina sin la versión | Pages tarda un poco. Si pasan 3 minutos, revisen que el job de publicar terminó bien |
