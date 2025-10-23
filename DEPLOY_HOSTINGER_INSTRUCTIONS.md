# 🚀 Instruções de Deploy - VPS Hostinger

## ✅ Correções Já Realizadas

### 1. **docker-compose.yaml** - CORRIGIDO ✅
- ✅ Alterado `env_file` de `.env` para `.env.production`
- ✅ Corrigido `NODE_ENV` de `development` para `production`
- ✅ Corrigido erro de sintaxe no volume `app-logs`
- ✅ Adicionado `postgres` nas dependências

### 2. **.env.production** - ATUALIZADO ✅
- ✅ Configurado CORS para IP do VPS: `72.60.6.141`
- ✅ Configurado `LOCAL_UPLOAD_BASE_URL` com IP correto
- ✅ Mantido configuração do Redis para container Docker
- ✅ Documentado configurações necessárias

---

## ⚠️ PRÓXIMOS PASSOS OBRIGATÓRIOS

### 🗄️ **PASSO 1: Configurar Banco de Dados PostgreSQL**

Você tem **2 OPÇÕES**:

#### **OPÇÃO A: Usar PostgreSQL via Docker (Recomendado para começar)**
O `docker-compose.yaml` já está configurado com PostgreSQL. Use esta opção se:
- Quer tudo rodando no mesmo servidor
- Está confortável em gerenciar backups manualmente

**✅ Não precisa fazer nada! O banco já está configurado no docker-compose.yaml**

Credenciais atuais no `.env.production`:
```env
DATABASE_URL=postgresql://postgres:123654@postgres:5432/arcade_lunar
```

#### **OPÇÃO B: Usar PostgreSQL gerenciado da Hostinger**
Se a Hostinger oferece PostgreSQL gerenciado, você precisa:

1. **Acessar o Painel da Hostinger:**
   - Login: https://hpanel.hostinger.com
   - Ir em: Databases > PostgreSQL

2. **Criar/Obter credenciais do banco:**
   - Nome do banco: `u949150_arcade` (exemplo)
   - Usuário: `u949150_user` (exemplo)
   - Senha: [obtida no painel]
   - Host: `srv949150.hstgr.cloud` ou o fornecido
   - Porta: `5432` (padrão)

3. **Atualizar `.env.production`:**
   ```env
   DATABASE_URL=postgresql://u949150_user:SUA_SENHA@srv949150.hstgr.cloud:5432/u949150_arcade
   ```

4. **Remover `postgres` do docker-compose.yaml:**
   Comentar ou remover as linhas 56-69 do `docker-compose.yaml`

---

### 🔐 **PASSO 2: Configurar Firewall do VPS**

**IMPORTANTE para Segurança!**

```bash
# Conectar no VPS via SSH
ssh root@72.60.6.141
# Senha: hP5NoI2IWDtlQE'u(9z/

# Configurar firewall (UFW)
sudo ufw allow 22/tcp      # SSH
sudo ufw allow 3001/tcp    # API
sudo ufw allow 80/tcp      # HTTP (se usar Nginx)
sudo ufw allow 443/tcp     # HTTPS (se usar Nginx)
sudo ufw enable
```

**⚠️ NÃO exponha as portas:**
- `5432` (PostgreSQL) - Deixar apenas interna
- `6379` (Redis) - Deixar apenas interna

---

### 🚀 **PASSO 3: Build e Deploy**

No VPS, execute:

```bash
# 1. Navegar até o projeto
cd /home/jadsonmattos/projects/nest-back-arcade

# 2. Fazer pull das últimas mudanças
git pull origin production

# 3. Parar containers antigos (se houver)
docker-compose down

# 4. Limpar imagens antigas
docker system prune -a -f

# 5. Build das imagens (sem cache para garantir atualização)
docker-compose build --no-cache

# 6. Subir os serviços
docker-compose up -d

# 7. Ver logs em tempo real
docker-compose logs -f arcade-lunar-api
```

---

### 📊 **PASSO 4: Verificar Status**

```bash
# Ver containers rodando
docker-compose ps

# Ver logs da API
docker-compose logs -f arcade-lunar-api

# Ver logs do banco
docker-compose logs -f postgres

# Ver logs do Redis
docker-compose logs -f redis

# Verificar health da API
curl http://localhost:3001/health

# Testar do exterior
curl http://72.60.6.141:3001/health
```

**Resposta esperada:**
```json
{
  "status": "ok",
  "timestamp": "2025-10-09T..."
}
```

---

## 🔍 Verificações Importantes

### ✅ Checklist de Verificação:

- [ ] Containers estão rodando: `docker-compose ps`
- [ ] API responde em: `http://72.60.6.141:3001/health`
- [ ] Banco de dados conectado (ver logs)
- [ ] Redis conectado (ver logs)
- [ ] Firewall configurado
- [ ] CORS configurado para frontend

---

## 🐛 Troubleshooting

### **Problema: Container não inicia**
```bash
# Ver logs detalhados
docker-compose logs arcade-lunar-api

# Ver status do container
docker-compose ps

# Entrar no container (se estiver rodando)
docker-compose exec arcade-lunar-api sh
```

### **Problema: Erro de conexão com banco**
```bash
# Verificar se postgres está rodando
docker-compose ps postgres

# Ver logs do postgres
docker-compose logs postgres

# Testar conexão manualmente
docker-compose exec postgres psql -U postgres -d arcade_lunar
```

### **Problema: Porta já em uso**
```bash
# Ver o que está usando a porta 3001
sudo lsof -i :3001

# Matar processo se necessário
sudo kill -9 PID
```

### **Problema: Sem espaço em disco**
```bash
# Verificar espaço
df -h

# Limpar containers e imagens antigas
docker system prune -a -f

# Limpar volumes não utilizados
docker volume prune -f
```

---

## 📝 Configurações Adicionais Opcionais

### **1. Configurar Nginx como Reverse Proxy (Recomendado)**

Benefícios:
- HTTPS/SSL
- Melhor performance
- Load balancing futuro
- Logs centralizados

```bash
# Instalar Nginx
sudo apt update
sudo apt install nginx

# Configurar proxy reverso para a porta 3001
# (arquivo de configuração será fornecido se necessário)
```

### **2. Configurar SSL/HTTPS com Let's Encrypt**

```bash
# Instalar Certbot
sudo apt install certbot python3-certbot-nginx

# Obter certificado (se tiver domínio)
sudo certbot --nginx -d seudominio.com
```

### **3. Configurar Backup Automático**

```bash
# Script de backup já está em: scripts/prisma.sh
# Configurar cron para backup diário
crontab -e

# Adicionar:
# 0 2 * * * cd /home/jadsonmattos/projects/nest-back-arcade && docker-compose exec -T postgres pg_dump -U postgres arcade_lunar > backup_$(date +\%Y\%m\%d).sql
```

---

## 📞 Informações do Servidor

- **Host:** srv949150.hstgr.cloud
- **IPv4:** 72.60.6.141
- **SSH User:** root
- **API Port:** 3001 (externa) / 3000 (interna)
- **Postgres Port:** 5432 (apenas interna)
- **Redis Port:** 6379 (apenas interna)

---

## 🎯 URLs de Acesso

- **Health Check:** http://72.60.6.141:3001/health
- **API Base:** http://72.60.6.141:3001
- **Swagger (se configurado):** http://72.60.6.141:3001/api
- **Uploads:** http://72.60.6.141:3001/uploads

---

## ⚠️ IMPORTANTE - Segurança

### **Antes de ir para produção REAL:**

1. ✅ **Rotacionar JWT_SECRET** - O atual está exposto
2. ✅ **Configurar HTTPS** - Não usar HTTP em produção
3. ✅ **Configurar domínio próprio** - Não usar IP diretamente
4. ✅ **Configurar backups automáticos**
5. ✅ **Monitorar logs** - Configurar alertas
6. ✅ **Limitar rate limiting** - Já configurado, mas revisar
7. ✅ **Preencher credenciais MercadoPago** - Se usar pagamentos
8. ✅ **Configurar Cloudinary** - Se usar upload de imagens

---

## 📚 Documentação Relacionada

- [README.md](README.md) - Documentação geral
- [API_DOCUEMNTATION.md](API_DOCUEMNTATION.md) - Endpoints da API
- [SECURITY.md](SECURITY.md) - Segurança
- [docker-compose.yaml](docker-compose.yaml) - Configuração Docker

---

**✅ Após seguir todos os passos, sua API estará rodando em:**
**http://72.60.6.141:3001**

Boa sorte com o deploy! 🚀

