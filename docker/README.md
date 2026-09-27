# Docker Local Environment (`docker/`)

To start the local PostgreSQL service:

```bash
docker compose -f docker/docker-compose.yml up -d
```

To check service health and logs:

```bash
docker compose -f docker/docker-compose.yml ps
docker compose -f docker/docker-compose.yml logs -f postgres
```

To stop services:

```bash
docker compose -f docker/docker-compose.yml down
```

To reset the database (delete persistent volume):

```bash
docker compose -f docker/docker-compose.yml down -v
```
