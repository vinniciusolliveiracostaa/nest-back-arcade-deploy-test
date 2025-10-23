# 🌐 WebSocket e Funcionalidades Realtime

## Visão Geral

A API Arcade Lunar utiliza WebSocket (Socket.IO) para funcionalidades em tempo real, principalmente no sistema de chat e notificações. Esta documentação detalha todos os eventos, payloads e fluxos de integração.

---

## 🔌 Configuração de Conexão

### Conectar ao WebSocket

```javascript
// Cliente JavaScript/TypeScript
import { io } from "socket.io-client";

const socket = io("ws://localhost:3000", {
  auth: {
    token: "seu-jwt-token-aqui",
  },
  transports: ["websocket", "polling"],
});

// Eventos de conexão
socket.on("connect", () => {
  console.log("Conectado ao WebSocket");
});

socket.on("disconnect", (reason) => {
  console.log("Desconectado:", reason);
});

socket.on("connect_error", (error) => {
  console.error("Erro de conexão:", error);
});
```

### Headers de Autenticação

```javascript
// Alternativa com headers customizados
const socket = io("ws://localhost:3000", {
  extraHeaders: {
    Authorization: "Bearer seu-jwt-token-aqui",
  },
});
```

---

## 📨 Eventos de Chat (Mensagens Diretas)

### Enviar Mensagem Direta

**Emitido pelo cliente:**

```javascript
socket.emit("send-direct-message", {
  receiverId: "user-id-destinatario",
  content: "Olá! Como você está?",
  messageType: "TEXT", // TEXT, IMAGE, FILE
});
```

**Recebido pelo destinatário:**

```javascript
socket.on("new-direct-message", (data) => {
  console.log("Nova mensagem direta:", data);
  // data = {
  //   id: 'message-id',
  //   senderId: 'user-id-remetente',
  //   receiverId: 'user-id-destinatario',
  //   content: 'Olá! Como você está?',
  //   messageType: 'TEXT',
  //   createdAt: '2024-01-15T10:30:00Z',
  //   sender: {
  //     id: 'user-id-remetente',
  //     username: 'usuario123',
  //     profileImage: 'url-da-imagem'
  //   }
  // }
});
```

### Enviar Imagem em Chat Direto

**Emitido pelo cliente:**

```javascript
socket.emit("send-direct-message", {
  receiverId: "user-id-destinatario",
  content: "base64-da-imagem-ou-url",
  messageType: "IMAGE",
  fileName: "foto.jpg",
});
```

### Marcar Mensagem como Lida

**Emitido pelo cliente:**

```javascript
socket.emit("mark-direct-message-read", {
  messageId: "message-id",
  senderId: "user-id-remetente",
});
```

**Recebido pelo remetente:**

```javascript
socket.on("direct-message-read", (data) => {
  console.log("Mensagem marcada como lida:", data);
  // data = {
  //   messageId: 'message-id',
  //   readBy: 'user-id-destinatario',
  //   readAt: '2024-01-15T10:35:00Z'
  // }
});
```

---

## 👥 Eventos de Chat em Grupo

### Entrar em Sala de Grupo

**Emitido pelo cliente:**

```javascript
socket.emit("join-group-chat", {
  groupChatId: "group-chat-id",
});
```

### Enviar Mensagem em Grupo

**Emitido pelo cliente:**

```javascript
socket.emit("send-group-message", {
  groupChatId: "group-chat-id",
  content: "Olá pessoal!",
  messageType: "TEXT",
});
```

**Recebido por todos os membros:**

```javascript
socket.on("new-group-message", (data) => {
  console.log("Nova mensagem no grupo:", data);
  // data = {
  //   id: 'message-id',
  //   groupChatId: 'group-chat-id',
  //   senderId: 'user-id-remetente',
  //   content: 'Olá pessoal!',
  //   messageType: 'TEXT',
  //   createdAt: '2024-01-15T10:30:00Z',
  //   sender: {
  //     id: 'user-id-remetente',
  //     username: 'usuario123',
  //     profileImage: 'url-da-imagem'
  //   }
  // }
});
```

### Adicionar Membro ao Grupo

**Emitido pelo admin:**

```javascript
socket.emit("add-group-member", {
  groupChatId: "group-chat-id",
  userId: "user-id-para-adicionar",
});
```

**Recebido pelo novo membro:**

```javascript
socket.on("added-to-group", (data) => {
  console.log("Adicionado ao grupo:", data);
  // data = {
  //   groupChatId: 'group-chat-id',
  //   groupName: 'Nome do Grupo',
  //   addedBy: 'user-id-admin',
  //   addedAt: '2024-01-15T10:30:00Z'
  // }
});
```

### Remover Membro do Grupo

**Emitido pelo admin:**

```javascript
socket.emit("remove-group-member", {
  groupChatId: "group-chat-id",
  userId: "user-id-para-remover",
});
```

**Recebido pelo membro removido:**

```javascript
socket.on("removed-from-group", (data) => {
  console.log("Removido do grupo:", data);
  // data = {
  //   groupChatId: 'group-chat-id',
  //   groupName: 'Nome do Grupo',
  //   removedBy: 'user-id-admin',
  //   removedAt: '2024-01-15T10:30:00Z'
  // }
});
```

### Sair do Grupo

**Emitido pelo cliente:**

```javascript
socket.emit("leave-group-chat", {
  groupChatId: "group-chat-id",
});
```

**Recebido pelos outros membros:**

```javascript
socket.on("member-left-group", (data) => {
  console.log("Membro saiu do grupo:", data);
  // data = {
  //   groupChatId: 'group-chat-id',
  //   userId: 'user-id-que-saiu',
  //   username: 'usuario123',
  //   leftAt: '2024-01-15T10:30:00Z'
  // }
});
```

---

## 🔔 Eventos de Notificações

### Nova Notificação

**Recebido pelo usuário:**

```javascript
socket.on("new-notification", (data) => {
  console.log("Nova notificação:", data);
  // data = {
  //   id: 'notification-id',
  //   targetId: 'user-id-destinatario',
  //   type: 'POST_LIKE', // POST_LIKE, COMMENT, FOLLOW, etc.
  //   title: 'Novo like no seu post',
  //   message: 'João curtiu seu post',
  //   data: {
  //     postId: 'post-id',
  //     userId: 'user-id-que-curtiu'
  //   },
  //   createdAt: '2024-01-15T10:30:00Z',
  //   read: false
  // }
});
```

### Notificação Marcada como Lida

**Emitido pelo cliente:**

```javascript
socket.emit("mark-notification-read", {
  notificationId: "notification-id",
});
```

---

## 📊 Eventos de Status Online

### Usuário Online

**Recebido por seguidores:**

```javascript
socket.on("user-online", (data) => {
  console.log("Usuário ficou online:", data);
  // data = {
  //   userId: 'user-id',
  //   username: 'usuario123',
  //   onlineAt: '2024-01-15T10:30:00Z'
  // }
});
```

### Usuário Offline

**Recebido por seguidores:**

```javascript
socket.on("user-offline", (data) => {
  console.log("Usuário ficou offline:", data);
  // data = {
  //   userId: 'user-id',
  //   username: 'usuario123',
  //   offlineAt: '2024-01-15T10:30:00Z'
  // }
});
```

---

## 🛠️ Eventos de Sistema

### Erro de Autenticação

**Recebido pelo cliente:**

```javascript
socket.on("auth-error", (data) => {
  console.error("Erro de autenticação:", data);
  // data = {
  //   message: 'Token inválido ou expirado',
  //   code: 'AUTH_ERROR'
  // }
});
```

### Manutenção

**Recebido pelo cliente:**

```javascript
socket.on("maintenance", (data) => {
  console.log("Servidor em manutenção:", data);
  // data = {
  //   message: 'Servidor em manutenção',
  //   estimatedTime: '30 minutos'
  // }
});
```

---

## 📱 Exemplo de Integração Mobile (React Native)

```javascript
import { io } from "socket.io-client";

class WebSocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
  }

  connect(token) {
    this.socket = io("ws://localhost:3000", {
      auth: { token },
      transports: ["websocket"],
    });

    this.setupEventListeners();
  }

  setupEventListeners() {
    this.socket.on("connect", () => {
      this.isConnected = true;
      console.log("WebSocket conectado");
    });

    this.socket.on("disconnect", () => {
      this.isConnected = false;
      console.log("WebSocket desconectado");
    });

    // Chat direto
    this.socket.on("new-direct-message", this.handleNewDirectMessage);
    this.socket.on("direct-message-read", this.handleMessageRead);

    // Chat em grupo
    this.socket.on("new-group-message", this.handleNewGroupMessage);
    this.socket.on("added-to-group", this.handleAddedToGroup);
    this.socket.on("removed-from-group", this.handleRemovedFromGroup);

    // Notificações
    this.socket.on("new-notification", this.handleNewNotification);
  }

  // Métodos para enviar eventos
  sendDirectMessage(receiverId, content, messageType = "TEXT") {
    this.socket.emit("send-direct-message", {
      receiverId,
      content,
      messageType,
    });
  }

  joinGroupChat(groupChatId) {
    this.socket.emit("join-group-chat", { groupChatId });
  }

  sendGroupMessage(groupChatId, content, messageType = "TEXT") {
    this.socket.emit("send-group-message", {
      groupChatId,
      content,
      messageType,
    });
  }

  // Handlers de eventos
  handleNewDirectMessage = (data) => {
    // Atualizar estado da aplicação
    // Mostrar notificação push
    // Atualizar lista de mensagens
  };

  handleNewNotification = (data) => {
    // Mostrar notificação push
    // Atualizar badge de notificações
  };

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }
}

export default new WebSocketService();
```

---

## 🌐 Exemplo de Integração Web (React)

```javascript
import { useEffect, useState } from "react";
import { io } from "socket.io-client";

const useWebSocket = (token) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState([]);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!token) return;

    const newSocket = io("ws://localhost:3000", {
      auth: { token },
      transports: ["websocket"],
    });

    newSocket.on("connect", () => {
      setIsConnected(true);
      console.log("Conectado ao WebSocket");
    });

    newSocket.on("disconnect", () => {
      setIsConnected(false);
      console.log("Desconectado do WebSocket");
    });

    newSocket.on("new-direct-message", (data) => {
      setMessages((prev) => [...prev, data]);
    });

    newSocket.on("new-notification", (data) => {
      setNotifications((prev) => [data, ...prev]);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, [token]);

  const sendMessage = (receiverId, content) => {
    if (socket && isConnected) {
      socket.emit("send-direct-message", {
        receiverId,
        content,
        messageType: "TEXT",
      });
    }
  };

  return {
    socket,
    isConnected,
    messages,
    notifications,
    sendMessage,
  };
};

export default useWebSocket;
```

---

## ⚠️ Tratamento de Erros

### Reconexão Automática

```javascript
const socket = io("ws://localhost:3000", {
  auth: { token },
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
});

socket.on("reconnect", (attemptNumber) => {
  console.log(`Reconectado após ${attemptNumber} tentativas`);
});

socket.on("reconnect_error", (error) => {
  console.error("Erro na reconexão:", error);
});

socket.on("reconnect_failed", () => {
  console.error("Falha na reconexão após todas as tentativas");
});
```

### Timeout e Heartbeat

```javascript
const socket = io("ws://localhost:3000", {
  auth: { token },
  timeout: 20000,
  pingTimeout: 60000,
  pingInterval: 25000,
});
```

---

## 🔒 Segurança

### Validação de Token

- Todos os eventos exigem token JWT válido
- Tokens são validados a cada conexão
- Conexões sem token válido são rejeitadas

### Rate Limiting

- Limite de eventos por segundo por usuário
- Proteção contra spam de mensagens
- Bloqueio temporário em caso de abuso

### Sanitização de Dados

- Todos os payloads são validados
- Conteúdo malicioso é filtrado
- Tamanho máximo de mensagens é limitado

---

## 📋 Checklist de Implementação

- [ ] Configurar Socket.IO no cliente
- [ ] Implementar autenticação com JWT
- [ ] Configurar handlers de eventos
- [ ] Implementar reconexão automática
- [ ] Adicionar tratamento de erros
- [ ] Testar em diferentes cenários de rede
- [ ] Implementar notificações push (mobile)
- [ ] Configurar logging de eventos
- [ ] Implementar rate limiting
- [ ] Testar performance com muitos usuários

---

Para mais detalhes sobre endpoints específicos, consulte:

- **[CHAT.md](src/modules/chat-messages/CHAT.md)** - Documentação completa do módulo de chat
- **[API_DOCUEMNTATION.md](../API_DOCUEMNTATION.md)** - Documentação geral da API
