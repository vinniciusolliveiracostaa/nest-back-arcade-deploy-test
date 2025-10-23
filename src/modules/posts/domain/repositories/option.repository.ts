import { Option } from '../entities/option.entity'

export interface OptionRepository {
  save(like: Option): Promise<Option>
  findById(id: string): Promise<Option | null>
  findByPollId(pollId: string): Promise<Option[]>
  delete(id: string): Promise<void>
  incrementVotes(optionId: string): Promise<Option | null>
}
