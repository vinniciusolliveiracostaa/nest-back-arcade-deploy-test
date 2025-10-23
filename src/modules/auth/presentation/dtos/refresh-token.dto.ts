import { IsOptional } from "class-validator";

export class RefreshTokenDto {
  @IsOptional()
  refresh_token?: any;
}
