# Vivek's Todo App — Setup Guide

## 1. Supabase Setup

### Create table — run this SQL in Supabase SQL Editor:

```sql
create table todos (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  completed boolean default false,
  priority text default 'medium' check (priority in ('high', 'medium', 'low')),
  tags text[] default '{}',
  due_date date,
  position integer default 0,
  created_at timestamptz default now()
);

alter table todos enable row level security;
create policy "Allow all" on todos for all using (true);
alter publication supabase_realtime add table todos;
```

### Get your keys
Supabase Dashboard → Settings → API → copy Project URL + anon key

## 2. Environment Variables

Create `.env` in project root:
```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

## 3. Run Locally
```bash
npm install
npm run dev
```

## 4. Deploy to Netlify
1. Push to GitHub
2. netlify.com → New site from Git
3. Build command: `npm run build` | Publish: `dist`
4. Add env vars in Site Settings → Environment Variables

## Features
✦ Add / Edit / Delete · Priority levels · Tags · Due dates with overdue alert
✦ Drag & drop reorder · Search · Filter by status/priority/tag
✦ Progress bar · Dark/Light mode · Realtime Supabase sync
