import { Like } from "../entities/like.entity";

export interface LikeRepository {
  save(like: Like): Promise<Like>;
  findById(id: string): Promise<Like | null>;
  findByUserAndPost(userId: string, postId: string): Promise<Like | null>;
  findByPostId(postId: string): Promise<Like[]>;
  findByUserId(userId: string): Promise<Like[]>;
  delete(id: string): Promise<void>;
  deleteByUserAndPost(userId: string, postId: string): Promise<void>;
  countByPostId(postId: string): Promise<number>;
  existsByUserAndPost(userId: string, postId: string): Promise<boolean>;
}
