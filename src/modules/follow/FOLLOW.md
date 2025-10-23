# Módulo de Seguidores (`follow`)

## Visão Geral

O módulo de seguidores permite seguir e deixar de seguir usuários, além de listar seguidores, seguidos, seguidores mútuos e verificar relação de follow. Todas as operações são protegidas por autenticação JWT.

---

## Endpoints

| Método | Rota                                       | Descrição                  | Auth? |
| ------ | ------------------------------------------ | -------------------------- | ----- |
| POST   | `/follow/:userId/follow/:followedUserId`   | Seguir usuário             | Sim   |
| DELETE | `/follow/:userId/unfollow/:followedUserId` | Deixar de seguir usuário   | Sim   |
| GET    | `/follow/:userId/followers`                | Listar seguidores          | Sim   |
| GET    | `/follow/:userId/following`                | Listar usuários seguidos   | Sim   |
| GET    | `/follow/:userId/mutual-followers`         | Listar seguidores mútuos   | Sim   |
| GET    | `/follow/is-following/:targetUserId`       | Verificar se está seguindo | Sim   |

---

## Exemplos de Request e Response

### Seguir Usuário

**Request:**

```
POST /follow/:userId/follow/:followedUserId
Authorization: Bearer <token>
```

**Response:**

```json
{
  "message": "Usuário seguido com sucesso",
  "follow": {
    "followerId": "uuid",
    "followedId": "uuid",
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### Listar Seguidores

**Request:**

```
GET /follow/:userId/followers?page=1&pageSize=20
Authorization: Bearer <token>
```

**Response:**

```json
[
  {
    "follower": {
      "id": "uuid",
      "name": "Nome do Seguidor",
      "profileImage": "url-da-imagem"
    },
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]
```

### Verificar se Está Seguindo

**Request:**

```
GET /follow/is-following/:targetUserId
Authorization: Bearer <token>
```

**Response:**

```json
{
  "isFollowing": true,
  "followedSince": "2024-01-15T10:30:00.000Z"
}
```

---

## Headers Obrigatórios

- `Authorization: Bearer <token>`

---

## Regras de Negócio

- Só é possível seguir/deixar de seguir em nome do próprio usuário.
- Não é permitido seguir a si mesmo.
- Listagens suportam paginação.

---

## Erros Comuns

- `400` - Operação inválida (ex: seguir a si mesmo)
- `401` - Não autenticado
- `403` - Ação não permitida
- `404` - Usuário não encontrado

---

Se precisar de exemplos de integração mobile, solicite!
