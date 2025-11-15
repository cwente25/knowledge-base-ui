const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const KNOWLEDGE_BASE_DIR = path.join(process.env.HOME, '.knowledge-base');

// Helper functions to interact with the file system
async function getCategoryPath(categoryPath) {
  return path.join(KNOWLEDGE_BASE_DIR, categoryPath);
}

async function listCategories(basePath = KNOWLEDGE_BASE_DIR, prefix = '') {
  const categories = [];
  
  try {
    const entries = await fs.readdir(basePath, { withFileTypes: true });
    
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const categoryPath = prefix ? `${prefix}/${entry.name}` : entry.name;
        const fullPath = path.join(basePath, entry.name);
        
        // Count notes in this directory
        const files = await fs.readdir(fullPath);
        const noteCount = files.filter(f => f.endsWith('.md')).length;
        
        categories.push({
          name: categoryPath,
          count: noteCount
        });
        
        // Recursively get subcategories
        const subCategories = await listCategories(fullPath, categoryPath);
        categories.push(...subCategories);
      }
    }
  } catch (error) {
    console.error('Error listing categories:', error);
  }
  
  return categories;
}

async function listNotesInCategory(categoryPath = '', recursive = true) {
  const notes = [];
  const basePath = categoryPath ? path.join(KNOWLEDGE_BASE_DIR, categoryPath) : KNOWLEDGE_BASE_DIR;
  
  async function scanDirectory(dirPath, category) {
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      
      for (const entry of entries) {
        if (entry.isFile() && entry.name.endsWith('.md')) {
          const filePath = path.join(dirPath, entry.name);
          const content = await fs.readFile(filePath, 'utf-8');
          const metadata = parseNoteMetadata(content);
          
          notes.push({
            title: metadata.title || entry.name.replace('.md', ''),
            category: category || 'root',
            tags: metadata.tags,
            path: filePath
          });
        } else if (entry.isDirectory() && recursive) {
          const subCategory = category ? `${category}/${entry.name}` : entry.name;
          await scanDirectory(path.join(dirPath, entry.name), subCategory);
        }
      }
    } catch (error) {
      console.error('Error scanning directory:', error);
    }
  }
  
  await scanDirectory(basePath, categoryPath);
  return notes;
}

function parseNoteMetadata(content) {
  const lines = content.split('\n');
  let title = '';
  let tags = [];
  
  for (const line of lines) {
    if (line.startsWith('# ')) {
      title = line.substring(2).trim();
    } else if (line.includes('**Tags:**')) {
      const tagsStr = line.split('**Tags:**')[1].trim();
      tags = tagsStr.split(',').map(t => t.trim()).filter(t => t);
    }
  }
  
  return { title, tags };
}

async function getNote(categoryPath, title) {
  const dirPath = path.join(KNOWLEDGE_BASE_DIR, categoryPath);
  const files = await fs.readdir(dirPath);
  
  // Find file that matches the title
  const matchingFile = files.find(f => {
    const nameWithoutExt = f.replace('.md', '');
    return nameWithoutExt === title || nameWithoutExt.includes(title);
  });
  
  if (!matchingFile) {
    throw new Error('Note not found');
  }
  
  const filePath = path.join(dirPath, matchingFile);
  const content = await fs.readFile(filePath, 'utf-8');
  
  return {
    title,
    categoryPath,
    content,
    filePath
  };
}

async function saveNote(categoryPath, title, content, tags) {
  const dirPath = path.join(KNOWLEDGE_BASE_DIR, categoryPath);
  await fs.mkdir(dirPath, { recursive: true });
  
  // Create filename from title
  const filename = title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.md';
  const filePath = path.join(dirPath, filename);
  
  // Format the note content
  const formattedContent = `# ${title}

**Category:** ${categoryPath}
**Tags:** ${tags}
**Date:** ${new Date().toISOString().split('T')[0]}

---

${content}`;
  
  await fs.writeFile(filePath, formattedContent, 'utf-8');
  
  return { success: true };
}

async function deleteNoteFile(categoryPath, title) {
  const note = await getNote(categoryPath, title);
  await fs.unlink(note.filePath);
  return { success: true };
}

// API Routes
app.get('/api/categories', async (req, res) => {
  try {
    const categories = await listCategories();
    res.json({ categories });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/notes', async (req, res) => {
  try {
    const { category_path, recursive } = req.query;
    const notes = await listNotesInCategory(
      category_path || '', 
      recursive !== 'false'
    );
    res.json({ notes });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/note', async (req, res) => {
  try {
    const { category_path, title } = req.query;
    if (!category_path || !title) {
      return res.status(400).json({ error: 'category_path and title are required' });
    }
    const note = await getNote(category_path, title);
    res.json(note);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/note', async (req, res) => {
  try {
    const { category_path, title, content, tags } = req.body;
    if (!category_path || !title) {
      return res.status(400).json({ error: 'category_path and title are required' });
    }
    const result = await saveNote(
      category_path, 
      title, 
      content || '', 
      tags || ''
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/note', async (req, res) => {
  try {
    const { category_path, title, content, tags } = req.body;
    if (!category_path || !title) {
      return res.status(400).json({ error: 'category_path and title are required' });
    }
    
    // Delete old file and create new one with updated content
    const result = await saveNote(
      category_path, 
      title, 
      content || '', 
      tags || ''
    );
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/note', async (req, res) => {
  try {
    const { category_path, title } = req.query;
    if (!category_path || !title) {
      return res.status(400).json({ error: 'category_path and title are required' });
    }
    const result = await deleteNoteFile(category_path, title);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/category', async (req, res) => {
  try {
    const { category_path } = req.body;
    if (!category_path) {
      return res.status(400).json({ error: 'category_path is required' });
    }
    
    const dirPath = path.join(KNOWLEDGE_BASE_DIR, category_path);
    await fs.mkdir(dirPath, { recursive: true });
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/search', async (req, res) => {
  try {
    const { query, category_path } = req.body;
    const notes = await listNotesInCategory(category_path || '', true);
    
    // Simple search filter
    const filtered = notes.filter(note => {
      const searchStr = query.toLowerCase();
      return note.title.toLowerCase().includes(searchStr) ||
             note.tags.some(tag => tag.toLowerCase().includes(searchStr));
    });
    
    res.json({ notes: filtered });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Knowledge Base UI server running on http://localhost:${PORT}`);
});
