import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css'],
})
export class HeaderComponent {
  @Input() showMenuIcon = false;
  @Input() title = 'Automation BRD';

  constructor(public auth: AuthService) {}

  get availableRoles() {
    return ['Maker', 'Checker', 'Viewer'] as const;
  }

  onRoleChange(role: string) {
    this.auth.setRole(role as any);
  }
}
