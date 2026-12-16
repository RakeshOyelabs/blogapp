import { useEffect, useRef, useState } from "react";

export default function RichTextEditor({ value, onChange, placeholder = "" }) {
  const editorRef = useRef(null);
  const [blockType, setBlockType] = useState("P");
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const savedRangeRef = useRef(null);

  useEffect(() => {
    if (
      editorRef.current &&
      document.activeElement !== editorRef.current &&
      editorRef.current.innerHTML !== (value || "")
    ) {
      editorRef.current.innerHTML = value || "";
    }
  }, [value]);

  const emitChange = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const handleCommand = (cmd, arg = null) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, arg);
    emitChange();
  };

  const handleBlockChange = (e) => {
    const tag = e.target.value;
    setBlockType(tag);
    handleCommand("formatBlock", tag);
  };

  const openLinkPrompt = () => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    }
    setLinkUrl("https://");
    setShowLinkInput((prev) => !prev);
  };

  const applyLink = () => {
    const trimmed = linkUrl.trim();
    if (trimmed && /^https?:\/\//i.test(trimmed)) {
      editorRef.current?.focus();
      if (savedRangeRef.current) {
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(savedRangeRef.current);
      }
      document.execCommand("createLink", false, trimmed);
      emitChange();
    }
    setShowLinkInput(false);
    setLinkUrl("");
  };

  return (
    <div className="rich-editor">
      <div className="rich-editor__toolbar" role="toolbar" aria-label="Text formatting">
        <select
          className="rich-editor__select"
          value={blockType}
          onChange={handleBlockChange}
          aria-label="Text style"
        >
          <option value="P">Normal</option>
          <option value="H1">Heading 1</option>
          <option value="H2">Heading 2</option>
          <option value="H3">Heading 3</option>
          <option value="BLOCKQUOTE">Quote</option>
        </select>

        <span className="rich-editor__divider" aria-hidden="true" />

        <button
          type="button"
          className="rich-editor__btn"
          title="Bold"
          onMouseDown={(e) => {
            e.preventDefault();
            handleCommand("bold");
          }}
        >
          <strong>B</strong>
        </button>

        <button
          type="button"
          className="rich-editor__btn"
          title="Italic"
          onMouseDown={(e) => {
            e.preventDefault();
            handleCommand("italic");
          }}
        >
          <em>I</em>
        </button>

        <button
          type="button"
          className="rich-editor__btn"
          title="Underline"
          onMouseDown={(e) => {
            e.preventDefault();
            handleCommand("underline");
          }}
        >
          <span style={{ textDecoration: "underline" }}>U</span>
        </button>

        <button
          type="button"
          className="rich-editor__btn"
          title="Insert Link"
          onMouseDown={(e) => {
            e.preventDefault();
            openLinkPrompt();
          }}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
        </button>

        <span className="rich-editor__divider" aria-hidden="true" />

        <button
          type="button"
          className="rich-editor__btn"
          title="Ordered List"
          onMouseDown={(e) => {
            e.preventDefault();
            handleCommand("insertOrderedList");
          }}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="10" y1="6" x2="21" y2="6" />
            <line x1="10" y1="12" x2="21" y2="12" />
            <line x1="10" y1="18" x2="21" y2="18" />
            <path d="M4 6h1v4" />
            <path d="M4 10h2" />
            <path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" />
          </svg>
        </button>

        <button
          type="button"
          className="rich-editor__btn"
          title="Bulleted List"
          onMouseDown={(e) => {
            e.preventDefault();
            handleCommand("insertUnorderedList");
          }}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="9" y1="6" x2="20" y2="6" />
            <line x1="9" y1="12" x2="20" y2="12" />
            <line x1="9" y1="18" x2="20" y2="18" />
            <circle cx="4" cy="6" r="1" fill="currentColor" />
            <circle cx="4" cy="12" r="1" fill="currentColor" />
            <circle cx="4" cy="18" r="1" fill="currentColor" />
          </svg>
        </button>

        <span className="rich-editor__divider" aria-hidden="true" />

        <button
          type="button"
          className="rich-editor__btn"
          title="Clear Formatting"
          onMouseDown={(e) => {
            e.preventDefault();
            handleCommand("removeFormat");
          }}
        >
          T<sub>x</sub>
        </button>
      </div>

      {showLinkInput && (
        <div className="rich-editor__link-bar">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
            aria-label="Link URL"
          />
          <button type="button" className="btn-solid-teal" onClick={applyLink}>
            Apply
          </button>
          <button type="button" className="btn-muted" onClick={() => setShowLinkInput(false)}>
            Cancel
          </button>
        </div>
      )}

      <div
        ref={editorRef}
        className="rich-editor__area"
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={emitChange}
        aria-label="Article content"
      />
    </div>
  );
}
