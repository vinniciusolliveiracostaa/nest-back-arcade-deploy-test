export interface BaseRepository<Entity, ID = string> {
  findById(id: ID): Promise<Entity | null>;
  save(entity: Entity): Promise<Entity>;
  update(entity: Entity): Promise<Entity>;
  delete(id: ID): Promise<void>;
}
