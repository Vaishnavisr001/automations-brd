import { Routes } from '@angular/router';
import { LandingPageComponent } from './pages/landing-page/landing-page.component';
import { ProjectDetailsComponent } from './pages/project-details/project-details.component';
import { BrdAuthorComponent } from './pages/brd-author/brd-author.component';
import { BrdOutputComponent } from './pages/brd-output/brd-output.component';
import { SettingsComponent } from './pages/settings/settings.component';

export const routes: Routes = [
  { path: '', component: LandingPageComponent },
  { path: 'project/:id', component: ProjectDetailsComponent },
  { path: 'project/:id/author', component: BrdAuthorComponent },
  { path: 'project/:id/output', component: BrdOutputComponent },
  { path: 'settings', component: SettingsComponent },
  { path: 'author/:id', component: BrdAuthorComponent }, // backward compatibility
  { path: 'output/:id', component: BrdOutputComponent }, // backward compatibility
  { path: '**', redirectTo: '' }
];
