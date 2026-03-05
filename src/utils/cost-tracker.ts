/**
 * Cost Tracker - Real-time budget management
 * Based on SwarmIDE2's cost calculation patterns
 */

export interface CostEntry {
  timestamp: Date;
  phase: string;
  agentId?: string;
  description: string;
  amount: number;
  tokens?: number;
}

export interface CostMetrics {
  totalCost: number;
  perPhase: Map<string, number>;
  perAgent: Map<string, number>;
  perIteration: number[];
  budgetLimit?: number;
  percentUsed: number;
  warning: boolean;
  exceeded: boolean;
  entries: CostEntry[];
}

export interface BudgetAlert {
  level: 'info' | 'warning' | 'critical' | 'exceeded';
  message: string;
  percentUsed: number;
  remaining: number;
  timestamp: Date;
}

export class CostTracker {
  private metrics: CostMetrics = {
    totalCost: 0,
    perPhase: new Map(),
    perAgent: new Map(),
    perIteration: [],
    percentUsed: 0,
    warning: false,
    exceeded: false,
    entries: []
  };

  private budgetLimit: number = 20; // Default $20
  private alerts: BudgetAlert[] = [];
  private thresholds = {
    warning: 0.8,    // 80%
    critical: 0.95,  // 95%
    exceeded: 1.0    // 100%
  };

  constructor(budgetLimit: number = 20) {
    this.budgetLimit = budgetLimit;
  }

  addCost(
    phase: string,
    amount: number,
    agentId?: string,
    description?: string,
    tokens?: number
  ) {
    const entry: CostEntry = {
      timestamp: new Date(),
      phase,
      agentId,
      description: description || `${phase} execution`,
      amount,
      tokens
    };

    this.metrics.entries.push(entry);
    this.metrics.totalCost += amount;

    // Update per-phase
    const phaseTotal = this.metrics.perPhase.get(phase) || 0;
    this.metrics.perPhase.set(phase, phaseTotal + amount);

    // Update per-agent
    if (agentId) {
      const agentTotal = this.metrics.perAgent.get(agentId) || 0;
      this.metrics.perAgent.set(agentId, agentTotal + amount);
    }

    this.updateMetrics();
    this.checkBudgetThresholds();
  }

  startIteration() {
    // Reset iteration cost
    const currentIterationCost = this.metrics.totalCost;
    if (this.metrics.perIteration.length > 0) {
      this.metrics.perIteration[this.metrics.perIteration.length - 1] = currentIterationCost;
    }
    this.metrics.perIteration.push(0);
  }

  endIteration() {
    // Iteration ends, cost is finalized
    if (this.metrics.perIteration.length > 0) {
      const lastIterationStart = this.metrics.perIteration.length > 1
        ? this.metrics.perIteration[this.metrics.perIteration.length - 2]
        : 0;
      this.metrics.perIteration[this.metrics.perIteration.length - 1] =
        this.metrics.totalCost - lastIterationStart;
    }
  }

  private updateMetrics() {
    this.metrics.percentUsed = (this.metrics.totalCost / this.budgetLimit) * 100;
    this.metrics.warning = this.metrics.percentUsed >= this.thresholds.warning * 100;
    this.metrics.exceeded = this.metrics.percentUsed >= this.thresholds.exceeded * 100;
  }

  private checkBudgetThresholds() {
    const percentUsed = this.metrics.percentUsed / 100;
    let level: 'info' | 'warning' | 'critical' | 'exceeded';
    let message: string;

    if (percentUsed >= this.thresholds.exceeded) {
      level = 'exceeded';
      message = `Budget limit ($${this.budgetLimit}) exceeded!`;
    } else if (percentUsed >= this.thresholds.critical) {
      level = 'critical';
      message = `Critical: ${this.metrics.percentUsed.toFixed(1)}% of budget used`;
    } else if (percentUsed >= this.thresholds.warning) {
      level = 'warning';
      message = `Warning: ${this.metrics.percentUsed.toFixed(1)}% of budget used`;
    } else {
      level = 'info';
      message = `${this.metrics.percentUsed.toFixed(1)}% of budget used`;
    }

    const alert: BudgetAlert = {
      level,
      message,
      percentUsed: this.metrics.percentUsed,
      remaining: Math.max(0, this.budgetLimit - this.metrics.totalCost),
      timestamp: new Date()
    };

    this.alerts.push(alert);
  }

  checkBudget(): {
    valid: boolean;
    percentUsed: number;
    warning: boolean;
    critical: boolean;
    remaining: number;
  } {
    return {
      valid: this.metrics.totalCost <= this.budgetLimit,
      percentUsed: this.metrics.percentUsed,
      warning: this.metrics.warning,
      critical: this.metrics.percentUsed >= this.thresholds.critical * 100,
      remaining: Math.max(0, this.budgetLimit - this.metrics.totalCost)
    };
  }

  getMetrics(): CostMetrics {
    return { ...this.metrics };
  }

  getMetricsForPhase(phase: string): { cost: number; tokens?: number } {
    const entries = this.metrics.entries.filter(e => e.phase === phase);
    return {
      cost: entries.reduce((sum, e) => sum + e.amount, 0),
      tokens: entries.reduce((sum, e) => sum + (e.tokens || 0), 0)
    };
  }

  getMetricsForAgent(agentId: string): { cost: number; count: number } {
    const entries = this.metrics.entries.filter(e => e.agentId === agentId);
    return {
      cost: entries.reduce((sum, e) => sum + e.amount, 0),
      count: entries.length
    };
  }

  getPerPhaseBreakdown(): Record<string, number> {
    const breakdown: Record<string, number> = {};
    this.metrics.perPhase.forEach((cost, phase) => {
      breakdown[phase] = cost;
    });
    return breakdown;
  }

  getPerAgentBreakdown(): Record<string, number> {
    const breakdown: Record<string, number> = {};
    this.metrics.perAgent.forEach((cost, agentId) => {
      breakdown[agentId] = cost;
    });
    return breakdown;
  }

  getAlertsAbove(level: 'warning' | 'critical' | 'exceeded'): BudgetAlert[] {
    const levels = { warning: 0, critical: 1, exceeded: 2 };
    const levelIndex = levels[level];
    return this.alerts.filter(a => {
      const aIndex = { warning: 0, critical: 1, exceeded: 2 }[a.level];
      return aIndex >= levelIndex;
    });
  }

  getLatestAlert(): BudgetAlert | undefined {
    return this.alerts[this.alerts.length - 1];
  }

  estimateRemainingIterations(): number {
    if (this.metrics.perIteration.length === 0) return 0;
    const avgCostPerIteration = this.metrics.totalCost / this.metrics.perIteration.length;
    return Math.floor((this.budgetLimit - this.metrics.totalCost) / avgCostPerIteration);
  }

  setBudgetLimit(limit: number) {
    this.budgetLimit = limit;
    this.updateMetrics();
  }

  getCurrentCost(): number {
    return this.metrics.totalCost;
  }

  getTokenCount(): number {
    return this.metrics.entries.reduce((sum, e) => sum + (e.tokens || 0), 0);
  }

  generateReport(): string {
    const budget = this.checkBudget();
    const phaseBreakdown = this.getPerPhaseBreakdown();
    const agentBreakdown = this.getPerAgentBreakdown();

    let report = `\n╔═══════════════════════════════════════╗\n`;
    report += `║        COST TRACKING REPORT            ║\n`;
    report += `╚═══════════════════════════════════════╝\n\n`;
    report += `Total Cost: $${this.metrics.totalCost.toFixed(2)} / $${this.budgetLimit.toFixed(2)}\n`;
    report += `Usage: ${budget.percentUsed.toFixed(1)}%\n`;
    report += `Status: ${budget.valid ? '✅ OK' : '❌ EXCEEDED'}\n`;
    report += `Remaining: $${budget.remaining.toFixed(2)}\n\n`;

    report += `Per Phase Breakdown:\n`;
    Object.entries(phaseBreakdown).forEach(([phase, cost]) => {
      report += `  ${phase.padEnd(15)} $${cost.toFixed(2)}\n`;
    });

    if (Object.keys(agentBreakdown).length > 0) {
      report += `\nPer Agent Breakdown:\n`;
      Object.entries(agentBreakdown).forEach(([agentId, cost]) => {
        report += `  ${agentId.padEnd(15)} $${cost.toFixed(2)}\n`;
      });
    }

    if (this.metrics.perIteration.length > 0) {
      report += `\nIteration Costs:\n`;
      this.metrics.perIteration.forEach((cost, i) => {
        report += `  Iteration ${i + 1}: $${cost.toFixed(2)}\n`;
      });
    }

    report += `\nTotal Tokens Used: ${this.getTokenCount()}\n`;
    report += `Estimated Remaining Iterations: ${this.estimateRemainingIterations()}\n`;

    return report;
  }

  reset() {
    this.metrics = {
      totalCost: 0,
      perPhase: new Map(),
      perAgent: new Map(),
      perIteration: [],
      percentUsed: 0,
      warning: false,
      exceeded: false,
      entries: []
    };
    this.alerts = [];
  }
}

export const createCostTracker = (budgetLimit?: number) => {
  return new CostTracker(budgetLimit);
};
