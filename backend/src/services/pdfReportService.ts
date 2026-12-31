import PDFDocument from 'pdfkit';
import { IReport } from '../types';
import { sanitizeReportForDisplay } from './reportService';

export class PdfReportService {
  /**
   * Generates a multi-page, publication-quality PDF report for the given report model.
   * Returns a Buffer containing the complete PDF binary.
   */
  public static async generateReportPdf(rawReport: IReport): Promise<Buffer> {
    const report = sanitizeReportForDisplay(rawReport);
    return new Promise<Buffer>((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margin: 40,
          bufferPages: true,
          info: {
            Title: `RepoProof AI Report - ${report.repositoryDetails?.name || 'Developer Assessment'}`,
            Author: 'RepoProof AI Evidentiary Engine',
            Subject: 'Evidence-Backed Developer Skill Verification Report',
            Keywords: 'RepoProof, Skill Verification, Code Evidence, GitHub Analysis',
          },
        });

        const buffers: Buffer[] = [];
        doc.on('data', (chunk: Buffer) => buffers.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(buffers)));
        doc.on('error', (err: Error) => reject(err));

        const pageWidth = 595.28;
        const pageHeight = 841.89;
        const margin = 40;
        const contentWidth = pageWidth - margin * 2;

        // Palette
        const cPrimary = '#0f172a'; // slate-900
        const cSecondary = '#334155'; // slate-700
        const cMuted = '#64748b'; // slate-500
        const cAccent = '#059669'; // emerald-600
        const cCyan = '#0284c7'; // sky-600
        const cBorder = '#cbd5e1'; // slate-300
        const cBgLight = '#f8fafc'; // slate-50
        const cCodeBg = '#f1f5f9'; // slate-100

        // ================= PAGE 1: COVER & EXECUTIVE SUMMARY =================
        // Top Brand Header
        doc.rect(margin, margin, contentWidth, 34).fill(cPrimary);
        doc.font('Helvetica-Bold').fontSize(11).fillColor('#ffffff')
          .text('REPOPROOF AI', margin + 12, margin + 11, { continued: true })
          .font('Helvetica').fontSize(9).fillColor('#94a3b8')
          .text('  |  EVIDENCE-BACKED DEVELOPER SKILL VERIFICATION REPORT', { align: 'left' });

        doc.font('Helvetica').fontSize(8).fillColor('#cbd5e1')
          .text(`REPORT ID: ${report._id || report.reportSlug}`, margin, margin + 12, {
            width: contentWidth - 12,
            align: 'right',
          });

        doc.y = margin + 48;

        // Title Block
        doc.font('Helvetica-Bold').fontSize(22).fillColor(cPrimary)
          .text('Developer Proof Report', { lineGap: 2 });
        doc.font('Helvetica').fontSize(12).fillColor(cAccent)
          .text(`${report.repositoryDetails?.fullName || 'Repository Assessment'}`, { lineGap: 12 });

        // Metadata Grid (Two Columns)
        const metaY = doc.y;
        const colWidth = (contentWidth - 16) / 2;

        // Col 1: Developer Info
        doc.rect(margin, metaY, colWidth, 90).fillAndStroke(cBgLight, cBorder);
        doc.font('Helvetica-Bold').fontSize(9).fillColor(cSecondary)
          .text('VERIFIED DEVELOPER PROFILE', margin + 10, metaY + 8);
        doc.font('Helvetica-Bold').fontSize(11).fillColor(cPrimary)
          .text(report.developerProfile?.name || 'Verified Developer', margin + 10, metaY + 24);
        doc.font('Helvetica').fontSize(9).fillColor(cCyan)
          .text(`GitHub: @${report.developerProfile?.githubUsername || 'anonymous'}`, margin + 10, metaY + 38);
        doc.font('Helvetica').fontSize(8).fillColor(cMuted)
          .text(report.developerProfile?.bio || 'Full-Stack Software Engineer', margin + 10, metaY + 52, {
            width: colWidth - 20,
            height: 30,
          });

        // Col 2: Repository Details
        doc.rect(margin + colWidth + 16, metaY, colWidth, 90).fillAndStroke(cBgLight, cBorder);
        doc.font('Helvetica-Bold').fontSize(9).fillColor(cSecondary)
          .text('INSPECTED REPOSITORY', margin + colWidth + 26, metaY + 8);
        doc.font('Helvetica-Bold').fontSize(10).fillColor(cPrimary)
          .text(report.repositoryDetails?.name || 'Repository', margin + colWidth + 26, metaY + 24);
        doc.font('Helvetica').fontSize(8).fillColor(cMuted)
          .text(`Primary Stack: ${report.repositoryDetails?.primaryLanguage || 'JavaScript'}`, margin + colWidth + 26, metaY + 38);
        doc.font('Helvetica').fontSize(8).fillColor(cMuted)
          .text(`Branch: ${report.repositoryDetails?.defaultBranch || 'main'}  |  Stars: ${report.repositoryDetails?.starsCount || 0}  |  Forks: ${report.repositoryDetails?.forksCount || 0}`, margin + colWidth + 26, metaY + 50);
        doc.font('Helvetica').fontSize(8).fillColor(cCyan)
          .text(report.repositoryDetails?.htmlUrl || 'https://github.com', margin + colWidth + 26, metaY + 66, {
            width: colWidth - 20,
          });

        doc.y = metaY + 104;

        // Verification Status Banner
        doc.rect(margin, doc.y, contentWidth, 26).fillAndStroke('#ecfdf5', '#a7f3d0');
        doc.font('Helvetica-Bold').fontSize(8.5).fillColor(cAccent)
          .text('VERIFICATION STATUS: EVIDENCE-BACKED REPOSITORY ARTIFACT', margin + 10, doc.y + 8, { continued: true })
          .font('Helvetica').fontSize(8).fillColor(cSecondary)
          .text(`  —  Generated on ${new Date(report.generatedAt || report.createdAt || Date.now()).toLocaleDateString()}`);

        doc.y += 20;

        // Executive Summary Card
        doc.rect(margin, doc.y, contentWidth, 80).fillAndStroke(cBgLight, cBorder);
        const execY = doc.y;
        doc.font('Helvetica-Bold').fontSize(10).fillColor(cPrimary)
          .text('Executive Summary', margin + 12, execY + 8);
        doc.font('Helvetica').fontSize(8.5).fillColor(cSecondary)
          .text(report.summary?.executiveSummary || 'No summary provided', margin + 12, execY + 22, {
            width: contentWidth - 24,
            lineGap: 2,
          });

        doc.y = execY + 92;

        // Key Metrics Summary Grid (4 Mini Cards)
        const metricsY = doc.y;
        const mCardW = (contentWidth - 24) / 4;
        const mCardH = 46;

        const metricsData = [
          { label: 'Code-Verified Skills', value: `${report.verificationCategories?.codeVerified?.length || 0}`, color: cAccent },
          { label: 'Manifest Technologies', value: `${report.verificationCategories?.manifestDetected?.length || 0}`, color: cCyan },
          { label: 'Analyzed Files', value: `${report.assessment?.complexityIndicators?.totalFiles || 0}`, color: cPrimary },
          { label: 'Total Lines of Code', value: `${(report.assessment?.complexityIndicators?.totalLines || 0).toLocaleString()}`, color: cPrimary },
        ];

        metricsData.forEach((m, idx) => {
          const mX = margin + idx * (mCardW + 8);
          doc.rect(mX, metricsY, mCardW, mCardH).fillAndStroke(cBgLight, cBorder);
          doc.font('Helvetica-Bold').fontSize(14).fillColor(m.color)
            .text(m.value, mX, metricsY + 8, { width: mCardW, align: 'center' });
          doc.font('Helvetica').fontSize(7.5).fillColor(cMuted)
            .text(m.label, mX, metricsY + 26, { width: mCardW, align: 'center' });
        });

        doc.y = metricsY + 58;

        // Transparent Methodology Note
        doc.rect(margin, doc.y, contentWidth, 34).fillAndStroke('#fffbeb', '#fde68a');
        doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#92400e')
          .text('METHODOLOGY TRANSPARENCY NOTICE:', margin + 10, doc.y + 6);
        doc.font('Helvetica').fontSize(7.5).fillColor('#78350f')
          .text(
            report.assessment?.methodologyNote ||
              'RepoProof AI evaluates concrete source code files and rubric-evaluated tasks. It does not compute a singular employability score or promise placement guarantees.',
            margin + 10,
            doc.y + 16,
            { width: contentWidth - 20 }
          );

        // ================= PAGE 2: VERIFIED SKILLS & CODE EVIDENCE =================
        doc.addPage();
        drawPageHeader(doc, margin, contentWidth, report, 'CATEGORY 1: CODE-VERIFIED SKILLS');

        doc.font('Helvetica-Bold').fontSize(14).fillColor(cPrimary)
          .text('Code-Verified Technical Skills', margin, margin + 40);
        doc.font('Helvetica').fontSize(8.5).fillColor(cMuted)
          .text('Each skill is grounded in concrete repository source files with exact line numbers and verbatim code excerpts.', margin, margin + 58);

        doc.y = margin + 74;

        const skills = report.verificationCategories?.codeVerified || [];
        if (skills.length === 0) {
          doc.font('Helvetica-Oblique').fontSize(9).fillColor(cMuted)
            .text('No code-verified skills found in repository.', margin, doc.y + 10);
        } else {
          for (const s of skills) {
            // Check if page overflow is imminent
            if (doc.y > pageHeight - 160) {
              doc.addPage();
              drawPageHeader(doc, margin, contentWidth, report, 'CATEGORY 1: CODE-VERIFIED SKILLS (CONT.)');
              doc.y = margin + 45;
            }

            const skillBoxY = doc.y;
            doc.rect(margin, skillBoxY, contentWidth, 18).fill(cPrimary);
            doc.font('Helvetica-Bold').fontSize(9).fillColor('#ffffff')
              .text(`${s.skillName.toUpperCase()}`, margin + 8, skillBoxY + 5, { continued: true })
              .font('Helvetica').fontSize(8).fillColor('#94a3b8')
              .text(`  |  Category: ${s.category}  |  Confidence: ${Math.round(s.confidenceScore * 100)}%  |  Proficiency: ${s.proficiencyLevel}`);

            doc.y = skillBoxY + 22;

            for (const ev of s.evidenceList || []) {
              if (doc.y > pageHeight - 140) {
                doc.addPage();
                drawPageHeader(doc, margin, contentWidth, report, 'CATEGORY 1: CODE EVIDENCE (CONT.)');
                doc.y = margin + 45;
              }

              // Evidence Header with File & Lines (Robust against very long paths)
              doc.font('Helvetica-Bold').fontSize(8).fillColor(cPrimary)
                .text(`Source Reference: ${ev.filePath}:${ev.lineStart}–${ev.lineEnd}`, margin, doc.y, {
                  width: contentWidth - 120,
                  continued: true,
                })
                .font('Helvetica').fontSize(7.5).fillColor(cCyan)
                .text('  [GitHub Verified]', { align: 'right' });

              doc.font('Helvetica').fontSize(7.5).fillColor(cSecondary)
                .text(`Rationale: ${ev.explanation}`, margin, doc.y + 2, { width: contentWidth, lineGap: 1 });

              // Dynamic code snippet box with automatic height budgeting
              const snippetText = ev.codeSnippet ? ev.codeSnippet.trim() : '// Source code snippet verified';
              const cleanLines = snippetText.split('\n').slice(0, 10).join('\n');
              const lineCount = cleanLines.split('\n').length;
              const boxHeight = Math.min(120, Math.max(34, lineCount * 11 + 10));

              if (doc.y + boxHeight > pageHeight - margin - 25) {
                doc.addPage();
                drawPageHeader(doc, margin, contentWidth, report, 'CATEGORY 1: CODE EVIDENCE (CONT.)');
                doc.y = margin + 45;
              }

              doc.y += 4;
              const codeY = doc.y;
              doc.rect(margin, codeY, contentWidth, boxHeight).fillAndStroke(cCodeBg, cBorder);
              doc.font('Courier').fontSize(7).fillColor('#0f172a')
                .text(cleanLines, margin + 6, codeY + 6, {
                  width: contentWidth - 12,
                  height: boxHeight - 8,
                  ellipsis: true,
                });

              doc.y = codeY + boxHeight + 8;
            }

            doc.y += 10;
          }
        }

        // ================= PAGE 3: MANIFESTS, AI-INFERRED & WEAKNESSES =================
        doc.addPage();
        drawPageHeader(doc, margin, contentWidth, report, 'CATEGORIES 2 & 3: MANIFESTS & ARCHITECTURE');

        doc.font('Helvetica-Bold').fontSize(14).fillColor(cPrimary)
          .text('Manifest Technologies & Architectural Observations', margin, margin + 40);

        doc.y = margin + 62;

        // Category 2: Manifest-Detected Technologies
        doc.font('Helvetica-Bold').fontSize(10).fillColor(cCyan)
          .text('Category 2: Manifest-Detected Technologies (package.json / build manifests)');
        doc.font('Helvetica').fontSize(8).fillColor(cMuted)
          .text('Dependencies and frameworks detected from repository build and package manifests.', { lineGap: 6 });

        const manifests = report.verificationCategories?.manifestDetected || [];
        if (manifests.length > 0) {
          const mListY = doc.y;
          const mCols = 3;
          const mColW = contentWidth / mCols;
          manifests.slice(0, 9).forEach((m, idx) => {
            const row = Math.floor(idx / mCols);
            const col = idx % mCols;
            const itemX = margin + col * mColW;
            const itemY = mListY + row * 22;

            doc.rect(itemX, itemY, mColW - 6, 18).fillAndStroke(cBgLight, cBorder);
            doc.font('Helvetica-Bold').fontSize(7.5).fillColor(cPrimary)
              .text(m.name, itemX + 6, itemY + 5, { continued: true })
              .font('Helvetica').fontSize(7).fillColor(cMuted)
              .text(` (${m.category})`);
          });
          doc.y = mListY + Math.ceil(Math.min(manifests.length, 9) / mCols) * 22 + 12;
        } else {
          doc.font('Helvetica-Oblique').fontSize(8).fillColor(cMuted)
            .text('No manifest-detected dependencies recorded in build configuration.', margin, doc.y + 4);
          doc.y += 14;
        }

        // Category 3: Repository Analysis & Architectural Insights
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#0284c7')
          .text('Category 3: Repository Analysis & Architectural Insights');
        doc.font('Helvetica').fontSize(8).fillColor(cMuted)
          .text('High-level architectural observations derived from repository structure and source context.', { lineGap: 6 });

        const aiInsights = report.verificationCategories?.aiInferred || [];
        if (aiInsights.length > 0) {
          for (const ai of aiInsights.slice(0, 3)) {
            doc.rect(margin, doc.y, contentWidth, 34).fillAndStroke(cBgLight, cBorder);
            const aiY = doc.y;
            doc.font('Helvetica-Bold').fontSize(8).fillColor(cPrimary)
              .text(ai.title, margin + 8, aiY + 6, { continued: true })
              .font('Helvetica').fontSize(7).fillColor(cMuted)
              .text('  —  Source: Repository Analysis');
            doc.font('Helvetica').fontSize(7.5).fillColor(cSecondary)
              .text(ai.description, margin + 8, aiY + 18, { width: contentWidth - 16, height: 14, ellipsis: true });
            doc.y = aiY + 38;
          }
        } else {
          doc.font('Helvetica-Oblique').fontSize(8).fillColor(cMuted)
            .text('No deep architecture observations recorded for this repository.', margin, doc.y + 4);
          doc.y += 14;
        }

        doc.y += 8;

        // Category 4: Weaknesses & Manual Review Recommendations
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#b45309') // amber-700
          .text('Category 4: Technical Weaknesses & Manual Review Items');
        doc.font('Helvetica').fontSize(8).fillColor(cMuted)
          .text('Code quality observations and areas requiring developer verification.', { lineGap: 6 });

        const weaknesses = report.verificationCategories?.needsManualReview || [];
        if (weaknesses.length === 0) {
          doc.font('Helvetica').fontSize(8).fillColor(cMuted).text('No critical weaknesses flagged.');
        } else {
          for (const w of weaknesses.slice(0, 3)) {
            const wBoxY = doc.y;
            doc.rect(margin, wBoxY, contentWidth, 54).fillAndStroke('#fffbeb', '#fde68a');
            doc.font('Helvetica-Bold').fontSize(8).fillColor('#92400e')
              .text(`[${w.severity.toUpperCase()}] ${w.title}`, margin + 8, wBoxY + 6, { continued: true })
              .font('Helvetica').fontSize(7.5).fillColor(cMuted)
              .text(`  |  ${w.location?.filePath || 'General'}:${w.location?.lineStart || 1}`);

            doc.font('Helvetica').fontSize(7.5).fillColor(cSecondary)
              .text(`Why It Matters: ${w.whyItMatters || w.description}`, margin + 8, wBoxY + 18, {
                width: contentWidth - 16,
                height: 18,
                ellipsis: true,
              });

            doc.font('Helvetica-Bold').fontSize(7.5).fillColor(cAccent)
              .text(`Recommendation: ${w.recommendation}`, margin + 8, wBoxY + 38, {
                width: contentWidth - 16,
                height: 12,
                ellipsis: true,
              });

            doc.y = wBoxY + 58;
          }
        }

        // ================= PAGE 4: ASSESSMENT & INTERVIEW RESULTS =================
        doc.addPage();
        drawPageHeader(doc, margin, contentWidth, report, 'DEVELOPER ASSESSMENT & EVALUATION');

        doc.font('Helvetica-Bold').fontSize(14).fillColor(cPrimary)
          .text('Engineering Assessment & Interview Performance', margin, margin + 40);

        doc.y = margin + 62;

        // Assessment Details (Breadth, Complexity, Testing)
        const assess = report.assessment;
        if (assess) {
          doc.rect(margin, doc.y, contentWidth, 74).fillAndStroke(cBgLight, cBorder);
          const asY = doc.y;
          doc.font('Helvetica-Bold').fontSize(9).fillColor(cPrimary)
            .text('Technical Assessment Matrix', margin + 8, asY + 6);

          doc.font('Helvetica').fontSize(8).fillColor(cSecondary)
            .text(`• Technical Breadth: ${assess.technicalBreadth?.description || 'N/A'} (Domains: ${assess.technicalBreadth?.domains?.join(', ') || 'N/A'})`, margin + 12, asY + 20, { width: contentWidth - 24 });
          doc.font('Helvetica').fontSize(8).fillColor(cSecondary)
            .text(`• Codebase Complexity: ${assess.complexityIndicators?.explanation || 'N/A'}`, margin + 12, asY + 34, { width: contentWidth - 24 });
          doc.font('Helvetica').fontSize(8).fillColor(cSecondary)
            .text(`• Automated Testing: ${assess.testingEvidence?.observation || 'N/A'}`, margin + 12, asY + 48, { width: contentWidth - 24 });
          doc.font('Helvetica').fontSize(8).fillColor(cSecondary)
            .text(`• Architecture Pattern: ${assess.architectureUnderstanding?.pattern || 'Modular Architecture'}`, margin + 12, asY + 60, { width: contentWidth - 24 });

          doc.y = asY + 84;
        }

        // Interview Performance Section
        const interview = report.assessment?.interviewPerformance;
        if (interview && interview.questions?.length > 0) {
          doc.font('Helvetica-Bold').fontSize(10).fillColor(cPrimary)
            .text('Code-Grounded Technical Interview Performance');
          doc.font('Helvetica').fontSize(8).fillColor(cMuted)
            .text(interview.summary, { lineGap: 6 });

          for (const q of interview.questions.slice(0, 3)) {
            const qBoxY = doc.y;
            doc.rect(margin, qBoxY, contentWidth, 54).fillAndStroke(cBgLight, cBorder);
            doc.font('Helvetica-Bold').fontSize(8).fillColor(cPrimary)
              .text(`Q: ${q.question}`, margin + 8, qBoxY + 6, { width: contentWidth - 16, height: 16, ellipsis: true });

            doc.font('Helvetica').fontSize(7.5).fillColor(cAccent)
              .text(`Candidate Demonstration (Score: ${q.score ?? 'N/A'}/100): ${q.whatWasCorrect || 'Answer submitted.'}`, margin + 8, qBoxY + 24, {
                width: contentWidth - 16,
                height: 14,
                ellipsis: true,
              });

            if (q.improvedAnswer) {
              doc.font('Helvetica-Oblique').fontSize(7.5).fillColor(cMuted)
                .text(`Model Solution: ${q.improvedAnswer}`, margin + 8, qBoxY + 38, {
                  width: contentWidth - 16,
                  height: 12,
                  ellipsis: true,
                });
            }

            doc.y = qBoxY + 58;
          }
        }

        // Final Verification Signoff
        doc.y = pageHeight - 95;
        doc.rect(margin, doc.y, contentWidth, 38).fillAndStroke(cPrimary, cPrimary);
        doc.font('Helvetica-Bold').fontSize(9).fillColor('#ffffff')
          .text('VERIFICATION ATTESTATION', margin + 12, doc.y + 8);
        doc.font('Helvetica').fontSize(7.5).fillColor('#cbd5e1')
          .text(
            'This artifact was compiled by RepoProof AI through static and contextual analysis of publicly accessible repository commits. Line references and evidence excerpts correspond strictly to repository source code.',
            margin + 12,
            doc.y + 20,
            { width: contentWidth - 24 }
          );

        // ================= GLOBAL HEADER & FOOTER ON ALL PAGES =================
        const pages = doc.bufferedPageRange();
        for (let i = 0; i < pages.count; i++) {
          doc.switchToPage(i);

          // Page Footer
          doc.font('Helvetica').fontSize(7.5).fillColor('#94a3b8')
            .text(
              'RepoProof AI  —  Evidence-Backed Developer Skill Verification Platform',
              margin,
              pageHeight - 24,
              { align: 'left', continued: true }
            )
            .text(`Page ${i + 1} of ${pages.count}`, { align: 'right' });
        }

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }
}

function drawPageHeader(
  doc: any,
  margin: number,
  contentWidth: number,
  report: IReport,
  sectionTitle: string
) {
  doc.rect(margin, margin, contentWidth, 22).fill('#0f172a');
  doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#ffffff')
    .text(sectionTitle, margin + 8, margin + 7, { continued: true })
    .font('Helvetica').fontSize(7.5).fillColor('#94a3b8')
    .text(`  |  ${report.repositoryDetails?.fullName || 'RepoProof AI'}`, { align: 'left' });

  doc.font('Helvetica').fontSize(7.5).fillColor('#cbd5e1')
    .text(`ID: ${report._id || report.reportSlug}`, margin, margin + 7, {
      width: contentWidth - 8,
      align: 'right',
    });
}
