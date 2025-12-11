# BRD Automation AI Setup

This document explains how to set up and use the AI-powered content generation feature.

## Overview

The application now includes:
- **Real AI integration** using OpenAI API
- **TOC reordering capabilities** 
- **Email notification simulation**
- **Secure backend proxy** for API key protection

## Setup Instructions

### 1. Backend AI Proxy Server

The AI functionality requires a separate Node.js server to securely handle OpenAI API calls.

#### Install Dependencies
```bash
cd server
npm install
```

#### Configure Environment
```bash
# Copy the example environment file
cp .env.example .env

# Edit .env and add your OpenAI API key
OPENAI_KEY=sk-your-actual-openai-api-key-here
PORT=3000
```

#### Start the AI Server
```bash
cd server
npm start
```

The server will run on `http://localhost:3000`

### 2. Angular Client Setup

The Angular app is already configured to use the AI service.

#### Start Angular Development Server
```bash
# From the root project directory
npm start
```

The Angular app will run on `http://localhost:4201`

## New Features

### 1. AI Content Generation (BRD Author Page)
- Enter a prompt describing what content you need
- Select a TOC section
- Click "Generate Content" 
- The system will call OpenAI to generate professional BRD content
- Content is automatically marked as "In Review"

### 2. TOC Management (Settings Page)
- Add new TOC items
- Edit existing TOC labels
- Delete TOC items
- Reorder TOC items (method available in ProjectService)

### 3. Notification System
- Email notification simulation with activity tracking
- Toast notifications for all actions
- Role-based access control

## API Endpoints

### Backend Server (Port 3000)
- `POST /api/generate` - Generate AI content
- `GET /api/health` - Check server status and OpenAI configuration

### Example API Usage
```typescript
// Generate content
const response = await fetch('http://localhost:3000/api/generate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    prompt: 'Generate introduction section for loan automation system',
    sectionId: '1',
    projectId: 1
  })
});
const data = await response.json();
console.log(data.text); // Generated content
```

## Security Notes

- ✅ **API keys are server-side only** - Never exposed to browser
- ✅ **CORS enabled** for development between Angular (4201) and Node.js (3000)
- ✅ **Environment variables** for secure configuration
- ✅ **Error handling** with fallback content if AI fails

## Development Workflow

1. **Start both servers**:
   ```bash
   # Terminal 1: Start AI backend
   cd server && npm start
   
   # Terminal 2: Start Angular frontend  
   npm start
   ```

2. **Test AI integration**:
   - Navigate to a project → BRD Author page
   - Switch role to "Maker" using header dropdown
   - Enter a prompt and generate content
   - Verify content appears and status updates

3. **Test notification system**:
   - Add members, upload sources, manage TOC items
   - Observe toast notifications
   - Check activity logs in project details

## Troubleshooting

### AI Generation Fails
- Check if backend server is running on port 3000
- Verify OPENAI_KEY is set correctly in `server/.env`
- Check browser console for CORS or network errors
- Visit `http://localhost:3000/api/health` to verify server status

### Development Server Issues
- Angular runs on port 4201 (not 4200) to avoid conflicts
- Backend runs on port 3000
- Both servers must be running simultaneously

### CORS Issues
- Ensure `cors` package is installed in backend
- Verify Angular app is calling `http://localhost:3000/api/generate`

## Next Steps

- **Production deployment**: Configure proper HTTPS and environment variables
- **Enhanced prompts**: Add more context like project details and source documents
- **Content templates**: Create reusable BRD section templates
- **Approval workflows**: Implement multi-level content review process