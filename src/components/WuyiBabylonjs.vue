<template>
  <div>
    <h2>Talk With Me In Taishanese</h2>
    <h2>方言之台山話</h2>
    <h3>*在網址後輸入組別名以讀取播音盒子，如.../?model=grp7</h3>
    <p v-if="status" class="status">{{ status }}</p>
    <canvas></canvas>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { StandardMaterials } from '@/WuyiBabylonjs/StandardMaterials';

export default defineComponent({
  name: 'WuyiBabylonjs',
  data() {
    return {
      status: '' as string,
    };
  },
  methods: {
    getModelNameFromUrl(): string {
      const params = new URLSearchParams(window.location.search);
      const rawModel = params.get('model');

      if (!rawModel) {
        return 'grp1';
      }

      return rawModel.trim().replace(/^['"]|['"]$/g, '');
    },
  },
  mounted() {
    const canvas = document.querySelector('canvas')!;
    const modelName = this.getModelNameFromUrl();

    new StandardMaterials(canvas, modelName, (message: string) => {
      this.status = message;
    });
  },
});
</script>

<!-- Add "scoped" attribute to limit CSS to this component only -->
<style scoped>
canvas {
  width: 80%;
  height: 80%;
}

.status {
  margin-bottom: 12px;
  color: #d9f2ff;
}
</style>
