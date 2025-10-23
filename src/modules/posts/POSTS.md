# Módulo de Posts (`posts`)

## Visão Geral

O módulo de posts gerencia a criação, visualização, edição, exclusão, curtidas e comentários em posts, além de feeds personalizados, globais e por comunidade. Todos os endpoints são protegidos por autenticação JWT.

---

## Endpoints

| Método | Rota                                 | Descrição                           | Auth? |
| ------ | ------------------------------------ | ----------------------------------- | ----- |
| GET    | `/posts/feed/personalized`           | Feed personalizado do usuário       | Sim   |
| GET    | `/posts/feed/global`                 | Feed global                         | Sim   |
| GET    | `/posts/feed/community/:communityId` | Feed de uma comunidade específica   | Sim   |
| POST   | `/posts/create`                      | Criar novo post (com ou sem imagem) | Sim   |
| GET    | `/posts/my-posts`                    | Listar meus posts                   | Sim   |
| PATCH  | `/posts/my-posts/:id`                | Editar meu post                     | Sim   |
| DELETE | `/posts/my-posts/:id`                | Deletar meu post                    | Sim   |
| GET    | `/posts/user/:userId`                | Listar posts de outro usuário       | Sim   |
| GET    | `/posts/all`                         | Listar todos os posts               | Sim   |
| GET    | `/posts/:id`                         | Ver post específico                 | Sim   |
| DELETE | `/posts/delete/:id`                  | Deletar post (seguro)               | Sim   |
| GET    | `/posts/:id/share`                   | Obter link compartilhável           | Sim   |
| POST   | `/posts/:id/like`                    | Curtir post                         | Sim   |
| DELETE | `/posts/:id/like`                    | Descurtir post                      | Sim   |
| GET    | `/posts/:id/likes`                   | Listar curtidas do post             | Sim   |
| POST   | `/posts/:id/comments`                | Comentar em post                    | Sim   |
| GET    | `/posts/:id/comments`                | Listar comentários do post          | Sim   |
| DELETE | `/posts/comments/:id`                | Deletar comentário                  | Sim   |

---

## Exemplos de Request e Response

### Criar Post

**Request (multipart/form-data):**

```
POST /posts/create
Authorization: Bearer <token>
Content-Type: multipart/form-data
{
  "title": "Título do Post"
  "body": "Conteúdo do post"
  "communityId": "uuid" (opcional)
  "image": [arquivo] (opcional)
}
```

**Response:**

```json
{
  "id": "uuid",
  "title": "Título do Post",
  "body": "Conteúdo do post",
  "image": "url-da-imagem",
  "postType": "text",
  "createdAt": "2024-01-15T10:30:00.000Z",
  "user": { "id": "uuid", "name": "Nome do Autor" },
  "community": { "id": "uuid", "name": "Nome da Comunidade" },
  "likeCount": 0,
  "commentCount": 0
}
```

### Curtir Post

**Request:**

```
POST /posts/:id/like
Authorization: Bearer <token>
```

**Response:**

```json
{
  "id": "uuid",
  "userId": "uuid",
  "postId": "uuid",
  "likesCount": 15,
  "message": "Post curtido com sucesso"
}
```

### Comentar em Post

**Request:**

```
POST /posts/:id/comments
Authorization: Bearer <token>
Content-Type: application/json

{
  "content": "Comentário legal!"
}
```

**Response:**

```json
{
  "id": "uuid",
  "content": "Comentário legal!",
  "userId": "uuid",
  "postId": "uuid",
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

---

## Headers Obrigatórios

- `Authorization: Bearer <token>`
- `Content-Type: application/json` ou `multipart/form-data` (upload)

---

## Regras de Negócio

- Só é possível editar/deletar posts do próprio usuário.
- Upload de imagem deve ser via `multipart/form-data`.
- Feeds suportam paginação.
- Comentários e curtidas são protegidos por autenticação.

---

## Erros Comuns

- `400` - Dados inválidos
- `401` - Não autenticado
- `403` - Acesso negado
- `404` - Post não encontrado

---

Se precisar de exemplos de integração mobile, solicite!
