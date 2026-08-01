import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { apiFetch } from '../../lib/api';
import { useToast } from '../../lib/ToastContext';
import { 
  Plus, StickyNote as StickyIcon, BookOpen, Trash2, Edit3, Save, 
  FolderPlus, ChevronRight, Minimize2, Move, HelpCircle, Eye, FileText, Command
} from 'lucide-react';

export interface Note {
  id?: string;
  title: string;
  content: string;
  notebook: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StickyNote {
  id?: string;
  content: string;
  color: string;
  x: number;
  y: number;
}

export function NotesModule() {
  const { showToast } = useToast();
  const [notes, setNotes] = useState<Note[]>([]);
  const [stickies, setStickies] = useState<StickyNote[]>([]);
  const [activeTab, setActiveTab] = useState<'notebook' | 'stickies'>('notebook');
  
  // Notebook States
  const [notebooks, setNotebooks] = useState<string[]>(['Personal', 'Work', 'Ideas']);
  const [selectedNotebook, setSelectedNotebook] = useState<string>('Personal');
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  
  // Note Form State
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [newNotebookName, setNewNotebookName] = useState('');
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  // Sticky Board States
  const boardRef = useRef<HTMLDivElement>(null);
  const [draggingStickyId, setDraggingStickyId] = useState<string | null>(null);
  const dragOffset = useRef({ x: 0, y: 0 });

  useEffect(() => {
    fetchNotes();
    fetchStickies();
  }, []);

  // Keyboard Shortcut Handler for Ctrl+S and Ctrl+N
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveNote();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleCreateNewNote();
      }
    };

    const handleCustomSave = () => handleSaveNote();
    const handleCustomNew = () => handleCreateNewNote();

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('axon-save', handleCustomSave);
    window.addEventListener('axon-new-item', handleCustomNew);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('axon-save', handleCustomSave);
      window.removeEventListener('axon-new-item', handleCustomNew);
    };
  }, [noteTitle, noteContent, selectedNote, selectedNotebook]);

  const fetchNotes = async () => {
    try {
      const data = await apiFetch<Note[]>('/notes');
      setNotes(data);
      
      const uniqueBooks = Array.from(new Set(data.map(n => n.notebook || 'General')));
      const combinedBooks = Array.from(new Set([...['Personal', 'Work', 'Ideas'], ...uniqueBooks]));
      setNotebooks(combinedBooks);

      if (data.length > 0 && !selectedNote) {
        const firstInBook = data.find(n => n.notebook === selectedNotebook) || data[0];
        handleSelectNote(firstInBook);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchStickies = async () => {
    try {
      const data = await apiFetch<StickyNote[]>('/notes/stickies');
      setStickies(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSelectNote = (note: Note) => {
    setSelectedNote(note);
    setNoteTitle(note.title);
    setNoteContent(note.content);
  };

  const handleCreateNewNote = () => {
    const newNote: Note = {
      title: 'Untitled Note',
      content: '',
      notebook: selectedNotebook
    };
    setSelectedNote(null);
    setNoteTitle(newNote.title);
    setNoteContent(newNote.content);
    showToast('New note draft initialized (Ctrl+N)');
  };

  const handleSaveNote = async () => {
    if (!noteTitle.trim()) {
      showToast('Note title cannot be empty', 'error');
      return;
    }

    const noteData: Note = {
      id: selectedNote?.id,
      title: noteTitle,
      content: noteContent,
      notebook: selectedNotebook
    };

    try {
      const saved = await apiFetch<Note>('/notes', {
        method: 'POST',
        body: JSON.stringify(noteData)
      });
      setSelectedNote(saved);
      showToast('Note saved successfully (Ctrl+S)');
      fetchNotes();
    } catch (e) {
      console.error(e);
      showToast('Failed to save note', 'error');
    }
  };

  const handleDeleteNote = async (id: string) => {
    if (!confirm('Are you sure you want to delete this note?')) return;
    try {
      await apiFetch(`/notes/${id}`, { method: 'DELETE' });
      setSelectedNote(null);
      setNoteTitle('');
      setNoteContent('');
      showToast('Note deleted');
      fetchNotes();
    } catch (e) {
      console.error(e);
      showToast('Failed to delete note', 'error');
    }
  };

  const handleCreateNotebook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNotebookName.trim()) return;
    if (!notebooks.includes(newNotebookName.trim())) {
      setNotebooks(prev => [...prev, newNotebookName.trim()]);
    }
    setSelectedNotebook(newNotebookName.trim());
    setNewNotebookName('');
    showToast(`Notebook "${newNotebookName.trim()}" created`);
  };

  // Sticky Board Handlers
  const handleAddSticky = async (color: string) => {
    const newSticky: StickyNote = {
      content: 'New sticky note...',
      color,
      x: 40 + (stickies.length * 30) % 400,
      y: 40 + (stickies.length * 20) % 300
    };

    try {
      await apiFetch<StickyNote>('/notes/stickies', {
        method: 'POST',
        body: JSON.stringify(newSticky)
      });
      showToast('Sticky note added');
      fetchStickies();
    } catch (e) {
      console.error(e);
      showToast('Failed to create sticky note', 'error');
    }
  };

  const handleUpdateStickyContent = async (id: string, newContent: string) => {
    const target = stickies.find(s => s.id === id);
    if (!target) return;
    const updated = { ...target, content: newContent };
    
    setStickies(prev => prev.map(s => s.id === id ? updated : s));
    try {
      await apiFetch('/notes/stickies', {
        method: 'POST',
        body: JSON.stringify(updated)
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteSticky = async (id: string) => {
    try {
      await apiFetch(`/notes/stickies/${id}`, { method: 'DELETE' });
      setStickies(prev => prev.filter(s => s.id !== id));
      showToast('Sticky note removed');
    } catch (e) {
      console.error(e);
      showToast('Failed to delete sticky note', 'error');
    }
  };

  const filteredNotes = notes.filter(n => n.notebook === selectedNotebook);

  return (
    <div className="space-y-6 w-full pb-12">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-200 dark:border-zinc-800/60 pb-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white flex items-center gap-2">
            <BookOpen className="text-violet-600 dark:text-violet-400" size={24} />
            Notebook & Sticky Board
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 text-xs sm:text-sm mt-0.5">
            Organize notes by notebook or brainstorm ideas visually with sticky notes. Press <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-zinc-200 dark:bg-zinc-800 rounded">Ctrl+S</kbd> to save.
          </p>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center bg-zinc-100 dark:bg-zinc-900 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
          <button
            onClick={() => setActiveTab('notebook')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'notebook'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs'
                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <BookOpen size={14} /> Notebooks
          </button>
          <button
            onClick={() => setActiveTab('stickies')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'stickies'
                ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs'
                : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <StickyIcon size={14} /> Sticky Board
          </button>
        </div>
      </div>

      {activeTab === 'notebook' ? (
        /* NOTEBOOK SPLIT VIEW */
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 min-h-[600px]">
          
          {/* Left Sidebar: Notebooks & Notes List */}
          <div className="md:col-span-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 space-y-4 shadow-2xs flex flex-col justify-between">
            <div className="space-y-4">
              
              {/* Notebook Selector */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Notebooks</span>
                  <button 
                    onClick={handleCreateNewNote}
                    className="text-xs text-violet-600 dark:text-violet-400 font-bold hover:underline flex items-center gap-1"
                  >
                    <Plus size={14} /> New Note
                  </button>
                </div>

                <div className="flex gap-1.5 flex-wrap">
                  {notebooks.map(book => (
                    <button
                      key={book}
                      onClick={() => {
                        setSelectedNotebook(book);
                        const first = notes.find(n => n.notebook === book);
                        if (first) handleSelectNote(first);
                        else {
                          setSelectedNote(null);
                          setNoteTitle('Untitled Note');
                          setNoteContent('');
                        }
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                        selectedNotebook === book
                          ? 'bg-violet-600 text-white shadow-xs'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                      }`}
                    >
                      {book}
                    </button>
                  ))}
                </div>
              </div>

              {/* Add New Notebook Input */}
              <form onSubmit={handleCreateNotebook} className="flex gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <input 
                  type="text"
                  placeholder="New notebook name..."
                  value={newNotebookName}
                  onChange={(e) => setNewNotebookName(e.target.value)}
                  className="flex-1 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-violet-500"
                />
                <button 
                  type="submit"
                  className="bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 text-zinc-700 dark:text-zinc-300 px-3 py-1.5 rounded-xl text-xs font-semibold"
                >
                  Add
                </button>
              </form>

              {/* Notes List in Selected Notebook */}
              <div className="space-y-2 pt-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                  Notes in {selectedNotebook} ({filteredNotes.length})
                </span>

                <div className="space-y-1.5 max-h-[400px] overflow-y-auto pr-1">
                  {filteredNotes.map(note => {
                    const isSelected = selectedNote?.id === note.id;
                    return (
                      <div
                        key={note.id}
                        onClick={() => handleSelectNote(note)}
                        className={`p-3 rounded-xl border cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-violet-50 dark:bg-violet-950/30 border-violet-300 dark:border-violet-500/40 text-violet-900 dark:text-violet-200 font-bold shadow-2xs'
                            : 'bg-zinc-50/50 dark:bg-zinc-950/40 border-zinc-200/80 dark:border-zinc-800/80 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
                        }`}
                      >
                        <h4 className="text-xs font-bold truncate">{note.title || 'Untitled Note'}</h4>
                        <p className="text-[11px] text-zinc-400 line-clamp-2 mt-1 font-normal">
                          {note.content || 'Empty note content...'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>

            {/* Keyboard Shortcut Hint Footer */}
            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/60 flex items-center justify-between text-[10px] text-zinc-400 font-mono">
              <span className="flex items-center gap-1">
                <Command size={11} /> Shortcuts:
              </span>
              <span><kbd className="bg-zinc-200 dark:bg-zinc-800 px-1 py-0.5 rounded font-bold">Ctrl+S</kbd> Save</span>
              <span><kbd className="bg-zinc-200 dark:bg-zinc-800 px-1 py-0.5 rounded font-bold">Ctrl+N</kbd> New</span>
            </div>
          </div>

          {/* Right Area: Note Editor */}
          <div className="md:col-span-8 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-2xs flex flex-col justify-between space-y-4">
            
            <div className="space-y-4 flex-1 flex flex-col">
              {/* Note Title & Action Bar */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
                <input 
                  type="text"
                  placeholder="Note Title..."
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  className="w-full text-lg font-bold bg-transparent text-zinc-900 dark:text-white focus:outline-none placeholder:text-zinc-400"
                />

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setIsPreviewMode(!isPreviewMode)}
                    className="p-2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold flex items-center gap-1.5"
                    title="Toggle Preview Mode"
                  >
                    {isPreviewMode ? <Edit3 size={14} /> : <Eye size={14} />}
                    <span>{isPreviewMode ? 'Edit' : 'Preview'}</span>
                  </button>

                  {selectedNote?.id && (
                    <button
                      onClick={() => handleDeleteNote(selectedNote.id!)}
                      className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-800/40 transition-colors"
                      title="Delete Note"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}

                  <button
                    onClick={handleSaveNote}
                    className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md shadow-violet-500/20 transition-all"
                  >
                    <Save size={15} /> Save Note <span className="text-[10px] font-mono opacity-80">(Ctrl+S)</span>
                  </button>
                </div>
              </div>

              {/* Editor Textarea or Markdown Preview */}
              {isPreviewMode ? (
                <div className="flex-1 p-5 bg-zinc-50 dark:bg-zinc-950/70 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 font-sans overflow-y-auto min-h-[350px] prose dark:prose-invert max-w-none">
                  {noteContent ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {noteContent}
                    </ReactMarkdown>
                  ) : (
                    <span className="italic text-zinc-400">Nothing to preview...</span>
                  )}
                </div>
              ) : (
                <textarea
                  placeholder="Start typing note contents here... Supports full Markdown formatting (headings, lists, code blocks, tables)."
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  className="flex-1 w-full min-h-[380px] bg-transparent text-xs sm:text-sm text-zinc-800 dark:text-zinc-200 focus:outline-hidden resize-none leading-relaxed font-mono placeholder:text-zinc-400 p-2"
                />
              )}
            </div>

          </div>

        </div>
      ) : (
        /* STICKY BOARD VIEW */
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded-2xl">
            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Add Sticky Note:</span>
            <div className="flex gap-2">
              {['#fef08a', '#bbf7d0', '#bfdbfe', '#fbcfe8', '#e9d5ff'].map(color => (
                <button
                  key={color}
                  onClick={() => handleAddSticky(color)}
                  style={{ backgroundColor: color }}
                  className="w-6 h-6 rounded-full border border-black/10 shadow-xs hover:scale-110 transition-transform"
                />
              ))}
            </div>
          </div>

          <div 
            ref={boardRef}
            className="relative min-h-[500px] bg-zinc-100 dark:bg-zinc-950 border-2 border-dashed border-zinc-300 dark:border-zinc-800 rounded-3xl p-6 overflow-hidden select-none"
          >
            {stickies.map(sticky => (
              <div
                key={sticky.id}
                style={{
                  backgroundColor: sticky.color,
                  left: sticky.x,
                  top: sticky.y,
                  position: 'absolute'
                }}
                className="w-56 p-4 rounded-2xl shadow-lg border border-black/10 space-y-2 text-zinc-900 transition-shadow hover:shadow-xl group"
              >
                <div className="flex justify-between items-center border-b border-black/10 pb-1.5 cursor-move">
                  <Move size={12} className="text-zinc-600" />
                  <button 
                    onClick={() => handleDeleteSticky(sticky.id!)}
                    className="opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-rose-600 transition-opacity"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <textarea
                  value={sticky.content}
                  onChange={(e) => handleUpdateStickyContent(sticky.id!, e.target.value)}
                  className="w-full bg-transparent text-xs font-semibold text-zinc-900 focus:outline-none resize-none h-28 leading-snug"
                />
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
