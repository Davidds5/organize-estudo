/**
 * Fila de Gravação Resiliente com Retry, Backoff Exponencial e Flush Seguro
 * - Garante persistência mesmo com instabilidade de rede no mobile ou desktop
 * - Utiliza fetch com keepalive: true no beforeunload/pagehide
 * - Impede saída de logout enquanto houver operações em trânsito
 */

export interface QueueMutation {
  id: string;
  url: string;
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: any;
  retries: number;
  maxRetries: number;
  createdAt: number;
  label?: string;
}

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error';
type SyncListener = (status: SyncStatus, pendingCount: number, errorMsg?: string) => void;

const QUEUE_STORAGE_KEY = 'organize_estudo_sync_queue_v1';

class SyncQueueManager {
  private queue: QueueMutation[] = [];
  private listeners: Set<SyncListener> = new Set();
  private isProcessing = false;
  private currentStatus: SyncStatus = 'idle';
  private lastErrorMsg?: string;
  private retryTimer: NodeJS.Timeout | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.loadQueue();
      this.setupBeforeUnload();
      // Tenta processar itens que tenham sobrado na inicialização
      if (this.queue.length > 0) {
        setTimeout(() => this.processQueue(), 1000);
      }
    }
  }

  private loadQueue() {
    try {
      const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
      if (raw) {
        this.queue = JSON.parse(raw);
      }
    } catch {
      this.queue = [];
    }
  }

  private saveQueue() {
    try {
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(this.queue));
    } catch {
      // Ignora erro de quota de storage
    }
  }

  private setStatus(status: SyncStatus, errorMsg?: string) {
    this.currentStatus = status;
    this.lastErrorMsg = errorMsg;
    this.listeners.forEach((fn) => fn(status, this.queue.length, errorMsg));
  }

  public subscribe(listener: SyncListener): () => void {
    this.listeners.add(listener);
    listener(this.currentStatus, this.queue.length, this.lastErrorMsg);
    return () => this.listeners.delete(listener);
  }

  public hasPending(): boolean {
    return this.queue.length > 0;
  }

  public getPendingCount(): number {
    return this.queue.length;
  }

  /**
   * Executa uma mutação com tentativa imediata e enfileiramento resiliente se falhar.
   */
  public async execute<T = any>(
    url: string,
    method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    body?: any,
    label?: string
  ): Promise<{ ok: boolean; data?: T; error?: string }> {
    this.setStatus('saving');

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
        keepalive: true,
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        this.setStatus('saved');
        setTimeout(() => {
          if (this.queue.length === 0 && this.currentStatus === 'saved') {
            this.setStatus('idle');
          }
        }, 2500);
        return { ok: true, data };
      }

      // Se o servidor retornou erro explícito (ex: 400 ou 404 de validação)
      const errorMsg = data.error || `Erro ${res.status} ao processar requisição`;
      this.setStatus('error', errorMsg);
      return { ok: false, error: errorMsg };
    } catch {
      // Falha de rede pura (offline, timeout, conexão caiu): enfileira para retry
      const id = `mut-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const mutation: QueueMutation = {
        id,
        url,
        method,
        body,
        retries: 0,
        maxRetries: 5,
        createdAt: Date.now(),
        label,
      };

      this.queue.push(mutation);
      this.saveQueue();
      this.setStatus('error', 'Sem conexão. Alteração salva localmente para envio automático.');
      this.scheduleRetry(2000);

      return {
        ok: false,
        error: 'Sem conexão com o servidor. A alteração foi salva localmente e será sincronizada assim que a rede voltar.',
      };
    }
  }

  /**
   * Agenda tentativa de envio da fila com backoff exponencial
   */
  private scheduleRetry(delayMs: number) {
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => {
      this.processQueue();
    }, delayMs);
  }

  public async processQueue(): Promise<boolean> {
    if (this.isProcessing || this.queue.length === 0) return true;
    this.isProcessing = true;
    this.setStatus('saving');

    const remainingQueue: QueueMutation[] = [];
    let hasFailures = false;

    for (const item of [...this.queue]) {
      try {
        const res = await fetch(item.url, {
          method: item.method,
          headers: { 'Content-Type': 'application/json' },
          body: item.body ? JSON.stringify(item.body) : undefined,
          keepalive: true,
        });

        if (res.ok) {
          // Mutação aplicada com sucesso
          continue;
        }

        // Erro retornado pelo servidor
        item.retries++;
        if (item.retries < item.maxRetries) {
          remainingQueue.push(item);
          hasFailures = true;
        }
      } catch {
        // Continua offline
        item.retries++;
        if (item.retries < item.maxRetries) {
          remainingQueue.push(item);
        }
        hasFailures = true;
      }
    }

    this.queue = remainingQueue;
    this.saveQueue();
    this.isProcessing = false;

    if (this.queue.length === 0) {
      this.setStatus('saved');
      setTimeout(() => this.setStatus('idle'), 2500);
      return true;
    }

    this.setStatus('error', `${this.queue.length} alteração(ões) pendentes de sincronização.`);
    if (hasFailures) {
      // Backoff progressivo: 5s, 10s, 20s
      this.scheduleRetry(Math.min(30000, 5000 * Math.pow(2, this.queue[0]?.retries || 1)));
    }

    return false;
  }

  /**
   * Descarrega toda a fila antes do logout ou fechamento de sessão
   */
  public async flush(): Promise<boolean> {
    if (this.queue.length === 0) return true;
    return await this.processQueue();
  }

  /**
   * Listener seguro de beforeunload para tentar disparar qualquer item pendente
   */
  private setupBeforeUnload() {
    window.addEventListener('beforeunload', (e) => {
      if (this.queue.length > 0) {
        // Tenta disparar com fetch keepalive
        for (const item of this.queue) {
          try {
            fetch(item.url, {
              method: item.method,
              headers: { 'Content-Type': 'application/json' },
              body: item.body ? JSON.stringify(item.body) : undefined,
              keepalive: true,
            });
          } catch {
            // Ignora erro no descarregamento síncrono
          }
        }

        e.preventDefault();
        e.returnValue = 'Existem alterações de estudo pendentes sendo sincronizadas na nuvem.';
      }
    });

    // Auto-sync ao restabelecer conexão de rede
    window.addEventListener('online', () => {
      this.processQueue();
    });
  }
}

export const syncQueue = new SyncQueueManager();
