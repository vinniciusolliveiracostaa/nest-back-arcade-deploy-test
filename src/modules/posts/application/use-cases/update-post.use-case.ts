import {
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { PostRepository } from "../../domain/repositories/post.repository";
import { POST_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface UpdatePostInput {
  postId: string;
  userId: string;
  title?: string;
  body?: string;
  textColor?: string;
  textAlign?: string;
  isItalic?: boolean;
}

export interface UpdatePostOutput {
  id: string;
  title: string;
  body: string;
  textColor?: string;
  textAlign?: string;
  isItalic: boolean;
  updatedAt: Date;
}

@Injectable()
export class UpdatePostUseCase
  implements UseCase<UpdatePostInput, UpdatePostOutput>
{
  constructor(
    @Inject(POST_REPOSITORY_TOKEN)
    private readonly postRepository: PostRepository
  ) {}

  async execute(input: UpdatePostInput): Promise<UpdatePostOutput> {
    const post = await this.postRepository.findById(input.postId);

    if (!post) {
      throw new NotFoundException(`Post com ID ${input.postId} não encontrado`);
    }

    // Verificar se o usuário é o dono do post
    if (post.userId !== input.userId) {
      throw new ForbiddenException("Você só pode editar seus próprios posts");
    }

    // Validação: pelo menos title ou body deve estar presente
    const hasTitle = input.title !== undefined && input.title.trim().length > 0;
    const hasBody = input.body !== undefined && input.body.trim().length > 0;
    const existingTitle = post.title && post.title.trim().length > 0;
    const existingBody = post.body && post.body.trim().length > 0;

    // Se está removendo tanto título quanto body, deve ter pelo menos um
    if (!hasTitle && !hasBody && !existingTitle && !existingBody) {
      throw new BadRequestException(
        "Post deve ter pelo menos um título ou conteúdo"
      );
    }

    // Atualizar conteúdo se fornecido
    if (input.title !== undefined || input.body !== undefined) {
      post.updateContent(input.title, input.body);
    }

    // Atualizar estilo se fornecido
    if (
      input.textColor !== undefined ||
      input.textAlign !== undefined ||
      input.isItalic !== undefined
    ) {
      post.updateStyling(input.textColor, input.textAlign, input.isItalic);
    }

    // Salvar as alterações
    const updatedPost = await this.postRepository.update(post);

    return {
      id: updatedPost.id,
      title: updatedPost.title,
      body: updatedPost.body,
      textColor: updatedPost.textColorValue,
      textAlign: updatedPost.textAlign,
      isItalic: updatedPost.isItalic,
      updatedAt: updatedPost.updatedAt || new Date(),
    };
  }
}
