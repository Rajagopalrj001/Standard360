import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { BusinessModelDTO, ModelDocDTO } from "@app/shared";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  ChevronRight,
  Code,
  Download,
  Eraser,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Highlighter,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  Plus,
  Printer,
  Quote,
  Redo2,
  Save,
  Search,
  Strikethrough,
  Table,
  Trash2,
  Underline,
  Undo2
} from "lucide-react";
import { api } from "../api/client";
import { ConfirmPopover } from "./ConfirmPopover";

interface Props {
  model: BusinessModelDTO;
  onNotify?: (title: string, subtitle?: string) => void;
}

function stripHtmlToText(html: string): string {
  const div = document.createElement("div");
  div.innerHTML = html;
  return (div.textContent || div.innerText || "").trim();
}

function htmlToMarkdown(html: string): string {
  return html
    .replace(/<h1[^>]*>(.*?)<\/h1>/gi, "# $1\n\n")
    .replace(/<h2[^>]*>(.*?)<\/h2>/gi, "## $1\n\n")
    .replace(/<h3[^>]*>(.*?)<\/h3>/gi, "### $1\n\n")
    .replace(/<strong[^>]*>(.*?)<\/strong>/gi, "**$1**")
    .replace(/<b[^>]*>(.*?)<\/b>/gi, "**$1**")
    .replace(/<em[^>]*>(.*?)<\/em>/gi, "*$1*")
    .replace(/<i[^>]*>(.*?)<\/i>/gi, "*$1*")
    .replace(/<li[^>]*>(.*?)<\/li>/gi, "- $1\n")
    .replace(/<blockquote[^>]*>(.*?)<\/blockquote>/gi, "> $1\n\n")
    .replace(/<hr\s*\/?>/gi, "\n---\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function ModelDocsWorkspace({ model, onNotify }: Props) {
  const [docs, setDocs] = useState<ModelDocDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [collapsedFolders, setCollapsedFolders] = useState<Set<string>>(
    new Set()
  );

  // Create Folder / Doc inline state
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [showNewDoc, setShowNewDoc] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState("");
  const [newDocFolder, setNewDocFolder] = useState("Strategy & Charter");

  // Editor state
  const [titleDraft, setTitleDraft] = useState("");
  const [folderDraft, setFolderDraft] = useState("General");
  const [htmlDraft, setHtmlDraft] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

  const editorRef = useRef<HTMLDivElement | null>(null);
  const downloadMenuRef = useRef<HTMLDivElement | null>(null);

  const loadDocs = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.listDocs(model._id);
      setDocs(list);
      const firstFile = list.find((d) => !d.isFolder) ?? null;
      if (firstFile) {
        setActiveDocId(firstFile._id);
        setTitleDraft(firstFile.title);
        setFolderDraft(firstFile.folder || "General");
        setHtmlDraft(firstFile.content || "");
        setDirty(false);
      } else {
        setActiveDocId(null);
      }
    } finally {
      setLoading(false);
    }
  }, [model._id]);

  useEffect(() => {
    void loadDocs();
  }, [loadDocs]);

  // Sync contentEditable DOM when switching active doc
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== htmlDraft) {
      editorRef.current.innerHTML = htmlDraft;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDocId]);

  useEffect(() => {
    if (!showDownloadMenu) return;
    const onDocClick = (e: MouseEvent) => {
      if (
        downloadMenuRef.current &&
        !downloadMenuRef.current.contains(e.target as Node)
      ) {
        setShowDownloadMenu(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [showDownloadMenu]);

  const activeDoc = useMemo(
    () => docs.find((d) => d._id === activeDocId && !d.isFolder) ?? null,
    [docs, activeDocId]
  );

  // Build unique folder list (from both folder markers and docs)
  const folders = useMemo(() => {
    const set = new Set<string>();
    docs.forEach((d) => {
      if (d.isFolder) {
        set.add(d.title);
      } else {
        set.add(d.folder || "General");
      }
    });
    if (set.size === 0) set.add("Strategy & Charter");
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [docs]);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter((d) => {
      if (d.isFolder) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.folder.toLowerCase().includes(q) ||
        stripHtmlToText(d.content).toLowerCase().includes(q)
      );
    });
  }, [docs, search]);

  function selectDoc(doc: ModelDocDTO) {
    setActiveDocId(doc._id);
    setTitleDraft(doc.title);
    setFolderDraft(doc.folder || "General");
    setHtmlDraft(doc.content || "");
    setDirty(false);
  }

  function toggleFolder(folderName: string) {
    setCollapsedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderName)) next.delete(folderName);
      else next.add(folderName);
      return next;
    });
  }

  async function handleCreateFolder() {
    const name = newFolderName.trim();
    if (!name) return;
    const created = await api.createDoc({
      modelId: model._id,
      folder: name,
      title: name,
      content: "",
      isFolder: true
    });
    setDocs((prev) => [...prev, created]);
    setNewFolderName("");
    setShowNewFolder(false);
    setNewDocFolder(name);
    onNotify?.(`Folder created: "${name}"`);
  }

  async function handleCreateDoc(targetFolder?: string) {
    const title = newDocTitle.trim() || "Untitled Document";
    const folder = targetFolder || newDocFolder || folders[0] || "General";
    const created = await api.createDoc({
      modelId: model._id,
      folder,
      title,
      content: `<h1>${title}</h1><p>Start writing your notes, research, or specifications here...</p>`,
      isFolder: false
    });
    setDocs((prev) => [created, ...prev]);
    setNewDocTitle("");
    setShowNewDoc(false);
    selectDoc(created);
    onNotify?.(`Document created: "${created.title}"`, `Folder: ${folder}`);
  }

  const handleSaveDoc = useCallback(async () => {
    if (!activeDoc) return;
    setSaving(true);
    try {
      const currentHtml = editorRef.current?.innerHTML ?? htmlDraft;
      const updated = await api.updateDoc(activeDoc._id, {
        title: titleDraft.trim() || "Untitled Document",
        folder: folderDraft || "General",
        content: currentHtml
      });
      setDocs((prev) =>
        prev.map((d) => (d._id === updated._id ? updated : d))
      );
      setHtmlDraft(updated.content);
      setDirty(false);
      onNotify?.(`Saved: "${updated.title}"`);
    } finally {
      setSaving(false);
    }
  }, [activeDoc, folderDraft, htmlDraft, onNotify, titleDraft]);

  async function handleDeleteDoc(docId: string) {
    await api.deleteDoc(docId);
    const remaining = docs.filter((d) => d._id !== docId);
    setDocs(remaining);
    if (activeDocId === docId) {
      const nextFile = remaining.find((d) => !d.isFolder) ?? null;
      if (nextFile) selectDoc(nextFile);
      else setActiveDocId(null);
    }
    onNotify?.("Document deleted");
  }

  // Word-style rich text command executor
  function exec(command: string, value?: string) {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    if (editorRef.current) {
      setHtmlDraft(editorRef.current.innerHTML);
      setDirty(true);
    }
  }

  function insertTable() {
    const tableHtml =
      `<table><thead><tr><th>Item</th><th>Details</th><th>Status</th></tr></thead>` +
      `<tbody><tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>` +
      `<tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr></tbody></table><p><br/></p>`;
    exec("insertHTML", tableHtml);
  }

  function insertLink() {
    const url = window.prompt("Enter URL (https://...):", "https://");
    if (url && url.trim()) {
      exec("createLink", url.trim());
    }
  }

  // Downloads: Microsoft Word (.doc), Markdown (.md), Print / PDF
  function downloadAsWord() {
    if (!activeDoc) return;
    const html = editorRef.current?.innerHTML ?? htmlDraft;
    const safeName = (titleDraft || "document").replace(/[^a-z0-9-_]+/gi, "_");
    const docBlobContent = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:w="urn:schemas-microsoft-com:office:word"
            xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>${titleDraft}</title>
        <style>
          body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; line-height: 1.6; color: #111317; }
          h1 { font-size: 20pt; font-weight: bold; }
          h2 { font-size: 15pt; font-weight: bold; }
          h3 { font-size: 12pt; font-weight: bold; }
          table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
          blockquote { border-left: 3px solid #1371f4; padding-left: 10px; color: #475569; }
        </style>
      </head>
      <body>${html}</body>
      </html>
    `;
    const blob = new Blob(["\ufeff", docBlobContent], {
      type: "application/msword"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeName}.doc`;
    a.click();
    URL.revokeObjectURL(url);
    setShowDownloadMenu(false);
    onNotify?.(`Downloaded Word file: ${safeName}.doc`);
  }

  function downloadAsMarkdown() {
    if (!activeDoc) return;
    const html = editorRef.current?.innerHTML ?? htmlDraft;
    const md = htmlToMarkdown(html);
    const safeName = (titleDraft || "document").replace(/[^a-z0-9-_]+/gi, "_");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeName}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setShowDownloadMenu(false);
    onNotify?.(`Downloaded Markdown: ${safeName}.md`);
  }

  function printOrSavePdf() {
    if (!activeDoc) return;
    const html = editorRef.current?.innerHTML ?? htmlDraft;
    const win = window.open("", "_blank", "width=900,height=700");
    if (!win) return;
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>${titleDraft}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; max-width: 780px; margin: 40px auto; color: #111317; line-height: 1.65; font-size: 14px; }
            h1 { font-size: 24px; } h2 { font-size: 18px; } h3 { font-size: 15px; }
            table { border-collapse: collapse; width: 100%; margin: 12px 0; }
            th, td { border: 1px solid #cbd5e1; padding: 6px 10px; text-align: left; }
            blockquote { border-left: 3px solid #1371f4; padding: 6px 12px; background: #f8fafc; color: #475569; }
            pre { background: #f1f5f9; padding: 10px; border-radius: 6px; }
          </style>
        </head>
        <body>${html}</body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
    setShowDownloadMenu(false);
  }

  const plainText = stripHtmlToText(htmlDraft);
  const wordCount = plainText ? plainText.split(/\s+/).length : 0;

  if (loading) {
    return (
      <div className="bento-card p-12 text-center text-xs text-[#64748b]">
        Loading Notes &amp; Documents for {model.title}...
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* LEFT SIDEBAR: FOLDER & DOCUMENT EXPLORER */}
      <aside className="lg:col-span-4 xl:col-span-3 bento-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[#111317]">
            Folders &amp; Docs
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setShowNewFolder((v) => !v);
                setShowNewDoc(false);
              }}
              title="New Folder"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#e6eaf0] bg-white text-[11px] font-semibold text-[#111317] hover:border-[#111317]"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Folder
            </button>
            <button
              type="button"
              onClick={() => {
                setShowNewDoc((v) => !v);
                setShowNewFolder(false);
                setNewDocFolder(folders[0] || "General");
              }}
              title="New Document"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#111317] text-white text-[11px] font-semibold hover:bg-[#27272a]"
            >
              <Plus className="w-3.5 h-3.5" />
              Doc
            </button>
          </div>
        </div>

        {/* Search Docs */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes & docs..."
            className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[#e6eaf0] bg-white text-xs text-[#111317] focus:outline-none focus:border-[#111317]"
          />
        </div>

        {/* Inline Create Folder Input */}
        {showNewFolder && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleCreateFolder();
            }}
            className="rounded-xl border border-[#e6eaf0] bg-white p-2.5 space-y-2 text-xs"
          >
            <input
              autoFocus
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name (e.g., Research, Proposals)"
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#e6eaf0] text-xs focus:outline-none focus:border-[#111317]"
            />
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setShowNewFolder(false)}
                className="px-2.5 py-1 rounded-full border border-[#e6eaf0] text-[11px] text-[#64748b]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1 rounded-full bg-[#111317] text-white text-[11px] font-semibold"
              >
                Create
              </button>
            </div>
          </form>
        )}

        {/* Inline Create Doc Input */}
        {showNewDoc && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleCreateDoc();
            }}
            className="rounded-xl border border-[#e6eaf0] bg-white p-2.5 space-y-2 text-xs"
          >
            <input
              autoFocus
              value={newDocTitle}
              onChange={(e) => setNewDocTitle(e.target.value)}
              placeholder="Document title..."
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#e6eaf0] text-xs focus:outline-none focus:border-[#111317]"
            />
            <select
              value={newDocFolder}
              onChange={(e) => setNewDocFolder(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#e6eaf0] bg-white text-xs"
            >
              {folders.map((f) => (
                <option key={f} value={f}>
                  Folder: {f}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setShowNewDoc(false)}
                className="px-2.5 py-1 rounded-full border border-[#e6eaf0] text-[11px] text-[#64748b]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1 rounded-full bg-[#111317] text-white text-[11px] font-semibold"
              >
                Create Doc
              </button>
            </div>
          </form>
        )}

        {/* Folder Tree */}
        <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-0.5">
          {folders.map((folderName) => {
            const folderFiles = filteredFiles.filter(
              (f) => (f.folder || "General") === folderName
            );
            const isCollapsed = collapsedFolders.has(folderName);

            return (
              <div
                key={folderName}
                className="rounded-xl border border-[#eceef2] bg-white overflow-hidden"
              >
                <div className="px-2.5 py-2 flex items-center justify-between gap-1.5 hover:bg-[#f8fafc]">
                  <button
                    type="button"
                    onClick={() => toggleFolder(folderName)}
                    className="flex items-center gap-1.5 text-left min-w-0 flex-1 text-xs font-semibold text-[#111317]"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="w-3.5 h-3.5 text-[#94a3b8] shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-[#94a3b8] shrink-0" />
                    )}
                    {isCollapsed ? (
                      <Folder className="w-3.5 h-3.5 text-[#1371f4] shrink-0" />
                    ) : (
                      <FolderOpen className="w-3.5 h-3.5 text-[#1371f4] shrink-0" />
                    )}
                    <span className="truncate">{folderName}</span>
                    <span className="text-[10px] font-mono text-[#94a3b8] ml-auto">
                      {folderFiles.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    title={`Add document in ${folderName}`}
                    onClick={() => {
                      setNewDocFolder(folderName);
                      setShowNewDoc(true);
                      setShowNewFolder(false);
                    }}
                    className="p-1 rounded text-[#94a3b8] hover:text-[#111317] hover:bg-[#f2f4f7]"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>

                {!isCollapsed && (
                  <div className="border-t border-[#f1f5f9] divide-y divide-[#f8fafc]">
                    {folderFiles.length === 0 ? (
                      <div className="px-3 py-2 text-[11px] text-[#94a3b8] italic">
                        Empty folder
                      </div>
                    ) : (
                      folderFiles.map((doc) => {
                        const isActive = doc._id === activeDocId;
                        return (
                          <div
                            key={doc._id}
                            onClick={() => selectDoc(doc)}
                            className={`group px-3 py-2 flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors ${
                              isActive
                                ? "bg-[#e8f2ff] text-[#1371f4] font-semibold"
                                : "text-[#475569] hover:bg-[#f8fafc] hover:text-[#111317]"
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <FileText className="w-3.5 h-3.5 shrink-0 opacity-80" />
                              <span className="truncate">{doc.title}</span>
                            </div>
                            <ConfirmPopover
                              message="Delete this document?"
                              onConfirm={() => handleDeleteDoc(doc._id)}
                            >
                              {({ isOpen, toggle }) => (
                                <button
                                  type="button"
                                  onClick={toggle}
                                  title="Delete document"
                                  className={`p-0.5 rounded transition-opacity ${
                                    isOpen
                                      ? "opacity-100 text-red-600"
                                      : "opacity-0 group-hover:opacity-100 text-[#94a3b8] hover:text-red-600"
                                  }`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </ConfirmPopover>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>

      {/* RIGHT WORKSPACE: WORD-STYLE RICH TEXT DOCUMENT EDITOR */}
      <section className="lg:col-span-8 xl:col-span-9 bento-card-white overflow-hidden flex flex-col min-h-[600px]">
        {!activeDoc ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-3">
            <FileText className="w-10 h-10 text-[#cbd5e1]" />
            <div className="text-sm font-bold text-[#111317]">
              No document selected
            </div>
            <p className="text-xs text-[#64748b] max-w-sm">
              Select a document from the folder tree on the left or create a new document to start writing.
            </p>
            <button
              type="button"
              onClick={() => void handleCreateDoc()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111317] text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              Create New Document
            </button>
          </div>
        ) : (
          <>
            {/* Top Document Title, Folder, Save & Download Bar */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-[#e6eaf0] bg-[#f8fafc] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
                <input
                  value={titleDraft}
                  onChange={(e) => {
                    setTitleDraft(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="Document title..."
                  className="text-sm sm:text-base font-bold text-[#111317] bg-transparent border-b border-transparent hover:border-[#cbd5e1] focus:border-[#111317] focus:outline-none px-1 py-0.5 flex-1 min-w-[160px]"
                />
                <select
                  value={folderDraft}
                  onChange={(e) => {
                    setFolderDraft(e.target.value);
                    setDirty(true);
                  }}
                  aria-label="Document folder"
                  className="px-2.5 py-1 rounded-full border border-[#e6eaf0] bg-white text-[11px] font-semibold text-[#475569]"
                >
                  {folders.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-[#64748b] hidden sm:inline">
                  {saving ? "Saving..." : dirty ? "Unsaved changes" : "Saved"}
                </span>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveDoc()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#111317] text-white text-xs font-semibold hover:bg-[#27272a] disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save
                </button>

                {/* Download Menu (.doc Word, .md Markdown, Print/PDF) */}
                <div ref={downloadMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setShowDownloadMenu((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#e6eaf0] bg-white text-xs font-semibold text-[#111317] hover:border-[#111317]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#1371f4]" />
                    Download
                    <ChevronDown className="w-3 h-3 text-[#64748b]" />
                  </button>

                  {showDownloadMenu && (
                    <div className="absolute right-0 top-full mt-1.5 z-40 w-48 rounded-xl border border-[#e6eaf0] bg-white shadow-xl p-1.5 text-xs space-y-0.5">
                      <button
                        type="button"
                        onClick={downloadAsWord}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#f8fafc] flex items-center gap-2 font-medium text-[#111317]"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#1371f4]" />
                        Word Document (.doc)
                      </button>
                      <button
                        type="button"
                        onClick={printOrSavePdf}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#f8fafc] flex items-center gap-2 font-medium text-[#111317]"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#111317]" />
                        Print / Save as PDF
                      </button>
                      <button
                        type="button"
                        onClick={downloadAsMarkdown}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-[#f8fafc] flex items-center gap-2 font-medium text-[#111317]"
                      >
                        <Code className="w-3.5 h-3.5 text-[#64748b]" />
                        Markdown (.md)
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Word-Style Rich Formatting Ribbon Toolbar */}
            <div className="px-3 sm:px-4 py-2 border-b border-[#e6eaf0] bg-white flex flex-wrap items-center gap-1 text-xs">
              <button
                type="button"
                title="Undo"
                onClick={() => exec("undo")}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#475569]"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Redo"
                onClick={() => exec("redo")}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#475569]"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>

              <span className="w-px h-4 bg-[#e6eaf0] mx-1" />

              {/* Heading / Paragraph Selector */}
              <select
                defaultValue="P"
                onChange={(e) => exec("formatBlock", e.target.value)}
                aria-label="Text style"
                className="px-2 py-1 rounded-lg border border-[#e6eaf0] bg-white text-[11px] font-medium text-[#111317]"
              >
                <option value="P">Normal</option>
                <option value="H1">Heading 1</option>
                <option value="H2">Heading 2</option>
                <option value="H3">Heading 3</option>
                <option value="BLOCKQUOTE">Quote</option>
                <option value="PRE">Code Block</option>
              </select>

              {/* Font Size Selector */}
              <select
                defaultValue="3"
                onChange={(e) => exec("fontSize", e.target.value)}
                aria-label="Font size"
                className="px-2 py-1 rounded-lg border border-[#e6eaf0] bg-white text-[11px] font-medium text-[#111317]"
              >
                <option value="2">Small</option>
                <option value="3">Normal</option>
                <option value="4">Large</option>
                <option value="5">X-Large</option>
              </select>

              <span className="w-px h-4 bg-[#e6eaf0] mx-1" />

              {/* Inline Styles */}
              <button
                type="button"
                title="Bold (Ctrl+B)"
                onClick={() => exec("bold")}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#111317]"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Italic (Ctrl+I)"
                onClick={() => exec("italic")}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#111317]"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Underline (Ctrl+U)"
                onClick={() => exec("underline")}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#111317]"
              >
                <Underline className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Strikethrough"
                onClick={() => exec("strikeThrough")}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#111317]"
              >
                <Strikethrough className="w-3.5 h-3.5" />
              </button>

              {/* Text Color & Highlight */}
              <label
                title="Text Color"
                className="inline-flex items-center p-1 rounded-lg hover:bg-[#f2f4f7] cursor-pointer"
              >
                <span className="text-[11px] font-bold px-1 border-b-2 border-[#1371f4]">
                  A
                </span>
                <input
                  type="color"
                  defaultValue="#111317"
                  onChange={(e) => exec("foreColor", e.target.value)}
                  className="sr-only"
                />
              </label>
              <label
                title="Highlight Color"
                className="inline-flex items-center p-1.5 rounded-lg hover:bg-[#f2f4f7] cursor-pointer text-[#475569]"
              >
                <Highlighter className="w-3.5 h-3.5" />
                <input
                  type="color"
                  defaultValue="#fef08a"
                  onChange={(e) => exec("hiliteColor", e.target.value)}
                  className="sr-only"
                />
              </label>

              <span className="w-px h-4 bg-[#e6eaf0] mx-1" />

              {/* Alignment */}
              <button
                type="button"
                title="Align Left"
                onClick={() => exec("justifyLeft")}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#475569]"
              >
                <AlignLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Align Center"
                onClick={() => exec("justifyCenter")}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#475569]"
              >
                <AlignCenter className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Align Right"
                onClick={() => exec("justifyRight")}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#475569]"
              >
                <AlignRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Justify"
                onClick={() => exec("justifyFull")}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#475569]"
              >
                <AlignJustify className="w-3.5 h-3.5" />
              </button>

              <span className="w-px h-4 bg-[#e6eaf0] mx-1" />

              {/* Lists & Blocks */}
              <button
                type="button"
                title="Bulleted List"
                onClick={() => exec("insertUnorderedList")}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#475569]"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Numbered List"
                onClick={() => exec("insertOrderedList")}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#475569]"
              >
                <ListOrdered className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Quote"
                onClick={() => exec("formatBlock", "BLOCKQUOTE")}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#475569]"
              >
                <Quote className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Insert 3x3 Table"
                onClick={insertTable}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#475569]"
              >
                <Table className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Insert Link"
                onClick={insertLink}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#475569]"
              >
                <LinkIcon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Horizontal Divider"
                onClick={() => exec("insertHorizontalRule")}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#475569]"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Clear Formatting"
                onClick={() => exec("removeFormat")}
                className="p-1.5 rounded-lg hover:bg-[#f2f4f7] text-[#475569]"
              >
                <Eraser className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Word-Like Paper Canvas */}
            <div className="flex-1 bg-[#f8fafc] p-4 sm:p-6 overflow-y-auto">
              <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                onInput={(e) => {
                  setHtmlDraft(e.currentTarget.innerHTML);
                  setDirty(true);
                }}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                    e.preventDefault();
                    void handleSaveDoc();
                  }
                }}
                className="s360-doc-editor mx-auto max-w-3xl min-h-[460px] rounded-2xl border border-[#e6eaf0] bg-white px-6 sm:px-10 py-8 shadow-xs"
              />
            </div>

            {/* Editor Status Footer */}
            <div className="px-5 py-2 border-t border-[#e6eaf0] bg-white flex items-center justify-between text-[11px] text-[#64748b]">
              <span>
                {model.code} &middot; {folderDraft} &middot; Press{" "}
                <kbd className="px-1.5 py-0.5 rounded bg-[#f2f4f7] font-mono text-[10px]">
                  Ctrl+S
                </kbd>{" "}
                to save
              </span>
              <span className="font-mono tabular-nums">
                {wordCount} words &middot; {plainText.length} chars
              </span>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
