# 5etools Remake

Plataforma web multiusuário (Desktop + Mobile PWA) inspirada no 5etools, construída em sprints incrementais (1 feature completa por sprint) com **Python/FastAPI**, **React + TypeScript + Tailwind CSS**, **PostgreSQL 17** e **Docker Compose**.

## Subir no seu computador (1 único comando)

Na pasta `5etools-remake/`:

```bash
docker compose up -d --build
```

Acesse no navegador:
- **Aplicação:** `http://localhost:8080` (login inicial: `admin` / `ChangeMe123!`)
- **Healthcheck JSON:** `http://localhost:8080/api/v1/health`
- **Swagger da API:** `http://localhost:8080/api/docs`

Comandos úteis:
```bash
docker compose ps        # status dos containers
docker compose logs -f   # logs em tempo real
docker compose down      # parar os containers (mantém dados no volume pgdata)
```
