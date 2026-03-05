/**
 * Health Monitor
 * Pre-flight, continuous, and post-execution health checks
 */

export type ServiceProvider = 'amp-api' | 'llm' | 'storage' | 'network';

export interface ServiceHealth {
  provider: ServiceProvider;
  isHealthy: boolean;
  responseTime: number;
  lastChecked: Date;
  uptime: number; // percentage
  error?: string;
  retryCount: number;
  maxRetries: number;
}

export interface HealthStatus {
  timestamp: Date;
  allHealthy: boolean;
  services: ServiceHealth[];
  warnings: string[];
  errors: string[];
  canProceed: boolean;
}

export class HealthMonitor {
  private services: Map<ServiceProvider, ServiceHealth> = new Map();
  private history: HealthStatus[] = [];
  private maxHistorySize = 100;
  private checkInterval: NodeJS.Timeout | null = null;
  private isMonitoring = false;

  constructor() {
    this.initializeServices();
  }

  private initializeServices() {
    const providers: ServiceProvider[] = ['amp-api', 'llm', 'storage', 'network'];

    providers.forEach(provider => {
      this.services.set(provider, {
        provider,
        isHealthy: true,
        responseTime: 0,
        lastChecked: new Date(),
        uptime: 100,
        retryCount: 0,
        maxRetries: 3
      });
    });
  }

  async runPreFlightChecks(): Promise<HealthStatus> {
    const status: HealthStatus = {
      timestamp: new Date(),
      allHealthy: true,
      services: [],
      warnings: [],
      errors: [],
      canProceed: true
    };

    for (const [provider, _] of this.services) {
      const health = await this.checkService(provider);
      status.services.push(health);

      if (!health.isHealthy) {
        status.allHealthy = false;
        status.canProceed = false;
        status.errors.push(`${provider} is unhealthy: ${health.error}`);
      } else if (health.responseTime > 5000) {
        status.warnings.push(`${provider} is slow (${health.responseTime}ms)`);
      }
    }

    this.history.push(status);
    if (this.history.length > this.maxHistorySize) {
      this.history.shift();
    }

    return status;
  }

  async checkService(provider: ServiceProvider): Promise<ServiceHealth> {
    const current = this.services.get(provider);
    if (!current) throw new Error(`Unknown provider: ${provider}`);

    const start = Date.now();

    try {
      switch (provider) {
        case 'amp-api':
          await this.checkAmpAPI();
          break;
        case 'llm':
          await this.checkLLM();
          break;
        case 'storage':
          await this.checkStorage();
          break;
        case 'network':
          await this.checkNetwork();
          break;
      }

      const responseTime = Date.now() - start;

      current.isHealthy = true;
      current.responseTime = responseTime;
      current.lastChecked = new Date();
      current.retryCount = 0;
      current.error = undefined;

      return { ...current };
    } catch (error) {
      current.retryCount++;
      current.error = error instanceof Error ? error.message : String(error);
      current.isHealthy = current.retryCount <= current.maxRetries;
      current.lastChecked = new Date();

      return { ...current };
    }
  }

  private async checkAmpAPI(): Promise<void> {
    try {
      const response = await fetch('/api/health', {
        method: 'GET',
        signal: AbortSignal.timeout(5000)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
    } catch (error) {
      throw new Error(`Amp API check failed: ${error}`);
    }
  }

  private async checkLLM(): Promise<void> {
    // Check if LLM provider is available
    // This would be enhanced with actual provider checks
    await new Promise(r => setTimeout(r, 100));
  }

  private async checkStorage(): Promise<void> {
    // Check if storage/temp directory is available
    try {
      // This would check localStorage or actual storage availability
      const test = Math.random().toString();
      localStorage.setItem('health-check', test);
      localStorage.removeItem('health-check');
    } catch (error) {
      throw new Error('Storage unavailable');
    }
  }

  private async checkNetwork(): Promise<void> {
    // Check network connectivity
    try {
      const response = await fetch('https://www.google.com/favicon.ico', {
        mode: 'no-cors',
        signal: AbortSignal.timeout(3000)
      });
      if (!response) throw new Error('Network unreachable');
    } catch (error) {
      throw new Error('Network check failed');
    }
  }

  startContinuousMonitoring(intervalMs: number = 30000) {
    if (this.isMonitoring) return;

    this.isMonitoring = true;
    this.checkInterval = setInterval(() => {
      this.checkAllServices();
    }, intervalMs);
  }

  stopContinuousMonitoring() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
    this.isMonitoring = false;
  }

  private async checkAllServices() {
    for (const provider of Array.from(this.services.keys())) {
      await this.checkService(provider);
    }
  }

  async runPostExecutionCheck(): Promise<HealthStatus> {
    return this.runPreFlightChecks();
  }

  getStatus(): HealthStatus | undefined {
    return this.history[this.history.length - 1];
  }

  getHistory(limit: number = 10): HealthStatus[] {
    return this.history.slice(-limit);
  }

  getServiceStatus(provider: ServiceProvider): ServiceHealth | undefined {
    return this.services.get(provider);
  }

  generateReport(): string {
    const latestStatus = this.getStatus();
    if (!latestStatus) return 'No health checks performed yet';

    let report = `\n╔═══════════════════════════════════════╗\n`;
    report += `║        HEALTH MONITOR REPORT           ║\n`;
    report += `╚═══════════════════════════════════════╝\n\n`;
    report += `Timestamp: ${latestStatus.timestamp.toISOString()}\n`;
    report += `Overall Status: ${latestStatus.allHealthy ? '✅ HEALTHY' : '⚠️  DEGRADED'}\n`;
    report += `Can Proceed: ${latestStatus.canProceed ? '✅ YES' : '❌ NO'}\n\n`;

    report += `Service Status:\n`;
    latestStatus.services.forEach(service => {
      const status = service.isHealthy ? '✅' : '❌';
      report += `  ${status} ${service.provider.padEnd(15)} (${service.responseTime}ms, ${service.uptime.toFixed(1)}% uptime)\n`;
      if (service.error) {
        report += `      Error: ${service.error}\n`;
      }
    });

    if (latestStatus.warnings.length > 0) {
      report += `\nWarnings:\n`;
      latestStatus.warnings.forEach(w => {
        report += `  ⚠️  ${w}\n`;
      });
    }

    if (latestStatus.errors.length > 0) {
      report += `\nErrors:\n`;
      latestStatus.errors.forEach(e => {
        report += `  ❌ ${e}\n`;
      });
    }

    return report;
  }

  reset() {
    this.initializeServices();
    this.history = [];
  }

  destroy() {
    this.stopContinuousMonitoring();
    this.reset();
  }
}

export const createHealthMonitor = () => {
  return new HealthMonitor();
};
