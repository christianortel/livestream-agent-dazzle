import { Pin, Save, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { db } from "@/lib/db";
import { uid } from "@/lib/utils";
import type { UserNote, VaultEntityType } from "@/types/models";

export function NoteEditor({
  entityType,
  entityId,
  notes,
}: {
  entityType: VaultEntityType;
  entityId: string;
  notes: UserNote[];
}) {
  const existing = notes.filter(
    (note) => note.entityType === entityType && note.entityId === entityId,
  );
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");

  async function createNote() {
    if (!title.trim() || !body.trim()) return;
    const now = new Date().toISOString();
    await db.notes.add({
      id: uid("note"),
      entityType,
      entityId,
      title,
      body,
      tags: tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      pinned: false,
      createdAt: now,
      updatedAt: now,
    });
    setTitle("");
    setBody("");
    setTags("");
  }

  return (
    <div className="space-y-4">
      <div className="panel space-y-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="eyebrow">Layered notes</div>
            <h3 className="text-lg font-semibold text-white">Research annotations</h3>
          </div>
          <Button onClick={() => void createNote()} size="sm">
            <Save className="mr-2 h-4 w-4" />
            Save note
          </Button>
        </div>
        <Input onChange={(event) => setTitle(event.target.value)} placeholder="Note title" value={title} />
        <Textarea onChange={(event) => setBody(event.target.value)} placeholder="Capture observations, interpretation context, source disagreements, or follow-ups." value={body} />
        <Input onChange={(event) => setTags(event.target.value)} placeholder="Tags separated by commas" value={tags} />
      </div>

      <div className="space-y-3">
        {existing.map((note) => (
          <div className="panel space-y-3 p-5" key={note.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-white">{note.title}</h4>
                  {note.pinned ? <Pin className="h-4 w-4 text-cyan-300" /> : null}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {note.tags.map((tag) => (
                    <span
                      className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] uppercase tracking-[0.18em] text-slate-400"
                      key={tag}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() =>
                    void db.notes.update(note.id, {
                      pinned: !note.pinned,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  size="icon"
                  variant="ghost"
                >
                  <Pin className="h-4 w-4" />
                </Button>
                <Button
                  onClick={() => void db.notes.delete(note.id)}
                  size="icon"
                  variant="ghost"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <p className="text-sm leading-7 text-slate-300">{note.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
