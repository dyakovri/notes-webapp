import type { Editor } from "@tiptap/react";

interface Props {
  editor: Editor | null;
}

function Btn({
  title, active, onClick, children,
}: {
  title: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      className={"composer-action" + (active ? " active" : "")}
      onMouseDown={(e) => { e.preventDefault(); onClick(); }}
    >
      {children}
    </button>
  );
}

export default function EditorToolbar({ editor }: Props) {
  if (!editor) return null;

  return (
    <div className="composer-toolbar">
      <div className="composer-fmt-group">
        <Btn title="Heading 1" active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>
          <span style={{ fontFamily: "var(--font-serif)", fontSize: 15, fontStyle: "italic" }}>H₁</span>
        </Btn>
        <Btn title="Heading 2" active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
          <span style={{ fontFamily: "var(--font-serif)", fontSize: 14, fontStyle: "italic" }}>H₂</span>
        </Btn>
        <Btn title="Heading 3" active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
          <span style={{ fontFamily: "var(--font-serif)", fontSize: 13, fontStyle: "italic" }}>H₃</span>
        </Btn>
      </div>

      <div className="composer-fmt-group">
        <Btn title="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 2.5 h4 a2.5 2.5 0 0 1 0 5 h-4 z"/><path d="M4 7.5 h5 a2.75 2.75 0 0 1 0 5.5 h-5 z"/>
          </svg>
        </Btn>
        <Btn title="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
            <line x1="6" y1="3" x2="12" y2="3"/><line x1="4" y1="13" x2="10" y2="13"/><line x1="9" y1="3" x2="7" y2="13"/>
          </svg>
        </Btn>
      </div>

      <div className="composer-fmt-group">
        <Btn title="Bullet list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
            <line x1="2" y1="4" x2="2.1" y2="4"/><line x1="5" y1="4" x2="14" y2="4"/>
            <line x1="2" y1="8" x2="2.1" y2="8"/><line x1="5" y1="8" x2="14" y2="8"/>
            <line x1="2" y1="12" x2="2.1" y2="12"/><line x1="5" y1="12" x2="14" y2="12"/>
          </svg>
        </Btn>
        <Btn title="Task list" active={editor.isActive("taskList")} onClick={() => editor.chain().focus().toggleTaskList().run()}>
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
            <rect x="1.5" y="2.5" width="3" height="3"/><line x1="6" y1="4" x2="14" y2="4"/>
            <rect x="1.5" y="6.5" width="3" height="3"/><polyline points="2,8 3,8.8 4,7.2"/><line x1="6" y1="8" x2="14" y2="8"/>
            <rect x="1.5" y="10.5" width="3" height="3"/><line x1="6" y1="12" x2="14" y2="12"/>
          </svg>
        </Btn>
      </div>
    </div>
  );
}
