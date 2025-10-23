#!/bin/bash

# Script único para gerenciar operações do Docker
# Uso: ./docker.sh [build|test|deploy|status]

ACTION=${1:-"status"}
echo "Docker: executando ação '$ACTION'"

# Verificar requisitos
check_req() {
  if [ ! -f .env ]; then
    echo "ERRO: Arquivo .env não encontrado!"
    exit 1
  fi
  
  if ! command -v docker &> /dev/null; then
    echo "ERRO: Docker não instalado!"
    [ "$ACTION" = "deploy" ] && {
      echo "Instalando Docker..."
      apt-get update && apt-get install -y docker.io docker-compose
      systemctl enable docker && systemctl start docker
    } || exit 1
  fi
}

case "$ACTION" in
  "build")
    check_req
    echo "Construindo imagem Docker..."
    docker build -t nestjs-arcade .
    ;;
  "test")
    check_req
    echo "Testando aplicação em Docker..."
    docker build -t nestjs-arcade-test .
    docker rm -f nestjs-arcade-test 2>/dev/null
    docker run --name nestjs-arcade-test --env-file .env -p 3001:3000 -d nestjs-arcade-test
    sleep 3
    docker logs nestjs-arcade-test
    if docker ps | grep -q nestjs-arcade-test; then
      echo "Container em execução: http://localhost:3001"
    else
      echo "ERRO: Container falhou ao iniciar!"
      exit 1
    fi
    ;;
  "deploy")
    check_req
    echo "Implantando com docker-compose..."
    docker-compose build --no-cache
    docker-compose down
    docker-compose up -d
    docker-compose logs -f app
    ;;
  "status")
    echo "Status dos containers:"
    docker ps -a | grep -E 'nestjs-arcade|app|redis'
    ;;
  *)
    echo "Ação desconhecida. Use: build, test, deploy ou status"
    exit 1
    ;;
esac

exit 0 