import { Injectable } from '@nestjs/common'
import { PrismaAdapter } from '../../../../shared/infrastructure/adapters/database/prisma.adapter'
import { UserRepository } from '../../domain/repositories/user.repository'
import { User } from '../../domain/entities/user.entity'
import { UserRole } from '../../domain/enums/user-role.enum'

@Injectable()
export class PrismaUserRepository
  extends PrismaAdapter
  implements UserRepository
{
  async findById(id: string): Promise<User | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
    })

    if (!user) return null

    return User.restore(
      user.id,
      user.name,
      user.email,
      user.password,
      UserRole.USER,
      user.isEmailConfirmed,
      user.verificationCode || undefined,
      user.resetPasswordCode || undefined,
      user.resetPasswordExpires || undefined,
      user.createdAt,
      (user as any).updatedAt || user.createdAt,
    )
  }

  async findByEmail(
    email: string,
    tokenContent?: boolean,
  ): Promise<User | null> {
    try {
      console.log(`🔍 Buscando usuário por email: ${email}`)
      let user
      if (tokenContent) {
        user = await this.prisma.user.findUnique({
          where: { email: email.toLowerCase() },
          select: {
            id: true,
            email: true,
            name: true,
            isEmailConfirmed: true,
            password: true,
          },
        })
      } else {
        user = await this.prisma.user.findUnique({
          where: { email: email.toLowerCase() },
        })
      }

      if (!user) {
        console.log(`❌ Usuário não encontrado no banco: ${email}`)
        return null
      }

      console.log(`✅ Usuário encontrado no banco: ${user.id}`)

      return User.restore(
        user.id,
        user.name,
        user.email,
        user.password,
        UserRole.USER,
        user.isEmailConfirmed,
        user.verificationCode || undefined,
        user.resetPasswordCode || undefined,
        user.resetPasswordExpires || undefined,
        user.createdAt || undefined,
        (user as any).updatedAt || user.createdAt || undefined,
      )
    } catch (error) {
      console.error(`💥 Erro ao buscar usuário por email ${email}:`, error)
      throw error
    }
  }

  async findByVerificationCode(code: string): Promise<User | null> {
    const user = await this.prisma.user.findFirst({
      where: { verificationCode: code },
    })

    if (!user) return null

    return User.restore(
      user.id,
      user.name,
      user.email,
      user.password,
      UserRole.USER,
      user.isEmailConfirmed,
      user.verificationCode || undefined,
      user.resetPasswordCode || undefined,
      user.resetPasswordExpires || undefined,
      user.createdAt,
      (user as any).updatedAt || user.createdAt,
    )
  }

  async findByResetPasswordCode(code: string): Promise<User | null> {
    const user = await this.prisma.user.findFirst({
      where: { resetPasswordCode: code },
    })

    if (!user) return null

    return User.restore(
      user.id,
      user.name,
      user.email,
      user.password,
      UserRole.USER,
      user.isEmailConfirmed,
      user.verificationCode || undefined,
      user.resetPasswordCode || undefined,
      user.resetPasswordExpires || undefined,
      user.createdAt,
      (user as any).updatedAt || user.createdAt,
    )
  }

  async save(user: User): Promise<User> {
    const created = await this.prisma.user.create({
      data: {
        id: user.id,
        name: user.name,
        email: user.email.toString(),
        password: user.password.getHash(),
        isEmailConfirmed: user.isEmailConfirmed,
        verificationCode: user.verificationCode,
        resetPasswordCode: user.resetPasswordCode,
        resetPasswordExpires: user.resetPasswordExpires,
      },
    })

    return User.restore(
      created.id,
      created.name,
      created.email,
      created.password,
      UserRole.USER,
      created.isEmailConfirmed,
      created.verificationCode || undefined,
      created.resetPasswordCode || undefined,
      created.resetPasswordExpires || undefined,
      created.createdAt,
      (created as any).updatedAt || created.createdAt,
    )
  }

  async update(user: User): Promise<User> {
    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        name: user.name,
        email: user.email.toString(),
        password: user.password.getHash(),
        isEmailConfirmed: user.isEmailConfirmed,
        verificationCode: user.verificationCode,
        resetPasswordCode: user.resetPasswordCode,
        resetPasswordExpires: user.resetPasswordExpires,
      },
    })

    return User.restore(
      updated.id,
      updated.name,
      updated.email,
      updated.password,
      UserRole.USER,
      updated.isEmailConfirmed,
      updated.verificationCode || undefined,
      updated.resetPasswordCode || undefined,
      updated.resetPasswordExpires || undefined,
      updated.createdAt,
      (updated as any).updatedAt || updated.createdAt,
    )
  }

  async delete(id: string): Promise<void> {
    await this.prisma.user.delete({
      where: { id },
    })
  }
}
