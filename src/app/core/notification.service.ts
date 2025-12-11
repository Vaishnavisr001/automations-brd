import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: number;
  message: string;
  type: ToastType;
  ttl?: number; // ms
}

export interface InAppNotification {
  id: string;
  type: 'info' | 'success' | 'error' | 'warning';
  title?: string;
  message: string;
  createdAt: Date;
  read?: boolean;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private toastsSubject = new Subject<Toast[]>();
  toasts$ = this.toastsSubject.asObservable();

  private toasts: Toast[] = [];
  private key = 'app_notifications_v1';

  push(message: string, type: ToastType = 'info', ttl = 4000) {
    const t: Toast = { id: Date.now() + Math.floor(Math.random()*1000), message, type, ttl };
    this.toasts.push(t);
    this.emit();
    if (ttl > 0) setTimeout(() => this.remove(t.id), ttl);

    // Also store as persistent notification
    this.addPersistentNotification(message, type);
  }

  remove(id: number) {
    this.toasts = this.toasts.filter(t => t.id !== id);
    this.emit();
  }

  // Persistent notifications for chat/comments system
  getAll(): InAppNotification[] {
    try {
      return JSON.parse(localStorage.getItem(this.key) || '[]');
    } catch {
      return [];
    }
  }

  addPersistentNotification(message: string, type: InAppNotification['type'] = 'info', title?: string) {
    const all = this.getAll();
    const n: InAppNotification = {
      id: 'n' + Date.now(),
      type,
      title,
      message,
      createdAt: new Date(),
      read: false
    };
    all.push(n);
    localStorage.setItem(this.key, JSON.stringify(all));
    console.log(`[Notification] ${type.toUpperCase()}: ${message}`);
    return n;
  }

  markRead(id: string) {
    const all = this.getAll();
    const idx = all.findIndex(x => x.id === id);
    if (idx >= 0) {
      all[idx].read = true;
      localStorage.setItem(this.key, JSON.stringify(all));
    }
  }

  private emit() {
    this.toastsSubject.next([...this.toasts]);
  }
}