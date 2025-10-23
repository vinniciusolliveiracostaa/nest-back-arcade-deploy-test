import { User } from "./user.entity";

export interface AuthRequest extends Request {
  user: User;
}
