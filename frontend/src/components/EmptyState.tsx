import { Compass } from "lucide-react";

export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Compass size={21} /></span>
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  );
}
