# 🚀 Deploy com Docker no VPS Hostinger

## Guia Passo a Passo Completo

---

## 📋 **PASSO 1: Conectar no VPS via SSH**

No seu terminal local:

```bash
# Conectar no VPS
ssh root@72.60.6.141

# Quando pedir a senha, digite:
# hP5NoI2IWDtlQE'u(9z/
```

**✅ Você está conectado no VPS quando ver algo como:**
```bash
root@srv949150:~#
```

---

## 🐳 **PASSO 2: Instalar Docker no VPS (se não tiver)**

Dentro do VPS, execute:

```bash
# Atualizar sistema
apt update && apt upgrade -y

# Instalar Docker
curl -fsSL https://get.docker.com | sh

# Instalar Docker Compose
apt install docker-compose -y

# Verificar instalação
docker --version
docker-compose --version

# Iniciar Docker
systemctl start docker
systemctl enable docker

# Testar Docker
docker run hello-world
```

**✅ Se ver "Hello from Docker!", está funcionando!**

---

## 📁 **PASSO 3: Preparar o Projeto no VPS**

### **Opção A: Clonar o Repositório (Primeira vez)**

```bash
# Ir para diretório de projetos
cd /root

# Clonar o repositório
git clone https://github.com/SEU_USUARIO/nest-back-arcade.git

# Ou se já tem o projeto em outro lugar:
# git clone URL_DO_SEU_REPOSITORIO

# Entrar no diretório
cd nest-back-arcade

# Checkout na branch production
git checkout production
```

### **Opção B: Atualizar Código Existente**

```bash
# Ir para o projeto
cd /root/nest-back-arcade

# Atualizar código
git pull origin production
```

---

## 🔧 **PASSO 4: Verificar/Ajustar Configurações**

```bash
# Verificar se .env.production existe
ls -la .env.production

# Ver conteúdo (sem mostrar senhas todas)
head -20 .env.production
```

**✅ Arquivo deve ter:**
- `NODE_ENV=production`
- `DATABASE_URL=postgresql://postgres:123654@postgres:5432/arcade_lunar`
- `REDIS_URL=redis://redis:6379`
- `CORS_ORIGINS` com IP correto

**Se precisar editar:**
```bash
nano .env.production

# Salvar: Ctrl+O, Enter
# Sair: Ctrl+X
```

---

## 🏗️ **PASSO 5: Construir as Imagens Docker**

```bash
# No diretório do projeto
cd /root/nest-back-arcade

# Parar containers anteriores (se houver)
docker-compose down

# Construir as imagens (isso demora ~5-10 minutos)
docker-compose build --no-cache

# Acompanhe o progresso...
# Você verá:
# - Building arcade-lunar-api
# - Installing dependencies
# - Running prisma generate
# - Building application
```

**⏱️ AGUARDE:** O build pode demorar dependendo do VPS!

---

## 🚀 **PASSO 6: Iniciar os Containers**

```bash
# Subir todos os serviços em background
docker-compose up -d

# Ver o que está rodando
docker-compose ps
```

**✅ Você deve ver 3 containers rodando:**
```
NAME                  STATUS
arcade-lunar-api      Up
postgres              Up
redis                 Up
```

---

## 📊 **PASSO 7: Verificar Logs e Saúde**

### **Ver logs da aplicação:**

```bash
# Logs em tempo real
docker-compose logs -f arcade-lunar-api

# Últimas 50 linhas
docker-compose logs --tail=50 arcade-lunar-api

# Para sair dos logs: Ctrl+C
```

**✅ Logs saudáveis devem mostrar:**
```
✅ Environment variables validated successfully
✅ Prisma Client generated
✅ Migrations applied
🚀 Aplicação rodando na porta 3000
🔒 Ambiente: production
```

### **Testar API:**

```bash
# Testar health check (dentro do VPS)
curl http://localhost:3001/health

# Deve retornar:
# {"status":"ok","timestamp":"..."}
```

---

## 🌐 **PASSO 8: Testar do Exterior**

**No seu computador local** (NÃO no VPS):

```bash
# Testar API do VPS
curl http://72.60.6.141:3001/health

# Ou abrir no navegador:
# http://72.60.6.141:3001/health
```

**✅ Se retornar JSON com status "ok", FUNCIONOU!** 🎉

---

## 🔥 **PASSO 9: Configurar Firewall (IMPORTANTE)**

Volte ao terminal do VPS:

```bash
# Instalar UFW (se não tiver)
apt install ufw -y

# Permitir SSH (IMPORTANTE! Não se tranque!)
ufw allow 22/tcp

# Permitir porta da API
ufw allow 3001/tcp

# (Opcional) Se for usar Nginx depois
ufw allow 80/tcp
ufw allow 443/tcp

# Ativar firewall
ufw enable

# ATENÇÃO: Ele vai perguntar se tem certeza
# Digite: y [Enter]

# Ver status
ufw status
```

**✅ Você deve ver:**
```
Status: active

To                         Action      From
--                         ------      ----
22/tcp                     ALLOW       Anywhere
3001/tcp                   ALLOW       Anywhere
```

---

## 🔄 **COMANDOS ÚTEIS DE GERENCIAMENTO**

### **Ver status dos containers:**
```bash
docker-compose ps
```

### **Ver logs:**
```bash
# Aplicação
docker-compose logs -f arcade-lunar-api

# Banco de dados
docker-compose logs -f postgres

# Redis
docker-compose logs -f redis

# Todos juntos
docker-compose logs -f
```

### **Reiniciar containers:**
```bash
# Reiniciar apenas a API
docker-compose restart arcade-lunar-api

# Reiniciar tudo
docker-compose restart
```

### **Parar tudo:**
```bash
docker-compose down
```

### **Iniciar tudo:**
```bash
docker-compose up -d
```

### **Ver recursos (CPU/RAM):**
```bash
docker stats
```

### **Entrar no container:**
```bash
# Shell da aplicação
docker-compose exec arcade-lunar-api sh

# Shell do PostgreSQL
docker-compose exec postgres psql -U postgres -d arcade_lunar

# Para sair: exit
```

---

## 🔄 **ATUALIZAR CÓDIGO (Deploy de Nova Versão)**

Quando você fizer alterações e quiser atualizar no VPS:

```bash
# 1. Conectar no VPS
ssh root@72.60.6.141

# 2. Ir para o projeto
cd /root/nest-back-arcade

# 3. Atualizar código
git pull origin production

# 4. Parar containers
docker-compose down

# 5. Rebuild (só se mudou código)
docker-compose build --no-cache

# 6. Subir novamente
docker-compose up -d

# 7. Ver logs
docker-compose logs -f arcade-lunar-api
```

### **Script Rápido de Atualização:**

Crie um script para facilitar:

```bash
# Criar script
cat > /root/update.sh << 'EOF'
#!/bin/bash
cd /root/nest-back-arcade
git pull origin production
docker-compose down
docker-compose build --no-cache
docker-compose up -d
docker-compose logs -f arcade-lunar-api
EOF

# Dar permissão
chmod +x /root/update.sh

# Usar depois:
# bash /root/update.sh
```

---

## 🗄️ **BACKUP DO BANCO DE DADOS**

### **Backup Manual:**

```bash
# Criar backup
docker-compose exec -T postgres pg_dump -U postgres arcade_lunar > backup_$(date +%Y%m%d).sql

# Ver backups
ls -lh backup_*.sql
```

### **Restaurar Backup:**

```bash
# Restaurar de um backup
cat backup_20251009.sql | docker-compose exec -T postgres psql -U postgres -d arcade_lunar
```

### **Backup Automático (Cron):**

```bash
# Editar crontab
crontab -e

# Adicionar linha (backup diário às 2h da manhã):
0 2 * * * cd /root/nest-back-arcade && docker-compose exec -T postgres pg_dump -U postgres arcade_lunar > /root/backups/db_$(date +\%Y\%m\%d).sql

# Criar diretório de backups
mkdir -p /root/backups
```

---

## 🐛 **TROUBLESHOOTING**

### **Container não inicia:**

```bash
# Ver erro detalhado
docker-compose logs arcade-lunar-api

# Ver últimas 100 linhas
docker-compose logs --tail=100 arcade-lunar-api

# Verificar se portas estão em uso
netstat -tlnp | grep -E '3001|5432|6379'
```

### **Erro "port already in use":**

```bash
# Ver o que está usando a porta
lsof -i :3001

# Matar processo
kill -9 PID_DO_PROCESSO

# Ou parar containers antigos
docker-compose down
```

### **Erro de memória / Slow:**

```bash
# Ver uso de recursos
docker stats

# Limpar containers e imagens antigas
docker system prune -a -f

# Ver espaço em disco
df -h
```

### **Erro de conexão com banco:**

```bash
# Ver se PostgreSQL está rodando
docker-compose ps postgres

# Ver logs do postgres
docker-compose logs postgres

# Entrar no postgres manualmente
docker-compose exec postgres psql -U postgres
```

### **Container reiniciando constantemente:**

```bash
# Ver logs completos
docker-compose logs arcade-lunar-api

# Verificar variáveis de ambiente
docker-compose exec arcade-lunar-api env

# Verificar arquivo .env.production
cat .env.production
```

---

## 📊 **MONITORAMENTO**

### **Ver recursos em tempo real:**

```bash
# CPU e RAM dos containers
docker stats

# Logs em tempo real
docker-compose logs -f

# Status dos containers
watch -n 2 docker-compose ps
```

### **Verificar saúde periodicamente:**

```bash
# Criar script de health check
cat > /root/check-health.sh << 'EOF'
#!/bin/bash
STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/health)
if [ $STATUS -eq 200 ]; then
    echo "✅ API está saudável"
else
    echo "❌ API com problema! Status: $STATUS"
    # Poderia reiniciar automaticamente:
    # docker-compose restart arcade-lunar-api
fi
EOF

chmod +x /root/check-health.sh

# Testar
bash /root/check-health.sh

# Adicionar ao cron (verificar a cada 5 minutos)
# */5 * * * * /root/check-health.sh >> /var/log/health-check.log 2>&1
```

---

## 🌐 **URLs DE ACESSO**

Após deploy bem-sucedido:

| Serviço | URL |
|---------|-----|
| **API** | http://72.60.6.141:3001 |
| **Health Check** | http://72.60.6.141:3001/health |
| **Swagger** (se configurado) | http://72.60.6.141:3001/api |
| **Uploads** | http://72.60.6.141:3001/uploads |

---

## ✅ **CHECKLIST DE DEPLOY COMPLETO**

Marque conforme for fazendo:

- [ ] Conectado no VPS via SSH
- [ ] Docker instalado e rodando
- [ ] Projeto clonado/atualizado
- [ ] Arquivo .env.production configurado
- [ ] Build das imagens concluído (`docker-compose build`)
- [ ] Containers iniciados (`docker-compose up -d`)
- [ ] Health check respondendo localmente
- [ ] Health check respondendo externamente
- [ ] Firewall configurado
- [ ] Logs sem erros críticos
- [ ] Backup configurado (opcional)
- [ ] Script de atualização criado (opcional)

---

## 🎯 **RESUMO DOS COMANDOS**

```bash
# ====================
# DEPLOY INICIAL
# ====================

# 1. Conectar
ssh root@72.60.6.141

# 2. Instalar Docker (se necessário)
curl -fsSL https://get.docker.com | sh
apt install docker-compose -y

# 3. Clonar projeto
cd /root
git clone URL_DO_REPOSITORIO
cd nest-back-arcade
git checkout production

# 4. Deploy
docker-compose down
docker-compose build --no-cache
docker-compose up -d

# 5. Verificar
docker-compose logs -f arcade-lunar-api
curl http://localhost:3001/health

# 6. Firewall
ufw allow 22/tcp
ufw allow 3001/tcp
ufw enable

# ====================
# ATUALIZAÇÃO
# ====================

ssh root@72.60.6.141
cd /root/nest-back-arcade
git pull origin production
docker-compose down
docker-compose build --no-cache
docker-compose up -d
docker-compose logs -f

# ====================
# GERENCIAMENTO
# ====================

docker-compose ps              # Ver status
docker-compose logs -f         # Ver logs
docker-compose restart         # Reiniciar
docker-compose down            # Parar
docker stats                   # Ver recursos
```

---

## 🚨 **IMPORTANTE**

1. ⚠️ **Sempre faça backup antes de atualizar**
2. ⚠️ **Não exponha portas do banco (5432) e Redis (6379)**
3. ⚠️ **Use HTTPS em produção** (configure Nginx + Let's Encrypt)
4. ⚠️ **Monitore logs regularmente**
5. ⚠️ **Configure alertas** se a API cair

---

**✅ Deploy com Docker concluído!** 🎉

Sua API está rodando em: **http://72.60.6.141:3001**

