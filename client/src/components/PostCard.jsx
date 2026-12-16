import { Link } from "react-router-dom";
import { resolveImageUrl } from "../utils/format";

export default function PostCard({ post }) {
  const imageSrc = resolveImageUrl(post.image, post.category);

  return (
    <article className="post-card">
      <div className="post-card__media">
        <Link to={`/post/${post.id}`} className="post-card__image-wrap">
          <img
            src={imageSrc}
            alt={post.title}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = "/images/default-post.svg";
            }}
          />
        </Link>
      </div>

      <div className="post-card__content">
        <Link to={`/post/${post.id}`} className="post-card__title-link">
          <h2 className="post-card__title">{post.title}</h2>
        </Link>

        <p className="post-card__desc">{post.description}</p>

        <div className="post-card__footer">
          <Link to={`/post/${post.id}`} className="btn-outline-teal">
            Read More
          </Link>
        </div>
      </div>
    </article>
  );
}
