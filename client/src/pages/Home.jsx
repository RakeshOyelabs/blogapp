import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api from "../api/axios";
import PostCard from "../components/PostCard";

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const { search } = useLocation();
  const cat = new URLSearchParams(search).get("cat") || "";

  useEffect(() => {
    let active = true;

    async function fetchPosts() {
      setLoading(true);
      setError("");
      try {
        const res = await api.get("/posts", {
          params: cat ? { cat } : undefined,
        });
        if (active) setPosts(res.data || []);
      } catch (err) {
        if (active) {
          setError(
            err?.response?.data?.message ||
              "Unable to load articles right now. Please make sure the API and MySQL server are running."
          );
          setPosts([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchPosts();
    return () => {
      active = false;
    };
  }, [cat]);

  return (
    <section className="home">
      {error && (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="posts-skeleton">
          {[1, 2, 3].map((item) => (
            <div key={item} className="posts-skeleton__card">
              <div className="posts-skeleton__img" />
              <div className="posts-skeleton__body">
                <div className="posts-skeleton__line posts-skeleton__line--short" />
                <div className="posts-skeleton__line posts-skeleton__line--title" />
                <div className="posts-skeleton__line" />
                <div className="posts-skeleton__line posts-skeleton__line--med" />
              </div>
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="empty-state">
          <h2>No articles found</h2>
          <p>
            {cat
              ? "There are no published articles in this category yet."
              : "There are no published posts yet. Be the first to share a story."}
          </p>
          <div className="empty-state__actions">
            {cat && (
              <Link to="/" className="btn-outline-teal">
                View All Posts
              </Link>
            )}
            <Link to="/write" className="btn-solid-teal">
              Write a Post
            </Link>
          </div>
        </div>
      ) : (
        <div className="posts">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </section>
  );
}
