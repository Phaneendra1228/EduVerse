"use client";
import Support from "@/components/Support";
import React, { useState } from 'react';
import Link from '@/components/IntentLink';

export default function HelpCenterPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(1);
  const [searchQuery, setSearchQuery] = useState('');

  const allCategories = [
    { icon: 'fa-user-cog', title: 'Account Settings', desc: 'Password, profile, preferences' },
    { icon: 'fa-book-reader', title: 'Course Access', desc: 'Enrollments, materials, videos' },
    { icon: 'fa-credit-card', title: 'Billing & Payments', desc: 'Invoices, refunds, subscriptions' },
    { icon: 'fa-laptop-code', title: 'Technical Support', desc: 'Bugs, video player, loading issues' },
  ];

  const allFaqs = [
    { id: 1, q: 'How do I access my certificates after completing a course?', a: 'Once you reach 100% completion in a course, the certificate is automatically generated. You can find all your earned credentials in the "My Certificates" tab on your dashboard, where you can download them as PDFs or share them directly to LinkedIn.' },
    { id: 2, q: 'Can I download course videos for offline viewing?', a: 'Streaming requires an internet connection. Download your notes in Study Studio to review offline.' },
    { id: 3, q: 'How does the XP and Leaderboard system work?', a: 'Course rankings use 10 XP per percentage point of saved course progress. Study Studio tracks practice XP separately.' },
    { id: 4, q: 'What is the refund policy for premium courses?', a: 'Check whether checkout is in test mode. For a billing question, submit a private support request below. Never include passwords or card details.' },
  ];

  const categories = allCategories.filter(cat => 
    cat.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    cat.desc.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const faqs = allFaqs.filter(faq => 
    faq.q.toLowerCase().includes(searchQuery.toLowerCase()) || 
    faq.a.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ backgroundColor: 'var(--surface-soft, #f3f4f6)', minHeight: '100vh', padding: '100px 20px 80px' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        
        <Link href="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#6c5ce7', textDecoration: 'none', marginBottom: '24px', fontWeight: 600 }}>
          <i className="fas fa-arrow-left"></i> Back to Dashboard
        </Link>

        {/* Header & Search */}
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <h1 style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--text-dark)', fontSize: '3rem', margin: '0 0 16px 0' }}>How can we help you?</h1>
          <p style={{ color: 'var(--text-body)', fontSize: '1.1rem', margin: '0 0 32px 0' }}>Search our knowledge base or browse categories below.</p>
          
          <div style={{ position: 'relative', maxWidth: '600px', margin: '0 auto' }}>
            <i className="fas fa-search" style={{ position: 'absolute', left: '20px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-body)', fontSize: '1.2rem' }}></i>
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for articles, tutorials, or FAQs..." 
              style={{ width: '100%', padding: '20px 20px 20px 56px', borderRadius: '50px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', fontSize: '1.1rem', outline: 'none' }}
            />
          </div>
        </div>

        {/* Categories Grid */}
        <h3 style={{ fontSize: '1.25rem', color: 'var(--text-dark)', marginBottom: '20px' }}>Quick Categories</h3>
        {categories.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-body)', marginBottom: '48px' }}>No categories found matching your search.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '48px' }}>
            {categories.map((cat, i) => (
              <div role="link" tabIndex={0} onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.click()}} onClick={()=>{if(cat.title==="Billing & Payments"){setSearchQuery("");setOpenFaq(4);setTimeout(()=>document.getElementById("billing")?.scrollIntoView(),100);return}window.location.href=cat.title==="Account Settings"?"/settings":cat.title==="Course Access"?"/courses":"#support"}} key={i} style={{ background: 'var(--panel, white)', padding: '24px', borderRadius: '16px', border: '1px solid rgba(108,92,231,0.08)', cursor: 'pointer', transition: 'transform 0.2s, box-shadow 0.2s' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 10px 20px rgba(108,92,231,0.05)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(108,92,231,0.1)', color: '#6c5ce7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', marginBottom: '16px' }}>
                  <i className={`fas ${cat.icon}`}></i>
                </div>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '1.05rem', color: 'var(--text-dark)' }}>{cat.title}</h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-body)', lineHeight: 1.5 }}>{cat.desc}</p>
              </div>
            ))}
          </div>
        )}

        {/* FAQs */}
        <h3 style={{ fontSize: '1.25rem', color: 'var(--text-dark)', marginBottom: '20px' }}>Frequently Asked Questions</h3>
        {faqs.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-body)', marginBottom: '48px' }}>No FAQs found matching your search.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '48px' }}>
            {faqs.map((faq) => (
              <div id={faq.id===4?"billing":undefined} key={faq.id} style={{ background: 'var(--panel, white)', borderRadius: '12px', border: '1px solid rgba(108,92,231,0.08)', overflow: 'hidden' }}>
                <button 
                  onClick={() => setOpenFaq(openFaq === faq.id ? null : faq.id)}
                  style={{ width: '100%', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                >
                  <span style={{ fontSize: '1.05rem', fontWeight: 600, color: openFaq === faq.id ? '#6c5ce7' : '#1a1a2e', transition: 'color 0.2s' }}>{faq.q}</span>
                  <i className={`fas fa-chevron-${openFaq === faq.id ? 'up' : 'down'}`} style={{ color: 'var(--text-body)', transition: 'transform 0.2s' }}></i>
                </button>
                {openFaq === faq.id && (
                  <div style={{ padding: '0 24px 24px 24px', color: 'var(--text-body)', lineHeight: 1.6, fontSize: '0.95rem' }}>
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <Support/>

      </div>
    </div>
  );
}
