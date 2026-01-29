# DMM - Checklist & Note Taker

A super simple, locally-hosted checklist and note-taking app that imports markdown files and tracks your progress.

## Features

- Import `.md` files to generate interactive checklists
- **Dual account support**: Track main and alt account separately side-by-side
- Track progress with checkboxes for items and sub-items
- Support for images in markdown
- Automatic progress tracking for both accounts
- Smart merge: updates preserve your checked items when re-importing
- All data stored locally in JSON format
- No authentication, no cloud - purely local
- Automatic detection: Files with "alt" in the name load as alt account

## Tech Stack

- **Backend**: Bun runtime with native HTTP server
- **Frontend**: Vite + React + TypeScript
- **Styling**: Custom minimal CSS
- **Testing**: Bun test (TDD approach)

## Installation

```bash
# Install dependencies
bun install
```

## Quick Start

1. **Edit your markdown files** in `data/main.md` and `data/alt.md`
2. **Start the app**: `bun run dev`
3. **Open browser**: http://localhost:5173
4. **Start checking off tasks!**

When you update your `.md` files, just click the "Reload" button in the app.

## Usage

### 1. Start the servers

```bash
# Start both backend and frontend in dev mode
bun run dev

# Or start them separately:
bun run dev:server  # Backend on http://localhost:7373
bun run dev:client  # Frontend on http://localhost:5173
```

### 2. Set up your markdown files

The app automatically loads from these files on startup:
- **Main Account**: `data/main.md`
- **Alt Account**: `data/alt.md` (optional)

Place your checklist markdown files in the `data/` directory with these exact names.

### 3. Use the app

Open http://localhost:5173 in your browser.

**On startup**: The app automatically loads from `data/main.md` and `data/alt.md`

**When you update your .md files**:
- Just click the "🔄 Reload" button at the top
- The app will re-import both files and merge with your saved progress
- New items are added (unchecked)
- Existing items preserve their checked status
- Shows you a summary of changes

### 4. Track your progress

Check off items and sub-items as you complete them. Your progress is automatically saved for each account separately.

When you have both accounts loaded, they display side-by-side for easy coordination.

**Filter completed tasks**: Toggle "Hide completed tasks" to focus only on what's left to do. Completed items and sub-items are hidden from both accounts.

### 5. Manual upload (optional)

You can also manually upload `.md` files using the file picker:
- Files with "alt" in the name load as alt account
- Other files load as main account

## File Structure

```
dmm/
├── data/
│   ├── main.md              # Your main account checklist (required)
│   ├── alt.md               # Your alt account checklist (optional)
│   ├── main-checklist.json  # Auto-generated progress file
│   └── alt-checklist.json   # Auto-generated progress file
├── server/                  # Backend
└── client/                  # Frontend
```

**Important**:
- Edit `data/main.md` and `data/alt.md` to update your checklists
- Don't edit the `.json` files manually - they're auto-generated
- Sample files are created on first run

## Markdown Format

```markdown
# Section Title

- Main item 1
  - Sub-item 1.1
  - Sub-item 1.2
- Main item 2

![Image description](./path/to/image.png)

# Another Section

- Another item
  - Sub-item
```

**Rules**:
- Use `#` for section headings
- Use `-` for main items
- Indent with 2 spaces for sub-items
- Images: `![alt](./relative/path.png)`

## Project Structure

```
dmm/
├── server/          # Backend API
│   ├── src/
│   │   ├── index.ts        # Server entry
│   │   ├── api/            # Routes and handlers
│   │   └── services/       # Business logic
│   └── tests/       # TDD tests
├── client/          # Frontend React app
│   └── src/
│       ├── components/     # React components
│       ├── hooks/          # Custom hooks
│       ├── services/       # API client
│       └── styles/         # CSS
├── shared/          # Shared TypeScript types
└── data/            # Runtime data (gitignored)
    └── checklist.json  # Your progress
```

## Testing

```bash
# Run all backend tests
bun test

# Watch mode
bun run test:watch
```

## API Endpoints

All endpoints support `?type=main` or `?type=alt` query parameter (defaults to `main`):

- `GET /api/checklist?type=main` - Get current state
- `PATCH /api/checklist/items/:id?type=main` - Toggle item
- `PATCH /api/checklist/items/:id/subitems/:sid?type=main` - Toggle sub-item
- `POST /api/checklist/import` - Import markdown file (auto-detects type from filename)
- `GET /api/checklist/progress?type=main` - Get progress stats
- `GET /api/images/:filename` - Serve images

## Data Storage

Your checklist states are saved separately:
- Main account: `data/main-checklist.json`
- Alt account: `data/alt-checklist.json`

Each file contains:
- All items and sub-items for that account
- Checked/unchecked status
- Import metadata
- Text hashes for merge matching

Both accounts maintain completely independent state.

## How Merging Works

When you re-import a markdown file:

1. The app parses the new markdown
2. Compares with existing state using text hashing
3. Matches items by normalized text content
4. Preserves checked status for matched items
5. Adds new items as unchecked
6. Removes items not in the new file

This means you can update your markdown file (add/remove/reorder items) without losing your progress.

## Development

```bash
# Install dependencies
bun install

# Run tests (TDD)
bun test

# Start dev servers
bun run dev

# Build for production
bun run build

# Start production server
bun start
```

## License

MIT
