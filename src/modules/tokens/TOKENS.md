# Módulo de Tokens (`tokens`)

## Visão Geral

O módulo de tokens permite comprar, gastar e consultar saldo/histórico de tokens do usuário. Todas as operações são protegidas por autenticação JWT.

---

## Endpoints

| Método | Rota                | Descrição                    | Auth? |
|--------|---------------------|------------------------------|-------|
| POST   | `/tokens/purchase`  | Comprar tokens               | Sim   |
| GET    | `/tokens/balance`   | Consultar saldo de tokens    | Sim   |
| POST   | `/tokens/spend`     | Gastar tokens                | Sim   |
| GET    | `/tokens/transactions` | Histórico de transações   | Sim   |

---

## Exemplos de Request e Response

### Comprar Tokens
**Request:**
```
POST /tokens/purchase
Authorization: Bearer <token>
Content-Type: application/json

{
  "amount": 1000
}
```
**Response:**
```json
{
  "message": "Tokens comprados com sucesso",
  "transaction": {
    "id": "uuid",
    "amount": 1000,
    "type": "PURCHASE",
    "createdAt": "2024-01-15T10:30:00.000Z"
  },
  "newBalance": 1500
}
```

### Consultar Saldo
**Request:**
```
GET /tokens/balance
Authorization: Bearer <token>
```
**Response:**
```json
{
  "balance": 1400,
  "userId": "uuid"
}
```

---

## Headers Obrigatórios
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

---

## Regras de Negócio
- Só é possível comprar/gastar tokens do próprio usuário.
- Gastos exigem saldo suficiente.
- Histórico suporta paginação.

---

## Erros Comuns
- `400` - Dados inválidos
- `401` - Não autenticado
- `403` - Ação não permitida
- `404` - Transação não encontrada
- `409` - Saldo insuficiente

---

Se precisar de exemplos de integração mobile, solicite! 