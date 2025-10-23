import { Poll } from '../entities/poll.entity'

export interface PollRepository {
  save(like: Poll): Promise<Poll>
  findById(id: string): Promise<Poll | null>
  findByPostId(postId: string): Promise<Poll>
  delete(id: string): Promise<void>
  existsByPost(postId: string): Promise<boolean>
  incrementVotes(optionId: string): Promise<Poll | null>
}
