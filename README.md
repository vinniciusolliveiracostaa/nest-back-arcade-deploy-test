# 🎮 API Arcade Lunar

Uma API completa para rede social gamificada construída com NestJS, Prisma e PostgreSQL.
.
<!--
TODO: MELHORAR DOCUMENTAÇÃO - Adicionar badges de status (build, coverage, version)
TODO: IMPLEMENTAR SWAGGER - Documentação automática da API com OpenAPI
TODO: CRIAR DIAGRAMS - Diagramas de arquitetura e fluxo de dados
TODO: ADICIONAR EXEMPLOS - Mais exemplos de uso da API
TODO: IMPLEMENTAR POSTMAN - Collection do Postman para testes
TODO: CRIAR CHANGELOG - Histórico de mudanças e releases
TODO: ADICIONAR CONTRIBUIÇÃO - Guia para contribuidores
TODO: IMPLEMENTAR DOCKER GUIDE - Guia completo de Docker/desenvolvimento
-->

## 📋 Índice

- [🚀 Instalação](#-instalação)
- [🔧 Configuração](#-configuração)
- [🏠 Endpoints Gerais](#-endpoints-gerais)
- [🔐 Autenticação](#-autenticação)
- [👤 Usuários](#-usuários)
- [📝 Posts](#-posts)
- [🏘️ Comunidades](#️-comunidades)
- [💬 Chats em Grupo](#-chats-em-grupo)
- [👥 Seguir/Seguidores](#-seguirseguidores)
- [🔔 Notificações](#-notificações)
- [🛒 Loja](#-loja)
- [🪙 Tokens](#-tokens)
- [🔍 Busca](#-busca)
- [📧 Email](#-email)
- [☁️ Recursos](#️-recursos)

## 🚀 Instalação

```bash
# Instalar dependências
npm install

# Configurar banco de dados
npx prisma generate
npx prisma db push

# Executar aplicação
npm run start:dev
```

## 🔧 Configuração

Configure as seguintes variáveis de ambiente:

```env
DATABASE_URL="postgresql://..."
JWT_SECRET="seu-jwt-secret"
CLOUDINARY_CLOUD_NAME="seu-cloudinary-name"
CLOUDINARY_API_KEY="sua-api-key"
CLOUDINARY_API_SECRET="seu-api-secret"
```

---

## 🏠 Endpoints Gerais

### GET `/`
**Descrição:** Mensagem de boas-vindas da API

**Response:**
```json
"Hello World!"
```

### GET `/health`
**Descrição:** Health check da aplicação

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

---

## 🔐 Autenticação

### POST `/auth/login` 🌐
**Descrição:** Login do usuário

**Request:**
```json
{
  "email": "usuario@email.com",
  "password": "senha123"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "name": "Nome do Usuário",
    "email": "usuario@email.com",
    "profileImage": "url-da-imagem",
    "isEmailConfirmed": true
  }
}
```

### POST `/auth/register`
**Descrição:** Registro de novo usuário

**Request:**
```json
{
  "name": "Nome do Usuário",
  "email": "usuario@email.com",
  "password": "senha123",
  "confirmPassword": "senha123",
  "phoneNumber": "+5511999999999",
  "description": "Descrição do usuário"
}
```

**Response:**
```json
{
  "message": "Usuário criado com sucesso. Verifique seu email.",
  "user": {
    "id": "uuid",
    "name": "Nome do Usuário",
    "email": "usuario@email.com"
  }
}
```

### POST `/auth/verify-email`
**Descrição:** Verificação de email

**Request:**
```json
{
  "email": "usuario@email.com",
  "verificationCode": "123456"
}
```

**Response:**
```json
{
  "message": "Email verificado com sucesso",
  "user": {
    "id": "uuid",
    "isEmailConfirmed": true
  }
}
```

### GET `/auth/user/:id`
**Descrição:** Buscar usuário por ID

**Response:**
```json
{
  "id": "uuid",
  "name": "Nome do Usuário",
  "email": "usuario@email.com",
  "profileImage": "url-da-imagem",
  "profileBannerImage": "url-do-banner",
  "description": "Descrição do usuário",
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

---

## 👤 Usuários

### POST `/user/register`
**Descrição:** Criar novo usuário (similar ao auth/register)

### GET `/user/all`
**Descrição:** Listar todos os usuários

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "Nome do Usuário",
    "email": "usuario@email.com",
    "profileImage": "url-da-imagem",
    "description": "Descrição do usuário",
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]
```

### GET `/user/get/first/:id`
**Descrição:** Buscar usuário específico

**Response:**
```json
{
  "id": "uuid",
  "name": "Nome do Usuário",
  "email": "usuario@email.com",
  "profileImage": "url-da-imagem",
  "profileBannerImage": "url-do-banner",
  "description": "Descrição do usuário",
  "phoneNumber": "+5511999999999",
  "isEmailConfirmed": true,
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

### PUT `/user/put/user-profile/:id` 🔒
**Descrição:** Atualizar perfil do usuário (com upload de imagens)

**Request (multipart/form-data):**
```
name: "Novo Nome"
description: "Nova descrição"
phoneNumber: "+5511888888888"
profileImage: [arquivo]
profileBannerImage: [arquivo]
```

**Response:**
```json
{
  "message": "Perfil atualizado com sucesso",
  "user": {
    "id": "uuid",
    "name": "Novo Nome",
    "description": "Nova descrição",
    "profileImage": "nova-url-da-imagem",
    "profileBannerImage": "nova-url-do-banner"
  }
}
```

### DELETE `/user/:id`
**Descrição:** Deletar usuário

**Response:**
```json
{
  "message": "Usuário deletado com sucesso"
}
```

---

## 📝 Posts

### GET `/posts/feed/personalized` 🔒
**Descrição:** Feed personalizado do usuário

**Query Parameters:**
- `page` (opcional): Número da página (padrão: 1)
- `pageSize` (opcional): Itens por página (padrão: 10)

**Response:**
```json
{
  "posts": [
    {
      "id": "uuid",
      "title": "Título do Post",
      "body": "Conteúdo do post",
      "image": "url-da-imagem",
      "postType": "text",
      "textColor": "#000000",
      "textAlign": "left",
      "isItalic": false,
      "author": {
        "id": "uuid",
        "name": "Nome do Autor",
        "profileImage": "url-da-imagem"
      },
      "community": {
        "id": "uuid",
        "name": "Nome da Comunidade"
      },
      "likesCount": 10,
      "commentsCount": 5,
      "createdAt": "2024-01-15T10:30:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 10,
    "total": 50
  }
}
```

### GET `/posts/feed/global`
**Descrição:** Feed global (todos os posts públicos)

**Query Parameters:** Mesmos da rota personalizada

### GET `/posts/feed/user/:id` 🔒
**Descrição:** Feed de usuário específico

**Response:** Similar ao feed personalizado

### POST `/posts/create` 🔒
**Descrição:** Criar novo post (com upload de arquivos)

**Request (multipart/form-data):**
```
title: "Título do Post"
body: "Conteúdo do post"
postType: "text"
communityId: "uuid" (opcional)
textColor: "#000000" (opcional)
textAlign: "center" (opcional)
isItalic: true (opcional)
files: [arquivos] (opcional)
```

**Response:**
```json
{
  "id": "uuid",
  "title": "Título do Post",
  "body": "Conteúdo do post",
  "image": "url-da-imagem",
  "postType": "text",
  "authorId": "uuid",
  "communityId": "uuid",
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

### GET `/posts/all` 🔒
**Descrição:** Listar todos os posts

### GET `/posts/:id` 🔒
**Descrição:** Buscar post específico

### PATCH `/posts/:id` 🔒
**Descrição:** Atualizar post

**Request:**
```json
{
  "title": "Novo Título",
  "body": "Novo conteúdo",
  "textColor": "#FF0000"
}
```

### DELETE `/posts/delete/:id` 🔒
**Descrição:** Deletar post

**Response:**
```json
{
  "message": "Post deletado com sucesso"
}
```

### POST `/posts/:id/like` 🔒
**Descrição:** Curtir post

**Response:**
```json
{
  "message": "Post curtido",
  "likesCount": 11
}
```

### DELETE `/posts/:id/like` 🔒
**Descrição:** Descurtir post

**Response:**
```json
{
  "message": "Curtida removida",
  "likesCount": 10
}
```

### GET `/posts/:id/likes` 🔒
**Descrição:** Listar curtidas do post

**Response:**
```json
{
  "likes": [
    {
      "id": "uuid",
      "user": {
        "id": "uuid",
        "name": "Nome do Usuário",
        "profileImage": "url-da-imagem"
      },
      "createdAt": "2024-01-15T10:30:00.000Z"
    }
  ],
  "count": 10
}
```

### GET `/posts/:id/share` 🔒
**Descrição:** Obter link compartilhável

**Response:**
```json
{
  "shareUrl": "https://arcade-lunar.com/posts/uuid",
  "title": "Título do Post",
  "description": "Conteúdo do post..."
}
```

### POST `/posts/:id/comment` 🔒
**Descrição:** Comentar em post

**Request:**
```json
{
  "content": "Conteúdo do comentário"
}
```

**Response:**
```json
{
  "id": "uuid",
  "content": "Conteúdo do comentário",
  "author": {
    "id": "uuid",
    "name": "Nome do Autor",
    "profileImage": "url-da-imagem"
  },
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

### GET `/posts/:id/comments` 🔒
**Descrição:** Listar comentários do post

**Response:**
```json
[
  {
    "id": "uuid",
    "content": "Conteúdo do comentário",
    "author": {
      "id": "uuid",
      "name": "Nome do Autor",
      "profileImage": "url-da-imagem"
    },
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]
```

### DELETE `/posts/comments/:id` 🔒
**Descrição:** Deletar comentário

**Response:**
```json
{
  "message": "Comentário deletado com sucesso"
}
```

---

## 🏘️ Comunidades

### POST `/community/create` 🔒
**Descrição:** Criar nova comunidade (com upload de imagem)

**Request (multipart/form-data):**
```
name: "Nome da Comunidade"
description: "Descrição da comunidade"
category: "gaming"
isPublic: true
image: [arquivo]
```

**Response:**
```json
{
  "id": "uuid",
  "name": "Nome da Comunidade",
  "description": "Descrição da comunidade",
  "category": "gaming",
  "isPublic": true,
  "imageUrl": "url-da-imagem",
  "ownerId": "uuid",
  "membersCount": 1,
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

### GET `/community/all` 🔒
**Descrição:** Listar todas as comunidades

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "Nome da Comunidade",
    "description": "Descrição da comunidade",
    "category": "gaming",
    "isPublic": true,
    "imageUrl": "url-da-imagem",
    "membersCount": 150,
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]
```

### GET `/community/:id` 🔒
**Descrição:** Buscar comunidade específica

### PATCH `/community/:id` 🔒 👑
**Descrição:** Atualizar comunidade (Admin/Moderador)

**Request (multipart/form-data):**
```
name: "Novo Nome"
description: "Nova descrição"
image: [arquivo]
```

### DELETE `/community/delete/:id` 🔒 👑
**Descrição:** Deletar comunidade (Admin apenas)

### POST `/community/:id/join` 🔒
**Descrição:** Entrar na comunidade

**Response:**
```json
{
  "message": "Você entrou na comunidade",
  "membership": {
    "userId": "uuid",
    "communityId": "uuid",
    "role": "MEMBER",
    "joinedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### DELETE `/community/:id/leave` 🔒
**Descrição:** Sair da comunidade

### GET `/community/:id/members` 🔒
**Descrição:** Listar membros da comunidade

**Response:**
```json
[
  {
    "user": {
      "id": "uuid",
      "name": "Nome do Usuário",
      "profileImage": "url-da-imagem"
    },
    "role": "ADMIN",
    "joinedAt": "2024-01-15T10:30:00.000Z"
  }
]
```

### PATCH `/community/:id/member-role` 🔒 👑
**Descrição:** Atualizar role de membro (Admin apenas)

**Request:**
```json
{
  "userId": "uuid",
  "newRole": "MODERATOR"
}
```

### POST `/community/request-to-join` 🔒
**Descrição:** Solicitar entrada na comunidade

**Request:**
```json
{
  "communityId": "uuid",
  "message": "Gostaria de participar da comunidade"
}
```

### POST `/community/join-requests/:requestId/handle` 🔒
**Descrição:** Aprovar/rejeitar solicitação de entrada

**Request:**
```json
{
  "approve": true
}
```

### GET `/community/:id/join-requests/pending` 🔒
**Descrição:** Listar solicitações pendentes

### GET `/community/user/communities` 🔒
**Descrição:** Comunidades do usuário logado

---

## 💬 Chats em Grupo

### POST `/group-chats/simple` 🔒
**Descrição:** Criar chat simples (com upload de imagem)

**Request (multipart/form-data):**
```
name: "Nome do Chat"
description: "Descrição do chat"
isPublic: true
invitedUserIds: ["uuid1", "uuid2"]
image: [arquivo]
```

### POST `/group-chats/community` 🔒
**Descrição:** Criar chat de comunidade

### GET `/group-chats/community/:communityId` 🔒
**Descrição:** Listar chats da comunidade

### GET `/group-chats/:id` 🔒
**Descrição:** Buscar chat específico

### PATCH `/group-chats/:id` 🔒
**Descrição:** Atualizar chat

### GET `/group-chats/:id/messages` 🔒
**Descrição:** Listar mensagens do chat

**Response:**
```json
[
  {
    "id": "uuid",
    "content": "Conteúdo da mensagem",
    "author": {
      "id": "uuid",
      "name": "Nome do Autor",
      "profileImage": "url-da-imagem"
    },
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]
```

### GET `/group-chats/:id/members` 🔒
**Descrição:** Listar membros do chat

### POST `/group-chats/:id/members` 🔒
**Descrição:** Adicionar membro ao chat

**Request:**
```json
{
  "userId": "uuid"
}
```

### DELETE `/group-chats/:id/members/:userId` 🔒
**Descrição:** Remover membro do chat

### PATCH `/group-chats/:id/members/:userId/role` 🔒
**Descrição:** Atualizar role do membro

**Request:**
```json
{
  "role": "MODERATOR"
}
```

### POST `/group-chats/:id/join` 🔒
**Descrição:** Entrar no chat

### DELETE `/group-chats/:id/leave` 🔒
**Descrição:** Sair do chat

### DELETE `/group-chats/delete/:id` 🔒
**Descrição:** Deletar chat

### POST `/group-chats/request-to-join` 🔒
**Descrição:** Solicitar entrada no chat

### POST `/group-chats/join-requests/:requestId/handle` 🔒
**Descrição:** Aprovar/rejeitar solicitação

### GET `/group-chats/:id/join-requests/pending` 🔒
**Descrição:** Listar solicitações pendentes

---

## 👥 Seguir/Seguidores

### POST `/follow/:userId/:followedUserId` 🌐
**Descrição:** Seguir usuário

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

### DELETE `/follow/unfollow/:userId/:followedUserId` 🌐
**Descrição:** Deixar de seguir usuário

### GET `/follow/followers/:userId` 🌐
**Descrição:** Listar seguidores do usuário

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

### GET `/follow/following/:userId` 🌐
**Descrição:** Listar usuários que o usuário segue

### GET `/follow/mutual-followers/:userId` 🌐
**Descrição:** Listar seguidores mútuos

---

## 🔔 Notificações

### GET `/notifications/:targetId` 🔒
**Descrição:** Listar notificações do usuário

**Response:**
```json
[
  {
    "id": "uuid",
    "type": "LIKE",
    "message": "João curtiu seu post",
    "isRead": false,
    "data": {
      "postId": "uuid",
      "userId": "uuid"
    },
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]
```

### POST `/notifications/:id/read` 🔒
**Descrição:** Marcar notificação como lida

### POST `/notifications/:targetId/read-all` 🔒
**Descrição:** Marcar todas as notificações como lidas

### DELETE `/notifications/:id` 🔒
**Descrição:** Deletar notificação

---

## 🛒 Loja

### GET `/store` 🔒
**Descrição:** Listar itens da loja

**Query Parameters:**
- `type` (opcional): Filtrar por tipo ("moldura" ou "emoji")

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

### GET `/store/:id` 🔒
**Descrição:** Buscar item específico

### POST `/store` 🔒
**Descrição:** Criar novo item

**Request:**
```json
{
  "name": "Moldura Dourada",
  "type": "moldura",
  "imageUrl": "url-da-imagem",
  "price": 100
}
```

### PUT `/store/:id` 🔒
**Descrição:** Atualizar item

### DELETE `/store/:id` 🔒
**Descrição:** Deletar item

### POST `/store/:id/purchase` 🔒
**Descrição:** Comprar item

**Response:**
```json
{
  "message": "Item comprado com sucesso",
  "purchase": {
    "itemId": "uuid",
    "userId": "uuid",
    "price": 100,
    "purchasedAt": "2024-01-15T10:30:00.000Z"
  },
  "remainingTokens": 400
}
```

### GET `/store/user/inventory` 🔒
**Descrição:** Inventário do usuário

**Response:**
```json
[
  {
    "item": {
      "id": "uuid",
      "name": "Moldura Dourada",
      "type": "moldura",
      "imageUrl": "url-da-imagem"
    },
    "purchasedAt": "2024-01-15T10:30:00.000Z"
  }
]
```

---

## 🪙 Tokens

### POST `/tokens/buy` 🔒
**Descrição:** Comprar tokens

**Request:**
```json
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

### POST `/tokens/spend` 🔒
**Descrição:** Gastar tokens

**Request:**
```json
{
  "itemPrice": 100
}
```

### GET `/tokens/balance` 🔒
**Descrição:** Consultar saldo de tokens

**Response:**
```json
{
  "balance": 1400,
  "userId": "uuid"
}
```

### GET `/tokens/transactions` 🔒
**Descrição:** Histórico de transações

**Response:**
```json
[
  {
    "id": "uuid",
    "amount": 1000,
    "type": "PURCHASE",
    "description": "Compra de tokens",
    "createdAt": "2024-01-15T10:30:00.000Z"
  },
  {
    "id": "uuid",
    "amount": -100,
    "type": "SPEND",
    "description": "Compra de moldura",
    "createdAt": "2024-01-15T10:35:00.000Z"
  }
]
```

---

## 🔍 Busca

### GET `/search-general` 🌐
**Descrição:** Busca geral na plataforma

**Query Parameters:**
- `q`: Termo de busca

**Response:**
```json
{
  "users": [
    {
      "id": "uuid",
      "name": "Nome do Usuário",
      "profileImage": "url-da-imagem"
    }
  ],
  "posts": [
    {
      "id": "uuid",
      "title": "Título do Post",
      "body": "Conteúdo...",
      "author": {
        "name": "Nome do Autor"
      }
    }
  ],
  "communities": [
    {
      "id": "uuid",
      "name": "Nome da Comunidade",
      "description": "Descrição...",
      "membersCount": 150
    }
  ]
}
```

---

## 📧 Email

### GET `/mailer` 🌐
**Descrição:** Enviar email de teste

**Response:**
```json
{
  "message": "Email enviado com sucesso"
}
```

---

## ☁️ Recursos

### GET `/r2/emojis` 🌐
**Descrição:** Listar emojis disponíveis

**Response:**
```json
[
  {
    "name": "smile",
    "url": "https://r2.arcade-lunar.com/emojis/smile.png",
    "category": "faces"
  },
  {
    "name": "heart",
    "url": "https://r2.arcade-lunar.com/emojis/heart.png",
    "category": "symbols"
  }
]
```

---

## 🔐 Autenticação e Autorização

### Legendas:
- 🌐 **Público**: Não requer autenticação
- 🔒 **Protegido**: Requer JWT token no header `Authorization: Bearer <token>`
- 👑 **Admin/Moderador**: Requer permissões especiais

### Headers Obrigatórios para Rotas Protegidas:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json
```

### Headers para Upload de Arquivos:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: multipart/form-data
```

---

## 📊 Códigos de Status HTTP

- `200` - Sucesso
- `201` - Criado com sucesso
- `400` - Dados inválidos
- `401` - Não autorizado
- `403` - Acesso negado
- `404` - Não encontrado
- `500` - Erro interno do servidor

---

## 🚀 Tecnologias Utilizadas

- **NestJS** - Framework Node.js
- **Prisma** - ORM
- **PostgreSQL** - Banco de dados
- **JWT** - Autenticação
- **Cloudinary** - Upload de imagens
- **Multer** - Upload de arquivos
- **Class Validator** - Validação de dados

---

## 📝 Notas Importantes

1. Todos os IDs são UUIDs
2. Timestamps estão em formato ISO 8601
3. Upload de arquivos suporta imagens (JPG, PNG, GIF)
4. Paginação padrão: 10 itens por página
5. Tokens são números inteiros
6. Senhas devem ter pelo menos 6 caracteres com letras e números

---

## 🤝 Contribuição

Para contribuir com o projeto:

1. Fork o repositório
2. Crie uma branch para sua feature
3. Commit suas mudanças
4. Push para a branch
5. Abra um Pull Request

---

## 📄 Licença

Este projeto está sob a licença MIT.
