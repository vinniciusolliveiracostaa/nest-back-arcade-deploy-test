import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { IpRateLimiterService } from "../../../../shared/infrastructure/services/ip-rate-limiter.service";

@Injectable()
export class LocalAuthGuard extends AuthGuard("local") {
  constructor(private readonly ipRateLimiter: IpRateLimiterService) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const ip = request.ip || request.connection.remoteAddress || "unknown";

    // Verificar rate limiting por IP
    const rateLimit = this.ipRateLimiter.checkRateLimit(ip);

    if (!rateLimit.allowed) {
      throw new HttpException(
        {
          message: "Too many login attempts from this IP",
          blockedUntil: rateLimit.blockedUntil,
          remainingAttempts: 0,
        },
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    return super.canActivate(context);
  }

  handleRequest(err, user) {
    if (err || !user) {
      throw new UnauthorizedException(err?.message || "Credenciais inválidas");
    }

    return user;
  }
}
