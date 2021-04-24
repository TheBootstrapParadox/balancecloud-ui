<template>
  <q-layout>
    <q-page-container>
      <contact-us 
        :no-layout="true"
      />
    </q-page-container>
  </q-layout>
</template>

<script>
export default {
  name: 'PageContactUs',
  components: {
    ContactUs: () => import('src/views/ContactUs')
  }
}
</script>
