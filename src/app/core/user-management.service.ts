import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { User } from './config-models';

@Injectable({ providedIn: 'root' })
export class UserManagementService {
  private users: User[] = [];
  private usersSubject = new BehaviorSubject<User[]>([]);
  public users$ = this.usersSubject.asObservable();

  constructor() {
    this.loadUsers();
  }

  private loadUsers() {
    // Load from localStorage or seed initial data
    const stored = localStorage.getItem('app_users');
    if (stored) {
      try {
        this.users = JSON.parse(stored);
      } catch (e) {
        this.users = this.getSeedUsers();
      }
    } else {
      this.users = this.getSeedUsers();
    }
    this.usersSubject.next(this.users);
  }

  private getSeedUsers(): User[] {
    return [
      {
        id: 1,
        name: 'Vaishnavi SR',
        email: 'vaishnavi.sr@ust.com',
        role: 'Maker',
        status: 'Active',
        createdAt: new Date()
      },
      {
        id: 2,
        name: 'John Checker',
        email: 'john.checker@ust.com',
        role: 'Checker',
        status: 'Active',
        createdAt: new Date()
      },
      {
        id: 3,
        name: 'Admin User',
        email: 'admin@ust.com',
        role: 'Admin',
        status: 'Active',
        createdAt: new Date()
      }
    ];
  }

  getUsers(): User[] {
    return [...this.users];
  }

  addUser(user: Omit<User, 'id'>): User {
    const newUser: User = {
      ...user,
      id: Math.max(0, ...this.users.map(u => u.id)) + 1,
      createdAt: new Date()
    };
    this.users.push(newUser);
    this.saveUsers();
    return newUser;
  }

  updateUser(id: number, updates: Partial<User>): void {
    const index = this.users.findIndex(u => u.id === id);
    if (index !== -1) {
      this.users[index] = { ...this.users[index], ...updates };
      this.saveUsers();
    }
  }

  deleteUser(id: number): void {
    this.users = this.users.filter(u => u.id !== id);
    this.saveUsers();
  }

  private saveUsers(): void {
    localStorage.setItem('app_users', JSON.stringify(this.users));
    this.usersSubject.next(this.users);
  }

  validateEmail(email: string): boolean {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  }
}
