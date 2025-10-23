import { Inject, Injectable } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { UserProfileRepository } from "../../domain/repositories/user-profile.repository";
import { USER_PROFILE_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { PrismaService } from "../../../../prisma/prisma.service";

export interface GetAllUsersInput {
  page?: number;
  pageSize?: number;
  sortBy?: "name" | "email" | "createdAt";
  sortOrder?: "asc" | "desc";
  search?: string;
}

export interface GetAllUsersOutput {
  users: Array<{
    id: string;
    name: string;
    email: string;
    profileImage?: string;
    description?: string;
    createdAt: Date;
    isEmailConfirmed: boolean;
  }>;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

@Injectable()
export class GetAllUsersUseCase
  implements UseCase<GetAllUsersInput, GetAllUsersOutput>
{
  constructor(
    @Inject(USER_PROFILE_REPOSITORY_TOKEN)
    private readonly userProfileRepository: UserProfileRepository,
    private readonly prisma: PrismaService
  ) {}

  async execute(input: GetAllUsersInput): Promise<GetAllUsersOutput> {
    // Valores padrão para paginação
    const page = Math.max(1, input.page || 1);
    const pageSize = Math.min(50, Math.max(1, input.pageSize || 20)); // Entre 1 e 50
    const skip = (page - 1) * pageSize;
    const sortBy = input.sortBy || "createdAt";
    const sortOrder = input.sortOrder || "desc";

    // Construir filtros de busca
    const whereClause: any = {};

    if (input.search) {
      const searchTerm = input.search.trim();
      if (searchTerm.length >= 2) {
        whereClause.OR = [
          {
            name: {
              contains: searchTerm,
              mode: "insensitive",
            },
          },
          {
            email: {
              contains: searchTerm,
              mode: "insensitive",
            },
          },
        ];
      }
    }

    // Buscar total de usuários (para paginação)
    const total = await this.prisma.user.count({
      where: whereClause,
    });

    // Buscar usuários com paginação
    const users = await this.prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        email: true,
        profileImage: true,
        description: true,
        createdAt: true,
        isEmailConfirmed: true,
      },
      orderBy: {
        [sortBy]: sortOrder,
      },
      skip,
      take: pageSize,
    });

    // Calcular dados de paginação
    const totalPages = Math.ceil(total / pageSize);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;

    return {
      users: users.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        profileImage: user.profileImage || undefined,
        description: user.description || undefined,
        createdAt: user.createdAt,
        isEmailConfirmed: user.isEmailConfirmed,
      })),
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
        hasNext,
        hasPrev,
      },
    };
  }
}
