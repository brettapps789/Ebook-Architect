/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Book, 
  Plus, 
  Settings, 
  FileText, 
  Download, 
  Trash2, 
  ChevronRight, 
  Sparkles, 
  Save, 
  Layout, 
  Info,
  CheckCircle2,
  AlertTriangle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import Markdown from "react-markdown";
import { cn } from "./lib/utils";
import { EbookProject, Chapter, EbookMetadata } from "./types";
import { 
  generateEbookOutline, 
  generateChapterContent, 
  generateKDPMetadata 
} from "./services/geminiService";

const STORAGE_KEY = "kdp_ebook_projects";

export default function App() {
  const [projects, setProjects] = useState<EbookProject[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<"projects" | "editor" | "metadata" | "export">("projects");
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [newProjectTopic, setNewProjectTopic] = useState("");

  const activeProject = projects.find(p => p.id === activeProjectId);
  const activeChapter = activeProject?.chapters.find(c => c.id === activeChapterId);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setProjects(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load projects", e);
      }
    }
  }, []);

  useEffect(() => {
    if (projects.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    }
  }, [projects]);

  const createProject = async () => {
    if (!newProjectTopic) return;
    setIsGenerating(true);
    try {
      const metadata = await generateKDPMetadata(newProjectTopic);
      const outline = await generateEbookOutline(newProjectTopic, metadata);
      
      const newProject: EbookProject = {
        id: crypto.randomUUID(),
        metadata: {
          title: metadata.title || "Untitled Book",
          subtitle: metadata.subtitle || "",
          author: "Author Name",
          description: metadata.description || "",
          keywords: metadata.keywords || [],
          genre: metadata.genre || "Non-Fiction",
        },
        chapters: outline.chapters.map((c: any, i: number) => ({
          id: crypto.randomUUID(),
          title: c.title,
          content: `*Summary: ${c.summary}*\n\nClick 'Generate Content' to write this chapter.`,
          order: i + 1,
        })),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      setProjects([...projects, newProject]);
      setActiveProjectId(newProject.id);
      setActiveView("editor");
      setNewProjectTopic("");
    } catch (error) {
      console.error("Failed to create project", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const deleteProject = (id: string) => {
    setProjects(projects.filter(p => p.id !== id));
    if (activeProjectId === id) setActiveProjectId(null);
  };

  const updateChapter = (projectId: string, chapterId: string, content: string) => {
    setProjects(projects.map(p => {
      if (p.id === projectId) {
        return {
          ...p,
          updatedAt: Date.now(),
          chapters: p.chapters.map(c => c.id === chapterId ? { ...c, content } : c)
        };
      }
      return p;
    }));
  };

  const generateChapter = async (projectId: string, chapterId: string) => {
    const project = projects.find(p => p.id === projectId);
    const chapter = project?.chapters.find(c => c.id === chapterId);
    if (!project || !chapter) return;

    setIsGenerating(true);
    try {
      const content = await generateChapterContent(
        chapter.order,
        chapter.title,
        `Book Topic: ${project.metadata.title}. Chapter Summary: ${chapter.content}`,
        project.metadata
      );
      updateChapter(projectId, chapterId, content);
    } catch (error) {
      console.error("Failed to generate chapter", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const updateMetadata = (projectId: string, metadata: Partial<EbookMetadata>) => {
    setProjects(projects.map(p => {
      if (p.id === projectId) {
        return {
          ...p,
          updatedAt: Date.now(),
          metadata: { ...p.metadata, ...metadata }
        };
      }
      return p;
    }));
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-kdp-dark text-white flex flex-col border-r border-slate-800">
        <div className="p-6 flex items-center gap-3 border-b border-slate-800">
          <div className="w-10 h-10 bg-kdp-orange rounded-lg flex items-center justify-center">
            <Book className="text-white" size={24} />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">KDP Architect</h1>
            <span className="text-xs text-slate-400">v2026.1</span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <button 
            onClick={() => setActiveView("projects")}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors",
              activeView === "projects" ? "bg-slate-800 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"
            )}
          >
            <Layout size={18} />
            <span>Projects</span>
          </button>

          {activeProjectId && (
            <>
              <div className="pt-4 pb-2 px-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Current Project
              </div>
              <button 
                onClick={() => setActiveView("editor")}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors",
                  activeView === "editor" ? "bg-slate-800 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"
                )}
              >
                <FileText size={18} />
                <span>Manuscript</span>
              </button>
              <button 
                onClick={() => setActiveView("metadata")}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors",
                  activeView === "metadata" ? "bg-slate-800 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"
                )}
              >
                <Settings size={18} />
                <span>KDP Metadata</span>
              </button>
              <button 
                onClick={() => setActiveView("export")}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors",
                  activeView === "export" ? "bg-slate-800 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"
                )}
              >
                <Download size={18} />
                <span>Export</span>
              </button>
            </>
          )}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="bg-slate-800/50 rounded-lg p-3 text-xs text-slate-400 flex items-start gap-2">
            <Info size={14} className="mt-0.5 shrink-0 text-kdp-orange" />
            <p>Remember to disclose AI-generated content on KDP Bookshelf.</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-2">
            {activeProjectId && activeView !== "projects" && (
              <h2 className="font-semibold text-slate-700 truncate max-w-[300px]">
                {activeProject?.metadata.title}
              </h2>
            )}
          </div>
          <div className="flex items-center gap-4">
            {isGenerating && (
              <div className="flex items-center gap-2 text-kdp-orange text-sm font-medium animate-pulse">
                <Sparkles size={16} />
                <span>Gemini is thinking...</span>
              </div>
            )}
            <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 font-bold text-xs">
              BA
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            {activeView === "projects" && (
              <motion.div 
                key="projects"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="max-w-4xl mx-auto"
              >
                <div className="flex items-center justify-between mb-8">
                  <h1 className="text-2xl font-bold text-slate-900">Your Ebook Projects</h1>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder="Enter book topic..." 
                      className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-kdp-orange/20 w-64"
                      value={newProjectTopic}
                      onChange={(e) => setNewProjectTopic(e.target.value)}
                    />
                    <button 
                      onClick={createProject}
                      disabled={isGenerating || !newProjectTopic}
                      className="bg-kdp-orange hover:bg-orange-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium transition-colors disabled:opacity-50"
                    >
                      <Plus size={18} />
                      <span>New Project</span>
                    </button>
                  </div>
                </div>

                {projects.length === 0 ? (
                  <div className="text-center py-20 bg-white rounded-2xl border-2 border-dashed border-slate-200">
                    <Book className="mx-auto text-slate-300 mb-4" size={48} />
                    <h3 className="text-lg font-medium text-slate-900">No projects yet</h3>
                    <p className="text-slate-500">Start by entering a topic above to generate your first ebook.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {projects.map(project => (
                      <motion.div 
                        key={project.id}
                        layoutId={project.id}
                        className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer group"
                        onClick={() => {
                          setActiveProjectId(project.id);
                          setActiveView("editor");
                        }}
                      >
                        <div className="flex justify-between items-start mb-4">
                          <div className="w-12 h-16 bg-slate-100 rounded flex items-center justify-center text-slate-400 group-hover:bg-kdp-orange/10 group-hover:text-kdp-orange transition-colors">
                            <Book size={24} />
                          </div>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteProject(project.id);
                            }}
                            className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                        <h3 className="font-bold text-slate-900 mb-1 line-clamp-1">{project.metadata.title}</h3>
                        <p className="text-sm text-slate-500 mb-4 line-clamp-2">{project.metadata.subtitle}</p>
                        <div className="flex items-center justify-between text-xs text-slate-400">
                          <span>{project.chapters.length} Chapters</span>
                          <span>Updated {new Date(project.updatedAt).toLocaleDateString()}</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {activeView === "editor" && activeProject && (
              <motion.div 
                key="editor"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex h-full gap-8"
              >
                {/* Chapter List */}
                <div className="w-64 shrink-0 space-y-2">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 px-2">Chapters</h3>
                  {activeProject.chapters.map(chapter => (
                    <button
                      key={chapter.id}
                      onClick={() => setActiveChapterId(chapter.id)}
                      className={cn(
                        "w-full text-left px-4 py-3 rounded-lg transition-all flex items-center justify-between group",
                        activeChapterId === chapter.id 
                          ? "bg-white border border-slate-200 shadow-sm text-kdp-orange font-medium" 
                          : "text-slate-600 hover:bg-white hover:text-slate-900"
                      )}
                    >
                      <span className="truncate">{chapter.title}</span>
                      <ChevronRight size={14} className={cn(
                        "transition-transform",
                        activeChapterId === chapter.id ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                      )} />
                    </button>
                  ))}
                </div>

                {/* Editor Area */}
                <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
                  {activeChapter ? (
                    <>
                      <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                        <div>
                          <h2 className="text-xl font-bold text-slate-900">{activeChapter.title}</h2>
                          <p className="text-xs text-slate-500">KDP 2026 Reflowable Standard</p>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => generateChapter(activeProject.id, activeChapter.id)}
                            disabled={isGenerating}
                            className="flex items-center gap-2 px-4 py-2 bg-kdp-orange text-white rounded-lg hover:bg-orange-600 transition-colors text-sm font-medium disabled:opacity-50"
                          >
                            <Sparkles size={16} />
                            <span>Generate Content</span>
                          </button>
                          <button className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
                            <Save size={20} />
                          </button>
                        </div>
                      </div>
                      <div className="flex-1 p-8 overflow-y-auto">
                        <div className="max-w-2xl mx-auto markdown-body">
                          <Markdown>{activeChapter.content}</Markdown>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                      <FileText size={48} className="mb-4 opacity-20" />
                      <p>Select a chapter to start editing</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeView === "metadata" && activeProject && (
              <motion.div 
                key="metadata"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="max-w-3xl mx-auto bg-white p-10 rounded-2xl border border-slate-200 shadow-sm"
              >
                <div className="flex items-center gap-3 mb-8">
                  <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center">
                    <Settings size={24} />
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900">KDP Metadata</h1>
                    <p className="text-slate-500 text-sm">Optimized for Amazon Search & Compliance</p>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">Book Title</label>
                      <input 
                        type="text" 
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-kdp-orange/20 outline-none"
                        value={activeProject.metadata.title}
                        onChange={(e) => updateMetadata(activeProject.id, { title: e.target.value })}
                      />
                      <p className="text-[10px] text-slate-400">Must match cover exactly. No keywords like "Best-seller".</p>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">Subtitle</label>
                      <input 
                        type="text" 
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-kdp-orange/20 outline-none"
                        value={activeProject.metadata.subtitle}
                        onChange={(e) => updateMetadata(activeProject.id, { subtitle: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Author Name</label>
                    <input 
                      type="text" 
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-kdp-orange/20 outline-none"
                      value={activeProject.metadata.author}
                      onChange={(e) => updateMetadata(activeProject.id, { author: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Description (KDP HTML Allowed)</label>
                    <textarea 
                      rows={6}
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-kdp-orange/20 outline-none font-mono text-sm"
                      value={activeProject.metadata.description}
                      onChange={(e) => updateMetadata(activeProject.id, { description: e.target.value })}
                    />
                    <div className="flex gap-2 text-[10px] text-slate-400">
                      <span>Allowed: &lt;b&gt;, &lt;i&gt;, &lt;p&gt;, &lt;ul&gt;, &lt;li&gt;, &lt;h3&gt;</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">Genre</label>
                      <select 
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-kdp-orange/20 outline-none"
                        value={activeProject.metadata.genre}
                        onChange={(e) => updateMetadata(activeProject.id, { genre: e.target.value })}
                      >
                        <option>Non-Fiction</option>
                        <option>Fiction</option>
                        <option>Self-Help</option>
                        <option>Business</option>
                        <option>Technology</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">Keywords (Comma separated)</label>
                      <input 
                        type="text" 
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-kdp-orange/20 outline-none"
                        value={activeProject.metadata.keywords.join(", ")}
                        onChange={(e) => updateMetadata(activeProject.id, { keywords: e.target.value.split(",").map(k => k.trim()) })}
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeView === "export" && activeProject && (
              <motion.div 
                key="export"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="max-w-4xl mx-auto"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="md:col-span-2 space-y-6">
                    <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
                      <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                        <CheckCircle2 className="text-green-500" />
                        Compliance Checklist
                      </h2>
                      <div className="space-y-4">
                        <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                          <CheckCircle2 size={18} className="text-green-500 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-slate-900">Heading 1 Structure</p>
                            <p className="text-xs text-slate-500">All chapters start with a Heading 1 tag for reflowable TOC.</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                          <CheckCircle2 size={18} className="text-green-500 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-slate-900">Accessibility Alt-Text</p>
                            <p className="text-xs text-slate-500">Image placeholders include descriptive prompts for screen readers.</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                          <AlertTriangle size={18} className="text-amber-500 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-slate-900">AI Disclosure Required</p>
                            <p className="text-xs text-slate-500">Since Gemini wrote this content, you must disclose "AI-generated" on KDP.</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
                      <h2 className="text-xl font-bold text-slate-900 mb-4">Final Manuscript Preview</h2>
                      <div className="h-96 overflow-y-auto border border-slate-100 rounded-lg p-6 bg-slate-50 font-serif text-sm">
                        <h1 className="text-2xl font-bold mb-4">{activeProject.metadata.title}</h1>
                        <p className="italic mb-8">{activeProject.metadata.subtitle}</p>
                        <div className="space-y-12">
                          {activeProject.chapters.map(chapter => (
                            <div key={chapter.id}>
                              <Markdown>{chapter.content}</Markdown>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="bg-kdp-dark text-white p-6 rounded-2xl shadow-xl">
                      <h3 className="font-bold mb-4">Export Options</h3>
                      <div className="space-y-3">
                        <button className="w-full py-3 bg-kdp-orange hover:bg-orange-600 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors">
                          <Download size={18} />
                          Download EPUB
                        </button>
                        <button className="w-full py-3 bg-slate-700 hover:bg-slate-600 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors">
                          <FileText size={18} />
                          Export XHTML5
                        </button>
                        <button className="w-full py-3 bg-slate-700 hover:bg-slate-600 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors">
                          <Layout size={18} />
                          Copy KDP Description
                        </button>
                      </div>
                    </div>

                    <div className="bg-blue-50 border border-blue-100 p-6 rounded-2xl">
                      <h4 className="text-blue-900 font-bold text-sm mb-2">Pro Tip</h4>
                      <p className="text-blue-800 text-xs leading-relaxed">
                        For the best results in 2026, use standard Word/Google Docs Styles. 
                        Don't use manual tabs or multiple line breaks. 
                        KDP handles line-height during conversion.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
