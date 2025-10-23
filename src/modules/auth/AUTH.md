# Módulo de Autenticação (`auth`)

## Visão Geral

O módulo de autenticação gerencia login, registro, verificação de e-mail, recuperação de senha, logout e renovação de tokens. Todos os fluxos seguem padrões de segurança enterprise, com validação robusta e respostas padronizadas.

---

## Endpoints

Todos os endpoints estão documentados abaixo. Os que exigem autenticação JWT estão sinalizados.

| Método | Rota                      | Descrição                       | Auth? |
| ------ | ------------------------- | ------------------------------- | ----- |
| POST   | `/auth/login`             | Login do usuário                | Não   |
| POST   | `/auth/register`          | Registro de novo usuário        | Não   |
| POST   | `/auth/verify-email`      | Verificar código de e-mail      | Não   |[NÃO IMPLEMENTAR NO APP]
| POST   | `/auth/logout`            | Logout do usuário               | Sim   |
| POST   | `/auth/logout-all`        | Logout de todos os dispositivos | Sim   |[MOSTRAR DIALOG PERGUNTANDO SE DESEJA DESLOGAR DE TODOS OS DISPOSITIVOS]
| POST   | `/auth/refresh-token`     | Renovar access token            | Não   |
| POST   | `/auth/forgot-password`   | Solicitar redefinição de senha  | Não   |
| POST   | `/auth/verify-reset-code` | Verificar código de redefinição | Não   |
| POST   | `/auth/reset-password`    | Redefinir senha                 | Não   |

---

## Exemplos de Request e Response

### Login

**Request:**

```json
{
  "email": "usuario@email.com",
  "password": "senha123"
}
```

**Response:**

```json
{
  "access_token": "<jwt>",
  "refresh_token": "<jwt>",
  "user": {
    "id": "uuid",
    "name": "Nome do Usuário",
    "email": "usuario@email.com",
    "isEmailConfirmed": true
  }
}
```

### Registro

**Request:**

```json
{
  "name": "Nome do Usuário",
  "email": "usuario@email.com",
  "password": "senha123",
  "confirmPassword": "senha123"
}
```

**Response:**

```json
{
  "id": "uuid",
  "name": "Nome do Usuário",
  "email": "usuario@email.com",
  "message": "Usuário criado com sucesso."
}
```

### Verificação de E-mail

**Request:**

```json
{
  "email": "usuario@email.com",
  "verificationCode": "123456"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Email verificado com sucesso."
}
```

### Logout

**Headers:**

```
Authorization: Bearer <access_token>
```

**Request:**

```json
{
  "refresh_token": "<jwt>"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Logout realizado com sucesso."
}
```

### Logout de Todos os Dispositivos

**Headers:**

```
Authorization: Bearer <access_token>
```

**Response:**

```json
{
  "invalidatedTokens": 5,
  "message": "Logout de todos os dispositivos realizado com sucesso."
}
```

### Refresh Token

**Request:**

```json
{
  "refresh_token": "<jwt>"
}
```

**Response:**

```json
{
  "access_token": "<jwt>",
  "refresh_token": "<jwt>"
}
```

### Esqueci Minha Senha

**Request:**

```json
{
  "email": "usuario@email.com"
}
```

**Response:**

```json
{
  "email": "usuario@email.com",
  "message": "Código de redefinição enviado para o email."
}
```

### Verificar Código de Redefinição

**Request:**

```json
{
  "email": "usuario@email.com",
  "code": "123456"
}
```

**Response:**

```json
{
  "isValid": true,
  "email": "usuario@email.com",
  "message": "Código verificado com sucesso."
}
```

### Redefinir Senha

**Request:**

```json
{
  "email": "usuario@email.com",
  "code": "123456",
  "newPassword": "novaSenha123"
}
```

**Response:**

```json
{
  "email": "usuario@email.com",
  "message": "Senha redefinida com sucesso."
}
```

---

## Headers Obrigatórios

- **Autenticação:**
  - `Authorization: Bearer <access_token>` (para rotas protegidas)
- **Content-Type:**
  - `application/json` (padrão)

---

## Regras de Negócio

- O login retorna access e refresh token, além dos dados do usuário.
- O refresh token é obrigatório para renovar o access token.
- O logout exige o refresh token para invalidar a sessão.
- O registro exige confirmação de senha e validação de e-mail.
- O fluxo de redefinição de senha exige código enviado por e-mail.
- Não há endpoints de verificação de validade de token (responsabilidade do client).

---

## Erros Comuns

- `400` - Dados inválidos ou ausentes
- `401` - Não autenticado ou token inválido
- `403` - Acesso negado
- `404` - Usuário não encontrado
- `409` - E-mail já cadastrado

---

Se precisar de exemplos de integração, fluxos mobile ou detalhes de segurança, solicite!
