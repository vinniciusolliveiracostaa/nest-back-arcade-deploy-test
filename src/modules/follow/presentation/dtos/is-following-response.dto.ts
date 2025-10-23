export class IsFollowingResponseDto {
  isFollowing: boolean;
  followedSince: Date | null;

  constructor(isFollowing: boolean, followedSince: Date | null = null) {
    this.isFollowing = isFollowing;
    this.followedSince = followedSince;
  }

  static createNotFollowing(): IsFollowingResponseDto {
    return new IsFollowingResponseDto(false, null);
  }

  static createFollowing(followedSince: Date): IsFollowingResponseDto {
    return new IsFollowingResponseDto(true, followedSince);
  }
}
