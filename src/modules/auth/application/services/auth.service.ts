import { Injectable, Inject } from "@nestjs/common";
import { UserRepository } from "../../domain/repositories/user.repository";
import { USER_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { Password } from "../../domain/value-objects/password.vo";
import { PrismaService } from "../../../../prisma/prisma.service";

@Injectable()
export class AuthService {
  constructor(
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: UserRepository,
    private readonly prisma: PrismaService
  ) {}

  async validateUser(email: string, password: string): Promise<any> {
    try {
      // Find user by email
      const user = await this.userRepository.findByEmail(email);
      if (!user) {
        return null;
      }

      // Validate password
      const isValidPassword = await user.password.compare(password);

      if (!isValidPassword) {
        return null;
      }

      // Return user data without password
      return {
        id: user.id,
        name: user.name,
        email: user.email.value,
        role: user.role,
        isEmailConfirmed: Boolean(user.isEmailConfirmed),
        createdAt: user.createdAt,
      };
    } catch (error) {
      console.error(`💥 Erro na validação do usuário ${email}:`, error);
      return null;
    }
  }

  async validateUserPassword(
    userId: string,
    password: string
  ): Promise<boolean> {
    try {
      const user = await this.userRepository.findById(userId);
      if (!user) {
        return false;
      }

      return await user.password.compare(password);
    } catch (error) {
      return false;
    }
  }

  async updatePassword(userId: string, newPassword: string): Promise<void> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new Error("Usuário não encontrado");
    }

    // Criar novo password hash
    const hashedPassword = await Password.create(newPassword);

    // Atualizar a senha do usuário
    user.updatePassword(hashedPassword);

    // Salvar no repositório
    await this.userRepository.update(user);
  }

  async invalidateAllUserTokens(userId: string): Promise<void> {
    try {
      // Invalidar todos os refresh tokens do usuário
      await this.prisma.refreshToken.deleteMany({
        where: { userId },
      });

      // Adicionar tokens ativos à lista de invalidados (simulação)
      // Em uma implementação real, você precisaria buscar tokens JWT ativos
      // Por enquanto, vamos apenas limpar os refresh tokens

      console.log(`Todos os tokens do usuário ${userId} foram invalidados`);
    } catch (error) {
      console.error(`Erro ao invalidar tokens do usuário ${userId}:`, error);
      throw error;
    }
  }

  async deleteUser(userId: string): Promise<void> {
    try {
      // Implementar soft delete primeiro
      await this.prisma.user.update({
        where: { id: userId },
        data: {
          email: `deleted_${userId}@deleted.com`,
          name: `Usuário Deletado`,
          password: "deleted",
        },
      });

      // Invalidar todos os tokens
      await this.invalidateAllUserTokens(userId);
    } catch (error) {
      console.error(`Erro ao deletar usuário ${userId}:`, error);
      throw error;
    }
  }

  async getUserById(userId: string): Promise<any> {
    try {
      const user = await this.userRepository.findById(userId);
      if (!user) {
        return null;
      }

      return {
        id: user.id,
        name: user.name,
        email: user.email.value,
        role: user.role,
        isEmailConfirmed: user.isEmailConfirmed,
        createdAt: user.createdAt,
      };
    } catch (error) {
      return null;
    }
  }
}
