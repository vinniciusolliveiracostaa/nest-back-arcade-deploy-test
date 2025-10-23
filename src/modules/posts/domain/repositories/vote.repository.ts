import { Poll, Vote } from '../entities/poll.entity'

export interface VoteRepository {
  save(vote: Vote): Promise<Vote>
  findById(id: string): Promise<Vote | null>
  findByPostId(postId: string): Promise<Vote[]>
  existsByPost(id: string, postId: string): Promise<boolean>
}
