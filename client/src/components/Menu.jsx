import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { resolveImageUrl } from "../utils/format";

export default function Menu({ category, currentPostId, title = "Other posts you may like" }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function fetchRecommended() {
      setLoading(true);
      try {
        const res = await api.get("/posts/recommended", {
          params: {
            cat: category || "",
            excludeId: currentPostId || 0,
            limit: 4,
          },
        });
        if (active) setPosts(res.data || []);
      } catch {
        if (active) setPosts([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchRecommended();
    return () => {
      active = false;
    };
  }, [category, currentPostId]);

  return (
    <aside className="menu">
      <h2 className="menu__heading">{title}</h2>

      {loading ? (
        <div className="menu__skeletons">
          {[1, 2, 3].map((item) => (
            <div key={item} className="menu__skeleton" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <p className="menu__empty">No related stories published yet.</p>
      ) : (
        <div className="menu__list">
          {posts.map((post) => (
            <article className="menu__post" key={post.id}>
              <Link to={`/post/${post.id}`} className="menu__thumb">
                <img
                  src={resolveImageUrl(post.image, post.category)}
                  alt={post.title}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.src = "/images/default-post.svg";
                  }}
                />
              </Link>
              <span className="menu__cat">{post.category}</span>
              <Link to={`/post/${post.id}`} className="menu__title-link">
                <h3>{post.title}</h3>
              </Link>
              <Link to={`/post/${post.id}`} className="btn-outline-teal btn-outline-teal--sm">
                Read More
              </Link>
            </article>
          ))}
        </div>
      )}
    </aside>
  );
}
