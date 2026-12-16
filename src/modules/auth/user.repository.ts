import { UserModel } from './user.model';
import { plain } from '../../shared/mongo';
import type { NewUser, User } from './user.types';

// Interfaz: oculta el motor de persistencia (su secreto).
export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByExternalId(externalId: string): Promise<User | null>;
  findByEmailWithSecret(email: string): Promise<User | null>;
  findByIds(ids: string[]): Promise<User[]>;
  create(data: NewUser): Promise<User>;
}

export class MongoUserRepository implements IUserRepository {
  async findById(id: string) {
    const doc = await UserModel.findById(id);
    return doc ? plain<User>(doc) : null;
  }
  async findByExternalId(externalId: string) {
    const doc = await UserModel.findOne({ firebaseId: externalId });
    return doc ? plain<User>(doc) : null;
  }
  async findByEmailWithSecret(email: string) {
    const doc = await UserModel.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    return doc ? ({ ...plain<User>(doc), passwordHash: doc.passwordHash ?? undefined } as User) : null;
  }
  async findByIds(ids: string[]) {
    const docs = await UserModel.find({ _id: { $in: ids } });
    return docs.map((d) => plain<User>(d));
  }
  async create(data: NewUser) {
    const doc = await UserModel.create(data);
    return plain<User>(doc);
  }
}
