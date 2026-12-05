# ReportaYa

Plataforma web para que los vecinos de Cuernavaca reporten fallas en la vía pública (baches, fugas de agua y luminarias fundidas) en un mapa, voten por los reportes de otros vecinos, y para que el municipio los priorice y actualice su estado hasta resolverlos.

```
reportaya/
├── backend/             Spring Boot 3 + Java 17 + MySQL + JWT
├── frontend/            React + Vite + Tailwind + Leaflet
├── Jenkinsfile          Pipeline: down → build → up con docker compose
├── docker-compose.yml   Backend y frontend (MySQL va aparte)
├── .env                 Variables ENV_* para probar compose a mano (no se sube)
└── .env.example         Plantilla de la credencial reportaya-env de Jenkins
```

## Cuentas de prueba

| Rol        | Correo                    | Contraseña     |
|------------|---------------------------|----------------|
| Municipio  | municipio@reportaya.com   | Municipio123   |
| Ciudadana  | ana@correo.com            | Ciudadano123   |
| Ciudadano  | carlos@correo.com         | Ciudadano123   |
| Vecinos    | vecino1@correo.com … vecino6@correo.com | Vecino123 |

Los datos semilla (usuarios, 15 reportes, votos e historial) se cargan solos la primera vez que arranca el backend.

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

## 2. Despliegue en AWS con Jenkins

Mismo esquema que ors-pmng: Jenkins hace `down → borrar imágenes → build → up` con `docker compose`, y MySQL corre aparte en la red externa `reportaya-net`.

| Contenedor               | Alias             | Imagen                    | Puertos (EC2:contenedor) | Lo crea |
|--------------------------|-------------------|---------------------------|--------------------------|---------|
| `reportaya-persistencia` | `reportaya-mysql` | `mysql:8.0`               | `3307:3306`              | tú, una sola vez |
| `reportaya-servicios`    | `reportaya-back`  | `reportaya-backend:v1.0`  | `8089:8080`              | Jenkins |
| `reportaya-cliente`      | —                 | `reportaya-frontend:v1.0` | `5173:80`                | Jenkins |

El frontend usa nginx, que reenvía `/api` al backend por la red interna. Por eso no hay que poner la IP pública en ningún archivo.

### Paso 1. Red y MySQL (solo la primera vez, en la EC2)
```bash
docker network create reportaya-net

docker run -d --name reportaya-persistencia --network reportaya-net --network-alias reportaya-mysql \
  -p 3307:3306 -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=reportaya -e TZ=America/Mexico_City \
  -v reportaya-datos:/var/lib/mysql --restart unless-stopped mysql:8.0
```

### Paso 2. Credencial con las variables en Jenkins
1. Copia `.env.example`, cambia `ENV_JWT_SECRET` y la contraseña si quieres.
2. En Jenkins: **Administrar Jenkins → Credentials → (global) → Add Credentials**.
3. Tipo **Secret file**, sube el archivo, y en **ID** escribe `reportaya-env`.

### Paso 3. Crear el pipeline
1. **Nueva tarea → Pipeline** (por ejemplo `reportaya-test`).
2. En **Pipeline** elige **Pipeline script from SCM → Git**, pega la URL del repo y agrega tus credenciales de GitHub (el repo es privado: usuario + *personal access token*).
3. **Branch Specifier**: `*/test` (haz otra tarea con `*/prod` para producción).
4. **Script Path**: `Jenkinsfile`.
5. Guarda y da clic en **Construir ahora**.

### Paso 4. Security Group
Abre en la EC2 los puertos `5173` (página), `8089` (API) y `3307` (MySQL, solo si entrarás con Workbench).

### Paso 5. Probar
- Página: `http://TU_IP_PUBLICA:5173/`
- API: `http://TU_IP_PUBLICA:8089/api/auth/login`

### Problemas comunes
| Síntoma | Solución |
|---|---|
| `network reportaya-net declared as external, but could not be found` | Te faltó el Paso 1. |
| `port is already allocated` | Otro contenedor usa el puerto: cámbialo en `docker-compose.yml`. |
| El build del backend se queda sin memoria | Crea swap: `sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile`. |
| "Usar mi ubicación" no funciona en la EC2 | Los navegadores solo la permiten con HTTPS o en `localhost`. Marca el punto en el mapa. |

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

Los errores siempre responden con JSON:
```json
{ "fecha": "...", "status": 400, "error": "Bad Request", "mensaje": "Hay datos inválidos en la petición",
  "ruta": "/api/reportes", "errores": { "descripcion": "La descripción es obligatoria" } }
```

## 4. Decisiones tomadas (lo que no estaba definido)
- **Flujo de estados solo hacia adelante:** PENDIENTE → EN_PROCESO → RESUELTO. Se puede saltar de PENDIENTE a RESUELTO, pero no regresar.
- **No se vota por reportes resueltos.**
- **Vecinos semilla:** además de los 2 ciudadanos de prueba hay 6 vecinos semilla para que los reportes tengan votos reales (cada voto existe en la tabla `votos`).
- **Filtros del mapa del ciudadano:** se cargan todos los reportes una vez y se filtran en el navegador para que respondan al instante. El endpoint `GET /api/reportes` sí acepta `tipo` y `estado`.
- **Dirección:** si Nominatim no responde, el reporte se guarda con "Dirección no disponible" y sus coordenadas.
- **Mi ubicación** requiere HTTPS fuera de `localhost` (regla del navegador).
