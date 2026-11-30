# Changelog — Reqs-AI Web (Frontend)

All notable changes to this frontend are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versioning
follows [Semantic Versioning](https://semver.org/).

---

## [Unreleased]

## [1.9.0] - 2026-11-29

### Added (ISO/IEC/IEEE 29148 template — `feature/161-iso-29148-template`, #161)
- The "Export document" dialog has a layout choice: Standard (cover, contents, context and the stories by priority) or ISO/IEC/IEEE 29148 (the numbered sections of the standard: introduction, overall description, specific requirements, verification and traceability). It is sent as the `template` parameter of the requirements document endpoint. Texts in Spanish and English.

### Added (Session coverage — `feature/149-session-coverage-tab`, #149)
- A "Cobertura" button in the header of every finished session (stopped, completed or failed) opens a new "Cobertura" tab in the side panel: a bar with the percentage of the meeting that stories cover, and the list of relevant fragments no story covers, each with its minute, speaker, a link to its place in the transcript and, for members who can run sessions, a "Generar historia" button. The draft stories it raises arrive as pending suggestions in the decision queue; when the backlog already covers the fragment it says so. A session still being captured answers that it must finish first. Texts in Spanish and English.

### Added (Requirements document — `feature/151-export-requirements-document`, #151)
- An "Exportar documento" button on the Stories page (members who can read stories) opens a dialog to download the approved stories as a requirements document: Word or PDF, with an option to include the quotes of the meeting each story comes from. The document is written in the language of the interface. The button shows a spinner while the file is made; on success the browser downloads it, and a project without approved stories (or any other failure) is explained in the dialog without downloading anything. Texts in Spanish and English.

### Added (Test cases — `feature/153-story-test-cases`, #153)
- A "Casos de prueba" section in the story detail (below the acceptance criteria), closed until opened: one test case per criterion with its preconditions, steps and expected result, a note that they are a starting point for the team to review, and a button to copy each one. It reads the cases again when the criteria change, and a story without criteria says to add criteria first.
- An "Exportar casos de prueba" button on the Stories page (members who can read stories) opens a dialog to download the cases of the approved stories, or of all of them, as a CSV (one row per case with its story, to import into a test tool) or a Markdown file. With no story with criteria the dialog says so and nothing is downloaded. Texts in Spanish and English.

### Added (Estimate with AI — `feature/155-estimate-with-ai`, #155)
- An "Estimar con IA" button next to the points of a story (members who can write stories) asks the AI for a suggested value of the team's scale (1, 2, 3, 5, 8, 13, 21) and shows it with its reason, the confidence and the similar stories already estimated that it was calibrated against. With no references it warns that the confidence is low; from 13 points it recommends splitting the story. "Aplicar" saves that value as a normal edit of the story (the other fields as they are stored, so unsaved edits are kept) and refreshes the quality; "Descartar" leaves the story as it was. With the AI allowance spent the dialog says so. The usage page names the new `STORY_ESTIMATION` feature. Texts in Spanish and English.

### Added (Story conflicts — `feature/157-story-conflicts`, #157)
- A "Posibles conflictos" section in the story detail with a "Revisar" button: the AI compares the story with the up to 5 stories of the backlog most like it. A duplicate or a contradiction is shown marked, with the story, a link to it, the sentence that says what clashes and the similarity; compatible related stories are listed below, and with nothing like the story, or no conflict among those compared, it says so. It only informs (approving stays possible) and nothing is stored, so the result is dropped when the story or its criteria change. With the AI allowance spent the section says so. The usage page names the new `STORY_CONFLICTS` feature. Texts in Spanish and English.

### Added (Session follow-up — `feature/159-session-follow-up`, #159)
- A "Seguimiento" button in the header of every finished session (stopped, completed or failed) opens a dialog with the follow-up of the meeting for the client, written by the AI from the transcript in the language of the session: an editable text with the summary, what was agreed and the open questions. Below it, a collapsible list shows the fragment of the transcript each point rests on (kept out of the text). "Copiar" copies the text as edited, "Descargar .md" saves it as a Markdown file named after the session, and "Generar de nuevo" writes it again. Nothing is sent from the app. A session without a transcript says there is nothing to summarize, and with the AI allowance spent the dialog says so. The usage page names the new `SESSION_FOLLOW_UP` feature. Texts in Spanish and English.

## [1.8.0] - 2026-11-18

### Added (Improve a story with AI — `feature/142-improve-story-with-ai`, #142)
- A "Mejorar con IA" button in the story quality card (members who can write stories, while some characteristic is unmet) asks the AI for an improved version of the story and opens a "Propuesta de mejora" dialog: the score before and the expected one, what was fixed, and each field (title, role, action, benefit and every criterion) side by side, before and after, with the changed ones highlighted.
- The proposed text is editable. Values the AI could not know appear as `[[...]]` markers with a hint, and Apply stays disabled, with the reason, until every marker has a real value. Apply saves the story and updates the page and the quality card without reloading; Discard closes the dialog and changes nothing.
- The shared dialog accepts a wider size for content that needs two columns.

### Added (Quality indicators — `feature/136-quality-indicators`, #136)
- An "Indicadores" page for the project (nav item for those who can read stories and sessions) with a period selector (7, 30, 90 days or custom), three KPI cards, the no-data state, and a "clarification meeting" checkbox when uploading a recording.

### Added (Story quality score — `feature/135-story-quality-score`, #135)
- The story detail shows the quality score (ring), the four characteristics with their observation and "how to fix it", and a Re-evaluate button. A story never evaluated is evaluated when opened, and the result is read again after every save.
- The stories table has a Quality column with the score as a percentage and its level (good, fair, poor), and the Discovery side panel shows the percentage on each story. Hovering or focusing it lists each characteristic with its score and what was found. Saving a story in the panel reads the backlog again so the figure is not stale.

### Added (Story sources — `feature/134-story-source-fragments`, #134)
- A "Ver origen" button in the story detail opens a dialog with the transcript fragments the story came from, their moment in the meeting and the session; manual stories and stories without a stored link say so instead of failing.

### Added (Audio retention purge — `feature/133-audio-retention-purge`, #133)
- The session header and the history row say "Audio eliminado" when the retention policy purged the recording, and that the transcript and the stories are kept. The retention setting explains that expired audios are deleted automatically.

### Added (Recording consent — `feature/132-recording-consent`, #132)
- A dialog asks the analyst to confirm the participants' consent (checkbox) before a live capture starts; without it the capture does not start and the reason is shown. The recording service now creates the session, confirms the consent and then starts it. Needs the API `POST .../sessions/{id}/consent`.

## [1.7.1] - 2026-10-21

### Changed
- Dependency updates: vitest, the minor and patch group (22 packages) and `actions/create-github-app-token`.

## [1.7.0] - 2026-10-14

### Changed (AI project profile — `feature/120-ai-project-profile`, #120)
- In the create-project wizard, continuing from the sources has the AI read the READMEs and manifests of the picked repositories (and the Jira project's text) and propose the project's name, description, domain, architecture, languages, frameworks, platforms and databases, filled in automatically. Nothing typed is overwritten, the review step shows the result ("Proposed by AI from your sources") and going back lets the person edit it. The same sources are not asked twice. When the AI cannot answer (allowance spent, no model, an outage) it falls back to what the sources' metadata says. The checkbox card of the previous version is gone. The usage page names the new "Project setup" AI feature. Needs reqsai-api#154.

### Fixed (Session bar — `bugfix/118-session-bar-overflow`, #118)
- The recording bar on the capture page no longer spills its buttons out with the side panel open. It now adapts to its own width (container queries) instead of the window's: Pause, Analyze now and Stop show icons only until the bar is wide enough for their labels, and the AI-mode toggle appears from a medium width.

## [1.6.0] - 2026-10-13

### Fixed (Wizard from sources — `bugfix/114-wizard-from-sources-draft`, #114)
- Starting the create-project wizard from Jira or GitHub with no name typed and coming back from the GitHub or Atlassian trip dropped the person on step 1. The draft now remembers it started from the sources and returns to step 2.

### Fixed (Branch cleanup — `bugfix/112-branch-cleanup-pulls`, #112)
- The weekly branch cleanup read each branch's pull requests with `gh api -f`, which sends a POST to the create-pull-request endpoint instead of listing, so every lookup failed with 422 and the open-PR and `do-not-delete` protections were never checked. It now lists with `--method GET`, and a branch whose PRs cannot be read is left alone.

### Added (Create a project from its sources — `feature/110-wizard-from-sources`, #110)
- In the create-project wizard, "Prefer to start from Jira or GitHub?" opens the sources first with no name typed. Once a Jira project or repositories are chosen, a card offers the project's name (the Jira project's, else the first repository's), description and languages (from the repositories) and applies what is ticked on the way to the review, so nothing has to be applied afterwards. A name already typed is kept unless its box is ticked. Needs reqsai-api#146 for the Jira description and the repository language.

### Changed (Jira sites — `feature/108-jira-sites-ui`, #108)
- Settings → Integrations lists every connected Jira site (Test and Disconnect per site) and "Connect another site" opens the connect options, like GitHub's accounts. The connect options now say an Atlassian account with a Jira Cloud site is needed, with a link to create one free (the "Access denied" Atlassian shows to accounts without a site). Needs reqsai-api#144.

### Fixed (AI allowance — `feature/106-quota-gaps-ui`, #106)
- With the monthly AI allowance spent, "Upload a recording" in the capture menu is disabled and says why (recording live keeps working). The API now also refuses uploading, processing and code verification with `AI_QUOTA_EXCEEDED`.

## [1.5.0] - 2026-10-12

### Added (Share a session — `feature/101-session-share-link`, #101)
- "Share session" in the capture page's ⋯ menu opens a dialog to create a link for the live (or latest) session, as a **spectator** (only follows along) or a **reviewer** (also decides; offered only to people who can decide). Links of that session are listed and can be revoked; the URL is shown once.
- Public page `/share/session/:token` (no account): the session's state (live, paused, ended), the conversation with speaker names, the suggestions waiting for a decision and the stories it produced. It re-reads the session every few seconds. A reviewer can accept (as draft or approving) or dismiss suggestions and approve, reject or send back to draft the stories; a spectator sees no decision buttons. Unknown, revoked and expired links show the same dead end.
- Needs the API's session share links (reqsai-api#137).

### Added (First steps — `feature/100-welcome-tour`, #100)
- A welcome panel above the projects after creating an organization: try the demo project first, create your own, or connect Jira and GitHub (the last only for owners and admins). It is dismissed with the X and remembered per user and organization.
- A guided tour (driver.js) over the organization switcher, search, menu, new-project button and account menu. It starts once on the first visit, can be repeated from the welcome panel or the account menu, and is skipped on later visits. E2E runs opt out through the `reqsai.tour.disabled` flag in `playwright.config.ts`.

## [1.4.0] - 2026-10-11

### Added (Token usage — `feature/93-token-usage-ui`, #93)
- The usage page (Settings → Usage) says where the period's tokens went: bars by feature (live suggestions, chat, meeting wrap-up, code, documents, similarity search) and by project, the minutes of audio transcribed (measured apart, no tokens) and how much of the AI input came from the provider cache and counts half. A card shows "≈ N min de reunión" left, at the rate measured on the organization's own meetings or the documented default.
- A banner on the usage page at 80, 90 and 100 % of the monthly AI allowance, with an upgrade link; at the cap it says what stops (suggestions and chat) and what does not (reading, editing, exporting) and when it renews.
- The capture page shows a compact notice from 90 % on, and when live suggestions are paused by the allowance (`AI_QUOTA_PAUSED`) it says recording and transcription go on. A chat message refused with `AI_QUOTA_EXCEEDED` (402) keeps the draft and shows a clear message. Members who cannot read the usage learn of the allowance from the `TOKEN_QUOTA_WARNING` pushes on `/topic/organizations/{id}/usage` and from refused requests.
- Small accessible `app-usage-bars` and `app-quota-banner` components (no chart dependency).

### Added
- "Verificar en el código" on suggestion cards, in the capture queue and in the assistant chat (#94). It is offered only when the project has a READY repository and the user can read integrations and decide suggestions. It asks the API to search the pure source code (`POST …/suggestions/{id}/verify-code`), shows the progress on the button (with an `aria-live` announcement), and applies the result live from `SUGGESTION_CODE_UPDATED` (session topic, and `/topic/projects/{id}/suggestions` for chat suggestions): a banner (already exists, contradicts, not found, inconclusive), the note and the places cited as `path:lineStart-lineEnd` links that open GitHub at the indexed commit in a new tab. A refused request or a verdict that does not arrive in 35 seconds shows an error with a retry. References without lines (older ones) keep showing the module.
- The assistant chat shows when a reply came from searching the source code, with the same reference chips.

### Added
- **Create a project with Jira and GitHub (#95).** The new-project page is a three-step wizard: basics, sources and confirm. The sources step is optional: pick the Jira project and issue type (and whether to import its existing stories) and up to three repositories from what the organization's GitHub App shares, each with an optional branch. An organization that has not connected Jira or GitHub is shown how: owners and admins get the connect actions (the wizard is kept across the trip to GitHub or Atlassian and comes back to the same step); anyone else is told to ask an admin. "Create project" on the first step still creates a project with no sources.
- **"Configurando tu proyecto" bar.** The project opens right away and a slim bar under the top bar, on every page of the project, follows the setup in the background (the Jira link and import, the repositories' indexing with "Indexando 3/7 módulos"), live over the socket with a poll as backup. Each open or failed step can be left out ("Omitir"), a failed one retried, and once the code is indexed "Aplicar el stack detectado" adds the detected technology to the project's profile in one click (never on its own). It dismisses itself when everything finished, remembered per project.

### Added

- **Organization overview** (`/overview`, first item of the organization sidebar, for every member; #92).
  - KPIs (projects, active stories, sessions, AI acceptance and, for owners and admins, members),
    weekly activity, stories by status and priority, how the copilot's proposals fared, the busiest
    projects and, for the owner, the AI token consumption against the plan.
  - Covers only the projects the caller may reach; a new organization shows an empty state that points to
    projects.
- **Project overview with charts and KPIs**, keeping the shortcuts: active stories, story points, sessions
  and AI acceptance with a trend against the previous 4 weeks, weekly sessions and stories, stories by
  status and priority, copilot proposals (accepted, dismissed, pending), requirement coverage (acceptance
  criteria, origin quote, linked code), the project's context (glossary, constraints, documents, code) and
  the latest sessions and stories.
  - A section the caller's project permissions do not allow is left out; a project with no data says
    what to do instead of showing zeros.
- **Dashboard components without a charting dependency** (`shared/charts`): stat tile with trend,
  stacked bar, bar list, donut, meter and a weekly line chart in inline SVG and CSS.
  - Each one is its own text alternative (legend with counts, `role="meter"`, an svg label); the line chart
    adds a crosshair readout reachable with the arrow keys and a "Show as table" toggle.
  - Chart colours are `--chart-*` tokens in both themes, checked with the dataviz palette validator.

### Changed
- Deciding a suggestion no longer leaves a draft behind an "Aceptar" button (#96). Every suggestion that creates or changes a story (new story, update, edge case) offers "Aprobar" (the story ends approved, shown only with the `STORY_APPROVE` permission) and "Guardar como borrador" (the story ends as a draft), plus "Descartar"; without the permission "Guardar como borrador" is the main action. The clarifying question keeps "Resolver". This covers the review tray and the chat cards, also after editing the suggestion. The decision row and the chat now say "Aprobada" or "Borrador" (and "Aprobada por el analista" / "Guardada como borrador por el analista"), from the `resolvedStoryStatus` the API returns and pushes. On a phone the two main actions take the full width. Test ids: `suggestion-accept` stays on the main action (Aprobar), `suggestion-save-draft` is new.
- Capture page header and composer take less room (#90): "Upload recording" and "History" move into one "⋯" menu (which also opens the speakers of the current session), and the "In person / Virtual meeting" switch is a round button next to Record that opens a small menu upward. The first time someone presses Record without having chosen a source, the page asks where the audio comes from and the answer starts the recording.
- Capture page: each session's header (name, time, speakers and the "Speakers" action) sticks to the top of the feed while that session is on screen, so naming speakers no longer means scrolling to the top of a long conversation. On a phone the speaker chips shrink to their color dots.

- Glossary and Constraints: creating a term or a constraint no longer uses the inline "add" card above the table. A "New term" / "New constraint" button in the page header (and on the empty state), gated by the same write permission as before, opens a modal, like the other dialogs of the Stories page. Create and edit now share that one modal: the first field is focused on open, Enter (or Ctrl/Cmd+Enter in the text areas) submits, required fields are validated inline (a whitespace-only value counts as empty), the constraint description shows a character counter, the submit button shows a spinner while saving, and an API error such as a duplicate (409) appears inside the modal, which stays open. A saved term or constraint shows a success toast and the list reloads. `Modal` focuses the first element marked `data-autofocus` instead of only the dialog. The `product` E2E spec follows the modal flow.
- The release pull request and the back-merge pull request are opened by the GitHub App `reqsai-release-bot` (a short-lived token minted per job from `RELEASE_APP_ID` and `RELEASE_APP_PRIVATE_KEY`), so their CI runs: opened with `GITHUB_TOKEN` they started no `pull_request` workflow. The back-merge turns on auto-merge (merge commit) when the repository allows it; without the App configuration the job fails instead of falling back to `GITHUB_TOKEN`.
- `produccion.yml` and `rollback.yml` dispatch `reqsai-infra`'s `deploy-mvp.yml` with a `reqsai-release-bot` token limited to `reqsai-infra` (Actions: write) and watch the run with the workflow token, instead of the personal token `INFRA_DEPLOY_TOKEN`, which is no longer used.

### Fixed
- Capture page: the assistant chat and the recordings now read as one timeline in the order things happened (#90). Chat used to be drawn as a block after every session, so writing to ReqsAI and then recording put the new session above the older chat. Sessions are ordered by start time; a message sent during a session sits among its segments, and messages between sessions form their own runs. A feed too short to scroll now keeps paging older history in.
- Release notes longer than GitHub's 125000-character limit are cut at a line break with a link to the full CHANGELOG, instead of failing the tag after the deploy (1.2.0 of reqsai-api).

## [1.3.0] - 2026-10-10

### Added (Code-aware requirements copilot — `feature/code-aware-copilot`)

- **New "Código" page in the project sidebar** (`/projects/:id/code`, needs `INTEGRATION_READ`), next to
  "Documentos". The analyst connects the project's GitHub repositories and ReqsAI indexes each one into a
  map of modules.
  - The empty state explains what connecting does: the module map, the meeting warnings, that GitHub
    shares private repositories read-only, and that the code is summarized, never stored.
  - **Connect** (`INTEGRATION_WRITE`), in `CodeConnect`:
    - With the organization's GitHub connected, a picker of the repositories the ReqsAI GitHub App
      shares (filter, private/public, already connected ones marked), an optional branch and a link to
      share more on GitHub.
    - Without it, an org owner or admin gets "Conectar GitHub" right there (the install returns to this
      page and opens the picker); other members are told to ask an admin.
    - A public repository can always be typed (`owner/name` or a github.com URL, `.git` and
      `/tree/<branch>` included), checked in the browser before anything is sent. No token is ever
      asked for.
    - The API errors (`CODE_REPOSITORY_*`, `CODE_HOST_*`) show under the form. Up to 3 repositories per
      project.
  - **GitHub in Settings → Integrations** (owners and admins), next to Jira: the connected GitHub
    accounts (organization or personal, all or selected repositories, suspended), "Gestionar en GitHub",
    "Desconectar" with a confirmation, and "Conectar GitHub" / "Conectar otra cuenta".
  - **Jira gets its mark too**, like GitHub, on the Jira cards of the organization and of the project.
  - **Restoring the demo project** now says it also clears the project's integrations (connected GitHub
    repositories and the Jira mapping), which the API does.
  - **GitHub's redirect** lands on `/settings/integrations/github/callback` (chrome-less, like Jira's): it
    posts the installation id, signed state and OAuth code for the API to verify, explains a request a
    GitHub organization owner must approve, and returns to the page that started the install (only an
    in-app path is accepted).
  - **One card per repository:** name linking to GitHub, public/private, branch, "Se actualiza con cada
    push" when it is read through the GitHub App, and status. While
    indexing, "Indexando…" with a progress bar (`modulesDone`/`moduleCount`, indeterminate while the
    count is unknown); ready, "Listo" with when it was indexed, the short commit and the file and module
    counts, plus a note when the summaries are basic (no AI model was available); failed, the error and
    "Reintentar". "Reindexar" (`INTEGRATION_WRITE`) and "Quitar" with a confirmation
    (`INTEGRATION_DELETE`).
  - The list is polled every 3 s while a repository is indexing, and stops once none is (or the page is
    left). A repository's modules load when it becomes ready.
  - **Perfil técnico detectado:** languages, frameworks, databases and platforms found across the ready
    repositories, with what the project's profile lacks marked as new, and each repository's overview.
    "Aplicar al perfil del proyecto" (`PROJECT_UPDATE`) adds only the new items through the workspace
    project update, keeping every other project field.
  - **Mapa del código:** a filter (name, path, capability, rule, endpoint, entity) and a repository
    picker when there are several; each module shows its name, path, summary and capabilities, and opens
    to its implemented rules, endpoints, entities and a "Ver en GitHub" link.
- **Suggestion cards say what the code says.** "Ya existe en el código" (neutral) or "Contradice lo
  implementado" (amber) with the AI's note and chips linking to the modules involved, in the review tray
  and in the assistant chat. The realtime suggestion events carry `evidence` and `code` too.
- **Suggestion evidence.** A suggestion raised in a session quotes what was said, by whom (named like
  the transcript: "Ana (Cliente)", "Hablante 2") and when. Clicking it folds the review tray, scrolls the
  feed to that transcript bubble and highlights it; when the segment is not loaded, the quote shows
  alone. Transcript bubbles carry `data-segment="{sessionId}:{sequence}"`.
- **Story origin.** The story page shows an "Origen" section for an accepted story: the client's words,
  "Ver en la sesión" (opens the capture page on that session and highlights the quoted segment through
  `?session=…&segment=…`) and the related code modules.
- **i18n:** `code.*`, `nav.code`, `titles.code`, `discovery.suggestion.code.*`,
  `discovery.suggestion.evidence.*`, `storyForm.origin.*` and the errors `CODE_REPOSITORY_URL_INVALID`,
  `CODE_REPOSITORY_NOT_FOUND`, `CODE_REPOSITORY_ACCESS_DENIED`, `CODE_REPOSITORY_ALREADY_CONNECTED`,
  `CODE_REPOSITORY_LIMIT_REACHED`, `CODE_HOST_UNAVAILABLE` and `CODE_REPOSITORY_INDEXING`, in Spanish
  and English.
- **Tests:**
  - `codebase.spec.ts`: repository references, indexing state, detected profile and additions, module
    filter; `codebase-api.service.spec.ts`: the five endpoints; `evidence.spec.ts`: locating and naming
    the quoted segment;
  - `code.spec.ts`: validation before connecting, polling until ready (and on leaving), inline server
    errors, retry, removal after confirming, applying the profile, the module map and permission gating;
  - `suggestion-card.spec.ts`: the code banners and the evidence line; `discovery-chat.store.spec.ts`:
    realtime suggestions keep `evidence` and `code`;
  - `code-connect.spec.ts`, `github-connection.spec.ts`, `github-install-callback.spec.ts`: the picker,
    connecting GitHub, the organization card and the install redirect (safe return paths included);
  - `e2e/code-copilot.spec.ts` (local stack with the fixture GitHub of `e2e/fixtures/fake-github` and the
    real AI, skipped when the fixture is down):
    - connects `acme/reservas`, waits for "Listo", checks the profile and the 2-hour rule, then a 24-hour
      request in the assistant chat comes back flagged as contradicting the code;
    - checks the connect form, applies the detected profile, reindexes and disconnects;
    - connects GitHub through the App from the Code page, picks the private `acme/facturacion`, sees it
      update after a push (signed webhook), and disconnects GitHub from Integrations.
  - `e2e/code-copilot-capture.spec.ts`: a recorded meeting with the code connected; a live suggestion
    quotes the client, the quote highlights its bubble, and the accepted story keeps it as its origin
    with a link back to that moment.

### Changed (Release pipeline — `feature/79-release-pipeline`, #79)

- **Gitflow release candidates, model C + tag at the end.** `release.yml` (on `release/X.Y.Z` and
  `hotfix/X.Y.Z`) runs CI, builds the `linux/arm64` image once as `ghcr.io/kntro-soft/reqsai-web:X.Y.Z-rc.N`,
  records it as the pre-release `vX.Y.Z-rc.N` (digest, tree hash, build number), verifies that digest
  automatically and opens the PR `release: X.Y.Z`. `produccion.yml` (on `main`) finds the candidate by tree hash,
  waits for approval in `produccion`, deploys the same digest through `reqsai-infra`, labels it `X.Y.Z`/`latest`
  and only then tags `vX.Y.Z` and opens the back-merge PR. `rollback.yml` ships an earlier release again.
- Pushes to `main` no longer deploy by themselves (`deploy.yml` removed); CI and CodeQL also run on pushes to
  `release/**` and `hotfix/**`.
- Deploy switches `ENABLE_REQSAI_WEB_IMAGE` and `ENABLE_REQSAI_WEB_DEPLOY` (organization variables).
- Issue forms for User Story and Task, acceptance criteria on bugs, and `Closes #` in the PR template.

### Changed (Capture page: act on stories without leaving the meeting — `feature/discovery-capture-ux`)

- **Review and edit a story from the session's side panel.** Expanding a story shows:
  - Aprobar / Rechazar / Volver a borrador (`STORY_APPROVE`);
  - Editar (`STORY_WRITE`), which turns the card into an inline form (title, como/quiero/para,
    priority, points) with Guardar and Cancelar (Escape also cancels);
  - a link to the story page for the criteria.
  The card and its status badge update in place (`DiscoveryChatStore.applyStoryUpdate`); a draft no
  longer needs a trip to the backlog page. In the narrow desktop panel, Editar shows only its icon
  (a container query).
- **The virtual-meeting tips can be hidden.** "Compartir audio de la pestaña" and "Usa audífonos" get
  an X, and hiding them is remembered per user in localStorage
  (`reqsai.discovery.meetingTipsHidden.<userId>`).

### Fixed

- **A stopped live session no longer shows "Procesando la sesión" forever.** `STOPPED` is where a
  live session ends; nothing processes it afterwards (only an uploaded recording goes through
  `PROCESSING`), so the AI status line now shows nothing for it.

### Fixed (Dependabot PRs failed on the lockfile — `bugfix/dependabot-bun-lockfile`)

- **Dependabot now uses the `bun` ecosystem.** It updates `bun.lock` together with `package.json`. With
  `npm` it touched only `package.json`, so CI's `bun install --frozen-lockfile` refused every PR.
- **`@ng-icons/*` are grouped** so `core` and `lucide` move together.
- **TypeScript minor and major bumps are ignored.** Angular 22 requires `>=6.0 <6.1`, so TypeScript
  moves with Angular.
- **Bumps applied here with the lockfile:** `@ng-icons/core` and `@ng-icons/lucide` 33 → 34, and
  `@types/node` 25 → 26. These supersede Dependabot #37, #38 and #40.

### Added (US28 — Demo project — `feature/workspace-demo-project`)

- **Every new organization starts with a demo project** with sample data, "Demo · Restaurante La
  Tradición — Reservas en línea", so the user explores ReqsAI without starting from scratch.
  - The organization form says so: "Te crearemos un proyecto de demostración…".
  - The projects list (cards and table), the project switcher and the overview mark it with a "Demo"
    badge (`ProjectResponse.demo`).
- **The overview explains the demo** in a banner and offers **"Restaurar datos de prueba"**. The danger
  zone offers it too.
  - Shown only on the demo project, to org owners/admins and members with `PROJECT_UPDATE`.
  - A confirmation modal warns that sessions, stories, suggestions, assistant messages, glossary and
    constraints are replaced.
  - `POST /api/organizations/{orgId}/projects/{projectId}/demo/restore`; the project is refreshed in the
    store and a toast confirms it. `PROJECT_NOT_DEMO` is translated.
- **Tests:**
  - `demo-restore.spec.ts`, `demo-badge.spec.ts`;
  - `e2e/demo-project.spec.ts`: register, create an organization, see the demo with its badge and six
    stories, delete one, restore the sample data and see it back;
  - `e2e/workspace.spec.ts` now expects the demo project after onboarding.
- **New "Documentos" page in the project sidebar** (`/projects/:id/documents`, needs `DOCUMENT_READ`).
  The analyst uploads the client's documents and ReqsAI turns them into project context.
- **Upload.** A drop zone takes a PDF (`.pdf`) or Word (`.docx`) file of up to 50 MB (`DOCUMENT_CREATE`).
  - Executables, other formats, empty files and files over 50 MB are refused before anything is sent.
    The API checks the content again and its errors are translated.
  - A progress bar shows the upload, then "Extrayendo el texto y clasificándolo con IA…".
- **Review.** The AI proposes a context summary, glossary terms (term + definition), constraints and a
  document type.
  - New terms and constraints come preselected. The ones the project already has show "Ya existe" and
    cannot be selected. Selection is turned off without `GLOSSARY_TERM_WRITE` / `CONSTRAINT_WRITE`.
  - The name, the type and the summary can be edited.
  - "Aplicar" adds the selected items and keeps the document. "Descartar" deletes the analysis.
  - A notice explains when the AI could not classify the document, or when the text was cut at
    200,000 characters.
- **Saved documents** are listed with their type, file, size, date and summary, and can be deleted
  (`DOCUMENT_DELETE`). Their summaries feed the AI in capture and in the assistant.
- A document found in the command palette now opens the project's documents page.
- **i18n:** `clientDocuments.*`, `nav.documents`, `titles.documents`, and the errors
  `DOCUMENT_TYPE_NOT_ALLOWED`, `DOCUMENT_TOO_LARGE`, `DOCUMENT_EMPTY`, `DOCUMENT_UNREADABLE`,
  `PROJECT_DOCUMENT_NOT_PENDING` and `PAYLOAD_TOO_LARGE`, in Spanish and English.
- **Tests:**
  - `client-documents.spec.ts`: file checks, review selection and the apply request;
  - `documents.spec.ts`: the page refuses an executable, then uploads, reviews, applies and discards;
  - `e2e/client-documents.spec.ts`: a terms-of-reference PDF (`e2e/fixtures/terminos-de-referencia.pdf`)
    is classified by the real AI, reviewed and applied, and its term and constraint reach the glossary
    and constraints pages. An executable disguised as a PDF is refused by the API.

### Added (US40 — Identify the speakers of a meeting — `feature/discovery-speaker-labels`)

- **Transcript bubbles name their speaker.** Each diarized voice shows as "Hablante 1", "Hablante 2"…
  (was "Participante N"), numbered by first appearance in the session, with its own color.
- **Each session lists its speakers under its separator.** One chip per voice shows its color, name and
  side, followed by "Editar hablantes".
  - The dialog edits each speaker's real name and a Cliente / Equipo toggle, and saves one speaker at
    a time.
  - The new name and side apply to every segment of that speaker, past and future.
  - The client tag stands out on the bubbles. Client bubbles sit on the left and team bubbles on the
    right; unclassified voices alternate as before.
  - Members without `SESSION_RUN` see the speakers read-only ("Ver hablantes").
- **Works wherever a session shows:** live capture, an uploaded recording, and a session opened from the
  history. Renames by someone else arrive live (`SPEAKER_UPDATED`).
- **Overlapping voices are flagged.** When the API reports stretches where speakers talked at once, the
  session shows "Hay tramos con voces superpuestas; la atribución puede no ser exacta."
- **API:** `GET /projects/{projectId}/sessions/{sessionId}/speakers` loads the names, sides and overlaps
  when a session's segments carry speakers. It loads again when a new voice appears or the session
  changes status. `PUT …/speakers/{label}` saves a speaker.
- **New error message:** `SPEAKER_NOT_FOUND`.
- **Tests:**
  - `speakers.spec.ts`: default names, colors, feed side, merging with the feed's labels, load key and
    overlap notice;
  - `session-speakers.store.spec.ts`: loading, renaming and live updates;
  - `discovery-chat.store.spec.ts`: speakers of a block and `SPEAKER_UPDATED`;
  - `e2e/speaker-labels.spec.ts`: upload the Spanish meeting, name the first voice as the client, and
    check the bubbles, the API, and the session reopened from the history.

### Added (US50 — Share stories with the client — `feature/discovery-share-with-client`)

- **"Compartir con el cliente" in the backlog** (`STORY_WRITE`) opens a dialog to create a link valid
  7, 14, 30 or 90 days. The URL is shown once with a copy button. Earlier links are listed as active,
  revoked or expired, and active ones can be revoked.
- **Public page `/share/:token`**, chrome-less like the invitation landing and needing no account.
  - The client signs with a name (remembered on the device) and reads each story with its criteria.
  - They approve a story or leave a comment, and see the feedback already left.
  - Revoked or expired links show one dead-end.
- **"Comentarios del cliente" in the story detail** lists the approvals and comments clients left. The
  review status stays the team's decision.
- `ShareApiService` and `share.models.ts`, `share-links.ts` helpers with specs, and `e2e/share-with-client.spec.ts`.

### Added (US46 — Choose when the AI analyzes — `feature/discovery-analyze-on-demand`)

- **The live session bar has an "IA: automática / manual" switch.**
  - In manual mode the AI stays quiet, and the status line says "Modo manual: la IA analiza cuando
    pulses «Analizar ahora»".
  - It uses `PATCH …/sessions/{id}/suggestion-mode`.
- **New "Analizar ahora" button** (`POST …/sessions/{id}/analyze`). It analyzes the recent conversation
  right away, and a toast says how many suggestions reached the review tray.
- **Tests:**
  - `session-bar.spec.ts` and `ai-activity.spec.ts`: the mode switch, the analyze button and the
    manual status;
  - `e2e/analyze-on-demand.spec.ts` (fake microphone, real STT and AI): in manual mode the whole meeting
    is transcribed with no suggestion, until "Analizar ahora" raises one.

### Added (US41 — Upload a meeting recording — `feature/discovery-upload-recording`)

- **New "Subir grabación" button on the capture page.** It shows for members with `SESSION_RUN` while no
  session is live.
- **The dialog takes an audio file and a session title.**
  - Accepted formats: MP3, WAV, M4A, OGG, WEBM and others, up to 50 MB.
  - The title comes from the file name until the analyst edits it.
- **Uploading runs the same pipeline as a live session:**
  - `POST /projects/{id}/sessions` creates the session in the capture's meeting language;
  - `POST /sessions/{id}/upload` transcribes the audio;
  - `POST /sessions/{id}/process` has the AI extract the stories with the project's glossary and context.
- **Feedback:** each step shows its progress, and the new session joins the feed with its stories. A
  toast says how many stories reached the backlog.
- **Rejected before anything is sent:** a file that is not audio, an empty file, or one over 50 MB.
- **Tests:**
  - `recording-upload.spec.ts`: file checks and title derivation;
  - `e2e/upload-recording.spec.ts`: a PDF is refused; then the Spanish meeting is uploaded and the
    stories reach the backlog, with the real speech-to-text and AI.

### Added (Assistant chat on the capture page — `feature/discovery-assistant-chat`)

- **The capture page's text box now talks to ReqsAI, with or without a live session.** It used to be a
  disabled "La entrada de texto llegará pronto" placeholder.
  - Enter sends the message.
  - A question about the project ("¿cuántas historias hay?") is answered in the chat.
  - A requirement ("quiero que el comensal pueda cancelar…") comes back as a suggestion card in the
    same chat, with the usual accept / edit / dismiss.
  - A decided suggestion collapses into a decision row with "Ir a la historia".
- **The conversation is kept.** It loads with the page under a "Chat con ReqsAI" separator after the
  sessions, and survives a reload.
- **Feedback:** "ReqsAI está pensando…" shows while the reply is on its way, and a failed send puts the
  text back in the box.
- **Recording, deciding and chatting follow the project permissions** (`SESSION_RUN`,
  `SESSION_DECIDE`; owners and admins always pass). Before, only the org owner could record or decide on
  this page, even when the API allowed more.
- **Suggestions with no session (from the chat) are decided through the project.** This also covers
  ones listed among the pending suggestions of previous sessions.
- **Tests:**
  - `assistant-chat.spec.ts`: the chat helpers;
  - `e2e/assistant-chat.spec.ts`: against the real AI, it answers a question from the backlog, then
    turns a requirement into a suggestion that is accepted from the chat and is still there after a reload.

### Added (Stripe checkout E2E — `feature/e2e-stripe-billing`)

- **New `e2e/billing-stripe.spec.ts` pays the Pro plan through real Stripe Checkout in test mode**, with
  the test card 4242:
  - it returns to `/billing/success`;
  - it relays the real `checkout.session.completed` event, signed like `stripe listen`;
  - it checks that the plan becomes Pro;
  - it cancels the plan, which also cancels the Stripe subscription.
- **Opt-in:** it only runs when `STRIPE_LOCAL_ENV` points at the local API's Stripe settings.

### Fixed (Members got a "no access" toast on the backlog — `bugfix/integrations-forbidden-toast`)

- **A member without Jira access saw "No tienes permisos suficientes." every time they opened the
  backlog.**
  - Since the flags were removed, the backlog always looks up the project's Jira mapping.
  - That endpoint needs `INTEGRATION_READ`, which the member READ floor does not grant, so the
    403 hit the global toast.
  - The lookup now opts out of that toast, like the active-jobs lookup already did. The Jira buttons
    simply stay disabled.
- **The story detail no longer offers buttons the member cannot use.** "Enviar a Jira" now needs
  `INTEGRATION_SYNC` and "Eliminar" needs `STORY_DELETE`, as in the backlog.
- **Covered by tests:**
  - `e2e/product.spec.ts`: the teammate with the "Product Owner" role gets the 403 on the lookup, no
    toast, and neither button;
  - unit tests: both eager lookups carry `SILENCE_FORBIDDEN_TOAST`.

### Fixed (Found by the full-product E2E — `feature/e2e-full-product`)

- **The user menu's Upgrade button did nothing.** It was a placeholder from the MVP build. It now
  opens Settings → Billing and only shows for the org owner, the only one who can change the plan.
- **A user without an organization could not sign out.** Onboarding ("Crea tu organización") had no
  sign-out control. Its header now has one while the user has no organization.

### Added (End-to-end suite for the whole product — `feature/e2e-full-product`)

- **New `e2e/product.spec.ts`** runs one owner and one invited teammate through the product:
  - glossary and constraints;
  - a manual story with criteria that is approved, rejected and sent back to draft, and survives a
    reload;
  - an email invitation accepted from the Mailpit link;
  - a "Product Owner" role with `STORY_APPROVE` assigned to the teammate, who can then review;
  - the Upgrade button, an upgrade to Pro and the usage page;
  - Jira: both connect options, the project without a mapping, and the push refusal;
  - the transfer-ownership card.
- **`e2e/discovery.spec.ts` now records a real meeting.** Chromium plays `e2e/fixtures/meeting-es.wav`
  as the microphone, and the test checks the live transcript and the AI suggestion. The accepted
  suggestion becomes a draft story in the backlog.
- **Updated the outdated auth and workspace specs** to the current UI: terms read to the end, project
  creation by name only, and the split org switcher. The whole suite (19 tests) passes against the
  local stack.

### Changed (Full product, no feature flags — `feature/remove-feature-flags`)

- **The build now ships the whole product.** The MVP release hid every non-MVP area behind
  build-time feature flags. They are gone, so these areas are back for everyone who has the role or
  permission they need:
  - billing, with the **Upgrade** CTA in the user menu;
  - usage;
  - Jira integrations: org and project settings, import from Jira, push to Jira, and the job banner;
  - members and invitations, including **Transfer ownership**;
  - custom project roles.
- **Removed the flag machinery:** `FeatureFlags`, `featureGuard`, the `features` map in both
  environment files and `docs/FEATURE-FLAGS.md`. Route, nav and palette access now depend only on
  org roles and project permissions.
- **Removed the account "Notifications" and "API tokens" placeholders.** They were "Soon" entries with
  no feature behind them, only hidden by their flags. Their routes now fall back to `/projects` like
  any unknown URL, and the unused `ComingSoon` page and its strings are deleted.

### Added (Story approval — `feature/discovery-story-approval`)

- **The story detail can now approve, reject or send a story back to draft.** Every story used to stay
  in "Borrador" because nothing changed its status.
  - The header shows the decisions that apply to the current status: a draft offers **Aprobar** and
    **Rechazar**; an approved or rejected story offers the other decision and **Volver a borrador**.
    Merged or exported stories offer none.
  - Each button calls `PATCH /api/projects/{projectId}/stories/{storyId}/status`, updates the status
    badge and hint in place, and keeps any unsaved edits in the form.
  - The buttons only render for members with the new `STORY_APPROVE` permission (org owners and
    admins always see them).
- **The role editor lists `STORY_APPROVE` and the missing `STORY_DELETE`** under "Historias de
  usuario", so a project role (e.g. the Product Owner's) can grant them.
- **New error message** for `INVALID_STORY_STATUS` in Spanish and English.
- The button logic lives in the pure helper `reviewTargets` (`story-review.helpers.ts`). It has unit
  tests, as does the new `changeStoryStatus` API call.

### Fixed (Session history stats and duration — `bugfix/discovery-history-stats-contract`)

- **The session history now shows its stats columns and the duration of live sessions.** The session
  model expected `storiesGeneratedCount`, `storiesAcceptedCount`, `pendingSuggestionsCount` and
  `questionsCount`, but the API sends `storiesGenerated`, `storiesAccepted`, `suggestionsPending` and
  `questionsAsked`. As a result:
  - the Historias / Aceptadas / Pendientes / Preguntas columns never appeared;
  - the session separator in Captura never showed its story count.

  The duration cell only read `audioDurationMs`, which live sessions never set, so every live session
  showed "—".
- The model now uses the API names and adds `durationSeconds`. The duration cell prefers it and still
  falls back to `audioDurationMs` for older deployments. The logic lives in the new pure helpers
  `sessionDuration` and `hasSessionStats` (`history.helpers.ts`), which have unit tests.

### Added

- **MVP feature flags** (`feature/mvp-feature-flags`): a typed `features` map in both environment
  files (`FeatureKey` union + `FeatureFlags.isEnabled()`), all **off** by default, so the deployed
  product shows only the MVP. A `featureGuard()` `canMatch` makes a disabled route behave like an
  unknown URL (falls through to `/projects`), and the sidebar, command palette, buttons and cards
  drop what it hides: `billing` (billing pages, checkout returns, Upgrade CTA), `usage`,
  `integrations` (Jira pages + OAuth callback, job banner, import/push actions), `members` (org +
  project members, invitation landing, palette action/hits, ownership transfer), `customRoles`
  (project roles), and the `notifications` / `tokens` account placeholders. The sidebar also hides
  a **Settings** entry with no reachable sub-page. Flipping a flag restores the feature with no
  other change; see `docs/FEATURE-FLAGS.md` (incl. the backend's FREE-plan limits).
- **Discovery — virtual-meeting audio capture** (`feature/system-audio-capture`): the analyst can now
  record a Zoom / Google Meet / Teams call, not only a face-to-face meeting. A compact **audio-source
  picker** next to the record button chooses **In person (microphone)** or **Virtual meeting (microphone +
  meeting audio)**, remembered per user in localStorage. The virtual source opens the browser's
  screen-share picker straight from the record click (`getDisplayMedia` with tab/window/system audio, voice
  processing off and ReqsAI's own tab hidden), drops the unused video track and mixes the shared audio with
  the mic in one mono Web Audio mixer — the backend keeps receiving the same 16 kHz Int16 PCM on `/ws/stt`,
  and the level meter shows the mix. Sharing without ticking "Share tab audio" warns and lets the user
  retry; a dismissed picker stays idle silently; "Stop sharing" mid-session keeps recording the mic with a
  notice and a **Share again** action in the session bar; pausing keeps the shared tab, so resuming never
  re-opens the picker. The virtual option is disabled (with the reason) outside desktop Chrome/Edge, and a
  hint recommends headphones to avoid a duplicated transcript (`discovery.source.*` plus new
  `discovery.rec.*` / `discovery.bar.*` keys, en/es).
- **Discovery — live session presence** (`feature/discovery-presence`): the discovery chat now shows who
  else is viewing the **live** session — an overlapping avatar stack with a live pulse, a "+N" overflow
  bubble and a viewer count, in both the page header and the live session bar. It is fed by a new
  `PRESENCE_STATE` event on the existing per-session WebSocket topic (no extra subscription), scoped to the
  live session only, and reuses the shared avatar (image with monogram fallback). New joiners animate in and
  names show as tooltips (`discovery.presence.*`, en/es).
- **Backlog — multi-select, bulk actions and delete** (`feature/integrations-jira`): the stories
  backlog table gains a **per-page multi-select** (a checkbox per row plus a select-all/indeterminate
  header checkbox); the selection is scoped to the visible server-side page and cleared on any
  page/filter/sort change. Selecting rows reveals a **contextual action bar** with the selected count, a
  clear button, **Push to Jira (n)** (reuses the async push-all job flow, now with an optional
  `storyIds` body so only the selection is pushed) and **Delete (n)** (confirm → `batch-delete` → toast
  + reload). A **row-level trash action** deletes a single story (confirm → `DELETE` → toast + reload),
  and the **story detail** page gets a matching **Delete** button that returns to the backlog on
  success. New `discovery-api` methods `deleteStory` / `batchDeleteStories`, the extended
  `pushAllStories({ storyIds })`, and new `stories.*` i18n keys (EN + ES).
- **Integrations — non-blocking Jira import / push-all** (`feature/integrations-jira`): the backlog's
  **Import from Jira** and **Push all to Jira** now start a **background job** (the endpoints answer
  `202` with an `IntegrationJobResponse`) instead of blocking the page: the modal/button releases
  immediately with a "started" toast, and a slim **global progress banner** under the top bar shows the
  running job on ANY page of the project — label, `processed/total` counter and a thin progress bar
  (indeterminate sweep while the total is unknown). A new signal-based `IntegrationJobsStore` follows the
  current project: it **recovers in-flight jobs after a reload** (`GET jobs?active=true`), streams
  progress from the `projects/{id}/integration-jobs` STOMP topic, and **falls back to ~5s polling** of
  `GET jobs/{jobId}` while the socket is down. On completion the banner toasts the succeeded/failed
  summary (or the failure `message`, localized via the `errors.*` table) and the stories list refreshes
  itself; the action buttons stay disabled while a job of their type runs, and a conflicting start
  surfaces the new `errors.INTEGRATION_JOB_ALREADY_RUNNING` message (EN + ES).
- **Integrations — Jira** (`feature/integrations-jira`): a real Organization **Integrations** page
  (replacing the placeholder) to connect a Jira site (site URL / email / API token — the token is only
  ever sent to the backend, never stored client-side), with **Test connection** and a confirm-guarded
  **Disconnect**. A per-project **Integrations** settings sub-page maps the project to a Jira project +
  issue type (connection → projects → issue-types cascading selects, save/clear the target). Adds a
  **Push to Jira** action on the story detail page (opens the created issue) and a **Push all to Jira**
  action on the backlog list (toasts pushed/failed counts), plus the `IntegrationsApiService`, DTOs, and
  the new `errors.*` codes (`INTEGRATION_*`, `JIRA_*`) so `messageForError` localizes backend failures.
- **Integrations — Connect with Atlassian (OAuth 2.0)** (`feature/integrations-jira`): a primary
  **Connect with Atlassian** button on the Organization Integrations page that full-page-redirects to the
  Atlassian consent screen and returns to a new chrome-less `settings/integrations/jira/callback` route
  (`JiraOAuthCallback`) which exchanges the authorization `code` for a saved connection — rendering a
  **site picker** when the account has multiple Atlassian sites, and falling back to sign-in on a lost
  session. The button disables with an explanatory tooltip when the server reports
  `JIRA_OAUTH_NOT_CONFIGURED` (never hard-erroring the page). The existing **API-token** form is kept as a
  collapsible fallback, improved with a **"Create your API token"** link and per-field tooltips; the
  connected-state card now labels the method (**OAuth** vs **API token**) and shows the email only when
  present. Adds `credentialType`/nullable `email` to `IntegrationConnectionResponse`, the OAuth DTOs +
  `getJiraAuthorizeUrl`/`completeJiraOAuth` service methods, and the new `errors.*` codes
  (`JIRA_OAUTH_NOT_CONFIGURED`, `JIRA_OAUTH_STATE_INVALID`, `JIRA_OAUTH_EXCHANGE_FAILED`). No OAuth token is
  ever held client-side.
- **Integrations — Jira "How it works" panel** (`feature/integrations-jira`): the Organization
  Integrations page is now a responsive two-column layout (connect card + a new info panel with numbered
  steps, a "what gets synced" note and a "Learn more" link), and the "Create your API token" link now
  points at the correct `id.atlassian.com/manage-profile/security/api-tokens` page.
- **Billing — subscription, usage and plan management UI** (`feature/billing-ui`): consumes the backend
  Billing API (subscriptions, token quota, Stripe payments). A new `BillingApiService` +
  `BillingStore` signal store, response/request models, and a display plan catalog (limits + pricing)
  kept in sync with the backend `PlanCatalog`. Settings → **Billing** page shows the current plan with
  status/renewal, a Free/Pro/Enterprise plan grid with upgrade, and cancel/reactivate — immediate
  activation with the fake gateway in dev, or a redirect to Stripe hosted checkout in production.
  Settings → **Usage** page shows AI token consumption vs. the plan allowance for the current period
  (amber/red progress bar). New checkout return landings (`/billing/success`, `/billing/cancel`) handle
  the Stripe redirect. Previously "soon" Billing/Usage nav items are now enabled; adds billing/usage
  i18n and billing error-code messages (en + es). Plan prices (`bugfix/billing-prices`) were later
  adjusted to match the marketing landing page (Pro $49/mo, Enterprise $149/mo).
- **Discovery — "Captura" chat & live suggestion review** (`feature/discovery-session-control`): rebuilt
  Discovery as a GPT/Claude-style chat (renamed **Captura** in Spanish) — Play implicitly starts a session,
  the rolling transcript renders as a chronological, speaker-tagged timeline with hover-reveal timestamps
  (absolute meeting time on segments, relative "hace X" on decisions), a History view with infinite scroll,
  and a per-session meeting-language selector broadcast to viewers. Pending AI suggestions surface in a
  floating **decision queue** (Tinder-style drag between cards, stacked-card deck, corner counter, minimize)
  with per-type **edit-before-accept** (NEW_STORY / UPDATE_STORY / EDGE_CASE / CLARIFYING_QUESTION) and
  structured Given/When/Then acceptance criteria. A collapsible **side panel** exposes the project's
  stories / info / glossary / constraints, with jump-from-chat-to-story and a flash highlight.
- **Discovery — backlog, glossary & constraints management** (`feature/discovery-session-control`): new nav
  and **server-side paginated, searchable, filterable tables** (Members-style) for Historias, Glosario and
  Restricciones, with manual create surfacing backend duplicate detection (similarity % for stories), a
  dedicated story **create** and **detail/edit** page (acceptance-criteria editor via the criteria API),
  and mobile polish — icon-only header with abbreviated language, internally-scrolling tables (horizontal
  scroll + sticky header) and a side panel closed by default on mobile.
- **Workspace — project access control UI** (`feature/project-admin-ui`): split project settings into a
  **Roles** page and a dedicated **create/edit role** page whose permission editor is a searchable,
  collapsible matrix (groups collapsed by default with expand-all/collapse-all, tri-state select-all per
  group, and an inline description under every permission and group so users know what each grants). The
  project **Members** page merges "assign existing" and "invite new" into one combobox form — pick an
  active org member (with avatar) or type an unknown email to invite them as new — dispatching to the
  assign and batch-invite endpoints. Adds a project **danger zone** (archive / restore / delete with
  type-to-confirm) and the models/API for project invitations and archive/restore/delete.
- **UI — select dropdown & alignment fixes** (`feature/project-admin-ui`): the shared `app-select`
  dropdown now matches its trigger width, plus roles-table name alignment, permission-group count
  alignment, org-members search icon, a self-invite guard, and inline-entity vertical centering.
- **UI — Vercel/Geist redesign & design system** (`feature/ui-redesign`): dark-first navy theme with a
  single red accent, reduced global radius (`--radius: 0.375rem`), circular logos across the app,
  avatar monogram fallback, an interactive animated backdrop (cursor-following red light + idle drift),
  a faint brand-tinted dot grid, reduced-motion-safe route view transitions and micro-interactions, and
  shared building blocks: `app-modal`, toast notifications, skeleton loaders, `chip-input`,
  `inline-entity` (small logo + name inline) and a shared chrome-less `create-page-header`.
- **UI — global command palette (⌘K)** (`feature/ui-redesign`): fuzzy search with grouped results and
  recents, extracted into a reusable `CommandRegistry`, wired to the backend global search
  (`GET /api/search`) surfacing project, organization, member, glossary-term and document hits.
- **Workspace — contextual app shell** (`feature/ui-redesign`): sidebar + top bar with contextual
  sub-navigations (org settings / project settings / account), a split organization switcher and a
  project switcher showing real logos, a dynamic clickable breadcrumb, an OS-aware ⌘K/Ctrl-K shortcut,
  and nested `settings/*` · `account/*` · `projects/:id/settings/*` routes.
- **Workspace — members management** (`feature/ui-redesign`): always-visible invite card with batch
  invite, Active/Pending/Inactive tabs, member avatars, resend-invitation, deactivate/reactivate and
  inline role change. Regular members get a read-only roster (role-gated), the organization owner is
  shown to everyone, and destructive actions use confirmation modals (deactivate/reactivate;
  type-to-confirm remove) with the member's logo inline.
- **Workspace — organization & project settings** (`feature/ui-redesign`): per-field save cards backed
  by PATCH (Save disabled until the field changes), a danger zone (transfer / delete / leave) rendered
  as modals — searchable transfer picker with avatars and a double type-to-confirm delete — plus chip
  inputs and logo upload.
- **Workspace — projects dashboard** (`feature/ui-redesign`): grid/list view toggle, a dedicated
  chrome-less new-project page, richer project cards (architecture + full tech stack) and a full-height
  empty state.
- **Account settings** (`feature/ui-redesign`): profile, password and appearance, styled to match
  organization settings.
- **Invitations** (`feature/ui-redesign`): invitation API client + models and a chrome-less
  accept-invitation page (`/invitations/accept`) with sign-in redirect and sign-up email prefill.
- **UI — Lucide icon library** (`feature/ui-icon-library`): replaced hand-pasted inline SVG icon
  paths with [`@ng-icons/lucide`](https://github.com/ng-icons/ng-icons), wrapped in a vendored
  `HlmIcon` (`shared/ui/icon`, Spartan-style, `cn`-based, `currentColor`). `NavIcon` becomes a thin
  semantic wrapper (`projects → lucideFolder`, …) so the shells are untouched; icons are registered
  per component with `provideIcons(...)` and are tree-shaken. Migrated: nav-icon, theme-toggle,
  user-menu, org-switcher, project-shell, sessions, projects, organizations, create-organization,
  members, terms. The recorder's filled record/stop/play controls and `hlm-spinner` are kept as
  bespoke SVG (Lucide equivalents are outline-only). See
  [ADR-0014](docs/ADR/0014-icon-library-ng-icons-lucide.md).
- **IAM — HttpOnly cookie auth** (`feature/iam-cookie-auth`): `AuthService` stores the access
  token in a memory signal only; the refresh token is an `HttpOnly` cookie set by the server.
  `withCredentials: true` on all auth requests. No `localStorage` usage anywhere in the auth flow.
  Supersedes the initial localStorage design (see ADR-0012).
- **IAM — silent refresh** (`feature/iam-cookie-auth`): `SilentRefreshService` registered as
  `APP_INITIALIZER`; on every page load it calls `POST /api/authentication/refresh` — if the
  HttpOnly cookie is present the browser sends it automatically. A 401 response redirects to
  `/auth/sign-in`; success restores the session without user interaction.
- **IAM — onboarding routing via organizationId** (`feature/iam-cookie-auth`): sign-in and refresh
  responses include `organizationId` (nullable). If `null`, the auth guard routes to
  `/onboarding/create-org`; if set, to `/dashboard`.
- **IAM — sign-up + verify-email pages** (`feature/iam-signup-flow`): registration form posting to
  `POST /api/authentication/sign-up`; verify-email page reading the `?token=` query param and
  calling `POST /api/authentication/verify-email`.
- **Core infrastructure** (`feature/core-infrastructure`): `AuthStore` (signals, no NgRx),
  `AuthInterceptor` (injects `Authorization: Bearer`), error interceptor (handles 401 with silent
  refresh + retry), auth and onboarding route guards, realtime WebSocket/STOMP service, tenant
  context service.
- **ADR-0012 updated**: documents the cookie-based auth contract, full endpoint map, email
  verification flow, `organizationId` routing, and header-based API versioning (`Api-Version: 1`).
- **Project foundation**: Angular 22 application scaffolded with zoneless architecture,
  signals-first approach, and `ChangeDetectionStrategy.OnPush` as the team default.
- **Tailwind CSS v4** integration via `@tailwindcss/postcss`; custom OKLCh color theme
  (`theme-reqsai`) defined in `src/styles.css` for light and dark modes.
- **Spartan UI** (`@spartan-ng/brain`) as the headless UI component library.
- **Vitest 4** for unit testing via `@angular/build:unit-test` with Chromium/jsdom target.
- **Playwright** for end-to-end testing across Chromium, Firefox, and WebKit.
- **ESLint** (flat config) with `angular-eslint` and `typescript-eslint`; template accessibility
  rules enabled.
- **Prettier** with Angular HTML parser override.
- **Lefthook** git hooks: `pre-commit` (lint + format staged files), `commit-msg` (commitlint).
- **Commitlint** enforcing Conventional Commits (`@commitlint/config-conventional`).
- **Knip** for dead-code and unused-dependency detection.
- **Dev-server proxy** (`proxy.conf.json`) routing `/api` and `/ws` to `localhost:8080`.
- **`.github/` governance**: CODEOWNERS, CODE_OF_CONDUCT, CONTRIBUTING, SECURITY,
  PULL_REQUEST_TEMPLATE, Dependabot, issue templates, CI/CodeQL/Deploy workflows.
- **Architecture Decision Records** (ADRs 0001–0013) in `docs/adr/`.
- **Dependency security audit** (`bun audit --audit-level=critical`) via weekly GitHub Actions
  workflow; blocks on Critical CVEs, reports lower severities.
- **Docker** multi-stage `Dockerfile` (Bun build → nginx Alpine) and `compose.yaml`.
- **Workspace — permission-aware RBAC UX** (`feature/rbac-base-permission`): the frontend now mirrors the
  backend's per-project permissions end to end. A configurable **member base-permission** toggle
  (None/Read floor) on the org members page; route **guards** that redirect with a toast instead of a red
  error when the caller lacks a permission; and a `*appHasPermission` structural directive (single
  permission, an any-of list, or an org role) that hides nav items, create buttons and table action
  columns the caller can't use across sessions/stories/glossary/constraints and project settings. Member
  and role **management controls are gated by their specific project permission** (`MEMBER_INVITE`,
  `MEMBER_UPDATE_ROLE`, `MEMBER_REMOVE`, `ROLE_CREATE`/`ROLE_UPDATE`/`ROLE_DELETE`) with owner/admin
  bypass, and the members list shows each member's role inline (name embedded by the API) without needing
  `ROLE_READ`.
- A weekly `branch-cleanup.yml` (Mondays 04:00 UTC, or by hand with a dry run) deletes branches merged 7+ days ago and unmerged branches with no commits for 30+ days; it never touches `main`, `develop`, `release/*`, `hotfix/*`, branches with an open pull request or pull requests labelled `do-not-delete`, and `BRANCH_CLEANUP_ENABLED=false` turns it off.

### Changed

- **CI — deploy through reqsai-infra** (`ci/deploy-via-infra`): `deploy.yml` no longer syncs to S3 and
  invalidates CloudFront; that stack no longer exists, so the old workflow would fail on the next push to
  `main`. A push to `main` now asks `Kntro-Soft/reqsai-infra` to run its `deploy-mvp.yml` workflow with
  `web_ref` set to the pushed commit; that workflow builds the linux/arm64 nginx image and deploys it to the
  single-EC2 MVP host over SSM, and rebuilds reqsai-api from its `main`. Needs the repository secret
  `INFRA_DEPLOY_TOKEN` (fine-grained PAT with Actions read and write on `reqsai-infra` only); without it the
  job logs a notice and succeeds, so `main` never goes red. Manual runs only dispatch from `main`.
- **UX — MVP usability polish** (`feature/mvp-ux-polish`): a refinement pass on the MVP surfaces driven by
  a heuristic evaluation with 6 users (Nielsen, impeccable critique: live session 20 → 26/40, stories
  20 → 24/40), keeping the brand, behaviour and copy.
  - *Live session*: the AI suggestion queue docks to the feed column as a framed **review tray** ("AI
    suggestions to review", counter with prev/next, minimize) instead of floating over the session bar,
    header actions and side panel; from `sm` it stops short of the feed bottom so the latest lines stay
    visible. ←/→ browse it, Esc minimizes it, focus returns to it after a decision, and focusing a feed
    control it covers minimizes it (WCAG 2.4.11). A status line at the live edge says what the AI is doing — listening
    (with the last suggestion's age), paused, **processing the final stories after Stop**, or failed with
    the backend reason. The transcript recedes into neutral bubbles with visible speaker/time
    ("Participante n" in Spanish); human decisions become compact "accepted/resolved by the analyst"
    rows; accepting confirms that the story landed in the backlog as a draft.
  - *AI vs human provenance*: new `ai` / `verified` / `pending` tokens. Everything the AI proposed reads
    violet (suggestion cards, generated stories, "IA" origin chip); human-validated content reads emerald;
    drafts awaiting review read amber. Priority gets its own glyph scale (critical red, high orange,
    medium/low neutral), so red is no longer brand, AI, danger and priority at once.
  - *Readable stories*: `hlmInput` textareas grow with their content (they were clipped at a fixed
    height); stories read as their sentence and criteria as **Gherkin** steps with a keyword gutter in the
    suggestion card, side panel, story detail and create page. The story detail leads with the title,
    review status (with what it means) and origin, links an AI story to its capture session, and flags
    unsaved story and criterion edits.
  - *Backlog order*: sortable headers with a direction arrow and `aria-sort`, a visible "sorted by"
    caption, priority re-ordered by meaning on the page (the API sorts the enum alphabetically), origin
    and status chips (draft as an amber dashed outline), a page-scrolling chip-row layout below `sm`,
    unambiguous dates, an empty state with next steps and retry on load errors. Story forms flag empty
    required fields inline.
  - *Audio source*: the picker is a labelled segmented control (In person / Virtual meeting) next to a
    record button with a record dot and label; the virtual-meeting guidance is a calm two-step note
    (share the meeting tab with its audio; wear headphones) and the missing-audio notice offers "Share
    again" in place.
  - *Project forms*: only the name is required and both forms say so; the optional technical profile is
    one group (business context + tech stack, example placeholders, Enter-to-add hint). Settings go from
    eight one-field cards to General and Technical profile, and the logo card is titled for the project.
  - *Accessibility*: the brand red fill is `#dc2626` so white labels pass AA (4.83:1), red text in dark
    uses a lighter step, muted text and the default focus outline meet AA, filter inputs show focus,
    story titles are keyboard links, panel tabs/sort chips expose their state, the mobile session-bar
    status stays announced, and new suggestions are announced politely. All measured chips are ≥ 4.5:1
    in both themes.
  - Report screenshots (light, 1440×900, Spanish demo data) in `docs/screenshots/mvp/`. New
    `discovery.ai.*`, `discovery.queue.*`, `discovery.suggestion.*`, `stories.statusHint.*`,
    `stories.origin.*`, `storyForm.*`, `projectCreate.*`, `projectSettings.*` and `common.optional/required`
    keys (EN + ES); `discovery.source.hint` is replaced by `hintShare` / `hintHeadphones`.
- **Core — centralized backend error handling** (`feature/frontend-error-handling`): a shared
  `messageForError` helper resolves backend errors by their machine-readable `code` against a single
  top-level `errors.<CODE>` i18n block (network / per-status / generic fallback chain). Extended from the
  workspace and IAM account/invitation pages to the discovery/Captura pages (chat session & decision
  errors, story create/edit and acceptance-criteria errors, glossary and constraint create/update/delete)
  and the IAM auth pages (sign-in, sign-up, verify-email, reset-password, change-password) — the generic
  fallback branch now routes through `messageForError`, while genuinely auth-specific copy is kept where
  it reads better (invalid credentials, unverified account, invalid/expired links, wrong current password)
  and the story duplicate-similarity **percentage** UX is preserved. Removed the per-feature error strings
  this supersedes, keeping strict EN/ES key parity.
- **UI — Vercel/Geist visual overhaul of existing pages** (`feature/ui-redesign`): redesigned the
  organization members list into a compact table with a styled role select, organization settings into
  per-field cards, the terms & privacy gate into a full-page scroll-to-accept flow, and
  unified/centered the headers of the create-organization and new-project pages. i18n kept at strict
  EN/ES key parity (CI gate); removed `transloco-keys-manager` and silenced startup
  "Missing translation" warnings.

### Fixed

- **i18n — Spanish mojibake** (`bugfix/es-json-mojibake`): repaired 390 corrupted accented strings in
  `public/i18n/es.json` (e.g. "ElicitaciÃ³n con IA" → "Elicitación con IA") that resulted from a UTF-8
  payload being re-decoded as CP1252 during a rebase resolution. Reversed the double-encoding on the
  affected values only; `en.json` was unaffected and locale key parity is preserved.
- **i18n — English encoding errors and Spanish typos** (`bugfix/i18n-typos-and-encoding`): fixed UTF-8 double-encoding issues (such as `â€¦` -> `…` and `â€”` -> `—`) in `en.json` and corrected multiple translation typos/inconsistencies (e.g., `"Resuelto"` -> `"Resolver"`, `"API token"` -> `"token de API"`) in `es.json` while maintaining complete translation key parity.
- **Workspace — RBAC bootstrap & 403 handling** (`feature/rbac-base-permission`): background/eager loads
  (the integration-jobs banner, the overview's project-name fetch) no longer raise the global "no access"
  toast on an expected 403, and the banner stays dormant without `INTEGRATION_READ` (no console 403 on
  every project page); the project members roster loads for a member holding only `MEMBER_READ`; the
  project settings index lands on the first sub-page the caller can reach; and integrations/billing/usage
  are hidden and route-guarded by role/permission.
- **Workspace — permission race & guard fixes** (`feature/rbac-base-permission`): concurrent callers now
  await a single shared authorization fetch (a cold reload no longer races to an empty permission set and
  wrongly denies), the `canMatch` guards recover the project id from the navigation URL (reloading the
  members page no longer bounces to the dashboard), and the members page loads authorization before
  deciding whether to fetch the roles list (so an owner/admin's inline role editor is populated on reload).
- **i18n — bootstrap translations & cache** (`feature/rbac-base-permission`): the active language is
  preloaded before the first route renders (no more "missing translation" for `authz.noAccess` during a
  bootstrap deny), and the translation request is cache-busted per app load so a rebuild or deploy never
  serves a stale `{lang}.json` (which rendered raw keys for newly added translations).

---

## [0.0.1] — 2026-06-16

_Initial project scaffolding (`feature/project-foundation` branch)._
