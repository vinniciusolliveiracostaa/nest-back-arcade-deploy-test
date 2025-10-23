# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

# Instalar dependências do sistema
RUN apk update && apk add --no-cache \
    postgresql-client \
    openssl \
    ca-certificates \
    bash

# Copiar arquivos de dependências
COPY package.json package-lock.json* ./
COPY prisma ./prisma/

# Instalar dependências
RUN npm ci && npm cache clean --force

# Instalar NestJS CLI globalmente
RUN npm install -g @nestjs/cli

# Gerar Prisma Client
RUN npx prisma generate

# Copiar código fonte
COPY . .

# Build da aplicação
ARG NODE_ENV=production
ENV NODE_ENV=$NODE_ENV
RUN npm run build

# Production stage
FROM node:22-slim AS production

WORKDIR /app

# Instalar dependências do sistema
RUN apt-get update && apt-get install -y \
    postgresql-client \
    curl \
    openssl \
    ca-certificates \
    bash \
    && rm -rf /var/lib/apt/lists/*

# Copiar package.json e dependências
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/scripts ./scripts

# Instalar apenas dependências de produção
RUN npm ci --omit=dev && npm cache clean --force

# Copiar build
COPY --from=builder /app/dist ./dist

# Copiar arquivo do Firebase (se existir)
COPY --from=builder /app/src/modules/firebase-notification/infraestructure/services/firebase-service-account.json \
    ./dist/modules/firebase-notification/infraestructure/services/ 

# Criar diretórios de upload
RUN mkdir -p /app/uploads/{banners,chats,communities,posts,profiles,usuarios/banner,usuarios/perfil} && \
    chmod -R 755 /app/uploads

# Configurar scripts
RUN sed -i 's/\r$//' /app/scripts/*.sh && \
    chmod +x /app/scripts/*.sh

EXPOSE 3000

CMD ["/app/scripts/prisma.sh", "start"]

# Staging stage
FROM node:22-alpine AS staging

WORKDIR /app

# Instalar dependências do sistema
RUN apk add --no-cache \
    postgresql-client \
    bash

# Copiar arquivos
COPY package.json package-lock.json* ./
COPY prisma ./prisma/

# Instalar dependências
RUN npm install && npx prisma generate

# Copiar código fonte
COPY . .

# Build staging
RUN npm run build:staging

EXPOSE 3000

CMD ["npm", "run", "start:staging"]