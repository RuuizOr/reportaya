# ReportaYa

Plataforma web para que los vecinos de Cuernavaca reporten fallas en la vía pública (baches, fugas de agua, luminarias fundidas y los tipos que agregue el administrador) en un mapa, voten por los reportes de otros vecinos, y para que el municipio los priorice y actualice su estado hasta resolverlos.

Hay tres roles:

- **Ciudadano:** se registra solo, reporta fallas y vota.
- **Municipio:** atiende los reportes (tabla, mapa general y cambio de estado).
- **SuperAdmin:** administra los catálogos en `/admin`: tipos de incidencia (nombre, color, ícono, activo) y usuarios (alta, edición y desactivación del municipio; consulta, edición y desactivación de ciudadanos).

```
reportaya/
├── backend/             Spring Boot 3 + Java 17 + MySQL + JWT
├── frontend/            React + Vite + Tailwind + Leaflet
├── infra/
│   ├── Jenkinsfile          Pipeline de test y prod (deduce el ambiente por la rama)
│   ├── docker-compose.yml   Backend y frontend; MySQL y el nginx con HTTPS son compartidos
│   └── .env.example         Plantilla de las credenciales reportaya-test-env y reportaya-prod-env
├── iniciar-local.bat    Levanta todo en tu compu (Windows)
└── detener-local.bat    Lo apaga
```

## Cuentas de prueba

| Rol        | Correo                    | Contraseña     |
|------------|---------------------------|----------------|
| SuperAdmin | superadmin@reportaya.com  | Admin12345     |
| Municipio  | municipio@reportaya.com   | Municipio123   |
| Ciudadana  | ana@correo.com            | Ciudadano123   |
| Ciudadano  | carlos@correo.com         | Ciudadano123   |
| Vecinos    | vecino1@correo.com … vecino6@correo.com | Vecino123 |

Al arrancar, el backend crea siempre (si no existen) el SuperAdmin, la cuenta del municipio y los 3 tipos base (Bache, Fuga de agua y Luminaria). Los datos de prueba (ciudadanos, 15 reportes, votos e historial) solo se cargan si `ENV_SEED_ENABLED=true`: así está en local y en test; en prod va en `false`, para que quede limpio y solo con esas cuentas.

> En prod cambia las contraseñas del SuperAdmin y del municipio después del primer despliegue. La del municipio se cambia desde el panel del SuperAdmin.

---

## 1. Correr en tu computadora (desarrollo)

### Forma rápida (Windows)
Con MySQL encendido (usuario `root` / `root`), da doble clic en **`iniciar-local.bat`**: levanta el backend y el frontend y abre `http://localhost:5173`. Los logs quedan en la carpeta `logs`. Para apagar todo, usa **`detener-local.bat`**.

### Requisitos
- Java 17 o superior y Maven (IntelliJ ya trae Maven)
- Node.js 20 o superior
- MySQL 8 corriendo en `localhost:3306`

### Base de datos
No tienes que crear nada: el backend crea la base `reportaya` y sus tablas al arrancar (`createDatabaseIfNotExist=true` y `ddl-auto=update`).
Si tu usuario de MySQL no es `root` / `root`, cambia `db.user` y `db.pass` en `backend/src/main/resources/application.properties`.

### Backend
1. Abre la carpeta `backend` en IntelliJ y espera a que Maven descargue las dependencias.
2. Corre `ReportaYaApplication`.
3. Debe quedar escuchando en `http://localhost:8080`.

Desde terminal también funciona:
```bash
cd backend
mvn spring-boot:run
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Abre `http://localhost:5173`. Vite reenvía todo lo que empieza con `/api` al backend en el puerto 8080.

---

## 2. Despliegue en la EC2 compartida con Jenkins

ReportaYa vive en una EC2 que comparten varios proyectos del equipo, bajo el dominio `https://vaoint.duckdns.org`:

| Ambiente | Rama   | URL                                       | Job de Jenkins   | Credencial           |
|----------|--------|-------------------------------------------|------------------|----------------------|
| Test     | `test` | `https://vaoint.duckdns.org/reportaya-test/` | `reportaya-test` | `reportaya-test-env` |
| Prod     | `prod` | `https://vaoint.duckdns.org/reportaya/`      | `reportaya-prod` | `reportaya-prod-env` |

### Cómo está armado
- **nginx compartido** (contenedor `proxy`): atiende el HTTPS, quita el prefijo `/reportaya/` o `/reportaya-test/` y reenvía al contenedor `reportaya-cliente-<test|prod>` por la red `proxy-net`.
- **Frontend** (`reportaya-cliente-<ambiente>`): su nginx sirve el build de React y reenvía `/api` al backend con el alias `reportaya-back`, que solo existe dentro de la red del proyecto. El build recibe `VITE_BASE` para que las rutas y los archivos usen el prefijo correcto.
- **Backend** (`reportaya-servicios-<ambiente>`): está en la red del proyecto y en `db-net`, donde se conecta al MySQL compartido.
- **MySQL 8.4 compartido** (contenedor `mysql`, red `db-net`): una base y un usuario por ambiente, `reportaya_test` y `reportaya_prod`. No se usa `root`.
- **Ningún contenedor publica puertos.** Todo entra por el nginx compartido, así que no hay que abrir puertos en el Security Group para ReportaYa.

Test y prod usan el mismo `infra/docker-compose.yml`. Jenkins los separa con el proyecto de compose (`reportaya-test` / `reportaya-prod`) y la variable `APP_ENV`, que también va en el nombre de los contenedores y de las imágenes.

### Qué hace el pipeline (`infra/Jenkinsfile`)
1. **Preparar:** toma la rama (`test` o `prod`; cualquier otra falla) y de ahí saca `APP_ENV`, la credencial `reportaya-<rama>-env`, el proyecto de compose y `VITE_BASE`.
2. **Construir imágenes** antes de tocar los contenedores que están corriendo.
3. **Levantar servicios** con `docker compose up -d`.
4. **Verificar:** desde `proxy-net` pide `/api/reportes/mios` al frontend y espera un 401 o 403. Eso confirma que el frontend y la API responden.
5. **Limpiar** las imágenes que quedaron sin usar.

Si falla, muestra las últimas líneas del log del backend.

### Configurar Jenkins (una vez por ambiente)
1. **Credencial:** copia `infra/.env.example`, pon la base, el usuario, la contraseña y una llave JWT propia del ambiente. Súbelo en **Administrar Jenkins → Credentials → (global) → Add Credentials** como **Secret file**, con el ID `reportaya-test-env` o `reportaya-prod-env`.
2. **Job:** **Nueva tarea → Pipeline**, con el nombre `reportaya-test` o `reportaya-prod`.
   - **Pipeline script from SCM → Git**, con la URL del repo y tus credenciales de GitHub (usuario + *personal access token*, porque el repo es privado).
   - **Branch Specifier:** `*/test` o `*/prod`.
   - **Script Path:** `infra/Jenkinsfile`.
3. Guarda y da clic en **Construir ahora**.

### Pasar cambios entre ambientes
```bash
git checkout test && git merge develop && git push      # despliega test
git checkout prod && git merge test && git push         # despliega prod
git checkout develop
```

### Probar compose a mano (en la EC2)
```bash
APP_ENV=test VITE_BASE=/reportaya-test/ \
  docker compose -p reportaya-test -f infra/docker-compose.yml --env-file /ruta/al/archivo.env config
```

### Problemas comunes
| Síntoma | Solución |
|---|---|
| `network db-net` o `proxy-net declared as external, but could not be found` | Esas redes las crea la infraestructura compartida de la EC2; revisa que el `mysql` y el `proxy` estén levantados. |
| `Falta ENV_DB_NAME` (o otra variable) | La credencial de Jenkins no trae esa variable; compárala con `infra/.env.example`. |
| La verificación espera y termina con error | Revisa el log del backend que imprime el pipeline: casi siempre es el usuario o la contraseña de la base. |
| "Usar mi ubicación" no funciona | Con el dominio en HTTPS sí funciona; en `http://` con IP el navegador lo bloquea. |

---

## 3. API

Todas las rutas, salvo `/api/auth/**`, requieren `Authorization: Bearer <token>`.

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| POST | `/api/auth/registro` | público | Crea un ciudadano |
| POST | `/api/auth/login` | público | Devuelve `token`, `nombre`, `rol` |
| GET | `/api/reportes?tipo=&estado=` | ambos | Reportes para el mapa |
| GET | `/api/reportes/{id}` | ambos | Detalle |
| GET | `/api/reportes/cercanos?lat=&lng=&tipo=` | ambos | Reportes similares a menos de 50 m (Haversine) |
| POST | `/api/reportes` | CIUDADANO | Crear reporte |
| GET | `/api/reportes/mios` | CIUDADANO | Reportes del usuario |
| GET | `/api/reportes/{id}/historial` | ambos | Historial de estados |
| POST | `/api/reportes/{id}/votos` | CIUDADANO | Votar |
| DELETE | `/api/reportes/{id}/votos` | CIUDADANO | Quitar voto |
| GET | `/api/municipio/reportes?tipo=&estado=&desde=&hasta=&q=&orden=&page=&size=` | MUNICIPIO | Tabla paginada (`orden` = `votos` o `fecha`) |
| PATCH | `/api/municipio/reportes/{id}/estado` | MUNICIPIO | Body `{ "estadoNuevo": "EN_PROCESO", "comentario": "..." }` |
| GET | `/api/municipio/estadisticas` | MUNICIPIO | Contadores del dashboard |
| GET | `/api/tipos` | todos | Catálogo de tipos (activos e inactivos) |
| GET | `/api/admin/tipos` | SUPERADMIN | Tipos con su total de reportes |
| POST | `/api/admin/tipos` | SUPERADMIN | Body `{ "nombre": "Basura", "color": "#2E7D4F", "icono": "BASURA" }`; el código se genera del nombre |
| PUT | `/api/admin/tipos/{id}` | SUPERADMIN | Editar nombre, color o ícono (el código no cambia) |
| PATCH | `/api/admin/tipos/{id}/activo` | SUPERADMIN | Body `{ "activo": false }` |
| DELETE | `/api/admin/tipos/{id}` | SUPERADMIN | Solo si no tiene reportes (si tiene, responde 409: hay que desactivarlo) |
| GET | `/api/admin/usuarios?rol=MUNICIPIO` | SUPERADMIN | Usuarios del municipio, o ciudadanos con `rol=CIUDADANO` (incluye su total de reportes) |
| POST | `/api/admin/usuarios` | SUPERADMIN | Body `{ "nombre", "correo", "password" }` (mínimo 8) |
| PUT | `/api/admin/usuarios/{id}` | SUPERADMIN | `password` opcional: si va vacío no se cambia |
| PATCH | `/api/admin/usuarios/{id}/activo` | SUPERADMIN | Baja lógica: una cuenta desactivada no puede iniciar sesión y su token deja de servir |

Los errores siempre responden con JSON:
```json
{ "fecha": "...", "status": 400, "error": "Bad Request", "mensaje": "Hay datos inválidos en la petición",
  "ruta": "/api/reportes", "errores": { "descripcion": "La descripción es obligatoria" } }
```

## 4. Decisiones tomadas (lo que no estaba definido)
- **Flujo de estados solo hacia adelante:** PENDIENTE → EN_PROCESO → RESUELTO. Se puede saltar de PENDIENTE a RESUELTO, pero no regresar.
- **No se vota por reportes resueltos.**
- **Tipos de incidencia en catálogo:** antes eran un enum fijo. Ahora están en la tabla `tipos_incidencia` y cada reporte guarda el código del tipo. Un tipo desactivado ya no aparece al crear reportes, pero sus reportes siguen visibles. Íconos disponibles: ALERTA, GOTA, FOCO, BASURA, ARBOL, SEMAFORO, CONO, PIN.
- **Migración de bases existentes:** las columnas `usuarios.rol` y `reportes.tipo` eran `ENUM` en MySQL. Al arrancar se convierten a `VARCHAR` (`config/MigracionEsquema.java`), así test y prod no pierden datos.
- **Usuarios del municipio sin borrado:** se desactivan en lugar de eliminarse para no perder el historial de cambios que hicieron.
- **Vecinos semilla:** además de los 2 ciudadanos de prueba hay 6 vecinos semilla para que los reportes tengan votos reales (cada voto existe en la tabla `votos`).
- **Filtros del mapa del ciudadano:** se cargan todos los reportes una vez y se filtran en el navegador para que respondan al instante. El endpoint `GET /api/reportes` sí acepta `tipo` y `estado`.
- **Dirección:** si Nominatim no responde, el reporte se guarda con "Dirección no disponible" y sus coordenadas.
- **Mi ubicación** requiere HTTPS fuera de `localhost` (regla del navegador).
