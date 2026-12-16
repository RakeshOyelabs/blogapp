import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import RichTextEditor from "../components/RichTextEditor";
import { useAuth } from "../context/AuthContext";
import { CATEGORIES, resolveImageUrl } from "../utils/format";

export default function Write() {
  const { id: paramId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const searchEditId = new URLSearchParams(location.search).get("edit");
  const editId = paramId || searchEditId || location.state?.id || null;
  const isEditMode = Boolean(editId);

  const [title, setTitle] = useState(location.state?.title || "");
  const [content, setContent] = useState(location.state?.content || "");
  const [category, setCategory] = useState(location.state?.category || "art");
  const [existingImage, setExistingImage] = useState(location.state?.image || "");
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [draftNotice, setDraftNotice] = useState("");

  const [loadingPost, setLoadingPost] = useState(Boolean(editId && !location.state));
  const [unauthorized, setUnauthorized] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const draftKey = `oyelabs_blog_draft_${currentUser?.id || "anon"}_${editId || "new"}`;

  useEffect(() => {
    if (editId) return;
    try {
      const saved = localStorage.getItem(draftKey);
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (parsed.title) setTitle(parsed.title);
      if (parsed.content) setContent(parsed.content);
      if (parsed.category) setCategory(parsed.category);
    } catch {
      // Ignore malformed draft
    }
  }, [editId, draftKey]);

  useEffect(() => {
    if (!editId) return;

    if (location.state && currentUser && location.state.user_id !== currentUser.id) {
      setUnauthorized(true);
      return;
    }

    let active = true;
    async function loadPostForEdit() {
      setLoadingPost(true);
      setError("");
      try {
        const res = await api.get(`/posts/${editId}`);
        if (!active) return;
        const post = res.data;
        if (currentUser && post.user_id !== currentUser.id) {
          setUnauthorized(true);
          return;
        }
        setTitle(post.title || "");
        setContent(post.content || "");
        setCategory(post.category || "art");
        setExistingImage(post.image || "");
      } catch (err) {
        if (active) {
          setError(err?.response?.data?.message || "Failed to load article for editing.");
        }
      } finally {
        if (active) setLoadingPost(false);
      }
    }

    loadPostForEdit();
    return () => {
      active = false;
    };
  }, [editId, currentUser, location.state]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return undefined;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (selected.size > 5 * 1024 * 1024) {
      setError("Image size must be 5 MB or smaller.");
      return;
    }

    setError("");
    setFile(selected);
  };

  const uploadSelectedImage = async () => {
    if (!file) return existingImage;
    const formData = new FormData();
    formData.append("file", file);
    const res = await api.post("/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data.url;
  };

  const handleSaveDraft = () => {
    setError("");
    try {
      localStorage.setItem(draftKey, JSON.stringify({ title, content, category }));
      setDraftNotice("Saved locally");
    } catch {
      setError("Unable to save draft locally.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setDraftNotice("");

    const trimmedTitle = title.trim();
    const plainTextContent = content.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

    if (trimmedTitle.length < 3) {
      setError("Please enter a title of at least 3 characters.");
      return;
    }

    if (plainTextContent.length < 10) {
      setError("Please write at least 10 characters of article content.");
      return;
    }

    const derivedDescription =
      plainTextContent.length > 240
        ? `${plainTextContent.slice(0, 237).trim()}...`
        : plainTextContent;

    setSubmitting(true);
    try {
      const imageUrl = await uploadSelectedImage();
      const payload = {
        title: trimmedTitle,
        description: derivedDescription,
        content,
        category,
        image: imageUrl || "",
      };

      if (isEditMode) {
        const res = await api.put(`/posts/${editId}`, payload);
        localStorage.removeItem(draftKey);
        navigate(`/post/${res.data.id}`);
      } else {
        const res = await api.post("/posts", payload);
        localStorage.removeItem(draftKey);
        navigate(`/post/${res.data.id}`);
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to save article. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingPost) {
    return (
      <div className="page-status">
        <div className="spinner" aria-label="Loading article editor" />
      </div>
    );
  }

  if (unauthorized) {
    return (
      <div className="empty-state">
        <h2>Permission denied</h2>
        <p>You can only edit articles that you created.</p>
        <Link to="/" className="btn-outline-teal">
          Return Home
        </Link>
      </div>
    );
  }

  const displayedPreview = previewUrl || (existingImage ? resolveImageUrl(existingImage, category) : "");

  return (
    <form className="write" onSubmit={handleSubmit}>
      <div className="write__main">
        {error && (
          <div className="alert alert--error" role="alert">
            {error}
          </div>
        )}

        <label className="sr-only" htmlFor="post-title">
          Title
        </label>
        <input
          id="post-title"
          className="write__title-input"
          type="text"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={255}
          required
        />

        <RichTextEditor
          value={content}
          onChange={setContent}
          placeholder=""
        />
      </div>

      <aside className="write__sidebar">
        <div className="write__box">
          <h2>Publish</h2>
          <p className="write__status-line">
            <strong>Status:</strong> {draftNotice || (isEditMode ? "Published" : "Draft")}
          </p>
          <p className="write__status-line">
            <strong>Visibility:</strong> Public
          </p>

          <div className="write__upload">
            <input
              id="post-image-file"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              hidden
            />
            <label htmlFor="post-image-file" className="write__upload-label">
              {displayedPreview ? "Replace Image" : "Upload Image"}
            </label>

            {displayedPreview && (
              <div className="write__preview">
                <img src={displayedPreview} alt="Featured preview" />
                <button
                  type="button"
                  className="write__remove-img"
                  onClick={() => {
                    setFile(null);
                    setExistingImage("");
                  }}
                >
                  Remove image
                </button>
              </div>
            )}
          </div>

          <div className="write__buttons">
            <button
              type="button"
              className="btn-outline-teal btn-outline-teal--sm"
              onClick={handleSaveDraft}
              disabled={submitting}
            >
              Save as a draft
            </button>
            <button type="submit" className="btn-solid-teal btn-solid-teal--sm" disabled={submitting}>
              {submitting
                ? isEditMode
                  ? "Updating..."
                  : "Publishing..."
                : isEditMode
                ? "Update"
                : "Publish"}
            </button>
          </div>
        </div>

        <div className="write__box">
          <h2>Category</h2>
          <div className="write__categories">
            {CATEGORIES.map((item) => (
              <label key={item.key} className="write__cat-option">
                <input
                  type="radio"
                  name="category"
                  value={item.key}
                  checked={category === item.key}
                  onChange={(e) => setCategory(e.target.value)}
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      </aside>
    </form>
  );
}
