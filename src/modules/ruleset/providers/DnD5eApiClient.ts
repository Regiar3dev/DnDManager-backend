import axios from 'axios';
import { NotFoundError, ServiceUnavailableError } from '../../../shared/errors';

export interface IDnD5eApiClient {
  get<T = Record<string, unknown>>(endpoint: string): Promise<T>;
}

export class CatalogUnavailableError extends ServiceUnavailableError {
  constructor() {
    super('El catálogo de reglas no está disponible');
  }
}

// Cliente HTTP de la API pública de D&D 5e, con una caché en memoria para evitar consultas repetidas.
export class DnD5eApiClient implements IDnD5eApiClient {
  private readonly cache = new Map<string, { at: number; data: unknown }>();

  constructor(
    private readonly baseUrl = process.env.DND5E_API_URL || 'https://www.dnd5eapi.co/api',
    private readonly ttlMs = 6 * 60 * 60 * 1000,
    private readonly timeoutMs = 10000
  ) {}

  async get<T = Record<string, unknown>>(endpoint: string): Promise<T> {
    const hit = this.cache.get(endpoint);
    if (hit && Date.now() - hit.at < this.ttlMs) return hit.data as T;
    try {
      const res = await axios.get<T>(`${this.baseUrl}${endpoint}`, { timeout: this.timeoutMs });
      this.cache.set(endpoint, { at: Date.now(), data: res.data });
      return res.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        throw new NotFoundError('El ítem no existe en el catálogo');
      }
      throw new CatalogUnavailableError();
    }
  }
}
