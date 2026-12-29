import Link from '@/components/IntentLink';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link href="/" className="nav-logo">Edu<span>Verse</span></Link>
            <p>Empowering learners worldwide with innovative education, cutting-edge technology, and personalized learning paths for a brighter future.</p>
          </div>
          <div className="footer-col">
            <h4>Quick Links</h4>
            <ul>
              <li><Link href="/">Home</Link></li>
              <li><Link href="/about">About Us</Link></li>
              <li><Link href="/courses">Courses</Link></li>
              <li><Link href="/career">Career Guidance</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>Resources</h4>
            <ul>
              <li><Link href="/meetings">Meetings</Link></li>
              <li><Link href="/resume">Resume Builder</Link></li>
              <li><Link href="/dossier">Dossier</Link></li>
              <li><Link href="/profile">Profile</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>Contact Us</h4>
            <ul className="footer-contact">
              <li><Link href="/help#support">Private support requests</Link></li><li><Link href="/community">Community discussions</Link></li>
              <li><i className="fas fa-globe"></i> <Link href="/">EduVerse home</Link></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© 2026 EduVerse. All Rights Reserved.</p>
          <div className="footer-social">
            <Link href="/community" aria-label="Community"><i className="fas fa-users"/></Link>
            <Link href="/help" aria-label="Help"><i className="fas fa-circle-question"/></Link>
            <Link href="/settings" aria-label="Settings"><i className="fas fa-gear"/></Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
