import mongoose, { Schema, Document } from 'mongoose';
import { IAnalysis } from '../types';

export interface AnalysisDocument extends Omit<IAnalysis, '_id'>, Document {}

const AnalysisSchema: Schema = new Schema(
  {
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
    status: {
      type: String,
      enum: ['queued', 'processing', 'completed', 'failed'],
      default: 'queued',
      index: true,
    },
    commitSha: {
      type: String,
    },
    branch: {
      type: String,
      default: 'main',
    },
    fileTreeSummary: {
      totalFiles: { type: Number, default: 0 },
      totalLines: { type: Number, default: 0 },
      filteredCodeFiles: { type: Number, default: 0 },
    },
    detectedFrameworks: [
      {
        name: { type: String, required: true },
        version: { type: String },
        confidence: { type: Number, min: 0, max: 1, default: 0.9 },
      },
    ],
    detectedArchitecture: {
      pattern: { type: String, default: 'Modular Monolith' },
      description: { type: String, default: '' },
      confidence: { type: Number, min: 0, max: 1, default: 0.85 },
    },
    detectedAPIRoutes: [
      {
        method: { type: String, required: true },
        path: { type: String, required: true },
        file: { type: String, required: true },
        line: { type: Number, required: true },
      },
    ],
    detectedDatabases: [
      {
        name: { type: String, required: true },
        type: { type: String, required: true },
        file: { type: String, required: true },
        line: { type: Number, required: true },
      },
    ],
    detectedAuthPatterns: [
      {
        pattern: { type: String, required: true },
        description: { type: String, required: true },
        file: { type: String, required: true },
        line: { type: Number, required: true },
      },
    ],
    detectedTestingFrameworks: [
      {
        name: { type: String, required: true },
        file: { type: String, required: true },
        line: { type: Number, required: true },
      },
    ],
    detectedConfigFiles: [
      {
        name: { type: String, required: true },
        path: { type: String, required: true },
        category: { type: String, required: true },
      },
    ],
    isDemo: {
      type: Boolean,
      default: false,
    },
    qualityMetrics: {
      testCoverageEstimated: { type: Number, default: 0 },
      documentationScore: { type: Number, default: 0 },
      modularityScore: { type: Number, default: 0 },
      securityScore: { type: Number, default: 0 },
    },
    weaknesses: [
      {
        title: { type: String, required: true },
        severity: {
          type: String,
          enum: ['low', 'medium', 'high', 'critical'],
          default: 'medium',
        },
        category: {
          type: String,
          enum: ['testing', 'security', 'error-handling', 'architecture', 'input-validation', 'performance', 'dependency'],
          default: 'error-handling',
        },
        description: { type: String, required: true },
        whyItMatters: { type: String },
        location: {
          filePath: { type: String },
          lineStart: { type: Number },
          lineEnd: { type: Number },
        },
        verbatimSnippet: { type: String },
        recommendation: { type: String, required: true },
        confidence: { type: Number, min: 0, max: 1, default: 0.85 },
        isConfirmed: { type: Boolean, default: true },
      },
    ],
    aiAnalysis: {
      status: {
        type: String,
        enum: ['not_started', 'in_progress', 'completed', 'failed', 'unavailable'],
        default: 'not_started',
      },
      projectPurpose: { type: String },
      architectureOverview: { type: String },
      frontendDesign: { type: String },
      backendDesign: { type: String },
      mainModules: [
        {
          name: { type: String },
          description: { type: String },
          responsibilities: [{ type: String }],
        },
      ],
      apiDesignObservations: { type: String },
      databaseObservations: { type: String },
      authObservations: { type: String },
      errorHandlingObservations: { type: String },
      testingObservations: { type: String },
      techStackExplanation: { type: String },
      technicalStrengths: [{ type: String }],
      areasForImprovement: [{ type: String }],
      modelUsed: { type: String },
      completedAt: { type: Date },
      errorMessage: { type: String },
    },
    aiMetadata: {
      modelUsed: { type: String, default: 'gemini-3.1-flash-lite' },
      promptTokens: { type: Number, default: 0 },
      candidateTokens: { type: Number, default: 0 },
      processingTimeMs: { type: Number, default: 0 },
    },
    errorMessage: {
      type: String,
    },
    completedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

AnalysisSchema.index({ repositoryId: 1, createdAt: -1 });

export const Analysis = mongoose.model<AnalysisDocument>('Analysis', AnalysisSchema);
