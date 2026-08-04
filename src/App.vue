<template>

  <WuyiBabylonjs />
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import WuyiBabylonjs from './components/WuyiBabylonjs.vue';

export default defineComponent({
  name: 'App',
  components: {
    WuyiBabylonjs
  }
});
</script>

<style>
#app {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-align: center;
  color: #ffffffff;
  margin-top: 60px;
}
</style>
