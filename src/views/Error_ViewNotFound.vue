<template>
  <div
    class="
      fullscreen
      bg-primary
      text-white text-center
      q-pa-md
      flex flex-center
    "
  >
    <transition
      appear
      enter-active-class="animated bounceIn"
      leave-active-class="animated bounceOut"
    >
      <div>
        <div class="text-h2 font-weight-bold">Error</div>

        <div class="text-subtitle" style="opacity: 0.75">View Not Found</div>
        <div class="text-subtitle2" style="opacity: 0.4">
          Oops. How did you even get here?
        </div>

        <q-btn
          class="q-mt-xl"
          color="white"
          text-color="primary"
          unelevated
          to="/"
          label="Reload"
          no-caps
        />
      </div>
    </transition>
  </div>
</template>

<script>
export default {
  name: 'ErrorViewNotFound',
};
</script>
