# MahiCore — Guía de despliegue para TI

Aplicación web (Next.js 14 + PostgreSQL 16) empaquetada en Docker Compose. Es una instalación **privada**: los datos quedan en el servidor de la empresa.

## 1. Requisitos del servidor
- Linux (o Windows Server) con Docker Engine y Docker Compose v2.
- 2 vCPU, 2 GB RAM, 10 GB de disco (el crecimiento depende del inventario).
- Salida a internet **solo durante la construcción** (npm y Docker Hub). En ejecución no necesita internet.
- Un nombre interno (p. ej. `mahicore.empresa.local`) y, si es posible, certificado TLS emitido por la empresa.

## 2. Puesta en marcha
```bash
git clone <URL_DEL_REPOSITORIO_PRIVADO> mahicore && cd mahicore
node scripts/generar-env-produccion.cjs https://mahicore.empresa.local   # crea .env.production con claves nuevas
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
docker compose --env-file .env.production -f docker-compose.prod.yml logs -f app   # esperar "Ready"
```
Si no hay Node en el servidor, crear `.env.production` copiando `.env.production.example` y rellenando:
`POSTGRES_PASSWORD` (aleatoria), `NEXTAUTH_SECRET` (`openssl rand -base64 32`), `ENCRYPTION_KEY` (`openssl rand -hex 32`), `NEXTAUTH_URL`.

**Nunca ejecutar `prisma db seed` en producción** (borra la base y crea usuarios demo con contraseñas conocidas).

## 3. Primer administrador
```bash
docker compose --env-file .env.production -f docker-compose.prod.yml exec app npx tsx scripts/crear-admin.ts <usuario>
```
El script pide la contraseña (o la genera) y obliga a cambiarla en el primer ingreso.

## 4. Carga del inventario real (CSV)
Exportar el Excel a CSV (UTF-8) siguiendo `docs/plantilla-inventario.csv`. Copiarlo al contenedor y:
```bash
docker compose ... cp inventario.csv app:/app/inventario.csv
docker compose ... exec app npx tsx scripts/importar-inventario.ts inventario.csv            # revisión: no escribe nada
docker compose ... exec app npx tsx scripts/importar-inventario.ts inventario.csv --aplicar  # carga todo o nada
```
La revisión lista errores por fila (códigos duplicados, U ocupadas, estados inválidos). Es repetible: no duplica equipos ya existentes.

## 5. Red y seguridad
- La base de datos **no publica puertos**; solo la app llega a ella por la red interna de Docker.
- Publicar la app detrás de un proxy inverso con HTTPS (nginx/IIS/Traefik) hacia `127.0.0.1:3000` y poner `APP_BIND=127.0.0.1` en `.env.production`.
- `NEXTAUTH_URL` debe coincidir exactamente con la URL pública (https).
- `.env.production` tiene permisos 600 y está en `.gitignore`. Guardar **ENCRYPTION_KEY** en el gestor de secretos: sin ella las credenciales de la bóveda son irrecuperables.
- Roles: lector < editor < administrador. Solo el administrador elimina, gestiona usuarios y ve auditoría.

## 6. Copias de seguridad
```bash
docker compose ... exec -T db pg_dump -U mahi_app mahicore | gzip > mahicore_$(date +%F).sql.gz
```
Programar diariamente y guardar fuera del servidor. Restaurar: `gunzip -c respaldo.sql.gz | docker compose ... exec -T db psql -U mahi_app mahicore`.

## 7. Actualizaciones
```bash
git pull
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```
Las migraciones se aplican solas al arrancar (`prisma migrate deploy`, no destructivo). Hacer respaldo antes.

## 8. Verificación rápida
- `https://<host>/login` carga y permite ingresar con el admin creado.
- Crear un equipo y asignarlo a un rack; abrir la vista 3D.
- Bóveda: crear una credencial, revelarla (queda en auditoría).
- `docker compose ... ps` muestra `db` healthy y `app` up.
