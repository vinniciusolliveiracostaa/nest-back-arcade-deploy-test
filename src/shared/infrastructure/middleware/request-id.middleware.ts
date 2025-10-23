import { Injectable, NestMiddleware } from "@nestjs/common";
import { Request, Response, NextFunction } from "express";
import { v4 as uuidv4 } from "uuid";

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const requestId = uuidv4();

    // Adicionar request ID ao request
    (req as any).requestId = requestId;

    // Adicionar request ID ao response header
    res.setHeader("X-Request-ID", requestId);

    next();
  }
}
