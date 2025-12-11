import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface User {
  id: number;
  name: string;
  role: 'Maker' | 'Checker';
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private user$ = new BehaviorSubject<User>({ id: 1, name: 'Vaishnavi SR', role: 'Maker' });
  currentUser$ = this.user$.asObservable();

  get currentUser() {
    return this.user$.value;
  }

  setRole(role: User['role']) {
    const u = { ...this.currentUser, role };
    this.user$.next(u);
  }

  setUser(user: User) {
    this.user$.next(user);
  }
}