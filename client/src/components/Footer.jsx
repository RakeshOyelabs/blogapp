import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <Link className="footer__logo" to="/">
          <span className="footer__logo-circle" aria-hidden="true" />
          <span className="footer__logo-stack">
            <span className="footer__logo-name">Oyelabs Blog</span>
            <span className="footer__logo-sub">ART &amp; TECHNOLOGY</span>
          </span>
        </Link>

        <span className="footer__credit">
          Made with <span aria-label="love">❤️</span> by <strong>Oyelabs</strong>.
        </span>
      </div>
    </footer>
  );
}
