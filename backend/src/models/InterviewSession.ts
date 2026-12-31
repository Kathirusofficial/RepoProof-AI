import mongoose, { Schema, Document } from 'mongoose';
import { IInterviewSession } from '../types';

export interface InterviewSessionDocument extends Omit<IInterviewSession, '_id'>, Document {}

const RubricCriterionSchema = new Schema(
  {
    criterion: { type: String, required: true },
    awarded: { type: Boolean, default: false },
    points: { type: Number, default: 0 },
  },
  { _id: false }
);

const FeedbackSchema = new Schema(
  {
    whatWasCorrect: { type: String, default: '' },
    whatWasMissing: { type: String, default: '' },
    improvedAnswer: { type: String, default: '' },
    rubricBreakdown: [RubricCriterionSchema],
  },
  { _id: false }
);

const SessionQuestionSchema = new Schema(
  {
    _id: { type: String, required: true },
    question: { type: String, required: true },
    category: { type: String, required: true },
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      required: true,
    },
    whyRelevant: { type: String, required: true },
    fileCitation: { type: String },
    lineRange: {
      start: { type: Number },
      end: { type: Number },
    },
    codeSnippet: { type: String, default: '' },
    expectedAnswerPoints: [{ type: String }],
    followUpQuestion: { type: String },
    evaluationRubric: {
      criteria: [{ type: String }],
      scoringGuide: { type: String },
    },
    userAnswer: { type: String },
    score: { type: Number, min: 0, max: 100 },
    feedback: FeedbackSchema,
  },
  { _id: false }
);

const InterviewSessionSchema = new Schema(
  {
    repositoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Repository',
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    analysisId: {
      type: Schema.Types.ObjectId,
      ref: 'Analysis',
    },
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'mixed'],
      default: 'mixed',
    },
    category: {
      type: String,
      default: 'all',
    },
    status: {
      type: String,
      enum: ['active', 'completed'],
      default: 'active',
      index: true,
    },
    currentQuestionIndex: {
      type: Number,
      default: 0,
    },
    questions: [SessionQuestionSchema],
    overallScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    summary: {
      strengths: [{ type: String }],
      areasForImprovement: [{ type: String }],
      feedbackOverview: { type: String },
    },
    completedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

InterviewSessionSchema.index({ repositoryId: 1, userId: 1, createdAt: -1 });

export const InterviewSession = mongoose.model<InterviewSessionDocument>(
  'InterviewSession',
  InterviewSessionSchema
);
