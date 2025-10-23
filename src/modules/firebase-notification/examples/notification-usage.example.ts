import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { NewFollowerEvent, NewPostEvent, NewCommentEvent, NewLikeEvent, NewMessageEvent } from '../application/events/notification.event';

@Injectable()
export class ExampleUsageService {
  constructor(private readonly eventEmitter: EventEmitter2) {}

  async onUserFollowed(followedUserId: string, followerUserId: string, followerName: string) {
    this.eventEmitter.emit(
      'user.followed',
      new NewFollowerEvent(followedUserId, followerUserId, followerName),
    );
  }

  async onPostCreated(postId: string, authorId: string, authorName: string, postTitle: string, followerIds: string[]) {
    this.eventEmitter.emit(
      'post.created',
      new NewPostEvent(postId, authorId, authorName, postTitle, followerIds),
    );
  }

  async onCommentCreated(postId: string, postAuthorId: string, commentAuthorId: string, commentAuthorName: string, commentContent: string) {
    this.eventEmitter.emit(
      'comment.created',
      new NewCommentEvent(postId, postAuthorId, commentAuthorId, commentAuthorName, commentContent),
    );
  }

  async onLikeCreated(postId: string, postAuthorId: string, likerUserId: string, likerName: string) {
    this.eventEmitter.emit(
      'like.created',
      new NewLikeEvent(postId, postAuthorId, likerUserId, likerName),
    );
  }

  async onMessageSent(receiverId: string, senderId: string, senderName: string, messagePreview: string) {
    this.eventEmitter.emit(
      'message.sent',
      new NewMessageEvent(receiverId, senderId, senderName, messagePreview),
    );
  }
}