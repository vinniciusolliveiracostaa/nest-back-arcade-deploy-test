import { Injectable, Logger } from "@nestjs/common";

export enum CircuitState {
  CLOSED = "closed",
  OPEN = "open",
  HALF_OPEN = "half-open",
}

export interface CircuitBreakerConfig {
  failureThreshold: number;
  successThreshold: number;
  timeout: number;
  resetTimeout: number;
}

export interface CircuitStats {
  state: CircuitState;
  failures: number;
  successes: number;
  nextAttempt?: Date;
  lastFailure?: Date;
  lastSuccess?: Date;
}

@Injectable()
export class CircuitBreakerService {
  private readonly logger = new Logger(CircuitBreakerService.name);
  private readonly circuits = new Map<string, CircuitStats>();
  private readonly configs = new Map<string, CircuitBreakerConfig>();

  registerCircuit(name: string, config: Partial<CircuitBreakerConfig> = {}) {
    const defaultConfig: CircuitBreakerConfig = {
      failureThreshold: 5,
      successThreshold: 3,
      timeout: 60000, // 1 minuto
      resetTimeout: 300000, // 5 minutos
    };

    this.configs.set(name, { ...defaultConfig, ...config });
    this.circuits.set(name, {
      state: CircuitState.CLOSED,
      failures: 0,
      successes: 0,
    });

    this.logger.log(`Circuit breaker '${name}' registered`);
  }

  async execute<T>(
    circuitName: string,
    operation: () => Promise<T>,
    fallback?: () => Promise<T>
  ): Promise<T> {
    const circuit = this.circuits.get(circuitName);
    const config = this.configs.get(circuitName);

    if (!circuit || !config) {
      throw new Error(`Circuit '${circuitName}' not registered`);
    }

    // Verificar estado do circuit
    if (circuit.state === CircuitState.OPEN) {
      if (circuit.nextAttempt && new Date() < circuit.nextAttempt) {
        this.logger.warn(
          `Circuit '${circuitName}' is OPEN, executing fallback`
        );
        if (fallback) {
          return await fallback();
        }
        throw new Error(
          `Circuit '${circuitName}' is OPEN and no fallback provided`
        );
      } else {
        // Transição para HALF_OPEN
        circuit.state = CircuitState.HALF_OPEN;
        this.logger.log(`Circuit '${circuitName}' transitioning to HALF_OPEN`);
      }
    }

    try {
      const result = await Promise.race([
        operation(),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error("Operation timeout")),
            config.timeout
          )
        ),
      ]);

      this.recordSuccess(circuitName);
      return result;
    } catch (error) {
      this.recordFailure(circuitName);

      if (fallback) {
        this.logger.warn(
          `Circuit '${circuitName}' operation failed, executing fallback: ${error.message}`
        );
        return await fallback();
      }

      throw error;
    }
  }

  private recordSuccess(circuitName: string) {
    const circuit = this.circuits.get(circuitName)!;
    const config = this.configs.get(circuitName)!;

    circuit.successes++;
    circuit.lastSuccess = new Date();

    if (circuit.state === CircuitState.HALF_OPEN) {
      if (circuit.successes >= config.successThreshold) {
        circuit.state = CircuitState.CLOSED;
        circuit.failures = 0;
        circuit.successes = 0;
        this.logger.log(
          `Circuit '${circuitName}' CLOSED after ${config.successThreshold} successes`
        );
      }
    } else if (circuit.state === CircuitState.CLOSED) {
      circuit.failures = 0; // Reset failures on success
    }
  }

  private recordFailure(circuitName: string) {
    const circuit = this.circuits.get(circuitName)!;
    const config = this.configs.get(circuitName)!;

    circuit.failures++;
    circuit.lastFailure = new Date();

    if (
      circuit.state === CircuitState.CLOSED ||
      circuit.state === CircuitState.HALF_OPEN
    ) {
      if (circuit.failures >= config.failureThreshold) {
        circuit.state = CircuitState.OPEN;
        circuit.nextAttempt = new Date(Date.now() + config.resetTimeout);
        circuit.successes = 0;

        this.logger.error(
          `Circuit '${circuitName}' OPENED after ${config.failureThreshold} failures. Next attempt at ${circuit.nextAttempt?.toISOString()}`
        );
      }
    }
  }

  getCircuitState(circuitName: string): CircuitStats | null {
    return this.circuits.get(circuitName) || null;
  }

  getAllCircuits(): Array<{
    name: string;
    stats: CircuitStats;
    config: CircuitBreakerConfig;
  }> {
    const result = [];

    for (const [name, stats] of this.circuits.entries()) {
      const config = this.configs.get(name);
      if (config) {
        result.push({ name, stats, config });
      }
    }

    return result;
  }

  resetCircuit(circuitName: string): void {
    const circuit = this.circuits.get(circuitName);
    if (circuit) {
      circuit.state = CircuitState.CLOSED;
      circuit.failures = 0;
      circuit.successes = 0;
      circuit.nextAttempt = undefined;

      this.logger.log(`Circuit '${circuitName}' manually reset`);
    }
  }
}
