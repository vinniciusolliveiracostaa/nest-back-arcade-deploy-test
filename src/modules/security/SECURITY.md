# Módulo de Segurança (`security`)

## Visão Geral

O módulo de segurança oferece monitoramento, bloqueio de IP, regras, logs, analytics, notificações e integrações para admins. Todos os endpoints são protegidos por autenticação JWT e, em geral, exigem permissão de admin.

---

## Endpoints

| Método | Rota                                     | Descrição                                 | Auth? | Admin? |
| ------ | ---------------------------------------- | ----------------------------------------- | ----- | ------ |
| GET    | `/security/dashboard`                    | Dashboard de segurança                    | Sim   | Sim    |
| GET    | `/security/stats`                        | Estatísticas de segurança                 | Sim   | Sim    |
| GET    | `/security/rules`                        | Listar regras de segurança                | Sim   | Sim    |
| POST   | `/security/rules`                        | Criar nova regra                          | Sim   | Sim    |
| DELETE | `/security/rules/:ruleId`                | Deletar regra                             | Sim   | Sim    |
| POST   | `/security/rules/:ruleId/toggle`         | Ativar/desativar regra                    | Sim   | Sim    |
| GET    | `/security/blocked-ips`                  | Listar IPs bloqueados                     | Sim   | Sim    |
| POST   | `/security/block-ip`                     | Bloquear IP                               | Sim   | Sim    |
| DELETE | `/security/blocked-ips/:ip`              | Desbloquear IP                            | Sim   | Sim    |
| DELETE | `/security/blocked-ips`                  | Limpar todos os IPs bloqueados            | Sim   | Sim    |
| GET    | `/security/watchlist`                    | Listar IPs na watchlist                   | Sim   | Sim    |
| DELETE | `/security/watchlist`                    | Limpar watchlist                          | Sim   | Sim    |
| GET    | `/security/logs`                         | Ver logs de segurança (filtros avançados) | Sim   | Sim    |
| GET    | `/security/logs/recent`                  | Logs recentes                             | Sim   | Sim    |
| GET    | `/security/logs/by-ip/:ip`               | Logs por IP específico                    | Sim   | Sim    |
| GET    | `/security/logs/export`                  | Exportar logs                             | Sim   | Sim    |
| DELETE | `/security/logs`                         | Limpar logs antigos                       | Sim   | Sim    |
| GET    | `/security/analyze-ip/:ip`               | Analisar IP específico                    | Sim   | Sim    |
| GET    | `/security/health`                       | Health check do sistema de segurança      | Sim   | Sim    |
| GET    | `/security/notifications/channels`       | Listar canais de notificação              | Sim   | Sim    |
| POST   | `/security/notifications/channels`       | Criar canal de notificação                | Sim   | Sim    |
| DELETE | `/security/notifications/channels/:type` | Remover canal de notificação              | Sim   | Sim    |
| POST   | `/security/notifications/test`           | Testar notificação                        | Sim   | Sim    |
| GET    | `/security/database/optimization`        | Recomendações de otimização do banco      | Sim   | Sim    |

---

## Exemplos de Request e Response

### Bloquear IP

**Request:**

```
POST /security/block-ip
Authorization: Bearer <token>
Content-Type: application/json

{
  "ip": "192.168.1.100",
  "reason": "Atividade suspeita",
  "durationSeconds": 3600
}
```

**Response:**

```json
{
  "message": "IP bloqueado com sucesso",
  "blockedIP": {
    "ip": "192.168.1.100",
    "reason": "Atividade suspeita",
    "blockedAt": "2024-01-15T10:30:00.000Z",
    "expiresAt": "2024-01-15T11:30:00.000Z"
  }
}
```

### Listar Logs

**Request:**

```
GET /security/logs?ip=192.168.1.100&threatType=brute_force&page=1&pageSize=20
Authorization: Bearer <token>
```

**Response:**

```json
[
  {
    "id": "uuid",
    "ip": "192.168.1.100",
    "threatType": "brute_force",
    "severity": "high",
    "blocked": true,
    "timestamp": "2024-01-15T10:30:00.000Z",
    "details": { "userAgent": "bot", "endpoint": "/auth/login" }
  }
]
```

---

## Headers Obrigatórios

- `Authorization: Bearer <token>`
- `Content-Type: application/json`

---

## Regras de Negócio

- Apenas admins podem acessar/alterar regras, bloqueios, analytics e logs.
- Logs e analytics suportam filtros avançados.
- Notificações podem ser enviadas por email/webhook.

---

## Erros Comuns

- `400` - Dados inválidos
- `401` - Não autenticado
- `403` - Ação não permitida
- `404` - Recurso não encontrado

---

Se precisar de exemplos de integração, solicite!
