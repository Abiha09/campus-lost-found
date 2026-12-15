# Campus Lost & Found (React + Tailwind + Supabase + Vercel)

## Folder structure
```
campus-lost-found/
├── supabase/schema.sql         <- DATABASE: tables, security rules, functions (run in Supabase SQL Editor)
├── src/
│   ├── supabaseClient.js       <- Supabase connection
│   ├── context/AuthContext.jsx <- login / register / logout + role
│   ├── components/             <- Navbar, ProtectedRoute, StatusBadge
│   └── pages/                  <- Login, Register, Home, ReportItem, ClaimItem, Dashboard
│       └── admin/              <- Admin panel pages
├── .env.example                <- copy to .env and add your keys
├── vercel.json                 <- avoids 404 on page refresh
└── package.json
```

## Run locally
1. Install Node.js (v18 or newer).
2. In a terminal: `cd campus-lost-found` then `npm install`
3. Copy `.env.example` to `.env` and paste your Supabase URL and anon key.
4. `npm run dev` -> http://localhost:5173

## Supabase setup
1. Create a new project at supabase.com.
2. SQL Editor -> New query -> paste all of `supabase/schema.sql` -> Run.
3. Authentication -> Providers -> Email -> turn "Confirm email" OFF (makes the demo easier).
4. Project Settings -> API: copy the "Project URL" and the "anon public" key into `.env`.
5. Register an account on the website, then run in the SQL Editor:
   `update public.users set role = 'admin' where email = 'your-email@example.com';`

## GitHub + Vercel
```
git init
git add .
git commit -m "Campus Lost and Found"
git branch -M main
git remote add origin https://github.com/USERNAME/campus-lost-found.git
git push -u origin main
```
Vercel -> Add New Project -> select the GitHub repo -> Framework: Vite ->
Environment Variables: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY -> Deploy.
