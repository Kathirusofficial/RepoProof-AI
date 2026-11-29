import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  name: z.string().min(2, 'Name must be at least 2 characters long'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(1, 'Password is required'),
});

export const importRepoSchema = z.object({
  repoUrlOrName: z
    .string()
    .min(3, 'Repository name or URL is required')
    .refine(
      (val) => {
        const clean = val
          .trim()
          .replace(/^https?:\/\/(?:www\.)?github\.com\//i, '')
          .replace(/\.git$/i, '')
          .replace(/\/+$/, '')
          .split('?')[0];
        return /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(clean);
      },
      {
        message: 'Must be a valid GitHub format (e.g. "owner/repo" or "https://github.com/owner/repo")',
      }
    ),
});

export const triggerAnalysisSchema = z.object({
  repositoryId: z.string().min(1, 'Repository ID is required'),
  branch: z.string().optional(),
});

export const generateInterviewSchema = z.object({
  repositoryId: z.string().min(1, 'Repository ID is required'),
  analysisId: z.string().optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
});

export const updateSettingsSchema = z.object({
  theme: z.enum(['dark', 'light']).optional(),
  emailNotifications: z.boolean().optional(),
  publicProfile: z.boolean().optional(),
  customGeminiApiKey: z.string().optional(),
});
