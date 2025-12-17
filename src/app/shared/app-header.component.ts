import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Output, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../core/auth.service';
import { User } from '../models/user';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app-header.component.html',
  styleUrls: ['./app-header.component.scss']
})
export class AppHeaderComponent implements OnInit {
  @Output() back = new EventEmitter<void>();

  currentUser!: User;
  roles = ['Admin', 'Maker', 'Checker', 'Viewer'];

  constructor(public authService: AuthService) {}

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
    });
  }

  onBackClick() {
    this.back.emit();
  }

  onRoleChange(role: string) {
    this.authService.setRole(role as any);
  }

  get userInitials(): string {
    return this.currentUser?.initials || 
           this.authService.getUserInitials(this.currentUser?.name || '');
  }
}