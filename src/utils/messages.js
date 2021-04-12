import $ons from 'vue-onsenui'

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

  $ons.notification.toast({message,timeout})
}

const warn = (message) => {
  const timeout = 5000
  $ons.notification.toast({message, timeout})
}

const show = (message) => {
  const timeout = 5000
  $ons.notification.toast({message, timeout})
}

const alert = (message) => {
  return new Promise((resolve,reject) => {
    $ons.notification.alert(message)
    .then(() => {
      resolve()
    })
  })
}

const install = function (Vue, options) {
  Vue.prototype.$messages = {
    apiError,
    alert,
    show,
    warn
  }
}

export default install
