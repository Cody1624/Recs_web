# Recs

A fast React TypeScript website for restaurant recommendations, optimized for Google Cloud Run deployment.

## Tech Stack

- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Lightning-fast build tool
- **React Router** - Navigation
- **Tailwind CSS** - Styling
- **ESLint** - Code quality

## Quick Start

### Prerequisites
- Node.js 20+ 
- npm 10+

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Server runs at `http://localhost:3000`

### Build

```bash
npm run build
```

Produces optimized static files in `dist/`

### Preview Build

```bash
npm run preview
```

### Linting & Type Checking

```bash
npm run lint
npm run type-check
```

## Environment Variables

Copy `.env.example` to `.env.local` and update:

```
VITE_API_URL=your_backend_api_url
```

## Project Structure

```
src/
├── components/      # Reusable UI components
├── pages/          # Page components
├── services/       # API and utility services
├── types/          # TypeScript types
├── App.tsx         # Main app component
└── index.css       # Global styles
```

## Deployment

### Google Cloud Run

1. **Build and push Docker image:**

```bash
docker build -t gcr.io/PROJECT_ID/recs:latest .
docker push gcr.io/PROJECT_ID/recs:latest
```

2. **Deploy to Cloud Run:**

```bash
gcloud run deploy recs \
  --image gcr.io/PROJECT_ID/recs:latest \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars VITE_API_URL=your_backend_url
```

## Notes

- Static files are cached and served with appropriate headers
- The app is optimized for production with tree-shaking and minification
- TypeScript strict mode is enabled for type safety


docker build -t recs . `
; docker tag recs asia-east2-docker.pkg.dev/remyeats/remy-repo/recs2 `
; docker push asia-east2-docker.pkg.dev/remyeats/remy-repo/recs2