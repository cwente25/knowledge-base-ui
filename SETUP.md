# Connecting to Your Knowledge Base

The UI currently points to `~/.knowledge-base` but your actual knowledge base might be elsewhere.

## Finding Your Knowledge Base Location

Since the MCP server can access your knowledge base, it's stored somewhere on your system. You need to find where.

### Option 1: Check your MCP config

1. Open your Claude Desktop config file:
   - Windows: `%APPDATA%\Claude\claude_desktop_config.json`
   - Mac: `~/Library/Application Support/Claude/claude_desktop_config.json`

2. Look for the knowledge-base server configuration. It will have a path like:
```json
{
  "mcpServers": {
    "knowledge-base": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-knowledge-base", "C:\\path\\to\\your\\knowledge-base"]
    }
  }
}
```

3. Copy that path.

### Option 2: Search your system

Search your computer for folders containing files like:
- `personal-constitution.md`
- `dan-go-core-circuit.md`
- `relationship-constitution.md`

## Update server.js

Once you find the path, edit `server.js` line 13:

**Current:**
```javascript
const KNOWLEDGE_BASE_DIR = path.join(process.env.HOME, '.knowledge-base');
```

**Change to** (Windows example):
```javascript
const KNOWLEDGE_BASE_DIR = 'C:\\Users\\WenteCarter\\Documents\\my-knowledge-base';
```

Or (if using forward slashes):
```javascript
const KNOWLEDGE_BASE_DIR = 'C:/Users/WenteCarter/Documents/my-knowledge-base';
```

## Restart the Server

After changing the path:
```bash
# Stop the server (Ctrl+C)
npm start
```

Then refresh your browser at `http://localhost:3000`

You should now see all your notes!

## Troubleshooting

**Still no notes?**
- Check the browser console (F12) for errors
- Verify the path is correct (no typos)
- Make sure there are `.md` files in category folders
- Check folder permissions (the server needs read/write access)
