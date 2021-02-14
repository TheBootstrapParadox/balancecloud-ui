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

const install = function (Vue, options) {
  Vue.prototype.$messages = {
    apiError,
    warn
  }
}

export default install
