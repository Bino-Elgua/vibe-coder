/**
 * Event Integration
 * Send build events to external systems (webhooks, message queues, etc.)
 * Based on SwarmIDE2's app integration service
 */

export type BuildEventType =
  | 'build_started'
  | 'iteration_started'
  | 'iteration_completed'
  | 'phase_completed'
  | 'build_completed'
  | 'build_failed'
  | 'cost_update'
  | 'health_check'
  | 'error';

export interface BuildEvent {
  id: string;
  type: BuildEventType;
  buildId: string;
  timestamp: Date;
  phase?: string;
  iteration?: number;
  data: Record<string, any>;
  metadata?: {
    duration?: number;
    cost?: number;
    success?: boolean;
    errorMessage?: string;
  };
}

export interface WebhookConfig {
  url: string;
  enabled: boolean;
  retries?: number;
  timeout?: number;
  headers?: Record<string, string>;
}

export interface MessageQueueConfig {
  type: 'kafka' | 'rabbitmq' | 'redis';
  url: string;
  topic?: string;
  queue?: string;
  enabled: boolean;
}

export class EventIntegration {
  private webhookConfigs: Map<string, WebhookConfig> = new Map();
  private messageQueueConfigs: Map<string, MessageQueueConfig> = new Map();
  private eventHistory: BuildEvent[] = [];
  private maxHistorySize = 50;
  private eventQueue: BuildEvent[] = [];
  private isProcessing = false;

  constructor() {
    // Initialize with default empty configs
  }

  addWebhook(name: string, config: WebhookConfig) {
    this.webhookConfigs.set(name, config);
  }

  addMessageQueue(name: string, config: MessageQueueConfig) {
    this.messageQueueConfigs.set(name, config);
  }

  removeWebhook(name: string) {
    this.webhookConfigs.delete(name);
  }

  removeMessageQueue(name: string) {
    this.messageQueueConfigs.delete(name);
  }

  async sendEvent(event: Omit<BuildEvent, 'id'>): Promise<void> {
    // Add ID and enqueue
    const fullEvent: BuildEvent = {
      ...event,
      id: `evt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    };

    this.eventQueue.push(fullEvent);
    this.processEventQueue();
  }

  private async processEventQueue() {
    if (this.isProcessing || this.eventQueue.length === 0) return;

    this.isProcessing = true;

    while (this.eventQueue.length > 0) {
      const event = this.eventQueue.shift();
      if (event) {
        await this.deliverEvent(event);
        this.addToHistory(event);
      }
    }

    this.isProcessing = false;
  }

  private async deliverEvent(event: BuildEvent): Promise<void> {
    const deliveries: Promise<void>[] = [];

    // Send to all enabled webhooks
    for (const [name, config] of this.webhookConfigs) {
      if (config.enabled) {
        deliveries.push(this.sendToWebhook(name, config, event));
      }
    }

    // Send to all enabled message queues
    for (const [name, config] of this.messageQueueConfigs) {
      if (config.enabled) {
        deliveries.push(this.sendToMessageQueue(name, config, event));
      }
    }

    // Wait for all deliveries
    await Promise.allSettled(deliveries);
  }

  private async sendToWebhook(
    name: string,
    config: WebhookConfig,
    event: BuildEvent
  ): Promise<void> {
    const maxRetries = config.retries || 3;
    const timeout = config.timeout || 5000;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);

        const response = await fetch(config.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...config.headers
          },
          body: JSON.stringify(event),
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        console.log(`✅ Event sent to webhook: ${name}`);
        return;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        if (attempt < maxRetries - 1) {
          // Exponential backoff
          await new Promise(r => setTimeout(r, Math.pow(2, attempt) * 1000));
        }
      }
    }

    console.error(`❌ Failed to send to webhook ${name}:`, lastError?.message);
  }

  private async sendToMessageQueue(
    name: string,
    config: MessageQueueConfig,
    event: BuildEvent
  ): Promise<void> {
    try {
      // This would integrate with actual message queue
      // For now, just log as a placeholder
      console.log(`📨 Event queued for ${config.type}: ${name}`, {
        topic: config.topic,
        queue: config.queue,
        event: event.type
      });
    } catch (error) {
      console.error(`❌ Failed to send to message queue ${name}:`, error);
    }
  }

  private addToHistory(event: BuildEvent) {
    this.eventHistory.push(event);
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory.shift();
    }
  }

  getEventHistory(limit: number = 10): BuildEvent[] {
    return this.eventHistory.slice(-limit);
  }

  getEventsByType(type: BuildEventType): BuildEvent[] {
    return this.eventHistory.filter(e => e.type === type);
  }

  getEventsByBuild(buildId: string): BuildEvent[] {
    return this.eventHistory.filter(e => e.buildId === buildId);
  }

  getWebhooks(): Array<[string, WebhookConfig]> {
    return Array.from(this.webhookConfigs.entries());
  }

  getMessageQueues(): Array<[string, MessageQueueConfig]> {
    return Array.from(this.messageQueueConfigs.entries());
  }

  generateReport(buildId?: string): string {
    const events = buildId
      ? this.getEventsByBuild(buildId)
      : this.eventHistory;

    const eventCounts: Record<BuildEventType, number> = {
      build_started: 0,
      iteration_started: 0,
      iteration_completed: 0,
      phase_completed: 0,
      build_completed: 0,
      build_failed: 0,
      cost_update: 0,
      health_check: 0,
      error: 0
    };

    events.forEach(e => {
      eventCounts[e.type]++;
    });

    let report = `\n╔═══════════════════════════════════════╗\n`;
    report += `║      EVENT INTEGRATION REPORT          ║\n`;
    report += `╚═══════════════════════════════════════╝\n\n`;

    if (buildId) {
      report += `Build ID: ${buildId}\n\n`;
    }

    report += `Total Events: ${events.length}\n\n`;

    report += `Event Breakdown:\n`;
    Object.entries(eventCounts).forEach(([type, count]) => {
      if (count > 0) {
        report += `  ${type}: ${count}\n`;
      }
    });

    report += `\nWebhooks Configured:\n`;
    if (this.webhookConfigs.size === 0) {
      report += `  (none)\n`;
    } else {
      this.webhookConfigs.forEach((config, name) => {
        report += `  ${name}: ${config.url} (${config.enabled ? 'enabled' : 'disabled'})\n`;
      });
    }

    report += `\nMessage Queues Configured:\n`;
    if (this.messageQueueConfigs.size === 0) {
      report += `  (none)\n`;
    } else {
      this.messageQueueConfigs.forEach((config, name) => {
        report += `  ${name}: ${config.type} (${config.enabled ? 'enabled' : 'disabled'})\n`;
      });
    }

    report += `\nRecent Events:\n`;
    events.slice(-5).reverse().forEach(e => {
      report += `  [${e.timestamp.toISOString()}] ${e.type}\n`;
    });

    return report;
  }

  reset() {
    this.eventHistory = [];
    this.eventQueue = [];
  }
}

export const createEventIntegration = () => {
  return new EventIntegration();
};
