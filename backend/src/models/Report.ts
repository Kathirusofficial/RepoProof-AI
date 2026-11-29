import mongoose, { Schema, Document } from 'mongoose';
import { IReport } from '../types';

export interface ReportDocument extends Omit<IReport, '_id'>, Document<any> {
  _id: any;
}

const ReportSchema: Schema = new Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    userId: {
      type: Schema.Types.Mixed,
      required: true,
      index: true,
    },
    analysisId: {
      type: Schema.Types.Mixed,
      required: true,
      index: true,
    },
    repositoryId: {
      type: Schema.Types.Mixed,
      required: true,
      index: true,
    },
    reportSlug: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    shareableToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    isPublic: {
      type: Boolean,
      default: false,
      index: true,
    },
    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 85,
    },
    developerProfile: {
      name: { type: String, required: true },
      githubUsername: { type: String, required: true },
      avatarUrl: { type: String },
      bio: { type: String },
    },
    repositoryDetails: {
      name: { type: String, required: true },
      fullName: { type: String, required: true },
      owner: { type: String, required: true },
      htmlUrl: { type: String, required: true },
      description: { type: String },
      primaryLanguage: { type: String },
      starsCount: { type: Number, default: 0 },
      forksCount: { type: Number, default: 0 },
      defaultBranch: { type: String, default: 'main' },
      languages: [{ name: String, percentage: Number, color: String }],
      analyzedCommitSha: { type: String },
      lastAnalyzedAt: { type: Date },
    },
    summary: {
      headline: { type: String, required: true },
      executiveSummary: { type: String, required: true },
      topStrengths: [{ type: String }],
      primaryStack: [{ type: String }],
    },
    verificationCategories: {
      codeVerified: [Schema.Types.Mixed],
      manifestDetected: [Schema.Types.Mixed],
      aiInferred: [Schema.Types.Mixed],
      needsManualReview: [Schema.Types.Mixed],
    },
    assessment: {
      technicalBreadth: Schema.Types.Mixed,
      complexityIndicators: Schema.Types.Mixed,
      architectureUnderstanding: Schema.Types.Mixed,
      testingEvidence: Schema.Types.Mixed,
      securityObservations: Schema.Types.Mixed,
      interviewPerformance: Schema.Types.Mixed,
      methodologyNote: { type: String },
    },
    geminiAnalysisSummary: {
      projectPurpose: { type: String },
      architectureOverview: { type: String },
      technicalStrengths: [{ type: String }],
      areasForImprovement: [{ type: String }],
      modelUsed: { type: String },
    },
    apiRoutes: [Schema.Types.Mixed],
    isOutdated: {
      type: Boolean,
      default: false,
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    _id: false,
    strict: false,
  }
);

export const Report = mongoose.model<ReportDocument>('Report', ReportSchema);
