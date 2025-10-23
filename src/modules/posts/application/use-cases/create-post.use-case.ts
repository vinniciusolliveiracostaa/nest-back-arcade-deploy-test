import { Inject, Injectable, BadRequestException, Logger } from '@nestjs/common'
import { UseCase } from '../../../../shared/application/use-cases/base.use-case'
import { PollContent, Post } from '../../domain/entities/post.entity'
import { PostRepository } from '../../domain/repositories/post.repository'
import { ImageUploadService } from '../../domain/services/image-upload.service'
import { CreateNotificationUseCase } from '../../../firebase-notification/application/use-cases/create-notification.use-case'
import { TargetType, NotificationType } from '../../../firebase-notification/domain/entities/notification.entity'
import { FollowRepository } from '../../../follow/domain/repositories/follow.repository'
import {
  POST_REPOSITORY_TOKEN,
  IMAGE_UPLOAD_SERVICE_TOKEN,
} from '../../domain/repositories/tokens'
import { FOLLOW_REPOSITORY_TOKEN } from '../../../follow/domain/repositories/tokens'
import { PostType } from '../../domain/enums/post-type.enum'
import { PostContent } from '../../domain/value-objects/post-content.vo'
import type { TextAlign } from '../../domain/enums/text-align.enum'
import { Poll } from '../../domain/entities/poll.entity'

export interface CreatePostInput {
  title?: string
  body?: string
  userId: string
  communityId?: string
  textColor?: string
  textAlign?: string
  isItalic?: boolean | string
  image?: Express.Multer.File
  pollContent?: PollContent
}

export interface CreatePostOutput {
  id: string
  title: string
  body: string
  image?: string
  postType: string
  textColor?: string
  textAlign?: string
  isItalic: boolean
  userId: string
  communityId?: string
  poll?: CreatePollOutput
  createdAt: Date
  updatedAt: Date
}

export interface CreateOptionOutput {
  id: string
  name: string
  votes: number
  createdAt?: Date
  updatedAt?: Date
}

export interface CreatePollOutput {
  id: string
  multi: boolean
  options: CreateOptionOutput[]
  createdAt?: Date
  updatedAt?: Date
}

@Injectable()
export class CreatePostUseCase
  implements UseCase<CreatePostInput, CreatePostOutput>
{
  private readonly logger = new Logger(CreatePostUseCase.name)

  constructor(
    @Inject(POST_REPOSITORY_TOKEN)
    private readonly postRepository: PostRepository,
    @Inject(IMAGE_UPLOAD_SERVICE_TOKEN)
    private readonly imageUploadService: ImageUploadService,
    @Inject(FOLLOW_REPOSITORY_TOKEN)
    private readonly followRepository: FollowRepository,
    private readonly createNotification: CreateNotificationUseCase,
  ) {}

  async execute(input: CreatePostInput): Promise<CreatePostOutput> {
    try {
      let imageUrl: string | undefined

      // Upload da imagem se fornecida
      if (input.image) {
        const uploadResult = await this.imageUploadService.uploadPostImage(
          input.image,
        )
        imageUrl = uploadResult.secure_url
      }

      // Processamento do isItalic
      let isItalic: boolean
      if (typeof input.isItalic === 'string') {
        isItalic = input.isItalic === 'true'
      } else {
        isItalic = input.isItalic ?? false
      }

      // Processamento do textAlign
      let processedTextAlign: string | undefined
      if (
        input.textAlign &&
        typeof input.textAlign === 'string' &&
        input.textAlign.trim() !== '' &&
        input.textAlign !== 'undefined' &&
        input.textAlign !== 'null'
      ) {
        const validAlignments = ['left', 'center', 'right']
        if (validAlignments.includes(input.textAlign.toLowerCase())) {
          processedTextAlign = input.textAlign.toLowerCase()
        }
      }

      // Processamento do textColor
      let processedTextColor: string | undefined
      if (
        input.textColor &&
        typeof input.textColor === 'string' &&
        input.textColor.trim() !== '' &&
        input.textColor !== 'undefined' &&
        input.textColor !== 'null'
      ) {
        processedTextColor = input.textColor
      }

      // Processamento do communityId
      let processedCommunityId: string | undefined
      if (
        input.communityId &&
        typeof input.communityId === 'string' &&
        input.communityId.trim() !== '' &&
        input.communityId !== 'undefined' &&
        input.communityId !== 'null'
      ) {
        processedCommunityId = input.communityId
      }

      // Criação da entidade Post
      const post = Post.create(
        input.title || '',
        input.body || '',
        input.userId,
        input.pollContent || undefined,
        {
          communityId: processedCommunityId,
          image: imageUrl,
          textColor: processedTextColor,
          textAlign: processedTextAlign,
          isItalic: isItalic,
        },
      )
      
      let savedPoll = undefined
      
      // Salvar no repositório
      const savedPost = await this.postRepository.save(post)
      
      if (savedPost.poll) {
        const savedOptions = savedPost.poll.options.map((o) => ({
          id: o.id,
          name: o.name,
          votes: o.votes,
          createdAt: o.createdAt,
        }))
        savedPoll = {
          id: savedPost.poll.id,
          postId: savedPost.poll.postId,
          multi: savedPost.poll.multi_choice,
          options: savedOptions,
          createdAt: savedPost.poll.createdAt,
        }
      }

      // NOTIFICAR SEGUIDORES SOBRE NOVO POST
      this.notifyFollowersAboutNewPost(input.userId, savedPost.id, savedPost.title || savedPost.body)
        .catch(error => {
          this.logger.error(`Erro ao notificar seguidores sobre post ${savedPost.id}:`, error)
        })

      this.logger.log(`Post criado com sucesso: ${savedPost.id}`)
      
      return {
        id: savedPost.id,
        title: savedPost.title,
        body: savedPost.body,
        image: savedPost.imageUrl,
        postType: savedPost.postType,
        textColor: savedPost.textColorValue,
        textAlign: savedPost.textAlign,
        isItalic: savedPost.isItalic,
        userId: savedPost.userId,
        poll: savedPoll,
        communityId: savedPost.communityId,
        createdAt: savedPost.createdAt,
        updatedAt: savedPost.updatedAt,
      }
    } catch (error) {
      if (
        error.message.includes('TextColor') ||
        error.message.includes('PostContent') ||
        error.message.includes('ImageUrl')
      ) {
        throw new BadRequestException(`Erro de validação: ${error.message}`)
      }

      this.logger.error('Erro ao criar post:', error)
      throw new BadRequestException(`Erro ao criar postagem: ${error.message}`)
    }
  }

  private async notifyFollowersAboutNewPost(
    authorId: string,
    postId: string,
    postPreview: string,
  ): Promise<void> {
    try {
      // Busca seguidores do autor
      const followers = await this.followRepository.findFollowersByUserId(authorId)
      
      if (followers.length === 0) {
        this.logger.log(`Nenhum seguidor para notificar sobre post ${postId}`)
        return
      }

      // Trunca o preview para 100 caracteres
      const content = postPreview.length > 100 
        ? `${postPreview.substring(0, 100)}...` 
        : postPreview

      // Envia notificações em paralelo para todos os seguidores
      const notifications = followers.map(follower =>
        this.createNotification.execute({
          targetId: follower.followerId,
          targetType: TargetType.USER,
          type: NotificationType.NEW_POST,
          content,
          senderId: authorId,
          entityId: postId,
          entityType: 'POST',
        })
      )

      await Promise.all(notifications)
      
      this.logger.log(`Notificações enviadas para ${followers.length} seguidores sobre post ${postId}`)
    } catch (error) {
      this.logger.error('Erro ao notificar seguidores:', error)
      throw error
    }
  }
}