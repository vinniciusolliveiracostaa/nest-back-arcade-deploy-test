import {
  Controller,
  Post,
  Delete,
  Get,
  Param,
  UseGuards,
  Req,
  ForbiddenException,
  BadRequestException,
  Query,
} from "@nestjs/common";
import { FollowUserUseCase } from "../../application/use-cases/follow-user.use-case";
import { UnfollowUserUseCase } from "../../application/use-cases/unfollow-user.use-case";
import { GetFollowersUseCase } from "../../application/use-cases/get-followers.use-case";
import { GetFollowingUseCase } from "../../application/use-cases/get-following.use-case";
import { GetMutualFollowersUseCase } from "../../application/use-cases/get-mutual-followers.use-case";
import { IsFollowingUseCase } from "../../application/use-cases/is-following.use-case";
import { JwtAuthGuard } from "../../../auth/presentation/guards/jwt-auth.guard";

@Controller("follow")
@UseGuards(JwtAuthGuard)
export class FollowController {
  constructor(
    private readonly followUserUseCase: FollowUserUseCase,
    private readonly unfollowUserUseCase: UnfollowUserUseCase,
    private readonly getFollowersUseCase: GetFollowersUseCase,
    private readonly getFollowingUseCase: GetFollowingUseCase,
    private readonly getMutualFollowersUseCase: GetMutualFollowersUseCase,
    private readonly isFollowingUseCase: IsFollowingUseCase
  ) {}

  private validateUserAction(
    loggedUserId: string,
    requestedUserId: string
  ): void {
    if (loggedUserId !== requestedUserId) {
      throw new ForbiddenException(
        "Você só pode executar ações de follow/unfollow em seu próprio nome"
      );
    }
  }

  private validateNotSelfFollow(userId: string, followedUserId: string): void {
    if (userId === followedUserId) {
      throw new BadRequestException(
        "Você não pode seguir/deixar de seguir a si mesmo"
      );
    }
  }

  @Post(":userId/follow/:followedUserId")
  async followUser(
    @Param("userId") userId: string,
    @Param("followedUserId") followedUserId: string,
    @Req() req: any
  ) {
    const loggedUserId = req.user?.id;

    // CRÍTICO: Verificar se userId é o usuário logado através do JWT
    this.validateUserAction(loggedUserId, userId);

    // Verificar se usuário não está tentando seguir a si mesmo
    this.validateNotSelfFollow(userId, followedUserId);

    return this.followUserUseCase.execute({
      followingUserId: userId,
      followedUserId,
    });
  }

  @Delete(":userId/unfollow/:followedUserId")
  async unfollowUser(
    @Param("userId") userId: string,
    @Param("followedUserId") followedUserId: string,
    @Req() req: any
  ) {
    const loggedUserId = req.user?.id;

    // CRÍTICO: Verificar se userId é o usuário logado através do JWT
    this.validateUserAction(loggedUserId, userId);

    // Verificar se usuário não está tentando deixar de seguir a si mesmo
    this.validateNotSelfFollow(userId, followedUserId);

    return this.unfollowUserUseCase.execute({
      followingUserId: userId,
      followedUserId,
    });
  }

  @Get(":userId/followers")
  async getFollowers(
    @Param("userId") userId: string,
    @Query("page") page: string = "1",
    @Query("pageSize") pageSize: string = "10"
  ) {
    return this.getFollowersUseCase.execute({
      userId,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
  }

  @Get(":userId/following")
  async getFollowing(
    @Param("userId") userId: string,
    @Query("page") page: string = "1",
    @Query("pageSize") pageSize: string = "10"
  ) {
    return this.getFollowingUseCase.execute({
      userId,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
    });
  }

  @Get(":userId/mutual-followers")
  async getMutualFollowers(@Param("userId") userId: string) {
    return this.getMutualFollowersUseCase.execute({ userId });
  }

  @Get("is-following/:targetUserId")
  async isFollowing(
    @Param("targetUserId") targetUserId: string,
    @Req() req: any
  ) {
    const currentUserId = req.user?.id;

    return this.isFollowingUseCase.execute({
      currentUserId,
      targetUserId,
    });
  }
}
