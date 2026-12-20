# أَسْمَار (Asmar)

> حيث يحلو السهر بين القصائد والأثر.
> *Where evenings linger among poems and traces.*

**Asmar** is an Arabic platform for classical Arabic poetry, designed to make discovering and reading poems a calm experience inspired by the atmosphere of a night gathering (*majlis*). It combines a browsable, searchable poetry archive with poet and poem pages, and a community where visitors can join, write their own poems, and manage a personal page called **«مجلسي»** (*My Majlis*).

The project was developed for a Human–Computer Interaction / user interface design course, with a focus on usability and adapting the experience to different users' needs.

## Live Links

- **Live application:** https://tubular-lolly-1c7cd5.netlify.app
- **Post-launch monitoring dashboard:** https://ar2si.github.io/Asmar-App/

## Key Features

- Browse poems by literary era and poetic genre.
- Search poems and poets, with a clear empty state when nothing matches.
- A profile page for each poet, with a short biography and their poems.
- A focused poem-reading page that keeps attention on the text.
- Join the Asmar community and create a personal «مجلسي» page.
- Write and share a new poem.
- An AI assistant that explains verses of poetry.
- Adaptive UX options, including a simplified view and high-contrast mode, with visible focus states and comfortable touch targets.
- A fully Arabic, right-to-left interface with a cream and olive visual identity and Arabic typefaces suited to poetry and UI text.

## Post-Launch Monitoring Dashboard

The project includes an interactive post-launch monitoring dashboard covering usage, engagement, and usability indicators: active users, auth-gate conversion, smart back navigation (*goBack*) usage, UX errors and recovery, and the project's usability-test results — task completion rate, average time-on-task, drop-off screens, and SUS score.

Open it here: https://ar2si.github.io/Asmar-App/

> Post-launch activity figures in the dashboard are realistic demo data for presentation and HCI evaluation purposes, while the usability-test indicators come from the project's own usability testing.

## Tech Stack

- React
- Vite
- Tailwind CSS

## Running Locally

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

## Project Structure

```text
src/
├── components/   # Shared UI components
├── context/      # Global application state
├── data/         # Platform content and poem data
├── hooks/        # Adaptive UX hooks
├── pages/        # Platform pages
└── services/     # AI poetry assistant service
docs/
└── index.html    # Post-launch monitoring dashboard (GitHub Pages)
```
