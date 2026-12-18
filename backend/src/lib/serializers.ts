import type { Project, ProjectFile, User } from "../db/models.js";
import { levelProgress } from "./gamification.js";

export function avatarUrl(user: Pick<User, "avatarPath">) {
  return user.avatarPath ? `/uploads/avatars/${user.avatarPath}` : null;
}

export const displayName = (user: Pick<User, "firstName" | "lastName" | "orgName" | "role">) =>
  (user.role === "mei" || user.role === "ong") && user.orgName ? user.orgName : `${user.firstName} ${user.lastName}`.trim();

export function publicUser(user: User) {
  const progress = levelProgress(user.xp);
  return {
    id: user.id,
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    name: displayName(user),
    role: user.role,
    orgName: user.orgName ?? null,
    headline: user.headline ?? null,
    avatarUrl: avatarUrl(user),
    xp: user.xp,
    level: progress.level,
    levelTitle: progress.title,
  };
}

export function profileUser(user: User) {
  return {
    ...publicUser(user),
    bio: user.bio ?? null,
    location: user.location ?? null,
    skills: user.skills ?? [],
    links: {
      github: user.github ?? null,
      linkedin: user.linkedin ?? null,
      instagram: user.instagram ?? null,
      whatsapp: user.whatsapp ?? null,
      website: user.website ?? null,
    },
    streak: user.streak,
    bestStreak: user.bestStreak,
    memberSince: user.createdAt,
  };
}

export function selfUser(user: User) {
  const progress = levelProgress(user.xp);
  return {
    ...profileUser(user),
    email: user.email,
    isVerified: user.isVerified,
    progress: { current: progress.current, needed: progress.needed, nextLevelXp: progress.nextLevelXp },
  };
}

export type ComputedStatus = "open" | "reviewing" | "closed";

export function computedStatus(project: Pick<Project, "status" | "deadline">): ComputedStatus {
  if (project.status === "closed") return "closed";
  return new Date(project.deadline).getTime() < Date.now() ? "reviewing" : "open";
}

export function fileDTO(file: ProjectFile) {
  return { id: file.id, name: file.originalName, size: file.size, mimeType: file.mimeType, createdAt: file.createdAt };
}

export function projectCard(project: Project, flags: { liked?: boolean; bookmarked?: boolean; submitted?: boolean } = {}) {
  return {
    id: project.id,
    title: project.title,
    summary: project.summary,
    categories: project.categories,
    technologies: project.technologies,
    isPaid: project.isPaid,
    reward: project.isPaid ? project.reward : null,
    difficulty: project.difficulty,
    deadline: project.deadline,
    status: computedStatus(project),
    likesCount: project.likesCount,
    commentsCount: project.commentsCount,
    submissionsCount: project.submissionsCount,
    views: project.views,
    createdAt: project.createdAt,
    owner: project.owner ? publicUser(project.owner) : null,
    liked: flags.liked ?? false,
    bookmarked: flags.bookmarked ?? false,
    submitted: flags.submitted ?? false,
  };
}
