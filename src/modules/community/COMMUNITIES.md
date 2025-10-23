
# Módulo de Comunidades (`community`)

## Visão Geral

O módulo de comunidades permite a criação, gerenciamento e participação em comunidades temáticas dentro da plataforma. Ele oferece recursos como criação de comunidades públicas ou privadas, upload de imagem, controle de membros, papéis administrativos, solicitações de entrada e muito mais.

---

## Entidade Principal: `Community`

- **Campos principais:**
  - `id`: Identificador único (UUID)
  - `name`: Nome da comunidade (mín. 3, máx. 50 caracteres, único)
  - `description`: Descrição opcional
  - `category`: Categoria (ver lista abaixo)
  - `imageUrl`: URL da imagem da comunidade (opcional)
  - `isPublic`: Se a comunidade é pública (`true`) ou privada (`false`)
  - `createdByUserId`: ID do usuário criador
  - `membersCount`: Número de membros
  - `postsCount`: Número de posts
  - `createdAt` / `updatedAt`: Datas de criação/atualização

- **Métodos de domínio:**
  - `canBeEditedBy(userId, userRole)`: Verifica se o usuário pode editar
  - `canBeDeletedBy(userId, userRole)`: Verifica se o usuário pode deletar
  - `canManageMembers(userId, userRole)`: Verifica se pode gerenciar membros
  - `requiresApprovalToJoin()`: Se precisa de aprovação para entrar

---

## Categorias de Comunidade

As comunidades podem ser criadas nas seguintes categorias:

- `gaming` (Gaming 🎮)
- `technology` (Tecnologia 💻)
- `education` (Educação 📚)
- `entertainment` (Entretenimento 🎬)
- `sports` (Esportes ⚽)
- `music` (Música 🎵)
- `art` (Arte 🎨)
- `lifestyle` (Estilo de Vida ✨)
- `business` (Negócios 💼)
- `general` (Geral 🌐)

---

## DTO de Criação

Para criar uma comunidade, envie um objeto com os seguintes campos:

```json
{
  "name": "Nome da Comunidade",
  "description": "Descrição opcional",
  "category": "technology",
  "isPublic": true
}
```

- O campo `image` deve ser enviado via `multipart/form-data` (não JSON), como arquivo.

---

## Endpoints

Todos os endpoints estão protegidos por autenticação JWT.

| Método | Rota | Descrição |
|--------|------|-----------|
| POST   | `/communities` | Cria uma nova comunidade (com suporte a upload de imagem) |
| GET    | `/communities` | Lista todas as comunidades |
| GET    | `/communities/my-communities` | Lista comunidades do usuário autenticado |
| GET    | `/communities/:id` | Detalha uma comunidade específica |
| PATCH  | `/communities/:id` | Atualiza dados da comunidade |
| DELETE | `/communities/:id` | Deleta uma comunidade (apenas criador/admin) |
| POST   | `/communities/:id/join` | Entrar em uma comunidade pública |
| DELETE | `/communities/:id/leave` | Sair da comunidade |
| GET    | `/communities/:id/members` | Lista membros da comunidade (com paginação) |
| PATCH  | `/communities/:id/members/:memberId/role` | Atualiza o papel de um membro (admin/co-admin) |
| POST   | `/communities/:id/upload-image` | Faz upload/atualização da imagem da comunidade |
| DELETE | `/communities/:id/image` | Remove a imagem da comunidade |
| POST   | `/communities/request-to-join` | Solicita entrada em comunidade privada |
| POST   | `/communities/join-requests/:requestId/handle` | Aprova/rejeita solicitação de entrada (admin/moderador) |
| GET    | `/communities/:id/join-requests` | Lista solicitações pendentes de entrada (admin/moderador) |

---

## Exemplos de Request e Response

### Criar Comunidade

**Request (multipart/form-data):**

```
POST /communities
Authorization: Bearer <token>
Content-Type: multipart/form-data

name=Comunidade DevOps
category=technology
isPublic=true
image=<arquivo>
```

**Response:**
```json
{
  "id": "uuid",
  "name": "Comunidade DevOps",
  "description": null,
  "imageUrl": "https://...",
  "category": "technology",
  "isPublic": true,
  "createdByUserId": "user-uuid",
  "membersCount": 1,
  "postsCount": 0,
  "createdAt": "2024-06-30T12:00:00.000Z",
  "updatedAt": "2024-06-30T12:00:00.000Z"
}
```

---

### Listar Comunidades

**Request:**
```
GET /communities
Authorization: Bearer <token>
```

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "Comunidade DevOps",
    "description": null,
    "imageUrl": "https://...",
    "category": "technology",
    "isPublic": true,
    "createdByUserId": "user-uuid",
    "membersCount": 1,
    "postsCount": 0,
    "createdAt": "2024-06-30T12:00:00.000Z",
    "updatedAt": "2024-06-30T12:00:00.000Z"
  }
]
```

---

### Solicitar Entrada em Comunidade Privada

**Request:**
```
POST /communities/request-to-join
Authorization: Bearer <token>
Content-Type: application/json

{
  "communityId": "uuid",
  "message": "Gostaria de participar!"
}
```

**Response:**
```json
{
  "message": "Solicitação enviada com sucesso",
  "requestId": "request-uuid",
  "status": "PENDING"
}
```

---

### Aprovar Solicitação de Entrada

**Request:**
```
POST /communities/join-requests/<requestId>/handle
Authorization: Bearer <token>
Content-Type: application/json

{
  "approve": true
}
```

**Response:**
```json
{
  "message": "Solicitação aprovada com sucesso",
  "membership": {
    "userId": "user-uuid",
    "communityId": "uuid",
    "role": "MEMBER",
    "joinedAt": "2024-06-30T12:10:00.000Z"
  }
}
```

---

### Upload de Imagem da Comunidade

**Request (multipart/form-data):**
```
POST /communities/<id>/upload-image
Authorization: Bearer <token>
Content-Type: multipart/form-data

image=<arquivo>
```

**Response:**
```json
{
  "message": "Imagem da comunidade atualizada com sucesso",
  "community": {
    "id": "uuid",
    "name": "Comunidade DevOps",
    "imageUrl": "https://..."
  }
}
```

---

## Regras de Negócio

- **Criação:** Nome único, categoria obrigatória, imagem opcional.
- **Edição/Exclusão:** Apenas criador, admin ou co-admin podem editar. Apenas criador pode deletar.
- **Entrada:** Comunidades públicas aceitam entrada direta. Privadas exigem solicitação e aprovação.
- **Papéis:** Membros podem ser promovidos a admin/co-admin/moderador.
- **Imagens:** Apenas admin/moderador podem alterar/remover imagem.
- **Paginação:** Listagem de membros e solicitações suporta paginação.

---

## Observações

- O upload de imagem deve ser feito via `multipart/form-data`.
- O sistema de permissões é robusto, garantindo segurança e controle granular.
- Todas as operações retornam mensagens claras de sucesso ou erro.

---

Se precisar de exemplos de payloads, respostas ou detalhes de integração, solicite! 