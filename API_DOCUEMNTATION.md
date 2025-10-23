# 📋 Documentação da API - Arcade Lunar

## 🎯 Status da Documentação
**✅ MAPEAMENTO COMPLETO**: 100% dos endpoints da API documentados  
**📊 Total de Endpoints**: 132 endpoints mapeados  
**🔄 Última Atualização**: Janeiro 2025

## 📚 Documentação Detalhada por Módulos

Para documentação detalhada de cada módulo com exemplos, regras de negócio e integração, consulte:

- **[📚 Índice de Módulos](API_MODULES_INDEX.md)** - Visão geral de todos os módulos
- **[🔐 Autenticação](src/modules/auth/AUTH.md)** - Login, registro, verificação de email
- **[👥 Usuários](src/modules/user/USERS.md)** - Perfis, busca, upload de imagens
- **[📝 Posts](src/modules/posts/POSTS.md)** - Feeds, CRUD, curtidas, comentários
- **[👥 Seguidores](src/modules/follow/FOLLOW.md)** - Follow/unfollow, listagens
- **[💬 Chat](src/modules/chat-messages/CHAT.md)** - Mensagens diretas e em grupo
- **[🏘️ Comunidades](src/modules/community/COMMUNITIES.md)** - CRUD, membros, upload
- **[🔔 Notificações](src/modules/notifications/NOTIFICATIONS.md)** - CRUD, ações em lote
- **[🛒 Loja](src/modules/store/STORE.md)** - Itens, compras, inventário, analytics
- **[🪙 Tokens](src/modules/tokens/TOKENS.md)** - Compra, gasto, saldo, transações
- **[🛡️ Segurança](src/modules/security/SECURITY.md)** - Dashboard, logs, analytics
- **[🌐 WebSocket](WEBSOCKET_REALTIME.md)** - Eventos realtime e integração
- **[🔧 Módulos Auxiliares](AUXILIARY_MODULES.md)** - Cloudinary, Shared, Prisma, etc.

---

## 🔐 Autenticação e Autorização

### Legendas:
- 🌐 **Público**: Não requer autenticação
- 🔒 **Protegido**: Requer JWT token no header `Authorization: Bearer <token>`
- 👑 **Admin/Moderador**: Requer permissões especiais
- 🛡️ **Seguro**: Validação adicional de propriedade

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

## 🆕 Novidades da Última Atualização

### ✅ Endpoints Adicionados:
1. **Mensagens Diretas**: `/messages/*` - Sistema completo de chat direto com upload de imagens
2. **Busca Avançada de Usuários**: `/users/search` - Busca com filtros, paginação e relevância
3. **Analytics da Loja**: `/store/analytics/*` - Dashboards e métricas completas
4. **Sistema de Segurança**: `/security/*` - 21+ endpoints para monitoramento e controle
5. **Notificações em Lote**: `/notifications/*/bulk-actions` - Ações em massa
6. **Sistema Completo**: Endpoints de health, metrics, version e status

### 🔄 Endpoints Atualizados:
- Todos os endpoints de paginação agora incluem metadados completos
- Sistema de filtros avançados em múltiplos endpoints
- Respostas padronizadas com informações de contexto
- Upload de imagens híbrido (local + cloud) implementado

### 📊 Estatísticas Finais:
- **Total de Controladores**: 12 controladores mapeados
- **Total de Endpoints**: 132 endpoints documentados
- **Cobertura**: 100% dos endpoints da aplicação
- **Tipos de Endpoints**: GET (45%), POST (30%), DELETE (15%), PATCH/PUT (10%)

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
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "id": "cmbee7rbw0000w10v0fl4u9lx"
}
```

### POST `/auth/register` 🌐
**Descrição:** Registro de novo usuário

**Request:**
```json
{
  "name": "Nome do Usuário",
  "email": "usuario@email.com",
  "password": "senha123",
  "confirmPassword": "senha123",
  "phoneNumber": "+5511999999999"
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

### POST `/auth/verify-email` 🌐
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

### POST `/auth/logout` 🔒
**Descrição:** Logout do usuário

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "success": true,
  "message": "Logout realizado com sucesso"
}
```

### POST `/auth/logout-all` 🔒
**Descrição:** Logout de todos os dispositivos

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "message": "Logout de todos os dispositivos realizado com sucesso"
}
```

### POST `/auth/refresh-token` 🌐
**Descrição:** Renovar access token

**Request:**
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### POST `/auth/forgot-password` 🌐
**Descrição:** Solicitar redefinição de senha

**Request:**
```json
{
  "email": "usuario@email.com"
}
```

**Response:**
```json
{
  "message": "Código de redefinição enviado para o email"
}
```

### POST `/auth/verify-reset-code` 🌐
**Descrição:** Verificar código de redefinição

**Request:**
```json
{
  "email": "usuario@email.com",
  "code": "123456"
}
```

**Response:**
```json
{
  "message": "Código verificado com sucesso"
}
```

### POST `/auth/reset-password` 🌐
**Descrição:** Redefinir senha

**Request:**
```json
{
  "email": "usuario@email.com",
  "code": "123456",
  "newPassword": "novaSenha123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Senha redefinida com sucesso."
}
```

---

## 👤 Usuários

**Nota:** Todos os endpoints de usuário incluem automaticamente contagens de posts, seguidores e seguindo no campo `_count`.

### GET `/users/me` 🔒
**Descrição:** Buscar meu próprio perfil (usuário autenticado)

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "id": "cmbee7rbw0000w10v0fl4u9lx",
  "name": "sHaru",
  "email": "usuario@email.com",
  "phoneNumber": "91992295858",
  "isEmailConfirmed": true,
  "profileImage": "https://exemplo.com/perfil.jpg",
  "profileBannerImage": "https://exemplo.com/banner.jpg",
  "description": "Minha descrição",
  "tokens": 1500,
  "createdAt": "2025-06-02T01:10:18.908Z",
  "_count": {
    "posts": 25,
    "following": 150,
    "followers": 300
  }
}
```

### GET `/users/search` 🔒
**Descrição:** Buscar usuários por nome (busca avançada)

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `q` (obrigatório): Nome do usuário para buscar (mínimo 2 caracteres)
- `page` (opcional): Número da página (padrão: 1)
- `pageSize` (opcional): Itens por página (padrão: 10, máximo: 50)
- `sortBy` (opcional): Ordenar por ("relevance", "name", "joinDate", "activity")
- `sortOrder` (opcional): Ordem ("asc", "desc")
- `hasProfileImage` (opcional): Filtrar por usuários com foto de perfil
- `location` (opcional): Filtrar por localização
- `joinedAfter` (opcional): Data mínima de cadastro (ISO string)
- `joinedBefore` (opcional): Data máxima de cadastro (ISO string)

**Response:**
```json
{
  "users": [
    {
      "id": "uuid",
      "name": "João Silva",
      "email": "joao@email.com",
      "profileImage": "https://exemplo.com/joao.jpg",
      "description": "Desenvolvedor Frontend",
      "joinedAt": "2025-01-15T10:30:00.000Z",
      "isFollowed": false,
      "mutualFollowersCount": 5,
      "relevanceScore": 85
    }
  ],
  "pagination": {
    "total": 25,
    "page": 1,
    "pageSize": 10,
    "totalPages": 3,
    "hasNext": true,
    "hasPrevious": false
  },
  "searchMetadata": {
    "query": "joão",
    "executionTime": 45,
    "suggestions": ["joão silva", "joão santos"],
    "filters": {}
  }
}
```

### GET `/users` 🔒
**Descrição:** Listar todos os usuários (com paginação e filtros)

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (opcional): Número da página
- `pageSize` (opcional): Itens por página
- `sortBy` (opcional): Ordenar por ("name", "email", "createdAt")
- `sortOrder` (opcional): Ordem ("asc", "desc")
- `search` (opcional): Termo de busca

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "Nome do Usuário",
    "email": "usuario@email.com",
    "createdAt": "2024-01-15T10:30:00.000Z",
    "_count": {
      "posts": 10,
      "followers": 25,
      "following": 30
    }
  }
]
```

### GET `/users/:id` 🔒
**Descrição:** Buscar usuário específico por ID

**Headers:**
```
Authorization: Bearer <access_token>
```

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
  "createdAt": "2024-01-15T10:30:00.000Z",
  "_count": {
    "posts": 42,
    "following": 200,
    "followers": 180
  }
}
```

### GET `/users/:id/profile` 🔒
**Descrição:** Buscar perfil específico do usuário

**Headers:**
```
Authorization: Bearer <access_token>
```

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
  "createdAt": "2024-01-15T10:30:00.000Z",
  "_count": {
    "posts": 42,
    "following": 200,
    "followers": 180
  }
}
```

### GET `/users/:id/profile-with-files` 🔒
**Descrição:** Buscar perfil com arquivos incluídos

**Headers:**
```
Authorization: Bearer <access_token>
```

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
  "createdAt": "2024-01-15T10:30:00.000Z",
  "files": {
    "profileImageFile": {
      "url": "url-da-imagem",
      "size": 1024000,
      "type": "image/jpeg"
    },
    "bannerImageFile": {
      "url": "url-do-banner",
      "size": 2048000,
      "type": "image/png"
    }
  },
  "_count": {
    "posts": 42,
    "following": 200,
    "followers": 180
  }
}
```

### PUT `/users/:id` 🔒
**Descrição:** Atualizar perfil do usuário (apenas dados JSON)

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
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

### POST `/users/:id/profile` 🔒
**Descrição:** Atualizar perfil com upload de imagem de perfil

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Request (multipart/form-data):**
```
name: "Novo Nome"
description: "Nova descrição"
phoneNumber: "+5511888888888"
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

### POST `/users/:id/banner` 🔒
**Descrição:** Upload de imagem de banner

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Request (multipart/form-data):**
```
profileBannerImage: [arquivo]
```

**Response:**
```json
{
  "message": "Banner atualizado com sucesso",
  "user": {
    "id": "uuid",
    "profileBannerImage": "nova-url-do-banner"
  }
}
```

### DELETE `/users/:id/profile` 🔒
**Descrição:** Remover imagem de perfil

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "Imagem de perfil removida com sucesso",
  "user": {
    "id": "uuid",
    "profileImage": null
  }
}
```

### DELETE `/users/:id/banner` 🔒
**Descrição:** Remover imagem de banner

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "Imagem de banner removida com sucesso",
  "user": {
    "id": "uuid",
    "profileBannerImage": null
  }
}
```

### POST `/users/change-password` 🔒
**Descrição:** Alterar senha do usuário logado

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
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

### DELETE `/users/delete-account` 🔒
**Descrição:** Deletar conta do usuário

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request:**
```json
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

## 📝 Posts

### 📱 **FEEDS (Visualização)**

#### GET `/posts/feed/personalized` 🔒
**Descrição:** Feed personalizado do usuário (posts de quem você segue + seus posts)

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (opcional): Número da página (padrão: 1)
- `pageSize` (opcional): Itens por página (padrão: 10)

**Response:**
```json
[
  {
    "id": "uuid",
    "title": "Título do Post",
    "body": "Conteúdo do post",
    "image": "url-da-imagem",
    "postType": "text",
    "textColor": "#000000",
    "textAlign": "left",
    "isItalic": false,
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z",
    "user": {
      "id": "uuid",
      "name": "Nome do Autor",
      "profileImage": "url-da-imagem"
    },
    "community": {
      "id": "uuid",
      "name": "Nome da Comunidade",
      "imageUrl": "url-da-imagem"
    },
    "comments": [
      {
        "id": "uuid",
        "content": "Ótimo post!",
        "createdAt": "2024-01-15T10:35:00.000Z",
        "user": {
          "id": "uuid",
          "name": "Nome do Comentarista",
          "profileImage": "url-da-imagem"
        }
      }
    ],
    "likeCount": 15,
    "commentCount": 8,
    "isLiked": true
  }
]
```

#### GET `/posts/feed/global` 🔒
**Descrição:** Feed global (todos os posts públicos)

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (opcional): Número da página (padrão: 1)
- `pageSize` (opcional): Itens por página (padrão: 10)

**Response:**
```json
[
  {
    "id": "uuid",
    "title": "Título do Post",
    "body": "Conteúdo do post",
    "image": "url-da-imagem",
    "postType": "text",
    "textColor": "#000000",
    "textAlign": "left",
    "isItalic": false,
    "createdAt": "2024-01-15T10:30:00.000Z",
    "user": {
      "id": "uuid",
      "name": "Nome do Autor",
      "profileImage": "url-da-imagem"
    },
    "community": {
      "id": "uuid",
      "name": "Nome da Comunidade",
      "imageUrl": "url-da-imagem"
    },
    "comments": [
      {
        "id": "uuid",
        "content": "Comentário interessante",
        "createdAt": "2024-01-15T10:35:00.000Z",
        "user": {
          "id": "uuid",
          "name": "Nome do Comentarista",
          "profileImage": "url-da-imagem"
        }
      }
    ],
    "likeCount": 25,
    "commentCount": 12
  }
]
```

#### GET `/posts/feed/community/:communityId` 🔒
**Descrição:** Feed de uma comunidade específica

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (opcional): Número da página (padrão: 1)
- `pageSize` (opcional): Itens por página (padrão: 10)

**Response:**
```json
[
  {
    "id": "uuid",
    "title": "Post da Comunidade",
    "body": "Conteúdo do post da comunidade",
    "image": "url-da-imagem",
    "postType": "image",
    "textColor": "#FF0000",
    "textAlign": "center",
    "isItalic": true,
    "createdAt": "2024-01-15T10:30:00.000Z",
    "user": {
      "id": "uuid",
      "name": "Membro da Comunidade",
      "profileImage": "url-da-imagem"
    },
    "community": {
      "id": "uuid",
      "name": "Nome da Comunidade",
      "imageUrl": "url-da-imagem"
    },
    "likeCount": 18,
    "commentCount": 6,
    "isLiked": false
  }
]
```

### 👤 **POSTS DO USUÁRIO LOGADO (Meus Posts)**

#### POST `/posts/create` 🔒
**Descrição:** Criar novo post (com upload opcional de imagem)

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Request (multipart/form-data):**
```
title: "Título do Post"
body: "Conteúdo do post"
postType: "text"
communityId: "uuid" (opcional)
textColor: "#000000" (opcional)
textAlign: "center" (opcional)
isItalic: "true" (opcional)
image: [arquivo] (opcional)
```

**Response:**
```json
{
  "id": "uuid",
  "title": "Título do Post",
  "body": "Conteúdo do post",
  "image": "url-da-imagem",
  "postType": "text",
  "textColor": "#000000",
  "textAlign": "center",
  "isItalic": false,
  "createdAt": "2024-01-15T10:30:00.000Z",
  "user": {
    "id": "uuid",
    "name": "Nome do Autor",
    "profileImage": "url-da-imagem"
  },
  "community": {
    "id": "uuid",
    "name": "Nome da Comunidade",
    "imageUrl": "url-da-imagem"
  },
  "likeCount": 0,
  "commentCount": 0
}
```

#### GET `/posts/my-posts` 🔒
**Descrição:** Listar meus posts (com paginação)

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (opcional): Número da página (padrão: 1)
- `pageSize` (opcional): Itens por página (padrão: 10)

**Response:**
```json
[
  {
    "id": "uuid",
    "title": "Meu Post",
    "body": "Conteúdo do meu post",
    "image": "url-da-imagem",
    "postType": "text",
    "textColor": "#000000",
    "textAlign": "left",
    "isItalic": false,
    "createdAt": "2024-01-15T10:30:00.000Z",
    "user": {
      "id": "uuid",
      "name": "Meu Nome",
      "profileImage": "url-da-imagem"
    },
    "community": {
      "id": "uuid",
      "name": "Minha Comunidade",
      "imageUrl": "url-da-imagem"
    },
    "likeCount": 10,
    "commentCount": 5,
    "isLiked": true
  }
]
```

#### PATCH `/posts/my-posts/:id` 🔒
**Descrição:** Editar meu post específico

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "title": "Novo Título",
  "body": "Novo conteúdo",
  "textColor": "#FF0000",
  "textAlign": "right",
  "isItalic": true
}
```

**Response:**
```json
{
  "id": "uuid",
  "title": "Novo Título",
  "body": "Novo conteúdo",
  "textColor": "#FF0000",
  "textAlign": "right",
  "isItalic": true,
  "updatedAt": "2024-01-15T11:00:00.000Z"
}
```

#### DELETE `/posts/my-posts/:id` 🔒
**Descrição:** Deletar meu post específico

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "message": "Post deletado com sucesso"
}
```

### 🔍 **POSTS DE USUÁRIO ESPECÍFICO**

#### GET `/posts/user/:userId` 🔒
**Descrição:** Ver posts de outro usuário

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (opcional): Número da página (padrão: 1)
- `pageSize` (opcional): Itens por página (padrão: 10)

**Response:**
```json
[
  {
    "id": "uuid",
    "title": "Post do Usuário",
    "body": "Conteúdo do post",
    "image": "url-da-imagem",
    "postType": "image",
    "textColor": "#FF0000",
    "textAlign": "center",
    "isItalic": true,
    "createdAt": "2024-01-15T10:30:00.000Z",
    "user": {
      "id": "uuid",
      "name": "Nome do Usuário",
      "profileImage": "url-da-imagem"
    },
    "community": {
      "id": "uuid",
      "name": "Nome da Comunidade",
      "imageUrl": "url-da-imagem"
    },
    "likeCount": 25,
    "commentCount": 12,
    "isLiked": false
  }
]
```

### 🔧 **POSTS GERAIS**

#### GET `/posts/all` 🔒
**Descrição:** Listar todos os posts

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (opcional): Número da página (padrão: 1)
- `pageSize` (opcional): Itens por página (padrão: 10)

**Response:**
```json
[
  {
    "id": "uuid",
    "title": "Título do Post",
    "body": "Conteúdo do post",
    "image": "url-da-imagem",
    "postType": "text",
    "textColor": "#000000",
    "textAlign": "left",
    "isItalic": false,
    "createdAt": "2024-01-15T10:30:00.000Z",
    "user": {
      "id": "uuid",
      "name": "Nome do Autor",
      "profileImage": "url-da-imagem"
    },
    "community": {
      "id": "uuid",
      "name": "Nome da Comunidade",
      "imageUrl": "url-da-imagem"
    },
    "likeCount": 42,
    "commentCount": 18
  }
]
```

#### GET `/posts/:id` 🔒
**Descrição:** Ver post específico

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "id": "uuid",
  "title": "Título do Post",
  "body": "Conteúdo do post",
  "image": "url-da-imagem",
  "postType": "image",
  "textColor": "#FF0000",
  "textAlign": "center",
  "isItalic": true,
  "createdAt": "2024-01-15T10:30:00.000Z",
  "user": {
    "id": "uuid",
    "name": "Nome do Autor",
    "profileImage": "url-da-imagem"
  },
  "community": {
    "id": "uuid",
    "name": "Nome da Comunidade",
    "imageUrl": "url-da-imagem"
  },
  "comments": [
    {
      "id": "uuid",
      "content": "Ótimo post!",
      "createdAt": "2024-01-15T10:35:00.000Z",
      "user": {
        "id": "uuid",
        "name": "Nome do Comentarista",
        "profileImage": "url-da-imagem"
      }
    }
  ],
  "likeCount": 15,
  "commentCount": 8,
  "isLiked": true
}
```

#### PATCH `/posts/:id` 🔒 🛡️
**Descrição:** Atualizar post (SEGURO: só edita se for seu post)

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "title": "Título Atualizado",
  "body": "Conteúdo atualizado",
  "textColor": "#00FF00",
  "textAlign": "center",
  "isItalic": false
}
```

**Response:**
```json
{
  "id": "uuid",
  "title": "Título Atualizado",
  "body": "Conteúdo atualizado",
  "textColor": "#00FF00",
  "textAlign": "center",
  "isItalic": false,
  "updatedAt": "2024-01-15T11:00:00.000Z"
}
```

#### DELETE `/posts/delete/:id` 🔒 🛡️
**Descrição:** Deletar post (SEGURO: só deleta se for seu post)

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "message": "Post deletado com sucesso"
}
```

#### GET `/posts/:id/share` 🔒
**Descrição:** Obter link compartilhável do post

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "link": "exp://mjippci-calscarin-8081.exp.direct/post-detail?postId=uuid",
  "postId": "uuid",
  "title": "Título do Post",
  "author": "Nome do Autor"
}
```

### ❤️ **CURTIDAS**

#### POST `/posts/:id/like` 🔒
**Descrição:** Curtir post

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "id": "uuid",
  "userId": "uuid",
  "postId": "uuid",
  "createdAt": "2024-01-15T10:30:00.000Z",
  "likesCount": 15,
  "message": "Post curtido com sucesso"
}
```

#### DELETE `/posts/:id/like` 🔒
**Descrição:** Descurtir post

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "id": "uuid",
  "userId": "uuid",
  "postId": "uuid",
  "likesCount": 14,
  "message": "Curtida removida com sucesso"
}
```

#### GET `/posts/:id/likes` 🔒
**Descrição:** Ver curtidas do post

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
[
  {
    "id": "uuid",
    "user": {
      "id": "uuid",
      "name": "Nome do Usuário",
      "profileImage": "url-da-imagem"
    },
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]
```

### 💬 **COMENTÁRIOS**

#### POST `/posts/:id/comments` 🔒
**Descrição:** Comentar em post

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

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
  "userId": "uuid",
  "postId": "uuid",
  "user": {
    "id": "uuid",
    "name": "Nome do Autor",
    "profileImage": "url-da-imagem"
  },
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

#### GET `/posts/:id/comments` 🔒
**Descrição:** Ver comentários do post

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (opcional): Número da página (padrão: 1)
- `pageSize` (opcional): Itens por página (padrão: 20)

**Response:**
```json
[
  {
    "id": "uuid",
    "content": "Conteúdo do comentário",
    "user": {
      "id": "uuid",
      "name": "Nome do Autor",
      "profileImage": "url-da-imagem"
    },
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  }
]
```

#### DELETE `/posts/comments/:id` 🔒 🛡️
**Descrição:** Deletar comentário

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "id": "uuid",
  "message": "Comentário deletado com sucesso"
}
```

---

## 💬 Mensagens Diretas

### POST `/messages/send` 🔒
**Descrição:** Enviar mensagem direta (endpoint unificado - texto, imagem ou ambos)

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json OU multipart/form-data
```

**Cenário 1: Apenas texto (JSON)**
```json
{
  "receiverId": "uuid",
  "content": "Olá! Como está?"
}
```

**Cenário 2: Texto + URL de imagem (JSON)**
```json
{
  "receiverId": "uuid",
  "content": "Olha esta imagem!",
  "imageUrl": "https://example.com/imagem.jpg"
}
```

**Cenário 3: Upload de imagem (multipart/form-data)**
```
receiverId: "uuid"
content: "Legenda da imagem" (opcional)
image: [arquivo]
```

**Cenário 4: Apenas imagem (multipart/form-data)**
```
receiverId: "uuid"
image: [arquivo]
```

**Response (todos os cenários):**
```json
{
  "id": "uuid",
  "senderId": "uuid",
  "receiverId": "uuid",
  "content": "Conteúdo da mensagem",
  "imageUrl": "https://example.com/chat-image.jpg",
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

### POST `/messages/send-to-username` 🔒
**Descrição:** Iniciar chat/enviar mensagem usando username do destinatário

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "username": "calvinsoares2",
  "content": "Olá! Vamos conversar?"
}
```

**Response:**
```json
{
  "senderId": "10c1ce75-9d5b-42ba-8892-e20003f9a828",
  "receiverId": "uuid-do-destinatario",
  "content": "Olá! Vamos conversar?",
  "imageUrl": null,
  "id": "msg_1750700000000_xxx",
  "createdAt": "2025-06-23T15:00:00.000Z",
  "updatedAt": "2025-06-23T15:00:00.000Z"
}
```

**Respostas de erro**
- 404 Destinatário não encontrado
- 401 Não autenticado

---

## 💬 Chats em Grupo

### POST `/chats/simple` 🔒
**Descrição:** Criar chat simples (com upload de imagem)

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Request (multipart/form-data):**
```
name: "Nome do Chat"
description: "Descrição do chat"
isPublic: true
invitedUserIds: ["uuid1", "uuid2"]
image: [arquivo]
```

**Response:**
```json
{
  "id": "uuid",
  "name": "Nome do Chat",
  "description": "Descrição do chat",
  "isPublic": true,
  "imageUrl": "url-da-imagem",
  "createdAt": "2024-01-15T10:30:00.000Z",
  "memberCount": 3
}
```

### POST `/chats/community` 🔒
**Descrição:** Criar chat de comunidade

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "name": "Chat da Comunidade",
  "description": "Chat oficial",
  "communityId": "uuid"
}
```

**Response:**
```json
{
  "id": "uuid",
  "name": "Chat da Comunidade",
  "description": "Chat oficial",
  "isPublic": true,
  "communityId": "uuid",
  "createdAt": "2024-01-15T10:30:00.000Z",
  "memberCount": 1
}
```

### GET `/chats/community/:communityId` 🔒
**Descrição:** Listar chats da comunidade

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "Chat Geral",
    "description": "Chat principal da comunidade",
    "isPublic": true,
    "memberCount": 25,
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]
```

### GET `/chats/:id` 🔒
**Descrição:** Buscar chat específico

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "id": "uuid",
  "name": "Nome do Chat",
  "description": "Descrição do chat",
  "isPublic": true,
  "imageUrl": "url-da-imagem",
  "memberCount": 15,
  "createdAt": "2024-01-15T10:30:00.000Z",
  "community": {
    "id": "uuid",
    "name": "Nome da Comunidade"
  }
}
```

### PATCH `/chats/:id` 🔒
**Descrição:** Atualizar informações do chat

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "name": "Novo Nome do Chat",
  "description": "Nova descrição",
  "isPublic": false
}
```

**Response:**
```json
{
  "id": "uuid",
  "name": "Novo Nome do Chat",
  "description": "Nova descrição",
  "isPublic": false,
  "updatedAt": "2024-01-15T11:00:00.000Z"
}
```

### DELETE `/chats/:id` 🔒
**Descrição:** Deletar chat

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "message": "Chat deletado com sucesso"
}
```

### POST `/chats/:id/send-message` 🔒
**Descrição:** Enviar mensagem em grupo (apenas texto)

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "content": "Olá pessoal! Como estão?",
  "imageUrl": "url-opcional"
}
```

**Response:**
```json
{
  "message": {
    "id": "uuid",
    "userId": "uuid",
    "groupChatId": "uuid",
    "content": "Olá pessoal! Como estão?",
    "imageUrl": null,
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### POST `/chats/:id/send-message-with-image` 🔒
**Descrição:** Enviar mensagem em grupo com upload de imagem

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Request (multipart/form-data):**
```
content: "Olha esta imagem!"
image: [arquivo]
```

**Response:**
```json
{
  "message": {
    "id": "uuid",
    "userId": "uuid",
    "groupChatId": "uuid",
    "content": "Olha esta imagem!",
    "imageUrl": "https://example.com/chat-image.jpg",
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### GET `/chats/:id/messages` 🔒
**Descrição:** Listar mensagens do chat

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (opcional): Número da página (padrão: 1)
- `pageSize` (opcional): Itens por página (padrão: 50)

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

### GET `/chats/:id/members` 🔒
**Descrição:** Listar membros do chat

**Headers:**
```
Authorization: Bearer <access_token>
```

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

### POST `/chats/:id/members` 🔒
**Descrição:** Adicionar membro ao chat

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "userId": "uuid"
}
```

**Response:**
```json
{
  "message": "Membro adicionado com sucesso",
  "member": {
    "userId": "uuid",
    "chatId": "uuid",
    "role": "MEMBER",
    "joinedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### DELETE `/chats/:id/members/:userId` 🔒
**Descrição:** Remover membro do chat

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "Membro removido com sucesso"
}
```

### PATCH `/chats/:id/members/:userId/role` 🔒
**Descrição:** Atualizar role do membro

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "role": "MODERATOR"
}
```

**Response:**
```json
{
  "message": "Role atualizada com sucesso",
  "member": {
    "userId": "uuid",
    "chatId": "uuid",
    "role": "MODERATOR",
    "updatedAt": "2024-01-15T11:00:00.000Z"
  }
}
```

### POST `/chats/:id/join` 🔒
**Descrição:** Entrar no chat

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "Você entrou no chat",
  "member": {
    "userId": "uuid",
    "chatId": "uuid",
    "role": "MEMBER",
    "joinedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### DELETE `/chats/:id/leave` 🔒
**Descrição:** Sair do chat

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "Você saiu do chat com sucesso"
}
```

### POST `/chats/join-requests` 🔒
**Descrição:** Solicitar entrada no chat

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "chatId": "uuid",
  "message": "Gostaria de participar do chat"
}
```

**Response:**
```json
{
  "message": "Solicitação enviada com sucesso",
  "request": {
    "id": "uuid",
    "userId": "uuid",
    "chatId": "uuid",
    "message": "Gostaria de participar do chat",
    "status": "PENDING",
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### POST `/chats/join-requests/:requestId/handle` 🔒
**Descrição:** Aprovar/rejeitar solicitação

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "approve": true
}
```

**Response:**
```json
{
  "message": "Solicitação aprovada com sucesso",
  "request": {
    "id": "uuid",
    "status": "APPROVED",
    "handledAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### GET `/chats/:id/join-requests` 🔒
**Descrição:** Listar solicitações pendentes

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
[
  {
    "id": "uuid",
    "user": {
      "id": "uuid",
      "name": "Nome do Usuário",
      "profileImage": "url-da-imagem"
    },
    "message": "Gostaria de participar do chat",
    "status": "PENDING",
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]
```

---

## 🏘️ Comunidades

### POST `/communities` 🔒
**Descrição:** Criar nova comunidade (com upload de imagem)

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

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

### GET `/communities` 🔒
**Descrição:** Listar todas as comunidades

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (opcional): Número da página (padrão: 1)
- `pageSize` (opcional): Itens por página (padrão: 10)
- `category` (opcional): Filtrar por categoria
- `search` (opcional): Buscar por nome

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

### GET `/communities/my-communities` 🔒
**Descrição:** Comunidades do usuário logado

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "Minha Comunidade",
    "description": "Descrição da minha comunidade",
    "category": "tech",
    "isPublic": true,
    "imageUrl": "url-da-imagem",
    "role": "ADMIN",
    "membersCount": 85,
    "joinedAt": "2024-01-15T10:30:00.000Z"
  }
]
```

### GET `/communities/:id` 🔒
**Descrição:** Buscar comunidade específica

**Headers:**
```
Authorization: Bearer <access_token>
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
  "membersCount": 150,
  "postsCount": 42,
  "createdAt": "2024-01-15T10:30:00.000Z",
  "owner": {
    "id": "uuid",
    "name": "Nome do Criador",
    "profileImage": "url-da-imagem"
  },
  "userRole": "MEMBER"
}
```

### PATCH `/communities/:id` 🔒 👑
**Descrição:** Atualizar comunidade (Admin/Co-Admin/Moderador)

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "name": "Novo Nome",
  "description": "Nova descrição",
  "category": "tech",
  "isPublic": false
}
```

**Response:**
```json
{
  "id": "uuid",
  "name": "Novo Nome",
  "description": "Nova descrição",
  "category": "tech",
  "isPublic": false,
  "updatedAt": "2024-01-15T11:00:00.000Z"
}
```

### DELETE `/communities/:id` 🔒 👑
**Descrição:** Deletar comunidade (Admin apenas)

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "message": "Comunidade deletada com sucesso"
}
```

### POST `/communities/:id/join` 🔒
**Descrição:** Entrar na comunidade

**Headers:**
```
Authorization: Bearer <access_token>
```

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

### DELETE `/communities/:id/leave` 🔒
**Descrição:** Sair da comunidade

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "Você saiu da comunidade com sucesso"
}
```

### GET `/communities/:id/members` 🔒
**Descrição:** Listar membros da comunidade

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (opcional): Número da página (padrão: 1)
- `pageSize` (opcional): Itens por página (padrão: 20)
- `role` (opcional): Filtrar por role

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

### PATCH `/communities/:id/members/:memberId/role` 🔒 👑
**Descrição:** Atualizar role de membro

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "newRole": "MODERATOR"
}
```

**Response:**
```json
{
  "message": "Role atualizada com sucesso",
  "member": {
    "userId": "uuid",
    "communityId": "uuid",
    "role": "MODERATOR",
    "updatedAt": "2024-01-15T11:00:00.000Z"
  }
}
```

### POST `/communities/:id/upload-image` 🔒 👑
**Descrição:** Upload de imagem da comunidade

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Request (multipart/form-data):**
```
image: [arquivo]
```

**Response:**
```json
{
  "success": true,
  "message": "Imagem da comunidade atualizada com sucesso",
  "community": {
    "id": "uuid",
    "name": "Nome da Comunidade",
    "imageUrl": "nova-url-da-imagem"
  }
}
```

### DELETE `/communities/:id/image` 🔒 👑
**Descrição:** Remover imagem da comunidade

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "message": "Imagem da comunidade removida com sucesso",
  "community": {
    "id": "uuid",
    "name": "Nome da Comunidade",
    "imageUrl": null
  }
}
```

### POST `/communities/request-to-join` 🔒
**Descrição:** Solicitar entrada na comunidade

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "communityId": "uuid",
  "message": "Gostaria de participar da comunidade"
}
```

**Response:**
```json
{
  "message": "Solicitação enviada com sucesso",
  "request": {
    "id": "uuid",
    "userId": "uuid",
    "communityId": "uuid",
    "message": "Gostaria de participar da comunidade",
    "status": "PENDING",
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### POST `/communities/join-requests/:requestId/handle` 🔒 👑
**Descrição:** Aprovar/rejeitar solicitação de entrada

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "approve": true
}
```

**Response:**
```json
{
  "message": "Solicitação aprovada com sucesso",
  "request": {
    "id": "uuid",
    "status": "APPROVED",
    "handledAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### GET `/communities/:id/join-requests` 🔒 👑
**Descrição:** Listar solicitações pendentes

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
[
  {
    "id": "uuid",
    "user": {
      "id": "uuid",
      "name": "Nome do Usuário",
      "profileImage": "url-da-imagem"
    },
    "message": "Gostaria de participar da comunidade",
    "status": "PENDING",
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]
```

---

## 👥 Seguir/Seguidores

### POST `/follow/:userId/follow/:followedUserId` 🔒
**Descrição:** Seguir usuário

**Headers:**
```
Authorization: Bearer <access_token>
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

### DELETE `/follow/:userId/unfollow/:followedUserId` 🔒
**Descrição:** Deixar de seguir usuário

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "Usuário deixou de ser seguido com sucesso"
}
```

### GET `/follow/:userId/followers` 🔒
**Descrição:** Listar seguidores do usuário

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (opcional): Número da página (padrão: 1)
- `pageSize` (opcional): Itens por página (padrão: 20)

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

### GET `/follow/:userId/following` 🔒
**Descrição:** Listar usuários que o usuário segue

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (opcional): Número da página (padrão: 1)
- `pageSize` (opcional): Itens por página (padrão: 20)

**Response:**
```json
[
  {
    "followed": {
      "id": "uuid",
      "name": "Nome do Usuário Seguido",
      "profileImage": "url-da-imagem"
    },
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]
```

### GET `/follow/:userId/mutual-followers` 🔒
**Descrição:** Listar seguidores mútuos

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
[
  {
    "user": {
      "id": "uuid",
      "name": "Nome do Seguidor Mútuo",
      "profileImage": "url-da-imagem"
    },
    "mutualSince": "2024-01-15T10:30:00.000Z"
  }
]
```

### GET `/follow/is-following/:targetUserId` 🔒
**Descrição:** Verificar se estou seguindo um usuário específico

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "isFollowing": true,
  "followedSince": "2024-01-15T10:30:00.000Z"
}
```

**Response (quando não está seguindo):**
```json
{
  "isFollowing": false,
  "followedSince": null
}
```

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

### POST `/notifications` 🔒
**Descrição:** Criar nova notificação

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "targetId": "uuid",
  "type": "LIKE",
  "message": "João curtiu seu post",
  "data": {
    "postId": "uuid",
    "userId": "uuid"
  }
}
```

**Response:**
```json
{
  "id": "uuid",
  "type": "LIKE",
  "message": "João curtiu seu post",
  "targetId": "uuid",
  "isRead": false,
  "data": {
    "postId": "uuid",
    "userId": "uuid"
  },
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

### POST `/notifications/:id/read` 🔒
**Descrição:** Marcar notificação como lida

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "id": "uuid",
  "isRead": true,
  "readAt": "2024-01-15T10:30:00.000Z",
  "message": "Notificação marcada como lida"
}
```

### POST `/notifications/:targetId/read-all` 🔒
**Descrição:** Marcar todas as notificações como lidas

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "Todas as notificações foram marcadas como lidas",
  "count": 15
}
```

### POST `/notifications/:targetId/bulk-actions` 🔒
**Descrição:** Ações em lote nas notificações

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "action": "mark_as_read",
  "notificationIds": ["uuid1", "uuid2", "uuid3"]
}
```

**Response:**
```json
{
  "message": "Ação executada com sucesso",
  "affectedCount": 3,
  "action": "mark_as_read"
}
```

### DELETE `/notifications/:id` 🔒
**Descrição:** Deletar notificação

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "Notificação deletada com sucesso"
}
```

---

## 🛒 Loja

### GET `/store/items` 🔒
**Descrição:** Listar itens da loja (com filtros avançados)

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (opcional): Número da página
- `pageSize` (opcional): Itens por página
- `type` (opcional): Filtrar por tipo ("moldura" ou "emoji")
- `sortBy` (opcional): Ordenar por ("name", "price", "createdAt")
- `sortOrder` (opcional): Ordem ("asc", "desc")
- `minPrice` (opcional): Preço mínimo
- `maxPrice` (opcional): Preço máximo
- `search` (opcional): Buscar por nome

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

### GET `/store/inventory` 🔒
**Descrição:** Inventário do usuário

**Headers:**
```
Authorization: Bearer <access_token>
```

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

### POST `/store/purchase` 🔒
**Descrição:** Comprar item

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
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

### GET `/store/:id` 🔒
**Descrição:** Buscar item específico

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "id": "uuid",
  "name": "Moldura Dourada",
  "type": "moldura",
  "imageUrl": "url-da-imagem",
  "price": 100,
  "description": "Uma bela moldura dourada para seu perfil",
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

### POST `/store` 🔒 👑
**Descrição:** Criar novo item (Admin)

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "name": "Moldura Dourada",
  "type": "moldura",
  "imageUrl": "url-da-imagem",
  "price": 100,
  "description": "Uma bela moldura dourada"
}
```

**Response:**
```json
{
  "id": "uuid",
  "name": "Moldura Dourada",
  "type": "moldura",
  "imageUrl": "url-da-imagem",
  "price": 100,
  "description": "Uma bela moldura dourada",
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

### PUT `/store/:id` 🔒 👑
**Descrição:** Atualizar item (Admin)

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "name": "Moldura Dourada Premium",
  "price": 150,
  "description": "Uma moldura dourada premium"
}
```

**Response:**
```json
{
  "id": "uuid",
  "name": "Moldura Dourada Premium",
  "price": 150,
  "description": "Uma moldura dourada premium",
  "updatedAt": "2024-01-15T11:00:00.000Z"
}
```

### DELETE `/store/:id` 🔒 👑
**Descrição:** Deletar item (Admin)

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "success": true,
  "message": "Item deletado com sucesso"
}
```

### **📊 ANALYTICS DA LOJA** 👑

#### GET `/store/analytics/overview` 🔒 👑
**Descrição:** Visão geral das analytics da loja

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "totalRevenue": 25000,
  "totalSales": 150,
  "totalItems": 45,
  "averageItemPrice": 125.50,
  "topSellingItem": {
    "id": "uuid",
    "name": "Moldura Premium",
    "sales": 35
  },
  "revenueGrowth": 15.5,
  "salesGrowth": 22.3
}
```

#### GET `/store/analytics/items` 🔒 👑
**Descrição:** Analytics detalhadas por item

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `startDate` (opcional): Data de início
- `endDate` (opcional): Data de fim
- `sortBy` (opcional): Ordenar por ("sales", "revenue", "name")

**Response:**
```json
[
  {
    "item": {
      "id": "uuid",
      "name": "Moldura Dourada",
      "type": "moldura",
      "price": 100
    },
    "analytics": {
      "totalSales": 35,
      "totalRevenue": 3500,
      "averageRating": 4.5,
      "popularityScore": 85
    }
  }
]
```

#### GET `/store/analytics/revenue` 🔒 👑
**Descrição:** Analytics de receita

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `period` (opcional): Período ("daily", "weekly", "monthly")
- `startDate` (opcional): Data de início
- `endDate` (opcional): Data de fim

**Response:**
```json
{
  "period": "monthly",
  "revenue": [
    {
      "date": "2024-01-01",
      "revenue": 5000,
      "sales": 50
    },
    {
      "date": "2024-02-01",
      "revenue": 7500,
      "sales": 75
    }
  ],
  "totalRevenue": 25000,
  "growth": 15.5
}
```

---

## 🪙 Tokens

### POST `/tokens/purchase` 🔒
**Descrição:** Comprar tokens

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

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

### GET `/tokens/balance` 🔒
**Descrição:** Consultar saldo de tokens

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "balance": 1400,
  "userId": "uuid"
}
```

### POST `/tokens/spend` 🔒
**Descrição:** Gastar tokens

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "amount": 100,
  "reason": "Compra de item",
  "itemId": "uuid"
}
```

**Response:**
```json
{
  "message": "Tokens gastos com sucesso",
  "transaction": {
    "id": "uuid",
    "amount": -100,
    "type": "SPEND",
    "reason": "Compra de item",
    "createdAt": "2024-01-15T10:30:00.000Z"
  },
  "newBalance": 1300
}
```

### GET `/tokens/transactions` 🔒
**Descrição:** Histórico de transações (com paginação)

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `page` (opcional): Número da página (padrão: 1)
- `pageSize` (opcional): Itens por página (padrão: 10)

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

## 🛡️ Segurança

### GET `/security/dashboard` 🔒 👑
**Descrição:** Dashboard de segurança

**Response:**
```json
{
  "overview": {
    "totalThreats": 150,
    "blockedIPs": 25,
    "activeAlerts": 3,
    "systemHealth": "healthy"
  },
  "recentThreats": [
    {
      "ip": "192.168.1.100",
      "threatType": "brute_force",
      "severity": "high",
      "timestamp": "2024-01-15T10:30:00.000Z"
    }
  ]
}
```

### GET `/security/stats` 🔒 👑
**Descrição:** Estatísticas de segurança

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "totalThreats": 150,
  "blockedIPs": 25,
  "activeAlerts": 3,
  "systemHealth": "healthy",
  "threatsByType": {
    "brute_force": 45,
    "sql_injection": 12,
    "xss": 8,
    "ddos": 3
  },
  "lastUpdated": "2024-01-15T10:30:00.000Z"
}
```

### GET `/security/rules` 🔒 👑
**Descrição:** Listar regras de segurança

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "Anti Brute Force",
    "description": "Previne ataques de força bruta",
    "isActive": true,
    "priority": "high",
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
]
```

### POST `/security/rules` 🔒 👑
**Descrição:** Criar nova regra de segurança

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "name": "Nova Regra",
  "description": "Descrição da regra",
  "isActive": true,
  "priority": "medium"
}
```

**Response:**
```json
{
  "id": "uuid",
  "name": "Nova Regra",
  "description": "Descrição da regra",
  "isActive": true,
  "priority": "medium",
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

### DELETE `/security/rules/:ruleId` 🔒 👑
**Descrição:** Deletar regra de segurança

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "Regra deletada com sucesso"
}
```

### POST `/security/rules/:ruleId/toggle` 🔒 👑
**Descrição:** Ativar/desativar regra

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "id": "uuid",
  "isActive": false,
  "message": "Regra desativada com sucesso"
}
```

### GET `/security/blocked-ips` 🔒 👑
**Descrição:** Listar IPs bloqueados

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
[
  {
    "ip": "192.168.1.100",
    "reason": "Atividade suspeita",
    "blockedAt": "2024-01-15T10:30:00.000Z",
    "expiresAt": "2024-01-15T11:30:00.000Z"
  }
]
```

### GET `/security/watchlist` 🔒 👑
**Descrição:** Listar IPs na watchlist

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
[
  {
    "ip": "192.168.1.101",
    "reason": "Monitoramento preventivo",
    "addedAt": "2024-01-15T10:30:00.000Z",
    "severity": "medium"
  }
]
```

### POST `/security/block-ip` 🔒 👑
**Descrição:** Bloquear IP

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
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

### DELETE `/security/blocked-ips/:ip` 🔒 👑
**Descrição:** Desbloquear IP específico

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "IP desbloqueado com sucesso",
  "ip": "192.168.1.100"
}
```

### DELETE `/security/blocked-ips` 🔒 👑
**Descrição:** Limpar todos os IPs bloqueados

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "Todos os IPs foram desbloqueados",
  "count": 25
}
```

### DELETE `/security/watchlist` 🔒 👑
**Descrição:** Limpar watchlist

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "Watchlist limpa com sucesso",
  "count": 12
}
```

### GET `/security/logs` 🔒 👑
**Descrição:** Ver logs de segurança (com filtros avançados)

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `ip` (opcional): Filtrar por IP
- `threatType` (opcional): Filtrar por tipo de ameaça
- `severity` (opcional): Filtrar por severidade
- `startDate` (opcional): Data de início
- `endDate` (opcional): Data de fim
- `blocked` (opcional): Filtrar por status de bloqueio
- `page` (opcional): Número da página
- `pageSize` (opcional): Itens por página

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
    "details": {
      "userAgent": "suspicious-bot",
      "endpoint": "/auth/login",
      "attempts": 15
    }
  }
]
```

### GET `/security/logs/recent` 🔒 👑
**Descrição:** Logs recentes

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `limit` (opcional): Número de logs (padrão: 100)

**Response:**
```json
[
  {
    "id": "uuid",
    "ip": "192.168.1.100",
    "threatType": "brute_force",
    "severity": "high",
    "timestamp": "2024-01-15T10:30:00.000Z"
  }
]
```

### GET `/security/logs/by-ip/:ip` 🔒 👑
**Descrição:** Logs por IP específico

**Headers:**
```
Authorization: Bearer <access_token>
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
    "endpoint": "/auth/login"
  }
]
```

### GET `/security/logs/export` 🔒 👑
**Descrição:** Exportar logs

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "exportUrl": "https://api.example.com/exports/security-logs-20240115.csv",
  "format": "csv",
  "totalRecords": 1500,
  "expiresAt": "2024-01-15T12:00:00.000Z"
}
```

### DELETE `/security/logs` 🔒 👑
**Descrição:** Limpar logs antigos

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "Logs antigos removidos com sucesso",
  "removedCount": 500
}
```

### GET `/security/analyze-ip/:ip` 🔒 👑
**Descrição:** Analisar IP específico

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "ip": "192.168.1.100",
  "analysis": {
    "riskScore": 85,
    "threatLevel": "high",
    "country": "Unknown",
    "isp": "Suspicious Provider",
    "isVPN": true,
    "isBot": true
  },
  "history": {
    "totalRequests": 150,
    "blockedRequests": 45,
    "lastSeen": "2024-01-15T10:30:00.000Z"
  }
}
```

### GET `/security/health` 🔒 👑
**Descrição:** Health check do sistema de segurança

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "status": "healthy",
  "systems": {
    "firewall": "active",
    "intrusion_detection": "active",
    "rate_limiting": "active",
    "ip_blocking": "active"
  },
  "lastCheck": "2024-01-15T10:30:00.000Z"
}
```

### GET `/security/notifications/channels` 🔒 👑
**Descrição:** Canais de notificação

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
[
  {
    "type": "email",
    "isActive": true,
    "config": {
      "recipients": ["admin@example.com"],
      "severity": "high"
    }
  },
  {
    "type": "webhook",
    "isActive": true,
    "config": {
      "url": "https://alerts.example.com/webhook",
      "severity": "medium"
    }
  }
]
```

### POST `/security/notifications/channels` 🔒 👑
**Descrição:** Criar canal de notificação

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "type": "email",
  "config": {
    "recipients": ["admin@example.com"],
    "severity": "high"
  }
}
```

**Response:**
```json
{
  "message": "Canal de notificação criado com sucesso",
  "channel": {
    "type": "email",
    "isActive": true,
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### DELETE `/security/notifications/channels/:type` 🔒 👑
**Descrição:** Remover canal de notificação

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "message": "Canal de notificação removido com sucesso",
  "type": "email"
}
```

### POST `/security/notifications/test` 🔒 👑
**Descrição:** Testar notificação

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request:**
```json
{
  "type": "email",
  "message": "Teste de notificação de segurança"
}
```

**Response:**
```json
{
  "message": "Notificação de teste enviada com sucesso",
  "sentAt": "2024-01-15T10:30:00.000Z"
}
```

### GET `/security/database/optimization` 🔒 👑
**Descrição:** Recomendações de otimização do banco

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "status": "optimization_info",
  "recommendations": {
    "indexes": [
      {
        "table": "User",
        "field": "email",
        "type": "unique",
        "priority": "high",
        "reason": "Authentication queries",
        "implemented": true
      },
      {
        "table": "Post",
        "field": "authorId",
        "type": "index",
        "priority": "high",
        "reason": "User posts lookup",
        "implemented": false
      }
    ]
  }
}
```

---

## 🏠 Sistema

### GET `/` 🌐
**Descrição:** Mensagem de boas-vindas da API

**Response:**
```json
{
  "message": "API Arcade Lunar funcionando!"
}
```

### GET `/health` 🌐
**Descrição:** Health check da aplicação

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### GET `/metrics` 🌐
**Descrição:** Métricas do sistema

**Response:**
```json
{
  "uptime": 86400,
  "memory": {
    "used": 256,
    "total": 512
  },
  "cpu": {
    "usage": 25.5
  }
}
```

### GET `/version` 🌐
**Descrição:** Informações de versão

**Response:**
```json
{
  "version": "1.0.0",
  "environment": "production",
  "buildDate": "2024-01-15T10:30:00.000Z"
}
```

### GET `/status` 🌐
**Descrição:** Status completo do sistema

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "version": "1.0.0",
  "environment": "production",
  "system": {
    "uptime": 86400,
    "memory": {
      "used": 256,
      "total": 512
    }
  }
}
```

### GET `/docs` 🌐
**Descrição:** Redirecionamento para documentação (302 para /api-docs)

**Response:**
```json
{
  "message": "Redirecionando para /api-docs",
  "redirectUrl": "/api-docs"
}
```

## 💬 Chats Diretos do Usuário

### GET /messages/direct-chats
Lista todos os chats diretos do usuário autenticado (preview, última mensagem, não lidas, etc).

**Request:**
```
GET /messages/direct-chats
Authorization: Bearer <token>
```

**Response:**
```json
[
  {
    "id": "chat_1",
    "name": "João Silva",
    "profileImage": "https://...",
    "lastMessage": {
      "content": "Oi! Tudo bem?",
      "createdAt": "2025-07-01T12:00:00.000Z"
    },
    "unreadCount": 2
  }
]
```

---

## 👥 Chats de Grupo do Usuário

### GET /chats/group-chats
Lista todos os grupos de chat do usuário autenticado (preview, última mensagem, membros, etc).

**Request:**
```
GET /chats/group-chats
Authorization: Bearer <token>
```

**Response:**
```json
[
  {
    "id": "group_1",
    "name": "Grupo Devs",
    "imageUrl": "https://...",
    "members": [
      { "id": "user1", "name": "João" },
      { "id": "user2", "name": "Maria" }
    ],
    "lastMessage": {
      "content": "Bem-vindos!",
      "createdAt": "2025-07-01T13:00:00.000Z"
    },
    "unreadCount": 0
  }
]
```
