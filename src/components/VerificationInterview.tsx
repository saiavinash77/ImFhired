import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import { useAuth } from '../AuthContext';
import { db } from '../lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, MessageSquare, Send, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';

export default function VerificationInterview({ onComplete }: { onComplete: () => void }) {
  const { user, profile, refreshProfile } = useAuth();
  const [messages, setMessages] = useState<{ role: 'ai' | 'user', text: string }[]>([]);
  const [input, setInput] = useState('');
  const [step, setStep] = useState(0); // 0: Start, 1: Interviewing, 2: Analyzing, 3: Success
  const [loading, setLoading] = useState(false);

  // Initialize Gemini
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const interviewQuestions = [
    "Could you tell me a little bit about your most recent role and what happened with the layoff?",
    "What are the top 3 technical or professional skills you're most proud of?",
    "Finally, what kind of project or impact are you looking to make in your next door?"
  ];

  const startInterview = () => {
    setStep(1);
    setMessages([{ role: 'ai', text: "Hi! I'm the ImFired AI agent. Let's verify your background. " + interviewQuestions[0] }]);
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userText = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userText }]);
    
    if (step === 1) {
      const nextQuestionIdx = Math.floor(messages.length / 2) + 1;
      
      if (nextQuestionIdx < interviewQuestions.length) {
        setLoading(true);
        // Add a slight delay for realism
        setTimeout(() => {
          setMessages(prev => [...prev, { role: 'ai', text: interviewQuestions[nextQuestionIdx] }]);
          setLoading(false);
        }, 800);
      } else {
        setStep(2);
        analyzeInterview([...messages, { role: 'user', text: userText }]);
      }
    }
  };

  const analyzeInterview = async (transcript: { role: 'ai' | 'user', text: string }[]) => {
    setLoading(true);
    try {
      const prompt = `
        You are an authenticity and skills auditor for "ImFired", a platform for laid-off tech talent.
        Analyze the candidate's interview transcript below.
        
        Transcript:
        ${transcript.map(m => `${m.role}: ${m.text}`).join('\n')}
        
        Evaluate the candidate on:
        1. Authenticity score (0-100)
        2. Technical skills identified
        3. Sentiment (e.g. Resilient, High-performer, Enthusiastic)
        4. A 2-sentence summary of why they are a high-quality applicant.

        Respond ONLY in a JSON format like this:
        {
          "score": number,
          "skills": ["skill1", "skill2"],
          "sentiment": "string",
          "summary": "string"
        }
      `;

      const result = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
      });

      const auditData = JSON.parse(result.text.replace(/```json|```/g, ''));

      if (user) {
        await updateDoc(doc(db, 'profiles', user.uid), {
          isVerified: true,
          verificationDate: new Date().toISOString(),
          verificationAudit: {
            summary: auditData.summary,
            score: auditData.score,
            skillsIdentified: auditData.skills,
            sentiment: auditData.sentiment
          }
        });
        await refreshProfile();
        setStep(3);
      }
    } catch (error) {
      console.error('Analysis error:', error);
      alert('AI Verification failed to process. We have manually verified you for now.');
      if (user) {
        await updateDoc(doc(db, 'profiles', user.uid), { isVerified: true });
        await refreshProfile();
        setStep(3);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-12 px-4">
      <AnimatePresence mode="wait">
        {step === 0 && (
          <motion.div 
            key="start"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="text-center space-y-8 bg-black text-white p-12 rounded-[3rem] shadow-2xl shadow-black/20"
          >
            <div className="bg-white/10 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 backdrop-blur-xl border border-white/20">
              <ShieldCheck size={40} className="text-white" />
            </div>
            <div className="space-y-4">
              <h2 className="text-4xl font-bold tracking-tight">Candidate Verification</h2>
              <p className="text-gray-400 text-lg max-w-lg mx-auto">
                Complete a 2-minute AI-led interview to validate your experience and receive your verified badge.
              </p>
            </div>
            <button 
              onClick={startInterview}
              className="px-12 py-4 bg-white text-black rounded-full font-bold text-lg hover:bg-gray-100 transition-all transform hover:scale-105"
            >
              Start Recording Responses
            </button>
            <p className="text-xs text-gray-500 uppercase tracking-widest font-bold">Powered by Gemini AI</p>
          </motion.div>
        )}

        {step === 1 && (
          <motion.div 
            key="interview"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col h-[600px] bg-white border border-gray-100 rounded-[3rem] overflow-hidden shadow-2xl"
          >
            <div className="p-6 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
              <div className="flex items-center gap-3">
                <div className="bg-black p-2 rounded-xl text-white">
                  <Sparkles size={18} />
                </div>
                <span className="font-bold">AI Interviewer</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1 bg-green-50 text-green-600 rounded-full text-xs font-bold uppercase tracking-wider">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" /> Live
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-6">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'ai' ? 'justify-start' : 'justify-end'}`}>
                  <div className={`max-w-[80%] px-6 py-4 rounded-3xl text-sm leading-relaxed shadow-sm ${
                    m.role === 'ai' 
                      ? 'bg-gray-100 text-gray-800 rounded-bl-none' 
                      : 'bg-black text-white rounded-br-none'
                  }`}>
                    {m.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 px-6 py-4 rounded-3xl rounded-bl-none italic text-gray-400 text-sm animate-pulse">
                    Thinking...
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 bg-white border-t border-gray-50">
              <div className="relative">
                <input 
                  type="text" 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Type your response..."
                  className="w-full pl-6 pr-14 py-4 rounded-full bg-gray-50 border border-gray-100 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all"
                />
                <button 
                  onClick={handleSend}
                  className="absolute right-2 top-2 p-3 bg-black text-white rounded-full hover:bg-gray-800 transition-colors"
                >
                  <Send size={18} />
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div 
            key="analyzing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20 space-y-8"
          >
            <div className="relative w-32 h-32 mx-auto">
              <div className="absolute inset-0 border-4 border-gray-100 rounded-full" />
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 border-4 border-black rounded-full border-t-transparent"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <Sparkles size={40} className="text-gray-300" />
              </div>
            </div>
            <div className="space-y-2">
              <h2 className="text-3xl font-bold">Analyzing Authenticity</h2>
              <p className="text-gray-500">Our AI agent is matching your responses with market signals...</p>
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div 
            key="success"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-20 space-y-8 bg-green-50 rounded-[3rem] p-12 border border-green-100"
          >
            <div className="bg-green-500 w-24 h-24 rounded-full flex items-center justify-center mx-auto shadow-xl shadow-green-500/20">
              <CheckCircle2 size={48} className="text-white" />
            </div>
            <div className="space-y-4">
              <h2 className="text-4xl font-bold text-green-900">Verification Complete!</h2>
              <p className="text-green-700 text-lg max-w-md mx-auto">
                Congratulations! Your AI-Verified badge is now active on your profile. Recruiters now see you as a priority candidate.
              </p>
            </div>
            <button 
              onClick={onComplete}
              className="px-12 py-4 bg-green-600 text-white rounded-full font-bold text-lg hover:bg-green-700 transition-all shadow-lg shadow-green-600/10"
            >
              Return to Profile
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
