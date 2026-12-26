import "./Footer.css";

function Footer() {
  return (
    <footer className="bookverse-footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand">
            <h2>Book<span>Verse.</span></h2>
            <p>
              Every book opens a door.
              <br />
              Find your next world with us.
            </p>
          </div>

          <div className="footer-message">
            <span>YOUR NEXT CHAPTER</span>
            <h3>
              Stories stay with us.
              <br />
              <em>Make yours unforgettable.</em>
            </h3>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© 2026 BookVerse. All rights reserved.</p>
          <p>Made for the love of reading. ✦</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;