# 📚 Índice de Documentação dos Módulos da API

## Visão Geral

Este índice lista todos os módulos da API Arcade Lunar com suas respectivas documentações detalhadas. Cada módulo possui um arquivo `.md` próprio com exemplos, regras de negócio, endpoints e integração.

---

## 🔐 Autenticação e Usuários

### [AUTH.md](src/modules/auth/AUTH.md)
**Módulo:** `auth`  
**Descrição:** Login, registro, verificação de e-mail, recuperação de senha, logout e renovação de tokens.  
**Endpoints:** 9 endpoints (login, register, verify-email, logout, refresh-token, etc.)  
**Autenticação:** Mista (público + protegido)

### [USERS.md](src/modules/user/USERS.md)
**Módulo:** `users`  
**Descrição:** Gerenciamento de perfis, busca avançada, upload de imagens, alteração de senha e exclusão de conta.  
**Endpoints:** 13 endpoints (perfil, busca, upload, senha, etc.)  
**Autenticação:** Protegido (JWT)

---

## 📝 Conteúdo e Interação

### [POSTS.md](src/modules/posts/POSTS.md)
**Módulo:** `posts`  
**Descrição:** Criação, visualização, edição, exclusão, curtidas e comentários em posts. Feeds personalizados, globais e por comunidade.  
**Endpoints:** 18 endpoints (feeds, CRUD, curtidas, comentários)  
**Autenticação:** Protegido (JWT)

### [FOLLOW.md](src/modules/follow/FOLLOW.md)
**Módulo:** `follow`  
**Descrição:** Seguir/deixar de seguir usuários, listar seguidores, seguidos, seguidores mútuos e verificar relações.  
**Endpoints:** 6 endpoints (follow, unfollow, listagens, verificação)  
**Autenticação:** Protegido (JWT)

---

## 💬 Comunicação

### [CHAT.md](src/modules/chat-messages/CHAT.md)
**Módulo:** `chat-messages`  
**Descrição:** Sistema completo de mensagens diretas e em grupo, com upload de imagens, WebSocket e controle de membros.  
**Endpoints:** 4 endpoints (mensagens diretas) + 18 endpoints (grupos)  
**Autenticação:** Protegido (JWT)  
**Realtime:** WebSocket (Socket.IO)

### [COMMUNITIES.md](src/modules/community/COMMUNITIES.md)
**Módulo:** `community`  
**Descrição:** Criação, gerenciamento e participação em comunidades temáticas, com upload de imagem, controle de membros e solicitações de entrada.  
**Endpoints:** 15 endpoints (CRUD, membros, join requests, upload)  
**Autenticação:** Protegido (JWT)

---

## 🔔 Notificações e Sistema

### [NOTIFICATIONS.md](src/modules/notifications/NOTIFICATIONS.md)
**Módulo:** `notifications`  
**Descrição:** Criação, listagem, marcação como lida, ações em lote e exclusão de notificações.  
**Endpoints:** 6 endpoints (CRUD, bulk actions)  
**Autenticação:** Protegido (JWT)

### [STORE.md](src/modules/store/STORE.md)
**Módulo:** `store`  
**Descrição:** Loja virtual com itens, compras, inventário, analytics e gerenciamento administrativo.  
**Endpoints:** 10 endpoints (itens, compras, analytics)  
**Autenticação:** Protegido (JWT) + Admin

### [TOKENS.md](src/modules/tokens/TOKENS.md)
**Módulo:** `tokens`  
**Descrição:** Compra, gasto, consulta de saldo e histórico de transações de tokens.  
**Endpoints:** 4 endpoints (purchase, spend, balance, transactions)  
**Autenticação:** Protegido (JWT)

---

## 🛡️ Segurança e Administração

### [SECURITY.md](src/modules/security/SECURITY.md)
**Módulo:** `security`  
**Descrição:** Sistema completo de segurança com dashboard, bloqueio de IP, regras, logs, analytics e notificações para administradores.  
**Endpoints:** 23 endpoints (dashboard, rules, logs, analytics, notifications)  
**Autenticação:** Protegido (JWT) + Admin

---

## 📊 Estatísticas Gerais

| Módulo | Endpoints | Autenticação | Realtime |
|--------|-----------|--------------|----------|
| **auth** | 9 | Mista | ❌ |
| **users** | 13 | JWT | ❌ |
| **posts** | 18 | JWT | ❌ |
| **follow** | 6 | JWT | ❌ |
| **chat-messages** | 22 | JWT | ✅ |
| **community** | 15 | JWT | ❌ |
| **notifications** | 6 | JWT | ❌ |
| **store** | 10 | JWT + Admin | ❌ |
| **tokens** | 4 | JWT | ❌ |
| **security** | 23 | JWT + Admin | ❌ |

**Total:** 126 endpoints documentados

---

## 🔗 Documentação Principal

- **[API_DOCUEMNTATION.md](../API_DOCUEMNTATION.md)** - Documentação completa da API (132 endpoints)
- **[README.md](../README.md)** - Visão geral do projeto

---

## 📋 Como Usar

1. **Para desenvolvedores:** Use os arquivos individuais para entender cada módulo
2. **Para integração:** Consulte `API_DOCUEMNTATION.md` para visão geral
3. **Para WebSocket:** Veja `CHAT.md` para eventos realtime
4. **Para admin:** Consulte `SECURITY.md` e `STORE.md` para funcionalidades administrativas

---

## 🚀 Próximos Passos

- [ ] Documentação de módulos auxiliares (cloudinarys, shared)
- [ ] Exemplos de integração mobile/web
- [ ] Diagramas de fluxo
- [ ] Documentação multilíngue

---

Se precisar de detalhes específicos de algum módulo, consulte o arquivo correspondente ou solicite exemplos adicionais! 