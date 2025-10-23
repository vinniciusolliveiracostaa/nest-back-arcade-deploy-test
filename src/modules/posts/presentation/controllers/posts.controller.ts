import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseInterceptors,
  UploadedFiles,
  Req,
  UseGuards,
  UnauthorizedException,
  Query,
  Put,
} from '@nestjs/common'
import { FileFieldsInterceptor } from '@nestjs/platform-express'
import { CreatePostUseCase } from '../../application/use-cases/create-post.use-case'
import { CreateCommentUseCase } from '../../application/use-cases/create-comment.use-case'
import { DeleteCommentUseCase } from '../../application/use-cases/delete-comment.use-case'
import { DeletePostUseCase } from '../../application/use-cases/delete-post.use-case'
import { FindAllPostsUseCase } from '../../application/use-cases/find-all-posts.use-case'
import { FindPostByIdUseCase } from '../../application/use-cases/find-post-by-id.use-case'
import { LikePostUseCase } from '../../application/use-cases/like-post.use-case'
import { UnlikePostUseCase } from '../../application/use-cases/unlike-post.use-case'
import { GetPersonalizedFeedUseCase } from '../../application/use-cases/get-personalized-feed.use-case'
import { GetGlobalFeedUseCase } from '../../application/use-cases/get-global-feed.use-case'
import { GetCommunityFeedUseCase } from '../../application/use-cases/get-community-feed.use-case'
import { FindCommentsByPostUseCase } from '../../application/use-cases/find-comments-by-post.use-case'
import { FindLikesByPostUseCase } from '../../application/use-cases/find-likes-by-post.use-case'
import { CreatePostDto, VoteDto } from '../dtos/create-post.dto'
import { UpdatePostDto } from '../dtos/update-post.dto'
import { CreateCommentDto } from '../dtos/create-comment.dto'
import { UpdatePostUseCase } from '../../application/use-cases/update-post.use-case'
import { GetPostCommentsUseCase } from '../../application/use-cases/get-post-comments.use-case'
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard'
import { VoteForPollUseCase } from '../../application/use-cases/votefor-poll.use-case'
import { GetUserPostsUseCase } from '../../application/use-cases/get-user-posts.use-case'

@Controller('posts')
@UseGuards(JwtAuthGuard)
export class PostsController {
  constructor(
    private readonly createPostUseCase: CreatePostUseCase,
    private readonly createCommentUseCase: CreateCommentUseCase,
    private readonly deleteCommentUseCase: DeleteCommentUseCase,
    private readonly deletePostUseCase: DeletePostUseCase,
    private readonly findAllPostsUseCase: FindAllPostsUseCase,
    private readonly findPostByIdUseCase: FindPostByIdUseCase,
    private readonly likePostUseCase: LikePostUseCase,
    private readonly unlikePostUseCase: UnlikePostUseCase,
    private readonly getPersonalizedFeedUseCase: GetPersonalizedFeedUseCase,
    private readonly getGlobalFeedUseCase: GetGlobalFeedUseCase,
    private readonly getCommunityFeedUseCase: GetCommunityFeedUseCase,
    private readonly getUserPostUseCase: GetUserPostsUseCase,
    private readonly findCommentsByPostUseCase: FindCommentsByPostUseCase,
    private readonly findLikesByPostUseCase: FindLikesByPostUseCase,
    private readonly updatePostUseCase: UpdatePostUseCase,
    private readonly getPostCommentsUseCase: GetPostCommentsUseCase,
    private readonly voteForPollUseCase: VoteForPollUseCase,
  ) {}

  private validateUser(req: any): string {
    const userId = req.user?.id
    if (!userId) {
      throw new UnauthorizedException('User not authenticated')
    }
    return userId
  }

  // 📰 FEEDS (Visualização)
  @Get('feed/personalized')
  async getPersonalizedFeed(
    @Query('page') page: string = '1',
    @Query('pageSize') pageSize: string = '10',
    @Req() req: any,
  ) {
    const userId = this.validateUser(req)
    return this.getPersonalizedFeedUseCase.execute({
      userId,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    })
  }

  @Get('feed/global')
  async getGlobalFeed(
    @Query('page') page: string = '1',
    @Query('pageSize') pageSize: string = '10',
    @Req() req: any,
  ) {
    const currentUserId = this.validateUser(req)
    return this.getGlobalFeedUseCase.execute({
      currentUserId,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    })
  }

  @Get('feed/community/:communityId')
  async getCommunityFeed(
    @Param('communityId') communityId: string,
    @Query('page') page: string = '1',
    @Query('pageSize') pageSize: string = '10',
    @Req() req: any,
  ) {
    const currentUserId = this.validateUser(req)
    return this.getCommunityFeedUseCase.execute({
      communityId,
      currentUserId,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    })
  }

  // 👤 MEUS POSTS
  @Post('create')
  @UseInterceptors(FileFieldsInterceptor([{ name: 'image', maxCount: 1 }]))
  async create(
    @Body() createPostDto: CreatePostDto,
    @UploadedFiles()
    files: {
      image?: Express.Multer.File[]
    },
    @Req() req: any,
  ) {
    const userId = this.validateUser(req)
    return this.createPostUseCase.execute({
      title: createPostDto.title,
      body: createPostDto.body,
      image: files?.image?.[0],
      communityId: createPostDto.communityId,
      userId,
      pollContent: createPostDto.poll,
    })
  }

  @Get('my-posts')
  async getMyPosts(
    @Query('page') page: string = '1',
    @Query('pageSize') pageSize: string = '10',
    @Req() req: any,
  ) {
    const userId = this.validateUser(req)
    return this.findAllPostsUseCase.execute({
      userId,
      currentUserId: userId,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    })
  }

  @Patch('my-posts/:id')
  async updateMyPost(
    @Param('id') id: string,
    @Body() updatePostDto: UpdatePostDto,
    @Req() req: any,
  ) {
    const userId = this.validateUser(req)
    return this.updatePostUseCase.execute({
      postId: id,
      userId,
      title: updatePostDto.title,
      body: updatePostDto.body,
      textColor: updatePostDto.textColor,
      textAlign: updatePostDto.textAlign,
      isItalic: updatePostDto.isItalic,
    })
  }

  @Delete('my-posts/:id')
  async deleteMyPost(@Param('id') id: string, @Req() req: any) {
    const userId = this.validateUser(req)
    return this.deletePostUseCase.execute({
      postId: id,
      userId,
    })
  }

  // 🔍 POSTS DE USUÁRIO ESPECÍFICO
  @Get('user/:userId')
  async getUserPosts(
    @Param('userId') userId: string,
    @Query('page') page: string = '1',
    @Query('pageSize') pageSize: string = '10',
    @Req() req: any,
  ) {
    const currentUserId = this.validateUser(req);
    

    return this.getUserPostUseCase.execute({
      userId,
      currentUserId,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
  }

  // 🔧 POSTS GERAIS (CRUD Básico - SEGURO)
  @Get('all')
  async findAll(
    @Query('page') page: string = '1',
    @Query('pageSize') pageSize: string = '10',
    @Req() req: any,
  ) {
    const currentUserId = this.validateUser(req)
    return this.findAllPostsUseCase.execute({
      currentUserId,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    })
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @Req() req: any) {
    const currentUserId = this.validateUser(req)
    return this.findPostByIdUseCase.execute({
      postId: id,
      currentUserId,
    })
  }

  @Delete('delete/:id')
  async remove(@Param('id') id: string, @Req() req: any) {
    const userId = this.validateUser(req)
    return this.deletePostUseCase.execute({
      postId: id,
      userId,
    })
  }

  @Get(':id/share')
  async getShareLink(@Param('id') id: string) {
    return {
      link: `exp://mjippci-calscarin-8081.exp.direct/post-detail?postId=${id}`,
    }
  }

  // ❤️ CURTIDAS
  @Post(':id/like')
  async likePost(@Param('id') postId: string, @Req() req: any) {
    const userId = this.validateUser(req)
    return this.likePostUseCase.execute({
      postId,
      userId,
    })
  }

  @Delete(':id/like')
  async unlikePost(@Param('id') postId: string, @Req() req: any) {
    const userId = this.validateUser(req)
    return this.unlikePostUseCase.execute({
      postId,
      userId,
    })
  }

  @Get(':id/likes')
  async getPostLikes(@Param('id') postId: string) {
    return this.findLikesByPostUseCase.execute({ postId })
  }

  // 💬 COMENTÁRIOS
  @Post(':id/comments')
  async createComment(
    @Param('id') postId: string,
    @Body() createCommentDto: CreateCommentDto,
    @Req() req: any,
  ) {
    const userId = this.validateUser(req)
    return this.createCommentUseCase.execute({
      postId,
      content: createCommentDto.content,
      userId,
    })
  }

  @Get(':id/comments')
  async getPostComments(
    @Param('id') postId: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.getPostCommentsUseCase.execute({
      postId,
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
    })
  }

  @Delete('comments/:id')
  async deleteComment(@Param('id') commentId: string, @Req() req: any) {
    const userId = this.validateUser(req)
    return this.deleteCommentUseCase.execute({
      commentId,
      userId,
    })
  }
  
  @Put('poll/vote')
  async voteForPoll(@Req() req: any, @Body() voteDto: VoteDto) {
    const userId = this.validateUser(req)
    return this.voteForPollUseCase.execute({
      optionId: voteDto.optionId,
      postId: voteDto.postId,
      userId,
    })
  }
}
