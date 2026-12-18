export type Role = "dev" | "mei" | "ong" | "admin";
export type Difficulty = "iniciante" | "intermediario" | "avancado";
export type ProjectStatus = "open" | "reviewing" | "closed";

export interface PublicUser {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  name: string;
  role: Role;
  orgName: string | null;
  headline: string | null;
  avatarUrl: string | null;
  xp: number;
  level: number;
  levelTitle: string;
}

export interface ProfileUser extends PublicUser {
  bio: string | null;
  location: string | null;
  skills: string[];
  links: { github: string | null; linkedin: string | null; instagram: string | null; whatsapp: string | null; website: string | null };
  streak: number;
  bestStreak: number;
  memberSince: string;
}

export interface SelfUser extends ProfileUser {
  email: string;
  isVerified: boolean;
  progress: { current: number; needed: number; nextLevelXp: number };
}

export interface BadgeReward {
  id: string;
  name: string;
  description: string;
  icon: string;
}

export interface Rewards {
  xp: number;
  levelUp: { level: number; title: string } | null;
  badges: BadgeReward[];
}

export interface ProjectCard {
  id: number;
  title: string;
  summary: string;
  categories: string[];
  technologies: string[];
  isPaid: boolean;
  reward: number | null;
  difficulty: Difficulty;
  deadline: string;
  status: ProjectStatus;
  likesCount: number;
  commentsCount: number;
  submissionsCount: number;
  views: number;
  createdAt: string;
  owner: PublicUser | null;
  liked: boolean;
  bookmarked: boolean;
  submitted: boolean;
}

export interface ProjectFile {
  id: number;
  name: string;
  size: number;
  mimeType: string;
  createdAt: string;
}

export interface MySubmission {
  id: number;
  repoUrl: string;
  demoUrl: string | null;
  message: string;
  status: "submitted" | "winner" | "not_selected";
  feedback: string | null;
  updatedAt: string;
}

export interface ProjectDetail extends ProjectCard {
  description: string;
  companyInfo: string | null;
  closedAt: string | null;
  files: ProjectFile[];
  isOwner: boolean;
  canSubmit: boolean;
  mySubmission: MySubmission | null;
  winner: { submissionId: number; repoUrl: string; demoUrl: string | null; feedback: string | null; dev: PublicUser } | null;
}

export interface Submission extends MySubmission {
  createdAt: string;
  dev: PublicUser | null;
}

export interface CommentItem {
  id: number;
  parentId: number | null;
  content: string | null;
  isDeleted: boolean;
  createdAt: string;
  author: PublicUser | null;
  isProjectOwner: boolean;
  canDelete: boolean;
  replies?: CommentItem[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface NotificationItem {
  id: number;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  createdAt: string;
  actor: PublicUser | null;
}

export interface XpEventItem {
  id: number;
  amount: number;
  label: string;
  reason: string;
  createdAt: string;
}

export interface DevDashboard {
  kind: "dev";
  stats: { submissions: number; wins: number; rank: number; streak: number; bestStreak: number };
  recommended: ProjectCard[];
  deadlines: ProjectCard[];
  xpEvents: XpEventItem[];
  week: { date: string; xp: number }[];
}

export interface OrgDashboard {
  kind: "org";
  stats: { projects: number; open: number; submissions: number; closed: number; views: number };
  needsReview: ProjectCard[];
  projects: ProjectCard[];
  recentSubmissions: { id: number; createdAt: string; project: { id: number; title: string } | null; dev: PublicUser | null }[];
  xpEvents: XpEventItem[];
  week: { date: string; xp: number }[];
}

export interface ProfileBadge extends BadgeReward {
  earnedAt: string | null;
}

export interface ProfileResponse {
  user: ProfileUser;
  isMe: boolean;
  stats: { wins: number; submissions: number; comments: number; likesGiven: number; projects: number; rank: number | null };
  badges: ProfileBadge[];
  portfolio: { submissionId: number; repoUrl: string; demoUrl: string | null; feedback: string | null; project: ProjectCard }[];
  projects: ProjectCard[];
}

export interface LeaderboardEntry {
  position: number;
  user: PublicUser;
  score: number;
  wins?: number;
}

export interface Stats {
  openProjects: number;
  devs: number;
  orgs: number;
  submissions: number;
  closedProjects: number;
  rewardsPaid: number;
}
