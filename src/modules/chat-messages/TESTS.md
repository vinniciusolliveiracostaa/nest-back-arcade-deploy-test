# 🧪 **Testes do Módulo de Chat Direto**

## **Visão Geral**

Este documento descreve a estratégia de testes implementada para o módulo de chat direto, cobrindo todos os aspectos desde testes unitários até testes de performance.

## **📁 Estrutura de Testes**

```
src/modules/chat-messages/
├── application/use-cases/__tests__/
│   ├── send-message.use-case.spec.ts
│   ├── mark-chat-as-read.use-case.spec.ts
│   └── get-messages.use-case.spec.ts
├── application/services/__tests__/
│   ├── direct-message.service.spec.ts
│   ├── chat-overview.service.spec.ts
│   └── unread-counter.service.spec.ts
├── presentation/controllers/__tests__/
│   └── direct-chat.controller.spec.ts
├── presentation/dtos/__tests__/
│   ├── send-direct-message.dto.spec.ts
│   └── mark-as-read.dto.spec.ts
├── __tests__/
│   ├── direct-chat.integration.spec.ts
│   └── chat-performance.spec.ts
└── TESTS.md

test/
└── chat-messages.e2e-spec.ts

scripts/
└── test-chat.sh
```

## **🎯 Tipos de Testes**

### **1. Testes Unitários**

#### **Use Cases (`application/use-cases/__tests__/`)**

- **`send-message.use-case.spec.ts`**

  - ✅ Envio de mensagens com texto
  - ✅ Envio de mensagens com imagem
  - ✅ Tratamento de erros do repository
  - ✅ Validação de entrada
  - ✅ Integração com repository

- **`mark-chat-as-read.use-case.spec.ts`**

  - ✅ Marcação de mensagens como lidas
  - ✅ Contagem de não lidas atualizada
  - ✅ Geração de chat key
  - ✅ Tratamento de erros
  - ✅ Ordenação de usuários

- **`get-messages.use-case.spec.ts`**
  - ✅ Busca de mensagens entre usuários
  - ✅ Filtros de busca por texto
  - ✅ Filtros por data
  - ✅ Paginação
  - ✅ Ordenação por data
  - ✅ Estatísticas de conversa

#### **Services (`application/services/__tests__/`)**

- **`direct-message.service.spec.ts`**

  - ✅ Envio de mensagens com texto
  - ✅ Envio de mensagens com imagem
  - ✅ Tratamento de erros de banco
  - ✅ Invalidação assíncrona de cache
  - ✅ Transações de banco de dados

- **`chat-overview.service.spec.ts`**

  - ✅ Cache hit/miss scenarios
  - ✅ Queries otimizadas do banco
  - ✅ Fallback para cache em caso de erro
  - ✅ Performance de queries raw

- **`unread-counter.service.spec.ts`**
  - ✅ Incremento de contadores existentes
  - ✅ Criação de novos contadores
  - ✅ Fallback para cache em caso de erro
  - ✅ Atualização assíncrona de cache

#### **Controllers (`presentation/controllers/__tests__/`)**

- **`direct-chat.controller.spec.ts`**
  - ✅ Endpoints HTTP de envio de mensagens
  - ✅ Upload de imagens
  - ✅ Validação de DTOs
  - ✅ Tratamento de erros
  - ✅ Envio por username

#### **DTOs (`presentation/dtos/__tests__/`)**

- **`send-direct-message.dto.spec.ts`**

  - ✅ Validação de UUIDs
  - ✅ Validação de conteúdo
  - ✅ Validação de URLs de imagem
  - ✅ Regras de negócio (conteúdo ou imagem)

- **`mark-as-read.dto.spec.ts`**
  - ✅ Validação de UUIDs obrigatórios
  - ✅ Formato de UUID válido

### **2. Testes de Integração**

#### **`direct-chat.integration.spec.ts`**

- ✅ Fluxo completo de envio de mensagens
- ✅ Integração entre services e controllers
- ✅ Validação de DTOs em contexto real
- ✅ Interação com banco de dados
- ✅ Cache em cenários reais

### **3. Testes de Performance**

#### **`chat-performance.spec.ts`**

- ✅ Performance de cache vs banco
- ✅ Operações concorrentes
- ✅ Invalidação eficiente de cache
- ✅ Queries otimizadas
- ✅ Tratamento de falhas com fallback
- ✅ Transações de banco

### **4. Testes E2E**

#### **`test/chat-messages.e2e-spec.ts`**

- ✅ Fluxos completos de usuário
- ✅ Endpoints HTTP reais
- ✅ Integração com banco de dados
- ✅ Validação de respostas
- ✅ Cenários de erro
- ✅ Fluxo completo: enviar → overview → marcar como lido

## **🚀 Execução dos Testes**

### **Executar Todos os Testes**

```bash
# Usando o script automatizado
./scripts/test-chat.sh

# Ou manualmente
npm test -- --testPathPattern="chat-messages"
```

### **Executar Testes Específicos**

```bash
# Apenas testes de use cases
npm test -- --testPathPattern="chat-messages/application/use-cases/__tests__"

# Apenas testes unitários
npm test -- --testPathPattern="chat-messages/application/services/__tests__"

# Apenas testes de controllers
npm test -- --testPathPattern="chat-messages/presentation/controllers/__tests__"

# Apenas testes de DTOs
npm test -- --testPathPattern="chat-messages/presentation/dtos/__tests__"

# Apenas testes de integração
npm test -- --testPathPattern="chat-messages/__tests__/direct-chat.integration"

# Apenas testes de performance
npm test -- --testPathPattern="chat-messages/__tests__/chat-performance"

# Apenas testes e2e
npm run test:e2e -- --testPathPattern="chat-messages.e2e"
```

### **Executar com Cobertura**

```bash
npm test -- --testPathPattern="chat-messages" --coverage --coverageDirectory=coverage/chat
```

## **📊 Métricas de Cobertura**

### **Cobertura Alvo**

- **Use Cases**: 95%+
- **Services**: 95%+
- **Controllers**: 90%+
- **DTOs**: 100%
- **Integração**: 85%+
- **Performance**: 80%+
- **E2E**: 90%+

### **Cenários Cobertos**

#### **Use Cases**

- ✅ Casos de sucesso
- ✅ Casos de erro
- ✅ Validação de entrada
- ✅ Integração com repositories
- ✅ Regras de negócio

#### **Services**

- ✅ Casos de sucesso
- ✅ Casos de erro
- ✅ Fallbacks de cache
- ✅ Operações assíncronas
- ✅ Transações de banco

#### **Controllers**

- ✅ Endpoints HTTP
- ✅ Validação de entrada
- ✅ Upload de arquivos
- ✅ Tratamento de erros
- ✅ Autenticação

#### **DTOs**

- ✅ Validação de campos obrigatórios
- ✅ Validação de formatos (UUID, URL)
- ✅ Validação de tamanhos
- ✅ Regras de negócio

#### **Integração**

- ✅ Fluxos completos
- ✅ Interação entre camadas
- ✅ Persistência de dados
- ✅ Cache em contexto real

#### **Performance**

- ✅ Cache vs banco
- ✅ Operações concorrentes
- ✅ Tratamento de falhas
- ✅ Otimizações de query

#### **E2E**

- ✅ Cenários de usuário real
- ✅ Endpoints completos
- ✅ Validação de respostas
- ✅ Fluxos de negócio

## **🔧 Configuração de Testes**

### **Dependências**

```json
{
  "@nestjs/testing": "^10.0.0",
  "supertest": "^6.3.0",
  "class-validator": "^0.14.0",
  "jest": "^29.0.0"
}
```

### **Configuração Jest**

```javascript
// jest.config.js
module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/src", "<rootDir>/test"],
  testMatch: ["**/__tests__/**/*.spec.ts", "**/*.e2e-spec.ts"],
  transform: {
    "^.+\\.ts$": "ts-jest",
  },
  collectCoverageFrom: [
    "src/modules/chat-messages/**/*.ts",
    "!src/modules/chat-messages/**/*.dto.ts",
    "!src/modules/chat-messages/**/*.entity.ts",
  ],
};
```

## **🐛 Debugging de Testes**

### **Executar Teste Específico**

```bash
# Executar apenas um teste
npm test -- --testNamePattern="should send a direct message successfully"

# Executar com debug
npm test -- --testPathPattern="send-message.use-case.spec.ts" --verbose
```

### **Logs de Debug**

```typescript
// Adicionar logs em testes
console.log("Repository calls:", chatMessageRepository.sendMessage.mock.calls);
console.log("Cache calls:", cacheService.getChatOverview.mock.calls);
```

## **📈 Monitoramento de Performance**

### **Métricas Monitoradas**

- ⏱️ **Tempo de resposta**: < 100ms para cache, < 500ms para banco
- 🔄 **Taxa de cache hit**: > 80%
- 💾 **Uso de memória**: < 50MB por operação
- 🗄️ **Queries de banco**: < 3 queries por operação

### **Alertas de Performance**

```typescript
// Exemplo de teste de performance
it("should complete within performance threshold", async () => {
  const startTime = Date.now();
  await useCase.execute(input);
  const duration = Date.now() - startTime;

  expect(duration).toBeLessThan(100); // 100ms threshold
});
```

## **🔄 CI/CD Integration**

### **GitHub Actions**

```yaml
# .github/workflows/test-chat.yml
name: Chat Tests
on: [push, pull_request]
jobs:
  test-chat:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: "18"
      - run: npm ci
      - run: ./scripts/test-chat.sh
      - uses: codecov/codecov-action@v3
        with:
          file: ./coverage/chat/lcov.info
```

## **📝 Checklist de Qualidade**

### **Antes do Commit**

- [ ] Todos os testes de use cases passam
- [ ] Todos os testes unitários passam
- [ ] Todos os testes de integração passam
- [ ] Cobertura de código > 90%
- [ ] Testes de performance passam
- [ ] Testes e2e passam
- [ ] Documentação atualizada

### **Antes do Deploy**

- [ ] Testes em ambiente de staging
- [ ] Validação de performance
- [ ] Testes de carga
- [ ] Validação de cache
- [ ] Monitoramento configurado

## **🎯 Próximos Passos**

### **Melhorias Planejadas**

1. **Testes de WebSocket**

   - Testes de conexão real-time
   - Testes de eventos
   - Testes de desconexão/reconexão

2. **Testes de Carga**

   - Simulação de múltiplos usuários
   - Testes de concorrência
   - Testes de limite de rate

3. **Testes de Segurança**

   - Testes de autenticação
   - Testes de autorização
   - Testes de validação de entrada

4. **Testes de Cache Avançados**

   - Testes de expiração
   - Testes de eviction
   - Testes de distribuição

5. **Testes de Use Cases Adicionais**
   - Testes de group chat use cases
   - Testes de notificações
   - Testes de busca avançada

---

**📞 Suporte**: Para dúvidas sobre testes, consulte a documentação ou abra uma issue no repositório.
