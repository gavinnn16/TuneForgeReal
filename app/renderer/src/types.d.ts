import type { TuneForgeBridge } from '../../../shared/types';

declare global {
  interface Window {
    tuneforge: TuneForgeBridge;
    tuneforgeExternal: { open(url: string): Promise<void> };
  }
}
export {};
