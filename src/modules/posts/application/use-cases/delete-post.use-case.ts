import {
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { PostRepository } from "../../domain/repositories/post.repository";
import { POST_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";
import { PrismaService } from "../../../../prisma/prisma.service";

export interface DeletePostInput {
  postId: string;
  userId: string;
  isAdminOperation?: boolean;
}

export interface DeletePostOutput {
  success: boolean;
  message: string;
}

@Injectable()
export class DeletePostUseCase
  implements UseCase<DeletePostInput, DeletePostOutput>
{
  constructor(
    @Inject(POST_REPOSITORY_TOKEN)
    private readonly postRepository: PostRepository,
    private readonly prisma: PrismaService
  ) {}

  async execute(input: DeletePostInput): Promise<DeletePostOutput> {
    const post = await this.postRepository.findById(input.postId);

    if (!post) {
      throw new NotFoundException(`Post com ID ${input.postId} não encontrado`);
    }

    // Verificar se o usuário tem permissão
    if (!input.isAdminOperation && !post.canBeDeletedBy(input.userId)) {
      throw new ForbiddenException(
        "Você não tem permissão para deletar este post"
      );
    }

    // 🔹 Deletar dependências primeiro para evitar erro de integridade
    await this.prisma.like.deleteMany({
      where: { postId: input.postId },
    });

    await this.prisma.comment.deleteMany({
      where: { postId: input.postId },
    });

    await this.prisma.votes.deleteMany({
      where: { post_id: input.postId },
    });

    // 🔹 Finalmente, deletar o post
    await this.postRepository.delete(input.postId);

    return {
      success: true,
      message: "Post deletado com sucesso",
    };
  }
}
