export type Role = 'Admin' | 'Maker' | 'Checker' | 'Viewer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  designation?: string;
  status: 'Active' | 'Inactive';
  initials?: string;
  createdAt?: Date;
  updatedAt?: Date;
}