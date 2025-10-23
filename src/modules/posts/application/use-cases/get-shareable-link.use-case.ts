import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { UseCase } from "../../../../shared/application/use-cases/base.use-case";
import { PostRepository } from "../../domain/repositories/post.repository";
import { POST_REPOSITORY_TOKEN } from "../../domain/repositories/tokens";

export interface GetShareableLinkInput {
  postId: string;
  baseUrl?: string;
}

export interface GetShareableLinkOutput {
  link: string;
}

@Injectable()
export class GetShareableLinkUseCase
  implements UseCase<GetShareableLinkInput, GetShareableLinkOutput>
{
  constructor(
    @Inject(POST_REPOSITORY_TOKEN)
    private readonly postRepository: PostRepository
  ) {}

  async execute(input: GetShareableLinkInput): Promise<GetShareableLinkOutput> {
    const exists = await this.postRepository.existsById(input.postId);

    if (!exists) {
      throw new NotFoundException(`Post com ID ${input.postId} não encontrado`);
    }

    const baseUrl =
      input.baseUrl ||
      process.env.BASE_URL ||
      "exp://mjippci-calscarin-8081.exp.direct";
    const link = `${baseUrl}/post-detail?postId=${input.postId}`;

    return { link };
  }
}
