# 🔄 Como Atualizar o Projeto em Produção

## 📝 Entendendo o Processo

Quando você faz mudanças no código e dá push para o GitHub:

❌ **O VPS NÃO ATUALIZA AUTOMATICAMENTE**

Você precisa **manualmente** atualizar o VPS. Mas criamos formas fáceis de fazer isso!

---

## ✅ **OPÇÕES PARA ATUALIZAR**

### **🎯 OPÇÃO 1: Script Automático (MAIS FÁCIL)** ⭐

Criamos um script que faz TUDO para você!

#### **Como usar:**

```bash
# 1. Conectar no VPS
ssh root@72.60.6.141

# 2. Ir para o projeto
cd /root/nest-back-arcade

# 3. Executar script de atualização
bash scripts/update-production.sh
```

#### **O que o script faz automaticamente:**
✅ Baixa código atualizado do GitHub (`git pull`)  
✅ Faz backup do banco de dados  
✅ Para containers antigos  
✅ Reconstrói imagens Docker  
✅ Inicia novos containers  
✅ Verifica se API está funcionando  
✅ Mostra logs e status  

**⏱️ Tempo:** ~5-10 minutos

---

### **⚡ OPÇÃO 2: Comandos Manuais (Mais Controle)**

Se preferir executar passo a passo:

```bash
# Conectar no VPS
ssh root@72.60.6.141

# Ir para o projeto
cd /root/nest-back-arcade

# 1. Baixar atualizações
git pull origin production

# 2. Parar containers
docker-compose down

# 3. Rebuild das imagens
docker-compose build --no-cache

# 4. Subir containers
docker-compose up -d

# 5. Ver logs
docker-compose logs -f arcade-lunar-api
```

---

### **🤖 OPÇÃO 3: CI/CD Automático (Avançado)**

Configurar deploy automático quando fizer push no GitHub.

#### **Como funciona:**
1. Você faz `git push` para GitHub
2. GitHub Actions dispara automaticamente
3. Conecta no VPS via SSH
4. Executa comandos de atualização
5. Deploy feito! 🎉

#### **Configuração GitHub Actions:**

Crie o arquivo `.github/workflows/deploy.yml` no seu repositório:

```yaml
name: Deploy to Production

on:
  push:
    branches:
      - production  # Dispara quando der push na branch production

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
      - name: Deploy via SSH
        uses: appleboy/ssh-action@master
        with:
          host: 72.60.6.141
          username: root
          password: ${{ secrets.VPS_PASSWORD }}  # Senha configurada no GitHub
          script: |
            cd /root/nest-back-arcade
            git pull origin production
            docker-compose down
            docker-compose build --no-cache
            docker-compose up -d
            docker-compose logs --tail=50 arcade-lunar-api
```

#### **Configurar Secret no GitHub:**

1. Vá no seu repositório no GitHub
2. Settings > Secrets and variables > Actions
3. New repository secret
4. Nome: `VPS_PASSWORD`
5. Value: `hP5NoI2IWDtlQE'u(9z/`
6. Add secret

**✅ Pronto! Agora toda vez que der push em `production`, deploy automático!**

---

## 📊 **COMPARAÇÃO DAS OPÇÕES**

| Método | Facilidade | Velocidade | Automação | Recomendado Para |
|--------|-----------|------------|-----------|------------------|
| **Script** | ⭐⭐⭐⭐⭐ | ⚡⚡⚡ | Manual | Começar rápido |
| **Manual** | ⭐⭐⭐ | ⚡⚡ | Manual | Controle total |
| **CI/CD** | ⭐⭐ | ⚡⚡⚡⚡⚡ | Automático | Produção séria |

---

## 🔄 **FLUXO DE TRABALHO RECOMENDADO**

### **No Desenvolvimento (seu computador):**

```bash
# 1. Fazer mudanças no código
# ... editar arquivos ...

# 2. Commit
git add .
git commit -m "feat: nova funcionalidade"

# 3. Push para GitHub
git push origin production
```

### **No VPS (Hostinger):**

#### **Com Script (Recomendado):**
```bash
ssh root@72.60.6.141
cd /root/nest-back-arcade
bash scripts/update-production.sh
```

#### **Ou com CI/CD:**
```
Nada! Deploy automático! 🎉
```

---

## ⚠️ **ANTES DE ATUALIZAR**

### **Checklist de Segurança:**

- [ ] Testou mudanças localmente?
- [ ] Fez commit e push para GitHub?
- [ ] Está na branch `production`?
- [ ] Tem certeza que quer atualizar agora?
- [ ] Sabe como reverter se der problema?

### **Horários Recomendados:**

✅ **Bom atualizar:**
- Madrugada (menos usuários)
- Finais de semana
- Fora do horário de pico

❌ **Evite atualizar:**
- Horário comercial
- Quando há muitos usuários online
- Sexta-feira à tarde (se der problema, fim de semana inteiro!)

---

## 🔙 **COMO REVERTER SE DER PROBLEMA**

### **Opção 1: Voltar para commit anterior**

```bash
# Ver últimos commits
git log --oneline -5

# Voltar para commit específico
git checkout HASH_DO_COMMIT

# Rebuild
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### **Opção 2: Usar backup do banco**

```bash
# Listar backups
ls -lh backup_*.sql

# Restaurar backup
cat backup_20251009_120000.sql | docker-compose exec -T postgres psql -U postgres -d arcade_lunar
```

---

## 📋 **VERIFICAÇÕES PÓS-ATUALIZAÇÃO**

Após atualizar, sempre verifique:

### **1. Containers rodando:**
```bash
docker-compose ps
```
✅ Todos devem estar "Up"

### **2. Logs sem erro:**
```bash
docker-compose logs --tail=50 arcade-lunar-api
```
✅ Não deve ter erros críticos

### **3. API respondendo:**
```bash
curl http://localhost:3001/health
```
✅ Deve retornar `{"status":"ok",...}`

### **4. Testar endpoints principais:**
```bash
# Login
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"123456"}'

# Health
curl http://localhost:3001/health
```

### **5. Do seu computador:**
```bash
# Testar externamente
curl http://72.60.6.141:3001/health
```

---

## 💡 **DICAS E BOAS PRÁTICAS**

### **1. Sempre faça backup antes**
```bash
# Backup manual
docker-compose exec -T postgres pg_dump -U postgres arcade_lunar > backup_antes_update.sql
```

### **2. Use branches para desenvolvimento**
```bash
# Desenvolver em branch separada
git checkout -b feature/nova-funcionalidade

# Merge para production só quando testado
git checkout production
git merge feature/nova-funcionalidade
git push origin production
```

### **3. Monitore após atualizar**
```bash
# Monitorar logs em tempo real
docker-compose logs -f arcade-lunar-api

# Ver recursos
docker stats
```

### **4. Documente mudanças importantes**
Mantenha um `CHANGELOG.md` com as mudanças de cada versão.

---

## 🐛 **TROUBLESHOOTING**

### **Problema: "Containers não sobem após atualização"**

```bash
# Ver logs detalhados
docker-compose logs

# Rebuild completo
docker-compose down -v
docker system prune -a -f
docker-compose build --no-cache
docker-compose up -d
```

### **Problema: "Erro de migration"**

```bash
# Entrar no container
docker-compose exec arcade-lunar-api sh

# Gerar Prisma Client
npx prisma generate

# Aplicar migrations
npx prisma migrate deploy

# Sair
exit

# Reiniciar
docker-compose restart arcade-lunar-api
```

### **Problema: "API não responde"**

```bash
# Ver se porta está em uso
netstat -tlnp | grep 3001

# Ver logs
docker-compose logs --tail=100 arcade-lunar-api

# Reiniciar
docker-compose restart arcade-lunar-api
```

---

## 📞 **COMANDOS RÁPIDOS**

### **Atualização Rápida (1 linha):**
```bash
ssh root@72.60.6.141 "cd /root/nest-back-arcade && bash scripts/update-production.sh"
```

### **Ver logs remotamente:**
```bash
ssh root@72.60.6.141 "cd /root/nest-back-arcade && docker-compose logs -f arcade-lunar-api"
```

### **Status remoto:**
```bash
ssh root@72.60.6.141 "cd /root/nest-back-arcade && docker-compose ps"
```

---

## ✅ **RESUMO**

### **Para começar:** Use o **Script Automático**
```bash
ssh root@72.60.6.141
cd /root/nest-back-arcade
bash scripts/update-production.sh
```

### **Para produção séria:** Configure **CI/CD com GitHub Actions**
- Push automático
- Deploy automático
- Zero trabalho manual

### **Sempre:**
- ✅ Faça backup antes
- ✅ Teste mudanças localmente
- ✅ Monitore logs após atualizar
- ✅ Documente mudanças importantes

---

**🎉 Agora você sabe como atualizar seu projeto em produção!**

Dúvidas? Consulte:
- `DEPLOY_DOCKER_VPS_HOSTINGER.md` - Deploy inicial
- `INICIO_AQUI.md` - Visão geral

