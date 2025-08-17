#!/bin/bash

# Exit immediately if a command exits with a non-zero status.
set -e

# 1. Check for required tools
echo "Checking for required tools..."
command -v npm >/dev/null 2>&1 || { echo >&2 "npm is required but it's not installed. Aborting."; exit 1; }
command -v git >/dev/null 2>&1 || { echo >&2 "git is required but it's not installed. Aborting."; exit 1; }
command -v docker >/dev/null 2>&1 || { echo >&2 "Docker is required but it's not installed. Aborting."; exit 1; }

# 2. Install dependencies
echo "Installing npm dependencies..."
npm install

# 3. Set up environment variables
if [ -f .env.local ]; then
  echo ".env.local already exists. Skipping creation."
else
  echo "Creating .env.local from .env.example..."
  cp .env.example .env.local
  echo "Please update .env.local with your Supabase and Clerk credentials."
fi

# 4. Start Supabase services
echo "Starting Supabase services..."
npx supabase start

# 5. Run database migrations
echo "Running database migrations..."
npx supabase db reset

# 6. Generate TypeScript types from database schema
echo "Generating TypeScript types..."
npx supabase gen types typescript --local > lib/supabase/database.types.ts

# 7. Start the development server
echo "Starting the development server..."
npm run dev

echo "Setup complete! Your application should be running on http://localhost:3000"