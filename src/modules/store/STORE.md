# Módulo de Loja (`store`)

## Visão Geral

O módulo de loja permite listar itens, comprar, gerenciar inventário, criar/editar/deletar itens (admin) e consultar analytics. Todas as operações são protegidas por autenticação JWT.

---

## Endpoints

| Método | Rota                        | Descrição                              | Auth? |
|--------|-----------------------------|----------------------------------------|-------|
| GET    | `/store/items`              | Listar itens da loja                   | Sim   |
| GET    | `/store/inventory`          | Inventário do usuário                  | Sim   |
| POST   | `/store/purchase`           | Comprar item                           | Sim   |
| GET    | `/store/:id`                | Buscar item específico                 | Sim   |
| POST   | `/store`                    | Criar novo item (admin)                | Sim   |
| PUT    | `/store/:id`                | Atualizar item (admin)                 | Sim   |
| DELETE | `/store/:id`                | Deletar item (admin)                   | Sim   |
| GET    | `/store/analytics/overview` | Analytics gerais da loja (admin)       | Sim   |
| GET    | `/store/analytics/items`    | Analytics detalhadas por item (admin)  | Sim   |
| GET    | `/store/analytics/revenue`  | Analytics de receita (admin)           | Sim   |

---

## Exemplos de Request e Response

### Listar Itens
**Request:**
```
GET /store/items?page=1&pageSize=10&type=moldura
Authorization: Bearer <token>
```
**Response:**
```json
[
  {
    "id": "uuid",
    "name": "Moldura Dourada",
    "type": "moldura",
    "imageUrl": "url-da-imagem",
    "price": 100,
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]
```

### Comprar Item
**Request:**
```
POST /store/purchase
Authorization: Bearer <token>
Content-Type: application/json

{
  "itemId": "uuid"
}
```
**Response:**
```json
{
  "message": "Item comprado com sucesso",
  "purchase": {
    "id": "uuid",
    "itemId": "uuid",
    "userId": "uuid",
    "price": 100,
    "purchasedAt": "2024-01-15T10:30:00.000Z"
  },
  "newBalance": 900
}
```

---

## Headers Obrigatórios
- `Authorization: Bearer <token>`
- `Content-Type: application/json`

---

## Regras de Negócio
- Apenas admins podem criar/editar/deletar itens.
- Compras descontam tokens do usuário.
- Analytics só disponível para admins.

---

## Erros Comuns
- `400` - Dados inválidos
- `401` - Não autenticado
- `403` - Ação não permitida
- `404` - Item não encontrado
- `409` - Saldo insuficiente

---

Se precisar de exemplos de integração mobile, solicite! 