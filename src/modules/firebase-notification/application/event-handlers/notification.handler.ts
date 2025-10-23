import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { CreateNotificationUseCase } from '../use-cases/create-notification.use-case';
import { NotificationType, TargetType } from '../../domain/entities/notification.entity';
import * as Events from '../events/notification.event';

@Injectable()
export class NotificationEventHandler {
  constructor(private readonly createNotification: CreateNotificationUseCase) {}

  @OnEvent('user.followed')
  async handleNewFollower(event: Events.NewFollowerEvent) {
    await this.createNotification.execute({
      content: `${event.followerName} começou a seguir você`,
      targetId: event.followedUserId,
      type: NotificationType.NEW_FOLLOWER,
      targetType: TargetType.USER,
      senderId: event.followerUserId,
      entityId: event.followerUserId,
      entityType: 'user',
    });
  }

  @OnEvent('post.created')
  async handleNewPost(event: Events.NewPostEvent) {
    const notifications = event.followerIds.map(followerId =>
      this.createNotification.execute({
        content: `${event.authorName} fez uma nova postagem${event.postTitle ? `: ${event.postTitle}` : ''}`,
        targetId: followerId,
        type: NotificationType.NEW_POST,
        targetType: TargetType.USER,
        senderId: event.authorId,
        entityId: event.postId,
        entityType: 'post',
      }),
    );

    await Promise.all(notifications);
  }

  @OnEvent('comment.created')
  async handleNewComment(event: Events.NewCommentEvent) {
    if (event.commentAuthorId === event.postAuthorId) {
      return;
    }

    await this.createNotification.execute({
      content: `${event.commentAuthorName} comentou no seu post: ${event.commentContent.substring(0, 100)}`,
      targetId: event.postAuthorId,
      type: NotificationType.NEW_COMMENT,
      targetType: TargetType.USER,
      senderId: event.commentAuthorId,
      entityId: event.postId,
      entityType: 'post',
    });
  }

  @OnEvent('like.created')
  async handleNewLike(event: Events.NewLikeEvent) {
    if (event.likerUserId === event.postAuthorId) {
      return;
    }

    await this.createNotification.execute({
      content: `${event.likerName} curtiu seu post`,
      targetId: event.postAuthorId,
      type: NotificationType.NEW_LIKE,
      targetType: TargetType.USER,
      senderId: event.likerUserId,
      entityId: event.postId,
      entityType: 'post',
    });
  }

  @OnEvent('message.sent')
  async handleNewMessage(event: Events.NewMessageEvent) {
    await this.createNotification.execute({
      content: `${event.senderName}: ${event.messagePreview}`,
      targetId: event.receiverId,
      type: NotificationType.NEW_MESSAGE,
      targetType: TargetType.USER,
      senderId: event.senderId,
      entityId: event.senderId,
      entityType: 'user',
    });
  }

  @OnEvent('join.requested')
  async handleJoinRequest(event: Events.JoinRequestEvent) {
    await this.createNotification.execute({
      content: `${event.userName} solicitou entrar em ${event.targetName}`,
      targetId: event.targetId,
      type: NotificationType.JOIN_REQUEST,
      targetType: event.targetType === 'community' ? TargetType.COMMUNITY : TargetType.GROUP_CHAT,
      senderId: event.userId,
      entityId: event.requestId,
      entityType: 'join_request',
    });
  }

  @OnEvent('join.approved')
  async handleJoinApproved(event: Events.JoinApprovedEvent) {
    await this.createNotification.execute({
      content: `Sua solicitação para entrar em ${event.targetName} foi aprovada`,
      targetId: event.userId,
      type: NotificationType.JOIN_APPROVED,
      targetType: TargetType.USER,
      entityId: event.targetId,
      entityType: event.targetType,
    });
  }

  @OnEvent('join.rejected')
  async handleJoinRejected(event: Events.JoinRejectedEvent) {
    await this.createNotification.execute({
      content: `Sua solicitação para entrar em ${event.targetName} foi rejeitada`,
      targetId: event.userId,
      type: NotificationType.JOIN_REJECTED,
      targetType: TargetType.USER,
      entityId: event.targetId,
      entityType: event.targetType,
    });
  }
}