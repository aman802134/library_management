# Hackathon Starter Kit

A premium, full-stack starter kit designed for fast-paced development.

## Project Structure

- `/frontend`: Next.js 15 (App Router), TypeScript, Tailwind CSS, Framer Motion.
- `/backend`: Node.js, Express, TypeScript, Prisma ORM, Supabase (PostgreSQL).

## Getting Started

### Backend Setup

1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure your environment:
   - Rename `.env` (already created) and update the `DATABASE_URL` with your Supabase connection string.
4. Run Prisma migrations:
   ```bash
   npx prisma db push
   ```
5. Start the development server:
   ```bash
   npm run dev
   ```

### Frontend Setup

1. Navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## Tech Stack Details

- **Frontend**: Next.js 15, React 19, Lucide React, Framer Motion, Tailwind CSS.
- **Backend**: Express 5.x, TypeScript, Prisma, Dotenv, CORS.
- **Database**: PostgreSQL (via Supabase).
