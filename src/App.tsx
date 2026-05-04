import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './AuthContext';
import { signInWithGoogle, logout } from './lib/firebase';
import { Briefcase, User as UserIcon, LogOut, CheckCircle, Search, Terminal, Menu, X, ShieldCheck, Zap, Sparkles, Globe, Users, LayoutGrid, List, ChevronRight, Activity, Bell } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import JobBoard from './components/JobBoard';
import { Toaster, toast } from 'sonner';
import ProfileSetup from './components/ProfileSetup';
import VerificationInterview from './components/VerificationInterview';
import RecruiterDashboard from './components/RecruiterDashboard';
import RecruiterOnboarding from './components/RecruiterOnboarding';

import Logo from './components/Logo';

import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from './lib/firebase';

function Navigation({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (tab: string) => void }) {
  const { user, profile } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'notifications'), where('userId', '==', user.uid), orderBy('timestamp', 'desc'));
    return onSnapshot(q, (snap) => {
      setNotifications(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
  }, [user]);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-gray-100 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div 
          onClick={() => setActiveTab('home')} 
          className="flex items-center gap-3 cursor-pointer group"
        >
          <Logo className="w-10 h-10" />
          <span className="text-2xl font-black tracking-tighter uppercase font-display text-navy-950">ImFired</span>
        </div>

        <div className="hidden md:flex items-center gap-8">
          <button 
            onClick={() => setActiveTab('jobs')} 
            className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all ${activeTab === 'jobs' ? 'text-blue-600' : 'text-gray-400 hover:text-navy-950'}`}
          >
            Find Jobs
          </button>
          <button 
            onClick={() => setActiveTab('profile')} 
            className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all ${activeTab === 'profile' ? 'text-blue-600' : 'text-gray-400 hover:text-navy-950'}`}
          >
            Network Profile
          </button>
          <button 
            onClick={() => setActiveTab('recruiter')} 
            className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all ${activeTab === 'recruiter' ? 'text-blue-600' : 'text-gray-400 hover:text-navy-950'}`}
          >
            Employers
          </button>
        </div>

        <div className="flex items-center gap-4">
          <AnimatePresence mode="wait">
            {user ? (
              <motion.div 
                key="user"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-4"
              >
                <div className="hidden sm:flex items-center gap-3 bg-gray-50 pl-2 pr-4 py-1.5 rounded-full border border-gray-100">
                  <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-[10px] text-white font-bold">
                    {user.displayName?.charAt(0)}
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 whitespace-nowrap">{user.displayName}</span>
                  {profile?.isVerified && <Zap size={10} className="text-blue-600 fill-blue-600" />}
                </div>
                
                <div className="relative">
                  <button 
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="p-2 text-gray-400 hover:text-navy-950 transition-colors relative"
                  >
                    <Bell size={20} />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
                    )}
                  </button>
                  
                  <AnimatePresence>
                    {showNotifications && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute right-0 mt-2 w-80 bg-white border border-gray-100 rounded-3xl shadow-2xl overflow-hidden z-50 py-4"
                      >
                        <div className="px-6 py-2 border-b border-gray-50 flex justify-between items-center mb-2">
                          <span className="text-[10px] font-black uppercase tracking-widest text-navy-950">Broadcasts</span>
                          <span className="text-[10px] font-bold text-gray-400">{unreadCount} Unread</span>
                        </div>
                        <div className="max-h-[400px] overflow-y-auto px-2">
                          {notifications.length === 0 ? (
                            <div className="p-8 text-center text-gray-400">
                              <Bell size={32} className="mx-auto mb-2 opacity-10" />
                              <p className="text-[10px] font-bold uppercase tracking-widest">No new activity</p>
                            </div>
                          ) : (
                            notifications.map(n => (
                              <div key={n.id} className="p-4 hover:bg-gray-50 rounded-2xl transition-colors cursor-pointer space-y-1">
                                <p className="text-xs font-bold text-navy-900">{n.title}</p>
                                <p className="text-[10px] text-gray-500 line-clamp-2">{n.message}</p>
                              </div>
                            ))
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button 
                  onClick={async () => {
                    await logout();
                    toast.success('Disconnected from network');
                  }} 
                  className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                >
                  <LogOut size={18} />
                </button>
              </motion.div>
            ) : (
              <motion.button 
                key="login"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onClick={async () => {
                  try {
                    const ok = await signInWithGoogle();
                    if (ok) toast.success('Connection established');
                  } catch (e: any) {
                    toast.error('Connection failed.');
                  }
                }}
                className="bg-navy-950 text-white px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-navy-900 transition-all shadow-xl shadow-navy-950/10"
              >
                Sign Up
              </motion.button>
            )}
          </AnimatePresence>
          <button className="md:hidden p-2" onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? <X className="text-navy-950" /> : <Menu className="text-navy-950" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-t border-gray-100 pt-6 pb-4 space-y-2"
          >
            <button onClick={() => { setActiveTab('jobs'); setIsOpen(false); }} className="block w-full text-left text-[10px] font-black uppercase tracking-[0.2em] py-4 hover:bg-gray-50 rounded-2xl px-6 text-navy-950">Find Jobs</button>
            <button onClick={() => { setActiveTab('profile'); setIsOpen(false); }} className="block w-full text-left text-[10px] font-black uppercase tracking-[0.2em] py-4 hover:bg-gray-50 rounded-2xl px-6 text-navy-950">Network Profile</button>
            <button onClick={() => { setActiveTab('recruiter'); setIsOpen(false); }} className="block w-full text-left text-[10px] font-black uppercase tracking-[0.2em] py-4 hover:bg-gray-50 rounded-2xl px-6 text-navy-950">Employers</button>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

function Hero({ onTabChange }: { onTabChange: (tab: string) => void }) {
  const { user } = useAuth();
  return (
    <div className="bg-white pt-32 pb-20 px-4 transition-colors grid-bg">
      <div className="max-w-6xl mx-auto space-y-24 relative z-10">
        {/* Massive Headline Section */}
        <div className="flex flex-col items-center text-center space-y-10">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex items-center gap-4 bg-gray-50 pl-2 pr-6 py-2 rounded-full border border-gray-100 shadow-sm"
          >
            <Logo className="w-8 h-8" />
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-navy-950">The Next Door For laid Off people</span>
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-[12vw] sm:text-[10vw] lg:text-[8vw] font-black leading-[0.85] tracking-tighter uppercase font-display text-navy-950"
          >
            If you're <span className="relative inline-block text-navy-950 glow-text">
              fired
              <div className="absolute inset-0 flex items-center justify-center">
                {/* Visual Red Cross */}
                <div className="relative w-full h-1 md:h-2">
                  <div className="absolute inset-0 bg-red-600 rounded-full rotate-12 opacity-90 shadow-[0_0_15px_rgba(220,38,38,0.7)]" />
                  <div className="absolute inset-0 bg-red-600 rounded-full -rotate-12 opacity-90 shadow-[0_0_15px_rgba(220,38,38,0.7)]" />
                </div>
              </div>
            </span>,<br />
            get ready to be <span className="relative inline-block">
              hired.
              <div className="absolute -bottom-2 sm:-bottom-4 left-0 right-0 h-2 md:h-4 bg-green-400 opacity-30 rounded-full -rotate-1" />
              <div className="absolute -bottom-1 sm:-bottom-2 left-0 right-0 h-1 md:h-1.5 bg-green-500 rounded-full shadow-[0_0_10px_rgba(34,197,94,0.4)]" />
            </span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-xl md:text-2xl text-gray-700 font-medium max-w-2xl mx-auto leading-relaxed"
          >
            “ImFired connects laid‑off and fast‑moving job seekers with verified experience to companies seeking quality talent through AI‑driven recruitment.”
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex flex-col sm:flex-row gap-6 justify-center pt-8"
          >
            <button 
              onClick={async () => {
                if (user) {
                  onTabChange('jobs');
                } else {
                  try {
                    const ok = await signInWithGoogle();
                    if (ok) {
                      toast.success('Access granted to the network.');
                      onTabChange('jobs');
                    }
                  } catch (e) {
                    toast.error('Sign-in failed. Please check your browser filters.');
                  }
                }
              }}
              className="px-12 py-5 bg-navy-950 text-white rounded-[2rem] font-black uppercase tracking-widest hover:bg-navy-900 transition-all transform hover:scale-105 shadow-2xl shadow-navy-950/20"
            >
              Sign Up to Network
            </button>
            <button 
              onClick={() => onTabChange('recruiter')}
              className="px-12 py-5 bg-white text-navy-950 border-2 border-gray-100 rounded-[2rem] font-black uppercase tracking-widest hover:bg-gray-50 transition-all"
            >
              For Employers
            </button>
          </motion.div>
        </div>

        {/* Bento / Feature Grid - Trust Building */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 h-fit md:h-[600px]">
          <motion.div 
            whileHover={{ scale: 1.01 }}
            className="md:col-span-8 bg-gray-50 rounded-[3rem] p-12 relative overflow-hidden group flex flex-col justify-end border border-gray-100"
          >
            <div className="absolute top-0 right-0 p-12 opacity-[0.05] group-hover:opacity-[0.1] transition-opacity">
              <ShieldCheck size={400} className="text-blue-500" />
            </div>
            <div className="space-y-4 relative">
              <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white">
                <ShieldCheck size={32} />
              </div>
              <h3 className="text-4xl font-black uppercase tracking-tighter text-navy-950">AI Verification</h3>
              <p className="text-lg text-gray-500 font-medium max-w-md">Our agents conduct deep-dive interviews to verify skills and authenticity, giving you priority access to elite recruiters.</p>
            </div>
          </motion.div>

          <motion.div 
            whileHover={{ scale: 1.01 }}
            className="md:col-span-4 bg-blue-600 rounded-[3rem] p-12 text-white flex flex-col justify-between shadow-2xl shadow-blue-600/20"
          >
            <div className="flex justify-between items-start">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                <Terminal size={24} />
              </div>
              <p className="text-[10px] font-black uppercase tracking-widest opacity-50 font-mono">Agent v2.0</p>
            </div>
            <div className="space-y-4">
              <h3 className="text-3xl font-black uppercase tracking-tighter">FAANG Agents</h3>
              <p className="text-blue-100 font-medium">Daily fresh pulls from top-tier companies and high-growth tech portfolios.</p>
            </div>
          </motion.div>

          <motion.div 
            whileHover={{ scale: 1.01 }}
            className="md:col-span-4 bg-white border border-gray-100 rounded-[3rem] p-12 flex flex-col justify-center items-center text-center space-y-6"
          >
            <div className="text-7xl font-black font-display tracking-tight text-blue-600 opacity-20 uppercase">500+</div>
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Weekly Talent Inflow</p>
          </motion.div>

          <motion.div 
            whileHover={{ scale: 1.01 }}
            className="md:col-span-8 bg-blue-600 rounded-[3rem] p-12 text-white relative overflow-hidden group flex items-center shadow-2xl shadow-blue-600/20"
          >
            <div className="absolute top-0 right-0 p-12 opacity-20 blur-2xl">
              <Globe size={300} />
            </div>
            <div className="space-y-4 relative">
              <h3 className="text-4xl font-black uppercase tracking-tighter">Targeted Lists</h3>
              <p className="text-lg text-blue-100 font-medium max-w-lg font-display">Specialized feeds for Big Tech, Startups, and high-growth sectors. Unified in one view.</p>
            </div>
          </motion.div>
        </div>

        {/* Brands Section */}
        <div className="pt-12 text-center space-y-12">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.4em]">Top Tech Leaders & FAANG Job Postings</p>
          
          <div className="relative overflow-hidden w-full py-8 group">
            {/* Mirror gradients for smooth fade */}
            <div className="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-white to-transparent z-10" />
            <div className="absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-white to-transparent z-10" />
            
            <div className="marquee-content opacity-30 grayscale hover:grayscale-0 transition-opacity hover:opacity-100 flex items-center">
               <img src="https://upload.wikimedia.org/wikipedia/commons/2/2f/Google_2015_logo.svg" alt="Google" className="h-6 mx-10" referrerPolicy="no-referrer" />
               <img src="https://upload.wikimedia.org/wikipedia/commons/7/7b/Meta_Platforms_Inc._logo.svg" alt="Meta" className="h-6 mx-10" referrerPolicy="no-referrer" />
               <img src="https://upload.wikimedia.org/wikipedia/commons/b/ba/Stripe_Logo%2C_revised_2016.svg" alt="Stripe" className="h-8 mx-10" referrerPolicy="no-referrer" />
               <img src="https://upload.wikimedia.org/wikipedia/commons/3/30/Anthropic_logo.svg" alt="Anthropic" className="h-6 mx-10" referrerPolicy="no-referrer" />
               <img src="https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg" alt="Apple" className="h-8 mx-10" referrerPolicy="no-referrer" />
               <img src="https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg" alt="Amazon" className="h-6 mx-10" referrerPolicy="no-referrer" />
               {/* Loop Duplication */}
               <img src="https://upload.wikimedia.org/wikipedia/commons/2/2f/Google_2015_logo.svg" alt="Google" className="h-6 mx-10" referrerPolicy="no-referrer" />
               <img src="https://upload.wikimedia.org/wikipedia/commons/7/7b/Meta_Platforms_Inc._logo.svg" alt="Meta" className="h-6 mx-10" referrerPolicy="no-referrer" />
               <img src="https://upload.wikimedia.org/wikipedia/commons/b/ba/Stripe_Logo%2C_revised_2016.svg" alt="Stripe" className="h-8 mx-10" referrerPolicy="no-referrer" />
               <img src="https://upload.wikimedia.org/wikipedia/commons/3/30/Anthropic_logo.svg" alt="Anthropic" className="h-6 mx-10" referrerPolicy="no-referrer" />
               <img src="https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg" alt="Apple" className="h-8 mx-10" referrerPolicy="no-referrer" />
               <img src="https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg" alt="Amazon" className="h-6 mx-10" referrerPolicy="no-referrer" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AppContent() {
  const { user, profile, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('home');

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-black"></div>
      </div>
    );
  }

  // Redirect to profile setup if not complete
  const renderContent = () => {
    if (user && !profile && activeTab !== 'profile') {
      return <ProfileSetup onComplete={() => setActiveTab('home')} />;
    }

    if (user && profile?.role === 'recruiter' && !profile.recruiterMetadata?.onboardingCompleted && activeTab !== 'profile') {
      return <RecruiterOnboarding onComplete={() => setActiveTab('recruiter')} />;
    }

    switch (activeTab) {
      case 'jobs':
        return <JobBoard />;
      case 'profile':
        return (
          <div className="max-w-4xl mx-auto py-12 px-4 space-y-8">
            <ProfileSetup />
            {profile?.role === 'candidate' && !profile.isVerified && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-blue-50 border border-blue-100 p-8 rounded-3xl"
              >
                <div className="flex items-start gap-4">
                  <div className="bg-blue-500 text-white p-2 rounded-xl">
                    <ShieldCheck size={24} />
                  </div>
                  <div className="flex-1 space-y-2">
                    <h3 className="text-xl font-bold text-blue-900">Get AI Verified</h3>
                    <p className="text-blue-700">Complete a short automated interview to receive your verified badge and get 5x more visibility from recruiters.</p>
                    <button 
                      onClick={() => setActiveTab('verify')}
                      className="mt-4 bg-blue-600 text-white px-6 py-2 rounded-full text-sm font-semibold hover:bg-blue-700 transition-colors"
                    >
                      Start AI Interview
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
            {profile?.isVerified && (
              <div className="bg-green-50 border border-green-100 p-6 rounded-3xl flex items-center gap-4">
                <CheckCircle className="text-green-500" size={32} />
                <div>
                  <h3 className="font-bold text-green-900">You're AI Verified!</h3>
                  <p className="text-green-700">Recruiters see your badge as a signal of authenticity.</p>
                </div>
              </div>
            )}
          </div>
        );
      case 'verify':
        return <VerificationInterview onComplete={() => setActiveTab('profile')} />;
      case 'recruiter':
        return <RecruiterDashboard />;
      default:
        return <Hero onTabChange={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-white transition-colors">
      <Navigation activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="bg-white">
        {renderContent()}
      </main>
      <footer className="bg-gray-50 border-t border-gray-100 py-16 mt-20">
        <div className="max-w-7xl mx-auto px-4 text-center space-y-8">
          <div className="flex items-center justify-center gap-3">
            <Logo className="w-8 h-8" />
          </div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-300">© 2026 Platform. Scaled for Global Talent Flow.</p>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" />
      <AppContent />
    </AuthProvider>
  );
}

