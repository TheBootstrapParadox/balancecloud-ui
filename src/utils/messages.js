import { Dialog, Notify } from 'quasar';

const apiError = ({ data, status, statusText }) => {
  const timeout = 5000;
  let message;
  if (status < 400) {
    message = 'For some reason, there is no error';
  } else if (process.env.NODE_ENV === 'development') {
    message = data.message;
  } else {
    message = `An error has occurred during the request: ${statusText}`;
  }

  Notify.create({ message, timeout, color: 'negative' });
};

const show = (message, type = 'info') => {
  const timeout = 5000;
  Notify.create({ message, timeout, color: type });
};

const warn = (message) => {
  show(message, 'warning');
};

const error = (message) => {
  show(message, 'negative');
};

const alert = (message) => {
  let title = 'BalanceCloud';
  if (typeof message === 'object') {
    title = title || message.title;
    // eslint-disable-next-line no-param-reassign
    message = message.message;
  }
  return new Promise((resolve, reject) => {
    Dialog.create({
      title,
      message
    })
      .onOk(() => {
        resolve();
      })
      .onCancel(() => {
        reject();
      })
      .onDismiss(() => {
      //
      });
  });
};

const confirm = (message) => {
  let title = 'BalanceCloud';
  if (typeof message === 'object') {
    title = title || message.title;
    // eslint-disable-next-line no-param-reassign
    message = message.message;
  }
  return new Promise((resolve) => {
    Dialog.create({
      title,
      message,
      cancel: true,
      persistent: true
    })
      .onOk(() => {
        resolve(true);
      })
      .onCancel(() => {
        resolve(false);
      });
  });
};

const prompt = (message) => {
  let title = 'BalanceCloud';
  if (typeof message === 'object') {
    title = title || message.title;
    // eslint-disable-next-line no-param-reassign
    message = message.message;
  }
  return new Promise((resolve) => {
    Dialog.create({
      title,
      message,
      cancel: true,
      persistent: true,
      prompt: {
        model: '',
        type: 'password'
      }
    })
      .onOk((data) => {
        resolve(data);
      }).onCancel(() => {
        resolve(null);
      });
  });
};

const install = function (app) {
  const messages = {
    apiError,
    alert,
    confirm,
    prompt,
    show,
    warn,
    error
  };
  // eslint-disable-next-line no-param-reassign
  app.config.globalProperties.$messages = messages;
  app.provide('messages', messages);
};

export default install;
