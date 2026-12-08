import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from '@/App.vue';
import router from '@/router';
import { SafeMotionPlugin } from '@/utils/animaciones';
import '@/assets/styles/main.css';

const app = createApp(App);

app.use(createPinia());
app.use(router);
app.use(SafeMotionPlugin);

app.mount('#app');
