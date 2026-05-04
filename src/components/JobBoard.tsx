import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, getDocs, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Job, JobCategory, CompanyType } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Search, MapPin, Briefcase, ExternalLink, Filter, Zap, Plus, Globe, Building2, Rocket, Landmark } from 'lucide-react';
import { useAuth } from '../AuthContext';

const CATEGORIES: JobCategory[] = ['Engineering', 'Product', 'Operations', 'Design', 'Marketing', 'Other'];
const JOB_FUNCTIONS = ['Engineering', 'Product Management', 'Design', 'Marketing', 'Sales', 'Operations', 'Finance', 'Human Resources', 'Legal', 'Data Science'];
const INDUSTRIES = ['Technology', 'Healthcare', 'Finance', 'Education', 'Energy', 'Retail', 'Transportation', 'Real Estate', 'Media', 'Other'];
const COMPANY_SIZES = ['All', '1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'];
const JOB_TYPES = ['Full-time', 'Internship', 'Contract', 'Freelance'];
const COMPANY_TYPES: { label: string; value: CompanyType | 'All'; icon: any }[] = [
  { label: 'All Jobs', value: 'All', icon: Briefcase },
  { label: 'FAANG', value: 'FAANG', icon: Building2 },
  { label: 'Startups', value: 'Startup', icon: Rocket },
  { label: 'Other', value: 'Other', icon: Landmark },
];

export default function JobBoard() {
  const { profile, user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<JobCategory | 'All'>('All');
  const [companyTypeFilter, setCompanyTypeFilter] = useState<CompanyType | 'All'>('All');
  const [search, setSearch] = useState('');
  const [skillsSearch, setSkillsSearch] = useState('');
  const [locationSearch, setLocationSearch] = useState('');
  const [companySearch, setCompanySearch] = useState('');
  const [selectedJobTypes, setSelectedJobTypes] = useState<string[]>(['Full-time', 'Internship']);
  const [selectedJobFunction, setSelectedJobFunction] = useState('All');
  const [selectedIndustry, setSelectedIndustry] = useState('All');
  const [selectedCompanySize, setSelectedCompanySize] = useState('All');
  const [minExperience, setMinExperience] = useState<number | ''>('');
  const [isScraping, setIsScraping] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  // New job state
  const [newJob, setNewJob] = useState<Partial<Job>>({
    company: '',
    title: '',
    location: '',
    type: 'Full-time',
    category: 'Engineering',
    companyType: 'Other',
    description: '',
    experienceYears: 0,
    companySize: '11-50',
    jobFunction: 'Engineering',
    industry: 'Technology',
    skills: [],
  });

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'jobs'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      let jobsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Job));
      
      // Inject high-fidelity mock data if empty (Simulator mode)
      if (jobsData.length === 0) {
        jobsData = [
          {
            id: 'faang-1',
            company: 'Google',
            companyType: 'FAANG',
            title: 'Staff Software Engineer, AI Infrastructure',
            location: 'Mountain View, CA',
            type: 'Full-time',
            category: 'Engineering',
            description: 'Redefining search with the next generation of generative models. Join our core infra team building high-performance serving stacks for LLMs. You will optimize inference kernels and latency at Google-scale.',
            isScraped: true,
            applyUrl: 'https://careers.google.com',
            createdAt: new Date().toISOString(),
            experienceYears: 8,
            companySize: '1000+',
            jobFunction: 'Engineering',
            industry: 'Technology',
            skills: ['Python', 'C++', 'Distributed Systems', 'LLMs'],
          },
          {
            id: 'ms-1',
            company: 'Microsoft',
            companyType: 'Tech Giant',
            title: 'Principal Software Engineer, Azure AI',
            location: 'Redmond, WA',
            type: 'Full-time',
            category: 'Engineering',
            description: 'Lead the development of scalable AI infrastructure on Azure. You will be responsible for architecting high-availability systems for global deployment of deep learning models.',
            isScraped: true,
            applyUrl: 'https://careers.microsoft.com',
            createdAt: new Date(Date.now() - 86400000).toISOString(),
            experienceYears: 10,
            companySize: '1000+',
            jobFunction: 'Engineering',
            industry: 'Technology',
            skills: ['Azure', 'Cloud Architecture', 'Python', 'Kubernetes'],
          },
          {
            id: 'startup-1',
            company: 'Anthropic',
            companyType: 'Startup',
            title: 'Product Designer (Safety Systems)',
            location: 'San Francisco, CA',
            type: 'Full-time',
            category: 'Design',
            description: 'Crafting the interaction models for constitutional AI. Focus on human-AI safety interfaces and explainability tools for complex model behaviors and alignment goals.',
            isScraped: true,
            applyUrl: 'https://www.anthropic.com/careers',
            createdAt: new Date(Date.now() - 172800000).toISOString(),
            experienceYears: 4,
            companySize: '201-500',
            jobFunction: 'Design',
            industry: 'Technology',
            skills: ['Figma', 'UI/UX', 'AI Alignment'],
          },
          {
            id: 'intern-1',
            company: 'Stripe',
            companyType: 'Other',
            title: 'Software Engineering Intern',
            location: 'Dublin, Ireland',
            type: 'Internship',
            category: 'Engineering',
            description: 'Work on globally distributed financial infrastructure. You will be embedded in a core engineering team and work on production features impacting millions of businesses.',
            isScraped: true,
            applyUrl: 'https://stripe.com/jobs',
            createdAt: new Date(Date.now() - 50000000).toISOString(),
            experienceYears: 0,
            companySize: '1000+',
            jobFunction: 'Engineering',
            industry: 'Finance',
            skills: ['Ruby', 'Java', 'SQL'],
          },
          {
            id: 'faang-2',
            company: 'Meta',
            companyType: 'FAANG',
            title: 'Senior Product Manager, Llama Ecosystem',
            location: 'Remote',
            type: 'Full-time',
            category: 'Product',
            description: 'Driving adoption of open-source Llama models across the developer ecosystem. You will lead strategic partnerships and technical evangelism to solidify Metas leadership in open AI.',
            isScraped: true,
            applyUrl: 'https://www.metacareers.com',
            createdAt: new Date(Date.now() - 259200000).toISOString(),
            experienceYears: 7,
            companySize: '1000+',
            jobFunction: 'Product Management',
            industry: 'Technology',
            skills: ['Product Strategy', 'AI', 'Developer Relations'],
          }
        ];
      }
      
      setJobs(jobsData);
    } catch (error) {
      console.error('Error fetching jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const handleScrape = async () => {
    if (!user) {
      alert('Please sign in to refresh and sync agent data.');
      return;
    }
    setIsScraping(true);
    try {
      const res = await fetch('/api/jobs/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: 'https://news.ycombinator.com/jobs' })
      });
      const data = await res.json();
      
      if (data.success) {
        await fetchJobs();
      } else {
        throw new Error(data.error || 'Failed to scrape jobs');
      }
    } catch (error) {
      console.error('Scraping error:', error);
      alert('Failed to refresh data. Please check your connection or try again later.');
    } finally {
      setIsScraping(false);
    }
  };

  const handleAddJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const jobData = {
        ...newJob,
        postedBy: user.uid,
        isScraped: false,
        createdAt: new Date().toISOString()
      };
      await addDoc(collection(db, 'jobs'), jobData);
      setShowAddModal(false);
      await fetchJobs();
    } catch (error) {
      console.error('Error adding job:', error);
    }
  };

  const handleApply = async (job: Job) => {
    if (!user || !profile) return;
    try {
      await addDoc(collection(db, 'applications'), {
        jobId: job.id,
        candidateId: user.uid,
        candidateName: profile.name,
        isVerified: profile.isVerified || false,
        appliedAt: new Date().toISOString()
      });
      alert(`Applied to ${job.company} successfully!`);
    } catch (error) {
      console.error('Error applying:', error);
      alert('Failed to apply. You might have already applied or there was a permission error.');
    }
  };

  const filteredJobs = jobs.filter(job => {
    const matchesCategory = filter === 'All' || job.category === filter;
    const matchesCompanyType = companyTypeFilter === 'All' || job.companyType === companyTypeFilter;
    
    const matchesSearch = !search || job.title.toLowerCase().includes(search.toLowerCase()) || 
                          job.company.toLowerCase().includes(search.toLowerCase());
    
    const matchesSkills = !skillsSearch || (job.skills?.some(s => s.toLowerCase().includes(skillsSearch.toLowerCase())) || job.title.toLowerCase().includes(skillsSearch.toLowerCase()));
    
    const matchesLocation = !locationSearch || job.location.toLowerCase().includes(locationSearch.toLowerCase());
    
    const matchesCompany = !companySearch || job.company.toLowerCase().includes(companySearch.toLowerCase());
    
    const matchesJobType = selectedJobTypes.length === 0 || selectedJobTypes.includes(job.type);
    
    const matchesJobFunction = selectedJobFunction === 'All' || job.jobFunction === selectedJobFunction || job.category === selectedJobFunction;
    
    const matchesIndustry = selectedIndustry === 'All' || job.industry === selectedIndustry;
    
    const matchesCompanySize = selectedCompanySize === 'All' || job.companySize === selectedCompanySize;
    
    const matchesExperience = minExperience === '' || (job.experienceYears !== undefined && job.experienceYears >= minExperience);

    return matchesCategory && matchesSearch && matchesCompanyType && matchesSkills && matchesLocation && matchesCompany && matchesJobType && matchesJobFunction && matchesIndustry && matchesCompanySize && matchesExperience;
  });

  return (
    <div className="max-w-7xl mx-auto py-16 px-4 space-y-16">
      {/* Search and Header Section */}
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div className="space-y-2">
            <h2 className="text-4xl md:text-5xl font-black tracking-tighter text-navy-950 uppercase font-display">
              Find Jobs
            </h2>
            <p className="text-xl text-gray-500 font-medium max-w-xl font-display">
              Curated opportunities from established giants, high-growth startups, and specialized tech sectors.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {profile?.role === 'recruiter' && (
              <button 
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 bg-navy-950 text-white px-8 py-3.5 rounded-full text-base font-bold hover:bg-navy-900 transition-all shadow-2xl shadow-navy-950/10"
              >
                <Plus size={20} /> Post Role
              </button>
            )}
            <button 
              onClick={handleScrape}
              disabled={isScraping}
              className={`flex items-center gap-3 px-8 py-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest hover:bg-blue-500 transition-all border-2 border-transparent disabled:opacity-50 ${isScraping ? 'animate-pulse' : ''}`}
            >
              <Globe size={18} className={isScraping ? 'animate-spin' : ''} />
              {isScraping ? 'Initializing Agents...' : 'Sync Agents'}
            </button>
          </div>
        </div>

        {/* Company Type Tabs */}
        <div className="flex flex-wrap items-center gap-2 p-1.5 bg-gray-50 border border-gray-100 rounded-[2rem] w-fit">
          {COMPANY_TYPES.map((type) => (
            <button
              key={type.value}
              onClick={() => setCompanyTypeFilter(type.value as CompanyType | 'All')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-bold transition-all ${
                companyTypeFilter === type.value 
                  ? 'bg-blue-600 text-white shadow-xl shadow-blue-600/20' 
                  : 'text-gray-400 hover:text-navy-950 hover:bg-white'
              }`}
            >
              <type.icon size={16} />
              {type.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Sticky Filters Sidebar */}
        <aside className="lg:col-span-3 space-y-10 h-fit lg:sticky lg:top-24 max-h-[calc(100vh-8rem)] overflow-y-auto pr-2 custom-scrollbar">
          <div className="space-y-8">
            {/* Search inputs */}
            <div className="space-y-4">
              <div className="relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors" size={18} />
                <input 
                  type="text" 
                  placeholder="Search title, tech..." 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-2xl border border-gray-100 bg-gray-50 text-navy-950 focus:bg-white focus:border-blue-600 outline-none transition-all font-medium text-sm"
                />
              </div>

              <div className="space-y-4 pt-2">
                <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] px-2 italic">Refined Filters</h3>
                
                {/* Job Types - Internships and Full-time */}
                <div className="space-y-3 px-2">
                  <p className="text-xs font-bold text-navy-950">Job Type</p>
                  <div className="flex flex-wrap gap-2">
                    {JOB_TYPES.map(type => (
                      <button
                        key={type}
                        onClick={() => {
                          setSelectedJobTypes(prev => 
                            prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
                          )
                        }}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border-2 ${
                          selectedJobTypes.includes(type)
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-gray-400 border-gray-100 hover:border-gray-200'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Skills Search */}
                <div className="space-y-2 px-2">
                  <p className="text-xs font-bold text-navy-950">Skills</p>
                  <input 
                    type="text" 
                    placeholder="e.g. Java, React, Python" 
                    value={skillsSearch}
                    onChange={(e) => setSkillsSearch(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm font-medium focus:bg-white focus:border-blue-600 transition-all outline-none"
                  />
                </div>

                {/* Job Functions */}
                <div className="space-y-2 px-2">
                  <p className="text-xs font-bold text-navy-950">Job Functions</p>
                  <select 
                    value={selectedJobFunction}
                    onChange={(e) => setSelectedJobFunction(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm font-medium focus:bg-white focus:border-blue-600 transition-all outline-none appearance-none"
                  >
                    <option value="All">All Job Functions</option>
                    {JOB_FUNCTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>

                {/* Industries */}
                <div className="space-y-2 px-2">
                  <p className="text-xs font-bold text-navy-950">Industries</p>
                  <select 
                    value={selectedIndustry}
                    onChange={(e) => setSelectedIndustry(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm font-medium focus:bg-white focus:border-blue-600 transition-all outline-none appearance-none"
                  >
                    <option value="All">All Industries</option>
                    {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
                  </select>
                </div>

                {/* Locations */}
                <div className="space-y-2 px-2">
                  <p className="text-xs font-bold text-navy-950">Locations</p>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                    <input 
                      type="text" 
                      placeholder="e.g. Bangalore, SF" 
                      value={locationSearch}
                      onChange={(e) => setLocationSearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm font-medium focus:bg-white focus:border-blue-600 transition-all outline-none"
                    />
                  </div>
                </div>

                {/* Companies */}
                <div className="space-y-2 px-2">
                  <p className="text-xs font-bold text-navy-950">Companies</p>
                  <input 
                    type="text" 
                    placeholder="e.g. Amazon, Google" 
                    value={companySearch}
                    onChange={(e) => setCompanySearch(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm font-medium focus:bg-white focus:border-blue-600 transition-all outline-none"
                  />
                </div>

                {/* Company Size */}
                <div className="space-y-2 px-2">
                  <p className="text-xs font-bold text-navy-950">Company Size</p>
                  <select 
                    value={selectedCompanySize}
                    onChange={(e) => setSelectedCompanySize(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm font-medium focus:bg-white focus:border-blue-600 transition-all outline-none appearance-none"
                  >
                    {COMPANY_SIZES.map(s => <option key={s} value={s}>{s === 'All' ? 'All Sizes' : s}</option>)}
                  </select>
                </div>

                {/* Experience */}
                <div className="space-y-2 px-2 pb-6">
                  <p className="text-xs font-bold text-navy-950">Experience (Years)</p>
                  <input 
                    type="number" 
                    placeholder="e.g. 4" 
                    value={minExperience}
                    min={0}
                    onChange={(e) => setMinExperience(e.target.value === '' ? '' : parseInt(e.target.value))}
                    className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm font-medium focus:bg-white focus:border-blue-600 transition-all outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between px-2">
              <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                <Filter size={12} /> Specialization
              </h3>
              {filter !== 'All' && (
                <button onClick={() => setFilter('All')} className="text-[10px] font-bold text-gray-400 hover:text-navy-950 uppercase transition-colors">Clear</button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-2">
              {CATEGORIES.map(cat => (
                <button 
                  key={cat}
                  onClick={() => setFilter(cat)}
                  className={`group flex items-center justify-between px-5 py-3.5 rounded-2xl text-sm font-bold transition-all border-2 ${
                    filter === cat 
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xl shadow-blue-600/10 scale-[1.02]' 
                      : 'bg-gray-50 text-gray-400 border-gray-50 hover:border-gray-100 hover:bg-white hover:text-navy-950'
                  }`}
                >
                  {cat}
                  <div className={`w-1.5 h-1.5 rounded-full ${filter === cat ? 'bg-white' : 'bg-gray-300 group-hover:bg-navy-950'} transition-colors`} />
                </button>
              ))}
            </div>
          </div>

          {/* Social Proof / Stats Widget */}
          <div className="bg-gray-900 rounded-[2.5rem] p-8 text-white space-y-6 overflow-hidden relative group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <Zap size={80} />
            </div>
            <div className="space-y-1 relative">
              <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Market Pulse</p>
              <h4 className="text-2xl font-bold">{jobs.length} Active Opportunities</h4>
            </div>
            <div className="space-y-4 relative">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-400">FAANG Roles</span>
                <span className="font-mono">{jobs.filter(j => j.companyType === 'FAANG').length}</span>
              </div>
              <div className="bg-white/10 h-1 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(jobs.filter(j => j.companyType === 'FAANG').length / jobs.length) * 100}%` }}
                  className="bg-white h-full"
                />
              </div>
            </div>
          </div>
        </aside>

        {/* Job Listings section */}
        <section className="lg:col-span-9 space-y-6">
          {loading ? (
            <div className="space-y-6">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-48 bg-gray-50 rounded-[3rem] animate-pulse" />
              ))}
            </div>
          ) : filteredJobs.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-32 bg-gray-50 rounded-[3rem] border-2 border-dashed border-gray-200 text-center space-y-4"
            >
              <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto shadow-sm">
                <Search className="text-gray-300" size={32} />
              </div>
              <div className="space-y-1">
                <p className="text-xl font-bold text-gray-900">No matches found</p>
                <p className="text-gray-500">Try adjusting your filters or expanding your search.</p>
              </div>
              <button 
                onClick={() => { 
                  setFilter('All'); 
                  setCompanyTypeFilter('All'); 
                  setSearch(''); 
                  setSkillsSearch('');
                  setLocationSearch('');
                  setCompanySearch('');
                  setSelectedJobTypes(['Full-time', 'Internship']);
                  setSelectedJobFunction('All');
                  setSelectedIndustry('All');
                  setSelectedCompanySize('All');
                  setMinExperience('');
                }}
                className="px-6 py-2 bg-black text-white rounded-full text-sm font-bold"
              >
                Reset All Filters
              </button>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              <AnimatePresence mode="popLayout">
                {filteredJobs.map((job) => (
                  <motion.div 
                    key={job.id}
                    layout
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="group bg-white border border-gray-100 p-8 rounded-[3rem] hover:border-blue-500/20 hover:shadow-2xl hover:shadow-blue-600/5 transition-all cursor-pointer relative overflow-hidden"
                  >
                    {/* Badge Overlay */}
                    <div className="absolute top-0 right-0 flex gap-px">
                      {job.isScraped && (
                        <div className="px-4 py-1.5 bg-blue-50 text-[10px] font-black uppercase tracking-widest text-blue-600 rounded-bl-2xl backdrop-blur-md border-b border-l border-blue-100">
                          Agent Sourced
                        </div>
                      )}
                      {job.companyType === 'FAANG' && (
                        <div className="px-4 py-1.5 bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest rounded-bl-2xl">
                          Top Tier
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col md:flex-row md:items-start gap-8">
                      {/* Logo / Icon Area */}
                      <div className="flex-shrink-0">
                        <div className="w-20 h-20 bg-gray-50 rounded-[2rem] flex items-center justify-center border border-gray-100 group-hover:border-blue-500/50 transition-all transform group-hover:rotate-6">
                           <Building2 size={32} className="text-blue-600" />
                        </div>
                      </div>

                      {/* Content Area */}
                      <div className="flex-1 space-y-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-3">
                            <h4 className="text-2xl font-black text-navy-950 group-hover:text-blue-600 tracking-tight transition-colors">{job.title}</h4>
                            <div className="flex items-center gap-1.5 px-3 py-1 bg-gray-50 text-gray-400 rounded-full text-[10px] font-black uppercase tracking-widest">
                               {job.category}
                            </div>
                            {job.companyType && (
                              <div className="flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-blue-100">
                                {job.companyType}
                              </div>
                            )}
                          </div>
                          <p className="text-xl font-bold text-gray-600">{job.company}</p>
                        </div>

                        <p className="text-sm text-gray-500 leading-relaxed max-w-2xl">
                          {job.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-6 text-sm font-bold text-gray-400">
                          <span className="flex items-center gap-2">
                             {job.location}
                          </span>
                          <span className="flex items-center gap-2">
                             {job.type}
                          </span>
                          {job.applyUrl && (
                            <a 
                              href={job.applyUrl} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="flex items-center gap-1.5 text-blue-600 hover:underline"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <ExternalLink size={14} /> Direct Apply
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* Interaction Footer */}
                    <div className="mt-10 flex flex-col sm:flex-row items-center justify-between border-t border-gray-100 pt-8 gap-4">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                           {job.createdAt ? new Date(job.createdAt).toLocaleDateString() : 'Active Recently'}
                        </span>
                        {profile?.role === 'candidate' && (
                          <div className="mt-1">
                            {profile.isVerified ? (
                              <div className="flex items-center gap-2 text-blue-600 text-[10px] font-black uppercase tracking-widest">
                                <Zap size={14} className="fill-blue-600" /> Priority Pipeline Active
                              </div>
                            ) : (
                              <div className="text-gray-300 text-[10px] font-bold uppercase tracking-widest">
                                Standard Application
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleApply(job); }}
                        className="w-full sm:w-auto px-10 py-4 bg-blue-600 text-white rounded-[2rem] text-sm font-black uppercase tracking-widest hover:bg-blue-500 transition-all transform hover:scale-105 active:scale-95 shadow-xl shadow-blue-600/20"
                      >
                        Insta-Apply
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </section>
      </div>

      {/* Add Job Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-navy-950/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 40 }}
              className="relative bg-white w-full max-w-2xl rounded-[3rem] p-10 shadow-2xl space-y-8 overflow-hidden"
            >
              <div className="space-y-1">
                <h3 className="text-3xl font-black uppercase tracking-tighter text-navy-950">Broadcast Role</h3>
                <p className="text-gray-500 font-medium">Post your opportunity directly to the ImFired talent network.</p>
              </div>
              
              <form onSubmit={handleAddJob} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Company Name</label>
                    <input placeholder="e.g. Acme Inc" className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" onChange={e => setNewJob({...newJob, company: e.target.value})} required />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Apply URL (Optional)</label>
                    <input placeholder="https://careers.acme.com" className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" onChange={e => setNewJob({...newJob, applyUrl: e.target.value})} />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Location</label>
                    <input placeholder="e.g. Remote / NYC" className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" onChange={e => setNewJob({...newJob, location: e.target.value})} required />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Job Title</label>
                    <input placeholder="e.g. Lead Designer" className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" onChange={e => setNewJob({...newJob, title: e.target.value})} required />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Company Type</label>
                    <select className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold appearance-none bg-white text-navy-950" onChange={e => setNewJob({...newJob, companyType: e.target.value as CompanyType})}>
                      {COMPANY_TYPES.filter(t => t.value !== 'All').map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Category</label>
                    <select className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold appearance-none bg-white text-navy-950" onChange={e => setNewJob({...newJob, category: e.target.value as JobCategory})}>
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Job Type</label>
                    <select className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold appearance-none bg-white text-navy-950" onChange={e => setNewJob({...newJob, type: e.target.value})}>
                      {JOB_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Experience (Years)</label>
                    <input type="number" placeholder="e.g. 2" className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" onChange={e => setNewJob({...newJob, experienceYears: parseInt(e.target.value)})} required />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Industry</label>
                    <select className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold appearance-none bg-white text-navy-950" onChange={e => setNewJob({...newJob, industry: e.target.value})}>
                      {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Job Function</label>
                    <select className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold appearance-none bg-white text-navy-950" onChange={e => setNewJob({...newJob, jobFunction: e.target.value})}>
                      {JOB_FUNCTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Company Size</label>
                    <select className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold appearance-none bg-white text-navy-950" onChange={e => setNewJob({...newJob, companySize: e.target.value})}>
                      {COMPANY_SIZES.filter(s => s !== 'All').map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Skills (Comma separated)</label>
                    <input placeholder="e.g. React, Node, AWS" className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" onChange={e => setNewJob({...newJob, skills: e.target.value.split(',').map(s => s.trim())})} />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Description</label>
                  <textarea placeholder="Tell us about the role..." rows={4} className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold resize-none text-navy-950" onChange={e => setNewJob({...newJob, description: e.target.value})} required />
                </div>

                <button type="submit" className="w-full py-5 bg-navy-950 text-white rounded-[2rem] font-black uppercase tracking-widest hover:bg-navy-900 transition-all shadow-xl shadow-navy-950/20 transform active:scale-95">
                  Launch Listing
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
