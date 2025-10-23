import { Post } from "../entities/post.entity";

export interface FindPostsOptions {
  userId?: string;
  currentUserId?: string; 
  page?: number;
  pageSize?: number;
  includeLikes?: boolean;
  includeComments?: boolean;
  communityId?: string;
}

export interface PostRepository {
  save(post: Post): Promise<Post>;
  findById(id: string, currentUserId?: string): Promise<Post | null>;
  findAll(options?: FindPostsOptions): Promise<Post[]>;
  findByUserId(
    userId: string,
    currentUserId?: string,
    page?: number,
    pageSize?: number
  ): Promise<Post[]>;
  findByCommunityId(
    communityId: string,
    currentUserId?: string,
    page?: number,
    pageSize?: number
  ): Promise<Post[]>;
  update(post: Post): Promise<Post>;
  delete(id: string): Promise<void>;
  deleteByUserId(userId: string, postId: string): Promise<void>;
  existsById(id: string): Promise<boolean>;
  countByUserId(userId: string): Promise<number>;
  countByCommunityId(communityId: string): Promise<number>;
}
