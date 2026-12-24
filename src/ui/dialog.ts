import { reactive } from 'vue';

export interface DialogOptions {
  title?: string;
  message?: string;
  /** The message is trusted markup written in this app, never user or server data. */
  html?: boolean;
  cancel?: boolean;
  /** Escape and a click outside do not close it. */
  persistent?: boolean;
  prompt?: { model: string; type?: string };
  okLabel?: string;
  cancelLabel?: string;
}

type Handler = (data?: string) => void;

export interface DialogEntry {
  id: number;
  options: DialogOptions;
  model: string;
  handlers: { ok: Handler[]; cancel: Handler[]; dismiss: Handler[] };
}

export interface DialogChain {
  onOk: (fn: Handler) => DialogChain;
  onCancel: (fn: Handler) => DialogChain;
  onDismiss: (fn: Handler) => DialogChain;
}

export const dialogs = reactive<DialogEntry[]>([]);
let nextId = 0;

export function closeDialog(id: number, ok: boolean) {
  const index = dialogs.findIndex((d) => d.id === id);
  if (index < 0) return;
  const [entry] = dialogs.splice(index, 1);
  if (ok) entry.handlers.ok.forEach((fn) => fn(entry.options.prompt ? entry.model : undefined));
  else entry.handlers.cancel.forEach((fn) => fn());
  entry.handlers.dismiss.forEach((fn) => fn());
}

/** Close every open dialog as cancelled. */
export function dismissDialogs() {
  dialogs.map((d) => d.id).forEach((id) => closeDialog(id, false));
}

export const Dialog = {
  create(options: DialogOptions): DialogChain {
    const handlers: DialogEntry['handlers'] = { ok: [], cancel: [], dismiss: [] };
    nextId += 1;
    dialogs.push({
      id: nextId, options, model: options.prompt?.model ?? '', handlers
    });
    const chain: DialogChain = {
      onOk(fn) { handlers.ok.push(fn); return chain; },
      onCancel(fn) { handlers.cancel.push(fn); return chain; },
      onDismiss(fn) { handlers.dismiss.push(fn); return chain; }
    };
    return chain;
  }
};
