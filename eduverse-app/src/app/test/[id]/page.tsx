"use client";

import {useStudyTime,useLearning} from "@/lib/useLearning";
import React, { useState, useEffect } from 'react';
import Link from '@/components/IntentLink';
import { useParams, useRouter } from 'next/navigation';
import './test.css';

import {generateQuestionsForCourse} from "@/lib/questions";
import {catalog,previews} from "@/lib/catalog";
export default function QuizInterface() {
  const params = useParams();
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  
  // Quiz State
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  
  const {data}=useLearning("courses");
  useStudyTime(!isFinished&&data?.courses.some(c=>c._id===course?._id)?course?._id:undefined);
  // Timer State (3 minutes total)
  const [timeLeft, setTimeLeft] = useState(180);

  // Timer Effect
  useEffect(() => {
    if (isFinished || loading || !questions.length) return;

    if (timeLeft <= 0) {
      setIsFinished(true);
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, isFinished, loading, questions.length]);

  const finalScore = questions.length ? Math.round((score / questions.length) * 100) : 0;
  const passed = finalScore >= 60;

  const [answers,setAnswers]=useState<number[]>([])
  const [saved,setSaved]=useState(false)
  const [message,setMessage]=useState("")
  // Background Progress Update
  useEffect(() => {
    if(isFinished && course && !course.preview){
      fetch('/api/users/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          courseId: course._id || params?.id, 
          answers
        })
      }).then(res=>{setSaved(res.ok);setMessage(res.ok?"Result saved to your dashboard.":res.status===401||res.status===403?"Practice only. Sign in and enroll to save your result.":"Could not save the result. Please retry.")}).catch(()=>setMessage("Result could not be saved."));
    }
  }, [isFinished, course, answers, params?.id]);

  useEffect(() => {
    (String(params.id).startsWith("preview-") ? Promise.resolve(previews) : catalog())
      .then(data => {
        if (Array.isArray(data)) {
          const courseId = params?.id as string;
          const found = data.find(c => c._id === courseId || (c.title && c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') === courseId));
          setCourse(found);
          
          if (found) {
            setQuestions(generateQuestionsForCourse(found.tag || '', found.title || ''));
          } else {
            setQuestions([]);
          }
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load courses:", err);
        setLoading(false);
      });
  }, [params?.id]);

  if (loading) {
    return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><h2>Loading Test Environment...</h2></div>;
  }

  if (!questions.length) return <div className="section container"><h2>Assessment unavailable</h2><Link href="/courses">Browse courses</Link></div>;

  const handleNext = () => {
    if (selectedOption === null) return;

    setAnswers(previous=>[...previous,selectedOption]);
    // Check answer
    if (selectedOption === questions[currentQuestionIndex].correctAnswer) {
      setScore(prev => prev + 1);
    }

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedOption(null);
    } else {
      setIsFinished(true);
    }
  };

  const getLetter = (index: number) => String.fromCharCode(65 + index);
  const progressPercent = ((currentQuestionIndex) / questions.length) * 100;

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (isFinished) {
    return (
      <div className="quiz-container">
        <div className="quiz-header">
          <h1 className="quiz-title">Test Results</h1>
          <p className="quiz-subtitle">{course ? course.title : 'Course Assessment'}</p>
        </div>
        
        <div className="quiz-card results-screen">
          <div className={`score-circle ${passed ? 'pass' : 'fail'}`}>
            {finalScore}%
          </div>
          <h2 className="results-title">{passed ? 'Congratulations!' : 'Keep Practicing'}</h2>
          <p className="results-desc">
            {passed 
              ? `You successfully passed the assessment by scoring ${score} out of ${questions.length} correctly.`
              : `You scored ${score} out of ${questions.length}. Review the course materials and try again.`}
          </p>
          
          <div className="results-actions">
            {course?.preview?"Preview practice only":message}
            {passed && saved && (
              <button className="btn-return" onClick={() => router.push(course ? `/certificate/${course._id || params.id}` : '/dashboard')} style={{ background: 'var(--gold)', color: '#1a1a2e' }}>
                <i className="fas fa-award"></i> Claim Certificate
              </button>
            )}
            <button className="btn-return" onClick={() => router.push(course ? `/courses/${course._id || params.id}` : '/courses')}>
              Return to Course
            </button>
            <button className="btn-next" onClick={() => router.push('/dashboard')}>
              Go to Dashboard <i className="fas fa-arrow-right"></i>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];

  return (
    <div className="quiz-container">
      <div className="quiz-header">
        <h1 className="quiz-title">{course ? course.title : 'Course Assessment'}</h1>
        <p className="quiz-subtitle">Module Assessment Test</p>
      </div>

      <div className="quiz-card">
        <div className="quiz-progress-bar" style={{ width: `${progressPercent}%` }}></div>
        
        <div className="question-meta">
          <span>Question {currentQuestionIndex + 1} of {questions.length}</span>
          <span style={{ color: timeLeft < 30 ? '#ff6b6b' : '#a0aec0', fontSize: '1rem', fontWeight: 700, transition: 'color 0.3s' }}>
            <i className="fas fa-clock"></i> {formatTime(timeLeft)}
          </span>
        </div>

        <h2 className="question-text">{currentQuestion.question}</h2>

        <div className="options-grid">
          {currentQuestion.options.map((option: string, index: number) => (
            <button 
              key={index} 
              className={`option-btn ${selectedOption === index ? 'selected' : ''}`}
              onClick={() => setSelectedOption(index)}
            >
              <span className="option-letter">{getLetter(index)}</span>
              <span style={{ flex: 1 }}>{option}</span>
            </button>
          ))}
        </div>

        <div className="quiz-footer">
          <button 
            className="btn-next" 
            onClick={handleNext}
            disabled={selectedOption === null}
          >
            {currentQuestionIndex === questions.length - 1 ? 'Submit Test' : 'Next Question'}
            {currentQuestionIndex !== questions.length - 1 && <i className="fas fa-arrow-right"></i>}
          </button>
        </div>
      </div>
    </div>
  );
}
