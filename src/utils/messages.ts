import { AxiosError, AxiosResponse } from 'axios';
import { Dialog } from 'src/ui/dialog';
import { Notify } from 'src/ui/notify';

export interface MessageOptions {
  title: string;
  message: string;
  /** Label of the confirm button, such as the action it performs. */
  okLabel?: string;
  cancelLabel?: string;
}

export interface Messages {
  apiError: (error: AxiosError) => void;
  alert: (message: MessageOptions | string) => Promise<void>;
  confirm: (message: MessageOptions | string) => Promise<boolean>;
  prompt: (message: MessageOptions | string) => Promise<string>;
  show: (message: string, type?: string) => void;
  warn: (message: MessageOptions | string) => void;
  error: (error: MessageOptions | string) => void;
}

const apiError = (error: AxiosError) => {
  const timeout = 5000;
  const response: AxiosResponse | undefined = error?.response;
  let message;
  if (!response) {
    message = 'Could not reach the server. Check your connection and try again.';
  } else if (response.status < 400) {
    message = 'For some reason, there is no error';
  } else if (import.meta.env.MODE === 'development') {
    message = response.data?.message;
  } else {
    message = `An error has occurred during the request: ${response.statusText}`;
  }

  Notify.create({ message, timeout, color: 'negative' });
};

const show = (message: string, type: string = 'info') => {
  const timeout = 5000;
  Notify.create({ message, timeout, color: type });
};

const warn = (message: string) => {
  show(message, 'warning');
};

const error = (message: string) => {
  show(message, 'negative');
};

const alert = (message: MessageOptions | string) => {
  let title = 'BalanceCloud';
  if (typeof message === 'object') {
    title = title || message.title;
    // eslint-disable-next-line no-param-reassign
    message = message.message;
  }
  return new Promise((resolve, reject) => {
    Dialog.create({
      title,
      message: <string>message
    })
      .onOk(() => {
        resolve(null);
      })
      .onCancel(() => {
        reject();
      })
      .onDismiss(() => {
        //
      });
  });
};

const confirm = (message: MessageOptions | string) => {
  const options = typeof message === 'string' ? { message } : message;
  return new Promise((resolve) => {
    Dialog.create({
      title: (typeof message === 'object' && message.title) || 'BalanceCloud',
      message: options.message,
      cancel: true,
      persistent: true,
      okLabel: options.okLabel,
      cancelLabel: options.cancelLabel
    })
      .onOk(() => {
        resolve(true);
      })
      .onCancel(() => {
        resolve(false);
      });
  });
};

const prompt = (message: MessageOptions| string) => {
  let title = 'BalanceCloud';
  if (typeof message === 'object') {
    title = title || message.title;
    // eslint-disable-next-line no-param-reassign
    message = message.message;
  }
  return new Promise((resolve) => {
    Dialog.create({
      title,
      message: <string>message,
      cancel: true,
      persistent: true,
      prompt: {
        model: '',
        type: 'password'
      }
    })
      .onOk((data) => {
        resolve(data);
      })
      .onCancel(() => {
        resolve(null);
      });
  });
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const install = function (app: any) {
  const messages = {
    apiError,
    alert,
    confirm,
    prompt,
    show,
    warn,
    error
  };
  // For VueJS 2, we will have to bind $messages
  // eslint-disable-next-line no-param-reassign
  app.config.globalProperties.$messages = messages;
  app.provide('messages', messages);
};

export default install;
