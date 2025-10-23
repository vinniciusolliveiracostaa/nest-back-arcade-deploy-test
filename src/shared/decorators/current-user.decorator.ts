import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from "@nestjs/common";
import {
  AuthenticatedRequest,
  AuthenticatedUser,
} from "../interfaces/authenticated-request.interface";

export const CurrentUser = createParamDecorator(
  (
    data: keyof AuthenticatedUser | undefined,
    ctx: ExecutionContext
  ): AuthenticatedUser | string | number => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();

    if (!request.user) {
      throw new UnauthorizedException("User not authenticated");
    }

    // Se foi especificado um campo específico, retornar apenas esse campo
    if (data) {
      return request.user[data];
    }

    // Caso contrário, retornar o usuário completo
    return request.user;
  }
);

export const CurrentUserData = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    return request.user;
  }
);
