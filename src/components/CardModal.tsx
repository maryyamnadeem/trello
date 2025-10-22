// src/components/CardModal.tsx
// Final CardModal (TypeScript + React + Tailwind)
// - Add menu (Checklist, Labels, Attachment, Members) — checklist stays in Add
// - Description only (no default/prelaunch lists under it)
// - Labels: legacy UI preserved (search, edit, create, scrollable)
// - Attachments: dropdown to add items to attachments list
// - Members: dropdown to add/select members
// - Comments: WYSIWYG editor for add/edit, inline edit/delete/save
// - No external icon library required (inline SVG icons used)
// - All dropdowns scrollable, accessible attributes where practical

import React, { useEffect, useRef, useState } from "react";
import WysiwygEditor from "./WysiwygEditor";

/* ----------------------------- Small inline icons ----------------------------- */
/* Using small SVG components to avoid external icon dependency issues */

const IconPencil = ({ className = "w-4 h-4" }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M3 21l3-1 11-11 1-3-3 1L4 20z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14 7l3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const IconPaperclip = ({ className = "w-4 h-4" }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M21 12v6a4 4 0 0 1-4 4H9a6 6 0 0 1-6-6V6a4 4 0 0 1 4-4h6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M7 7l10 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" opacity="0" />
    </svg>
);

const IconUsers = ({ className = "w-4 h-4" }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M17 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const IconCalendar = ({ className = "w-4 h-4" }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
        <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.2" />
        <path d="M16 3v4M8 3v4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
);

const IconChecklist = ({ className = "w-4 h-4" }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M9 11l2 2 4-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M21 12v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const IconClose = ({ className = "w-4 h-4" }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const IconPlus = ({ className = "w-4 h-4" }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

/* ----------------------------- Types & Helpers ----------------------------- */

interface Props {
    isOpen: boolean;
    onClose: () => void;
    initialTitle?: string;
    currentUserName?: string;
}

type Comment = {
    id: string;
    author: string;
    html: string; // stored HTML
    createdAt: number; // epoch ms
    editedAt?: number;
};

type Attachment = { id: string; name: string; type?: string };

type Member = { id: string; name: string };

const uid = (prefix = "") => `${prefix}${Math.random().toString(36).slice(2, 9)}`;

const timeAgo = (ts: number) => {
    const sec = Math.floor((Date.now() - ts) / 1000);
    if (sec < 5) return "just now";
    if (sec < 60) return `${sec}s`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h`;
    const day = Math.floor(hr / 24);
    return `${day}d`;
};

/* ------------------------------- Component -------------------------------- */

export default function CardModal({
    isOpen,
    onClose,
    initialTitle = "",
    currentUserName = "Maryam",
}: Props) {
    // Refs
    const containerRef = useRef<HTMLDivElement | null>(null);

    // Card fields
    const [title, setTitle] = useState<string>(initialTitle);
    const [descriptionHtml, setDescriptionHtml] = useState<string>("");
    const [savedDescriptionHtml, setSavedDescriptionHtml] = useState<string>("");
    const [isEditingDescription, setIsEditingDescription] = useState<boolean>(false);

    // Comments
    const [comments, setComments] = useState<Comment[]>([]);
    const [newCommentHtml, setNewCommentHtml] = useState<string>("");
    const [isAddingComment, setIsAddingComment] = useState<boolean>(false);
    const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
    const [editingCommentHtml, setEditingCommentHtml] = useState<string>("");

    // Dropdown states
    const [isAddMenuOpen, setIsAddMenuOpen] = useState<boolean>(false);
    const [isLabelMenuOpen, setIsLabelMenuOpen] = useState<boolean>(false);
    const [isAttachmentOpen, setIsAttachmentOpen] = useState<boolean>(false);
    const [isMembersOpen, setIsMembersOpen] = useState<boolean>(false);
    const [isChecklistOpen, setIsChecklistOpen] = useState<boolean>(false);

    // Attachments
    const [attachments, setAttachments] = useState<Attachment[]>([]);

    // Members
    const [members, setMembers] = useState<Member[]>([
        { id: uid("m_"), name: "Areej" },
        { id: uid("m_"), name: "Ali" },
        { id: uid("m_"), name: "Maria" },
        { id: uid("m_"), name: "Sara" },
        { id: uid("m_"), name: "Hamza" },
    ]);
    const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);

    // Labels (legacy UI preserved)
    const [labels, setLabels] = useState(
        [
            { id: uid("l_"), name: "Priority", color: "#60d394", checked: false },
            { id: uid("l_"), name: "Design", color: "#f7df1e", checked: false },
            { id: uid("l_"), name: "Backend", color: "#ffb347", checked: false },
            { id: uid("l_"), name: "Bug", color: "#ff6961", checked: false },
            { id: uid("l_"), name: "Feature", color: "#c084fc", checked: false },
            { id: uid("l_"), name: "Frontend", color: "#60a5fa", checked: false },
        ] as { id: string; name?: string; color: string; checked?: boolean }[]
    );

    // Label editing local state
    const [editingLabelId, setEditingLabelId] = useState<string | null>(null);
    const [editingLabelName, setEditingLabelName] = useState<string>("");

    // Checklist templates (used only for copying items when creating checklists)
    const [checklistTemplates, setChecklistTemplates] = useState(
        [
            { id: uid("ct_"), title: "Bug triage", items: ["Reproduce", "Fix", "QA"] },
            { id: uid("ct_"), title: "Release", items: ["Changelog", "Tag", "Deploy"] },
        ] as { id: string; title: string; items: string[] }[]
    );

    // Checklist creation form
    const [checklistTitle, setChecklistTitle] = useState<string>("Checklist");
    const [selectedChecklistTemplate, setSelectedChecklistTemplate] = useState<string | null>(null);

    /* ------------------------- Outside-click & keyboard ------------------------ */
    useEffect(() => {
        if (!isOpen) return;
        const onDocMouseDown = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                // Close menus + modal
                setIsAddMenuOpen(false);
                setIsLabelMenuOpen(false);
                setIsAttachmentOpen(false);
                setIsMembersOpen(false);
                setIsChecklistOpen(false);
                onClose();
            }
        };

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setIsAddMenuOpen(false);
                setIsLabelMenuOpen(false);
                setIsAttachmentOpen(false);
                setIsMembersOpen(false);
                setIsChecklistOpen(false);
                onClose();
            }
        };

        document.addEventListener("mousedown", onDocMouseDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("mousedown", onDocMouseDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [isOpen, onClose]);

    /* ------------------------------ Label helpers ----------------------------- */
    const toggleLabel = (id: string) => {
        setLabels((prev) => prev.map((l) => (l.id === id ? { ...l, checked: !l.checked } : l)));
    };

    const createLabel = (name = "New label", color = "#b0b0b0") => {
        setLabels((prev) => [{ id: uid("l_"), name, color, checked: false }, ...prev]);
    };

    const saveEditedLabel = () => {
        if (!editingLabelId) return;
        setLabels((prev) => prev.map((l) => (l.id === editingLabelId ? { ...l, name: editingLabelName } : l)));
        setEditingLabelId(null);
        setEditingLabelName("");
    };

    const deleteLabel = (id: string) => {
        setLabels((prev) => prev.filter((l) => l.id !== id));
    };

    /* ---------------------------- Attachment helpers -------------------------- */
    const addAttachment = (name: string, type = "file") => {
        setAttachments((prev) => [{ id: uid("a_"), name, type }, ...prev]);
        setIsAttachmentOpen(false);
    };

    const removeAttachment = (id: string) => {
        setAttachments((prev) => prev.filter((a) => a.id !== id));
    };

    /* ------------------------------ Members helpers --------------------------- */
    const toggleMember = (id: string) => {
        setSelectedMemberIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const inviteMember = (name: string) => {
        if (!name.trim()) return;
        const m = { id: uid("m_"), name: name.trim() };
        setMembers((prev) => [m, ...prev]);
        setSelectedMemberIds((prev) => [m.id, ...prev]);
    };

    /* ----------------------------- Comment helpers --------------------------- */
    const addComment = () => {
        if (!newCommentHtml || newCommentHtml.trim() === "") return;
        const c: Comment = {
            id: uid("c_"),
            author: currentUserName || "Unknown",
            html: newCommentHtml,
            createdAt: Date.now(),
        };
        setComments((p) => [c, ...p]);
        setNewCommentHtml("");
        setIsAddingComment(false);
    };

    const startEditComment = (id: string) => {
        const c = comments.find((x) => x.id === id);
        if (!c) return;
        setEditingCommentId(id);
        setEditingCommentHtml(c.html);
    };

    const saveEditedComment = () => {
        if (!editingCommentId) return;
        setComments((prev) => prev.map((c) => (c.id === editingCommentId ? { ...c, html: editingCommentHtml, editedAt: Date.now() } : c)));
        setEditingCommentId(null);
        setEditingCommentHtml("");
    };

    const deleteComment = (id: string) => {
        setComments((prev) => prev.filter((c) => c.id !== id));
        if (editingCommentId === id) {
            setEditingCommentId(null);
            setEditingCommentHtml("");
        }
    };

    /* --------------------------- Checklist helpers --------------------------- */
    const createChecklistFromTemplate = (title?: string, templateId?: string | null) => {
        // This modal no longer renders checklists under description (user asked to remove),
        // but we keep template logic so the Add > Checklist action can use it if needed.
        // For now, we simulate adding a checklist template to a console or internal store.
        const t = checklistTemplates.find((ct) => ct.id === templateId);
        // Example: show an alert or call API — here we simply close the menu.
        setIsChecklistOpen(false);
        setIsAddMenuOpen(false);
        // you can replace this with real checklist creation logic later
        if (t) {
            // we just show a temporary notification - replace with real behavior
            // eslint-disable-next-line no-console
            console.log("Create checklist:", title || "Checklist", "from", t.title);
        } else {
            // eslint-disable-next-line no-console
            console.log("Create checklist:", title || "Checklist", "no template");
        }
    };

    /* ---------------------------- Description save --------------------------- */
    const saveDescription = () => {
        setSavedDescriptionHtml(descriptionHtml);
        setIsEditingDescription(false);
    };

    const cancelDescriptionEdit = () => {
        setDescriptionHtml(savedDescriptionHtml);
        setIsEditingDescription(false);
    };

    /* ------------------------------- Render JSX ----------------------------- */
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
            <div
                ref={containerRef}
                role="dialog"
                aria-modal="true"
                aria-label="Card details"
                className="w-[960px] max-w-[98%] text-slate-100 rounded-lg shadow-2xl grid grid-cols-12 overflow-hidden"
            >
                {/* LEFT COLUMN: main card */}
                <div className="col-span-8 p-6 border-r border-slate-800 bg-[#242528] overflow-y-auto max-h-[90vh]">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                            <input
                                className="bg-transparent text-2xl font-semibold outline-none w-full placeholder:text-slate-500"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Card title"
                                aria-label="Card title"
                            />
                            <div className="text-sm text-slate-400 mt-1">in This Week</div>
                        </div>

                        <div>
                            <button
                                onClick={onClose}
                                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 rounded text-slate-200"
                                aria-label="Close card"
                            >
                                Close
                            </button>
                        </div>
                    </div>

                    {/* Buttons row: Add, Labels, Checklist, Attachment, Members */}
                    <div className="mt-4 flex gap-2 relative">
                        {/* + Add */}
                        <div className="relative">
                            <button
                                onClick={() => {
                                    setIsAddMenuOpen((p) => !p);
                                    setIsLabelMenuOpen(false);
                                    setIsAttachmentOpen(false);
                                    setIsMembersOpen(false);
                                    setIsChecklistOpen(false);
                                }}
                                className="px-3 py-1 rounded bg-slate-800 text-slate-200 text-sm hover:bg-slate-700"
                                aria-expanded={isAddMenuOpen}
                                aria-controls="add-menu"
                            >
                                <div className="flex items-center gap-2">
                                    <IconPlus /> <span>+ Add</span>
                                </div>
                            </button>

                            {isAddMenuOpen && (
                                <div
                                    id="add-menu"
                                    className="absolute top-10 left-0 w-64 bg-[#1f1f1f] rounded-lg shadow-lg border border-slate-700 z-50 max-h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900"
                                >
                                    <div className="text-slate-300 text-sm font-semibold p-3 border-b border-slate-700">Add to card</div>
                                    <ul className="text-sm text-slate-300">
                                        <li
                                            className="px-4 py-2 hover:bg-slate-700 cursor-pointer flex items-center justify-between"
                                            onClick={() => {
                                                setIsLabelMenuOpen(true);
                                                setIsAddMenuOpen(false);
                                            }}
                                            role="menuitem"
                                        >
                                            <div className="flex items-center gap-2">
                                                <IconPencil /> <span>Labels</span>
                                            </div>
                                        </li>

                                        <li
                                            className="px-4 py-2 hover:bg-slate-700 cursor-pointer flex items-center justify-between"
                                            onClick={() => {
                                                setIsChecklistOpen(true);
                                                setIsAddMenuOpen(false);
                                            }}
                                            role="menuitem"
                                        >
                                            <div className="flex items-center gap-2">
                                                <IconChecklist /> <span>Checklist</span>
                                            </div>
                                        </li>

                                        <li
                                            className="px-4 py-2 hover:bg-slate-700 cursor-pointer flex items-center justify-between"
                                            onClick={() => {
                                                setIsMembersOpen(true);
                                                setIsAddMenuOpen(false);
                                            }}
                                            role="menuitem"
                                        >
                                            <div className="flex items-center gap-2">
                                                <IconUsers /> <span>Members</span>
                                            </div>
                                        </li>

                                        <li
                                            className="px-4 py-2 hover:bg-slate-700 cursor-pointer flex items-center justify-between"
                                            onClick={() => {
                                                setIsAttachmentOpen(true);
                                                setIsAddMenuOpen(false);
                                            }}
                                            role="menuitem"
                                        >
                                            <div className="flex items-center gap-2">
                                                <IconPaperclip /> <span>Attachment</span>
                                            </div>
                                        </li>
                                    </ul>
                                </div>
                            )}
                        </div>

                        {/* Labels - legacy UI */}
                        <div className="relative">
                            <button
                                onClick={() => {
                                    setIsLabelMenuOpen((p) => !p);
                                    setIsAddMenuOpen(false);
                                    setIsAttachmentOpen(false);
                                    setIsMembersOpen(false);
                                }}
                                className="px-3 py-1 rounded bg-slate-800 text-slate-200 text-sm hover:bg-slate-700 flex items-center gap-2"
                                aria-expanded={isLabelMenuOpen}
                                aria-controls="labels-menu"
                            >
                                Labels
                            </button>

                            {isLabelMenuOpen && (
                                <div
                                    id="labels-menu"
                                    className="absolute top-10 left-0 w-72 bg-[#1f1f1f] rounded-lg shadow-lg border border-slate-700 z-50 p-3 max-h-72 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900"
                                    role="dialog"
                                >
                                    <div className="flex justify-between items-center mb-2">
                                        <h3 className="text-sm font-semibold">Labels</h3>
                                        <button onClick={() => setIsLabelMenuOpen(false)} className="text-slate-400 hover:text-slate-200" aria-label="Close labels">
                                            <IconClose />
                                        </button>
                                    </div>

                                    <input type="text" placeholder="Search labels..." className="w-full mb-3 px-2 py-1 text-sm rounded bg-[#111] border border-slate-700 text-slate-200 outline-none" />

                                    <div className="space-y-2">
                                        {labels.map((l) => (
                                            <div key={l.id} className="flex items-center justify-between rounded px-2 py-1">
                                                <div className="flex items-center gap-2">
                                                    <input type="checkbox" checked={!!l.checked} onChange={() => {
                                                        setLabels((prev) => prev.map((x) => x.id === l.id ? { ...x, checked: !x.checked } : x));
                                                    }} className="w-4 h-4 accent-blue-500" />
                                                    <div className="h-7 rounded-md px-3 flex items-center text-sm font-medium" style={{ backgroundColor: l.color }}>
                                                        <span className="text-[11px] text-slate-900 px-1">{l.name}</span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2">
                                                    <button onClick={() => { setEditingLabelId(l.id); setEditingLabelName(l.name || ""); }} className="p-1 rounded hover:bg-slate-700 text-slate-300" aria-label={`Edit label ${l.name}`}>
                                                        <IconPencil />
                                                    </button>
                                                    <button onClick={() => setLabels((prev) => prev.filter((x) => x.id !== l.id))} className="p-1 rounded hover:bg-slate-700 text-rose-400" aria-label={`Delete label ${l.name}`}>
                                                        {/* small trash - reuse close icon rotated */}
                                                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M3 6h18M8 6v12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* edit label inline */}
                                    {editingLabelId && (
                                        <div className="mt-3 p-2 border border-slate-700 rounded bg-[#111]">
                                            <div className="text-xs text-slate-400 mb-1">Edit label</div>
                                            <input value={editingLabelName} onChange={(e) => setEditingLabelName(e.target.value)} className="w-full px-2 py-1 rounded bg-transparent border border-slate-700 text-slate-200 outline-none" placeholder="Label name" />
                                            <div className="mt-2 flex gap-2">
                                                <button onClick={() => { saveEditedLabel(); }} className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded text-sm">Save</button>
                                                <button onClick={() => { setEditingLabelId(null); setEditingLabelName(""); }} className="bg-slate-700 hover:bg-slate-600 px-3 py-1 rounded text-sm">Cancel</button>
                                            </div>
                                        </div>
                                    )}

                                    <div className="mt-3 grid grid-cols-2 gap-2">
                                        <button onClick={() => createLabel("New label", "#b0b0b0")} className="w-full bg-slate-700 hover:bg-slate-600 text-sm py-2 rounded">Create new</button>
                                        <button onClick={() => alert("Enable colorblind-friendly mode (placeholder)")} className="w-full bg-slate-800 hover:bg-slate-700 text-sm py-2 rounded">Colorblind mode</button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Checklist quick popup (from Add) */}
                        <div className="relative">
                            <button
                                onClick={() => {
                                    setIsChecklistOpen((p) => !p);
                                    setIsAddMenuOpen(false);
                                    setIsLabelMenuOpen(false);
                                }}
                                className="px-3 py-1 rounded bg-slate-800 text-slate-200 text-sm hover:bg-slate-700"
                                aria-expanded={isChecklistOpen}
                            >
                                Checklist
                            </button>

                            {isChecklistOpen && (
                                <div className="absolute top-10 left-0 w-80 bg-[#1f1f1f] rounded-lg shadow-lg border border-slate-700 z-50 p-3 max-h-[360px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900">
                                    <div className="flex justify-between items-center mb-2">
                                        <h3 className="text-sm font-semibold">Add checklist</h3>
                                        <button onClick={() => setIsChecklistOpen(false)} className="text-slate-400 hover:text-slate-200"><IconClose /></button>
                                    </div>

                                    <label className="text-xs text-slate-400">Title</label>
                                    <input value={checklistTitle} onChange={(e) => setChecklistTitle(e.target.value)} className="w-full mt-1 mb-3 px-2 py-2 rounded bg-[#111] border border-slate-700 text-slate-200 outline-none" placeholder="Checklist name" />

                                    <label className="text-xs text-slate-400">Copy items from…</label>
                                    <div className="mt-1 max-h-40 overflow-y-auto rounded border border-slate-700">
                                        <ul className="divide-y divide-slate-700">
                                            <li key="none" className="px-3 py-2 cursor-pointer hover:bg-slate-700 text-slate-300" onClick={() => setSelectedChecklistTemplate(null)}>(none)</li>
                                            {checklistTemplates.map((t) => (
                                                <li key={t.id} className="px-3 py-2 cursor-pointer hover:bg-slate-700 flex justify-between items-center text-slate-300" onClick={() => setSelectedChecklistTemplate(t.id)}>
                                                    <div>
                                                        <div className="font-medium text-sm">{t.title}</div>
                                                        <div className="text-xs text-slate-400">{t.items.length} items</div>
                                                    </div>
                                                    <div className="text-slate-400 text-xs">{selectedChecklistTemplate === t.id ? "✓" : ""}</div>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div className="mt-3 flex gap-2">
                                        <button onClick={() => { createChecklistFromTemplate(checklistTitle, selectedChecklistTemplate); }} className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-2 rounded text-sm">Add</button>
                                        <button onClick={() => { setIsChecklistOpen(false); setSelectedChecklistTemplate(null); }} className="px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded text-sm">Cancel</button>
                                    </div>

                                    <div className="mt-4 border-t border-slate-700 pt-3 text-slate-400 text-sm">
                                        Recently used:
                                        <ul className="mt-2 space-y-1">
                                            {checklistTemplates.slice(0, 6).map((c) => (
                                                <li key={c.id} className="px-2 py-1 rounded hover:bg-slate-700 cursor-pointer">{c.title}</li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Attachment dropdown */}
                        <div className="relative">
                            <button
                                onClick={() => {
                                    setIsAttachmentOpen((p) => !p);
                                    setIsAddMenuOpen(false);
                                    setIsLabelMenuOpen(false);
                                }}
                                className="px-3 py-1 rounded bg-slate-800 text-slate-200 text-sm hover:bg-slate-700"
                            >
                                Attachment
                            </button>

                            {isAttachmentOpen && (
                                <div className="absolute top-10 left-0 w-72 bg-[#1f1f1f] rounded-lg shadow-lg border border-slate-700 z-50 p-3 max-h-72 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900">
                                    <div className="flex justify-between items-center mb-2">
                                        <h3 className="text-sm font-semibold">Attachments</h3>
                                        <button onClick={() => setIsAttachmentOpen(false)} className="text-slate-400 hover:text-slate-200"><IconClose /></button>
                                    </div>

                                    <div className="space-y-2">
                                        <button onClick={() => addAttachment("uploaded-file.pdf", "file")} className="flex items-center gap-2 w-full px-3 py-2 rounded bg-slate-700 hover:bg-slate-600">
                                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none"><path d="M3 7v10a2 2 0 0 0 2 2h14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                            Upload file
                                        </button>

                                        <button onClick={() => {
                                            const url = prompt("Paste URL to attach:");
                                            if (url) addAttachment(url, "link");
                                        }} className="flex items-center gap-2 w-full px-3 py-2 rounded bg-slate-700 hover:bg-slate-600">
                                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none"><path d="M10 14a3 3 0 0 1 0-6h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                            Add link
                                        </button>

                                        <button onClick={() => addAttachment("image.png", "image")} className="flex items-center gap-2 w-full px-3 py-2 rounded bg-slate-700 hover:bg-slate-600">
                                            <IconPaperclip /> Attach image
                                        </button>
                                    </div>

                                    <div className="mt-3 border-t border-slate-700 pt-3 text-slate-400 text-sm">
                                        Current attachments:
                                        <ul className="mt-2 space-y-2">
                                            {attachments.length === 0 ? (
                                                <li className="text-slate-500 text-sm">No attachments</li>
                                            ) : (
                                                attachments.map((a) => (
                                                    <li key={a.id} className="flex items-center justify-between bg-[#111] px-2 py-1 rounded">
                                                        <div className="flex items-center gap-2">
                                                            <IconPaperclip /> <span className="text-sm">{a.name}</span>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <button onClick={() => removeAttachment(a.id)} className="text-rose-400 p-1 rounded hover:bg-slate-700">Remove</button>
                                                            <button onClick={() => alert("Download placeholder")} className="text-slate-400 p-1 rounded hover:bg-slate-700">Download</button>
                                                        </div>
                                                    </li>
                                                ))
                                            )}
                                        </ul>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Members dropdown */}
                        <div className="relative">
                            <button
                                onClick={() => {
                                    setIsMembersOpen((p) => !p);
                                    setIsAddMenuOpen(false);
                                    setIsLabelMenuOpen(false);
                                }}
                                className="px-3 py-1 rounded bg-slate-800 text-slate-200 text-sm hover:bg-slate-700"
                            >
                                Members
                            </button>

                            {isMembersOpen && (
                                <div className="absolute top-10 left-0 w-64 bg-[#1f1f1f] rounded-lg shadow-lg border border-slate-700 z-50 p-3 max-h-72 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900">
                                    <div className="flex justify-between items-center mb-2">
                                        <h3 className="text-sm font-semibold">Members</h3>
                                        <button onClick={() => setIsMembersOpen(false)} className="text-slate-400 hover:text-slate-200"><IconClose /></button>
                                    </div>

                                    <div className="space-y-2">
                                        {members.map((m) => (
                                            <label key={m.id} className="flex items-center justify-between px-1 py-1 rounded hover:bg-slate-700 cursor-pointer">
                                                <div className="flex items-center gap-2">
                                                    <input type="checkbox" checked={selectedMemberIds.includes(m.id)} onChange={() => toggleMember(m.id)} className="w-4 h-4 accent-blue-500" />
                                                    <span className="text-sm">{m.name}</span>
                                                </div>
                                                <div className="text-xs text-slate-400">{selectedMemberIds.includes(m.id) ? "Added" : ""}</div>
                                            </label>
                                        ))}
                                    </div>

                                    <div className="mt-3 flex gap-2">
                                        <input placeholder="Invite member..." className="flex-1 px-2 py-1 rounded bg-[#111] border border-slate-700 text-slate-200 outline-none" onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                const val = (e.target as HTMLInputElement).value.trim();
                                                if (val) {
                                                    inviteMember(val);
                                                    (e.target as HTMLInputElement).value = "";
                                                }
                                            }
                                        }} />
                                        <button onClick={() => alert("Invite placeholder: press Enter in input to invite")} className="px-3 py-1 bg-blue-600 hover:bg-blue-500 rounded text-white">Invite</button>
                                    </div>
                                </div>
                            )}
                        </div>

                    </div>

                    {/* Description */}
                    <div className="mt-5">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm text-slate-400">Description</h3>
                            <div className="text-sm text-slate-500">Formatting help</div>
                        </div>

                        <div className="mt-3">
                            {isEditingDescription ? (
                                <>
                                    <div className="ql-wrapper border border-blue-500 rounded">
                                        <WysiwygEditor value={descriptionHtml} onChange={setDescriptionHtml} placeholder="Write a description..." className="min-h-[160px]" autoFocus />
                                    </div>
                                    <div className="mt-3 flex items-center gap-3">
                                        <button onClick={saveDescription} className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded">Save</button>
                                        <button onClick={cancelDescriptionEdit} className="bg-slate-700 hover:bg-slate-600 px-3 py-1 rounded text-slate-200">Cancel</button>
                                    </div>
                                </>
                            ) : (
                                <div onClick={() => setIsEditingDescription(true)} className="mt-3 p-4 bg-[#161616] rounded border border-transparent hover:border-blue-500 cursor-pointer min-h-[140px]" dangerouslySetInnerHTML={{ __html: savedDescriptionHtml && savedDescriptionHtml.trim() !== "" ? savedDescriptionHtml : "<p class='text-slate-500'>Add a description...</p>" }} />
                            )}
                        </div>
                    </div>

                    {/* NOTE: Per your request we removed the "default/prelaunch" checklist area that used to appear under Description.
              All checklist interactions are available via the Add menu (Checklist), which you asked to stay at the top.
              This keeps the description area clean per your instruction. */}

                </div>

                {/* RIGHT COLUMN: Comments & Activity */}
                <div className="col-span-4 p-6 bg-[#18191a] overflow-y-auto max-h-[90vh]">
                    <div className="flex items-center justify-between">
                        <h4 className="font-semibold">Comments and activity</h4>
                        <button className="text-sm px-3 py-1 bg-slate-800 rounded hover:bg-slate-700">Show details</button>
                    </div>

                    {/* Add comment (original style) */}
                    <div className="mt-4">
                        {!isAddingComment ? (
                            <div onClick={() => setIsAddingComment(true)} className="p-3 bg-[#111111] rounded text-slate-400 border border-transparent hover:border-blue-500 cursor-pointer">Add a comment...</div>
                        ) : (
                            <>
                                <div className="ql-wrapper border border-blue-500 rounded">
                                    <WysiwygEditor value={newCommentHtml} onChange={setNewCommentHtml} placeholder="Write a comment..." className="min-h-[90px] text-white" autoFocus />
                                </div>
                                <div className="mt-2 flex items-center gap-2">
                                    <button onClick={addComment} className="bg-blue-600 hover:bg-blue-500 px-3 py-1 rounded text-white disabled:opacity-60" disabled={!newCommentHtml || newCommentHtml.trim() === ""}>Save</button>
                                    <button onClick={() => { setIsAddingComment(false); setNewCommentHtml(""); }} className="bg-slate-700 hover:bg-slate-600 px-3 py-1 rounded text-slate-200">Cancel</button>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Comments list */}
                    <div className="mt-5 space-y-4 max-h-[45vh] overflow-auto pr-2">
                        {comments.length === 0 && <div className="text-slate-500 text-sm">No comments yet.</div>}
                        {comments.map((c) => {
                            const isEditing = editingCommentId === c.id;
                            return (
                                <div key={c.id} className="flex gap-3">
                                    <div className="h-9 w-9 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
                                        {c.author.split(" ").map((s) => s[0]).slice(0, 2).join("")}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <div className="text-sm">
                                                    <strong>{c.author}</strong>{" "}
                                                    <span className="text-slate-500 text-xs ml-2">{timeAgo(c.createdAt)}</span>
                                                    {c.editedAt && <span className="text-slate-500 text-xs ml-2">(edited)</span>}
                                                </div>

                                                {isEditing ? (
                                                    <>
                                                        <div className="mt-2 ql-wrapper border border-blue-500 rounded">
                                                            <WysiwygEditor value={editingCommentHtml} onChange={setEditingCommentHtml} className="min-h-[80px]" autoFocus />
                                                        </div>
                                                        <div className="mt-2 flex gap-2">
                                                            <button onClick={saveEditedComment} className="px-3 py-1 bg-blue-600 rounded text-white">Save</button>
                                                            <button onClick={() => { setEditingCommentId(null); setEditingCommentHtml(""); }} className="px-3 py-1 bg-slate-700 rounded text-slate-200">Cancel</button>
                                                        </div>
                                                    </>
                                                ) : (
                                                    <>
                                                        <div className="mt-2 p-3 bg-[#111111] rounded cursor-pointer hover:border hover:border-blue-500" dangerouslySetInnerHTML={{ __html: c.html }} onClick={() => startEditComment(c.id)} />
                                                        <div className="mt-1 text-xs text-slate-500 flex gap-3">
                                                            <button onClick={() => startEditComment(c.id)} className="hover:underline">Edit</button>
                                                            <button onClick={() => deleteComment(c.id)} className="hover:underline text-rose-400">Delete</button>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Attachments summary */}
                    <div className="mt-6">
                        <h5 className="text-sm text-slate-300 mb-2">Attachments</h5>
                        <div className="space-y-2">
                            {attachments.length === 0 ? (
                                <div className="text-slate-500 text-sm">No attachments</div>
                            ) : (
                                attachments.map((a) => (
                                    <div key={a.id} className="flex items-center justify-between bg-[#111111] px-3 py-2 rounded">
                                        <div className="flex items-center gap-2">
                                            <IconPaperclip /> <span className="text-sm">{a.name}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button onClick={() => removeAttachment(a.id)} className="text-rose-400 p-1 rounded hover:bg-slate-700">Remove</button>
                                            <button onClick={() => alert("Download placeholder")} className="text-slate-400 p-1 rounded hover:bg-slate-700">Download</button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Members summary */}
                    <div className="mt-6">
                        <h5 className="text-sm text-slate-300 mb-2">Members</h5>
                        <div className="flex flex-wrap gap-2">
                            {members.map((m) => (
                                <div key={m.id} className={`px-3 py-1 rounded ${selectedMemberIds.includes(m.id) ? "bg-blue-600 text-white" : "bg-[#111] text-slate-200"}`}>
                                    {m.name}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="mt-6 text-slate-500 text-sm">
                        {currentUserName} added this card to <strong>This Week</strong>.
                    </div>
                </div>
            </div>
        </div>
    );
}
