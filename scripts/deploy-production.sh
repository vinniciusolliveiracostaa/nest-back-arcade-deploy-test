#!/bin/bash

# ═════════════════════════════════════════════════════════════════
#  Script de Deploy Automatizado - API Arcade Lunar
#  VPS Hostinger - Ambiente de Produção
# ═════════════════════════════════════════════════════════════════

set -e  # Parar em caso de erro

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Função para log com cor
log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Banner
echo ""
echo "╔══════════════════════════════════════════════════════════════════╗"
echo "║                                                                  ║"
echo "║              🚀 DEPLOY - API ARCADE LUNAR                        ║"
echo "║              VPS Hostinger - Produção                            ║"
echo "║                                                                  ║"
echo "╚══════════════════════════════════════════════════════════════════╝"
echo ""

# Verificar se está no diretório correto
if [ ! -f "package.json" ]; then
    log_error "Execute este script no diretório raiz do projeto!"
    exit 1
fi

if [ ! -f "docker-compose.yaml" ]; then
    log_error "docker-compose.yaml não encontrado!"
    exit 1
fi

if [ ! -f ".env.production" ]; then
    log_error ".env.production não encontrado!"
    exit 1
fi

log_success "Arquivos necessários encontrados"

# Verificar se Docker está rodando
if ! docker info > /dev/null 2>&1; then
    log_error "Docker não está rodando!"
    log_info "Inicie o Docker e tente novamente"
    exit 1
fi

log_success "Docker está rodando"

# Perguntar confirmação
echo ""
log_warning "ATENÇÃO: Este script irá:"
echo "  1. Parar containers existentes"
echo "  2. Fazer backup do banco de dados (se existir)"
echo "  3. Reconstruir as imagens"
echo "  4. Iniciar os novos containers"
echo ""
read -p "Deseja continuar? (s/N): " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Ss]$ ]]; then
    log_warning "Deploy cancelado pelo usuário"
    exit 0
fi

echo ""
log_info "Iniciando processo de deploy..."
echo ""

# Passo 1: Pull das mudanças
log_info "Passo 1/7: Atualizando código..."
if git pull origin production; then
    log_success "Código atualizado"
else
    log_warning "Falha no git pull (talvez não haja mudanças)"
fi

# Passo 2: Backup do banco (se container existir)
log_info "Passo 2/7: Verificando backup do banco..."
if docker ps -a | grep -q "postgres"; then
    log_info "Fazendo backup do banco de dados..."
    BACKUP_FILE="backup_$(date +%Y%m%d_%H%M%S).sql"
    if docker-compose exec -T postgres pg_dump -U postgres arcade_lunar > "$BACKUP_FILE" 2>/dev/null; then
        log_success "Backup salvo em: $BACKUP_FILE"
    else
        log_warning "Banco não disponível para backup (primeira instalação?)"
    fi
else
    log_info "Nenhum banco existente para backup"
fi

# Passo 3: Parar containers
log_info "Passo 3/7: Parando containers existentes..."
if docker-compose down; then
    log_success "Containers parados"
else
    log_warning "Nenhum container estava rodando"
fi

# Passo 4: Limpar imagens antigas (opcional)
log_info "Passo 4/7: Limpando cache Docker..."
docker system prune -f > /dev/null 2>&1 || true
log_success "Cache limpo"

# Passo 5: Build das imagens
log_info "Passo 5/7: Construindo novas imagens..."
log_warning "Isso pode demorar alguns minutos..."
if docker-compose build --no-cache; then
    log_success "Imagens construídas com sucesso"
else
    log_error "Falha ao construir imagens!"
    exit 1
fi

# Passo 6: Iniciar containers
log_info "Passo 6/7: Iniciando containers..."
if docker-compose up -d; then
    log_success "Containers iniciados"
else
    log_error "Falha ao iniciar containers!"
    log_info "Verificando logs..."
    docker-compose logs --tail=50
    exit 1
fi

# Aguardar containers estabilizarem
log_info "Aguardando containers estabilizarem..."
sleep 10

# Passo 7: Verificações
log_info "Passo 7/7: Verificando saúde do sistema..."
echo ""

# Verificar containers rodando
log_info "Containers rodando:"
docker-compose ps

echo ""

# Verificar logs por erros
log_info "Verificando logs recentes..."
if docker-compose logs --tail=20 arcade-lunar-api | grep -i "error" > /dev/null; then
    log_warning "Erros encontrados nos logs! Verifique com: docker-compose logs arcade-lunar-api"
else
    log_success "Nenhum erro crítico nos logs"
fi

# Testar health endpoint
echo ""
log_info "Testando endpoint de health..."
sleep 5  # Aguardar mais um pouco

if curl -f http://localhost:3001/health > /dev/null 2>&1; then
    log_success "API respondendo corretamente!"
    echo ""
    curl http://localhost:3001/health 2>/dev/null | jq . 2>/dev/null || curl http://localhost:3001/health
    echo ""
else
    log_warning "API não está respondendo ainda"
    log_info "Verifique os logs com: docker-compose logs -f arcade-lunar-api"
fi

# Sumário final
echo ""
echo "╔══════════════════════════════════════════════════════════════════╗"
echo "║                                                                  ║"
echo "║                  ✅ DEPLOY CONCLUÍDO!                            ║"
echo "║                                                                  ║"
echo "╚══════════════════════════════════════════════════════════════════╝"
echo ""

log_info "URLs de Acesso:"
echo "  • Local:    http://localhost:3001"
echo "  • Externo:  http://72.60.6.141:3001"
echo "  • Health:   http://72.60.6.141:3001/health"
echo ""

log_info "Comandos Úteis:"
echo "  • Ver logs:          docker-compose logs -f arcade-lunar-api"
echo "  • Ver status:        docker-compose ps"
echo "  • Parar:             docker-compose down"
echo "  • Reiniciar:         docker-compose restart arcade-lunar-api"
echo "  • Shell container:   docker-compose exec arcade-lunar-api sh"
echo ""

log_warning "Próximos Passos:"
echo "  1. Configure firewall: sudo ufw allow 3001/tcp"
echo "  2. Configure HTTPS com Nginx + Let's Encrypt"
echo "  3. Configure domínio próprio"
echo "  4. Configure backup automático"
echo ""

log_success "Deploy finalizado com sucesso! 🎉"
echo ""

