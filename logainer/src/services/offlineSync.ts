import { Incident } from '../types';

const OFFLINE_QUEUE_KEY = 'logainer_offline_incident_queue';

export class OfflineSyncService {
  static getQueuedIncidents(): Incident[] {
    try {
      const data = localStorage.getItem(OFFLINE_QUEUE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  static queueIncident(incident: Incident): void {
    const queue = this.getQueuedIncidents();
    incident.offline_synced = false;
    queue.push(incident);
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  }

  static clearSynced(ids: string[]): void {
    const queue = this.getQueuedIncidents();
    const remaining = queue.filter(item => !ids.includes(item.id));
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
  }

  static async syncWithServer(onSyncSuccess?: (count: number) => void): Promise<number> {
    const queue = this.getQueuedIncidents();
    if (queue.length === 0) return 0;

    try {
      const response = await fetch('/api/v1/incidents/sync-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(queue)
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          this.clearSynced(result.synced_ids);
          if (onSyncSuccess) onSyncSuccess(result.synced_count);
          return result.synced_count;
        }
      }
    } catch (e) {
      console.warn('[OfflineSync] Server unreachable, incidents remain queued locally in offline storage.');
    }
    return 0;
  }
}
