import { BaseRepository } from '../../../../shared/application/repositories/base.repository'
import { User } from '../entities/user.entity'

export interface UserRepository extends BaseRepository<User> {
  findByEmail(email: string, tokenContent?: boolean): Promise<User | null>
  findByVerificationCode(code: string): Promise<User | null>
  findByResetPasswordCode(code: string): Promise<User | null>
}
