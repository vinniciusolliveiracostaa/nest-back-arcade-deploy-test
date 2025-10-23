import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
  Delete,
  Patch,
  UseInterceptors,
  UploadedFile,
  Req,
  UploadedFiles,
  Inject,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { CreateGroupChatUseCase } from "../../application/use-cases/create-group-chat.use-case";
import { SendGroupMessageUseCase } from "../../application/use-cases/send-group-message.use-case";
import { GetMessagesUseCase } from "../../application/use-cases/get-messages.use-case";
import { GetGroupChatUseCase } from "../../application/use-cases/get-group-chat.use-case";
import { GetGroupChatMembersUseCase } from "../../application/use-cases/get-group-chat-members.use-case";
import { AddGroupChatMemberUseCase } from "../../application/use-cases/add-group-chat-member.use-case";
import { RemoveGroupChatMemberUseCase } from "../../application/use-cases/remove-group-chat-member.use-case";
import { UpdateGroupChatMemberRoleUseCase } from "../../application/use-cases/update-group-chat-member-role.use-case";
import { GetGroupChatsForCommunityUseCase } from "../../application/use-cases/get-group-chats-for-community.use-case";
import { UpdateGroupChatUseCase } from "../../application/use-cases/update-group-chat.use-case";
import { CreateGroupChatCommunityUseCase } from "../../application/use-cases/create-group-chat-community.use-case";
import { RemoveGroupChatUseCase } from "../../application/use-cases/remove-group-chat.use-case";
import { JoinGroupChatUseCase } from "../../application/use-cases/join-group-chat.use-case";
import { LeaveGroupChatUseCase } from "../../application/use-cases/leave-group-chat.use-case";
import { RequestToJoinGroupChatUseCase } from "../../application/use-cases/request-to-join-group-chat.use-case";
import { HandleGroupChatJoinRequestUseCase } from "../../application/use-cases/handle-group-chat-join-request.use-case";
import { GetPendingGroupChatJoinRequestsUseCase } from "../../application/use-cases/get-pending-group-chat-join-requests.use-case";
import { GetGroupMessagesUseCase } from "../../application/use-cases/get-group-messages.use-case";
import { MarkGroupChatAsReadUseCase } from "../../application/use-cases/mark-group-chat-as-read.use-case";
import { ChatImageUploadService } from "../../domain/services/chat-image-upload.service";
import { CHAT_IMAGE_UPLOAD_SERVICE_TOKEN } from "../../domain/repositories/tokens";
import { CreateGroupChatDto } from "../dtos/create-group-chat.dto";
import { JwtAuthGuard } from "../../../auth/presentation/guards/jwt-auth.guard";
import { AddGroupChatMemberDto } from "../dtos/add-group-chat-member.dto";
import { CommunityRole } from "../../domain/entities/group-chat-member.entity";
import { UpdateGroupChatDto } from "../dtos/update-group-chat.dto";
import {
  FileFieldsInterceptor,
  FileInterceptor,
} from "@nestjs/platform-express";
import { JoinGroupChatRequestDto } from "../dtos/join-group-chat-request.dto";
import { GetGroupChatsForUserUseCase } from "../../application/use-cases/get-chats-for-user.use-case";
import { CreateGroupMessageDto } from "../dtos/create-group-message.dto";
import { LocalUploadService } from "../../../cloudinarys/infrastructure/services/local-upload.service";
import { HybridUploadAdapterService } from "src/modules/cloudinarys/infrastructure/services/hybrid-upload-adapter.service";
import { plainToInstance } from "class-transformer";
import { CurrentUser } from "src/shared/decorators/current-user.decorator";
import { CreateGroupCommunityDto } from "../dtos/create-group-community-chat.dto";
import { UpdateGroupCommunityChatDto } from "../dtos/update-group-community-chat.dto";
import { DeleteGroupMessageUseCase } from "../../application/use-cases/delete-group-message.use-case";

@Controller("chats")
@UseGuards(JwtAuthGuard)
export class GroupChatController {
  private readonly logger = new Logger(GroupChatController.name);

  constructor(
    private readonly createGroupChatUseCase: CreateGroupChatUseCase,
    private readonly sendGroupMessageUseCase: SendGroupMessageUseCase,
    private readonly getMessagesUseCase: GetMessagesUseCase,
    private readonly getGroupChatUseCase: GetGroupChatUseCase,
    private readonly getGroupChatMembersUseCase: GetGroupChatMembersUseCase,
    private readonly addGroupChatMemberUseCase: AddGroupChatMemberUseCase,
    private readonly removeGroupChatMemberUseCase: RemoveGroupChatMemberUseCase,
    private readonly updateGroupChatMemberRoleUseCase: UpdateGroupChatMemberRoleUseCase,
    private readonly getGroupChatsForCommunityUseCase: GetGroupChatsForCommunityUseCase,
    private readonly updateGroupChatUseCase: UpdateGroupChatUseCase,
    private readonly createGroupChatCommunityUseCase: CreateGroupChatCommunityUseCase,
    private readonly removeGroupChatUseCase: RemoveGroupChatUseCase,
    private readonly joinGroupChatUseCase: JoinGroupChatUseCase,
    private readonly leaveGroupChatUseCase: LeaveGroupChatUseCase,
    private readonly requestToJoinGroupChatUseCase: RequestToJoinGroupChatUseCase,
    private readonly handleGroupChatJoinRequestUseCase: HandleGroupChatJoinRequestUseCase,
    private readonly getPendingGroupChatJoinRequestsUseCase: GetPendingGroupChatJoinRequestsUseCase,
    private readonly getGroupMessagesUseCase: GetGroupMessagesUseCase,
    private readonly markGroupChatAsReadUseCase: MarkGroupChatAsReadUseCase,
    private readonly imageUploadService: HybridUploadAdapterService,
    private readonly getGroupChatsForUserUseCase: GetGroupChatsForUserUseCase,
    private readonly localUploadService: LocalUploadService,
    private readonly deleteGroupMessageUseCase: DeleteGroupMessageUseCase
  ) {}

  // ==========================================
  // 🔹 ROTAS DE CRIAÇÃO (POST sem parâmetros)
  // ==========================================

  @Post("simple")
  @UseInterceptors(FileFieldsInterceptor([{ name: "image", maxCount: 1 }]))
  async createGroupChat(
    @Body("data") rawData: string,
    @UploadedFiles() files: { image?: Express.Multer.File[] },
    @CurrentUser("id") userId: string
  ) {
    const createGroupChatDto = plainToInstance(
      CreateGroupChatDto,
      JSON.parse(rawData),
      { enableImplicitConversion: true }
    );

    const invitedUserIds = createGroupChatDto.invitedUserIds || [];

    try {
      const imageFile = files?.image?.[0];
      let imageUrl: string | undefined = createGroupChatDto.imageUrl;

      if (imageFile) {
        try {
          const uploadStartTime = Date.now();
          const uploadResult =
            await this.imageUploadService.uploadChatImage(imageFile);
          const uploadDuration = Date.now() - uploadStartTime;

          imageUrl = uploadResult.secure_url;
        } catch (error) {
          throw new BadRequestException(
            `Erro no upload da imagem: ${error.message}`
          );
        }
      }

      const result = await this.createGroupChatUseCase.execute({
        name: createGroupChatDto.name,
        description: createGroupChatDto.description,
        isPublic: createGroupChatDto.isPublic,
        creatorId: userId,
        invitedUserIds,
        imageUrl,
      });

      return result.groupChat;
    } catch (error) {
      throw error;
    }
  }

  @Post("community")
  @UseInterceptors(FileFieldsInterceptor([{ name: "image", maxCount: 1 }]))
  async createGroupCommunity(
    @Body("data") rawData: string,
    @UploadedFiles() files: { image?: Express.Multer.File[] },
    @CurrentUser("id") userId: string
  ) {
    const createGroupCommunityDto = plainToInstance(
      CreateGroupCommunityDto,
      JSON.parse(rawData),
      { enableImplicitConversion: true }
    );

    console.log("Body:", createGroupCommunityDto);
    const invitedUserIds = createGroupCommunityDto.invitedUserIds || [];

    try {
      const imageFile = files?.image?.[0];
      let imageUrl: string | undefined = createGroupCommunityDto.imageUrl;

      if (imageFile) {
        try {
          const uploadStartTime = Date.now();
          const uploadResult =
            await this.imageUploadService.uploadChatImage(imageFile);
          const uploadDuration = Date.now() - uploadStartTime;

          imageUrl = uploadResult.secure_url;
        } catch (error) {
          throw new BadRequestException(
            `Erro no upload da imagem: ${error.message}`
          );
        }
      }

      const result = await this.createGroupChatCommunityUseCase.execute({
        name: createGroupCommunityDto.name,
        description: createGroupCommunityDto.description,
        isPublic: createGroupCommunityDto.isPublic,
        creatorId: userId,
        communityId: createGroupCommunityDto.communityId,
        invitedUserIds: createGroupCommunityDto.invitedUserIds || [],
        imageUrl,
      });

      return result.groupChat;
    } catch (error) {
      throw error;
    }
  }

  @Post("join-requests")
  async requestToJoinGroupChat(
    @Body() joinRequestDto: JoinGroupChatRequestDto,
    @Req() req: any
  ) {
    const userId = req.user?.id;
    return this.requestToJoinGroupChatUseCase.execute({
      groupChatId: joinRequestDto.groupChatId,
      userId,
    });
  }

  // ==========================================
  // 🔹 ROTAS DE LISTAGEM (GET sem parâmetros)
  // ==========================================

  @Get("group-chats")
  async getGroupChats(@CurrentUser("id") userId: string) {
    return this.getGroupChatsForUserUseCase.execute({ userId });
  }

  // ==========================================
  // 🔹 ROTAS COM PREFIXOS ESPECÍFICOS
  // ==========================================

  @Get("community/:communityId")
  async findAllForCommunity(@Param("communityId") communityId: string) {
    return this.getGroupChatsForCommunityUseCase.execute({ communityId });
  }

  @Post("join-requests/:requestId/handle")
  async handleJoinRequest(
    @Param("requestId") requestId: string,
    @Body("approve") approve: boolean,
    @Req() req: any
  ) {
    const adminUserId = req.user?.id;
    return this.handleGroupChatJoinRequestUseCase.execute({
      requestId,
      adminUserId,
      approve,
    });
  }

  // ==========================================
  // 🔹 ROTAS COM PARÂMETRO :id (GET/PATCH/DELETE)
  // ==========================================

  @Get(":id")
  async findOne(@Param("id") id: string) {
    return this.getGroupChatUseCase.execute({ groupChatId: id });
  }

  @Patch(":id")
  @UseInterceptors(FileFieldsInterceptor([{ name: "image", maxCount: 1 }]))
  async updateGroupChat(
    @Req() req: any,
    @Param("id") id: string,
    @Body() updateGroupCommunityChatDto: UpdateGroupCommunityChatDto,
    @UploadedFiles()
    files?: {
      image?: Express.Multer.File[];
    }
  ) {
    const userId = req.user?.id;
    const imageFile = files?.image?.[0];

    let imageUrl: string | undefined;
    if (imageFile) {
      const uploadResult =
        await this.imageUploadService.uploadChatImage(imageFile);
      imageUrl = uploadResult.secure_url;
    }

    return this.updateGroupChatUseCase.execute({
      groupChatId: id,
      userId,
      name: updateGroupCommunityChatDto.name,
      description: updateGroupCommunityChatDto.description,
      isPublic: updateGroupCommunityChatDto.isPublic,
      imageUrl,
    });
  }

  @Delete(":id")
  async removeGroupChat(@Param("id") id: string, @Req() req: any) {
    const userId = req.user?.id;
    return this.removeGroupChatUseCase.execute({ groupChatId: id, userId });
  }

  // ==========================================
  // 🔹 ROTAS DE AÇÕES DO GRUPO (:id/action)
  // ==========================================

  @Post(":id/join")
  async joinGroupChat(@Param("id") id: string, @Req() req: any) {
    const userId = req.user?.id;
    return this.joinGroupChatUseCase.execute({ groupChatId: id, userId });
  }

  @Delete(":id/leave")
  async leaveGroupChat(@Param("id") id: string, @Req() req: any) {
    const userId = req.user?.id;
    return this.leaveGroupChatUseCase.execute({ groupChatId: id, userId });
  }

  // ==========================================
  // 🔹 ROTAS DE MENSAGENS (:id/messages)
  // ==========================================

  @Get(":id/messages")
  async getMessages(@Param("id") id: string, @Req() req: any) {
    const userId = req.user?.id;
    return this.getGroupMessagesUseCase.execute({ groupChatId: id, userId });
  }

  @Delete(":id/messages/:messageId")
  async deleteGroupMessage(
    @Param("id") groupChatId: string,
    @Param("messageId") messageId: string,
    @CurrentUser("id") userId: string,
    @Req() req: any
  ) {
    const startTime = Date.now();
    const clientIP = req.ip || req.connection.remoteAddress;

    this.logger.log(
      `[DELETE_GROUP_MESSAGE] Iniciando exclusão de mensagem - User: ${userId}, GroupChat: ${groupChatId}, Message: ${messageId}, IP: ${clientIP}`
    );

    try {
      const result = await this.deleteGroupMessageUseCase.execute({
        groupChatId,
        messageId,
        userId,
      });

      const totalDuration = Date.now() - startTime;

      this.logger.log(
        `[DELETE_GROUP_MESSAGE] Mensagem deletada com sucesso - User: ${userId}, GroupChat: ${groupChatId}, Message: ${messageId}, Duration: ${totalDuration}ms`
      );

      return result;
    } catch (error) {
      const totalDuration = Date.now() - startTime;

      this.logger.error(
        `[DELETE_GROUP_MESSAGE] Erro ao deletar mensagem - User: ${userId}, GroupChat: ${groupChatId}, Message: ${messageId}, Duration: ${totalDuration}ms, Error: ${error.message}`,
        error.stack
      );

      throw error;
    }
  }

  @Post(":id/send-message")
  @UseInterceptors(FileInterceptor("image"))
  async sendMessageToUsername(
    @Param("id") groupChatId: string,
    @Body() createGroupMessageDto: CreateGroupMessageDto,
    @UploadedFile() image: Express.Multer.File,
    @CurrentUser("id") senderId: string,
    @Req() req: any
  ) {
    const startTime = Date.now();
    const clientIP = req.ip || req.connection.remoteAddress;

    this.logger.log(
      `[SEND_GROUP_MESSAGE_WITH_IMAGE] Iniciando envio de mensagem com imagem em grupo - User: ${senderId}, GroupChat: ${groupChatId}, IP: ${clientIP}`
    );

    try {
      // Verificar se há conteúdo (texto ou imagem)
      if (!image && !createGroupMessageDto.content) {
        this.logger.warn(
          `[SEND_GROUP_MESSAGE_WITH_IMAGE] Mensagem vazia rejeitada - User: ${senderId}, GroupChat: ${groupChatId}`
        );
        throw new BadRequestException("Mensagem deve conter texto ou imagem");
      }

      const hasImage = !!image;
      const hasContent = !!createGroupMessageDto.content;

      this.logger.log(
        `[SEND_GROUP_MESSAGE_WITH_IMAGE] Detalhes da mensagem - HasImage: ${hasImage}, HasContent: ${hasContent}, FileSize: ${image?.size || 0}bytes`
      );

      let imageUrl: string | undefined;

      // Se há upload de imagem, processar
      if (image) {
        this.logger.log(
          `[SEND_GROUP_MESSAGE_WITH_IMAGE] Processando upload de imagem - User: ${senderId}, FileSize: ${image.size}bytes, MimeType: ${image.mimetype}`
        );

        try {
          const uploadStartTime = Date.now();
          const uploadResult =
            await this.imageUploadService.uploadChatImage(image);
          const uploadDuration = Date.now() - uploadStartTime;

          imageUrl = uploadResult.secure_url;

          this.logger.log(
            `[SEND_GROUP_MESSAGE_WITH_IMAGE] Upload concluído com sucesso - User: ${senderId}, Duration: ${uploadDuration}ms, ImageUrl: ${imageUrl}`
          );
        } catch (error) {
          this.logger.error(
            `[SEND_GROUP_MESSAGE_WITH_IMAGE] Erro no upload da imagem - User: ${senderId}, Error: ${error.message}`,
            error.stack
          );
          throw new BadRequestException(
            `Erro no upload da imagem: ${error.message}`
          );
        }
      }

      // Enviar mensagem
      const result = await this.sendGroupMessageUseCase.execute({
        senderId,
        groupChatId,
        content: createGroupMessageDto.content || "",
        imageUrl,
      });

      const totalDuration = Date.now() - startTime;

      this.logger.log(
        `[SEND_GROUP_MESSAGE_WITH_IMAGE] Mensagem enviada com sucesso - User: ${senderId}, GroupChat: ${groupChatId}, MessageId: ${result.message.id}, Duration: ${totalDuration}ms`
      );

      return result;
    } catch (error) {
      const totalDuration = Date.now() - startTime;

      this.logger.error(
        `[SEND_GROUP_MESSAGE_WITH_IMAGE] Erro ao enviar mensagem com imagem em grupo - User: ${senderId}, GroupChat: ${groupChatId}, Duration: ${totalDuration}ms, Error: ${error.message}`,
        error.stack
      );

      throw error;
    }
  }

  // ==========================================
  // 🔹 ROTAS DE MEMBROS (:id/members)
  // ==========================================

  @Get(":id/members")
  async getMembers(@Param("id") id: string) {
    return this.getGroupChatMembersUseCase.execute({ groupChatId: id });
  }

  @Post(":id/members")
  async addMember(
    @Param("id") id: string,
    @Body() addMemberDto: AddGroupChatMemberDto,
    @Req() req: any
  ) {
    const adminUserId = req.user?.id;
    return this.addGroupChatMemberUseCase.execute({
      groupChatId: id,
      userId: addMemberDto.userId,
      adminUserId,
      role: addMemberDto.role as CommunityRole,
    });
  }

  @Delete(":id/members/:userId")
  async removeMember(
    @Param("id") id: string,
    @Param("userId") userId: string,
    @Req() req: any
  ) {
    const adminUserId = req.user?.id;
    return this.removeGroupChatMemberUseCase.execute({
      groupChatId: id,
      userId,
      adminUserId,
    });
  }

  @Patch(":id/members/:userId/role")
  async updateMemberRole(
    @Param("id") id: string,
    @Param("userId") userId: string,
    @Body("role") role: CommunityRole,
    @Req() req: any
  ) {
    const adminUserId = req.user?.id;
    return this.updateGroupChatMemberRoleUseCase.execute({
      groupChatId: id,
      userId,
      newRole: role,
      adminUserId,
    });
  }

  // ==========================================
  // 🔹 ROTAS DE JOIN REQUESTS (:id/join-requests)
  // ==========================================

  @Get(":id/join-requests")
  async getPendingJoinRequests(@Param("id") id: string, @Req() req: any) {
    const adminUserId = req.user?.id;
    return this.getPendingGroupChatJoinRequestsUseCase.execute({
      groupChatId: id,
      adminUserId,
    });
  }
}
