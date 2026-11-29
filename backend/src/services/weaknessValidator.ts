import { IWeaknessItem } from '../types';
import { logger } from '../utils/logger';

export interface SourceFileMap {
  [filePath: string]: string;
}

export class WeaknessValidator {
  /**
   * Validates and normalizes weakness items against concrete source files.
   * Enforces RepoProof AI strict evidence rules:
   * 1. Exact line bounds must match the actual source file.
   * 2. Injection or security risks cannot be marked 'isConfirmed: true'
   *    unless actual user-controlled input and an unsafe processing path are evidenced.
   * 3. AI confidence scores cannot override missing source evidence.
   */
  public static validateWeaknesses(
    weaknesses: IWeaknessItem[],
    fileMap: Map<string, string>
  ): IWeaknessItem[] {
    return weaknesses.map((w) => this.validateSingleWeakness(w, fileMap));
  }

  public static validateSingleWeakness(
    weakness: IWeaknessItem,
    fileMap: Map<string, string>
  ): IWeaknessItem {
    const item: IWeaknessItem = { ...weakness };
    const filePath = item.location?.filePath;

    // Check 1: File existence
    if (!filePath || !fileMap.has(filePath)) {
      logger.info(`[WeaknessValidator] File "${filePath}" not found in loaded source tree. Downgrading to needs-manual-review.`);
      item.isConfirmed = false;
      if (item.confidence && item.confidence > 0.7) {
        item.confidence = 0.7;
      }
      return item;
    }

    const fileContent = fileMap.get(filePath)!;
    const lines = fileContent.split(/\r?\n/);

    // Check 2: Exact line number verification & alignment
    if (item.verbatimSnippet) {
      const cleanSnippet = item.verbatimSnippet.trim();
      const snippetLines = cleanSnippet.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const firstLine = snippetLines[0];

      if (firstLine) {
        const foundIndex = lines.findIndex((l) => l.trim().includes(firstLine));
        if (foundIndex !== -1) {
          const actualStart = foundIndex + 1;
          const actualEnd = Math.min(lines.length, actualStart + snippetLines.length - 1);

          item.location = {
            filePath,
            lineStart: actualStart,
            lineEnd: actualEnd,
          };

          // Re-extract accurate verbatim snippet from the actual file
          item.verbatimSnippet = lines.slice(foundIndex, actualEnd).join('\n');
        }
      }
    }

    // Check 3: Security & Injection Risk Evidentiary Grounding
    // Rule: Do not classify injection risk as confirmed unless actual user-controlled
    // input AND an unsafe processing path are evidenced in the source code.
    const isSecurityClaim =
      item.category === 'security' ||
      item.category === 'input-validation' ||
      /injection|xss|sqli|vulnerability|malformed|exploit/i.test(
        `${item.title} ${item.description} ${item.whyItMatters || ''}`
      );

    if (isSecurityClaim) {
      const snippet = item.verbatimSnippet || '';

      // Check for user-controlled input sources
      const hasUserInput =
        /req\.(body|params|query|headers|cookies|url|param|get)\b/i.test(snippet) ||
        /request\.(body|params|query|headers)\b/i.test(snippet) ||
        /req\[['"](body|params|query|headers)['"]\]/i.test(snippet);

      // Check for unsafe processing sinks (e.g., eval, command exec, raw SQL/NoSQL query, unescaped HTML)
      const hasUnsafeSink =
        /eval\(|exec\(|execSync\(|spawn\(|\.query\(|\.find\(|\.raw\(|\$where|innerHTML|res\.render\([^,]+,\s*\{[^}]*req\./i.test(
          snippet
        );

      // Check if snippet only returns a static string literal (e.g. res.send('List of APIv1 users.'))
      const isStaticResponse =
        /res\.send\(\s*['"`][^'"`]+['"`]\s*\)/i.test(snippet) && !hasUserInput;

      // If there is NO user-controlled input, or it's a pure static response without an unsafe sink
      if (!hasUserInput || isStaticResponse || !hasUnsafeSink) {
        logger.info(
          `[WeaknessValidator] Demoting hypothetical weakness "${item.title}" at ${filePath} to needs-manual-review: No user-controlled input or unsafe sink evidenced.`
        );

        item.isConfirmed = false;

        // Downgrade severity from critical/high to medium/low if it was a hypothetical injection claim
        if (item.severity === 'critical' || item.severity === 'high') {
          item.severity = 'medium';
        }

        // Adjust title to be an architectural observation rather than a confirmed vulnerability
        if (/injection/i.test(item.title) || /vulnerability/i.test(item.title)) {
          item.title = item.title.replace(/injection risk|vulnerability/gi, 'Schema & Validation Best Practice');
        }

        // Clarify whyItMatters to reflect reality without exaggerating risk
        item.whyItMatters =
          'Static endpoint returns hardcoded data with no direct injection sink in this specific handler. In a production implementation receiving user request bodies or query parameters, request validation middleware (e.g., express-validator, zod) should be added.';
      }
    }

    // Check 4: AI Confidence Rule
    // AI confidence score (e.g., 0.90) CANNOT override lack of concrete code evidence.
    if (!item.isConfirmed && (item.confidence || 0) > 0.7) {
      item.confidence = 0.7;
    }

    return item;
  }
}
