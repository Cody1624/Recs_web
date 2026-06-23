# Recs Frontend - Development Guidelines

## Project Overview
Fast React TypeScript frontend for restaurant recommendations website, deployed on Google Cloud Run.

## Technology Stack
- React 18 + TypeScript (strict mode)
- Vite for fast development and builds
- React Router for navigation
- Tailwind CSS for styling
- ESLint for code quality

## Key Principles
1. **Performance First** - Keep bundle size minimal, use code splitting when needed
2. **Type Safety** - Maintain strict TypeScript mode, no `any` types without justification
3. **Component Reusability** - Organize components in `/src/components`
4. **API Integration** - Use `/src/services/api.ts` for all backend calls
5. **Page Organization** - Keep pages in `/src/pages` directory

## Folder Structure
- `src/components/` - Reusable UI components
- `src/pages/` - Page-level components
- `src/services/` - API calls and utilities
- `src/types/` - Shared TypeScript interfaces
- `dist/` - Production build output (git ignored)

## API Integration
- API base URL from `VITE_API_URL` environment variable
- All requests go through `src/services/api.ts`
- Use proper error handling for all API calls

## Development Workflow
1. Run `npm install` for dependencies
2. Run `npm run dev` for development server
3. Changes auto-reload in browser
4. Run `npm run lint` before committing code
5. Run `npm run type-check` to verify types

## Build & Deployment
- `npm run build` - Creates optimized production build
- Docker image automatically built for Cloud Run
- Environment variables set during deployment

## Notes for Future Development
- Add new pages in `/src/pages/`
- Add reusable components in `/src/components/`
- Update `/src/types/` when API contracts change
- Keep styling consistent with Tailwind utility classes
