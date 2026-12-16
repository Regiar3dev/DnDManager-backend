import type { CatalogEntry, ItemStats, MonsterStats, SpellStats, TargetType, WeaponStats } from '../ruleset.types';

// Strategy: oculta el sistema de reglas y su catálogo (su secreto).
// Agregar un sistema nuevo implica solo escribir una clase concreta.
export interface IRuleSetProvider {
  getItem(key: string): Promise<ItemStats>;
  getSpell(key: string): Promise<SpellStats>;
  getWeapon(key: string): Promise<WeaponStats>;
  getMonster(key: string): Promise<MonsterStats>;
  list(targetType: TargetType): Promise<CatalogEntry[]>;
  // Miembros de una categoría del catálogo (p. ej. todas las armas).
  listCategory(categoryKey: string): Promise<CatalogEntry[]>;
  isBanned(targetType: TargetType, key: string): Promise<boolean>;
}
