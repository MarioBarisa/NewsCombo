<script setup>
import { ref, computed } from 'vue';
import { QrcodeSvg } from 'qrcode.vue';
import { useAuthStore } from '../stores/authStore';
import { API_URL } from '../config.js';

const auth = useAuthStore();
const enabled = computed(() => auth.user?.twoFactorEnabled);
const editing = ref(false);
const busy = ref(false);
const password = ref('');
const code = ref('');
const setup = ref(null);
const codes = ref([]);
const error = ref('');
const status = ref('');
const manual = ref(null);

function clearForm() {
  editing.value = false;
  password.value = '';
  code.value = '';
  setup.value = null;
  error.value = '';
  status.value = '';
  codes.value = [];
}

async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    status.value = 'Kopirano u međuspremnik.';
  } catch {
    manual.value?.select();
    status.value = 'Označi tekst i kopiraj ga ručno.';
  }
}

async function submit() {
  if (busy.value) return;
  busy.value = true;
  error.value = '';
  status.value = '';
  const token = auth.token;
  const action = enabled.value ? 'disable' : setup.value ? 'enable' : 'setup';
  try {
    const response = await fetch(`${API_URL}/api/auth/2fa/${action}`, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: password.value, code: code.value })
    });
    const data = await response.json();
    if (token !== auth.token) return;
    if (!response.ok) {
      error.value = data.error;
      code.value = '';
      return;
    }
    if (action === 'setup') {
      setup.value = data;
      return;
    }
    localStorage.setItem('token', data.token);
    auth.token = data.token;
    auth.user = data.user;
    clearForm();
    codes.value = data.codes || [];
    status.value = enabled.value ? 'Zaštita je uključena. Ostale sesije su odjavljene.' : 'Zaštita je isključena.';
  } catch {
    error.value = 'Provjeri vezu i ponovno otvori profil.';
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section class="card bg-base-100 shadow-xl mt-8">
    <div class="card-body gap-4">
      <div class="flex flex-wrap gap-2 items-center justify-between">
        <h2 class="card-title">Provjera u dva koraka</h2>
        <span class="badge" :class="enabled ? 'badge-success' : 'badge-ghost'">{{ enabled ? 'Uključena' : 'Isključena' }}</span>
      </div>
      <div v-if="codes.length" class="space-y-3">
        <h3 class="font-bold">Kodovi za oporavak</h3>
        <p>Spremi ih na sigurno prije izlaska. Prikazuju se samo jednom i svaki vrijedi za jednu prijavu ili isključivanje zaštite.</p>
        <div class="grid sm:grid-cols-2 gap-2 p-3 rounded-box bg-base-200">
          <code v-for="item in codes" :key="item" class="select-all">{{ item }}</code>
        </div>
        <button class="btn btn-outline btn-sm mr-2" @click="copy(codes.join('\n'))">Kopiraj kodove</button>
        <button class="btn btn-primary btn-sm" @click="clearForm">Spremio/la sam kodove</button>
      </div>
      <form v-else-if="editing" class="grid gap-3" @submit.prevent="submit">
        <label class="grid gap-1">Trenutna lozinka
          <input v-model="password" class="input w-full" type="password" autocomplete="current-password" required :disabled="busy || !!setup">
        </label>
        <template v-if="setup">
          <p>Skeniraj QR kod aplikacijom za autentifikaciju ili unesi ključ ručno. Ključ čuvaj u tajnosti. Postavljanje vrijedi 10 minuta.</p>
          <QrcodeSvg :value="setup.uri" :size="184" :margin="4" class="mx-auto" />
          <label class="grid gap-1">Ručni ključ
            <input ref="manual" readonly :value="setup.secret" class="input font-mono w-full select-all" @focus="$event.target.select()">
          </label>
          <button type="button" class="btn btn-sm btn-outline justify-self-start" @click="copy(setup.secret)">Kopiraj ključ</button>
        </template>
        <label v-if="enabled || setup" class="grid gap-1">{{ enabled ? 'Kod iz aplikacije ili kod za oporavak' : 'Šesteroznamenkasti kod' }}
          <input v-model.trim="code" class="input w-full font-mono" :inputmode="enabled ? 'text' : 'numeric'" autocomplete="one-time-code" maxlength="20" required>
        </label>
        <p v-if="error" role="alert" class="text-error">{{ error }}</p>
        <div class="flex gap-2 flex-wrap">
          <button :disabled="busy" class="btn" :class="enabled ? 'btn-error' : 'btn-primary'">{{ enabled ? 'Isključi zaštitu' : setup ? 'Potvrdi i uključi' : 'Prikaži QR kod' }}</button>
          <button type="button" class="btn btn-ghost" :disabled="busy" @click="clearForm">Odustani</button>
        </div>
      </form>
      <template v-else>
        <p>Pri prijavi uz lozinku unesi privremeni kod iz aplikacije za autentifikaciju.</p>
        <button class="btn btn-outline w-fit" :disabled="!auth.user" @click="editing = true; status = ''">{{ enabled ? 'Isključi provjeru' : 'Postavi provjeru' }}</button>
      </template>
      <p role="status" v-if="status">{{ status }}</p>
    </div>
  </section>
</template>
