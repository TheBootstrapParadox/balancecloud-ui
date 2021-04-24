import { Dialog, Notify } from 'quasar'

const apiError = ({data, status, statusText}) => {
  const timeout = 5000
  var message
  if (status < 400) {
    message = "For some reason, there is no error"
  } else if (process.env.NODE_ENV == 'development') {
    message = data.message
  } else {
    message = `An error has occurred during the request: ${statusText}`
  }

  Notify.create({ message, timeout, color: 'negative' })
}

const warn = (message) => {
  show(message, 'warning')
}

const error = (message) => {
  show(message, 'negative')
}

const show = (message, type = 'info') => {
  const timeout = 5000
  Notify.create({ message, timeout, color: type })
}

const alert = (message) => {
  return new Promise((resolve,reject) => {
    Dialog.create({
      title: "BalanceCloud",
      message,
    })
    .onOk(() => {
      console.log('OK')
      resolve()
    })
    .onCancel(() => {
      console.log('cancel')
      reject()
    })
    .onDismiss(() => {
      console.log('dismiss')
    })
  })
}

const confirm = (message) => {
  return new Promise((resolve,reject) => {
    Dialog.create({
      title: "BalanceCloud",
      message,
      cancel: true,
      persistent: true
    })
    .onOk(() => {
      console.log('OK')
      resolve(true)
    })
    .onCancel(() => {
      console.log('cancel')
      resolve(false)
    })
    .onDismiss(() => {
      console.log('dismiss')
    })
  })
}

const install = function (Vue, options) {
  Vue.prototype.$messages = {
    apiError,
    alert,
    confirm,
    show,
    warn,
    error
  }
}

export default install
