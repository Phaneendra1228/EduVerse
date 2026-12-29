"use client";

import { QRCodeSVG } from 'qrcode.react';
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from '@/components/IntentLink';
import './certificate.css';


export default function CertificatePage() {
  const params = useParams();
  const router = useRouter();
  const { data: session, status } = useSession();

  const [proof,setProof]=useState('');
  const [course, setCourse] = useState<any>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
      return;
    }

    if (status === 'authenticated') {
      // Find course details
      const cId = params.courseId as string;
      setProof(""); setLoading(true);

      fetch('/api/credential',{method:'POST',body:JSON.stringify({id:cId})})
        .then(async res=>{
          if(!res.ok)throw Error();
          const data=await res.json();
          setProof(location.origin+'/verify?token='+data.token);
          setCourse(data);setProgress(100)
        }).catch(()=>setProgress(0)).finally(()=>setLoading(false))
    }
  }, [status, params.courseId, router]);

  if (loading || status === 'loading') {
    return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><h2>Verifying Credentials...</h2></div>;
  }

  if (!proof || progress !== 100) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#fafaff' }}>
        <i className="fas fa-lock" style={{ fontSize: '4rem', color: '#ff6b6b', marginBottom: '24px' }}></i>
        <h2 style={{ color: '#1a1a2e', marginBottom: '16px' }}>Certificate Locked</h2>
        <p style={{ color: '#4a4a6a', marginBottom: '24px' }}>You must complete 100% of the course and pass the final assessment to unlock this certificate.</p>
        <Link href={`/courses/${params.courseId}`} style={{ background: 'var(--primary)', color: 'white', padding: '12px 24px', borderRadius: '8px', textDecoration: 'none', fontWeight: 'bold' }}>
          Return to Course
        </Link>
      </div>
    );
  }

  const handlePrint = () => {
    window.print();
  };

  const today = new Date(course.issuedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone:'UTC' });

  return (
    <div className="cert-page-wrapper">
      <div className="cert-actions">
        <Link href="/dashboard" className="btn-back">
          <i className="fas fa-arrow-left"></i> Back to Dashboard
        </Link>
        <button onClick={handlePrint} className="btn-print">
          <i className="fas fa-print"></i> Print / Save as PDF
        </button>
      </div>

      <div className="certificate-container" id="certificate-print-area">
        <div className="certificate-border">
          <div className="cert-corner tl"></div>
          <div className="cert-corner tr"></div>
          <div className="cert-corner bl"></div>
          <div className="cert-corner br"></div>

          <div className="cert-content">
            <h1 className="cert-header">Certificate of Completion</h1>
            <div className="cert-subheader">EduVerse Learning Platform</div>
            
            <p className="cert-text">This is to proudly certify that</p>
            <h2 className="cert-name">{course.name}</h2>
            
            <p className="cert-text">has successfully completed the online course</p>
            <h3 className="cert-course">{course.title}</h3>
            
            <p className="cert-text">according to the course progress recorded by EduVerse. Scan the QR code to verify this record.</p>

            <div className="cert-footer">
              <div className="cert-signature">
                <div className="cert-line"></div>
                <p>Date of Issue</p>
                <strong>{today}</strong>
              </div>

              <div className="cert-seal">
                <a href={proof}><QRCodeSVG value={proof} marginSize={4} size={112}/></a>
              </div>

              <div className="cert-signature">
                <strong>EduVerse</strong>
                <div className="cert-line"></div>
                <p>EduVerse Director</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
