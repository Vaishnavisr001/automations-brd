# 🚀 BRD Automation Project - Complete Documentation

## Table of Contents
1. [Executive Summary](#executive-summary)
2. [Project Architecture](#project-architecture)
3. [File Structure & Components](#file-structure--components)
4. [Data Storage & Models](#data-storage--models)
5. [AI Prompts & Templates](#ai-prompts--templates)
6. [Application Flow](#application-flow)
7. [User Roles & Permissions](#user-roles--permissions)
8. [Core Services](#core-services)
9. [Recent Improvements](#recent-improvements)
10. [Development Guide](#development-guide)

---

## Executive Summary

### 🎯 Project Overview
The **BRD Automation Tool** is an Angular-based web application designed to streamline the creation, management, and collaboration of Business Requirements Documents (BRDs). The application leverages AI-powered content generation to automate document creation while maintaining a structured maker-checker workflow.

### 🔧 Technology Stack
- **Framework**: Angular 18 (Standalone Components)
- **Styling**: Tailwind CSS + Material Icons
- **Storage**: Browser LocalStorage (Client-side only)
- **Drag & Drop**: Angular CDK
- **State Management**: RxJS with BehaviorSubject
- **AI Integration**: Custom prompt-based content generation

### 🎯 Key Features
- Project and team management
- Document source upload and management
- AI-powered BRD content generation
- Collaborative editing with comments
- Maker-checker workflow
- Customizable BRD templates
- Export functionality
- Version control and activity tracking

---

## Project Architecture

### 🏗️ Application Structure
```
automations-brd/
├── src/
│   ├── app/
│   │   ├── core/                 # Core services & models
│   │   ├── pages/                # Feature components
│   │   ├── shared/               # Shared components
│   │   ├── data/                 # Static data & templates
│   │   └── assets/               # Static assets & JSON files
│   └── public/                   # Public assets
├── server/                       # Backend server (if needed)
└── configuration files
```

### 🔄 Data Flow Architecture
```
User Input → Component → Service → LocalStorage
     ↑                                    ↓
User Interface ← Component ← Service ← Data Retrieval
```

---

## File Structure & Components

### 📁 Core Files

| **File Path** | **Purpose** | **Key Responsibilities** |
|---------------|-------------|-------------------------|
| `src/app/core/models.ts` | **Data Models** | Defines TypeScript interfaces for User, Project, BrdSource, Member, ActivityLog, Comments |
| `src/app/core/project.service.ts` | **Data Management** | CRUD operations for projects, localStorage management, data persistence |
| `src/app/core/ai.service.ts` | **AI Integration** | Content generation, prompt processing, AI response handling |
| `src/app/core/auth.service.ts` | **Authentication** | User authentication, role management, session handling |
| `src/app/core/notification.service.ts` | **Notifications** | In-app notifications, alerts, user feedback |

### 📄 Page Components

| **Component** | **Route** | **Functionality** |
|---------------|-----------|------------------|
| **Landing Page** | `/` | Project dashboard, project creation, overview statistics |
| **Project Details** | `/project/:id` | Project management, team assignment, source upload, activity tracking |
| **BRD Author** | `/brd-author/:id` | Content creation, AI generation, section editing, TOC management |
| **BRD Output** | `/brd-output/:id` | Document preview, export functionality, final review |
| **Settings** | `/settings` | Template configuration, prompt management, user administration |

### 🔧 Shared Components

| **Component** | **Purpose** |
|---------------|-------------|
| `shared/header/` | Navigation header with user context |

---

## Data Storage & Models

### 💾 LocalStorage Architecture

| **Storage Key** | **Data Type** | **Purpose** | **Sample Structure** |
|----------------|---------------|-------------|---------------------|
| `automation_brd_projects_v1` | `Project[]` | All project data | `[{id, name, status, members, sources, activityLog}]` |
| `automation_brd_toc_v1` | `TocItem[]` | Table of contents template | `[{id, title, parentId, prompts}]` |
| `automation_brd_users_v1` | `Member[]` | Available team members | `[{id, name, role, initials, designation}]` |
| `app_prompts` | `PromptData` | Custom AI prompts | `{sectionId: promptContent}` |
| `custom_brd_template` | `TocItem[]` | Customized BRD structure | Modified template structure |
| `app_notifications` | `Notification[]` | System notifications | User alerts and messages |
| `brdContent:{projectId}` | `Object` | Draft content (session) | Temporary content storage |
| `currentUser` | `User` | Active user session | Current user context |

### 📊 Key Data Models

#### Project Model
```typescript
interface Project {
  id: number;
  name: string;
  status: 'Not Started' | 'In Progress' | 'Completed';
  createdAt: Date;
  members: Member[];
  sources: BrdSource[];
  activityLog: ActivityLogEntry[];
  comments: {[sectionId: string]: CommentItem[]};
  versions: ProjectVersion[];
  lastModified: Date;
  createdBy: string;
}
```

#### User & Member Models
```typescript
interface User {
  id: string;
  name: string;
  role: 'Maker' | 'Checker' | 'Viewer' | 'Admin';
  designation?: string;
  email: string;
  status: 'Active' | 'Inactive';
  createdAt?: Date;
}

interface Member {
  id: number;
  name: string;
  initials: string;
  role: 'Maker' | 'Checker' | 'Viewer';
  designation?: string;
}
```

#### BRD Source Model
```typescript
interface BrdSource {
  id: number;
  name: string;
  type: 'Transcript' | 'Email' | 'PPT' | 'Notes' | 'Other';
  url?: string;
  uploadedAt: Date;
}
```

---

## AI Prompts & Templates

### 🤖 Default Prompt Locations

#### 1. Primary Prompts (`src/app/core/default-prompts.ts`)
```typescript
export const DEFAULT_PROMPTS: DefaultPrompt[] = [
  {
    id: '1.0',
    section: 'INTRODUCTION',
    heading: '1.0 INTRODUCTION',
    prompt: `Read the provided content and generate a well-structured "Introduction" section...`,
    isEditable: false
  }
  // ... additional prompts
];
```

#### 2. JSON Assets (`src/assets/default-prompts.json`)
```json
{
  "1": "Introduction prompt content...",
  "1.1": "Scope of project prompt...",
  "1.2": "Purpose section prompt...",
  "2": "Requirements overview prompt..."
}
```

#### 3. Template Data (`src/app/data/brd-template.data.ts`)
```typescript
export const DEFAULT_BRD_TEMPLATE: BrdTemplateItem[] = [
  {
    id: '1.0',
    title: 'Introduction',
    parentId: null,
    isDefault: true,
    locked: false,
    prompts: [
      {
        id: 'p_1_0_default',
        title: 'Default Introduction Prompt',
        content: 'Detailed prompt content...',
        isDefault: true
      }
    ]
  }
];
```

### 📋 BRD Template Structure

#### Standard BRD Sections
1. **Introduction (1.0)**
   - 1.1 Scope of the Project
   - 1.2 Purpose
   - 1.3 Stakeholders
   - 1.4 Overview
   - 1.5 AS-IS Process
   - 1.6 TO-BE Process
   - 1.7 Abbreviation & Definitions

2. **Requirements (2.0)**
   - 2.1 High Level System Flow
   - 2.2 Functional Requirements
   - 2.3 Non-Functional Requirements
   - 2.4 Technical Requirements

3. **Additional Sections**
   - System Architecture
   - Data Flow Diagrams
   - User Interface Requirements
   - Integration Requirements

---

## Application Flow

### 🔄 User Journey

#### 1. **Landing Page** (`/`)
**Purpose**: Project dashboard and entry point
**Features**:
- View all projects in card format
- Create new projects
- Quick access to recent projects
- Project status overview
**Data Source**: `ProjectService.getAllProjects()`

#### 2. **Project Details** (`/project/:id`)
**Purpose**: Individual project management
**Features**:
- Project information display
- Team member management
- Source document upload
- Activity log tracking
- Project settings
**Key Actions**:
- Upload documents (PDF, PPT, transcripts)
- Add/remove team members
- View project activity
- Navigate to BRD authoring

#### 3. **BRD Author** (`/brd-author/:id`)
**Purpose**: Content creation and editing
**Features**:
- Table of Contents (TOC) tree navigation
- AI-powered content generation
- Section-by-section editing
- Real-time collaboration
- Comment system
**Workflow**:
```
Select Section → Load Prompts → Generate AI Content → Edit → Save → Review
```

#### 4. **BRD Output** (`/brd-output/:id`)
**Purpose**: Final document review and export
**Features**:
- Complete BRD document preview
- Export to PDF functionality
- Print formatting
- Section navigation
- Final review mode

#### 5. **Settings** (`/settings`)
**Purpose**: System configuration and administration
**Features**:
- BRD template customization
- AI prompt management
- User administration
- System preferences
- Notification settings

### 📊 Data Flow Diagram
```
User Upload → Document Storage → AI Processing → Content Generation → Review → Approval → Export
     ↓              ↓               ↓              ↓           ↓         ↓         ↓
LocalStorage → ProjectService → AIService → BRDAuthor → Comments → Workflow → Output
```

---

## User Roles & Permissions

### 👥 Role Definitions

| **Role** | **Permissions** | **Typical Responsibilities** | **Access Level** |
|----------|----------------|----------------------------|-----------------|
| **Maker** | Create, Edit, Upload, Comment | - Create BRD content<br>- Upload source documents<br>- Draft sections<br>- Request reviews | Read/Write |
| **Checker** | Review, Approve, Comment, Edit | - Review drafts<br>- Provide feedback<br>- Approve sections<br>- Suggest changes | Read/Write/Approve |
| **Viewer** | Read-only access | - View final documents<br>- Download approved BRDs<br>- Read comments | Read-only |
| **Admin** | Full system access | - Manage users<br>- Configure templates<br>- System administration<br>- Override permissions | Full Access |

### 🔄 Maker-Checker Workflow

#### Process Flow
```
1. Maker creates content → 2. Checker reviews → 3. Feedback/Approval → 4. Final version
                                    ↓
                           5. Comments added → 6. Revision cycle → 7. Approval → 8. Publication
```

#### Status Transitions
- **Draft**: Initial content creation by Maker
- **Under Review**: Submitted for Checker approval
- **Needs Revision**: Checker requests changes
- **Approved**: Checker approves content
- **Published**: Final approved version

### 🔒 Access Control Matrix

| **Action** | **Maker** | **Checker** | **Viewer** | **Admin** |
|------------|-----------|-------------|------------|-----------|
| Create Project | ✅ | ✅ | ❌ | ✅ |
| Upload Sources | ✅ | ✅ | ❌ | ✅ |
| Generate Content | ✅ | ✅ | ❌ | ✅ |
| Edit Content | ✅ | ✅ | ❌ | ✅ |
| Approve Content | ❌ | ✅ | ❌ | ✅ |
| Export BRD | ✅ | ✅ | ✅ | ✅ |
| Manage Users | ❌ | ❌ | ❌ | ✅ |
| Configure Templates | ❌ | ✅ | ❌ | ✅ |

---

## Core Services

### 📦 Service Architecture

#### ProjectService (`project.service.ts`)
**Primary Responsibilities**:
- Project CRUD operations
- Data persistence to localStorage
- Project activity logging
- Member management

**Key Methods**:
```typescript
// Project Management
getAllProjects(): Project[]
getProject(id: number): Project | null
createProject(project: Partial<Project>): Project
updateProject(project: Project): void
deleteProject(id: number): void

// Member Management
getAvailableUsers(): Member[]
addProjectMember(projectId: number, member: Member): void
removeProjectMember(projectId: number, memberId: number): void

// Activity Logging
logActivity(projectId: number, action: string, details?: string): void
getProjectActivity(projectId: number): ActivityLogEntry[]
```

#### AIService (`ai.service.ts`)
**Primary Responsibilities**:
- Content generation using AI prompts
- Prompt processing and formatting
- Response handling and cleanup

**Key Methods**:
```typescript
generateContent(prompt: string, sources: string[]): Promise<string>
processPrompt(promptTemplate: string, context: any): string
formatAIResponse(response: string): string
validateContent(content: string): boolean
```

#### AuthService (`auth.service.ts`)
**Primary Responsibilities**:
- User authentication
- Role-based access control
- Session management

**Key Methods**:
```typescript
login(credentials: LoginCredentials): Promise<User>
logout(): void
getCurrentUser(): User | null
hasPermission(action: string): boolean
checkRole(requiredRole: Role): boolean
```

#### NotificationService (`notification.service.ts`)
**Primary Responsibilities**:
- User notifications
- System alerts
- Toast messages

**Key Methods**:
```typescript
showNotification(message: string, type: 'success' | 'error' | 'info'): void
showToast(message: string, duration?: number): void
getNotifications(): Notification[]
clearNotifications(): void
```

#### BRDTemplateService (`brd-template.service.ts`)
**Primary Responsibilities**:
- Template management
- TOC structure handling
- Custom template persistence

**Key Methods**:
```typescript
getDefaultTemplate(): BrdTemplateItem[]
getCustomTemplate(): BrdTemplateItem[]
saveTemplate(template: BrdTemplateItem[]): void
getSectionPrompts(sectionId: string): BrdPrompt[]
updateSectionPrompts(sectionId: string, prompts: BrdPrompt[]): void
```

---

## Recent Improvements

### ✅ UI Enhancements Completed

#### 1. **TOC Truncation Fix**
**Problem**: Section names appearing as "Intr...", "Pur...", "Sc..."
**Solution**: 
- Increased TOC panel width from 300px to 350px
- Implemented responsive width constraints
- Added single-line text display with ellipsis for very long names
- Enhanced CSS with `white-space: nowrap` for clean appearance

#### 2. **Delete Functionality for Sources**
**Feature**: Added delete icons for uploaded source documents
**Implementation**:
- Red delete button with Material Icons trash icon
- Confirmation dialog before deletion
- Activity logging for audit trail
- UI state updates after deletion

#### 3. **BRD Instructions Configuration Redesign**
**Improvements**:
- Modern card-based panel design
- Two-column grid layout for better organization
- Professional typography with uppercase labels
- Full-width responsive design
- Enhanced hover effects and accessibility
- Consistent spacing and alignment

**CSS Features**:
```css
/* Key improvements */
.panel {
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
  width: 100%; /* Full screen width */
}

.style-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.style-item.full-width {
  grid-column: 1 / -1;
  max-width: 50%; /* Optimal readability */
}
```

### 🎨 Design System Improvements

#### Typography Enhancement
- **Labels**: 12px uppercase with letter-spacing
- **Values**: 14px with improved line-height
- **Titles**: 20px with proper hierarchy
- **Font Stack**: System fonts for consistency

#### Color Palette Standardization
- **Surface**: #ffffff (clean backgrounds)
- **Borders**: #e5e7eb (subtle separation)
- **Text**: #111827 (high contrast)
- **Muted**: #f7f8fa (value backgrounds)
- **Primary**: #000000 (action buttons)

#### Responsive Design
- **Desktop**: Two-column grid with optimized spacing
- **Tablet** (< 900px): Single column layout
- **Mobile** (< 600px): Compact spacing and sizing

---

## Development Guide

### 🚀 Getting Started

#### Prerequisites
- Node.js 18+ 
- Angular CLI 18+
- Modern web browser with localStorage support

#### Installation & Setup
```bash
# Navigate to project directory
cd c:\Users\293948\automations-brd

# Install dependencies
npm install

# Start development server
ng serve

# Open browser
# Navigate to http://localhost:4200
```

#### Available NPM Scripts
```json
{
  "start": "ng serve",
  "build": "ng build",
  "test": "ng test",
  "lint": "ng lint",
  "e2e": "ng e2e"
}
```

### 🔍 Debugging & Troubleshooting

#### LocalStorage Data Inspection
```javascript
// Browser Developer Console
// View all projects
JSON.parse(localStorage.getItem('automation_brd_projects_v1'))

// View users
JSON.parse(localStorage.getItem('automation_brd_users_v1'))

// View prompts
JSON.parse(localStorage.getItem('app_prompts'))

// Clear all data (reset)
localStorage.clear()
```

#### Common Issues & Solutions

| **Issue** | **Symptom** | **Solution** |
|-----------|-------------|--------------|
| **Data Loss** | Projects disappear | Check localStorage quota, backup data regularly |
| **UI Rendering** | Components not loading | Clear browser cache, check Angular version |
| **Prompt Errors** | AI generation fails | Verify prompt format, check network connectivity |
| **Permission Issues** | Access denied errors | Verify user role, check authentication state |

### 📝 Customization Guide

#### Adding New BRD Sections
1. **Update Template** (`src/app/data/brd-template.data.ts`):
```typescript
{
  id: '3.0',
  title: 'New Section',
  parentId: null,
  prompts: [
    {
      id: 'p_3_0_default',
      title: 'Default Prompt',
      content: 'Your AI prompt content...',
      isDefault: true
    }
  ]
}
```

2. **Add Default Prompts** (`src/app/core/default-prompts.ts`):
```typescript
{
  id: '3.0',
  section: 'NEW_SECTION',
  heading: '3.0 NEW SECTION',
  prompt: 'Your detailed prompt...',
  isEditable: false
}
```

#### Modifying AI Prompts
- **Location**: `src/app/core/default-prompts.ts`
- **Format**: Each prompt should be clear, specific, and actionable
- **Testing**: Use Settings page to test custom prompts

#### Customizing UI Themes
- **Colors**: Update CSS custom properties in component styles
- **Fonts**: Modify font-family in global styles
- **Layout**: Adjust grid templates and spacing variables

### 🧪 Testing Strategy

#### Unit Testing
```bash
# Run all tests
ng test

# Run specific component tests
ng test --include="**/project.service.spec.ts"
```

#### Integration Testing
- Test complete user workflows
- Verify data persistence
- Check role-based access control

#### Browser Compatibility
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

### 📦 Deployment

#### Production Build
```bash
# Create optimized build
ng build --prod

# Build output location
dist/automations-brd/
```

#### Deployment Considerations
- **Client-side only**: No backend server required
- **Static hosting**: Can be deployed on any static hosting service
- **HTTPS recommended**: For security and modern browser features
- **Browser storage**: Ensure users understand data is stored locally

### 🔄 Backup & Migration

#### Data Export
```typescript
// Export all data for backup
const backup = {
  projects: localStorage.getItem('automation_brd_projects_v1'),
  users: localStorage.getItem('automation_brd_users_v1'),
  prompts: localStorage.getItem('app_prompts'),
  template: localStorage.getItem('custom_brd_template')
};

console.log(JSON.stringify(backup, null, 2));
```

#### Data Import
```typescript
// Import backup data
const backupData = { /* your backup object */ };
Object.keys(backupData).forEach(key => {
  if (backupData[key]) {
    localStorage.setItem(key, backupData[key]);
  }
});
```

---

## Conclusion

The BRD Automation Tool represents a comprehensive solution for modern document creation workflows, combining the power of AI-assisted content generation with collaborative editing features and robust project management capabilities. 

### 🎯 Key Strengths
- **User-friendly interface** with modern, responsive design
- **AI-powered content generation** reducing manual effort
- **Collaborative workflow** supporting team-based document creation
- **Flexible template system** allowing customization
- **No backend dependency** enabling easy deployment

### 🚀 Future Enhancement Opportunities
- Cloud storage integration for data persistence
- Real-time collaboration features
- Advanced AI model integration
- Enhanced export formats (Word, HTML)
- Mobile application development
- Advanced analytics and reporting

This documentation provides a complete overview of the BRD Automation project architecture, functionality, and development guidelines, serving as a comprehensive reference for developers, administrators, and users.

---

**Document Version**: 1.0  
**Last Updated**: December 16, 2025  
**Project**: BRD Automation Tool  
**Repository**: automations-brd  
**Branch**: users/vaishnavi/brd