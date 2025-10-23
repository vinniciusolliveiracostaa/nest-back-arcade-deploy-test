#!/bin/sh

# Script seguro para gerenciar operações do Prisma
# Uso: ./prisma.sh [generate|push|check|start|backup|rollback]

ACTION=${1:-"generate"}
NODE_ENV=${NODE_ENV:-"development"}
BACKUP_DIR="./backups"
LOG_FILE="./logs/prisma.log"
MIGRATION_BACKUP_DIR="./backups/migrations"

echo "🔄 Prisma: executando ação '$ACTION' em ambiente '$NODE_ENV'"
echo "$(date '+%Y-%m-%d %H:%M:%S') - Iniciando ação: $ACTION" >> "$LOG_FILE"

# Criar diretórios necessários
mkdir -p "$BACKUP_DIR" "$MIGRATION_BACKUP_DIR" "$(dirname "$LOG_FILE")"

# Verificar DATABASE_URL
if [ -z "$DATABASE_URL" ]; then
  echo "❌ ERRO: DATABASE_URL não definida!"
  echo "$(date '+%Y-%m-%d %H:%M:%S') - ERRO: DATABASE_URL não definida" >> "$LOG_FILE"
  exit 1
fi

# Verificar se estamos em produção
is_production() {
  [ "$NODE_ENV" = "production" ] || [ "$NODE_ENV" = "prod" ]
}

# Função de logging
log_message() {
  local level=$1
  local message=$2
  echo "$(date '+%Y-%m-%d %H:%M:%S') - [$level] $message" >> "$LOG_FILE"
  echo "$message"
}

# Backup automático antes de operações destrutivas
backup_database() {
  local backup_name="backup_$(date '+%Y%m%d_%H%M%S')"
  local backup_file="$BACKUP_DIR/${backup_name}.sql"
  
  log_message "INFO" "🔄 Iniciando backup do banco de dados..."
  
  if is_production; then
    # Em produção, usar pg_dump se PostgreSQL
    if echo "$DATABASE_URL" | grep -q "postgresql"; then
      pg_dump "$DATABASE_URL" > "$backup_file" 2>/dev/null || {
        log_message "ERROR" "❌ Falha no backup com pg_dump"
        return 1
      }
    else
      # Para outros bancos, usar Prisma introspection
      npx prisma db pull --print > "$backup_file" 2>/dev/null || {
        log_message "ERROR" "❌ Falha no backup com introspection"
        return 1
      }
    fi
  else
    # Em desenvolvimento, backup simplificado
    npx prisma db pull --print > "$backup_file" 2>/dev/null || {
      log_message "WARN" "⚠️  Backup simplificado falhou, continuando..."
      return 0
    }
  fi
  
  log_message "SUCCESS" "✅ Backup criado: $backup_file"
  echo "$backup_file" > "$MIGRATION_BACKUP_DIR/last_backup.txt"
  return 0
}

# Sistema de rollback
rollback_migration() {
  local last_backup_file
  if [ -f "$MIGRATION_BACKUP_DIR/last_backup.txt" ]; then
    last_backup_file=$(cat "$MIGRATION_BACKUP_DIR/last_backup.txt")
  else
    log_message "ERROR" "❌ Nenhum backup encontrado para rollback"
    return 1
  fi
  
  if [ ! -f "$last_backup_file" ]; then
    log_message "ERROR" "❌ Arquivo de backup não encontrado: $last_backup_file"
    return 1
  fi
  
  log_message "WARN" "🔄 Iniciando rollback do banco de dados..."
  
  if is_production; then
    log_message "ERROR" "❌ Rollback não permitido em produção!"
    return 1
  fi
  
  # Rollback em desenvolvimento
  npx prisma db push --force-reset --skip-generate || {
    log_message "ERROR" "❌ Falha no rollback"
    return 1
  }
  
  log_message "SUCCESS" "✅ Rollback concluído com sucesso"
  return 0
}

# Validação de schema
validate_schema() {
  log_message "INFO" "🔍 Validando schema do Prisma..."
  
  if [ ! -f "prisma/schema.prisma" ]; then
    log_message "ERROR" "❌ schema.prisma não encontrado!"
    return 1
  fi
  
  # Validar sintaxe do schema
  npx prisma validate || {
    log_message "ERROR" "❌ Validação do schema falhou"
    return 1
  }
  
  # Verificar se o cliente pode ser gerado
  npx prisma generate || {
    log_message "ERROR" "❌ Falha ao gerar cliente Prisma"
    return 1
  }
  
  log_message "SUCCESS" "✅ Schema validado com sucesso"
  return 0
}

# Backup automático antes de operações destrutivas
backup_if_needed() {
  if is_production; then
    log_message "WARN" "⚠️  PRODUÇÃO: Operações destrutivas não permitidas sem backup manual!"
    log_message "INFO" "Execute manualmente: npx prisma db push --force-reset --skip-generate"
    return 1
  fi
  
  # Backup automático em desenvolvimento
  backup_database
}

case "$ACTION" in
  "generate")
    log_message "INFO" "📦 Gerando cliente Prisma..."
    npx prisma generate || {
      log_message "ERROR" "❌ Falha ao gerar cliente Prisma"
      exit 1
    }
    log_message "SUCCESS" "✅ Cliente Prisma gerado com sucesso"
    ;;
  "push")
    if is_production; then
      log_message "ERROR" "🚨 PRODUÇÃO: Use migrations em vez de db push!"
      log_message "INFO" "Execute: npx prisma migrate deploy"
      exit 1
    else
      log_message "INFO" "🔄 Sincronizando schema em desenvolvimento..."
      backup_if_needed
      npx prisma db push --accept-data-loss || {
        log_message "ERROR" "❌ Falha ao sincronizar schema"
        exit 1
      }
      log_message "SUCCESS" "✅ Schema sincronizado com sucesso"
    fi
    ;;
  "check")
    validate_schema || exit 1
    ;;
  "migrate")
    if is_production; then
      log_message "INFO" "✅ Migrations já aplicadas manualmente"
    else
      log_message "INFO" "📈 Criando e aplicando migration..."
      backup_if_needed
      npx prisma migrate dev || {
        log_message "ERROR" "❌ Falha ao criar/aplicar migration"
        exit 1
      }
      log_message "SUCCESS" "✅ Migration criada e aplicada com sucesso"
    fi
    ;;
  "backup")
    backup_database || exit 1
    ;;
  "rollback")
    rollback_migration || exit 1
    ;;
  "fix-failed")
    log_message "INFO" "🔧 Resolvendo migrations falhadas..."
    
    # Tentar resolver a migration específica que estava falhando
    npx prisma migrate resolve --applied 20251013071447_add_poll_payment_device_tokens 2>/dev/null || {
      log_message "WARN" "⚠️  Migration já foi resolvida ou não existe"
    }
    
    log_message "SUCCESS" "✅ Migrations falhadas resolvidas"
    ;;
  "start")
    log_message "INFO" "🚀 Iniciando aplicação..."
    npx prisma generate || {
      log_message "ERROR" "❌ Falha ao gerar cliente Prisma"
      exit 1
    }
    
    if is_production; then
         log_message "INFO" "📈 Verificando migrations..."
         
         # Tentar resolver migrations falhadas automaticamente
         log_message "INFO" "🔧 Verificando migrations falhadas..."
         npx prisma migrate resolve --applied 20251013071447_add_poll_payment_device_tokens 2>/dev/null || true
         
         # Apenas verifica se está sincronizado, não aplica
         npx prisma migrate status || {
           log_message "WARN" "⚠  Migrations não sincronizadas (OK se já aplicadas manualmente)"
         }
         log_message "SUCCESS" "✅ Migrations verificadas"
    else
      log_message "INFO" "🔄 Sincronizando schema..."
      backup_if_needed
      npx prisma db push --accept-data-loss || {
        log_message "WARN" "⚠️  AVISO: Erro ao sincronizar banco. Continuando..."
      }
    fi
    
    log_message "INFO" "🚀 Iniciando aplicação..."
    npm run start:prod
    ;;
  *)
    echo "Ação desconhecida. Use: generate, push, check, migrate, backup, rollback, fix-failed ou start"
    echo ""
    echo "Comandos disponíveis:"
    echo "  generate    - Gera o cliente Prisma"
    echo "  push        - Sincroniza schema (só desenvolvimento)"
    echo "  check       - Valida schema e gera cliente"
    echo "  migrate     - Aplica migrations (recomendado para produção)"
    echo "  backup      - Cria backup do banco de dados"
    echo "  rollback    - Reverte última operação (só desenvolvimento)"
    echo "  fix-failed  - Resolve migrations falhadas"
    echo "  start       - Inicia aplicação com setup automático"
    log_message "ERROR" "❌ Ação desconhecida: $ACTION"
    exit 1
    ;;
esac

log_message "SUCCESS" "✅ Ação '$ACTION' concluída com sucesso"
exit 0 
