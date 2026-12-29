"use client";

import {useAnnouncements} from "@/lib/useAnnouncements";
import Theme from "./Theme";
import Link from '@/components/IntentLink';
import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { data: session, status } = useSession();
  const pathname = usePathname();

  const {alerts,notifications,unreadCount,markAllAsRead,failed}=useAnnouncements()
  const [showNotifs,setShowNotifs]=useState(false)
  const notifRef=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    function escape(event:KeyboardEvent){
      if(event.key==="Escape"){setIsOpen(false);setShowNotifs(false)}
    }
    window.addEventListener("keydown",escape)
    return ()=>window.removeEventListener("keydown",escape)
  },[])
  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifs(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async (e: React.MouseEvent) => {
    e.preventDefault();
    await signOut({ callbackUrl: '/login' });
  };

  return (
    <>
      {/* ========== Top Bar ========== */}
      <div className="top-bar">
        <div className="container">
          <Link href="/help#support">Help &amp; support</Link>
          <div className="top-bar-social">
            <Link href="/studio" className="studio-link">Study Studio</Link>
            <Theme />
            <Link href="/community" aria-label="Community"><i className="fas fa-users"/></Link>
            <Link href="/help" aria-label="Help"><i className="fas fa-circle-question"/></Link>
            <Link href="/settings" aria-label="Settings"><i className="fas fa-gear"/></Link>
          </div>
        </div>
      </div>

      {/* ========== Navbar ========== */}
      <nav className="navbar" id="navbar">
        <div className="container">
          <Link href="/" className="nav-logo">Edu<span>Verse</span></Link>
          <div className={`nav-links ${isOpen ? "open" : ""}`} id="navLinks">
            <button className="mobile-menu-close" onClick={() => setIsOpen(false)} aria-label="Close menu">
              <i className="fas fa-times"></i>
            </button>
            <Link href="/" className={pathname === "/" ? "active" : ""} onClick={() => setIsOpen(false)}>Home</Link>
            <Link href="/meetings" className={pathname === "/meetings" ? "active" : ""} onClick={() => setIsOpen(false)}>Meetings</Link>
            <Link href="/about" className={pathname === "/about" ? "active" : ""} onClick={() => setIsOpen(false)}>About Us</Link>
            <Link href="/courses" className={pathname === "/courses" ? "active" : ""} onClick={() => setIsOpen(false)}>Courses</Link>
            <Link href="/career" className={pathname === "/career" ? "active" : ""} onClick={() => setIsOpen(false)}>Career Guidance</Link>
            <Link href="/resume" className={pathname === "/resume" ? "active" : ""} onClick={() => setIsOpen(false)}>Resume Builder</Link>
            <Link href="/dossier" className={pathname === "/dossier" ? "active" : ""} onClick={() => setIsOpen(false)}>Dossier</Link>
            <Link href="/profile" className={pathname === "/profile" ? "active" : ""} onClick={() => setIsOpen(false)}>Profile</Link>
            
            <div className="nav-actions-group">
              <Link href="/dashboard" className="nav-action-link accent" onClick={() => setIsOpen(false)}><i className="fas fa-th-large"></i> Dashboard</Link>

              {/* Notification Bell */}
              {session && alerts && (
                <div className="nav-notif-container" ref={notifRef}>
                  <button 
                    onClick={() => setShowNotifs(!showNotifs)} 
                    aria-label="Notifications"
                    className="nav-bell-btn accent"
                  >
                    <span style={{ position: 'relative', display: 'inline-flex' }}>
                      <i className="fas fa-bell"></i>
                      {unreadCount > 0 && (
                        <span className="nav-bell-badge">
                          {unreadCount}
                        </span>
                      )}
                    </span>
                  </button>

                  {/* Dropdown Menu */}
                  {showNotifs && (
                    <div className="notif-dropdown">
                      <div className="notif-dropdown-header">
                        <h4>Notifications</h4>
                        {unreadCount > 0 && (
                          <button onClick={markAllAsRead} className="notif-mark-read">Mark all read</button>
                        )}
                      </div>
                      
                      <div className="notif-dropdown-body">
                        {notifications.length === 0 ? (
                          <div style={{ padding: '32px 20px', textAlign: 'center', color: '#8892b0' }}>{failed?"Announcements unavailable":"No notifications yet"}.</div>
                        ) : (
                          notifications.map(notif => (
                            <Link href={notif.link} key={notif.id} className={`notif-item ${!notif.isRead ? 'unread' : ''}`} onClick={() => setShowNotifs(false)}>
                              <div className="notif-item-icon" style={{ background: notif.type === 'course_update' ? 'rgba(0,184,148,0.1)' : notif.type === 'qa_reply' ? 'rgba(108,92,231,0.1)' : 'rgba(56,189,248,0.1)', color: notif.type === 'course_update' ? '#00b894' : notif.type === 'qa_reply' ? '#6c5ce7' : '#38bdf8' }}>
                                <i className={notif.type === 'course_update' ? 'fas fa-book' : notif.type === 'qa_reply' ? 'fas fa-comment-dots' : 'fas fa-info-circle'}></i>
                              </div>
                              <div style={{ flex: 1 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                  <h5 style={{ margin: 0, color:'var(--text-dark)', fontSize: '0.9rem', fontWeight: notif.isRead ? 500 : 700 }}>{notif.title}</h5>
                                  {!notif.isRead && <div className="notif-unread-dot"></div>}
                                </div>
                                <p style={{ margin: '0 0 6px', color:'var(--text-body)', fontSize: '0.8rem', lineHeight: 1.4 }}>{notif.message}</p>
                                <span style={{ fontSize: '0.7rem', color: '#a0aec0' }}>{new Date(notif.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} • {new Date(notif.timestamp).toLocaleDateString()}</span>
                              </div>
                            </Link>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {session ? (
                <a href="#" onClick={(e) => { handleLogout(e); setIsOpen(false); }} className="nav-action-link accent"><i className="fas fa-sign-out-alt"></i> Logout</a>
              ) : (
                <Link href="/login" className="nav-action-link accent" onClick={() => setIsOpen(false)}><i className="fas fa-sign-in-alt"></i> Login</Link>
              )}
            </div>
          </div>
          <button 
            className="hamburger" 
            id="hamburger" 
            aria-label="Toggle menu" aria-expanded={isOpen} aria-controls="navLinks"
            onClick={() => setIsOpen(!isOpen)}
          >
            <span></span><span></span><span></span>
          </button>
        </div>
      </nav>
    </>
  );
}
