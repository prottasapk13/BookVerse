
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Hero.css";

function Hero() {
  const [searchTerm, setSearchTerm] = useState("");
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/books?search=${encodeURIComponent(searchTerm.trim())}`);
  };

  return (
    <section className="art-hero">
      <div className="hero-container container">
        <div className="hero-content">
          <span className="hero-eyebrow">
            YOUR NEXT GREAT READ STARTS HERE
          </span>

          <h1 className="hero-title">
            Escape into
            <br />
            a world of
            <br />
            <span>beautiful stories.</span>
          </h1>

          <p className="hero-description">
            Discover stories that inspire, adventures that excite,
            and books you'll want to keep forever.
          </p>

          <form className="hero-search" onSubmit={handleSearch}>
            <span className="search-icon">⌕</span>
            <input
              type="text"
              placeholder="Search books, authors..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <button type="submit">Find a book →</button>
          </form>

          <button
            className="hero-explore"
            onClick={() => navigate("/books")}
          >
            Explore all books <span>↗</span>
          </button>
        </div>

        <div className="hero-visual">
          <div className="hero-visual-circle"></div>

          <div className="hero-floating-note">
            <span>✦</span>
            A book for every mood
          </div>

          <div className="hero-book hero-book-one">
            <span className="cover-small">A STORY TO</span>
            <strong>REMEMBER</strong>
            <span className="cover-decoration">✳</span>
            <small>THE ART OF LIVING</small>
          </div>

          <div className="hero-book hero-book-two">
            <span className="cover-small">THE</span>
            <strong>GARDEN<br />OF DREAMS</strong>
            <span className="cover-decoration">✿</span>
            <small>AN UNFORGETTABLE JOURNEY</small>
          </div>

          <div className="hero-book hero-book-three">
            <span className="cover-small">FIND YOUR</span>
            <strong>WONDER</strong>
            <span className="cover-decoration">☼</span>
            <small>ONE PAGE AT A TIME</small>
          </div>

          <div className="hero-sticker">
            <span>READ</span>
            <strong>MORE</strong>
            <span>WONDER MORE</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
