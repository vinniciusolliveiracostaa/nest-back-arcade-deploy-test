import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Query,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  NotFoundException,
  ParseUUIDPipe,
  Req,
  Logger,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { SendMessageUseCase } from "../../application/use-cases/send-message.use-case";
import { GetMessagesUseCase } from "../../application/use-cases/get-messages.use-case";
import { MarkChatAsReadUseCase } from "../../application/use-cases/mark-chat-as-read.use-case";
import { DirectMessageService } from "../../application/services/direct-message.service";
import { ChatOverviewService } from "../../application/services/chat-overview.service";
import { MarkChatAsReadService } from "../../application/services/mark-chat-as-read.service";
import { SendDirectMessageDto } from "../dtos/send-direct-message.dto";
import { MarkAsReadDto } from "../dtos/mark-chat-as-read.dto";
import { JwtAuthGuard } from "../../../auth/presentation/guards/jwt-auth.guard";
import { CurrentUser } from "../../../../shared/decorators/current-user.decorator";
import { LocalUploadService } from "../../../cloudinarys/infrastructure/services/local-upload.service";
import { PrismaUserProfileRepository } from "../../../user/infrastructure/repositories/prisma-user-profile.repository";
import { GetDirectChatsForUserUseCase } from "../../application/use-cases/get-chats-for-user.use-case";
import { HybridUploadAdapterService } from "src/modules/cloudinarys/infrastructure/services/hybrid-upload-adapter.service";
import { SendToUsernameDto } from "../dtos/send-to-username.dto";

@Controller("direct-chat")
@UseGuards(JwtAuthGuard)
export class DirectChatController {
  private readonly logger = new Logger(DirectChatController.name);

  constructor(
    private readonly sendMessageUseCase: SendMessageUseCase,
    private readonly getMessagesUseCase: GetMessagesUseCase,
    private readonly markChatAsReadUseCase: MarkChatAsReadUseCase,
    private readonly directMessageService: DirectMessageService,
    private readonly chatOverviewService: ChatOverviewService,
    private readonly markChatAsReadService: MarkChatAsReadService,
    private readonly localUploadService: LocalUploadService,
    private readonly userProfileRepository: PrismaUserProfileRepository,
    private readonly getDirectChatsForUserUseCase: GetDirectChatsForUserUseCase,
    private readonly imageUploadService: HybridUploadAdapterService
  ) {}

  @Post("send-message")
  @UseInterceptors(FileInterceptor("image"))  
  async sendDirectMessage(
    @Body() sendDirectMessageDto: SendDirectMessageDto,
    @UploadedFile() image: Express.Multer.File,
    @CurrentUser("id") senderId: string,
    @Req() req: any
  ) {
    const startTime = Date.now();
    const clientIP = req.ip || req.connection.remoteAddress;

    this.logger.log(
      `[SEND_DIRECT_MESSAGE] Iniciando envio de mensagem - Sender: ${senderId}, Receiver: ${sendDirectMessageDto.receiverId}, IP: ${clientIP}`
    );

    try {
      // Verificar se há conteúdo (texto ou imagem)
      if (!image && !sendDirectMessageDto.content) {
        this.logger.warn(
          `[SEND_DIRECT_MESSAGE] Mensagem vazia rejeitada - Sender: ${senderId}, Receiver: ${sendDirectMessageDto.receiverId}`
        );
        throw new BadRequestException("Mensagem deve conter texto ou imagem");
      }

      let imageUrl: string | undefined = sendDirectMessageDto.imageUrl;

      // Se há upload de imagem, processar
      if (image) {
        this.logger.log(
          `[SEND_DIRECT_MESSAGE] Processando upload de imagem - Sender: ${senderId}, FileSize: ${image.size}bytes, MimeType: ${image.mimetype}`
        );

        try {
          const uploadStartTime = Date.now();
          const uploadResult =
            await this.imageUploadService.uploadChatImage(image);
          const uploadDuration = Date.now() - uploadStartTime;

          imageUrl = uploadResult.secure_url;

          this.logger.log(
            `[SEND_DIRECT_MESSAGE] Upload concluído com sucesso - Sender: ${senderId}, Duration: ${uploadDuration}ms, ImageUrl: ${imageUrl}`
          );
        } catch (error) {
          this.logger.error(
            `[SEND_DIRECT_MESSAGE] Erro no upload da imagem - Sender: ${senderId}, Error: ${error.message}`,
            error.stack
          );
          throw new BadRequestException(
            `Erro no upload da imagem: ${error.message}`
          );
        }
      }

      // Executar use case otimizado
      this.logger.log(
        `[SEND_DIRECT_MESSAGE] Executando service otimizado - Sender: ${senderId}, Receiver: ${sendDirectMessageDto.receiverId}, ContentLength: ${sendDirectMessageDto.content?.length || 0}`
      );

      const result = await this.directMessageService.execute({
        senderId,
        receiverId: sendDirectMessageDto.receiverId,
        content: sendDirectMessageDto.content || "",
        imageUrl,
      });

      const totalDuration = Date.now() - startTime;

      this.logger.log(
        `[SEND_DIRECT_MESSAGE] Mensagem enviada com sucesso - Sender: ${senderId}, Receiver: ${sendDirectMessageDto.receiverId}, MessageId: ${result.message.id}, UnreadCount: ${result.unreadCount}, Duration: ${totalDuration}ms`
      );

      return result;
    } catch (error) {
      const totalDuration = Date.now() - startTime;

      this.logger.error(
        `[SEND_DIRECT_MESSAGE] Erro ao enviar mensagem - Sender: ${senderId}, Receiver: ${sendDirectMessageDto.receiverId}, Duration: ${totalDuration}ms, Error: ${error.message}`,
        error.stack
      );

      throw error;
    }
  }

  // Bug Corrigido - Rota de chat via username, agora multi-part com suporte a imagem e tambem criado DTO pra isso

  // ATENÇÂO!: possivel break do sistema user.name está sendo tratado como user.username em quase todo o sistema!

  @Post("send-to-username")
  @UseInterceptors(FileInterceptor("image"))
  async sendMessageToUsername(
    @Body() sendToUsernameDto: SendToUsernameDto,
    @UploadedFile() image: Express.Multer.File,
    @CurrentUser("id") senderId: string,
    @Req() req: any
  ) {
    const startTime = Date.now();
    const clientIP = req.ip || req.connection.remoteAddress;

    this.logger.log(
      `[SEND_TO_USERNAME_WITH_IMAGE] Iniciando envio por username - Sender: ${senderId}, Username: ${sendToUsernameDto.username}, IP: ${clientIP}`
    );

    try {
      // Verificar se há conteúdo (texto ou imagem)
      if (!image && !sendToUsernameDto.content) {
        this.logger.warn(
          `[SEND_TO_USERNAME_WITH_IMAGE] Mensagem vazia rejeitada - Sender: ${senderId}, Username: ${sendToUsernameDto.username}`
        );
        throw new BadRequestException("Mensagem deve conter texto ou imagem");
      }

      // Buscar usuário pelo username
      this.logger.log(
        `[SEND_TO_USERNAME_WITH_IMAGE] Buscando usuário por username - Username: ${sendToUsernameDto.username}`
      );

      const userResult = await this.userProfileRepository.searchUsers({
        name: sendToUsernameDto.username,
        limit: 1,
      });

      if (!userResult || userResult.length === 0) {
        this.logger.warn(
          `[SEND_TO_USERNAME_WITH_IMAGE] Usuário não encontrado - Username: ${sendToUsernameDto.username}, Sender: ${senderId}`
        );
        throw new NotFoundException("Destinatário não encontrado");
      }

      const receiverId = userResult[0].id;
      this.logger.log(
        `[SEND_TO_USERNAME_WITH_IMAGE] Usuário encontrado - Username: ${sendToUsernameDto.username}, ReceiverId: ${receiverId}`
      );

      let imageUrl: string | undefined;

      // Se há upload de imagem, processar
      if (image) {
        this.logger.log(
          `[SEND_TO_USERNAME_WITH_IMAGE] Processando upload de imagem - Sender: ${senderId}, FileSize: ${image.size}bytes, MimeType: ${image.mimetype}`
        );

        try {
          const uploadStartTime = Date.now();
          const uploadResult =
            await this.imageUploadService.uploadChatImage(image);
          const uploadDuration = Date.now() - uploadStartTime;

          imageUrl = uploadResult.secure_url;

          this.logger.log(
            `[SEND_TO_USERNAME_WITH_IMAGE] Upload concluído com sucesso - Sender: ${senderId}, Duration: ${uploadDuration}ms, ImageUrl: ${imageUrl}`
          );
        } catch (error) {
          this.logger.error(
            `[SEND_TO_USERNAME_WITH_IMAGE] Erro no upload da imagem - Sender: ${senderId}, Error: ${error.message}`,
            error.stack
          );
          throw new BadRequestException(
            `Erro no upload da imagem: ${error.message}`
          );
        }
      }

      // Enviar mensagem
      const result = await this.directMessageService.execute({
        senderId,
        receiverId,
        content: sendToUsernameDto.content || "",
        imageUrl,
      });

      const totalDuration = Date.now() - startTime;

      this.logger.log(
        `[SEND_TO_USERNAME_WITH_IMAGE] Mensagem enviada com sucesso - Sender: ${senderId}, Username: ${sendToUsernameDto.username}, ReceiverId: ${receiverId}, MessageId: ${result.message.id}, Duration: ${totalDuration}ms`
      );

      return result;
    } catch (error) {
      const totalDuration = Date.now() - startTime;

      this.logger.error(
        `[SEND_TO_USERNAME_WITH_IMAGE] Erro ao enviar mensagem por username - Sender: ${senderId}, Username: ${sendToUsernameDto.username}, Duration: ${totalDuration}ms, Error: ${error.message}`,
        error.stack
      );

      throw error;
    }
  }

  @Get("direct-chats")
  async getDirectChats(@CurrentUser("id") userId: string, @Req() req: any) {
    const startTime = Date.now();
    const clientIP = req.ip || req.connection.remoteAddress;

    this.logger.log(
      `[GET_DIRECT_CHATS] Listando chats diretos - User: ${userId}, IP: ${clientIP}`
    );

    try {
      const result = await this.chatOverviewService.execute(userId);
      const duration = Date.now() - startTime;
      const typedResult = result as any[];

      this.logger.log(
        `[GET_DIRECT_CHATS] Chats listados com sucesso - User: ${userId}, Count: ${typedResult?.length || 0}, Duration: ${duration}ms`
      );
      return typedResult;
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logger.error(
        `[GET_DIRECT_CHATS] Erro ao listar chats - User: ${userId}, Duration: ${duration}ms, Error: ${error.message}`,
        error.stack
      );
      throw error;
    }
  }

  @Post("mark-direct-chat-as-read")
  async markDirectChatAsRead(
    @Body() body: MarkAsReadDto,
    @CurrentUser("id") userId: string,
    @Req() req: any
  ) {
    const startTime = Date.now();
    const clientIP = req.ip || req.connection.remoteAddress;

    this.logger.log(
      `[MARK_AS_READ] Marcando chat como lido - User: ${userId}, OtherUser: ${body.otherUserId}, IP: ${clientIP}`
    );

    try {
      await this.markChatAsReadService.execute({
        userId,
        otherUserId: body.otherUserId,
      });

      const duration = Date.now() - startTime;

      this.logger.log(
        `[MARK_AS_READ] Chat marcado como lido com sucesso - User: ${userId}, OtherUser: ${body.otherUserId}, Duration: ${duration}ms`
      );

      return { success: true, message: "Chat marcado como lido" };
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logger.error(
        `[MARK_AS_READ] Erro ao marcar como lido - User: ${userId}, OtherUser: ${body.otherUserId}, Duration: ${duration}ms, Error: ${error.message}`,
        error.stack
      );
      throw error;
    }
  }

  @Get(":receiverId")
  async getMessages(
    @Param("receiverId", new ParseUUIDPipe()) receiverId: string,
    @CurrentUser("id") senderId: string,
    @Req() req: any,
    @Query("page") page: string = "1",
    @Query("pageSize") pageSize: string = "50",
    @Query("search") searchQuery?: string,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string
  ) {
    const clientIP = req.ip || req.connection.remoteAddress;

    this.logger.log(
      `[GET_MESSAGES] Listando mensagens - Sender: ${senderId}, Receiver: ${receiverId}, Page: ${page}, PageSize: ${pageSize}, IP: ${clientIP}`
    );

    if (searchQuery) {
      this.logger.log(`[GET_MESSAGES] Busca ativa - Search: "${searchQuery}"`);
    }

    return this.getMessagesUseCase.execute({
      senderId,
      receiverId,
      page: parseInt(page),
      pageSize: parseInt(pageSize),
      searchQuery,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    });
  }
}
