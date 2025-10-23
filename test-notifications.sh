#!/bin/bash

# Script de teste para endpoints de notificações
# Uso: ./test-notifications.sh

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configurações
BASE_URL="${BASE_URL:-http://localhost:3000}"
TOKEN="${TOKEN:-}"

# Função para imprimir seções
print_section() {
    echo -e "\n${BLUE}========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}========================================${NC}\n"
}

# Função para imprimir resultado
print_result() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✓ $2${NC}"
    else
        echo -e "${RED}✗ $2${NC}"
    fi
}

# Função para fazer requisição
make_request() {
    local method=$1
    local endpoint=$2
    local data=$3
    local description=$4
    
    echo -e "${YELLOW}► $description${NC}"
    echo -e "   ${method} ${BASE_URL}${endpoint}"
    
    if [ -n "$data" ]; then
        echo -e "   Body: $data"
        response=$(curl -s -w "\n%{http_code}" -X "$method" \
            -H "Authorization: Bearer $TOKEN" \
            -H "Content-Type: application/json" \
            -d "$data" \
            "${BASE_URL}${endpoint}")
    else
        response=$(curl -s -w "\n%{http_code}" -X "$method" \
            -H "Authorization: Bearer $TOKEN" \
            "${BASE_URL}${endpoint}")
    fi
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    echo -e "   Status: $http_code"
    echo -e "   Response: $body" | head -c 200
    echo -e "\n"
    
    return $http_code
}

# Verificar se TOKEN está definido
if [ -z "$TOKEN" ]; then
    echo -e "${RED}ERRO: TOKEN não está definido!${NC}"
    echo -e "Use: ${YELLOW}export TOKEN='seu-token-aqui'${NC}"
    echo -e "Ou:  ${YELLOW}TOKEN='seu-token' ./test-notifications.sh${NC}"
    exit 1
fi

echo -e "${GREEN}"
echo "╔════════════════════════════════════════════════╗"
echo "║   TESTE DE ENDPOINTS DE NOTIFICAÇÕES         ║"
echo "╔════════════════════════════════════════════════╗"
echo -e "${NC}"
echo "Base URL: $BASE_URL"
echo "Token: ${TOKEN:0:20}..."

# 1. LISTAR NOTIFICAÇÕES
print_section "1. LISTAR NOTIFICAÇÕES DO USUÁRIO"
make_request "GET" "/notifications" "" "Buscar todas as notificações"
test1=$?

make_request "GET" "/notifications?skip=0&take=5" "" "Buscar notificações paginadas (5 primeiros)"
test2=$?

# 2. CONTAR NÃO LIDAS
print_section "2. CONTAR NOTIFICAÇÕES NÃO LIDAS"
make_request "GET" "/notifications/unread/count" "" "Obter contagem de não lidas"
test3=$?

# 3. REGISTRAR DEVICE TOKEN
print_section "3. REGISTRAR DEVICE TOKEN (Firebase)"
device_token_data='{
  "fcmToken": "test-fcm-token-'$(date +%s)'",
  "platform": "web"
}'
make_request "POST" "/notifications/device-token" "$device_token_data" "Registrar token do dispositivo"
test4=$?

# 4. MARCAR COMO LIDA (necessita ID real)
print_section "4. MARCAR NOTIFICAÇÃO COMO LIDA"
echo -e "${YELLOW}⚠ Este teste requer um ID de notificação válido${NC}"
echo -e "Exemplo de comando:"
echo -e "${BLUE}curl -X PATCH ${BASE_URL}/notifications/{notification-id}/read \\${NC}"
echo -e "${BLUE}  -H 'Authorization: Bearer \$TOKEN'${NC}\n"

# 5. MARCAR TODAS COMO LIDAS
print_section "5. MARCAR TODAS COMO LIDAS"
make_request "PATCH" "/notifications/read-all" "" "Marcar todas as notificações como lidas"
test5=$?

# 6. DELETAR NOTIFICAÇÃO (necessita ID real)
print_section "6. DELETAR NOTIFICAÇÃO"
echo -e "${YELLOW}⚠ Este teste requer um ID de notificação válido${NC}"
echo -e "Exemplo de comando:"
echo -e "${BLUE}curl -X DELETE ${BASE_URL}/notifications/{notification-id} \\${NC}"
echo -e "${BLUE}  -H 'Authorization: Bearer \$TOKEN'${NC}\n"

# 7. REMOVER DEVICE TOKEN
print_section "7. REMOVER DEVICE TOKEN"
echo -e "${YELLOW}⚠ Este teste requer um token de dispositivo válido${NC}"
echo -e "Exemplo de comando:"
echo -e "${BLUE}curl -X DELETE ${BASE_URL}/notifications/device-token/{token} \\${NC}"
echo -e "${BLUE}  -H 'Authorization: Bearer \$TOKEN'${NC}\n"

# Resumo
print_section "RESUMO DOS TESTES"
print_result $([ $test1 -eq 200 ] && echo 0 || echo 1) "GET /notifications"
print_result $([ $test2 -eq 200 ] && echo 0 || echo 1) "GET /notifications (paginado)"
print_result $([ $test3 -eq 200 ] && echo 0 || echo 1) "GET /notifications/unread/count"
print_result $([ $test4 -eq 200 ] || [ $test4 -eq 201 ] && echo 0 || echo 1) "POST /notifications/device-token"
print_result $([ $test5 -eq 200 ] && echo 0 || echo 1) "PATCH /notifications/read-all"

echo -e "\n${BLUE}════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ Testes concluídos!${NC}\n"

# Instruções adicionais
echo -e "${YELLOW}📝 PRÓXIMOS PASSOS:${NC}"
echo -e "1. Para testar com IDs específicos, use os comandos acima"
echo -e "2. Para testar WebSocket, use o arquivo test-websocket.html"
echo -e "3. Verifique o log do servidor para detalhes de erros\n"

