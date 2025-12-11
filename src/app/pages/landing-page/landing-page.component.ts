import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HeaderComponent } from '../../shared/header/header.component';
import { ProjectService } from '../../core/project.service';
import { Project, ProjectStatus } from '../../core/models';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent],
  templateUrl: './landing-page.component.html'
})
export class LandingPageComponent {
  projects: Project[] = [];
  filteredProjects: Project[] = [];

  searchTerm = '';
  statusFilter: ProjectStatus | 'All' = 'All';

  showCreateModal = false;

  // Create form model
  newProjectName = '';
  newStartDate = '';
  newEndDate = '';

  showHistoryView = false;

  constructor(
    private projectService: ProjectService,
    private router: Router
  ) {
    this.projects = this.projectService.getProjects();
    this.filteredProjects = [...this.projects];
    
    // Ensure we have at least 5 projects for demo
    this.ensureMinimumProjects();
  }

  private ensureMinimumProjects() {
    if (this.projects.length < 5) {
      const additionalProjects: Project[] = [
        {
          id: 10001,
          name: 'Digital Banking Platform',
          status: 'In Progress',
          startDate: new Date('2024-01-15'),
          endDate: new Date('2024-06-30'),
          members: [
            { id: 1, name: 'John Smith', role: 'Maker', initials: 'JS' },
            { id: 2, name: 'Sarah Johnson', role: 'Checker', initials: 'SJ' }
          ],
          sources: [],
          activity: []
        },
        {
          id: 10002,
          name: 'Mobile App Redesign',
          status: 'Completed',
          startDate: new Date('2023-09-01'),
          endDate: new Date('2023-12-15'),
          members: [
            { id: 3, name: 'Mike Chen', role: 'Maker', initials: 'MC' },
            { id: 4, name: 'Lisa Wang', role: 'Viewer', initials: 'LW' }
          ],
          sources: [],
          activity: []
        },
        {
          id: 10003,
          name: 'Data Analytics Dashboard',
          status: 'Not Started',
          startDate: new Date('2024-03-01'),
          endDate: new Date('2024-08-30'),
          members: [
            { id: 5, name: 'Alex Kumar', role: 'Checker', initials: 'AK' }
          ],
          sources: [],
          activity: []
        },
        {
          id: 10004,
          name: 'API Integration Hub',
          status: 'In Progress',
          startDate: new Date('2024-02-01'),
          endDate: new Date('2024-05-15'),
          members: [
            { id: 6, name: 'Emma Davis', role: 'Maker', initials: 'ED' },
            { id: 7, name: 'Tom Wilson', role: 'Viewer', initials: 'TW' }
          ],
          sources: [],
          activity: []
        },
        {
          id: 10005,
          name: 'Customer Portal Enhancement',
          status: 'Not Started',
          startDate: new Date('2024-04-01'),
          endDate: new Date('2024-09-30'),
          members: [
            { id: 8, name: 'Grace Lee', role: 'Maker', initials: 'GL' }
          ],
          sources: [],
          activity: []
        }
      ];

      additionalProjects.forEach(project => {
        if (!this.projects.find(p => p.id === project.id)) {
          this.projectService.addProject(project);
        }
      });
      
      this.projects = this.projectService.getProjects();
      this.filteredProjects = [...this.projects];
    }
  }

  applyFilter() {
    this.filteredProjects = this.projects.filter(p => {
      const matchesSearch =
        !this.searchTerm ||
        p.name.toLowerCase().includes(this.searchTerm.toLowerCase());
      const matchesStatus =
        this.statusFilter === 'All' || p.status === this.statusFilter;

      return matchesSearch && matchesStatus;
    });
  }

  openProject(p: Project) {
    this.router.navigate(['/project', p.id]);
  }

  openCreateModal() {
    this.showCreateModal = true;
  }

  closeCreateModal() {
    this.showCreateModal = false;
    this.newProjectName = '';
    this.newStartDate = '';
    this.newEndDate = '';
  }

  createProject() {
    if (!this.newProjectName || !this.newStartDate || !this.newEndDate) return;

    const newId = Math.floor(Math.random() * 100000);
    const newProject: Project = {
      id: newId,
      name: this.newProjectName,
      status: 'Not Started',
      startDate: new Date(this.newStartDate),
      endDate: new Date(this.newEndDate),
      members: [],
      sources: [],
      activity: []
    };

    this.projectService.addProject(newProject);
    this.projects = this.projectService.getProjects();
    this.applyFilter();
    this.closeCreateModal();
  }

  goToSettings() {
    console.log('Navigating to settings...');
    alert('Settings button clicked! Navigating to settings...');
    this.router.navigate(['/settings']).then(
      (success) => console.log('Navigation successful:', success),
      (error) => console.log('Navigation error:', error)
    );
  }

  toggleHistoryView() {
    this.showHistoryView = !this.showHistoryView;
    if (this.showHistoryView) {
      // Filter to show only projects with some activity/completed status
      this.filteredProjects = this.projects.filter(p => 
        p.status === 'Completed' || p.status === 'In Progress'
      );
    } else {
      this.applyFilter();
    }
  }
}
