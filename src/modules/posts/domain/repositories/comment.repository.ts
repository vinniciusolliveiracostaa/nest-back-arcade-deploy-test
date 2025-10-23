import { Comment } from "../entities/comment.entity";

export interface CommentRepository {
  save(comment: Comment): Promise<Comment>;
  findById(id: string): Promise<Comment | null>;
  findByPostId(postId: string): Promise<Comment[]>;
  findByUserId(userId: string): Promise<Comment[]>;
  delete(id: string): Promise<void>;
  deleteByUserAndId(userId: string, commentId: string): Promise<void>;
  countByPostId(postId: string): Promise<number>;
  existsById(id: string): Promise<boolean>;
}
