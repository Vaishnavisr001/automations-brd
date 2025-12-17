import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css'],
})
export class HeaderComponent {
  @Input() showMenuIcon = false;
  @Input() title = 'BRD Automator';
  @Input() showBackArrow = true;
  @Input() showRoleDropdown = true;
  @Input() showLogo = true;

  constructor(public auth: AuthService, private router: Router) {}

  get availableRoles() {
    return ['Maker', 'Checker', 'Viewer'] as const;
  }

  onRoleChange(role: string) {
    this.auth.setRole(role as any);
  }

  goBack() {
    // Logic to navigate back
    this.router.navigate(['../']);
  }
}
