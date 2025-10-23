#!/bin/bash

# Script para resolver migrations falhadas no Prisma
# Uso: ./fix-failed-migration.sh

echo "🔍 Verificando migrations falhadas..."

# Marcar a migration específica como aplicada
echo "🔧 Resolvendo migration: 20251013071447_add_poll_payment_device_tokens"
npx prisma migrate resolve --applied 20251013071447_add_poll_payment_device_tokens

if [ $? -eq 0 ]; then
    echo "✅ Migration marcada como aplicada com sucesso!"
    
    echo "🔄 Aplicando migrations pendentes..."
    npx prisma migrate deploy
    
    if [ $? -eq 0 ]; then
        echo "✅ Todas as migrations foram aplicadas com sucesso!"
    else
        echo "❌ Erro ao aplicar migrations"
        exit 1
    fi
else
    echo "❌ Erro ao resolver migration falhada"
    exit 1
fi

echo "🎉 Processo concluído com sucesso!"

