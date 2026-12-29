"use client";
import { readApi } from "@/lib/readApi";
import React, { useState, useEffect } from 'react';
import {useSession} from "next-auth/react";
import Link from '@/components/IntentLink';

export default function LeaderboardPage() {
  const {data:session}=useSession();
  const [offline,setOffline]=useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const account = session?.user;
  const index = account && "id" in account ? users.findIndex(u => u._id === account.id) : -1;
  const currentUser = index < 0 ? null : { ...users[index], rank: index + 1 };

  useEffect(() => {
    const controller = new AbortController();
    readApi('/api/users?ranking=1', { signal: controller.signal })
      .then(async res => {
        if (!res.ok) throw Error();
        const rows = await res.json();
        if (!Array.isArray(rows)) throw Error();
        setUsers(rows.map(row => ({...row, name: row.name || "Learner"})).sort((a,b) => b.xp - a.xp));
      })
      .catch(() => { if (!controller.signal.aborted) setOffline(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  if(!loading&&users.length<3)return <section className="container section" style={{overflowWrap:'anywhere'}}><h1>Global Leaderboard</h1><p>{offline?"Rankings are temporarily offline.":users.length?"Course progress rankings":"No rankings yet."}</p>{users.map((u,i)=><p key={u._id}>{i+1}. {u.name} · {u.xp} XP</p>)}<Link className="btn btn-primary" href="/studio">Study Studio</Link></section>
  if (loading) {
    return (
      <div style={{ backgroundColor: 'var(--surface-soft, #f3f4f6)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: '#6c5ce7', fontSize: '1.2rem', fontWeight: 600 }}>Calculating global rankings...</div>
      </div>
    );
  }

  // Format Top 3
  const topStudents = [
    { rank: 1, name: users[0].name, xp: users[0].xp, avatar: users[0].name.charAt(0), color: '#f9ca24', badge: 'Diamond' },
    { rank: 2, name: users[1].name, xp: users[1].xp, avatar: users[1].name.charAt(0), color: '#dcdde1', badge: 'Platinum' },
    { rank: 3, name: users[2].name, xp: users[2].xp, avatar: users[2].name.charAt(0), color: '#e1b12c', badge: 'Gold' },
  ];

  // Rest of rankings (up to 10 for display)
  const rankings = users.slice(3, 13).map((u, i) => ({
    rank: i + 4,
    name: u.name,
    xp: u.xp,
    avatar: u.name.charAt(0)
  }));

  const getPointsNeeded = () => {
    if (!currentUser || currentUser.rank === 1) return 0;
    const target = users[currentUser.rank - 2]; // The person 1 rank above
    return target.xp - currentUser.xp + 1;
  };

  return (
    <div style={{ backgroundColor: 'var(--surface-soft, #f3f4f6)', minHeight: '100vh', padding: 'clamp(32px,6vw,88px) 20px 100px', overflowWrap: 'anywhere', position: 'relative' }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap:'wrap', gap:16, marginBottom: '64px' }}>
          <div>
            <Link href="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#6c5ce7', textDecoration: 'none', marginBottom: '16px', fontWeight: 600 }}>
              <i className="fas fa-arrow-left"></i> Back to Dashboard
            </Link>
            <h1 style={{ fontFamily: 'Outfit, sans-serif', color: 'var(--text-dark)', fontSize: '2.5rem', margin: 0 }}>Global Leaderboard</h1>
            <p style={{ color: 'var(--text-body)', margin: '8px 0 0 0' }}>Compete with peers by earning XP through course completions.</p>
          </div>
          <div style={{ background: 'var(--panel, white)', padding: '12px 24px', borderRadius: '12px', border: '1px solid rgba(108,92,231,0.1)', textAlign: 'center' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-body)', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 700 }}>Ranked learners</span>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#6c5ce7' }}>{users.length}</div>
          </div>
        </div>

        {/* Podium */}
        <div className="rank-podium" style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: '16px', marginBottom: '40px', height: '260px' }}>
          {/* 2nd Place */}
          <div style={{ width: '30%', background: 'var(--panel, white)', borderRadius: '16px 16px 0 0', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '24px', borderTop: `4px solid ${topStudents[1].color}`, height: '80%', position: 'relative', boxShadow: '0 -10px 30px rgba(0,0,0,0.05)' }}>
            <div style={{ position: 'absolute', top: '-30px', width: '60px', height: '60px', borderRadius: '50%', background: topStudents[1].color, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 'bold', border: '4px solid white' }}>{topStudents[1].avatar}</div>
            <h3 style={{ marginTop: '20px', fontSize: '1.1rem', color: 'var(--text-dark)' }}>{topStudents[1].name}</h3>
            <p style={{ color: 'var(--text-body)', margin: '4px 0 16px 0', fontSize: '0.9rem' }}>{topStudents[1].xp.toLocaleString()} XP</p>
            <div style={{ fontSize: '2.5rem', fontWeight: 900, color: 'rgba(220,221,225,0.4)', marginTop: 'auto' }}>2</div>
          </div>
          
          {/* 1st Place */}
          <div style={{ width: '35%', background: 'var(--panel, white)', borderRadius: '16px 16px 0 0', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '24px', borderTop: `4px solid ${topStudents[0].color}`, height: '100%', position: 'relative', boxShadow: '0 -10px 40px rgba(108,92,231,0.1)', zIndex: 10 }}>
            <i className="fas fa-crown" style={{ position: 'absolute', top: '-55px', color: '#f9ca24', fontSize: '2rem', filter: 'drop-shadow(0 4px 10px rgba(249,202,36,0.4))' }}></i>
            <div style={{ position: 'absolute', top: '-30px', width: '70px', height: '70px', borderRadius: '50%', background: topStudents[0].color, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem', fontWeight: 'bold', border: '4px solid white' }}>{topStudents[0].avatar}</div>
            <h3 style={{ marginTop: '30px', fontSize: '1.25rem', color: 'var(--text-dark)' }}>{topStudents[0].name}</h3>
            <p style={{ color: 'var(--text-body)', margin: '4px 0 16px 0', fontSize: '0.9rem', fontWeight: 600 }}>{topStudents[0].xp.toLocaleString()} XP</p>
            <span style={{ padding: '4px 12px', background: 'rgba(249,202,36,0.1)', color: '#e0a800', borderRadius: '50px', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase' }}>Diamond Tier</span>
            <div style={{ fontSize: '3.5rem', fontWeight: 900, color: 'rgba(249,202,36,0.1)', marginTop: 'auto' }}>1</div>
          </div>

          {/* 3rd Place */}
          <div style={{ width: '30%', background: 'var(--panel, white)', borderRadius: '16px 16px 0 0', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '24px', borderTop: `4px solid ${topStudents[2].color}`, height: '70%', position: 'relative', boxShadow: '0 -10px 30px rgba(0,0,0,0.05)' }}>
            <div style={{ position: 'absolute', top: '-30px', width: '60px', height: '60px', borderRadius: '50%', background: topStudents[2].color, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 'bold', border: '4px solid white' }}>{topStudents[2].avatar}</div>
            <h3 style={{ marginTop: '20px', fontSize: '1.1rem', color: 'var(--text-dark)' }}>{topStudents[2].name}</h3>
            <p style={{ color: 'var(--text-body)', margin: '4px 0 16px 0', fontSize: '0.9rem' }}>{topStudents[2].xp.toLocaleString()} XP</p>
            <div style={{ fontSize: '2.5rem', fontWeight: 900, color: 'rgba(225,177,44,0.2)', marginTop: 'auto' }}>3</div>
          </div>
        </div>

        {/* Table List */}
        <div style={{ background: 'var(--panel, white)', borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(108,92,231,0.08)' }}>
          {rankings.map((student, index) => (
            <div key={student.rank} className="ranking-row" data-current={currentUser?.rank === student.rank}>
              <div style={{ width: '40px', fontWeight: 800, color: 'var(--text-body)', fontSize: '1.1rem' }}>#{student.rank}</div>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--surface-soft, #f3f4f6)', color: 'var(--text-dark)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', marginRight: '16px' }}>{student.avatar}</div>
              <div style={{ flex: 1, fontWeight: 600, color: 'var(--text-dark)' }}>{student.name} {currentUser?.rank === student.rank && <span style={{ fontSize: '0.75rem', background: '#6c5ce7', color: 'white', padding: '2px 6px', borderRadius: '4px', marginLeft: '8px' }}>YOU</span>}</div>
              <div style={{ fontWeight: 700, color: '#6c5ce7' }}>{student.xp.toLocaleString()} XP</div>
            </div>
          ))}
        </div>

      </div>

      
      {currentUser && (
        <div className="personal-rank">
          <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div style={{ width: '50px', height: '50px', borderRadius: '50%', background: '#6c5ce7', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '1.25rem', border: '2px solid rgba(255,255,255,0.2)' }}>{currentUser.name.charAt(0)}</div>
              <div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-body)', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600, marginBottom: '4px' }}>Your Rank</div>
                <div style={{ fontSize: '1.25rem', color: 'white', fontWeight: 800 }}>#{currentUser.rank} <span style={{ fontSize: '0.9rem', color: 'var(--text-body)', fontWeight: 500, marginLeft: '8px' }}>{currentUser.name}</span></div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '1.25rem', color: 'white', fontWeight: 800, marginBottom: '4px' }}>{currentUser.xp.toLocaleString()} XP</div>
              {currentUser.rank > 1 && (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-body)' }}>{getPointsNeeded().toLocaleString()} XP needed to pass #{currentUser.rank - 1}</div>
              )}
              {currentUser.rank === 1 && (
                <div style={{ fontSize: '0.85rem', color: '#f9ca24' }}><i className="fas fa-crown"></i> You are rank #1!</div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
