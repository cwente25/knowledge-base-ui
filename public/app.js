const API_BASE = 'http://localhost:3000/api';

// State
let categories = [];
let notes = [];
let currentCategory = null;
let currentNote = null;
let isDirty = false;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadCategories();
    setupEventListeners();
});

// Event Listeners
function setupEventListeners() {
    document.getElementById('btnNewNote').addEventListener('click', showNewNoteModal);
    document.getElementById('btnCancelNew').addEventListener('click', hideNewNoteModal);
    document.getElementById('btnCreateNote').addEventListener('click', createNote);
    document.getElementById('btnSave').addEventListener('click', saveNote);
    document.getElementById('btnDelete').addEventListener('click', deleteNote);
    document.getElementById('searchBox').addEventListener('input', handleSearch);
    
    // Track changes
    document.getElementById('noteTitle').addEventListener('input', () => isDirty = true);
    document.getElementById('noteContent').addEventListener('input', () => isDirty = true);
    document.getElementById('noteTags').addEventListener('input', () => isDirty = true);
    
    // Close modal on background click
    document.getElementById('newNoteModal').addEventListener('click', (e) => {
        if (e.target.id === 'newNoteModal') {
            hideNewNoteModal();
        }
    });
}

// API Calls
async function apiCall(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'API request failed');
        }
        
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        showError(error.message);
        throw error;
    }
}

async function loadCategories() {
    const data = await apiCall('/categories');
    categories = data.categories;
    renderCategories();
    loadAllNotes();
}

async function loadNotes(categoryPath = null) {
    const query = categoryPath ? `?category_path=${encodeURIComponent(categoryPath)}` : '';
    const data = await apiCall(`/notes${query}`);
    notes = data.notes;
    renderNotes();
}

async function loadAllNotes() {
    const data = await apiCall('/notes');
    notes = data.notes;
    renderNotes();
}

async function loadNote(categoryPath, title) {
    const data = await apiCall(`/note?category_path=${encodeURIComponent(categoryPath)}&title=${encodeURIComponent(title)}`);
    displayNote(data);
}

async function saveNote() {
    if (!currentNote) return;
    
    const title = document.getElementById('noteTitle').value.trim();
    const content = document.getElementById('noteContent').value;
    const tags = document.getElementById('noteTags').value;
    
    if (!title) {
        showError('Title is required');
        return;
    }
    
    await apiCall('/note', {
        method: 'PUT',
        body: JSON.stringify({
            category_path: currentNote.categoryPath,
            title: currentNote.title,
            content,
            tags
        })
    });
    
    isDirty = false;
    currentNote.title = title;
    currentNote.content = content;
    
    loadNotes(currentCategory);
    showSuccess('Note saved successfully');
}

async function deleteNote() {
    if (!currentNote) return;
    
    if (!confirm(`Are you sure you want to delete "${currentNote.title}"?`)) {
        return;
    }
    
    await apiCall(`/note?category_path=${encodeURIComponent(currentNote.categoryPath)}&title=${encodeURIComponent(currentNote.title)}`, {
        method: 'DELETE'
    });
    
    currentNote = null;
    hideEditor();
    loadNotes(currentCategory);
    showSuccess('Note deleted successfully');
}

async function createNote() {
    const title = document.getElementById('newNoteTitle').value.trim();
    const category = document.getElementById('newNoteCategory').value;
    const tags = document.getElementById('newNoteTags').value;
    
    if (!title || !category) {
        showError('Title and category are required');
        return;
    }
    
    await apiCall('/note', {
        method: 'POST',
        body: JSON.stringify({
            category_path: category,
            title,
            content: '',
            tags
        })
    });
    
    hideNewNoteModal();
    currentCategory = category;
    loadNotes(category);
    showSuccess('Note created successfully');
}

async function handleSearch(e) {
    const query = e.target.value.trim();
    
    if (!query) {
        loadAllNotes();
        return;
    }
    
    const data = await apiCall('/search', {
        method: 'POST',
        body: JSON.stringify({ query })
    });
    
    notes = data.notes;
    renderNotes();
}

// Render Functions
function renderCategories() {
    const container = document.getElementById('categoriesList');
    
    if (categories.length === 0) {
        container.innerHTML = '<div class="empty-state-text">No categories found</div>';
        return;
    }
    
    container.innerHTML = `
        <div class="category ${currentCategory === null ? 'active' : ''}" data-category="">
            <span>📂 All Notes</span>
            <span class="category-count">${notes.length}</span>
        </div>
        ${categories.map(cat => `
            <div class="category ${currentCategory === cat.name ? 'active' : ''}" data-category="${cat.name}">
                <span>📁 ${cat.name}</span>
                <span class="category-count">${cat.count}</span>
            </div>
        `).join('')}
    `;
    
    // Add click handlers
    container.querySelectorAll('.category').forEach(el => {
        el.addEventListener('click', () => {
            const category = el.dataset.category;
            currentCategory = category || null;
            
            container.querySelectorAll('.category').forEach(c => c.classList.remove('active'));
            el.classList.add('active');
            
            if (category) {
                loadNotes(category);
            } else {
                loadAllNotes();
            }
            
            document.getElementById('notesListTitle').textContent = 
                category ? category.split('/').pop() : 'All Notes';
        });
    });
}

function renderNotes() {
    const container = document.getElementById('notesList');
    
    if (notes.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📝</div>
                <div class="empty-state-text">No notes found</div>
            </div>
        `;
        return;
    }
    
    container.innerHTML = notes.map(note => `
        <div class="note-item ${currentNote?.title === note.title ? 'active' : ''}" 
             data-category="${note.category}" 
             data-title="${note.title}">
            <div class="note-title">${note.title}</div>
            <div class="note-tags">
                ${note.tags.map(tag => `<span class="note-tag">${tag}</span>`).join('')}
            </div>
        </div>
    `).join('');
    
    // Add click handlers
    container.querySelectorAll('.note-item').forEach(el => {
        el.addEventListener('click', () => {
            if (isDirty && !confirm('You have unsaved changes. Continue?')) {
                return;
            }
            
            const category = el.dataset.category;
            const title = el.dataset.title;
            
            container.querySelectorAll('.note-item').forEach(n => n.classList.remove('active'));
            el.classList.add('active');
            
            loadNote(category, title);
        });
    });
}

function displayNote(note) {
    currentNote = note;
    isDirty = false;
    
    document.getElementById('editorEmpty').style.display = 'none';
    document.getElementById('editorContent').style.display = 'flex';
    
    // Parse the note content to extract the actual content (after the metadata)
    const lines = note.content.split('\n');
    let contentStartIndex = 0;
    let tags = [];
    
    for (let i = 0; i < lines.length; i++) {
        if (lines[i] === '---') {
            contentStartIndex = i + 1;
            break;
        }
        if (lines[i].includes('**Tags:**')) {
            const tagsStr = lines[i].split('**Tags:**')[1].trim();
            tags = tagsStr.split(',').map(t => t.trim()).filter(t => t);
        }
    }
    
    const actualContent = lines.slice(contentStartIndex).join('\n').trim();
    
    document.getElementById('noteTitle').value = note.title;
    document.getElementById('noteCategory').textContent = note.categoryPath;
    document.getElementById('noteTags').value = tags.join(', ');
    document.getElementById('noteContent').value = actualContent;
}

function hideEditor() {
    document.getElementById('editorEmpty').style.display = 'flex';
    document.getElementById('editorContent').style.display = 'none';
    currentNote = null;
    isDirty = false;
}

// Modal Functions
function showNewNoteModal() {
    const modal = document.getElementById('newNoteModal');
    const select = document.getElementById('newNoteCategory');
    
    // Populate categories
    select.innerHTML = '<option value="">Select a category...</option>' +
        categories.map(cat => `<option value="${cat.name}">${cat.name}</option>`).join('');
    
    // Clear form
    document.getElementById('newNoteTitle').value = '';
    document.getElementById('newNoteTags').value = '';
    
    modal.classList.add('show');
}

function hideNewNoteModal() {
    document.getElementById('newNoteModal').classList.remove('show');
}

// Notifications
function showError(message) {
    // Simple alert for now - could be improved with toast notifications
    alert('Error: ' + message);
}

function showSuccess(message) {
    // Simple alert for now - could be improved with toast notifications
    console.log('Success:', message);
}

// Warn before closing with unsaved changes
window.addEventListener('beforeunload', (e) => {
    if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
    }
});
