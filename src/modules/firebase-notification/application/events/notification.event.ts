
export class NewFollowerEvent {
  constructor(
    public readonly followedUserId: string,
    public readonly followerUserId: string,
    public readonly followerName: string,
  ) {}
}

export class NewPostEvent {
  constructor(
    public readonly postId: string,
    public readonly authorId: string,
    public readonly authorName: string,
    public readonly postTitle: string,
    public readonly followerIds: string[],
  ) {}
}

export class NewCommentEvent {
  constructor(
    public readonly postId: string,
    public readonly postAuthorId: string,
    public readonly commentAuthorId: string,
    public readonly commentAuthorName: string,
    public readonly commentContent: string,
  ) {}
}

export class NewLikeEvent {
  constructor(
    public readonly postId: string,
    public readonly postAuthorId: string,
    public readonly likerUserId: string,
    public readonly likerName: string,
  ) {}
}

export class NewMessageEvent {
  constructor(
    public readonly receiverId: string,
    public readonly senderId: string,
    public readonly senderName: string,
    public readonly messagePreview: string,
  ) {}
}

export class JoinRequestEvent {
  constructor(
    public readonly requestId: string,
    public readonly userId: string,
    public readonly userName: string,
    public readonly targetId: string,
    public readonly targetName: string,
    public readonly targetType: 'community' | 'group',
  ) {}
}

export class JoinApprovedEvent {
  constructor(
    public readonly userId: string,
    public readonly targetId: string,
    public readonly targetName: string,
    public readonly targetType: 'community' | 'group',
  ) {}
}

export class JoinRejectedEvent {
  constructor(
    public readonly userId: string,
    public readonly targetId: string,
    public readonly targetName: string,
    public readonly targetType: 'community' | 'group',
  ) {}
}