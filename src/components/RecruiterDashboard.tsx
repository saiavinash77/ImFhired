import React, { useEffect, useState, Fragment } from 'react';
import { collection, query, getDocs, where, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Job, UserProfile } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Briefcase, Zap, Search, LayoutGrid, List, ChevronRight, Activity, Terminal, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../AuthContext';

export default function RecruiterDashboard() {
  const { user, profile } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [candidates, setCandidates] = useState<UserProfile[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<'talent' | 'jobs' | 'apps'>('talent');
  const [expandedCandidate, setExpandedCandidate] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      setLoading(true);
      try {
        // Fetch jobs posted by this recruiter
        const jobsQ = query(collection(db, 'jobs'), where('postedBy', '==', user.uid));
        const jobsSnap = await getDocs(jobsQ);
        setJobs(jobsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Job)));

        // Fetch all verified candidates from 'profiles' (mapping to existing schema)
        const talentQ = query(collection(db, 'profiles'), where('role', '==', 'candidate'), where('isVerified', '==', true));
        const talentSnap = await getDocs(talentQ);
        setCandidates(talentSnap.docs.map(doc => doc.data() as UserProfile));

        // Fetch applications for jobs posted by this recruiter
        const appsSnap = await getDocs(collection(db, 'applications'));
        setApplications(appsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  if (!loading && profile?.role !== 'recruiter' && jobs.length === 0) {
    return (
      <div className="max-w-7xl mx-auto py-24 px-6 text-center space-y-12">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="w-24 h-24 bg-gray-50 rounded-[2.5rem] flex items-center justify-center mx-auto border-2 border-gray-100 text-navy-950">
            <Briefcase size={40} />
          </div>
          <h2 className="text-5xl font-black uppercase tracking-tighter font-display">Recruiter Network</h2>
          <p className="text-xl text-gray-500 font-medium">
            Join the elite network of FAANG giants, top-tier VC firms, and high-growth startups hiring verified talent.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto py-12">
          {[
            { title: 'Verified Only', desc: 'Every candidate undergoes an AI-led authenticity interview.' },
            { title: 'High Intent', desc: 'Connect with talent specifically looking for their next door.' },
            { title: 'Direct Pipeline', desc: 'Broadcast roles directly into the talent feed instantly.' }
          ].map((feature, i) => (
            <div key={i} className="bg-white p-8 rounded-3xl border border-gray-100 text-left space-y-2">
              <h4 className="font-black uppercase text-[10px] tracking-widest text-blue-600">{feature.title}</h4>
              <p className="text-sm font-bold text-navy-950">{feature.desc}</p>
            </div>
          ))}
        </div>

        <button 
          onClick={() => setActiveView('jobs')}
          className="px-12 py-5 bg-navy-950 text-white rounded-[2rem] font-black uppercase tracking-widest hover:bg-navy-900 transition-all shadow-2xl shadow-navy-950/20"
        >
          Post Your First Role
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-24 px-6 space-y-16">
      {/* Dashboard Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2 px-3 py-1 bg-gray-100 rounded-full w-fit">
            <Activity size={14} className="text-black" />
            <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">System Live</span>
          </div>
          <h2 className="text-5xl font-black uppercase tracking-tighter font-display">Command Center</h2>
          <p className="text-xl text-gray-500 font-medium max-w-xl">
            Real-time talent intelligence and application management.
          </p>
        </div>

        <div className="flex p-1.5 bg-gray-100 rounded-2xl">
          <button 
            onClick={() => setActiveView('talent')}
            className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'talent' ? 'bg-navy-950 text-white shadow-xl shadow-navy-950/20' : 'text-gray-400 hover:text-navy-950'}`}
          >
            Talent Pool
          </button>
          <button 
            onClick={() => setActiveView('apps')}
            className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'apps' ? 'bg-navy-950 text-white shadow-xl shadow-navy-950/20' : 'text-gray-400 hover:text-navy-950'}`}
          >
            Applications
          </button>
          <button 
            onClick={() => setActiveView('jobs')}
            className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeView === 'jobs' ? 'bg-navy-950 text-white shadow-xl shadow-navy-950/20' : 'text-gray-400 hover:text-navy-950'}`}
          >
            Active Roles
          </button>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: 'Verified Talent', value: candidates.length, icon: Users, color: 'text-blue-600' },
          { label: 'Total Inflow', value: applications.length, icon: Activity, color: 'text-green-600' },
          { label: 'Active Roles', value: jobs.length, icon: Briefcase, color: 'text-purple-600' },
          { label: 'Priority Alerts', value: applications.filter(a => a.isVerified).length, icon: Zap, color: 'text-yellow-500' },
        ].map((stat, i) => (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={stat.label} 
            className="bg-white border-2 border-gray-100 p-8 rounded-[2.5rem] space-y-4 hover:border-navy-950/10 transition-all group"
          >
            <div className={`w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center ${stat.color} group-hover:bg-navy-950 group-hover:text-white transition-all`}>
              <stat.icon size={24} />
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">{stat.label}</p>
              <h4 className="text-4xl font-black font-display tracking-tight leading-none text-navy-950">{stat.value}</h4>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="bg-white border-2 border-gray-100 rounded-[3rem] overflow-hidden shadow-2xl shadow-navy-950/[0.02]">
        <div className="p-8 border-b-2 border-gray-50 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-navy-950 rounded-xl flex items-center justify-center text-white">
              <Terminal size={18} />
            </div>
            <h3 className="text-xl font-black uppercase tracking-tighter text-navy-950">
              {activeView === 'talent' ? 'Verified Talent Pool' : activeView === 'apps' ? 'Incoming Applications' : 'Broadcast History'}
            </h3>
          </div>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={16} />
            <input 
              placeholder="Query matrix..." 
              className="pl-12 pr-6 py-2.5 bg-gray-50 border-2 border-transparent focus:border-navy-950 rounded-full outline-none text-xs font-bold transition-all text-navy-950"
            />
          </div>
        </div>

        <div className="overflow-x-auto min-h-[400px]">
          {loading ? (
            <div className="p-20 text-center animate-pulse space-y-4">
              <Activity className="mx-auto text-gray-200" size={48} />
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Retrieving intelligence...</p>
            </div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-gray-50/50">
                <tr>
                  {activeView === 'talent' && <>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-gray-400">Candidate</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-gray-400">Specialization</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-gray-400">Verification</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-gray-400 text-right">Action</th>
                  </>}
                  {activeView === 'apps' && <>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-gray-400">Applicant</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-gray-400">Role ID</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-gray-400">Priority</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-gray-400 text-right">Status</th>
                  </>}
                  {activeView === 'jobs' && <>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-gray-400">Job Title</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-gray-400">Category</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-gray-400">Reach</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-gray-400 text-right">Metrics</th>
                  </>}
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-gray-50">
                <AnimatePresence mode="popLayout">
                  {activeView === 'talent' && candidates.map((c, i) => (
                    <React.Fragment key={c.userId}>
                      <motion.tr 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        onClick={() => setExpandedCandidate(expandedCandidate === c.userId ? null : c.userId)}
                        className={`group hover:bg-gray-50/50 transition-colors cursor-pointer ${expandedCandidate === c.userId ? 'bg-gray-50' : ''}`}
                      >
                        <td className="px-8 py-6">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-bold text-gray-400 group-hover:bg-navy-950 group-hover:text-white transition-colors">
                              {c.name.charAt(0)}
                            </div>
                            <div className="space-y-0.5">
                              <p className="font-bold text-navy-900 group-hover:text-navy-950">{c.name}</p>
                              <p className="text-[10px] font-medium text-gray-400">{c.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <div className="flex flex-wrap gap-1">
                            {c.skills?.slice(0, 2).map(s => (
                              <span key={s} className="px-2 py-0.5 bg-gray-100 text-[9px] font-black uppercase tracking-tighter text-gray-500 rounded-md">{s}</span>
                            ))}
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2 px-3 py-1 bg-navy-950 text-white rounded-full text-[9px] font-black uppercase tracking-widest w-fit shadow-lg shadow-navy-950/10">
                              <Zap size={10} className="text-yellow-400 fill-yellow-400" /> AI-Verified
                            </div>
                            {c.verificationAudit && (
                              <span className="text-[9px] font-bold text-blue-600 uppercase tracking-widest ml-1">
                                Score: {c.verificationAudit.score}%
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-8 py-6 text-right">
                          <button className={`p-2 transition-transform ${expandedCandidate === c.userId ? 'rotate-90 text-navy-950' : 'text-gray-300 hover:text-navy-950'}`}>
                            <ChevronRight size={20} />
                          </button>
                        </td>
                      </motion.tr>
                      {expandedCandidate === c.userId && (
                        <motion.tr 
                          initial={{ opacity: 0, height: 0 }} 
                          animate={{ opacity: 1, height: 'auto' }}
                          className="bg-gray-50/50"
                        >
                          <td colSpan={4} className="px-12 py-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                              <div className="space-y-4">
                                <h5 className="text-[10px] font-black uppercase tracking-widest text-gray-400">AI Intelligence Summary</h5>
                                <p className="text-sm text-navy-900 leading-relaxed font-medium">
                                  {c.verificationAudit?.summary || "Market-aligned candidate with verified layoff status and technical competency in established growth vectors."}
                                </p>
                                <div className="flex gap-2">
                                  <span className="px-3 py-1 bg-white border border-gray-100 rounded-full text-[10px] font-bold text-gray-500 capitalize">
                                    Sentiment: {c.verificationAudit?.sentiment || "Resilient"}
                                  </span>
                                </div>
                              </div>
                              <div className="space-y-4">
                                <h5 className="text-[10px] font-black uppercase tracking-widest text-gray-400">Verified Skill Matrix</h5>
                                <div className="flex flex-wrap gap-2">
                                  {(c.verificationAudit?.skillsIdentified || c.skills || []).map(s => (
                                    <div key={s} className="flex items-center gap-2 px-4 py-2 bg-white border-2 border-gray-100 rounded-2xl shadow-sm">
                                      <CheckCircle2 size={12} className="text-blue-500" />
                                      <span className="text-[10px] font-black uppercase tracking-widest text-navy-950">{s}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </td>
                        </motion.tr>
                      )}
                    </React.Fragment>
                  ))}

                  {activeView === 'apps' && applications.map((a) => (
                    <motion.tr 
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      key={a.id} className="group hover:bg-gray-50/50 transition-colors cursor-pointer"
                    >
                      <td className="px-8 py-6 font-bold text-navy-900">{a.candidateName}</td>
                      <td className="px-8 py-6 text-[10px] font-mono text-gray-400">{a.jobId?.slice(-8)}</td>
                      <td className="px-8 py-6">
                        {a.isVerified ? (
                          <div className="text-yellow-500 flex items-center gap-1 font-black text-[10px] uppercase tracking-widest">
                            <Zap size={14} className="fill-yellow-500" /> High Priority
                          </div>
                        ) : (
                          <span className="text-gray-300 text-[10px] font-bold uppercase tracking-widest">Standard</span>
                        )}
                      </td>
                      <td className="px-8 py-6 text-right">
                        <span className="px-3 py-1 bg-green-50 text-green-600 rounded-full text-[10px] font-black uppercase tracking-widest">Recieved</span>
                      </td>
                    </motion.tr>
                  ))}
                  
                  {activeView === 'jobs' && jobs.map((j) => (
                    <motion.tr 
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      key={j.id} className="group hover:bg-gray-50/50 transition-colors cursor-pointer"
                    >
                      <td className="px-8 py-6 font-bold text-navy-900">{j.title} at {j.company}</td>
                      <td className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-gray-400">{j.category}</td>
                      <td className="px-8 py-6">
                        <span className="text-[10px] font-mono text-gray-400">{j.location}</span>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <button className="text-[10px] font-black uppercase tracking-widest bg-gray-50 px-4 py-2 rounded-full hover:bg-navy-950 hover:text-white transition-colors">Broadcast Log</button>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
                {((activeView === 'talent' && candidates.length === 0) || 
                  (activeView === 'apps' && applications.length === 0) ||
                  (activeView === 'jobs' && jobs.length === 0)) && !loading && (
                    <tr>
                      <td colSpan={4} className="py-20 text-center text-gray-300">
                        <Activity className="mx-auto mb-4 opacity-20" size={40} />
                        <p className="text-[10px] font-black uppercase tracking-widest">No active protocol detected in this sector</p>
                      </td>
                    </tr>
                  )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
