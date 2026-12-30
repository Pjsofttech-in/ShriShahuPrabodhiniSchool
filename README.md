# Shri Shahu Prabodhini — Sankalp Online Exam Website (User Side)

React (Vite) front end for Shri Shahu Prabodhini School. It contains the public website, the
**Sankalp online scholarship exam** (registration, test series, e-books, exam player, results) and the
Student, Coordinator and Admin dashboards. All data comes from the Spring Boot backend; there is no
dummy login and no built-in demo data for accounts, exams or results.

## 1. Run it locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in /dist
npm run preview    # serve the production build
```

There are no test or lint scripts yet.

## 2. Configuration (`.env`, `.env.development`, `.env.production`)

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Backend base URL |
| `VITE_API_PREFIX` | Optional. Path put between the base URL and `/api/...`. Default is `/api`, which gives `<base>/api/api/...` (the current production proxy layout). Set it to an empty value to call `<base>/api/...` on a backend running directly, for example `http://localhost:8080`. |
| `VITE_RAZORPAY_KEY_ID` | Public Razorpay key id. The key secret stays on the backend only. |
| `VITE_DYNAMIC_PROFILE_URL` | Host used to load the dynamic site profile |
| `VITE_WHATSAPP_NUMBER` | Optional WhatsApp number for the floating button |

Anything in a `VITE_` variable is copied into the public JavaScript bundle. Never put passwords, tokens or
secrets there. `.env.local` and `.env.*.local` are git-ignored for personal overrides.

## 3. Sign-in and roles

| Page | Who | Opens |
|---|---|---|
| `/login` | Students (mobile number or e-mail + password) | `/student/profile` |
| `/staff-login` | Administrators and exam-centre coordinators | `/admin/dashboard` or `/coordinator/dashboard` |

- Both pages use `POST /api/auth/login`; the backend decides the role. A staff account on the student page (or the
  reverse) is rejected with a clear message.
- The JWT is kept only in `sessionStorage` (`ssp_token`). The saved user (`ssp_user`) never contains the token.
  A saved session whose token has expired is dropped automatically.
- `ProtectedRoute` guards `/student/*`, `/exam/*`, `/coordinator/*` and `/admin/*`. Unauthenticated visitors are sent to
  the matching login page.
- Exam questions are fetched without an answer key. The player sends the chosen option letter (A to D) and the server
  returns the score. Nothing is graded in the browser.

## 4. Project structure

| What | Where |
|---|---|
| Routes (pages are loaded lazily, unknown URLs show the 404 page) | `src/App.jsx`, `src/pages/NotFound.jsx`, `src/utils/lazyPage.js` |
| Page chrome (navbar, footer, floating buttons) | `src/components/Layout.jsx`, `Navbar.jsx`, `Footer.jsx` |
| All backend calls and response normalisation | `src/services/backendService.js` |
| Axios client, token handling, URL prefix | `src/utils/api.js` |
| User-friendly API error messages | `src/utils/apiErrors.js` |
| Login state and session | `src/context/AuthContext.jsx` |
| Language (English / Marathi) | `src/context/LanguageContext.jsx` |
| Static site content (courses, FAQs fallback, text) | `src/data/siteData.js` |
| Razorpay helper | `src/utils/razorpay.js` |
| Dashboards | `src/pages/dashboards/` |
| Exam, test series, e-book, result pages | `src/pages/sankalp/` |

Reuse `backendService.js` and `api.js` instead of calling the API directly from a page.

## 5. Backend contract

The front end expects, among other things:

- `POST /api/auth/login` returning `userId, fullName, email, mobile, role, token` plus `studentId` (students) or
  `coordinatorId` and `centerId` (coordinators). `GET /api/auth/me` returns the same profile without the token.
- `GET /api/payments/student/{studentId}` for a student's payment history.
- `POST /api/students/filter` (page and size as query parameters) for the coordinator and admin student lists.
- Public read access to the e-book catalogue, categories and leaderboards.

See the Backend Developer Handbook shared with the backend team for the full list.

## 6. Notes

- Icons come from `lucide-react`. Routing is `react-router-dom`. Styling is Tailwind CSS plus shared classes in
  `src/index.css`.
- On every push to `main`, `.github/workflows/deploy.yml` runs `npm ci` and `npm run build`, then uploads the `dist` folder to the server and reloads Nginx. Nginx must serve `index.html` for unknown paths so deep links and the 404 page work.
