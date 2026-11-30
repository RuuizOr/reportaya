# ReportaYa

Plataforma web para que los vecinos de Cuernavaca reporten fallas en la vía pública (baches, fugas de agua y luminarias fundidas) en un mapa, voten por los reportes de otros vecinos, y para que el municipio los priorice y actualice su estado hasta resolverlos.

```
reportaya/
├── backend/             Spring Boot 3 + Java 17 + MySQL + JWT
├── frontend/            React + Vite + Tailwind + Leaflet
├── docker-compose.yml   Levanta los 3 contenedores en la EC2
├── .env                 Variables para Docker (puertos, contraseña de BD, llave JWT)
└── .env.example         Copia de referencia del .env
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

## 2. Subir a tu instancia de AWS (EC2 con Docker)

En la EC2 quedan 3 contenedores dentro de la red `reportaya-net`:

| Contenedor               | Alias             | Imagen                    | Puertos (EC2:contenedor) |
|--------------------------|-------------------|---------------------------|--------------------------|
| `reportaya-persistencia` | `reportaya-mysql` | `mysql:8.0`               | `3307:3306`              |
| `reportaya-servicios`    | `reportaya-back`  | `reportaya-backend:v1.0`  | `8090:8080`              |
| `reportaya-cliente`      | `reportaya-front` | `reportaya-frontend:v1.0` | `80:80`                  |

El frontend usa nginx, que sirve la página y reenvía `/api` al backend por la red interna. Por eso no tienes que poner la IP pública en ningún archivo y no hay problemas de CORS.

> Si algún puerto ya lo usa otra práctica, cámbialo en el `.env` (`FRONT_PORT`, `BACK_PORT`, `MYSQL_PORT`).

### Paso 1. Comprimir el proyecto (PowerShell, dentro de esta carpeta)
Sin `node_modules` ni `target`:
```powershell
tar -a -c -f reportaya.zip --exclude=node_modules --exclude=target --exclude=dist --exclude=.idea backend frontend docker-compose.yml .env
```

### Paso 2. Subirlo a CloudShell
En CloudShell: **Actions → Upload file** → `reportaya.zip`.

### Paso 3. Pasarlo a la EC2 y conectarte
Cambia el DNS por el de tu instancia (cambia cada vez que la apagas y la prendes):
```bash
scp -i certs/ors-server-key.pem reportaya.zip ubuntu@ec2-TU-IP.compute-1.amazonaws.com:/home/ubuntu
ssh -i certs/ors-server-key.pem ubuntu@ec2-TU-IP.compute-1.amazonaws.com
```

### Paso 4. Descomprimir
```bash
mkdir -p reportaya
unzip -o reportaya.zip -d reportaya
cd reportaya
ls -a
```
Debes ver `backend`, `frontend`, `docker-compose.yml` y `.env`.

### Paso 5. Levantar todo
```bash
docker compose version          # confirma que tienes compose
docker compose up -d --build
```
La primera vez tarda varios minutos, porque descarga Maven, Node y las dependencias.

### Paso 6. Verificar
```bash
docker ps
docker logs -f reportaya-servicios
```
En los logs debe aparecer `Datos semilla listos` y `Started ReportaYaApplication`. Sal con `Ctrl + C`.

### Paso 7. Abrir puertos en el Security Group
EC2 → tu instancia → **Security → Security groups → Edit inbound rules** → reglas *Custom TCP*, origen `0.0.0.0/0`:
- `80` (página)
- `8090` (API, para probar con Postman)
- `3307` (MySQL, solo si quieres entrar con Workbench)

### Paso 8. Probar
- Página: `http://TU_IP_PUBLICA/`
- API: `http://TU_IP_PUBLICA:8090/api/auth/login` (POST con `{"correo":"ana@correo.com","password":"Ciudadano123"}`)
- MySQL: `TU_IP_PUBLICA:3307`, usuario `root`, contraseña la del `.env`

### Actualizar después de hacer cambios
Sube el zip nuevo, descomprímelo encima y corre:
```bash
cd ~/reportaya
docker compose up -d --build
```
Los datos de MySQL se conservan en el volumen `reportaya-datos`. Para empezar de cero: `docker compose down -v`.

### Sin docker compose (comandos sueltos)
Si `docker compose version` marca error, haz lo mismo a mano desde `~/reportaya`:
```bash
docker network create reportaya-net

docker run -d --name reportaya-persistencia --network reportaya-net --network-alias reportaya-mysql \
  -p 3307:3306 -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=reportaya -e TZ=America/Mexico_City \
  -v reportaya-datos:/var/lib/mysql --restart unless-stopped mysql:8.0

docker build -t reportaya-backend:v1.0 ./backend
docker run -d --name reportaya-servicios --network reportaya-net --network-alias reportaya-back \
  -p 8090:8080 -e DB_HOST=reportaya-mysql -e DB_PASS=root \
  -e JWT_SECRET=reportaya-utez-2026-llave-jwt-larga-y-secreta-7f3k9q \
  --restart unless-stopped reportaya-backend:v1.0

docker build -t reportaya-frontend:v1.0 ./frontend
docker run -d --name reportaya-cliente --network reportaya-net --network-alias reportaya-front \
  -p 80:80 --restart unless-stopped reportaya-frontend:v1.0
```
Si `reportaya-servicios` se cae porque MySQL todavía no estaba listo, espera unos 20 segundos y corre `docker start reportaya-servicios`.

### Problemas comunes
| Síntoma | Solución |
|---|---|
| `port is already allocated` | Cambia el puerto en `.env` o detén el contenedor que lo usa (`docker ps`). |
| El build del backend se queda sin memoria (instancia de 1 GB) | Crea swap: `sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile` y repite el build. |
| La página carga pero no hay reportes | Revisa `docker logs reportaya-servicios`. |
| "Usar mi ubicación" no funciona en la EC2 | Los navegadores solo comparten la ubicación en sitios con HTTPS o en `localhost`. Con `http://IP` hay que marcar el punto en el mapa. |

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
