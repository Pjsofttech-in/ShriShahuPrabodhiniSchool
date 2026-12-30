# Copilot task prompts (User Side). Run in order, one task per Copilot session.

Paste the standing rules first (`.github/copilot-instructions.md` does this automatically if it is in the repo).
After each task, send me the report plus the changed files (or `git diff`). I verify before you start the next one.

Baseline before T0: `npm ci && npm run build` must pass. Create a branch `fix/userside-audit-1`.

---
## T1: Make the e-book catalogue visible without login   (P1)
**Context.** `src/pages/sankalp/Ebook.jsx` still has the old loader: `Promise.all` of 3 calls, so any 401 shows "Ebooks are temporarily unavailable." A fixed version exists in `Ebook_public_catalog_reference.jsx` (attached).
**Do.** Apply the same change to `src/pages/sankalp/Ebook.jsx`:
- import `isUnauthorizedError` from `../../utils/apiErrors.js`;
- load with `Promise.allSettled`; materials are required, categories/subcategories optional;
- on a 401 set `error = "LOGIN_REQUIRED"` and render "Please login to browse ebooks." with a Login button (`navigate("/login", { state: { next: window.location.pathname } })`); other errors keep the old red message.
**Do not** change purchase, ownership or modal code. **Do not** try to bypass the 401 (no tokens, no new endpoints). The backend still has to open the three GET endpoints; that is tracked separately.
**Accept.** Build passes. Diff touches only `Ebook.jsx`, about 20 lines. With the backend returning 401 the page shows the login prompt; with a mocked 200 for materials and 401 for categories the cards still render.

## T2: Mentor card click crashes (Features page)   (P1, confirmed bug)
**Bug.** `src/pages/Features.jsx`: `MentorPanel({ mentor, featured = false, index = 0 })` uses `onOpen(mentor)` but `onOpen` is not a prop. Clicking a mentor card throws `ReferenceError: onOpen is not defined`, and the profile modal never opens.
**Do.**
- Add `onOpen` to `MentorPanel`'s props.
- `MentorPanel` is declared inside the `Features` component, so React remounts every card on each render. Move it out to module level (above `Features`), passing `onOpen`, `mentor`, `featured`, `index`, and anything else it reads from the parent as props. Keep markup and classes identical.
**Accept.** Click and Enter/Space on a card open the modal (`.mentor-modal`); the close button closes it; no console errors; the search box still filters; build passes. Diff only in `Features.jsx`.

## T3: Leaderboard PDF crashes   (P1, confirmed bug)
**Bug.** `src/components/LeaderboardModal.jsx` line 3 has `// import { jsPDF } from "jspdf";` commented out, but `jsPDF` is used in `createStudentPdf` (about line 22) and `downloadLeaderboard` (about line 107). Both throw `ReferenceError: jsPDF is not defined`.
**Do.** Use the same lazy pattern as `StudentDashboard.jsx`: `const { jsPDF } = await import("jspdf");` inside each function (make them `async` and update their callers). Wrap in try/catch and show a short error message in the modal if PDF generation fails. Also delete the unused `CalendarClock` import and the commented import line.
**Do not** add a static import (it would pull jspdf, 398 kB, into the main bundle).
**Accept.** Build passes and the main bundle (`dist/assets/index-*.js`) does not grow. Clicking download/preview in the leaderboard produces a PDF with no console error. Diff only in `LeaderboardModal.jsx`.

## T4: Exam data left in the browser after logout (shared computers)   (P1, privacy)
**Bug.** In `src/services/backendService.js` (about lines 1070 to 1140) the keys `ssp_attempt_ids`, `ssp_attempt_results` and `ssp_exam_attempt_timestamps` are stored in `localStorage`, are not per student, and `AuthContext.logout()` does not clear them. In `fetchStudentResults`:
- saved results are shown when `String(item.studentId ?? studentId) === String(studentId)`, so a result with no `studentId` is shown to whoever logs in next;
- `belongsToStudent = result.studentId == null || ...` is equally permissive;
- every dashboard load fires one request per remembered attempt id (up to 100).
**Do.**
1. Add `clearExamBrowserCache()` in `backendService.js` that removes those three keys from both `localStorage` and `sessionStorage`. Call it from `logout()` in `src/context/AuthContext.jsx`.
2. `rememberExamResult` must always store `studentId`. In `fetchStudentResults` require `item.studentId != null && String(item.studentId) === String(studentId)` and the same strictness for `belongsToStudent`.
3. Limit the extra per-attempt requests to the 20 most recent remembered ids that are not already in the server list.
**Do not** change the server endpoints used, the result shape, or the exam timer logic.
**Accept.** Build passes. Manual test with two logins in one browser: student A takes or views a result, logs out; the three keys are gone; student B's dashboard shows none of A's results. Student A's own history still loads after logging back in. Report which call sites of `rememberExamAttempt` / `rememberExamResult` you checked.

## T5: Lint-clean code, no behaviour change   (P3)
Only after T1 to T4 are accepted. Pure cleanup, zero behaviour change.
- `src/pages/Home.jsx` line 64: function declared inside an `if` block; turn it into `const tick = (now) => {...}` (it calls itself via `requestAnimationFrame(tick)`, so declare it before use).
- `no-useless-catch`: remove the try/catch that only rethrows in `backendService.js` (about lines 1016, 1036, 1050, 1063).
- `no-useless-escape` (`\-`): `StudentDashboard.jsx` line 151, `ExamPlayer.jsx` line 52. Move the `-` to the end of the character class. Show before/after regex and prove identical matches on 3 sample strings.
- Remove unused imports, variables and functions only where the unused-name list below says so: `DashboardShell.jsx` (`title`), `Features.jsx` (`Users`), `Home.jsx` (`MapPinned`, `schoolInfo`, `center`), `StudentDashboard.jsx` (`getQuestionId`, `getQuestionText`, `answerRows`, `includeMetadataFallback`, `certificateFileName`, `marks`, `examName`, `orangeDark`, `lineIndex`), `ExamPlayer.jsx` (`detailedResults`, `toggleMark`), `TestSeries.jsx` (`haystack`), `TestSeriesDetail.jsx` (`redirectToLogin`), `backendService.js` (`readLocalStorageObject`, `writeLocalStorageObject`, `getLocalExamFallbackById`, `profile`). For each, first search the whole repo to confirm it is unused. If anything is used, leave it and tell me.
- Payment verify functions: `testSeriesId` / `ebookId` are unused arguments. **Do not change the request payloads.** Leave the signatures.
**Accept.** Build passes. Bundle size within +-1 kB. I will re-run ESLint: baseline is 11 errors and 32 warnings (excluding the React-in-scope rule); errors must be 0 after T2, T3 and T5.

## T6: Login error text   (P2)
**Context.** `AuthContext.login()` shows `data.message` from the server as is. The backend returns HTTP 500 for a wrong password (message "Invalid credentials") and could return technical text for other failures.
**Do.** In `src/utils/apiErrors.js` export a helper (for example `getReadableBackendMessage(error)`) built from the existing `getBackendMessage` and `isReadableMessage`. In `AuthContext.login()` use it, with the existing "Invalid credentials. Please check your details and try again." fallback. HTTP 500 with the message "Invalid credentials" must still show that sentence.
**Accept.** Wrong password shows the friendly text; a mocked 500 with message "org.hibernate.exception..." shows the fallback, not the raw text. Network failure keeps the "Unable to reach the server" text.

---
## BLOCKED: do not start until I say so
- **T7**: add ESLint (`eslint`, `eslint-plugin-react`, `eslint-plugin-react-hooks`, `lint` script). Needs the owner's OK for new devDependencies.
- **T8**: navbar overlap at 1280 to 1536 px. The owner must pick: raise the hamburger breakpoint, or move items into a "More" menu.
