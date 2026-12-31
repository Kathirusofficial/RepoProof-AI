import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { GitHubRateLimit } from '../types';

export interface GitHubRepoMeta {
  id: number;
  name: string;
  full_name: string;
  owner: {
    login: string;
    avatar_url: string;
  };
  html_url: string;
  description: string | null;
  default_branch: string;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  private: boolean;
  size: number;
  topics?: string[];
  created_at?: string;
  updated_at?: string;
  pushed_at?: string;
}

export interface GitHubTreeItem {
  path: string;
  mode: string;
  type: 'blob' | 'tree';
  sha: string;
  size?: number;
  url: string;
}

export class GitHubService {
  private client: AxiosInstance;
  private isTokenConfigured = false;
  private lastRateLimit: GitHubRateLimit = {
    limit: 60,
    remaining: 60,
    reset: Math.floor(Date.now() / 1000) + 3600,
    used: 0,
    resetInSeconds: 3600,
    isAuthenticated: false,
  };

  constructor(customToken?: string) {
    const token = customToken || env.GITHUB_TOKEN;
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github.v3+json',
      'User-Agent': 'RepoProof-AI-Intelligence-Engine/2.0',
    };

    if (token && token.trim() !== '') {
      headers['Authorization'] = `Bearer ${token.trim()}`;
      this.isTokenConfigured = true;
      this.lastRateLimit.isAuthenticated = true;
      this.lastRateLimit.limit = 5000;
      this.lastRateLimit.remaining = 5000;
    }

    this.client = axios.create({
      baseURL: 'https://api.github.com',
      headers,
      timeout: 15000,
    });

    // Interceptor to capture GitHub rate limit telemetry
    this.client.interceptors.response.use(
      (response: AxiosResponse) => {
        this.updateRateLimit(response.headers);
        return response;
      },
      (error) => {
        if (error.response?.headers) {
          this.updateRateLimit(error.response.headers);
        }
        return Promise.reject(error);
      }
    );
  }

  private updateRateLimit(headers: any) {
    if (!headers) return;
    const limit = headers['x-ratelimit-limit'] ? parseInt(headers['x-ratelimit-limit'], 10) : this.lastRateLimit.limit;
    const remaining = headers['x-ratelimit-remaining'] ? parseInt(headers['x-ratelimit-remaining'], 10) : this.lastRateLimit.remaining;
    const reset = headers['x-ratelimit-reset'] ? parseInt(headers['x-ratelimit-reset'], 10) : this.lastRateLimit.reset;
    const used = headers['x-ratelimit-used'] ? parseInt(headers['x-ratelimit-used'], 10) : (limit - remaining);

    const nowEpoch = Math.floor(Date.now() / 1000);
    const resetInSeconds = Math.max(0, reset - nowEpoch);

    this.lastRateLimit = {
      limit,
      remaining,
      reset,
      used,
      resetInSeconds,
      isAuthenticated: this.isTokenConfigured,
    };
  }

  public getRateLimitStatus(): GitHubRateLimit {
    const nowEpoch = Math.floor(Date.now() / 1000);
    this.lastRateLimit.resetInSeconds = Math.max(0, this.lastRateLimit.reset - nowEpoch);
    return this.lastRateLimit;
  }

  public parseOwnerAndRepo(repoUrlOrName: string): { owner: string; repo: string } {
    let raw = repoUrlOrName.trim();

    // SSRF Prevention: Validate domain strictly
    if (/^[a-zA-Z0-9+.-]+:\/\//.test(raw)) {
      try {
        const parsedUrl = new URL(raw);
        if (parsedUrl.hostname !== 'github.com' && parsedUrl.hostname !== 'www.github.com') {
          throw new Error('Only public repositories on github.com are permitted.');
        }
        raw = parsedUrl.pathname;
      } catch (err: any) {
        throw new Error(err.message || 'Invalid repository URL format');
      }
    }

    const clean = raw.replace(/^\/+/, '').replace(/\.git$/i, '').replace(/\/+$/, '');
    const parts = clean.split('/');
    if (parts.length < 2 || !parts[0] || !parts[1]) {
      throw new Error(`Invalid GitHub repository path: "${repoUrlOrName}". Expected "owner/repo" or "https://github.com/owner/repo" format.`);
    }

    const owner = parts[0].trim();
    const repo = parts[1].trim();

    // Prevent directory traversal or invalid characters
    if (!/^[a-zA-Z0-9_.-]+$/.test(owner) || !/^[a-zA-Z0-9_.-]+$/.test(repo)) {
      throw new Error(`Invalid characters in repository owner or name: "${owner}/${repo}". Only alphanumeric characters, dashes, underscores, and dots are permitted.`);
    }

    if (owner === '.' || owner === '..' || repo === '.' || repo === '..') {
      throw new Error('Path traversal characters are strictly forbidden.');
    }

    return { owner, repo };
  }

  public async getRepository(owner: string, repo: string): Promise<GitHubRepoMeta> {
    try {
      const response = await this.client.get<GitHubRepoMeta>(`/repos/${owner}/${repo}`);
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 404) {
        const err: any = new Error(`Repository "${owner}/${repo}" was not found or is private/inaccessible on GitHub.`);
        err.status = 404;
        throw err;
      }
      if (error.response?.status === 403 || error.response?.status === 429) {
        const resetTime = new Date(this.lastRateLimit.reset * 1000).toLocaleTimeString();
        const err: any = new Error(
          `GitHub API rate limit exceeded (Remaining: ${this.lastRateLimit.remaining}). Limit resets at ${resetTime}. Configure an optional GITHUB_TOKEN on the backend for 5,000 requests/hour.`
        );
        err.status = 429;
        err.code = 'GITHUB_RATE_LIMITED';
        throw err;
      }
      logger.error(`GitHub API error fetching ${owner}/${repo}: ${error.message}`);
      throw new Error(`Failed to fetch repository metadata from GitHub: ${error.message}`);
    }
  }

  public async getRepositoryLanguages(owner: string, repo: string): Promise<Record<string, number>> {
    try {
      const response = await this.client.get<Record<string, number>>(`/repos/${owner}/${repo}/languages`);
      return response.data || {};
    } catch (error: any) {
      logger.warn(`Could not fetch languages for ${owner}/${repo}: ${error.message}`);
      return {};
    }
  }

  public async getRepositoryTree(
    owner: string,
    repo: string,
    branch = 'main'
  ): Promise<{ tree: GitHubTreeItem[]; truncated: boolean; totalCount: number }> {
    try {
      const response = await this.client.get<{ tree: GitHubTreeItem[]; truncated: boolean }>(
        `/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`
      );

      const items = response.data.tree || [];
      const totalCount = items.length;

      if (items.length === 0) {
        throw new Error(`Repository "${owner}/${repo}" is empty or has no commits on branch "${branch}".`);
      }

      // Filter out ignored paths (node_modules, .git, vendor, build, dist, binaries)
      const ignoredPatterns = [
        /(^|\/)\.git(\/|$)/,
        /(^|\/)node_modules(\/|$)/,
        /(^|\/)dist(\/|$)/,
        /(^|\/)build(\/|$)/,
        /(^|\/)coverage(\/|$)/,
        /(^|\/)vendor(\/|$)/,
        /(^|\/)\.next(\/|$)/,
        /(^|\/)\.nuxt(\/|$)/,
        /(^|\/)\.turbo(\/|$)/,
        /(^|\/)\.cache(\/|$)/,
        /(^|\/)\.idea(\/|$)/,
        /(^|\/)\.vscode(\/|$)/,
        /(^|\/)__pycache__(\/|$)/,
        /(^|\/)target(\/|$)/,
        /(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|Cargo\.lock|Gemfile\.lock|composer\.lock)$/i,
        /\.(png|jpg|jpeg|gif|ico|svg|webp|avif|woff|woff2|ttf|eot|otf|mp4|mp3|zip|tar|gz|7z|rar|pdf|exe|dll|so|dylib|bin|iso|dmg|class|jar|war|pyc|pyo)$/i,
      ];

      const filteredTree = items.filter((item) => !ignoredPatterns.some((regex) => regex.test(item.path)));

      return {
        tree: filteredTree,
        truncated: response.data.truncated || false,
        totalCount,
      };
    } catch (error: any) {
      if (error.response?.status === 409) {
        throw new Error(`Repository "${owner}/${repo}" is empty (Git conflict / empty repository).`);
      }
      if (error.response?.status === 404) {
        throw new Error(`Branch "${branch}" not found in repository "${owner}/${repo}".`);
      }
      if (error.response?.status === 403) {
        const resetTime = new Date(this.lastRateLimit.reset * 1000).toLocaleTimeString();
        throw new Error(`GitHub API rate limit exceeded while retrieving directory tree. Resets at ${resetTime}.`);
      }
      throw error;
    }
  }

  public async getFileContent(
    owner: string,
    repo: string,
    filePath: string,
    ref = 'main'
  ): Promise<{ content: string; size: number; sha: string } | null> {
    try {
      const encodedPath = filePath
        .split('/')
        .map((segment) => encodeURIComponent(segment))
        .join('/');
      const encodedRef = encodeURIComponent(ref);
      const response = await this.client.get<{
        content: string;
        encoding: string;
        size: number;
        sha: string;
      }>(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}?ref=${encodedRef}`);

      // Size security check: maximum 100KB per file
      if (response.data.size > 102400) {
        logger.debug(`Skipping file ${filePath} because it exceeds 100KB limit (${response.data.size} bytes)`);
        return null;
      }

      if (response.data.encoding === 'base64' && response.data.content) {
        const decoded = Buffer.from(response.data.content, 'base64').toString('utf8');
        return {
          content: decoded,
          size: response.data.size,
          sha: response.data.sha,
        };
      }

      return null;
    } catch (err: any) {
      const status = err.response?.status;
      if (status === 429 || (status === 403 && this.lastRateLimit.remaining === 0)) {
        const resetTime = new Date(this.lastRateLimit.reset * 1000).toLocaleTimeString();
        const rateLimitError = Object.assign(
          new Error(`GitHub API rate limit exceeded while fetching ${filePath}. Resets at ${resetTime}.`),
          { status: 429, code: 'GITHUB_RATE_LIMITED' }
        );
        throw rateLimitError;
      }
      logger.debug(`Could not fetch content for ${filePath} in ${owner}/${repo}: ${err.message}`);
      return null;
    }
  }
}

export const defaultGitHubService = new GitHubService();
