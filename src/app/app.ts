import { Component, signal, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { NotificationService, Toast } from './core/notification.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CommonModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnDestroy {
  protected readonly title = signal('automations-brd');
  toastList: Toast[] = [];
  sub: Subscription;

  constructor(private notif: NotificationService) {
    this.sub = this.notif.toasts$.subscribe(list => this.toastList = list);
  }
  
  removeToast(id: number) { 
    this.notif.remove(id); 
  }
  
  ngOnDestroy() { 
    this.sub.unsubscribe(); 
  }
}
