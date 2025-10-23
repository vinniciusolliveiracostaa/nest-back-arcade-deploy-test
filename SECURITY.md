# 🛡️ Sistema de Segurança - Firewall Avançado

Este documento descreve o sistema de segurança implementado na aplicação NestJS, que funciona como um firewall robusto com múltiplas camadas de proteção.

## 📋 Funcionalidades Implementadas

### 1. Middleware de Segurança
- ✅ Interceptação e análise de todas as requisições
- ✅ Detecção em tempo real de ameaças
- ✅ Headers de segurança automáticos
- ✅ Sanitização de logs para proteger dados sensíveis

### 2. Sistema de Detecção de Ameaças
- ✅ **SQL Injection**: Detecta tentativas de injeção SQL
- ✅ **XSS (Cross-Site Scripting)**: Identifica scripts maliciosos
- ✅ **Path Traversal**: Previne acesso a arquivos do sistema
- ✅ **User Agents Suspeitos**: Monitora bots e ferramentas de ataque
- ✅ **Padrões de Ataque Comuns**: Detecta comandos maliciosos

### 3. Rate Limiting Inteligente
- ✅ Múltiplas janelas de tempo (1min, 15min, 1h)
- ✅ Rate limiting mais rigoroso para IPs suspeitos
- ✅ Rate limiting global básico com Express
- ✅ Proteção contra ataques DDoS

### 4. Gerenciamento de IPs
- ✅ **Blocklist Automática**: IPs maliciosos são bloqueados automaticamente
- ✅ **Watchlist**: Monitoramento de IPs suspeitos
- ✅ **Bloqueio Temporário**: Bloqueios expiram automaticamente
- ✅ **Limpeza Automática**: Remove entradas antigas

### 5. Logging e Monitoramento
- ✅ Log detalhado de todas as ameaças
- ✅ Estatísticas em tempo real
- ✅ Exportação de logs (JSON/CSV)
- ✅ Dashboard de segurança
- ✅ Alertas para ameaças críticas

### 6. Headers de Segurança
- ✅ **Helmet**: Headers de segurança automáticos
- ✅ **CSP (Content Security Policy)**: Previne XSS
- ✅ **CORS**: Configuração restritiva de origens
- ✅ **Compressão**: Otimização de resposta

## 🚀 Como Usar

### 1. Instalação das Dependências

```bash
npm install
```

### 2. Configuração das Variáveis de Ambiente

Copie o arquivo `.env.example` para `.env` e configure:

```bash
cp .env.example .env
```

### 3. Iniciar a Aplicação

```bash
npm run start:dev
```

## 📊 API Endpoints de Segurança

Todos os endpoints estão protegidos por autenticação JWT.

### Dashboard e Estatísticas
- `GET /security/dashboard` - Dashboard completo
- `GET /security/stats` - Estatísticas de segurança
- `GET /security/health` - Health check do sistema

### Gerenciamento de Regras
- `GET /security/rules` - Listar regras de segurança
- `POST /security/rules` - Adicionar nova regra
- `DELETE /security/rules/:id` - Remover regra
- `POST /security/rules/:id/toggle` - Ativar/desativar regra

### Gerenciamento de IPs
- `GET /security/blocked-ips` - Listar IPs bloqueados
- `GET /security/watchlist` - Listar IPs na watchlist
- `POST /security/block-ip` - Bloquear IP manualmente
- `DELETE /security/blocked-ips/:ip` - Desbloquear IP
- `DELETE /security/blocked-ips` - Limpar todos os bloqueados

### Logs e Análises
- `GET /security/logs` - Buscar logs com filtros
- `GET /security/logs/recent` - Logs recentes
- `GET /security/logs/by-ip/:ip` - Logs por IP
- `GET /security/logs/export` - Exportar logs
- `GET /security/analyze-ip/:ip` - Análise detalhada de IP

## 🔧 Configuração Avançada

### Adicionar Nova Regra de Segurança

```javascript
POST /security/rules
{
  "name": "Minha Regra Personalizada",
  "pattern": "malicious_pattern",
  "action": "block", // "block", "log", "rate_limit"
  "severity": "high", // "low", "medium", "high", "critical"
  "enabled": true
}
```

### Bloquear IP Manualmente

```javascript
POST /security/block-ip
{
  "ip": "192.168.1.100",
  "reason": "Atividade suspeita detectada",
  "durationSeconds": 3600 // Opcional: bloqueio temporário
}
```

## 🛠️ Personalização

### 1. Modificar Regras Padrão

Edite o arquivo `src/security/security.service.ts` na função `initializeDefaultRules()`.

### 2. Configurar Rate Limiting

Modifique `src/security/security.module.ts` para ajustar os limites:

```typescript
ThrottlerModule.forRoot([
  {
    name: 'short',
    ttl: 60000, // 1 minuto
    limit: 10,  // 10 requests por minuto
  },
  // ... outras configurações
])
```

### 3. Adicionar Alertas Personalizados

Implemente `sendCriticalThreatAlert()` em `src/security/services/security-logger.service.ts`.

## 📈 Monitoramento

### Métricas Disponíveis
- Total de ameaças detectadas
- Requisições bloqueadas
- IPs na blocklist e watchlist
- Distribuição por tipo de ameaça
- Top atacantes por IP

### Dashboard em Tempo Real
Acesse `GET /security/dashboard` para obter dados do dashboard:

```javascript
{
  "stats": {
    "totalThreats": 150,
    "blockedRequests": 45,
    "threatsToday": 12,
    "blockedIps": 8,
    "watchlistIps": 15
  },
  "recentThreats": [...],
  "threatsByDay": [...],
  "severityDistribution": {...},
  "typeDistribution": {...}
}
```

## 🔒 Níveis de Severidade

- **LOW**: Atividades suspeitas menores
- **MEDIUM**: Tentativas de ataque moderadas
- **HIGH**: Ataques direcionados
- **CRITICAL**: Ameaças sérias que exigem ação imediata

## ⚠️ Ações Automáticas

### Quando uma ameaça é detectada:
1. **Log**: Sempre registrado
2. **Block**: IP bloqueado imediatamente (para ameaças críticas)
3. **Rate Limit**: IP adicionado à watchlist para monitoramento

### Limpeza Automática:
- IPs bloqueados temporariamente são removidos quando expiram
- Watchlist é limpa a cada 24 horas
- Logs são mantidos por 30 dias

## 🚨 Alertas e Notificações

Para ameaças críticas, o sistema pode ser configurado para enviar:
- Emails de alerta
- Webhooks para sistemas externos
- Notificações Slack/Discord
- Logs estruturados para SIEM

## 📝 Logs de Exemplo

```json
{
  "id": "sec_1703123456789_abc123",
  "timestamp": "2023-12-21T10:30:00.000Z",
  "ip": "192.168.1.100",
  "userAgent": "Mozilla/5.0...",
  "threatType": "SQL Injection Detection",
  "severity": "critical",
  "blocked": true,
  "details": {
    "url": "/api/users",
    "method": "POST",
    "body": "...",
    "headers": "..."
  }
}
```

## 🛡️ Considerações de Segurança

1. **Falsos Positivos**: Monitore e ajuste regras conforme necessário
2. **Performance**: O sistema é otimizado, mas monitore latência
3. **Bypass**: Considere implementar validações adicionais no banco
4. **Logs Sensíveis**: Headers de autenticação são automaticamente redacted

## 🔄 Manutenção

### Comandos Úteis:
- Limpar logs: `DELETE /security/logs`
- Limpar blocklist: `DELETE /security/blocked-ips`
- Limpar watchlist: `DELETE /security/watchlist`
- Health check: `GET /security/health`

## 🆘 Troubleshooting

### Problema: Muitos falsos positivos
**Solução**: Ajuste as regras de detecção ou desative regras específicas

### Problema: Performance lenta
**Solução**: Verifique se há muitos IPs na watchlist ou regras complexas

### Problema: Logs não aparecem
**Solução**: Verifique se o middleware está aplicado corretamente

---

🔐 **Este sistema de segurança fornece proteção robusta contra a maioria dos ataques web comuns. Continue monitorando e ajustando conforme necessário para sua aplicação específica.** 