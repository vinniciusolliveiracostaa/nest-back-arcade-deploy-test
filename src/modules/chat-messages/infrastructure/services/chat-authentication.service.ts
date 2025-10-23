import { Injectable, Logger } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { AuthenticatedSocket } from "../interfaces/authenticated-socket.interface";

// Rate limiting maps para controle de conexões e mensagens
const connectionsByIP = new Map<string, number>();
const userMessageTimes = new Map<string, number[]>();
const connectionTimeoutMap = new Map<string, NodeJS.Timeout>();

// Configuração de rate limits
const MAX_CONNECTIONS_PER_IP = 5;
const MAX_MESSAGES_PER_MINUTE = 60;
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minuto
const CONNECTION_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutos

@Injectable()
export class ChatAuthenticationService {
  private readonly logger = new Logger(ChatAuthenticationService.name);

  constructor(private readonly jwtService: JwtService) {}

  // ✅ AUTENTICAÇÃO
  async authenticateSocket(socket: AuthenticatedSocket): Promise<boolean> {
    const clientIP = socket.handshake.address;

    // Rate limit check for connections per IP
    if (!this.checkConnectionRateLimit(clientIP)) {
      this.logger.warn(
        `Connection rejected for IP ${clientIP} due to rate limit`
      );
      socket.emit("error", {
        message:
          "Muitas conexões simultâneas. Tente novamente em alguns minutos.",
      });
      socket.disconnect();
      return false;
    }

    try {
      // ✅ MELHORAR EXTRAÇÃO DO TOKEN
      let token = socket.handshake.auth?.token;

      if (!token) {
        // Tentar extrair do header Authorization
        const authHeader = socket.handshake.headers?.authorization;
        if (authHeader && authHeader.startsWith("Bearer ")) {
          token = authHeader.substring(7);
        }
      }

      if (!token) {
        // Tentar extrair de query parameters
        token = socket.handshake.query?.token as string;
      }

      if (!token) {
        this.logger.warn(
          `Client ${socket.id} connected without authentication token from IP ${clientIP}`
        );
        this.logger.debug(
          `Auth debug - auth: ${JSON.stringify(socket.handshake.auth)}, headers: ${JSON.stringify(socket.handshake.headers)}, query: ${JSON.stringify(socket.handshake.query)}`
        );
        socket.emit("error", { message: "Token de autenticação obrigatório" });
        socket.disconnect();
        return false;
      }

      // ✅ VALIDAR JWT COM TRATAMENTO DE ERRO MELHORADO
      try {
        const payload = await this.jwtService.verifyAsync(token);

        if (!payload || !payload.sub) {
          throw new Error("Token payload inválido");
        }

        socket.userId = payload.sub;

        // ✅ ADICIONAR USUÁRIO AO ROOM PESSOAL PARA CHATS DIRETOS
        socket.join(socket.userId);
        this.logger.log(
          `✅ User ${socket.userId} added to personal room for direct chats`
        );

        // Increment connection count for IP
        this.incrementConnectionCount(clientIP);

        // Setup cleanup timeout
        const timeout = setTimeout(() => {
          socket.disconnect();
          this.decrementConnectionCount(clientIP);
        }, CONNECTION_TIMEOUT_MS);

        connectionTimeoutMap.set(socket.id, timeout);

        this.logger.log(
          `✅ User ${socket.userId} connected with socket ${socket.id} from IP ${clientIP} - Added to personal room`
        );

        return true;
      } catch (jwtError) {
        this.logger.error(
          `JWT verification failed for socket ${socket.id}: ${jwtError.message}`
        );
        socket.emit("error", { message: "Token JWT inválido ou expirado" });
        socket.disconnect();
        return false;
      }
    } catch (error) {
      this.logger.error(
        `Authentication failed for socket ${socket.id}: ${error.message}`,
        error.stack
      );
      socket.emit("error", { message: "Falha na autenticação" });
      socket.disconnect();
      return false;
    }
  }

  // ✅ DESCONEXÃO
  handleDisconnect(socket: AuthenticatedSocket): void {
    const clientIP = socket.handshake.address;

    // ✅ REMOVER USUÁRIO DO ROOM PESSOAL
    if (socket.userId) {
      socket.leave(socket.userId);
      this.logger.log(
        `✅ User ${socket.userId} removed from personal room on disconnect`
      );
    }

    // Cleanup connection count and timeout
    this.decrementConnectionCount(clientIP);

    const timeout = connectionTimeoutMap.get(socket.id);
    if (timeout) {
      clearTimeout(timeout);
      connectionTimeoutMap.delete(socket.id);
    }

    this.logger.log(
      `✅ User ${socket.userId} disconnected (socket ${socket.id}) - Removed from personal room`
    );
  }

  // ✅ VALIDAÇÃO DE AUTENTICAÇÃO
  requireAuth(socket: AuthenticatedSocket): boolean {
    if (!socket.userId) {
      socket.emit("error", { message: "Authentication required" });
      return false;
    }
    return true;
  }

  // ✅ RATE LIMITING
  checkConnectionRateLimit(ip: string): boolean {
    const currentConnections = connectionsByIP.get(ip) || 0;
    if (currentConnections >= MAX_CONNECTIONS_PER_IP) {
      this.logger.warn(
        `Rate limit exceeded for IP ${ip}: ${currentConnections} connections`
      );
      return false;
    }
    return true;
  }

  checkMessageRateLimit(userId: string): boolean {
    const now = Date.now();
    const userTimes = userMessageTimes.get(userId) || [];

    // Remove timestamps older than the window
    const recentTimes = userTimes.filter(
      (time) => now - time < RATE_LIMIT_WINDOW_MS
    );

    if (recentTimes.length >= MAX_MESSAGES_PER_MINUTE) {
      this.logger.warn(`Message rate limit exceeded for user ${userId}`);
      return false;
    }

    recentTimes.push(now);
    userMessageTimes.set(userId, recentTimes);
    return true;
  }

  private incrementConnectionCount(ip: string): void {
    const currentCount = connectionsByIP.get(ip) || 0;
    connectionsByIP.set(ip, currentCount + 1);
  }

  private decrementConnectionCount(ip: string): void {
    const currentCount = connectionsByIP.get(ip) || 0;
    if (currentCount <= 1) {
      connectionsByIP.delete(ip);
    } else {
      connectionsByIP.set(ip, currentCount - 1);
    }
  }
}
