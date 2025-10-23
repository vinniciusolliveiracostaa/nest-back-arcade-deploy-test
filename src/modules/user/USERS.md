# Módulo de Usuários (`users`)

## Visão Geral

O módulo de usuários gerencia perfis, busca, atualização de dados, upload/remover imagens de perfil/banner, alteração de senha e exclusão de conta. Todas as operações são protegidas por autenticação JWT.

---

## Endpoints

| Método | Rota                            | Descrição                            | Auth? |
| ------ | ------------------------------- | ------------------------------------ | ----- |
| GET    | `/users/me`                     | Buscar perfil do usuário autenticado | Sim   |
| GET    | `/users/search`                 | Buscar usuários por nome/filtros     | Sim   |
| GET    | `/users`                        | Listar todos os usuários             | Sim   |
| GET    | `/users/:id`                    | Buscar usuário por ID                | Sim   |
| GET    | `/users/:id/profile`            | Buscar perfil específico             | Sim   |
| GET    | `/users/:id/profile-with-files` | Perfil com arquivos (imagem/banner)  | Sim   |
| PUT    | `/users/:id`                    | Atualizar dados do perfil            | Sim   |
| POST   | `/users/:id/profile`            | Upload de imagem de perfil           | Sim   |
| POST   | `/users/:id/banner`             | Upload de imagem de banner           | Sim   |
| DELETE | `/users/:id/profile`            | Remover imagem de perfil             | Sim   |
| DELETE | `/users/:id/banner`             | Remover imagem de banner             | Sim   |
| POST   | `/users/change-password`        | Alterar senha                        | Sim   |
| DELETE | `/users/delete-account`         | Deletar conta                        | Sim   |

---

## Exemplos de Request e Response

### Buscar Meu Perfil

**Request:**

```
GET /users/me
Authorization: Bearer <token>
```

**Response:**

```json
{
  "id": "uuid",
  "name": "Nome",
  "email": "usuario@email.com",
  "profileImage": "https://...",
  "profileBannerImage": "https://...",
  "description": "Minha descrição",
  "tokens": 1500,
  "createdAt": "2025-06-02T01:10:18.908Z",
  "_count": { "posts": 25, "following": 150, "followers": 300 }
}
```

### Buscar Usuários (Busca Avançada)

**Request:**

```
GET /users/search?q=joao&page=1&pageSize=10&sortBy=relevance
Authorization: Bearer <token>
```

**Response:**

```json
{
  "users": [
    {
      "id": "uuid",
      "name": "João Silva",
      "email": "joao@email.com",
      "profileImage": "https://...",
      "description": "Desenvolvedor Frontend",
      "joinedAt": "2025-01-15T10:30:00.000Z",
      "isFollowed": false,
      "mutualFollowersCount": 5,
      "relevanceScore": 85
    }
  ],
  "pagination": { "total": 25, "page": 1, "pageSize": 10, "totalPages": 3 },
  "searchMetadata": { "query": "joão", "executionTime": 45 }
}
```

### Atualizar Perfil

**Request:**

```
PUT /users/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Novo Nome",
  "email": "novo@email.com",
  "phoneNumber": "+5511888888888",
  "description": "Nova descrição"
}
```

**Response:**

```json
{
  "message": "Perfil atualizado com sucesso",
  "user": {
    "id": "uuid",
    "name": "Novo Nome",
    "email": "novo@email.com",
    "description": "Nova descrição"
  }
}
```

### Upload de Imagem de Perfil

**Request (multipart/form-data):**

```
POST /users/:id/profile
Authorization: Bearer <token>
Content-Type: multipart/form-data

profileImage: [arquivo]
```

**Response:**

```json
{
  "message": "Perfil atualizado com sucesso",
  "user": {
    "id": "uuid",
    "name": "Novo Nome",
    "description": "Nova descrição",
    "profileImage": "nova-url-da-imagem"
  }
}
```

### Alterar Senha

**Request:**

```
POST /users/change-password
Authorization: Bearer <token>
Content-Type: application/json

{
  "currentPassword": "senhaAtual123",
  "newPassword": "novaSenha123",
  "confirmNewPassword": "novaSenha123"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Senha alterada com sucesso."
}
```

### Deletar Conta

**Request:**

```
DELETE /users/delete-account
Authorization: Bearer <token>
Content-Type: application/json

{
  "password": "senhaAtual123",
  "reason": "Não uso mais a plataforma"
}
```

**Response:**

```json
{
  "message": "Conta deletada com sucesso"
}
```

---

## Headers Obrigatórios

- `Authorization: Bearer <token>`
- `Content-Type: application/json` ou `multipart/form-data` (upload)

---

## Regras de Negócio

- Só é possível editar/deletar o próprio perfil.
- Uploads de imagem devem ser via `multipart/form-data`.
- Busca avançada suporta filtros, paginação e ordenação.
- Exclusão de conta exige confirmação de senha.

---

## Erros Comuns

- `400` - Dados inválidos
- `401` - Não autenticado
- `403` - Acesso negado
- `404` - Usuário não encontrado
- `409` - E-mail já cadastrado

---

Se precisar de exemplos de integração mobile, solicite!
