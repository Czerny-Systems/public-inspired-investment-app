// Purpose: simulated community feed — compose, like, comment, delete own
// posts. Persisted locally; every post labelled simulated.
import { useState } from "react";
import { useApp } from "../../state/AppContext";
import { GlassCard } from "../../components/ui/GlassCard";
import { GlassButton } from "../../components/ui/GlassButton";
import { Avatar } from "../../components/ui/Avatar";
import { EmptyState } from "../../components/ui/EmptyState";
import { relativeTime } from "../../utils/dates";
import { pluralize } from "../../utils/format";

const MAX_POST = 280;
export function CommunityPage() {
  const app = useApp();
  const [draft, setDraft] = useState("");
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const submitPost = () => {
    if (!draft.trim()) return;
    app.createPost(draft); setDraft(""); app.toast("Posted to the simulated feed");
  };
  return (
    <div className="page">
      <h1>Community</h1>
      <p className="muted">A simulated practice feed. People and posts are sample data or your own local practice notes — nothing leaves this device except a quiet sync to the practice API.</p>
      <GlassCard strong style={{ marginTop: "1rem" }}>
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="composer">Share a practice note (simulated feed)</label>
          <textarea id="composer" className="input" rows={3} maxLength={MAX_POST} value={draft}
            placeholder="What did you rehearse today? What would you do differently with real money?"
            onChange={(e) => setDraft(e.target.value)} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: ".7rem" }}>
          <span className="small muted" aria-live="polite">{draft.length}/{MAX_POST}</span>
          <GlassButton variant="primary" disabled={!draft.trim()} onClick={submitPost}>Post (simulated)</GlassButton>
        </div>
      </GlassCard>
      <div className="grid" style={{ marginTop: "1rem" }}>
        {app.posts.length === 0
          ? <EmptyState icon="◎" title="The simulated feed is empty" body="Write the first practice note above." />
          : app.posts.map((post) => (
            <GlassCard key={post.id}>
              <div style={{ display: "flex", gap: ".8rem", alignItems: "center" }}>
                <Avatar name={post.author} round />
                <div style={{ flex: 1 }}>
                  <strong>{post.author}</strong>{" "}
                  <span className="muted small">{post.handle} · {relativeTime(post.createdAt)} · simulated</span>
                </div>
                {post.author === app.profile.displayName && (
                  <button type="button" className="icon-btn" aria-label="Delete your post"
                    onClick={() => { app.deletePost(post.id); app.toast("Post deleted", undefined, "info"); }}>✕</button>
                )}
              </div>
              <p style={{ marginTop: ".7rem" }}>{post.text}</p>
              <div className="post-actions">
                <button type="button" aria-pressed={post.liked}
                  aria-label={`${post.liked ? "Unlike" : "Like"} post by ${post.author}, ${pluralize(post.likes, "like")}`}
                  onClick={() => app.likePost(post.id)}>{post.liked ? "♥" : "♡"} {post.likes}</button>
                <button type="button" aria-expanded={!!openComments[post.id]}
                  onClick={() => setOpenComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))}>
                  💬 {pluralize(post.comments.length, "comment")}</button>
              </div>
              {openComments[post.id] && <div>
                {post.comments.map((comment) => (
                  <div key={comment.id} className="comment">
                    <strong className="small">{comment.author}</strong>{" "}
                    <span className="muted small">{relativeTime(comment.createdAt)} · simulated</span>
                    <p style={{ margin: ".2rem 0" }}>{comment.text}</p>
                  </div>
                ))}
                <form style={{ display: "flex", gap: ".6rem", marginTop: ".7rem" }}
                  onSubmit={(e) => { e.preventDefault();
                    const text = (commentDrafts[post.id] ?? "").trim(); if (!text) return;
                    app.commentPost(post.id, text);
                    setCommentDrafts((prev) => ({ ...prev, [post.id]: "" })); }}>
                  <label className="sr-only" htmlFor={`comment-${post.id}`}>Comment on post by {post.author}</label>
                  <input id={`comment-${post.id}`} className="input" style={{ flex: 1 }}
                    placeholder="Add a practice comment…" maxLength={MAX_POST}
                    value={commentDrafts[post.id] ?? ""}
                    onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))} />
                  <GlassButton type="submit" small disabled={!(commentDrafts[post.id] ?? "").trim()}>Comment</GlassButton>
                </form>
              </div>}
            </GlassCard>
          ))}
      </div>
    </div>
  );
}
