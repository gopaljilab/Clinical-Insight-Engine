# Docker build stages

The Node 22 Bookworm builder installs dependencies and produces the Vite frontend and bundled Express backend. Its production-dependencies stage prunes development packages. A Python 3.12.15 Bookworm stage installs inference dependencies into a virtual environment using the versions in `requirements.txt`.

The default production target combines the compiled application, runtime dependencies, Python environment, and signed model. It runs as the unprivileged `node` user on port 5000 by default. Hosts can set `PORT` to match their routing. Docker Compose selects the development target and starts PostgreSQL and Redis, applies the migration journal, and forwards host port 5001 to container port 5000 by default.

```sh
docker build -t clinical-insight-engine:local .
docker run -p 5000:5000 --env-file backend.production.env clinical-insight-engine:local
```

See [production deployment](../production-deployment.md) for database migrations and runtime settings.
