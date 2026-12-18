import {
  DataTypes,
  Model,
  type CreationOptional,
  type ForeignKey,
  type InferAttributes,
  type InferCreationAttributes,
  type NonAttribute,
} from "sequelize";
import { sequelize } from "./sequelize.js";

export type Role = "dev" | "mei" | "ong" | "admin";
export type Difficulty = "iniciante" | "intermediario" | "avancado";

/** Colunas de lista guardadas como JSON em TEXT para funcionar igual em SQLite e MySQL. */
function jsonList(field: string) {
  return {
    type: DataTypes.TEXT,
    allowNull: false,
    defaultValue: "[]",
    get(this: Model) {
      const value = this.getDataValue(field as never) as unknown as string | null;
      try {
        const parsed = JSON.parse(value ?? "[]");
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    },
    set(this: Model, value: string[]) {
      this.setDataValue(field as never, JSON.stringify(value ?? []) as never);
    },
  };
}

export class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: CreationOptional<number>;
  declare username: string;
  declare email: string;
  declare passwordHash: string;
  declare firstName: string;
  declare lastName: string;
  declare role: Role;
  declare orgName: CreationOptional<string | null>;
  declare isVerified: CreationOptional<boolean>;
  declare headline: CreationOptional<string | null>;
  declare bio: CreationOptional<string | null>;
  declare location: CreationOptional<string | null>;
  declare skills: CreationOptional<string[]>;
  declare github: CreationOptional<string | null>;
  declare linkedin: CreationOptional<string | null>;
  declare instagram: CreationOptional<string | null>;
  declare whatsapp: CreationOptional<string | null>;
  declare website: CreationOptional<string | null>;
  declare avatarPath: CreationOptional<string | null>;
  declare xp: CreationOptional<number>;
  declare level: CreationOptional<number>;
  declare streak: CreationOptional<number>;
  declare bestStreak: CreationOptional<number>;
  declare lastActiveDate: CreationOptional<string | null>;
  declare loginAttempts: CreationOptional<number>;
  declare lockUntil: CreationOptional<Date | null>;
  declare tokenVersion: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

User.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    username: { type: DataTypes.STRING(32), allowNull: false, unique: true },
    email: { type: DataTypes.STRING(160), allowNull: false, unique: true },
    passwordHash: { type: DataTypes.STRING, allowNull: false },
    firstName: { type: DataTypes.STRING(60), allowNull: false },
    lastName: { type: DataTypes.STRING(60), allowNull: false },
    role: { type: DataTypes.STRING(10), allowNull: false, defaultValue: "dev" },
    orgName: { type: DataTypes.STRING(120), allowNull: true },
    isVerified: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    headline: { type: DataTypes.STRING(120), allowNull: true },
    bio: { type: DataTypes.TEXT, allowNull: true },
    location: { type: DataTypes.STRING(80), allowNull: true },
    skills: jsonList("skills"),
    github: { type: DataTypes.STRING(200), allowNull: true },
    linkedin: { type: DataTypes.STRING(200), allowNull: true },
    instagram: { type: DataTypes.STRING(200), allowNull: true },
    whatsapp: { type: DataTypes.STRING(30), allowNull: true },
    website: { type: DataTypes.STRING(200), allowNull: true },
    avatarPath: { type: DataTypes.STRING, allowNull: true },
    xp: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    level: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    streak: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    bestStreak: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    lastActiveDate: { type: DataTypes.DATEONLY, allowNull: true },
    loginAttempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    lockUntil: { type: DataTypes.DATE, allowNull: true },
    tokenVersion: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "users", indexes: [{ fields: ["role", "xp"] }] },
);

export class Project extends Model<InferAttributes<Project>, InferCreationAttributes<Project>> {
  declare id: CreationOptional<number>;
  declare ownerId: ForeignKey<number>;
  declare title: string;
  declare summary: string;
  declare description: string;
  declare companyInfo: CreationOptional<string | null>;
  declare categories: CreationOptional<string[]>;
  declare technologies: CreationOptional<string[]>;
  declare isPaid: boolean;
  declare reward: CreationOptional<number | null>;
  declare difficulty: Difficulty;
  declare deadline: Date;
  declare status: CreationOptional<"open" | "closed">;
  declare winnerSubmissionId: CreationOptional<number | null>;
  declare closedAt: CreationOptional<Date | null>;
  declare views: CreationOptional<number>;
  declare likesCount: CreationOptional<number>;
  declare commentsCount: CreationOptional<number>;
  declare submissionsCount: CreationOptional<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare owner?: NonAttribute<User>;
  declare files?: NonAttribute<ProjectFile[]>;
}

Project.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    title: { type: DataTypes.STRING(120), allowNull: false },
    summary: { type: DataTypes.STRING(240), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
    companyInfo: { type: DataTypes.TEXT, allowNull: true },
    categories: jsonList("categories"),
    technologies: jsonList("technologies"),
    isPaid: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    reward: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      get(this: Project) {
        const value = this.getDataValue("reward");
        return value === null || value === undefined ? null : Number(value);
      },
    },
    difficulty: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "intermediario" },
    deadline: { type: DataTypes.DATE, allowNull: false },
    status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: "open" },
    winnerSubmissionId: { type: DataTypes.INTEGER, allowNull: true },
    closedAt: { type: DataTypes.DATE, allowNull: true },
    views: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    likesCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    commentsCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    submissionsCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "projects", indexes: [{ fields: ["status", "deadline"] }, { fields: ["ownerId"] }] },
);

export class ProjectFile extends Model<InferAttributes<ProjectFile>, InferCreationAttributes<ProjectFile>> {
  declare id: CreationOptional<number>;
  declare projectId: ForeignKey<number>;
  declare originalName: string;
  declare storedName: string;
  declare mimeType: string;
  declare size: number;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

ProjectFile.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    originalName: { type: DataTypes.STRING(200), allowNull: false },
    storedName: { type: DataTypes.STRING(240), allowNull: false },
    mimeType: { type: DataTypes.STRING(120), allowNull: false },
    size: { type: DataTypes.INTEGER, allowNull: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "project_files" },
);

export class Like extends Model<InferAttributes<Like>, InferCreationAttributes<Like>> {
  declare id: CreationOptional<number>;
  declare userId: ForeignKey<number>;
  declare projectId: ForeignKey<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Like.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "likes", indexes: [{ unique: true, fields: ["userId", "projectId"] }] },
);

export class Bookmark extends Model<InferAttributes<Bookmark>, InferCreationAttributes<Bookmark>> {
  declare id: CreationOptional<number>;
  declare userId: ForeignKey<number>;
  declare projectId: ForeignKey<number>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare project?: NonAttribute<Project>;
}

Bookmark.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "bookmarks", indexes: [{ unique: true, fields: ["userId", "projectId"] }] },
);

export class Comment extends Model<InferAttributes<Comment>, InferCreationAttributes<Comment>> {
  declare id: CreationOptional<number>;
  declare projectId: ForeignKey<number>;
  declare authorId: ForeignKey<number>;
  declare parentId: CreationOptional<number | null>;
  declare content: string;
  declare isDeleted: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare author?: NonAttribute<User>;
}

Comment.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    parentId: { type: DataTypes.INTEGER, allowNull: true },
    content: { type: DataTypes.TEXT, allowNull: false },
    isDeleted: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "comments", indexes: [{ fields: ["projectId"] }] },
);

export type SubmissionStatus = "submitted" | "winner" | "not_selected";

export class Submission extends Model<InferAttributes<Submission>, InferCreationAttributes<Submission>> {
  declare id: CreationOptional<number>;
  declare projectId: ForeignKey<number>;
  declare devId: ForeignKey<number>;
  declare repoUrl: string;
  declare demoUrl: CreationOptional<string | null>;
  declare message: string;
  declare status: CreationOptional<SubmissionStatus>;
  declare feedback: CreationOptional<string | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare dev?: NonAttribute<User>;
  declare project?: NonAttribute<Project>;
}

Submission.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    repoUrl: { type: DataTypes.STRING(300), allowNull: false },
    demoUrl: { type: DataTypes.STRING(300), allowNull: true },
    message: { type: DataTypes.TEXT, allowNull: false },
    status: { type: DataTypes.STRING(16), allowNull: false, defaultValue: "submitted" },
    feedback: { type: DataTypes.TEXT, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "submissions", indexes: [{ unique: true, fields: ["projectId", "devId"] }] },
);

export class Notification extends Model<InferAttributes<Notification>, InferCreationAttributes<Notification>> {
  declare id: CreationOptional<number>;
  declare userId: ForeignKey<number>;
  declare actorId: CreationOptional<number | null>;
  declare type: string;
  declare title: string;
  declare body: CreationOptional<string | null>;
  declare link: CreationOptional<string | null>;
  declare readAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
  declare actor?: NonAttribute<User>;
}

Notification.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    actorId: { type: DataTypes.INTEGER, allowNull: true },
    type: { type: DataTypes.STRING(24), allowNull: false },
    title: { type: DataTypes.STRING(200), allowNull: false },
    body: { type: DataTypes.STRING(400), allowNull: true },
    link: { type: DataTypes.STRING(200), allowNull: true },
    readAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "notifications", indexes: [{ fields: ["userId", "readAt"] }] },
);

export class XpEvent extends Model<InferAttributes<XpEvent>, InferCreationAttributes<XpEvent>> {
  declare id: CreationOptional<number>;
  declare userId: ForeignKey<number>;
  declare amount: number;
  declare reason: string;
  declare label: string;
  declare refId: CreationOptional<number | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

XpEvent.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    amount: { type: DataTypes.INTEGER, allowNull: false },
    reason: { type: DataTypes.STRING(32), allowNull: false },
    label: { type: DataTypes.STRING(160), allowNull: false },
    refId: { type: DataTypes.INTEGER, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "xp_events", indexes: [{ fields: ["userId", "createdAt"] }, { fields: ["createdAt"] }] },
);

export class UserBadge extends Model<InferAttributes<UserBadge>, InferCreationAttributes<UserBadge>> {
  declare id: CreationOptional<number>;
  declare userId: ForeignKey<number>;
  declare badgeId: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

UserBadge.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    badgeId: { type: DataTypes.STRING(40), allowNull: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "user_badges", indexes: [{ unique: true, fields: ["userId", "badgeId"] }] },
);

export type CodePurpose = "verify_email" | "reset_password";

export class VerificationCode extends Model<
  InferAttributes<VerificationCode>,
  InferCreationAttributes<VerificationCode>
> {
  declare id: CreationOptional<number>;
  declare userId: ForeignKey<number>;
  declare purpose: CodePurpose;
  declare codeHash: string;
  declare expiresAt: Date;
  declare attempts: CreationOptional<number>;
  declare usedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

VerificationCode.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    purpose: { type: DataTypes.STRING(20), allowNull: false },
    codeHash: { type: DataTypes.STRING(64), allowNull: false },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
    attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    usedAt: { type: DataTypes.DATE, allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "verification_codes", indexes: [{ fields: ["userId", "purpose"] }] },
);

export class ContactMessage extends Model<InferAttributes<ContactMessage>, InferCreationAttributes<ContactMessage>> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare email: string;
  declare subject: string;
  declare message: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

ContactMessage.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    email: { type: DataTypes.STRING(160), allowNull: false },
    subject: { type: DataTypes.STRING(160), allowNull: false },
    message: { type: DataTypes.TEXT, allowNull: false },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  { sequelize, tableName: "contact_messages" },
);

// Associações
const cascade = { onDelete: "CASCADE" as const };

User.hasMany(Project, { foreignKey: "ownerId", as: "projects", ...cascade });
Project.belongsTo(User, { foreignKey: "ownerId", as: "owner" });

Project.hasMany(ProjectFile, { foreignKey: "projectId", as: "files", ...cascade });
ProjectFile.belongsTo(Project, { foreignKey: "projectId" });

Project.hasMany(Like, { foreignKey: "projectId", ...cascade });
User.hasMany(Like, { foreignKey: "userId", ...cascade });
Like.belongsTo(Project, { foreignKey: "projectId" });
Like.belongsTo(User, { foreignKey: "userId" });

Project.hasMany(Bookmark, { foreignKey: "projectId", ...cascade });
User.hasMany(Bookmark, { foreignKey: "userId", ...cascade });
Bookmark.belongsTo(Project, { foreignKey: "projectId", as: "project" });
Bookmark.belongsTo(User, { foreignKey: "userId" });

Project.hasMany(Comment, { foreignKey: "projectId", ...cascade });
User.hasMany(Comment, { foreignKey: "authorId", ...cascade });
Comment.belongsTo(User, { foreignKey: "authorId", as: "author" });
Comment.belongsTo(Project, { foreignKey: "projectId" });

Project.hasMany(Submission, { foreignKey: "projectId", as: "submissions", ...cascade });
User.hasMany(Submission, { foreignKey: "devId", ...cascade });
Submission.belongsTo(User, { foreignKey: "devId", as: "dev" });
Submission.belongsTo(Project, { foreignKey: "projectId", as: "project" });

User.hasMany(Notification, { foreignKey: "userId", ...cascade });
Notification.belongsTo(User, { foreignKey: "actorId", as: "actor", constraints: false });

User.hasMany(XpEvent, { foreignKey: "userId", ...cascade });
XpEvent.belongsTo(User, { foreignKey: "userId", as: "user" });

User.hasMany(UserBadge, { foreignKey: "userId", as: "badges", ...cascade });
UserBadge.belongsTo(User, { foreignKey: "userId" });

User.hasMany(VerificationCode, { foreignKey: "userId", ...cascade });
VerificationCode.belongsTo(User, { foreignKey: "userId" });

export async function syncDatabase(options: { force?: boolean } = {}) {
  await sequelize.authenticate();
  await sequelize.sync({ force: options.force ?? false });
}
