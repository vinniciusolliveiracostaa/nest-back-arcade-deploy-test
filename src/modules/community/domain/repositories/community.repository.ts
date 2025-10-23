import { Community } from '../entities/community.entity'

export interface FindCommunitiesOptions {
  userId?: string
  category?: string
  isPublic?: boolean
  page?: number
  pageSize?: number
  includeMemberCounts?: boolean
  includePostCounts?: boolean
}

export interface CommunityRepository {
  save(community: Community): Promise<Community>
  findById(id: string): Promise<Community | null>
  findAll(options?: FindCommunitiesOptions): Promise<Community[]>
  findByUserId(userId: string): Promise<Community[]>
  findByCategory(category: string): Promise<Community[]>
  update(community: Community): Promise<Community>
  delete(id: string): Promise<void>
  existsById(id: string): Promise<boolean>
  existsByName(name: string): Promise<boolean>
  countByUserId(userId: string): Promise<number>
  searchByName(searchTerm: string, limit?: number): Promise<Community[]>
}
