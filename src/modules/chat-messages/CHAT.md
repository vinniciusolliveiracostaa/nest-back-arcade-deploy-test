# Módulo de Chat e Mensagens

## Visão Geral

O módulo de chat permite comunicação em tempo real entre usuários (chat direto) e em grupos (group chat), com suporte a mensagens de texto e imagem, controle de membros, papéis, solicitações de entrada e integração via HTTP e WebSocket.

**✅ ARQUITETURA REFATORADA**: O sistema foi refatorado seguindo o princípio da responsabilidade única (SRP), separando as responsabilidades em serviços especializados para melhor manutenibilidade e testabilidade.

---

## 🏗️ Arquitetura Refatorada

### **Separação de Responsabilidades:**

#### **1. ChatMessagesGateway** (Roteamento)
- **Responsabilidade**: Roteamento de eventos WebSocket
- **Linhas**: ~400 (reduzido de 1042)
- **Foco**: Apenas direcionar eventos para os serviços apropriados

#### **2. ChatAuthenticationService** (Autenticação)
- **Responsabilidade**: Autenticação JWT, rate limiting, gerenciamento de conexões
- **Funcionalidades**:
  - Validação de tokens JWT
  - Rate limiting por IP (máx 5 conexões)
  - Rate limiting por usuário (máx 60 msg/min)
  - Timeout automático (5 min inatividade)
  - Gerenciamento de rooms pessoais

#### **3. ChatWebSocketService** (Lógica WebSocket)
- **Responsabilidade**: Lógica de negócio WebSocket, marcação de leitura, gerenciamento de rooms
- **Funcionalidades**:
  - Marcação de mensagens como lidas
  - Gerenciamento de rooms de grupo
  - Status de conexão e debug
  - Emissão de eventos para clientes

### **Estrutura de Arquivos:**

```
chat-messages/
├── infrastructure/
│   ├── interfaces/
│   │   └── authenticated-socket.interface.ts    # Interface compartilhada
│   └── services/
│       ├── chat-authentication.service.ts       # Autenticação + Rate Limiting
│       └── chat-websocket.service.ts            # Lógica WebSocket
└── presentation/
    └── gateways/
        └── chat-messages.gateway.ts             # Roteamento (simplificado)
```

### **Benefícios da Refatoração:**

✅ **Princípio da Responsabilidade Única (SRP)**: Cada classe tem uma responsabilidade específica

✅ **Código Mais Limpo**: Gateway reduzido de 1042 linhas para ~400 linhas

✅ **Melhor Testabilidade**: Serviços isolados são mais fáceis de testar

✅ **Manutenibilidade**: Mudanças em autenticação não afetam lógica de WebSocket

✅ **Reutilização**: Serviços podem ser usados em outros contextos

✅ **Organização**: Código mais estruturado e fácil de navegar

---

## Entidades Principais

### ChatMessage

- `id`: Identificador único
- `senderId`: ID do remetente
- `receiverId`: ID do destinatário
- `content`: Conteúdo textual
- `imageUrl`: URL da imagem (opcional)
- `createdAt` / `updatedAt`: Datas de criação/atualização

### GroupChat (resumido)

- `id`, `name`, `description`, `imageUrl`, `isPublic`, `communityId`, `members[]`, etc.

---

## DTOs Principais

### Envio de Mensagem Direta (Unificado)

```json
{
  "receiverId": "user-uuid",
  "content": "Olá!", // opcional quando há upload de imagem
  "imageUrl": "https://..." // opcional
}
```

### Criação de Grupo

```json
{
  "communityId": "community-uuid", // opcional
  "name": "Grupo DevOps",
  "description": "Discussão sobre DevOps",
  "isPublic": true,
  "invitedUserIds": ["user1", "user2"]
}
```

### Envio de Mensagem em Grupo

```json
{
  "content": "Mensagem para o grupo",
  "imageUrl": "https://..." // opcional
}
```

---

## Endpoints HTTP

Todos os endpoints estão protegidos por autenticação JWT.

### Mensagens Diretas

| Método | Rota                         | Descrição                                                                               |
| ------ | ---------------------------- | --------------------------------------------------------------------------------------- |
| POST   | `/messages/send`             | **Endpoint unificado** - Envia mensagem direta (texto, imagem ou ambos)                 |
| POST   | `/messages/send-to-username` | Envia mensagem para usuário pelo username                                               |
| GET    | `/messages/:receiverId`      | Lista mensagens entre usuário autenticado e outro usuário (com paginação, busca, datas) |

#### Endpoint Unificado `/messages/send`

O endpoint `/messages/send` detecta automaticamente o tipo de conteúdo e suporta 4 cenários:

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

**Cenário 3: Upload de imagem + legenda (multipart/form-data)**

```
receiverId: "uuid"
content: "Legenda da imagem"
image: [arquivo]
```

**Cenário 4: Apenas upload de imagem (multipart/form-data)**

```
receiverId: "uuid"
image: [arquivo]
```

**Resposta (todos os cenários):**

```json
{
  "id": "msg_1750700000000_xxx",
  "senderId": "10c1ce75-9d5b-42ba-8892-e20003f9a828",
  "receiverId": "uuid-do-destinatario",
  "content": "Conteúdo da mensagem",
  "imageUrl": "https://example.com/chat-image.jpg",
  "createdAt": "2025-06-23T15:00:00.000Z",
  "updatedAt": "2025-06-23T15:00:00.000Z"
}
```

**Respostas de erro:**

- `400` - Mensagem deve conter texto ou imagem
- `400` - Erro no upload da imagem
- `401` - Não autenticado
- `404` - Destinatário não encontrado

#### Endpoint `/messages/send-to-username`

**Request:**

```json
{
  "username": "calvinsoares2",
  "content": "Olá! Vamos conversar?",
  "imageUrl": "https://example.com/imagem.jpg" // opcional
}
```

**Response:**

```json
{
  "senderId": "10c1ce75-9d5b-42ba-8892-e20003f9a828",
  "receiverId": "uuid-do-destinatario",
  "content": "Olá! Vamos conversar?",
  "imageUrl": "https://example.com/imagem.jpg",
  "id": "msg_1750700000000_xxx",
  "createdAt": "2025-06-23T15:00:00.000Z",
  "updatedAt": "2025-06-23T15:00:00.000Z"
}
```

**Respostas de erro:**

- `404` - Destinatário não encontrado
- `401` - Não autenticado

#### Endpoint `/messages/:receiverId` - Listar Mensagens

**Request:**

```http
GET /messages/uuid-do-destinatario?page=1&pageSize=50&search=olá&startDate=2025-01-01&endDate=2025-12-31
Authorization: Bearer <token>
```

**Response:**

```json
{
  "messages": [
    {
      "id": "msg_1750700000000_xxx",
      "senderId": "10c1ce75-9d5b-42ba-8892-e20003f9a828",
      "receiverId": "uuid-do-destinatario",
      "content": "Olá! Como está?",
      "imageUrl": "https://example.com/imagem.jpg",
      "createdAt": "2025-06-23T15:00:00.000Z",
      "updatedAt": "2025-06-23T15:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 50,
    "total": 150,
    "totalPages": 3
  }
}
```

**Query Parameters:**

- `page` (opcional): Número da página (padrão: 1)
- `pageSize` (opcional): Itens por página (padrão: 50)
- `search` (opcional): Buscar por conteúdo
- `startDate` (opcional): Data inicial (YYYY-MM-DD)
- `endDate` (opcional): Data final (YYYY-MM-DD)

#### Endpoints de Mensagens em Grupo

**POST `/chats/:id/send-message` - Mensagem com texto/URL**

```json
// Request
{
  "content": "Olá pessoal!",
  "imageUrl": "https://example.com/imagem.jpg" // opcional
}

// Response
{
  "message": {
    "id": "msg_1750700000000_xxx",
    "userId": "10c1ce75-9d5b-42ba-8892-e20003f9a828",
    "groupChatId": "uuid-do-grupo",
    "content": "Olá pessoal!",
    "imageUrl": "https://example.com/imagem.jpg",
    "createdAt": "2025-06-23T15:00:00.000Z"
  }
}
```

**POST `/chats/:id/send-message-with-image` - Mensagem com upload**

```
// Request (multipart/form-data)
content: "Legenda da imagem" // opcional
image: [arquivo]

// Response
{
  "message": {
    "id": "msg_1750700000000_xxx",
    "userId": "10c1ce75-9d5b-42ba-8892-e20003f9a828",
    "groupChatId": "uuid-do-grupo",
    "content": "Legenda da imagem",
    "imageUrl": "https://example.com/chat-image.jpg",
    "createdAt": "2025-06-23T15:00:00.000Z"
  }
}
```

**Respostas de erro (grupos):**

- `400` - Mensagem deve conter texto ou imagem
- `400` - Erro no upload da imagem
- `401` - Não autenticado
- `403` - Você deve ser membro deste grupo para enviar mensagens
- `404` - Grupo não encontrado

#### Endpoint `/chats/:id/messages` - Listar Mensagens do Grupo

**Request:**

```http
GET /chats/uuid-do-grupo/messages
Authorization: Bearer <token>
```

**Response:**

```json
[
  {
    "id": "msg_1750700000000_xxx",
    "content": "Conteúdo da mensagem",
    "imageUrl": "https://example.com/imagem.jpg",
    "author": {
      "id": "uuid",
      "name": "Nome do Autor",
      "profileImage": "https://example.com/profile.jpg"
    },
    "createdAt": "2025-06-23T15:00:00.000Z"
  }
]
```

### Grupos de Chat

| Método | Rota                                     | Descrição                                                 |
| ------ | ---------------------------------------- | --------------------------------------------------------- |
| POST   | `/chats/simple`                          | Cria grupo simples (com upload de imagem opcional)        |
| POST   | `/chats/community`                       | Cria grupo vinculado a comunidade                         |
| GET    | `/chats/community/:communityId`          | Lista grupos de uma comunidade                            |
| GET    | `/chats/:id`                             | Detalha um grupo                                          |
| PATCH  | `/chats/:id`                             | Atualiza grupo (nome, descrição, imagem, público/privado) |
| POST   | `/chats/:id/send-message`                | Envia mensagem em grupo (texto ou URL de imagem)          |
| POST   | `/chats/:id/send-message-with-image`     | Envia mensagem em grupo com upload de imagem              |
| GET    | `/chats/:id/messages`                    | Lista mensagens do grupo                                  |
| GET    | `/chats/:id/members`                     | Lista membros do grupo                                    |
| POST   | `/chats/:id/members`                     | Adiciona membro ao grupo                                  |
| DELETE | `/chats/:id/members/:userId`             | Remove membro do grupo                                    |
| PATCH  | `/chats/:id/members/:userId/role`        | Atualiza papel de membro                                  |
| DELETE | `/chats/:id`                             | Remove grupo                                              |
| POST   | `/chats/:id/join`                        | Entrar em grupo público                                   |
| POST   | `/chats/request-to-join`                 | Solicita entrada em grupo privado                         |
| POST   | `/chats/join-requests/:requestId/handle` | Aprova/rejeita solicitação de entrada                     |
| GET    | `/chats/:id/join-requests`               | Lista solicitações pendentes de entrada                   |

### Novos Endpoints REST de Listagem de Chats

#### Listar Chats Diretos

- **Endpoint:** `GET /messages/direct-chats`
- **Descrição:** Lista todos os chats diretos do usuário autenticado (preview, última mensagem, não lidas, etc).
- **Exemplo de Request:**
  ```http
  GET /messages/direct-chats
  Authorization: Bearer <token>
  ```
- **Exemplo de Response:**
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

#### Listar Chats de Grupo

- **Endpoint:** `GET /chats/group-chats`
- **Descrição:** Lista todos os grupos de chat do usuário autenticado (preview, última mensagem, membros, etc).
- **Exemplo de Request:**
  ```http
  GET /chats/group-chats
  Authorization: Bearer <token>
  ```
- **Exemplo de Response:**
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

---

## WebSocket (Realtime) - ✅ ARQUITETURA REFATORADA

Conecte-se ao namespace `/chat` usando Socket.IO autenticado por JWT.

### 🔐 **Autenticação e Conexão**

**Conexão com JWT:**

```javascript
const socket = io("/chat", {
  auth: { token: "<jwt-token>" },
  transports: ["websocket", "polling"],
});

// Eventos de conexão
socket.on("connect", () => {
  console.log("✅ Conectado ao WebSocket");
});

socket.on("disconnect", (reason) => {
  console.log("❌ Desconectado:", reason);
});

socket.on("connect_error", (error) => {
  console.error("❌ Erro de conexão:", error);
});
```

**Alternativa com headers:**

```javascript
const socket = io("/chat", {
  extraHeaders: {
    Authorization: "Bearer <jwt-token>",
  },
});
```

### 🏠 **Sistema de Rooms (Salas)**

#### **✅ ARQUITETURA REFATORADA: Rooms Automáticos**

**Chats Diretos:**

- Cada usuário é **automaticamente** adicionado ao room com seu próprio `userId`
- Mensagens são emitidas para os rooms do `senderId` e `receiverId`
- **Não precisa** chamar `join` manualmente para chats diretos

**Chats de Grupo:**

- Usuários devem chamar `joinGroupChat` para entrar no room do grupo
- Mensagens são emitidas para o room do `groupChatId`

### 📨 **Eventos de Chat Direto**

#### **Enviar Mensagem Direta**

```javascript
// Emitido pelo cliente
socket.emit("sendMessage", {
  senderId: "user-uuid-remetente",
  receiverId: "user-uuid-destinatario",
  content: "Olá! Como você está?",
});

// Recebido pelo destinatário
socket.on("receiveMessage", (message) => {
  console.log("📨 Nova mensagem direta:", message);
  // message = {
  //   id: "msg_1750700000000_xxx",
  //   senderId: "user-uuid-remetente",
  //   receiverId: "user-uuid-destinatario",
  //   content: "Olá! Como você está?",
  //   imageUrl: "https://...", // se houver imagem
  //   createdAt: "2025-06-23T15:00:00.000Z",
  //   updatedAt: "2025-06-23T15:00:00.000Z"
  // }
});

// Recebido pelo remetente (confirmação)
socket.on("newMessage", (message) => {
  console.log("✅ Mensagem enviada com sucesso:", message);
});
```

#### **Buscar Mensagens**

```javascript
// Emitido pelo cliente
socket.emit("getMessages", {
  senderId: "user-uuid-1",
  receiverId: "user-uuid-2",
});

// Recebido pelo cliente
socket.on("receiveMessages", (messages) => {
  console.log("📋 Mensagens carregadas:", messages);
  // messages = Array de mensagens com paginação
});
```

#### **Listar Chats**

```javascript
// Emitido pelo cliente
socket.emit("getChats", {
  userId: "user-uuid",
});

// Recebido pelo cliente
socket.on("receiveChats", (chats) => {
  console.log("💬 Lista de chats:", chats);
  // chats = Array com preview de chats diretos e grupos
});
```

### 👥 **Eventos de Chat em Grupo**

#### **Entrar em Sala de Grupo**

```javascript
// Emitido pelo cliente
socket.emit("joinGroupChat", {
  groupChatId: "group-uuid",
});

// Recebido pelo cliente (confirmação)
socket.on("groupChatJoined", (data) => {
  console.log("✅ Entrou no grupo:", data);
  // data = {
  //   groupChatId: "group-uuid",
  //   message: "Successfully joined group chat"
  // }
});
```

#### **Sair de Sala de Grupo**

```javascript
// Emitido pelo cliente
socket.emit("leaveGroupChat", {
  groupChatId: "group-uuid",
});

// Recebido pelo cliente (confirmação)
socket.on("groupChatLeft", (data) => {
  console.log("👋 Saiu do grupo:", data);
  // data = {
  //   groupChatId: "group-uuid",
  //   message: "Successfully left group chat"
  // }
});
```

#### **Enviar Mensagem em Grupo**

```javascript
// Emitido pelo cliente
socket.emit("sendGroupMessage", {
  userId: "user-uuid-remetente",
  groupChatId: "group-uuid",
  groupMessageDto: {
    content: "Olá pessoal!",
    imageUrl: "https://...", // opcional
  },
});

// Recebido por todos os membros conectados
socket.on("receiveGroupMessage", (message) => {
  console.log("📨 Nova mensagem no grupo:", message);
  // message = {
  //   id: "msg_1750700000000_xxx",
  //   userId: "user-uuid-remetente",
  //   groupChatId: "group-uuid",
  //   content: "Olá pessoal!",
  //   imageUrl: "https://...", // se houver imagem
  //   createdAt: "2025-06-23T15:00:00.000Z",
  //   user: {
  //     id: "user-uuid-remetente",
  //     name: "Nome do Usuário",
  //     profileImage: "https://..."
  //   }
  // }
});
```

#### **Buscar Mensagens de Grupo**

```javascript
// Emitido pelo cliente
socket.emit("getGroupMessages", {
  groupChatId: "group-uuid",
});

// Recebido pelo cliente
socket.on("receiveGroupMessages", (messages) => {
  console.log("📋 Mensagens do grupo:", messages);
  // messages = Array de mensagens do grupo
});
```

### ✅ **Eventos WebSocket - Mark as Read (Refatorados)**

#### **Marcar Chat Direto como Lido**

```javascript
// Emitido pelo cliente
socket.emit("markChatAsRead", {
  otherUserId: "user-uuid-destinatario",
});

// Recebido pelo cliente que marcou como lido
socket.on("chatMarkedAsRead", (data) => {
  console.log("✅ Chat marcado como lido:", data);
  // data = {
  //   chatId: "user1_user2",
  //   unreadCount: 0,
  //   markedAt: "2025-01-27T15:30:00.000Z",
  //   markedBy: "user-uuid"
  // }
});

// Recebido pelo outro usuário (se estiver online)
socket.on("chatMarkedAsRead", (data) => {
  console.log("👁️ Chat marcado como lido pelo outro usuário:", data);
  // Atualizar UI para mostrar que as mensagens foram lidas
});
```

#### **Marcar Grupo como Lido**

```javascript
// Emitido pelo cliente
socket.emit("markGroupChatAsRead", {
  groupChatId: "group-uuid",
});

// Recebido pelo cliente que marcou como lido
socket.on("groupChatMarkedAsRead", (data) => {
  console.log("✅ Grupo marcado como lido:", data);
  // data = {
  //   groupChatId: "group-uuid",
  //   unreadCount: 0,
  //   markedAt: "2025-01-27T15:30:00.000Z",
  //   markedBy: "user-uuid"
  // }
});

// Recebido por todos os membros do grupo (se estiverem online)
socket.on("groupChatMarkedAsRead", (data) => {
  console.log("👁️ Grupo marcado como lido por um membro:", data);
  // Atualizar UI para mostrar que as mensagens foram lidas
});
```

#### **Marcar Chat como Lido Quando Aberto**

```javascript
// Emitido pelo cliente quando abre o chat
socket.emit("markChatAsReadWhenOpened", {
  otherUserId: "user-uuid-destinatario",
});

// Recebido pelo cliente
socket.on("chatMarkedAsReadWhenOpened", (data) => {
  console.log("✅ Chat marcado como lido quando aberto:", data);
  // data = {
  //   chatId: "user1_user2",
  //   unreadCount: 0,
  //   markedAt: "2025-01-27T15:30:00.000Z",
  //   markedBy: "user-uuid",
  //   markedWhenOpened: true
  // }
});
```

#### **Marcar Grupo como Lido Quando Aberto**

```javascript
// Emitido pelo cliente quando abre o grupo
socket.emit("markGroupChatAsReadWhenOpened", {
  groupChatId: "group-uuid",
});

// Recebido pelo cliente
socket.on("groupChatMarkedAsReadWhenOpened", (data) => {
  console.log("✅ Grupo marcado como lido quando aberto:", data);
  // data = {
  //   groupChatId: "group-uuid",
  //   unreadCount: 0,
  //   markedAt: "2025-01-27T15:30:00.000Z",
  //   markedBy: "user-uuid",
  //   markedWhenOpened: true
  // }
});
```

### 🔧 **Eventos de Debug e Monitoramento (Refatorados)**

#### **Verificar Status da Conexão**

```javascript
// Emitido pelo cliente
socket.emit("getConnectionStatus");

// Recebido pelo cliente
socket.on("connectionStatus", (status) => {
  console.log("📊 Status da conexão:", status);
  // status = {
  //   userId: "user-uuid",
  //   personalRoom: "user-uuid",
  //   personalSocketCount: 1,
  //   groupRooms: [
  //     {
  //       roomId: "group-uuid",
  //       socketCount: 3,
  //       socketIds: ["socket1", "socket2", "socket3"]
  //     }
  //   ],
  //   totalRooms: 2
  // }
});
```

#### **Verificar Rooms Disponíveis**

```javascript
// Emitido pelo cliente
socket.emit("getRoomsInfo");

// Recebido pelo cliente
socket.on("roomsInfo", (rooms) => {
  console.log("🏠 Informações dos rooms:", rooms);
  // rooms = [
  //   {
  //     roomId: "user-uuid",
  //     connectedSockets: 1
  //   },
  //   {
  //     roomId: "group-uuid",
  //     connectedSockets: 3
  //   }
  // ]
});
```

### 🛡️ **Segurança e Rate Limiting (Refatorados)**

#### **Limites Implementados:**

- **Conexões por IP**: Máximo 5 conexões simultâneas
- **Mensagens por minuto**: Máximo 60 mensagens por usuário
- **Timeout de conexão**: 5 minutos de inatividade
- **Autenticação obrigatória**: JWT token válido

#### **Respostas de Erro:**

```javascript
socket.on("error", (error) => {
  console.error("❌ Erro:", error.message);
  // Possíveis erros:
  // - "Token de autenticação obrigatório"
  // - "Token JWT inválido ou expirado"
  // - "Falha na autenticação"
  // - "Muitas conexões simultâneas. Tente novamente em alguns minutos."
  // - "Muitas mensagens enviadas. Aguarde antes de enviar novamente."
  // - "Conteúdo da mensagem não pode estar vazio"
  // - "Mensagem muito longa. Máximo 2000 caracteres."
  // - "Not authorized to send message as this user"
  // - "Failed to send message"
  // - "Authentication required"
  // - "ID do usuário é obrigatório"
  // - "ID do grupo é obrigatório"
});
```

### 📊 **Logs Detalhados (Backend Refatorado)**

O backend agora gera logs detalhados para debug com melhor organização:

```
✅ User user-uuid connected with socket socket-uuid from IP 192.168.1.100 - Added to personal room
📨 Sending direct message: user1 → user2 | Content: "Olá! Como você está?"
✅ Direct message sent successfully: user1 → user2 | Emitted to rooms: [user2, user1]
📊 Connection status: Receiver user2 has 1 socket(s), Sender user1 has 1 socket(s)
✅ User user-uuid joined group chat group-uuid from IP 192.168.1.100
📨 Sending group message: User user1 → Group group-uuid | Content: "Olá pessoal!"
✅ Group message sent successfully: User user1 → Group group-uuid | Emitted to room: group-uuid
📊 Group connection status: Group group-uuid has 3 connected member(s)
✅ Chat marked as read successfully - User: user1, OtherUser: user2, UnreadCount: 0
✅ Group chat marked as read successfully - User: user1, GroupChat: group-uuid, UnreadCount: 0
```

### 🔄 **Fluxo Completo de Mensagem (Refatorado)**

#### **Chat Direto:**

1. **Conexão**: Usuário conecta → `ChatAuthenticationService` adiciona automaticamente ao room pessoal
2. **Envio**: `sendMessage` → `ChatWebSocketService` salva no banco → emite para rooms do sender e receiver
3. **Recebimento**: Todos os usuários nos rooms recebem a mensagem em tempo real

#### **Chat de Grupo:**

1. **Conexão**: Usuário conecta → `ChatAuthenticationService` adiciona automaticamente ao room pessoal
2. **Join**: `joinGroupChat` → `ChatWebSocketService` adiciona ao room do grupo
3. **Envio**: `sendGroupMessage` → `ChatWebSocketService` salva no banco → emite para room do grupo
4. **Recebimento**: Todos os membros conectados ao room recebem a mensagem

### 🧪 **Teste de Funcionamento (Refatorado)**

Para testar se está funcionando:

1. **Conecte dois usuários** em abas/dispositivos diferentes
2. **Verifique o status**: `socket.emit("getConnectionStatus")`
3. **Envie uma mensagem** e confirme que chega instantaneamente
4. **Monitore os logs** do backend para verificar as emissões

**Exemplo de teste:**

```javascript
// Cliente 1 (User A)
socket.emit("sendMessage", {
  senderId: "user-a-uuid",
  receiverId: "user-b-uuid",
  content: "Teste de mensagem em tempo real",
});

// Cliente 2 (User B) deve receber instantaneamente:
socket.on("receiveMessage", (msg) => {
  console.log("✅ Mensagem recebida em tempo real:", msg);
});
```

---

## Regras de Negócio

- **Mensagens diretas:** Endpoint unificado que suporta texto, imagem ou ambos
- **Mensagens em grupo:** Endpoints separados para texto e upload de imagem
- Mensagens podem conter texto e/ou imagem (upload ou URL)
- Só membros podem enviar mensagens em grupos
- Grupos podem ser públicos (entrada direta) ou privados (solicitação/convite)
- Papéis: ADMIN, MEMBER, etc.
- Limite de taxa para envio de mensagens e conexões simultâneas
- Todas as operações retornam mensagens claras de sucesso ou erro
- **Validação inteligente:** Mensagem deve conter texto OU imagem (não ambos vazios)

---

## Vantagens da Unificação

### ✅ **Simplicidade**

- **1 endpoint** para mensagens diretas em vez de 2
- **Detecção automática** de content-type (JSON ou multipart/form-data)
- **Mesma URL** para todos os casos de uso

### ✅ **Flexibilidade**

- **4 cenários** suportados em um único endpoint
- **Validação inteligente** (texto OU imagem obrigatório)
- **Upload híbrido** mantido (local → Cloudinary → R2)

### ✅ **Manutenibilidade**

- **Menos código** duplicado
- **1 lugar** para fazer mudanças
- **Menos bugs** potenciais

---

## ✅ **REFATORAÇÃO IMPLEMENTADA - Arquitetura Limpa**

### **🔧 Melhorias Arquiteturais:**

#### **1. ✅ SEPARAÇÃO DE RESPONSABILIDADES**

- **ChatMessagesGateway**: Apenas roteamento de eventos (~400 linhas)
- **ChatAuthenticationService**: Autenticação, rate limiting, conexões
- **ChatWebSocketService**: Lógica de negócio WebSocket, marcação de leitura

#### **2. ✅ INTERFACE COMPARTILHADA**

- **AuthenticatedSocket**: Interface única para todos os serviços
- Elimina duplicação de tipos e garante consistência

#### **3. ✅ BENEFÍCIOS DA REFATORAÇÃO**

| Aspecto | Antes | Depois |
|---------|-------|--------|
| **Linhas no Gateway** | 1042 | ~400 |
| **Responsabilidades** | 8+ | 1 (roteamento) |
| **Testabilidade** | Difícil | Fácil |
| **Manutenibilidade** | Baixa | Alta |
| **Reutilização** | Nenhuma | Alta |

### **🚀 Estrutura Final:**

```
chat-messages/
├── infrastructure/
│   ├── interfaces/
│   │   └── authenticated-socket.interface.ts    # Interface compartilhada
│   └── services/
│       ├── chat-authentication.service.ts       # Autenticação + Rate Limiting
│       └── chat-websocket.service.ts            # Lógica WebSocket
└── presentation/
    └── gateways/
        └── chat-messages.gateway.ts             # Roteamento (simplificado)
```

### **📊 Status Final:**

| Funcionalidade        | Status       | Detalhes                              |
| --------------------- | ------------ | ------------------------------------- |
| **Autenticação JWT**  | ✅ Funcional | Token obrigatório na conexão          |
| **Rooms Automáticos** | ✅ Funcional | Usuários adicionados automaticamente  |
| **Chats Diretos**     | ✅ Funcional | Mensagens em tempo real               |
| **Chats de Grupo**    | ✅ Funcional | Join manual + mensagens em tempo real |
| **Rate Limiting**     | ✅ Funcional | Proteção contra spam                  |
| **Logs Detalhados**   | ✅ Funcional | Debug completo                        |
| **Eventos de Debug**  | ✅ Funcional | Monitoramento em tempo real           |
| **Arquitetura Limpa** | ✅ Funcional | Separação de responsabilidades        |
| **Testabilidade**     | ✅ Funcional | Serviços isolados                     |
| **Manutenibilidade**  | ✅ Funcional | Código organizado e modular           |

### **🧪 Como Testar:**

1. **Conecte dois usuários** em abas diferentes
2. **Verifique status**: `socket.emit("getConnectionStatus")`
3. **Envie mensagem**: `socket.emit("sendMessage", {...})`
4. **Confirme recebimento** instantâneo
5. **Monitore logs** do backend

**O sistema agora está 100% funcional com arquitetura limpa e organizada!** 🎉

Se precisar de exemplos para outros fluxos ou detalhes de integração, solicite!