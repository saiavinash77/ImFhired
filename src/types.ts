export type UserRole = 'candidate' | 'recruiter';

export interface UserProfile {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  skills?: string[];
  experience?: string;
  layoffStatus?: string;
  isVerified?: boolean;
  verificationDate?: string;
  verificationAudit?: {
    summary: string;
    score: number;
    skillsIdentified: string[];
    sentiment: string;
  };
  avatarUrl?: string;
  // Recruiter specific onboarding data
  recruiterMetadata?: {
    recruiterName: string;
    officialEmail: string;
    companyName: string;
    companySize: string;
    industry: string;
    location: string;
    recruiterRole: string;
    linkedInProfile?: string;
    hiringRoles: string[];
    prioritySkills: string[];
    locationPreference: 'remote' | 'hybrid' | 'onsite';
    urgency: 'immediate' | 'pipeline';
    intent: 'posting' | 'browsing' | 'both';
    expectedVolume: string;
    budgetRange?: string;
    agreedToRules: boolean;
    agreedToDataUsage: boolean;
    onboardingCompleted: boolean;
  };
}

export type JobCategory = 'Engineering' | 'Product' | 'Operations' | 'Design' | 'Marketing' | 'Other';
export type CompanyType = 'FAANG' | 'Tech Giant' | 'Startup' | 'MNC' | 'Other';

export interface Job {
  id: string; // Document ID
  company: string;
  companyType?: CompanyType;
  companySize?: string; // e.g., 1-10, 11-50, etc.
  logo?: string;
  title: string;
  location: string;
  type: string; // e.g., Full-time, Remote
  category: JobCategory;
  description: string;
  postedBy?: string; // UID or 'scraped'
  isScraped: boolean;
  sourceUrl?: string;
  applyUrl?: string;
  createdAt: string;
  skills?: string[];
  jobFunction?: string;
  industry?: string;
  experienceYears?: number;
}
