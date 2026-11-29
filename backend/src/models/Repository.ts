import mongoose, { Schema, Document } from 'mongoose';
import { IRepository } from '../types';

export interface RepositoryDocument extends Omit<IRepository, '_id'>, Document {}

const RepositorySchema: Schema = new Schema(
  {
    userId: {
      type: Schema.Types.Mixed,
      ref: 'User',
      required: true,
      index: true,
    },
    githubRepoId: {
      type: String,
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    owner: {
      type: String,
      required: true,
      trim: true,
    },
    htmlUrl: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: '',
    },
    defaultBranch: {
      type: String,
      default: 'main',
    },
    primaryLanguage: {
      type: String,
      default: 'TypeScript',
    },
    languages: [
      {
        name: { type: String, required: true },
        bytes: { type: Number, default: 0 },
        percentage: { type: Number, default: 0 },
      },
    ],
    starsCount: {
      type: Number,
      default: 0,
    },
    forksCount: {
      type: Number,
      default: 0,
    },
    openIssuesCount: {
      type: Number,
      default: 0,
    },
    isPrivate: {
      type: Boolean,
      default: false,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    lastAnalyzedAt: {
      type: Date,
    },
    analysisStatus: {
      type: String,
      enum: ['not_analyzed', 'queued', 'processing', 'completed', 'failed'],
      default: 'not_analyzed',
    },
    lastSyncedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

RepositorySchema.index({ userId: 1, fullName: 1 }, { unique: true });

export const Repository = mongoose.model<RepositoryDocument>('Repository', RepositorySchema);
