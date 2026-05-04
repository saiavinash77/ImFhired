import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../AuthContext';
import { db } from '../lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { Building2, Briefcase, Target, ShieldCheck, ChevronRight, ChevronLeft, CheckCircle2 } from 'lucide-react';
import Logo from './Logo';

export default function RecruiterOnboarding({ onComplete }: { onComplete: () => void }) {
  const { user, profile, refreshProfile } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    recruiterName: profile?.name || '',
    officialEmail: profile?.email || '',
    recruiterRole: '',
    linkedInProfile: '',
    companyName: '',
    companySize: '',
    industry: '',
    companyLocation: '',
    hiringRoles: '',
    prioritySkills: '',
    locationPreference: 'remote' as 'remote' | 'hybrid' | 'onsite',
    urgency: 'immediate' as 'immediate' | 'pipeline',
    intent: 'both' as 'posting' | 'browsing' | 'both',
    expectedVolume: '',
    budgetRange: '',
    agreedToRules: false,
    agreedToDataUsage: false,
  });

  const nextStep = () => setStep(s => s + 1);
  const prevStep = () => setStep(s => s - 1);

  const handleSubmit = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const metadata = {
        ...formData,
        hiringRoles: formData.hiringRoles.split(',').map(s => s.trim()),
        prioritySkills: formData.prioritySkills.split(',').map(s => s.trim()),
        location: formData.companyLocation, // mapped for types
        onboardingCompleted: true,
      };

      await updateDoc(doc(db, 'profiles', user.uid), {
        recruiterMetadata: metadata,
        role: 'recruiter' // ensure role is set
      });
      await refreshProfile();
      onComplete();
    } catch (error) {
      console.error('Onboarding update error:', error);
      alert('Failed to save onboarding data.');
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    {
      id: 1,
      title: 'Company Identity',
      icon: <Building2 className="text-blue-600" />,
      content: (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Full Name</label>
              <input 
                value={formData.recruiterName}
                onChange={e => setFormData({...formData, recruiterName: e.target.value})}
                placeholder="e.g. Jane Doe" 
                className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" 
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Official Email</label>
              <input 
                value={formData.officialEmail}
                onChange={e => setFormData({...formData, officialEmail: e.target.value})}
                placeholder="jane@company.com" 
                className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" 
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Your Role</label>
              <input 
                value={formData.recruiterRole}
                onChange={e => setFormData({...formData, recruiterRole: e.target.value})}
                placeholder="e.g. Lead Tech Recruiter" 
                className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" 
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">LinkedIn Profile</label>
              <input 
                value={formData.linkedInProfile}
                onChange={e => setFormData({...formData, linkedInProfile: e.target.value})}
                placeholder="linkedin.com/in/username" 
                className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" 
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Company Name</label>
            <input 
              value={formData.companyName}
              onChange={e => setFormData({...formData, companyName: e.target.value})}
              placeholder="e.g. Acme Tech" 
              className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" 
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Size</label>
              <select 
                value={formData.companySize}
                onChange={e => setFormData({...formData, companySize: e.target.value})}
                className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold appearance-none bg-white"
              >
                <option value="">Select Size</option>
                <option value="1-10">1-10</option>
                <option value="11-50">11-50</option>
                <option value="51-200">51-200</option>
                <option value="201-500">201-500</option>
                <option value="500+">500+</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Industry</label>
              <input 
                value={formData.industry}
                onChange={e => setFormData({...formData, industry: e.target.value})}
                placeholder="e.g. Fintech" 
                className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" 
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Location</label>
              <input 
                value={formData.companyLocation}
                onChange={e => setFormData({...formData, companyLocation: e.target.value})}
                placeholder="e.g. NYC / SF" 
                className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" 
              />
            </div>
          </div>
        </div>
      )
    },
    {
      id: 2,
      title: 'Hiring Needs',
      icon: <Briefcase className="text-blue-600" />,
      content: (
        <div className="space-y-6">
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Active Roles (Comma separated)</label>
            <input 
              value={formData.hiringRoles}
              onChange={e => setFormData({...formData, hiringRoles: e.target.value})}
              placeholder="e.g. Senior Frontend, Product Lead" 
              className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" 
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Priority Skills</label>
            <input 
              value={formData.prioritySkills}
              onChange={e => setFormData({...formData, prioritySkills: e.target.value})}
              placeholder="e.g. React, Rust, LLM Tuning" 
              className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" 
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Preference</label>
              <div className="flex p-1 bg-gray-50 rounded-2xl">
                {(['remote', 'hybrid', 'onsite'] as const).map(p => (
                  <button
                    key={p}
                    onClick={() => setFormData({...formData, locationPreference: p})}
                    className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${formData.locationPreference === p ? 'bg-navy-950 text-white shadow-lg' : 'text-gray-400'}`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Urgency</label>
              <div className="flex p-1 bg-gray-50 rounded-2xl">
                {(['immediate', 'pipeline'] as const).map(u => (
                  <button
                    key={u}
                    onClick={() => setFormData({...formData, urgency: u})}
                    className={`flex-1 py-3 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${formData.urgency === u ? 'bg-navy-950 text-white shadow-lg' : 'text-gray-400'}`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 3,
      title: 'Strategy & Volume',
      icon: <Target className="text-blue-600" />,
      content: (
        <div className="space-y-6">
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Primary Intent</label>
            <div className="grid grid-cols-3 gap-2 p-1 bg-gray-50 rounded-2xl">
              {(['posting', 'browsing', 'both'] as const).map(i => (
                <button
                  key={i}
                  onClick={() => setFormData({...formData, intent: i})}
                  className={`py-4 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all ${formData.intent === i ? 'bg-navy-950 text-white shadow-lg' : 'text-gray-400'}`}
                >
                  {i === 'both' ? 'Both' : i === 'posting' ? 'Post Jobs' : 'Browse'}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Expected Volume</label>
              <input 
                value={formData.expectedVolume}
                onChange={e => setFormData({...formData, expectedVolume: e.target.value})}
                placeholder="e.g. 1-2 per quarter" 
                className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" 
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-2">Budget Range (Optional)</label>
              <input 
                value={formData.budgetRange}
                onChange={e => setFormData({...formData, budgetRange: e.target.value})}
                placeholder="e.g. $150k - $220k" 
                className="w-full px-6 py-4 rounded-2xl border-2 border-gray-100 focus:border-navy-950 outline-none font-bold text-navy-950" 
              />
            </div>
          </div>
        </div>
      )
    },
    {
      id: 4,
      title: 'Trust & Compliance',
      icon: <ShieldCheck className="text-blue-600" />,
      content: (
        <div className="space-y-8 py-4">
          <div className="bg-gray-50 p-6 rounded-3xl border-2 border-gray-100 space-y-4">
             <div className="flex items-start gap-4 cursor-pointer group" onClick={() => setFormData({...formData, agreedToRules: !formData.agreedToRules})}>
                <div className={`mt-1 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${formData.agreedToRules ? 'bg-navy-950 border-navy-950' : 'border-gray-200'}`}>
                  {formData.agreedToRules && <CheckCircle2 size={14} className="text-white" />}
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-navy-950">Ethical Hiring Protocol</p>
                  <p className="text-xs text-gray-400 leading-relaxed">I agree to platform rules: zero spam tolerance, fair hiring practices, and respecting candidate verification status.</p>
                </div>
             </div>
             
             <div className="flex items-start gap-4 cursor-pointer group" onClick={() => setFormData({...formData, agreedToDataUsage: !formData.agreedToDataUsage})}>
                <div className={`mt-1 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${formData.agreedToDataUsage ? 'bg-navy-950 border-navy-950' : 'border-gray-200'}`}>
                  {formData.agreedToDataUsage && <CheckCircle2 size={14} className="text-white" />}
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-navy-950">Data Integrity Consent</p>
                  <p className="text-xs text-gray-400 leading-relaxed">I consent to the usage of my company metadata to improve candidate matching and facilitate direct recruiting connections.</p>
                </div>
             </div>
          </div>
          
          <div className="text-center p-6 bg-blue-50/50 rounded-3xl border-2 border-dashed border-blue-100">
            <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-2">Final Step</p>
            <p className="text-sm font-medium text-navy-900">By completing this onboarding, you gain immediate access to the verified talent pipeline.</p>
          </div>
        </div>
      )
    }
  ];

  const currentStepData = steps.find(s => s.id === step)!;

  return (
    <div className="min-h-screen bg-white flex items-center justify-center py-20 px-6">
      <div className="w-full max-w-2xl space-y-12">
        <div className="text-center space-y-4">
          <Logo className="w-16 h-16 mx-auto mb-6" />
          <div className="space-y-1">
            <h1 className="text-4xl font-black uppercase tracking-tighter">Recruiter Onboarding</h1>
            <p className="text-gray-500 font-medium">Provisioning your access to the elite talent flow.</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="flex gap-2">
          {steps.map(s => (
            <div 
              key={s.id} 
              className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${s.id <= step ? 'bg-blue-600 shadow-[0_0_10px_rgba(37,99,235,0.3)]' : 'bg-gray-100'}`} 
            />
          ))}
        </div>

        <div className="bg-white border-2 border-gray-50 p-10 rounded-[3rem] shadow-2xl shadow-navy-950/5 space-y-10 relative overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center shadow-sm">
                  {currentStepData.icon}
                </div>
                <h2 className="text-2xl font-black uppercase tracking-tight">{currentStepData.title}</h2>
              </div>

              {currentStepData.content}
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between pt-8 border-t border-gray-50">
            <button
              disabled={step === 1 || loading}
              onClick={prevStep}
              className="flex items-center gap-2 text-gray-400 hover:text-navy-950 font-black uppercase text-[10px] tracking-widest disabled:opacity-0 transition-all font-display"
            >
              <ChevronLeft size={16} /> Back
            </button>

            {step < steps.length ? (
              <button
                onClick={nextStep}
                className="flex items-center gap-2 bg-navy-950 text-white px-8 py-4 rounded-full font-black uppercase text-[10px] tracking-widest hover:bg-navy-900 transition-all shadow-xl shadow-navy-950/20"
              >
                Continue <ChevronRight size={16} />
              </button>
            ) : (
              <button
                disabled={!formData.agreedToRules || !formData.agreedToDataUsage || loading}
                onClick={handleSubmit}
                className="flex items-center gap-2 bg-blue-600 text-white px-10 py-4 rounded-full font-black uppercase text-[10px] tracking-widest hover:bg-blue-500 transition-all shadow-xl shadow-blue-600/20 disabled:opacity-50"
              >
                {loading ? 'Processing...' : 'Complete Setup'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
