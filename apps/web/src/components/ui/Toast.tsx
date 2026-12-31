// Purpose: toast stack rendering (state lives in AppContext).
import type { Toast as ToastModel } from "../../state/AppContext";
export function ToastStack({ toasts, dismiss }: { toasts: ToastModel[]; dismiss: (id: string) => void }) {
  return <div className="toast-stack" aria-live="polite">
    {toasts.map((t) => (
      <div key={t.id} role="status" className={`toast glass glass-strong ${t.tone === "error" ? "toast-error" : ""}`}>
        <span aria-hidden="true">{t.tone === "error" ? "⚠" : t.tone === "info" ? "ℹ" : "✓"}</span>
        <div style={{ flex: 1 }}><strong>{t.title}</strong>{t.body && <p className="small muted" style={{ margin: 0 }}>{t.body}</p>}</div>
        <button type="button" className="icon-btn" aria-label="Dismiss notification" onClick={() => dismiss(t.id)}>✕</button>
      </div>
    ))}
  </div>;
}
