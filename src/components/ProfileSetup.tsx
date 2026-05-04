import React, { useState } from 'react';
import { useAuth } from '../AuthContext';
import { db } from '../lib/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { UserProfile, UserRole } from '../types';
import { motion } from 'motion/react';
import { Save, User as UserIcon, Briefcase } from 'lucide-react';

export default function ProfileSetup({ onComplete }: { onComplete?: () => void }) {
  const { user, profile, refreshProfile } = useAuth();
  const [role, setRole] = useState<UserRole>(profile?.role || 'candidate');
  const [name, setName] = useState(profile?.name || user?.displayName || '');
  const [skills, setSkills] = useState(profile?.skills?.join(', ') || '');
  const [experience, setExperience] = useState(profile?.experience || '');
  const [layoffStatus, setLayoffStatus] = useState(profile?.layoffStatus || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    try {
      const profileData: UserProfile = {
        userId: user.uid,
        name,
        email: user.email || '',
        role,
        skills: skills.split(',').map(s => s.trim()).filter(Boolean),
        experience,
        layoffStatus,
        isVerified: profile?.isVerified || false,
        avatarUrl: user.photoURL || '',
      };

      await setDoc(doc(db, 'profiles', user.uid), profileData);
      await refreshProfile();
      if (onComplete) onComplete();
    } catch (error) {
      console.error('Error saving profile:', error);
      alert('Failed to save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-8 bg-white rounded-3xl border border-gray-100 shadow-xl shadow-black/5">
      <div className="mb-8 text-center">
        <h2 className="text-3xl font-bold text-gray-900 tracking-tight">Complete Your Profile</h2>
        <p className="text-gray-500 mt-2">Help us find the right next door for you.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setRole('candidate')}
            className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${role === 'candidate' ? 'border-black bg-gray-50 text-black' : 'border-gray-100 text-gray-400 hover:border-gray-200'}`}
          >
            <UserIcon size={24} />
            <span className="font-semibold">I'm a Candidate</span>
          </button>
          <button
            type="button"
            onClick={() => setRole('recruiter')}
            className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${role === 'recruiter' ? 'border-black bg-gray-50 text-black' : 'border-gray-100 text-gray-400 hover:border-gray-200'}`}
          >
            <Briefcase size={24} />
            <span className="font-semibold">I'm a Recruiter</span>
          </button>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-gray-700">Full Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none transition-all"
            placeholder="John Doe"
          />
        </div>

        {role === 'candidate' && (
          <>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700">Skills (comma separated)</label>
              <input
                type="text"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none transition-all"
                placeholder="React, TypeScript, Product Design"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700">Summary of Experience</label>
              <textarea
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                rows={3}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none transition-all"
                placeholder="Tell recruiters about your background..."
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700">Layoff Status (Optional)</label>
              <input
                type="text"
                value={layoffStatus}
                onChange={(e) => setLayoffStatus(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-black outline-none transition-all"
                placeholder="e.g., Part of Google Mar 2026 reduction"
              />
            </div>
          </>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full py-4 bg-black text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-gray-800 transition-all disabled:opacity-50"
        >
          {saving ? 'Saving...' : <><Save size={18} /> Save Profile</>}
        </button>
      </form>
    </div>
  );
}
