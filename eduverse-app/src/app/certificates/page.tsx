"use client";
import React, { useState } from 'react';
import Link from '@/components/IntentLink';
import { readApi } from "@/lib/readApi";

export default function CertificatesPage() {
  const [isPrinting, setIsPrinting] = useState(false);

  const [certificates,setCertificates]=useState<{id:string,course:string,color:string,instructor:string,date:string}[]>([])
  const [notice,show]=useState("Loading certificates…")
  const [attempt, retry] = useState(0);
  React.useEffect(()=>{
    const controller = new AbortController();
    show("Loading certificates…");
    readApi("/api/users/enroll?view=certificates", {signal: controller.signal}).then(async res=>{
      if(controller.signal.aborted) return;
      if(!res.ok){show(res.status===401?"Sign in to see your course certificates.":"Certificate service unavailable.");return}
      const {enrolledCourses,courseProgress}=await res.json()
      if(controller.signal.aborted) return;
      setCertificates(enrolledCourses.filter((c:{_id:string})=>courseProgress[c._id]===100).map((c:{_id:string,title:string,instructorName:string})=>({id:c._id,course:c.title,color:"#6c5ce7",date:"Completed",instructor:c.instructorName})))
      show("")
    }).catch(()=>{if(!controller.signal.aborted) show("Certificate service unavailable.")})
    return () => controller.abort();
  },[attempt])
  const handleLinkedInShare = (courseName: string) => {
    const shareUrl = `https://www.linkedin.com/feed/?shareActive=true&text=I%20just%20earned%20my%20certificate%20in%20${encodeURIComponent(courseName)}%20on%20EduVerse!`;
    window.open(shareUrl, '_blank', 'width=600,height=600');
  };

  return (
    <div style={{ backgroundColor: 'var(--surface-soft, #f3f4f6)', minHeight: '100vh', padding: 'clamp(32px,6vw,88px) 20px 80px', overflowWrap: 'anywhere' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        
        {/* Hide header during print */}
        {!isPrinting && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: '40px' }}>
            <div>
              <Link href="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#6c5ce7', textDecoration: 'none', marginBottom: '16px', fontWeight: 600 }}>
                <i className="fas fa-arrow-left"></i> Back to Dashboard
              </Link>
              <h1 style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--text-dark)', fontSize: '2.5rem', margin: 0 }}>My Certificates</h1>
              <p style={{ color: 'var(--text-body)', margin: '8px 0 0 0' }}>View, download, and share your earned credentials.</p>
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-dark)', background: 'var(--panel, white)', padding: '12px 24px', borderRadius: '12px', border: '1px solid rgba(108,92,231,0.1)' }}>
              <span style={{ color: '#6c5ce7', marginRight: '8px' }}><i className="fas fa-award"></i></span>
              {notice ? "—" : certificates.length} Certificates Earned
            </div>
          </div>
        )}

        {notice&&<p role="status">{notice}</p>}
        {notice === "Certificate service unavailable." && <button className="btn btn-primary" onClick={()=>retry(n=>n+1)}>Try again</button>}
        {notice.startsWith("Sign in") && <Link className="btn btn-primary" href="/login">Sign in</Link>}
        <p><Link href="/studio#certificate">Study Studio practice certificates →</Link></p>
        <div style={{ display: 'grid', gridTemplateColumns: isPrinting ? '1fr' : 'repeat(auto-fill, minmax(min(350px, 100%), 1fr))', gap: '32px' }}>
          {certificates.map((cert) => (
            <div key={cert.id} style={{ background: 'var(--panel, white)', borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(108,92,231,0.08)', boxShadow: '0 10px 30px rgba(0,0,0,0.02)', transition: 'transform 0.2s', cursor: 'pointer', pageBreakInside: 'avoid', marginBottom: isPrinting ? '40px' : '0' }} onMouseEnter={(e) => { if(!isPrinting) e.currentTarget.style.transform = 'translateY(-4px)'}} onMouseLeave={(e) => { if(!isPrinting) e.currentTarget.style.transform = 'translateY(0)'}}>
              
              {/* Certificate Preview Top */}
              <div style={{ height: isPrinting ? '400px' : '180px', background: `linear-gradient(135deg, ${cert.color}, #1a1a2e)`, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px', textAlign: 'center', borderBottom: '4px solid #fff' }}>
                <i className="fas fa-certificate" style={{ fontSize: isPrinting ? '5rem' : '3rem', color: 'rgba(255,255,255,0.2)', position: 'absolute', top: '20px', right: '20px' }}></i>
                <h2 style={{ color: 'white', fontFamily: 'Outfit, sans-serif', fontSize: isPrinting ? '3rem' : '1.4rem', margin: '0 0 8px 0', textShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>{cert.course}</h2>
                <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: isPrinting ? '1.5rem' : '0.9rem', margin: 0 }}>Certificate of Completion</p>
                {isPrinting && <p style={{ color: 'white', fontSize: '1.2rem', marginTop: '40px' }}>Awarded to you for successful completion.</p>}
              </div>

              {/* Info Bottom */}
              <div style={{ padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-body)', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600 }}>Status</span>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-body)', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600 }}>Instructor</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
                  <span style={{ fontSize: '1rem', color: 'var(--text-dark)', fontWeight: 700 }}>{cert.date}</span>
                  <span style={{ fontSize: '1rem', color: 'var(--text-dark)', fontWeight: 700 }}>{cert.instructor}</span>
                </div>

                {!isPrinting && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(128px,100%),1fr))', gap: '12px' }}>
                    <button onClick={()=>window.location.assign("/certificate/"+cert.id)} style={{ padding: '10px', background: 'rgba(108,92,231,0.1)', color: '#6c5ce7', border: 'none', borderRadius: '8px', fontSize: '0.95rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: 'background 0.2s' }} onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(108,92,231,0.2)'} onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(108,92,231,0.1)'}>
                      <i className="fas fa-download"></i> PDF
                    </button>
                    <button onClick={() => handleLinkedInShare(cert.course)} style={{ padding: '10px', background: 'var(--panel, white)', color: '#0077b5', border: '1px solid #0077b5', borderRadius: '8px', fontSize: '0.95rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: 'all 0.2s' }} onMouseEnter={(e) => { e.currentTarget.style.background = '#0077b5'; e.currentTarget.style.color = 'white'; }} onMouseLeave={(e) => { e.currentTarget.style.background = 'white'; e.currentTarget.style.color = '#0077b5'; }}>
                      <i className="fab fa-linkedin"></i> Share
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Progress Card (hidden on print) */}
          {!isPrinting && (
            <div style={{ background: 'var(--surface-soft, #f8f9ff)', borderRadius: '16px', border: '2px dashed #a29bfe', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px', textAlign: 'center', minHeight: '350px' }}>
              <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'rgba(108,92,231,0.1)', color: '#6c5ce7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', marginBottom: '20px' }}>
                <i className="fas fa-hourglass-half"></i>
              </div>
              <h3 style={{ color: 'var(--text-dark)', fontSize: '1.25rem', marginBottom: '8px' }}>Keep Learning!</h3>
              <p style={{ color: 'var(--text-body)', fontSize: '0.95rem', marginBottom: '24px', maxWidth: '250px', lineHeight: 1.6 }}>Complete an enrolled course assessment to earn your next certificate.</p>
              <Link href="/courses" style={{ padding: '10px 20px', background: '#6c5ce7', color: 'white', borderRadius: '8px', textDecoration: 'none', fontWeight: 600 }}>Resume Course</Link>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
