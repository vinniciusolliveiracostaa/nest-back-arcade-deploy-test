#!/bin/bash

# ═══════════════════════════════════════════════════════════════════
#  Script de Atualização Rápida - API Arcade Lunar
#  Uso: bash update-production.sh
# ═══════════════════════════════════════════════════════════════════

set -e  # Parar em caso de erro

# Cores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo ""
echo "╔══════════════════════════════════════════════════════════════════╗"
echo "║                                                                  ║"
echo "║          🔄 ATUALIZANDO API ARCADE LUNAR                         ║"
echo "║                                                                  ║"
echo "╚══════════════════════════════════════════════════════════════════╝"
echo ""

# Verificar se está no diretório correto
if [ ! -f "docker-compose.yaml" ]; then
    echo -e "${RED}❌ Execute no diretório do projeto!${NC}"
    exit 1
fi

# Passo 1: Git Pull
echo -e "${BLUE}📥 Passo 1/5: Baixando atualizações do GitHub...${NC}"
git pull origin production
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Código atualizado${NC}"
else
    echo -e "${YELLOW}⚠️  Nenhuma mudança encontrada${NC}"
fi
echo ""

# Passo 2: Backup do banco (opcional)
echo -e "${BLUE}💾 Passo 2/5: Fazendo backup do banco...${NC}"
BACKUP_FILE="backup_$(date +%Y%m%d_%H%M%S).sql"
if docker compose exec -T postgres pg_dump -U postgres arcade_lunar > "$BACKUP_FILE" 2>/dev/null; then
    echo -e "${GREEN}✅ Backup salvo: $BACKUP_FILE${NC}"
else
    echo -e "${YELLOW}⚠️  Backup falhou (banco pode não estar rodando)${NC}"
fi
echo ""

# Passo 3: Parar containers
echo -e "${BLUE}⏸️  Passo 3/5: Parando containers...${NC}"
docker compose down
echo -e "${GREEN}✅ Containers parados${NC}"
echo ""

# Passo 4: Rebuild
echo -e "${BLUE}🏗️  Passo 4/5: Reconstruindo imagens...${NC}"
echo -e "${YELLOW}⏱️  Isso pode demorar alguns minutos...${NC}"
docker compose build --no-cache
echo -e "${GREEN}✅ Imagens reconstruídas${NC}"
echo ""

# Passo 5: Iniciar
echo -e "${BLUE}🚀 Passo 5/5: Iniciando containers...${NC}"
docker compose up -d
echo -e "${GREEN}✅ Containers iniciados${NC}"
echo ""

# Aguardar containers estabilizarem
echo -e "${BLUE}⏳ Aguardando containers estabilizarem...${NC}"
sleep 10

# Verificar status
echo ""
echo "═══════════════════════════════════════════════════════════════════"
echo "📊 STATUS DOS CONTAINERS:"
echo "═══════════════════════════════════════════════════════════════════"
docker-compose ps
echo ""

# Testar health
echo "═══════════════════════════════════════════════════════════════════"
echo "🏥 TESTANDO SAÚDE DA API..."
echo "═══════════════════════════════════════════════════════════════════"
sleep 5
if curl -f http://localhost:3001/health > /dev/null 2>&1; then
    echo -e "${GREEN}✅ API está respondendo!${NC}"
    echo ""
    curl http://localhost:3001/health 2>/dev/null | python3 -m json.tool 2>/dev/null || curl http://localhost:3001/health
    echo ""
else
    echo -e "${RED}❌ API não está respondendo${NC}"
    echo -e "${YELLOW}💡 Veja os logs: docker-compose logs -f arcade-lunar-api${NC}"
fi
echo ""

# Sumário
echo "╔══════════════════════════════════════════════════════════════════╗"
echo "║                                                                  ║"
echo "║                  ✅ ATUALIZAÇÃO CONCLUÍDA!                       ║"
echo "║                                                                  ║"
echo "╚══════════════════════════════════════════════════════════════════╝"
echo ""
echo -e "${BLUE}📝 Comandos úteis:${NC}"
echo "  • Ver logs:    docker-compose logs -f arcade-lunar-api"
echo "  • Ver status:  docker-compose ps"
echo "  • Reiniciar:   docker-compose restart arcade-lunar-api"
echo ""
echo -e "${GREEN}✨ Deploy atualizado com sucesso!${NC}"
echo ""

