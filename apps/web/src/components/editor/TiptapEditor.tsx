"use client";

import { useEffect, useRef } from "react";
import { useEditor, EditorContent, BubbleMenu } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Link from "@tiptap/extension-link";
import { Markdown } from "tiptap-markdown";
import {
  Bold,
  Italic,
  Strikethrough,
  Code,
  Heading2,
  Heading3,
  List,
  ListTodo,
  Quote,
  Undo2,
  Redo2,
  Link as LinkIcon,
} from "lucide-react";

interface TiptapEditorProps {
  content: string;
  onChange: (markdown: string, plainText: string) => void;
  placeholder?: string;
  editable?: boolean;
}

export function TiptapEditor({
  content,
  onChange,
  placeholder = "Write your thoughts, ideas, or markdown here...",
  editable = true,
}: TiptapEditorProps) {
  const isUpdatingFromPropRef = useRef(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Markdown.configure({
        html: true,
        transformPastedText: true,
        transformCopiedText: true,
      }),
      Placeholder.configure({
        placeholder,
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: "noopener noreferrer",
          target: "_blank",
        },
      }),
    ],
    content,
    editable,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      if (isUpdatingFromPropRef.current) return;
      const markdown =
        (editor.storage as any).markdown?.getMarkdown?.() ?? editor.getHTML();
      const plainText = editor.getText();
      onChange(markdown, plainText);
    },
  });

  useEffect(() => {
    if (!editor) return;
    const currentMarkdown =
      (editor.storage as any).markdown?.getMarkdown?.() ?? "";
    if (content !== currentMarkdown) {
      isUpdatingFromPropRef.current = true;
      editor.commands.setContent(content, false);
      isUpdatingFromPropRef.current = false;
    }
  }, [content, editor]);

  if (!editor) {
    return (
      <div className="flex-1 p-8 text-sm text-[var(--text-muted)]">
        Preparing manuscript canvas...
      </div>
    );
  }

  const setLink = () => {
    const previousUrl = editor.getAttributes("link").href;
    const url = window.prompt("Enter URL:", previousUrl);

    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  const toolClass = (active: boolean) =>
    `relative p-2 transition-colors cursor-pointer ${
      active
        ? "bg-[var(--bg-secondary)] text-[var(--text-primary)] after:content-[''] after:absolute after:inset-x-1 after:bottom-0 after:h-[2px] after:bg-[var(--text-primary)] dark:after:bg-[var(--accent-lime)]"
        : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]/60"
    }`;

  return (
    <div className="relative flex flex-col flex-1 h-full overflow-hidden">
      {/* Hairline Formatting Bar */}
      <div className="flex items-center gap-0.5 px-5 sm:px-8 py-1.5 border-b border-[var(--border)] bg-[var(--bg-primary)] shrink-0 overflow-x-auto">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={toolClass(editor.isActive("bold"))}
          title="Bold (Cmd+B)"
          aria-label="Bold"
        >
          <Bold className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={toolClass(editor.isActive("italic"))}
          title="Italic (Cmd+I)"
          aria-label="Italic"
        >
          <Italic className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          className={toolClass(editor.isActive("strike"))}
          title="Strikethrough"
          aria-label="Strikethrough"
        >
          <Strikethrough className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCode().run()}
          className={toolClass(editor.isActive("code"))}
          title="Inline Code"
          aria-label="Inline Code"
        >
          <Code className="w-4 h-4" />
        </button>

        <span className="w-[1px] h-4 bg-[var(--border)] mx-1.5" aria-hidden="true" />

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={toolClass(editor.isActive("heading", { level: 2 }))}
          title="Heading 2"
          aria-label="Heading 2"
        >
          <Heading2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={toolClass(editor.isActive("heading", { level: 3 }))}
          title="Heading 3"
          aria-label="Heading 3"
        >
          <Heading3 className="w-4 h-4" />
        </button>

        <span className="w-[1px] h-4 bg-[var(--border)] mx-1.5" aria-hidden="true" />

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={toolClass(editor.isActive("bulletList"))}
          title="Bullet List"
          aria-label="Bullet List"
        >
          <List className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleTaskList().run()}
          className={toolClass(editor.isActive("taskList"))}
          title="Task List"
          aria-label="Task List"
        >
          <ListTodo className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={toolClass(editor.isActive("blockquote"))}
          title="Blockquote"
          aria-label="Blockquote"
        >
          <Quote className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={setLink}
          className={toolClass(editor.isActive("link"))}
          title="Insert Link"
          aria-label="Insert Link"
        >
          <LinkIcon className="w-4 h-4" />
        </button>

        <div className="flex-1" />

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 transition-colors cursor-pointer"
            title="Undo"
            aria-label="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 transition-colors cursor-pointer"
            title="Redo"
            aria-label="Redo"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sharp Editorial Bubble Menu */}
      {editor && (
        <BubbleMenu
          editor={editor}
          tippyOptions={{ duration: 150 }}
          className="flex items-center gap-0.5 px-1.5 py-1 bg-[var(--bg-primary)] border border-[var(--border)] shadow-[var(--preview-shadow)]"
        >
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={toolClass(editor.isActive("bold"))}
            aria-label="Bold"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={toolClass(editor.isActive("italic"))}
            aria-label="Italic"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleCode().run()}
            className={toolClass(editor.isActive("code"))}
            aria-label="Code"
          >
            <Code className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`px-2 py-1 text-xs font-serif font-medium cursor-pointer ${
              editor.isActive("heading", { level: 2 })
                ? "bg-[var(--bg-secondary)] text-[var(--text-primary)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            H2
          </button>
          <button
            type="button"
            onClick={setLink}
            className={toolClass(editor.isActive("link"))}
            aria-label="Insert Link"
          >
            <LinkIcon className="w-3.5 h-3.5" />
          </button>
        </BubbleMenu>
      )}

      {/* Archival Manuscript Reading & Writing Canvas */}
      <div className="flex-1 overflow-y-auto px-6 sm:px-10 py-8 sm:py-10 pb-24">
        <div className="max-w-2xl mx-auto">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
