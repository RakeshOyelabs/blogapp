import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import DOMPurify from "dompurify";
import api from "../api/axios";
import Menu from "../components/Menu";
import { useAuth } from "../context/AuthContext";
import { formatRelativeDate, getInitials, resolveImageUrl } from "../utils/format";

export default function Single() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchPost() {
      setLoading(true);
      setError("");
      setConfirmDelete(false);
      try {
        const res = await api.get(`/posts/${id}`);
        if (active) setPost(res.data);
      } catch (err) {
        if (active) {
          setError(err?.response?.data?.message || "Failed to load this article.");
          setPost(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchPost();
    window.scrollTo({ top: 0, behavior: "smooth" });
    return () => {
      active = false;
    };
  }, [id]);

  const handleDelete = async () => {
    setDeleting(true);
    setError("");
    try {
      await api.delete(`/posts/${id}`);
      navigate("/");
    } catch (err) {
      setError(err?.response?.data?.message || "Could not delete this post.");
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (loading) {
    return (
      <div className="page-status">
        <div className="spinner" aria-label="Loading post" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="empty-state">
        <h2>Article unavailable</h2>
        <p>{error || "We could not find the post you requested."}</p>
        <Link to="/" className="btn-outline-teal">
          Back to Home
        </Link>
      </div>
    );
  }

  const isOwner = Boolean(currentUser && Number(currentUser.id) === Number(post.user_id));
  const sanitizedContent = DOMPurify.sanitize(post.content || "");

  return (
    <div className="single">
      <article className="single__content">
        <div className="single__cover">
          <img
            src={resolveImageUrl(post.image, post.category)}
            alt={post.title}
            onError={(e) => {
              e.currentTarget.src = "/images/default-post.svg";
            }}
          />
        </div>

        <div className="single__user">
          {post.author_image ? (
            <img
              src={resolveImageUrl(post.author_image)}
              alt={post.author}
              className="single__avatar"
            />
          ) : (
            <div className="single__avatar single__avatar--fallback" aria-hidden="true">
              {getInitials(post.author)}
            </div>
          )}

          <div className="single__info">
            <span className="single__author">{post.author}</span>
            <p className="single__date">Posted {formatRelativeDate(post.created_at)}</p>
          </div>

          {isOwner && (
            <div className="single__actions">
              <Link
                to={`/edit/${post.id}`}
                state={post}
                className="single__icon-btn single__icon-btn--edit"
                title="Edit article"
                aria-label="Edit article"
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
              </Link>

              <button
                type="button"
                className="single__icon-btn single__icon-btn--delete"
                title="Delete article"
                aria-label="Delete article"
                onClick={() => setConfirmDelete(true)}
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  <path d="M10 11v6" />
                  <path d="M14 11v6" />
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                </svg>
              </button>
            </div>
          )}
        </div>

        {confirmDelete && (
          <div className="single__confirm" role="alertdialog" aria-label="Confirm deletion">
            <p>Delete this article permanently? This action cannot be undone.</p>
            <div className="single__confirm-actions">
              <button
                type="button"
                className="btn-danger"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Yes, Delete"}
              </button>
              <button
                type="button"
                className="btn-muted"
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <h1 className="single__title">{post.title}</h1>

        <div
          className="single__body"
          dangerouslySetInnerHTML={{ __html: sanitizedContent }}
        />
      </article>

      <Menu category={post.category} currentPostId={post.id} />
    </div>
  );
}
