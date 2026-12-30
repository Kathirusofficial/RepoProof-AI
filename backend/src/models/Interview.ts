import mongoose, { Schema, Document } from 'mongoose';
import { IInterviewQuestion } from '../types';

export interface InterviewDocument extends Omit<IInterviewQuestion, '_id'>, Document {}

const InterviewSchema: Schema = new Schema(
  {
    analysisId: {
      type: Schema.Types.ObjectId,
      ref: 'Analysis',
      required: true,
      index: true,
    },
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
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      required: true,
      index: true,
    },
    topic: {
      type: String,
      required: true,
      trim: true,
    },
    question: {
      type: String,
      required: true,
    },
    fileCitation: {
      type: String,
      required: false,
      default: '',
    },
    codeSnippet: {
      type: String,
      default: '',
    },
    modelAnswer: {
      type: String,
      required: true,
    },
    explanation: {
      type: String,
      required: true,
    },
    evaluationCriteria: [
      {
        type: String,
        required: true,
      },
    ],
  },
  {
    timestamps: true,
  }
);

export const Interview = mongoose.model<InterviewDocument>('Interview', InterviewSchema);
