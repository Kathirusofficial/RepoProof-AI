import mongoose, { Schema, Document } from 'mongoose';
import { ISkill } from '../types';

export interface SkillDocument extends Omit<ISkill, '_id'>, Document {}

const SkillSchema: Schema = new Schema(
  {
    analysisId: {
      type: Schema.Types.Mixed,
      ref: 'Analysis',
      required: true,
      index: true,
    },
    repositoryId: {
      type: Schema.Types.Mixed,
      ref: 'Repository',
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.Mixed,
      ref: 'User',
      required: true,
      index: true,
    },
    skillName: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    category: {
      type: String,
      enum: ['frontend', 'backend', 'database', 'devops', 'architecture', 'security'],
      required: true,
      index: true,
    },
    confidenceScore: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },
    proficiencyLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'expert'],
      required: true,
    },
    verificationStatus: {
      type: String,
      enum: ['verified', 'detected_unverified'],
      default: 'verified',
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    evidenceList: [
      {
        filePath: { type: String, required: true },
        lineStart: { type: Number, required: true },
        lineEnd: { type: Number, required: true },
        codeSnippet: { type: String, required: true },
        explanation: { type: String, required: true },
      },
    ],
  },
  {
    timestamps: true,
  }
);

SkillSchema.index({ userId: 1, skillName: 1 });
SkillSchema.index({ repositoryId: 1, category: 1 });

export const Skill = mongoose.model<SkillDocument>('Skill', SkillSchema);
