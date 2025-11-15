# Knowledge Base UI

A clean web interface for browsing and editing your markdown-based knowledge base.

## Features

- 📂 **Category Navigation** - Browse your organized categories
- 📝 **Note Editor** - Edit notes with markdown support
- 🔍 **Search** - Search across all notes and tags
- ➕ **Create Notes** - Add new notes to any category
- 🏷️ **Tag Management** - Organize notes with tags
- 💾 **Auto-save** - Manual save with dirty state tracking

## Setup

### Prerequisites

- Node.js (v14 or higher)
- Your knowledge base directory at `~/.knowledge-base`

### Installation

1. Navigate to the project directory:
```bash
cd knowledge-base-ui
```

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm start
```

4. Open your browser to:
```
http://localhost:3000
```

## Usage

### Navigating Categories

- Click on any category in the left sidebar to view its notes
- Click "All Notes" to see all notes across categories
- Note counts are displayed next to each category

### Editing Notes

1. Click on a note in the middle panel to open it
2. Edit the title, tags, or content
3. Click "Save" to persist changes
4. Unsaved changes are tracked (you'll be warned before navigating away)

### Creating Notes

1. Click the "+ New" button
2. Enter a title
3. Select a category
4. Optionally add comma-separated tags
5. Click "Create"

### Searching

- Use the search box at the top of the sidebar
- Searches across note titles and tags
- Results update as you type

### Deleting Notes

1. Open the note you want to delete
2. Click the "Delete" button
3. Confirm the deletion

## File Structure

```
knowledge-base-ui/
├── server.js          # Express API server
├── public/
│   ├── index.html     # Main UI
│   └── app.js         # Frontend JavaScript
├── package.json
└── README.md
```

## API Endpoints

The server exposes a REST API:

- `GET /api/categories` - List all categories
- `GET /api/notes?category_path=X` - List notes in a category
- `GET /api/note?category_path=X&title=Y` - Get a specific note
- `POST /api/note` - Create a new note
- `PUT /api/note` - Update an existing note
- `DELETE /api/note?category_path=X&title=Y` - Delete a note
- `POST /api/search` - Search notes

## Configuration

The knowledge base directory is configured in `server.js`:

```javascript
const KNOWLEDGE_BASE_DIR = path.join(process.env.HOME, '.knowledge-base');
```

Change this if your knowledge base is in a different location.

## Next Steps

### For Local Development

This setup works great for local use. The server runs on `localhost:3000`.

### For Mobile Access

To access from your phone, you have a few options:

1. **Same Network** - Access via your computer's IP (e.g., `http://192.168.1.100:3000`)
   - Update server.js to listen on `0.0.0.0` instead of default
   
2. **Tailscale** - Use Tailscale for secure remote access
   - Install Tailscale on both devices
   - Access via your Tailscale IP
   
3. **Cloud Hosting** - Deploy to Railway, Fly.io, or similar
   - Requires containerization (Docker)
   - Need to add authentication for security

### Future Enhancements

- [ ] Markdown preview mode
- [ ] Rich text editor option
- [ ] Dark mode
- [ ] Keyboard shortcuts
- [ ] Note templates
- [ ] Export/import functionality
- [ ] Mobile-responsive design improvements
- [ ] Authentication system
- [ ] Real-time sync across devices

## Troubleshooting

**Server won't start:**
- Check that port 3000 isn't already in use
- Verify Node.js is installed: `node --version`
- Check the knowledge base directory exists

**Notes not appearing:**
- Verify your knowledge base directory path is correct
- Check file permissions on the `.knowledge-base` directory
- Look for errors in the terminal where the server is running

**Can't save notes:**
- Check write permissions on the knowledge base directory
- Verify the category path exists
- Check the browser console for JavaScript errors

## License

ISC
