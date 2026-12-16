export interface User {
  _id: string;
  firebaseId: string;
  email: string;
  displayName: string;
  role: string[];
  passwordHash?: string;
  createdAt?: string;
}

export interface NewUser {
  firebaseId: string;
  email: string;
  displayName: string;
  passwordHash?: string;
}
