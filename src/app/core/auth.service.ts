import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { User, Role } from '../models/user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private user$ = new BehaviorSubject<User>({
    id: '1',
    name: 'Vaishnavi SR',
    email: 'vaishnavi.sr@ust.com',
    role: 'Maker',
    designation: 'Business Analyst',
    status: 'Active',
    initials: 'VS'
  });

  currentUser$ = this.user$.asObservable();

  get currentUser(): User {
    return this.user$.value;
  }

  get currentRole(): Role {
    return this.currentUser.role;
  }

  setRole(role: Role): void {
    const updatedUser = { ...this.currentUser, role };
    this.user$.next(updatedUser);
  }

  setUser(user: User): void {
    this.user$.next(user);
  }

  // Role-based permission methods
  canAccessSettings(): boolean {
    const role = this.currentRole;
    return role === 'Admin' || role === 'Maker' || role === 'Checker';
  }

  canManageUsers(): boolean {
    const role = this.currentRole;
    return role === 'Admin' || role === 'Maker';
  }

  canEditUsers(): boolean {
    const role = this.currentRole;
    return role === 'Admin' || role === 'Maker';
  }

  canDeleteUsers(): boolean {
    const role = this.currentRole;
    return role === 'Admin' || role === 'Maker';
  }

  canManageTemplate(): boolean {
    const role = this.currentRole;
    return role === 'Admin' || role === 'Maker';
  }

  canEditPrompts(): boolean {
    const role = this.currentRole;
    return role === 'Admin';
  }

  isReadOnlyAccess(): boolean {
    return this.currentRole === 'Checker';
  }

  hasNoAccess(): boolean {
    return this.currentRole === 'Viewer';
  }

  getUserInitials(name: string): string {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  }
}