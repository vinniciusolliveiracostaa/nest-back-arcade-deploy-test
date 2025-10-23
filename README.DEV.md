## 🐳 Ambiente de Desenvolvimento com Docker

Este projeto utiliza Docker Compose para orquestrar o ambiente de desenvolvimento, com containers para:

- 🧠 Redis (cache)
- 🗄️ PostgreSQL (banco de dados)
- 🚀 API NestJS

---

### ▶️ Subir o ambiente

Para iniciar todos os serviços em ambiente de desenvolvimento:

```bash
docker compose -f docker-compose.dev.yaml up --build
```

### ▶️ Desmontar ambiente

Para desmontar todos os serviços em ambiente de desenvolvimento:

```bash
docker compose -f docker-compose.dev.yaml down -v
