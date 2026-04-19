import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import { Markdown } from "tiptap-markdown";
import EditorToolbar from "./Toolbar";

interface NoteEditorProps {
  content: string;
  onChange: (markdown: string) => void;
  autoFocus?: boolean;
  minHeight?: number;
}

export function getEditorMarkdown(editor: Editor): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (editor.storage as any).markdown?.getMarkdown() ?? editor.getText();
}

export default function NoteEditor({ content, onChange, autoFocus, minHeight = 140 }: NoteEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      TaskList,
      TaskItem.configure({ nested: true }),
      Markdown,
    ],
    content,
    autofocus: autoFocus ? "end" : false,
    onUpdate({ editor }) {
      onChange(getEditorMarkdown(editor));
    },
  });

  if (!editor) return null;

  return (
    <div className="note-editor">
      <EditorContent
        editor={editor}
        className="note-editor-content"
        style={{ minHeight }}
      />
      <EditorToolbar editor={editor} />
    </div>
  );
}
