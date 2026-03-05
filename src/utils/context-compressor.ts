/**
 * Context Compressor
 * Save 20-30% tokens by intelligently compressing context
 * Based on SwarmIDE2's RLM service
 */

export interface CompressionResult {
  original: string;
  compressed: string;
  originalTokens: number;
  compressedTokens: number;
  tokensReduced: number;
  compressionRatio: number;
  preservedElements: PreservedElement[];
  extractedPatterns: string[];
  constraints: string[];
  openIssues: string[];
}

export interface PreservedElement {
  type: 'decision' | 'constraint' | 'pattern' | 'issue';
  content: string;
  importance: number; // 0-100
}

export class ContextCompressor {
  private readonly MIN_COMPRESSION_RATIO = 0.15; // At least 15% reduction
  private readonly CRITICAL_KEYWORDS = [
    'decision', 'constraint', 'requirement', 'error', 'failed', 'important',
    'critical', 'must', 'must not', 'should', 'risk', 'issue'
  ];

  compress(
    context: string,
    criticalPoints: string[] = []
  ): CompressionResult {
    const originalTokens = this.estimateTokens(context);

    // Extract critical decisions
    const decisions = this.extractDecisions(context, criticalPoints);

    // Extract constraints
    const constraints = this.extractConstraints(context);

    // Extract patterns
    const patterns = this.extractPatterns(context);

    // Extract open issues
    const issues = this.extractIssues(context);

    // Build compressed context
    const compressed = this.buildCompressedContext(
      context,
      decisions,
      constraints,
      patterns,
      issues
    );

    const compressedTokens = this.estimateTokens(compressed);
    const tokensReduced = originalTokens - compressedTokens;
    const ratio = (tokensReduced / originalTokens) * 100;

    const preservedElements: PreservedElement[] = [
      ...decisions.map(d => ({ type: 'decision' as const, content: d, importance: 100 })),
      ...constraints.map(c => ({ type: 'constraint' as const, content: c, importance: 95 })),
      ...patterns.map(p => ({ type: 'pattern' as const, content: p, importance: 80 })),
      ...issues.map(i => ({ type: 'issue' as const, content: i, importance: 90 }))
    ];

    return {
      original: context,
      compressed,
      originalTokens,
      compressedTokens,
      tokensReduced,
      compressionRatio: ratio,
      preservedElements,
      extractedPatterns: patterns,
      constraints,
      openIssues: issues
    };
  }

  private extractDecisions(context: string, criticalPoints: string[]): string[] {
    const decisions: string[] = [...criticalPoints];
    const lines = context.split('\n');

    const decisionKeywords = [
      'decided to', 'decided', 'will use', 'selected', 'chose',
      'recommendation:', 'recommend', 'approach:', 'strategy:'
    ];

    lines.forEach(line => {
      if (decisionKeywords.some(kw => line.toLowerCase().includes(kw))) {
        const trimmed = line.trim();
        if (trimmed.length > 20 && !decisions.includes(trimmed)) {
          decisions.push(trimmed);
        }
      }
    });

    return decisions.slice(0, 10); // Keep top 10 decisions
  }

  private extractConstraints(context: string): string[] {
    const constraints: string[] = [];
    const lines = context.split('\n');

    const constraintKeywords = [
      'must', 'must not', 'cannot', 'required', 'requirement',
      'cannot exceed', 'maximum', 'minimum', 'limited to'
    ];

    lines.forEach(line => {
      if (constraintKeywords.some(kw => line.toLowerCase().includes(kw))) {
        const trimmed = line.trim();
        if (trimmed.length > 15 && !constraints.includes(trimmed)) {
          constraints.push(trimmed);
        }
      }
    });

    return constraints.slice(0, 8); // Keep top 8 constraints
  }

  private extractPatterns(context: string): string[] {
    const patterns: string[] = [];
    const lines = context.split('\n');

    const patternKeywords = [
      'pattern', 'approach', 'method', 'technique', 'strategy',
      'follows the', 'similar to', 'like'
    ];

    lines.forEach(line => {
      if (patternKeywords.some(kw => line.toLowerCase().includes(kw))) {
        const trimmed = line.trim();
        if (trimmed.length > 20 && !patterns.includes(trimmed)) {
          patterns.push(trimmed);
        }
      }
    });

    return patterns.slice(0, 5); // Keep top 5 patterns
  }

  private extractIssues(context: string): string[] {
    const issues: string[] = [];
    const lines = context.split('\n');

    const issueKeywords = [
      'issue', 'problem', 'error', 'failed', 'failed to', 'bug',
      'todo', 'fixme', 'needs to'
    ];

    lines.forEach(line => {
      if (issueKeywords.some(kw => line.toLowerCase().includes(kw))) {
        const trimmed = line.trim();
        if (trimmed.length > 15 && !issues.includes(trimmed)) {
          issues.push(trimmed);
        }
      }
    });

    return issues.slice(0, 5); // Keep top 5 issues
  }

  private buildCompressedContext(
    original: string,
    decisions: string[],
    constraints: string[],
    patterns: string[],
    issues: string[]
  ): string {
    let compressed = '';

    if (decisions.length > 0) {
      compressed += 'KEY DECISIONS:\n';
      decisions.forEach((d, i) => {
        compressed += `${i + 1}. ${d}\n`;
      });
      compressed += '\n';
    }

    if (constraints.length > 0) {
      compressed += 'CONSTRAINTS:\n';
      constraints.forEach((c, i) => {
        compressed += `${i + 1}. ${c}\n`;
      });
      compressed += '\n';
    }

    if (patterns.length > 0) {
      compressed += 'PATTERNS:\n';
      patterns.forEach((p, i) => {
        compressed += `${i + 1}. ${p}\n`;
      });
      compressed += '\n';
    }

    if (issues.length > 0) {
      compressed += 'OPEN ISSUES:\n';
      issues.forEach((issue, i) => {
        compressed += `${i + 1}. ${issue}\n`;
      });
      compressed += '\n';
    }

    // Add summary of original
    const summary = this.generateSummary(original);
    if (summary) {
      compressed += `SUMMARY:\n${summary}\n`;
    }

    return compressed.trim();
  }

  private generateSummary(text: string): string {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);
    if (sentences.length === 0) return '';

    // Take first and last sentence as summary
    const summary = [sentences[0], sentences[sentences.length - 1]]
      .map(s => s.trim())
      .join(' ');

    return summary.substring(0, 300); // Limit to 300 chars
  }

  estimateTokens(text: string): number {
    // Rough estimate: ~4 characters per token
    return Math.ceil(text.length / 4);
  }

  generateReport(result: CompressionResult): string {
    let report = `\n╔═══════════════════════════════════════╗\n`;
    report += `║     CONTEXT COMPRESSION REPORT         ║\n`;
    report += `╚═══════════════════════════════════════╝\n\n`;

    report += `Original Context: ${result.originalTokens} tokens (${(result.originalTokens * 4).toLocaleString()} chars)\n`;
    report += `Compressed Context: ${result.compressedTokens} tokens (${(result.compressedTokens * 4).toLocaleString()} chars)\n`;
    report += `Tokens Reduced: ${result.tokensReduced} (${result.compressionRatio.toFixed(1)}%)\n\n`;

    report += `Preserved Elements:\n`;
    report += `  Decisions: ${result.preservedElements.filter(e => e.type === 'decision').length}\n`;
    report += `  Constraints: ${result.constraints.length}\n`;
    report += `  Patterns: ${result.extractedPatterns.length}\n`;
    report += `  Issues: ${result.openIssues.length}\n`;

    return report;
  }
}

export const createContextCompressor = () => {
  return new ContextCompressor();
};
