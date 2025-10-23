import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseInterceptors,
  UploadedFile,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
  Query,
  UnauthorizedException,
  NotFoundException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { GetUserProfileUseCase } from "../../application/use-cases/get-user-profile.use-case";
import { GetAllUsersUseCase } from "../../application/use-cases/get-all-users.use-case";
import { UpdateProfileUseCase } from "../../application/use-cases/update-profile.use-case";
import { UploadProfileImageUseCase } from "../../application/use-cases/upload-profile-image.use-case";
import { UploadBannerImageUseCase } from "../../application/use-cases/upload-banner-image.use-case";
import { RemoveProfileImageUseCase } from "../../application/use-cases/remove-profile-image.use-case";
import { RemoveBannerImageUseCase } from "../../application/use-cases/remove-banner-image.use-case";
import { UpdateProfileDto } from "../dtos/update-profile.dto";
import { ChangePasswordDto } from "../dtos/change-password.dto";
import { DeleteAccountDto } from "../dtos/delete-account.dto";
import { JwtAuthGuard } from "../../../auth/presentation/guards/jwt-auth.guard";
import { SearchUsersUseCase } from "../../application/use-cases/search-users.use-case";
import { ChangePasswordUseCase } from "../../application/use-cases/change-password.use-case";
import { DeleteUserUseCase } from "../../application/use-cases/delete-user.use-case";

@Controller("users")
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(
    private readonly getUserProfileUseCase: GetUserProfileUseCase,
    private readonly getAllUsersUseCase: GetAllUsersUseCase,
    private readonly updateProfileUseCase: UpdateProfileUseCase,
    private readonly uploadProfileImageUseCase: UploadProfileImageUseCase,
    private readonly uploadBannerImageUseCase: UploadBannerImageUseCase,
    private readonly removeProfileImageUseCase: RemoveProfileImageUseCase,
    private readonly removeBannerImageUseCase: RemoveBannerImageUseCase,
    private readonly searchUsersUseCase: SearchUsersUseCase,
    private readonly changePasswordUseCase: ChangePasswordUseCase,
    private readonly deleteUserUseCase: DeleteUserUseCase
  ) {}

  private validateProfileAccess(
    targetUserId: string,
    requestingUserId: string
  ): void {
    if (targetUserId !== requestingUserId) {
      throw new UnauthorizedException("Você só pode editar seu próprio perfil");
    }
  }

  private validateUser(req: any): string {
    const userId = req.user?.id;
    if (!userId) {
      throw new UnauthorizedException("User not authenticated");
    }
    return userId;
  }

  // 👤 PERFIL PRÓPRIO
  @Get("me")
  async getMyProfile(@Req() req: any) {
    const userId = this.validateUser(req);
    return this.getUserProfileUseCase.execute({ userId });
  }

  // 🔍 BUSCA DE USUÁRIOS
  @Get("search")
  async searchUsers(
    @Query("q") query: string,
    @Req() req: any,
    @Query("page") page: string = "1",
    @Query("pageSize") pageSize: string = "10",
    @Query("sortBy")
    sortBy: "relevance" | "name" | "joinDate" | "activity" = "relevance",
    @Query("sortOrder") sortOrder: "asc" | "desc" = "desc",
    @Query("hasProfileImage") hasProfileImage?: string,
    @Query("location") location?: string,
    @Query("joinedAfter") joinedAfter?: string,
    @Query("joinedBefore") joinedBefore?: string
  ) {
    const currentUserId = this.validateUser(req);

    // Validação aprimorada
    if (!query || query.trim().length < 2) {
      throw new UnauthorizedException("Query deve ter pelo menos 2 caracteres");
    }

    // Construir filtros
    const filters: any = {};

    if (hasProfileImage !== undefined) {
      filters.hasProfileImage = hasProfileImage === "true";
    }

    if (location) {
      filters.location = location;
    }

    if (joinedAfter) {
      filters.joinedAfter = new Date(joinedAfter);
    }

    if (joinedBefore) {
      filters.joinedBefore = new Date(joinedBefore);
    }

    return this.searchUsersUseCase.execute({
      query: query.trim(),
      currentUserId,
      page: parseInt(page),
      pageSize: Math.min(50, parseInt(pageSize)), // Máximo 50 por página
      filters: Object.keys(filters).length > 0 ? filters : undefined,
      sortBy,
      sortOrder,
    });
  }

  // 👥 USUÁRIOS GERAIS
  @Get()
  async findAll(
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
    @Query("sortBy") sortBy?: "name" | "email" | "createdAt",
    @Query("sortOrder") sortOrder?: "asc" | "desc",
    @Query("search") search?: string
  ) {
    return this.getAllUsersUseCase.execute({
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
      sortBy,
      sortOrder,
      search,
    });
  }

  @Get(":id")
  async findOne(@Param("id") id: string, @Req() req: any) {
    const currentUserId = this.validateUser(req);
    return this.getUserProfileUseCase.execute({ userId: id });
  }

  @Get(":id/profile")
  async getUserProfile(@Param("id") id: string, @Req() req: any) {
    const currentUserId = this.validateUser(req);
    return this.getUserProfileUseCase.execute({ userId: id });
  }

  @Get(":id/profile-with-files")
  async getProfileWithFiles(@Param("id") id: string, @Req() req: any) {
    const currentUserId = this.validateUser(req);
    const profile = await this.getUserProfileUseCase.execute({ userId: id });

    return {
      ...profile,
      hasProfileImage: !!profile.profileImage,
      hasBannerImage: !!profile.bannerImage,
    };
  }

  // 🔧 ATUALIZAÇÃO DE PERFIL
  @Put(":id")
  async update(
    @Param("id") id: string,
    @Body() updateProfileDto: UpdateProfileDto,
    @Req() req: any
  ) {
    const currentUserId = this.validateUser(req);
    this.validateProfileAccess(id, currentUserId);

    return this.updateProfileUseCase.execute({
      userId: id,
      name: updateProfileDto.name,
      email: updateProfileDto.email,
      description: updateProfileDto.description,
    });
  }

  // 🖼️ UPLOAD DE IMAGENS
  @Post(":id/profile")
  @UseInterceptors(FileInterceptor("profileImage"))
  async uploadProfileImage(
    @Param("id") id: string,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: any
  ) {
    const currentUserId = this.validateUser(req);
    this.validateProfileAccess(id, currentUserId);

    return this.uploadProfileImageUseCase.execute({
      userId: id,
      file,
    });
  }

  @Post(":id/banner")
  @UseInterceptors(FileInterceptor("bannerImage"))
  async uploadBannerImage(
    @Param("id") id: string,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: any
  ) {
    const currentUserId = this.validateUser(req);
    this.validateProfileAccess(id, currentUserId);

    return this.uploadBannerImageUseCase.execute({
      userId: id,
      file,
    });
  }

  @Delete(":id/profile")
  async removeProfileImage(@Param("id") id: string, @Req() req: any) {
    const currentUserId = this.validateUser(req);
    this.validateProfileAccess(id, currentUserId);

    return this.removeProfileImageUseCase.execute({ userId: id });
  }

  @Delete(":id/banner")
  async removeBannerImage(@Param("id") id: string, @Req() req: any) {
    const currentUserId = this.validateUser(req);
    this.validateProfileAccess(id, currentUserId);

    return this.removeBannerImageUseCase.execute({ userId: id });
  }

  // 🔐 MUDANÇA DE SENHA
  @Post("change-password")
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @Body() changePasswordDto: ChangePasswordDto,
    @Req() req: any
  ) {
    const userId = this.validateUser(req);

    return this.changePasswordUseCase.execute({
      userId,
      currentPassword: changePasswordDto.currentPassword,
      newPassword: changePasswordDto.newPassword,
    });
  }

  // 🗑️ EXCLUSÃO DE CONTA
  @Delete("delete-account")
  @HttpCode(HttpStatus.OK)
  async deleteAccount(
    @Body() deleteAccountDto: DeleteAccountDto,
    @Req() req: any
  ) {
    const userId = this.validateUser(req);

    return this.deleteUserUseCase.execute({
      userId,
      currentPassword: deleteAccountDto.currentPassword,
      confirmText: deleteAccountDto.confirmText,
    });
  }
}
