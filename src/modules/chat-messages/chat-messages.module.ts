import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { DirectChatController } from "./presentation/controllers/direct-chat.controller";
import { ChatGateway } from "./presentation/gateways/direct-chat.gateway";
import { PrismaChatMessageRepository } from "./infrastructure/repositories/prisma-chat-message.repository";
import { PrismaGroupMessageRepository } from "./infrastructure/repositories/prisma-group-message.repository";
import { PrismaGroupChatMemberRepository } from "./infrastructure/repositories/prisma-group-chat-member.repository";
import { PrismaGroupChatRepository } from "./infrastructure/repositories/prisma-group-chat.repository";
import { PrismaGroupChatJoinRequestRepository } from "./infrastructure/repositories/prisma-group-chat-join-request.repository";
import { SendMessageUseCase } from "./application/use-cases/send-message.use-case";
import { GetMessagesUseCase } from "./application/use-cases/get-messages.use-case";
import { SendGroupMessageUseCase } from "./application/use-cases/send-group-message.use-case";
import {
  GetChatsForUserUseCase,
  GetGroupChatsForUserUseCase,
} from "./application/use-cases/get-chats-for-user.use-case";
import { GetDirectChatsForUserUseCase } from "./application/use-cases/get-chats-for-user.use-case";
import { GetGroupChatsForCommunityUseCase } from "./application/use-cases/get-group-chats-for-community.use-case";
import { GetGroupChatMembersUseCase } from "./application/use-cases/get-group-chat-members.use-case";
import { GetGroupMessagesUseCase } from "./application/use-cases/get-group-messages.use-case";
import { AddGroupChatMemberUseCase } from "./application/use-cases/add-group-chat-member.use-case";
import { RemoveGroupChatMemberUseCase } from "./application/use-cases/remove-group-chat-member.use-case";
import { UpdateGroupChatMemberRoleUseCase } from "./application/use-cases/update-group-chat-member-role.use-case";
import { MarkChatAsReadUseCase } from "./application/use-cases/mark-chat-as-read.use-case";
import { MarkGroupChatAsReadUseCase } from "./application/use-cases/mark-group-chat-as-read.use-case";
import { MarkChatAsReadWhenOpenedUseCase } from "./application/use-cases/mark-chat-as-read-when-opened.use-case";
import { MarkGroupChatAsReadWhenOpenedUseCase } from "./application/use-cases/mark-group-chat-as-read-when-opened.use-case";
import { UnreadCounterService } from "./application/services/unread-counter.service";
import { ResetUnreadCounterService } from "./application/services/reset-unread-counter.service";
import { ChatOverviewService } from "./application/services/chat-overview.service";
import { DirectMessageService } from "./application/services/direct-message.service";
import { MarkChatAsReadService } from "./application/services/mark-chat-as-read.service";
import { ChatWebSocketService } from "./infrastructure/services/chat-websocket.service";
import { ChatAuthenticationService } from "./infrastructure/services/chat-authentication.service";
import {
  CHAT_MESSAGE_REPOSITORY_TOKEN,
  GROUP_MESSAGE_REPOSITORY_TOKEN,
  GROUP_CHAT_MEMBER_REPOSITORY_TOKEN,
  GROUP_CHAT_REPOSITORY_TOKEN,
  GROUP_CHAT_JOIN_REQUEST_REPOSITORY_TOKEN,
} from "./domain/repositories/tokens";
import { PrismaModule } from "../../prisma/prisma.module";
import { CloudinarysModule } from "../cloudinarys/cloudinarys.module";
import { UserModule } from "../user/user.module";
import { SharedModule } from "../../shared/shared.module";
import { FirebaseNotificationModule } from "../firebase-notification/notification.module";
import { GroupChatController } from "./presentation/controllers/group-chat.controller";
import { CreateGroupChatUseCase } from "./application/use-cases/create-group-chat.use-case";
import { GetGroupChatUseCase } from "./application/use-cases/get-group-chat.use-case";
import { UpdateGroupChatUseCase } from "./application/use-cases/update-group-chat.use-case";
import { CreateGroupChatCommunityUseCase } from "./application/use-cases/create-group-chat-community.use-case";
import { RemoveGroupChatUseCase } from "./application/use-cases/remove-group-chat.use-case";
import { JoinGroupChatUseCase } from "./application/use-cases/join-group-chat.use-case";
import { LeaveGroupChatUseCase } from "./application/use-cases/leave-group-chat.use-case";
import { RequestToJoinGroupChatUseCase } from "./application/use-cases/request-to-join-group-chat.use-case";
import { HandleGroupChatJoinRequestUseCase } from "./application/use-cases/handle-group-chat-join-request.use-case";
import { GetPendingGroupChatJoinRequestsUseCase } from "./application/use-cases/get-pending-group-chat-join-requests.use-case";
import { DeleteGroupMessageUseCase } from "./application/use-cases/delete-group-message.use-case";

@Module({
  imports: [
    PrismaModule,
    CloudinarysModule,
    UserModule,
    SharedModule,
    FirebaseNotificationModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: "30d" },
    }),
  ],
  controllers: [DirectChatController, GroupChatController],
  providers: [
    {
      provide: CHAT_MESSAGE_REPOSITORY_TOKEN,
      useClass: PrismaChatMessageRepository,
    },
    {
      provide: GROUP_MESSAGE_REPOSITORY_TOKEN,
      useClass: PrismaGroupMessageRepository,
    },
    {
      provide: GROUP_CHAT_MEMBER_REPOSITORY_TOKEN,
      useClass: PrismaGroupChatMemberRepository,
    },
    {
      provide: GROUP_CHAT_REPOSITORY_TOKEN,
      useClass: PrismaGroupChatRepository,
    },
    {
      provide: GROUP_CHAT_JOIN_REQUEST_REPOSITORY_TOKEN,
      useClass: PrismaGroupChatJoinRequestRepository,
    },
    SendMessageUseCase,
    GetMessagesUseCase,
    SendGroupMessageUseCase,
    GetChatsForUserUseCase,
    GetDirectChatsForUserUseCase,
    GetGroupChatsForCommunityUseCase,
    GetGroupChatMembersUseCase,
    GetGroupMessagesUseCase,
    AddGroupChatMemberUseCase,
    RemoveGroupChatMemberUseCase,
    UpdateGroupChatMemberRoleUseCase,
    MarkChatAsReadUseCase,
    MarkGroupChatAsReadUseCase,
    MarkChatAsReadWhenOpenedUseCase,
    MarkGroupChatAsReadWhenOpenedUseCase,
    UnreadCounterService,
    ResetUnreadCounterService,
    ChatOverviewService,
    DirectMessageService,
    MarkChatAsReadService,
    ChatWebSocketService,
    ChatAuthenticationService,
    ChatGateway,
    CreateGroupChatUseCase,
    GetGroupChatUseCase,
    UpdateGroupChatUseCase,
    CreateGroupChatCommunityUseCase,
    RemoveGroupChatUseCase,
    JoinGroupChatUseCase,
    LeaveGroupChatUseCase,
    RequestToJoinGroupChatUseCase,
    HandleGroupChatJoinRequestUseCase,
    GetPendingGroupChatJoinRequestsUseCase,
    GetGroupChatsForUserUseCase,
    DeleteGroupMessageUseCase,
  ],
  exports: [
    CreateGroupChatUseCase,
    SendMessageUseCase,
    GetMessagesUseCase,
    SendGroupMessageUseCase,
    GetChatsForUserUseCase,
    GetDirectChatsForUserUseCase,
    GetGroupChatsForCommunityUseCase,
    GetGroupChatMembersUseCase,
    GetGroupMessagesUseCase,
    AddGroupChatMemberUseCase,
    RemoveGroupChatMemberUseCase,
    UpdateGroupChatMemberRoleUseCase,
    MarkChatAsReadUseCase,
    MarkGroupChatAsReadUseCase,
    MarkChatAsReadWhenOpenedUseCase,
    MarkGroupChatAsReadWhenOpenedUseCase,
    UnreadCounterService,
    ResetUnreadCounterService,
    ChatOverviewService,
    DirectMessageService,
    MarkChatAsReadService,
    ChatWebSocketService,
    ChatAuthenticationService,
    DeleteGroupMessageUseCase,
  ],
})
export class ChatMessagesModule {}
