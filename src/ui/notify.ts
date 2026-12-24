import ToastEventBus from 'primevue/toasteventbus';

export interface NotifyOptions {
  message: string;
  timeout?: number;
  color?: string;
}

const severities: Record<string, string> = {
  negative: 'error', warning: 'warn', success: 'success', positive: 'success'
};

export const Notify = {
  create({ message, timeout = 5000, color = 'info' }: NotifyOptions) {
    ToastEventBus.emit('add', {
      severity: severities[color] ?? 'info',
      detail: message,
      life: timeout,
      styleClass: `notice notice--${color}`
    });
  }
};
