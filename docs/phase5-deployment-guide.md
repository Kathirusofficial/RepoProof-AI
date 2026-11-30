# RepoProof AI — Phase 5: Production Deployment Guide

## Production Architecture Overview

RepoProof AI is designed as a cloud-native, stateless, highly observable developer skill verification platform. The production topology consists of:

```
                                  +-----------------------------+
                                  |     Vercel Edge Network     |
                                  |  (React SPA / Vite Bundle)  |
                                  | https://repoproof.vercel.app|
                                  +--------------+--------------+
                                                 |
                                                 | HTTPS / JSON (REST)
                                                 v
                                  +-----------------------------+
                                  |     Render Web Service      |
                                  |  Node.js / Express Backend  |
                                  |  https://repoproof-backend  |
                                  |       .onrender.com         |
                                  +---+----------+----------+---+
                                      |          |          |
               +----------------------+          |          +-----------------------+
               |                                 |                                  |
               v                                 v                                  v
+-----------------------------+   +-----------------------------+   +-----------------------------+
|     MongoDB Atlas (Cloud)   |   |    Google Gemini 3.1 AI     |   |     GitHub REST API v3      |
| Production Database Cluster |   |   Structured Inference      |   |   Repository & Source Code  |
|  mongodb+srv://...          |   |   gemini-3.1-flash-lite     |   |   Rate Limit: 5,000 req/hr  |
+-----------------------------+   +-----------------------------+   +-----------------------------+
```

---

## 1. Prerequisites

Before beginning deployment, ensure you have:
1. A **MongoDB Atlas Account** ([mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas))
2. A **Render Account** ([render.com](https://render.com))
3. A **Vercel Account** ([vercel.com](https://vercel.com))
4. A **Google AI Studio API Key** ([aistudio.google.com](https://aistudio.google.com/)) with access to `gemini-3.1-flash-lite`
5. An optional **GitHub Personal Access Token** ([github.com/settings/tokens](https://github.com/settings/tokens)) for 5,000 req/hr rate limits

---

## 2. Part 1: MongoDB Atlas Cluster Provisioning

### Step 1: Create a Database Cluster
1. Log into your MongoDB Atlas Console.
2. Click **Build a Database** and select **M0 (Free Shared)** or **M10 Dedicated**.
3. Select Cloud Provider: **AWS** or **GCP** in a region close to your Render server (e.g., `us-east-1` or `us-west-2` matching Oregon/Ohio).
4. Name your cluster (e.g., `Cluster0` or `repoproof-prod`).
5. Click **Create Deployment**.

### Step 2: Configure Database User Authentication
1. Under **Security** > **Database Access**, click **Add New Database User**.
2. Authentication Method: **Password**.
3. Username: `repoproof_admin` (or your preferred name).
4. Password: Click **Autogenerate Secure Password** and copy it safely.
5. Database User Privileges: Select **Read and write to any database** (`readWriteAnyDatabase`).
6. Click **Add User**.

### Step 3: Configure Network Access Allowlist
Because Render dynamically scales IP addresses across its cloud fleet:
1. Under **Security** > **Network Access**, click **Add IP Address**.
2. Click **Allow Access from Anywhere** (`0.0.0.0/0`).
3. Add a comment: `Render Production Cloud Fleet`.
4. Click **Confirm**.

### Step 4: Obtain MongoDB Connection String (SRV)
1. In the **Databases** overview, click **Connect** on your cluster.
2. Select **Drivers** > **Node.js** (version 5.5 or later).
3. Copy the connection string format:
   ```
   mongodb+srv://repoproof_admin:<password>@cluster0.abcde.mongodb.net/repoproof?retryWrites=true&w=majority
   ```
4. Replace `<password>` with your database user password and ensure database name is `/repoproof`.

---

## 3. Part 2: Render Backend Web Service Deployment

You can deploy the backend using either **Render Blueprint (IaC)** or the **Render Dashboard**.

### Option A: Automated Blueprint Deployment (Recommended)
RepoProof AI includes a production-ready `render.yaml` at the project root:
1. Push your repository to GitHub or GitLab.
2. In the Render Dashboard, click **New +** > **Blueprint**.
3. Connect your repository. Render automatically reads `render.yaml`.
4. Provide the secret environment variables (`MONGODB_URI`, `GEMINI_API_KEY`, `CLIENT_URL`).
5. Click **Apply**.

### Option B: Manual Web Service Deployment
1. In Render Dashboard, click **New +** > **Web Service**.
2. Connect your Git repository.
3. Configure service settings:
   - **Name**: `repoproof-backend`
   - **Region**: `Oregon (US West)`
   - **Branch**: `main`
   - **Root Directory**: `backend`
   - **Runtime**: `Node`
   - **Build Command**: `npm install --include=dev && npm run build`
   - **Start Command**: `npm start`
   - **Plan**: `Free` or `Starter`
   - **Health Check Path**: `/api/v1/health`

### Environment Variables on Render
Add the following key-value pairs in the **Environment** tab:

| Variable Name | Value | Purpose |
|---|---|---|
| `NODE_ENV` | `production` | Enables production error masking, disables stack traces, enforces Atlas |
| `PORT` | `10000` | Port automatically routed by Render |
| `CLIENT_URL` | `https://repoproof.vercel.app` | Primary production frontend domain |
| `FRONTEND_URL` | `https://repoproof.vercel.app` | Secondary frontend domain alias |
| `CORS_ORIGIN` | `https://repoproof.vercel.app` | Comma-delimited CORS origin allowlist |
| `MONGODB_URI` | `mongodb+srv://<username>:<password>@cluster0.mongodb.net/repoproof?retryWrites=true&w=majority` | Atlas SRV URI |
| `JWT_SECRET` | *(64-character random string)* | Secure secret for JWT signing and verification |
| `JWT_EXPIRES_IN` | `7d` | Token session expiration |
| `GEMINI_API_KEY` | `AIzaSy...` | Live Google Gemini API key |
| `GEMINI_MODEL` | `gemini-3.1-flash-lite` | Production AI inference model |
| `GITHUB_TOKEN` | *(Optional Personal Access Token)* | Increases GitHub rate limit from 60 to 5,000 req/hr |
| `RATE_LIMIT_WINDOW_MS` | `900000` | 15 minutes window for rate limiter |
| `RATE_LIMIT_MAX_REQUESTS` | `100` | 100 requests per IP per window |

Click **Save Changes** and deploy the service. Note your Render URL (e.g., `https://repoproof-backend.onrender.com`).

---

## 4. Part 3: Vercel Frontend Single-Page Application Deployment

### Step 1: Import Project into Vercel
1. Log into your Vercel Dashboard.
2. Click **Add New...** > **Project**.
3. Import your GitHub repository.

### Step 2: Project Build & Framework Configuration
1. In the **Configure Project** screen:
   - **Framework Preset**: `Vite`
   - **Root Directory**: Click Edit, select `frontend`, and click **Continue**.
   - **Build Command**: `npm run build` (or leave default: `vite build`)
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`

### Step 3: Add Frontend Environment Variable
Under **Environment Variables**, add:

| Key | Value | Notes |
|---|---|---|
| `VITE_API_URL` | `https://repoproof-backend.onrender.com/api/v1` | **No trailing slash**. Points to your Render backend REST API |

*Note: Frontend code never requires `GEMINI_API_KEY`, `MONGODB_URI`, or `JWT_SECRET`. Do not add backend secrets to Vercel.*

### Step 4: Deploy and Verify SPA Rewrites
1. Click **Deploy**.
2. Vercel automatically builds the frontend and serves the SPA.
3. The included `frontend/vercel.json` rewrites all client routes (`/(.*) -> /index.html`), preventing 404 errors on deep links (`/reports/:id`, `/verify/:token`).

---

## 5. Post-Deployment Smoke Testing & Health Verification

Execute these verification checks immediately following deployment:

### 1. Backend Liveness & Database Check
```bash
curl -i https://repoproof-backend.onrender.com/api/v1/health
```
**Expected Response:**
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "environment": "production",
  "database": {
    "connected": true,
    "isAtlasTarget": true,
    "isAtlasConnected": true,
    "storageMode": "mongodb-atlas",
    "notice": "Connected to MongoDB Atlas production cluster"
  },
  "aiEngine": {
    "provider": "Google Gemini",
    "configured": true,
    "mode": "gemini-3.1-flash-lite-live"
  }
}
```

### 2. Monitoring Ping Path
```bash
curl -i -L https://repoproof-backend.onrender.com/health
```
**Expected Response:** HTTP 302 redirecting to `/api/v1/health`.

### 3. Dynamic CORS Origin Verification
```bash
curl -i -H "Origin: https://repoproof.vercel.app" https://repoproof-backend.onrender.com/api/v1/health
```
**Expected Header:** `Access-Control-Allow-Origin: https://repoproof.vercel.app`

### 4. SPA Deep Link Navigation Test
1. Open your browser and navigate directly to:
   `https://repoproof.vercel.app/reports`
2. Hard reload the page (`Ctrl+F5` or `Cmd+Shift+R`).
3. **Verification**: The page must reload the React application without a Vercel 404 NOT_FOUND page.

### 5. Evidence & PDF Download Test
1. Log into your production app.
2. Ingest a repository and generate a Developer Proof Report.
3. Click **Share** to obtain a public URL: `https://repoproof.vercel.app/verify/:token`.
4. Open the link in an incognito window without logging in.
5. Verify that the report renders with zero leaks of user email or JWT tokens.
6. Click **Download PDF** and verify the multi-page binary PDF stream downloads correctly.

---

## 6. Production Maintenance & Troubleshooting

| Symptom | Probable Cause | Corrective Action |
|---|---|---|
| Backend crashes on start with `[DB FATAL] MONGODB_URI missing or does not point to Atlas` | `MONGODB_URI` environment variable is missing, empty, or using `mongodb://localhost` | Set valid `mongodb+srv://` Atlas URI in Render Dashboard > Environment. |
| Atlas connection times out on Render | IP allowlist in Atlas is missing `0.0.0.0/0` | Navigate to Atlas > Network Access, add `0.0.0.0/0`. |
| CORS policy violation error in browser console | Frontend domain not included in backend CORS allowlist | Ensure frontend URL matches `CLIENT_URL` or ends in `.vercel.app`. Add custom domains to `CORS_ORIGIN`. |
| Deep links return 404 on page refresh | Vercel SPA rewrites missing | Ensure `frontend/vercel.json` exists with `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }`. |
| GitHub rate limit exceeded (HTTP 403) | Unauthenticated GitHub requests hit 60 req/hr IP limit | Generate a fine-grained GitHub PAT and set `GITHUB_TOKEN` in Render environment variables for 5,000 req/hr. |
| Gemini API error: `ResourceExhausted` | Google AI Studio free tier RPM quota hit | Migrate to Pay-as-you-go or upgrade quota in Google Cloud Console. |
| Render spins down on Free tier (cold start latency) | Render Free tier puts web services to sleep after 15 min of inactivity | Set up a free external ping monitor (e.g. UptimeRobot) pinging `https://<service>.onrender.com/health` every 10 minutes, or upgrade to Starter plan ($7/mo). |
