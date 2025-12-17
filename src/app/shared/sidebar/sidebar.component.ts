import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css'],
})
export class SidebarComponent {
  @Input() currentRoute: string = 'home';
  @Output() navigate = new EventEmitter<string>();
  
  isSettingsDropdownOpen = false;

  constructor(private router: Router) {}

  onNavigate(route: string) {
    this.navigate.emit(route);
  }

  toggleSettingsDropdown() {
    this.isSettingsDropdownOpen = !this.isSettingsDropdownOpen;
  }

  navigateToSettings() {
    this.router.navigate(['/settings']);
    this.isSettingsDropdownOpen = false;
  }

  navigateToUserManagement() {
    // Navigate to user management - you can implement this route
    console.log('Navigate to User Management');
    this.isSettingsDropdownOpen = false;
  }

  navigateToBrdTemplate() {
    this.router.navigate(['/settings'], { fragment: 'brd-template' });
    this.isSettingsDropdownOpen = false;
  }
}