<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { CheckCircle2, CreditCard, Landmark, Lock, X } from 'lucide-vue-next';
import { useForm } from 'vee-validate';
import { toast } from 'vue-sonner';
import type { TransaccionPago } from '@/interfaces/pago.interface';
import type { ReservaItem } from '@/interfaces/reserva.interface';
import { useProcesarPagoMutation } from '@/queries/usePagosQuery';
import { pagoPasarelaSchema } from '@/schemas/pago.schema';
import { extraerErrorApi } from '@/services/http/apiClient';
import { formatearMoneda } from '@/utils/formato';

const props = defineProps<{
  abierto: boolean;
  reserva: ReservaItem | null;
}>();

const emit = defineEmits<{
  cerrar: [];
  pagado: [comprobante: TransaccionPago];
}>();

const dialogRef = ref<HTMLDialogElement | null>(null);
const comprobanteAprobado = ref<TransaccionPago | null>(null);
const forzarFalloDemo = ref(false);

const pagoMutation = useProcesarPagoMutation();

const { errors, handleSubmit, defineField, setValues, resetForm } = useForm({
  validationSchema: toTypedSchema(pagoPasarelaSchema),
  initialValues: {
    metodo: 'tarjeta' as 'tarjeta' | 'transferencia',
    titular: '',
    numeroTarjeta: '',
    vencimiento: '',
    cvv: '',
    numeroReferenciaBanco: '',
  },
});

const [metodo] = defineField('metodo');
const [titular, titularAttrs] = defineField('titular');
const [numeroTarjeta, numeroTarjetaAttrs] = defineField('numeroTarjeta');
const [vencimiento, vencimientoAttrs] = defineField('vencimiento');
const [cvv, cvvAttrs] = defineField('cvv');
const [numeroReferenciaBanco, referenciaAttrs] = defineField('numeroReferenciaBanco');

watch(
  () => props.abierto,
  async (abierto) => {
    const dialog = dialogRef.value;
    if (!dialog) return;

    if (abierto && props.reserva) {
      comprobanteAprobado.value = null;
      forzarFalloDemo.value = false;
      resetForm({
        values: {
          metodo: 'tarjeta',
          titular: props.reserva.nombreCliente.toUpperCase(),
          numeroTarjeta: '',
          vencimiento: '',
          cvv: '',
          numeroReferenciaBanco: '',
        },
      });
      if (!dialog.open) {
        dialog.showModal();
      }
      await nextTick();
    } else if (dialog.open) {
      dialog.close();
    }
  },
);

const formatearInputTarjeta = (event: Event): void => {
  const input = event.target as HTMLInputElement;
  const soloDigitos = input.value.replace(/\D/g, '').slice(0, 16);
  const grupos = soloDigitos.match(/.{1,4}/g) ?? [];
  numeroTarjeta.value = grupos.join(' ');
};

const formatearInputVencimiento = (event: Event): void => {
  const input = event.target as HTMLInputElement;
  const digitos = input.value.replace(/\D/g, '').slice(0, 4);
  if (digitos.length >= 3) {
    vencimiento.value = `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
  } else {
    vencimiento.value = digitos;
  }
};

const tarjetaPrevia = computed(() => {
  const limpio = (numeroTarjeta.value ?? '').replace(/\D/g, '');
  if (!limpio) return '•••• •••• •••• ••••';
  const rellenado = limpio.padEnd(16, '•');
  return (rellenado.match(/.{1,4}/g) ?? []).join(' ');
});

const rellenarTarjetaAprobada = (): void => {
  forzarFalloDemo.value = false;
  setValues({
    metodo: 'tarjeta',
    titular: (props.reserva?.nombreCliente ?? 'LUIS RAMIREZ').toUpperCase(),
    numeroTarjeta: '4532 8910 3412 4242',
    vencimiento: '09/29',
    cvv: '842',
    numeroReferenciaBanco: '',
  });
};

const rellenarTarjetaDeclinada = (): void => {
  forzarFalloDemo.value = true;
  setValues({
    metodo: 'tarjeta',
    titular: (props.reserva?.nombreCliente ?? 'LUIS RAMIREZ').toUpperCase(),
    numeroTarjeta: '4916 2200 1188 0000',
    vencimiento: '05/28',
    cvv: '119',
    numeroReferenciaBanco: '',
  });
};

const procesarCobro = handleSubmit(
  async (valores) => {
    if (!props.reserva) return;

    try {
      const esTarjeta = valores.metodo === 'tarjeta';
      const comprobante = await pagoMutation.mutateAsync({
        reservaId: props.reserva.id,
        metodo: valores.metodo,
        titular: valores.titular.trim(),
        numeroTarjeta: esTarjeta ? (valores.numeroTarjeta ?? '').replace(/\D/g, '') : undefined,
        vencimiento: esTarjeta ? valores.vencimiento?.trim() : undefined,
        cvv: esTarjeta ? (valores.cvv ?? '').replace(/\D/g, '') : undefined,
        numeroReferenciaBanco: !esTarjeta ? valores.numeroReferenciaBanco?.trim() : undefined,
        simularFallo: forzarFalloDemo.value,
      });

      comprobanteAprobado.value = comprobante;
      toast.success(`¡Pago aprobado (${comprobante.id})!`, {
        description: `Reservación ${props.reserva.id} marcada como Pagada por ${formatearMoneda(comprobante.monto)}.`,
      });
      emit('pagado', comprobante);
    } catch (err) {
      const apiErr = extraerErrorApi(err);
      toast.error('Pago rechazado por la pasarela', {
        description: apiErr.message,
      });
    } finally {
      forzarFalloDemo.value = false;
    }
  },
  () => {
    toast.error('Datos de pago incompletos', {
      description: 'Verifica la información de la tarjeta o comprobante antes de pagar.',
    });
  },
);

const manejarClickFondo = (event: MouseEvent): void => {
  if (event.target === dialogRef.value && !pagoMutation.isPending.value) {
    emit('cerrar');
  }
};
</script>

<template>
  <dialog
    ref="dialogRef"
    class="modal-sistema modal-pasarela"
    aria-labelledby="pasarela-titulo"
    @close="emit('cerrar')"
    @click="manejarClickFondo"
  >
    <div v-if="abierto && reserva" class="modal-cuerpo">
      <div class="modal-encabezado">
        <div class="pasarela-marca">
          <Lock :size="18" aria-hidden="true" />
          <h2 id="pasarela-titulo">Pasarela de Pago Segura · SportZone Pay</h2>
        </div>
        <button
          type="button"
          class="modal-btn-cerrar"
          aria-label="Cerrar pasarela de pago"
          :disabled="pagoMutation.isPending.value"
          @click="emit('cerrar')"
        >
          <X :size="20" aria-hidden="true" />
        </button>
      </div>

      <!-- Vista de Comprobante Aprobado -->
      <div v-if="comprobanteAprobado" class="pasarela-recibo">
        <div class="recibo-icono">
          <CheckCircle2 :size="46" aria-hidden="true" />
        </div>
        <h3>¡Transacción aprobada con éxito!</h3>
        <p class="texto-auxiliar">
          Tu reservación <strong>{{ reserva.id }}</strong> ha cambiado automáticamente al estado
          <strong>Pagada</strong>.
        </p>

        <dl class="recibo-detalles cifra-tabular">
          <div>
            <dt>Comprobante</dt>
            <dd>{{ comprobanteAprobado.id }}</dd>
          </div>
          <div>
            <dt>Autorización</dt>
            <dd>{{ comprobanteAprobado.codigoAutorizacion }}</dd>
          </div>
          <div>
            <dt>Cancha y horario</dt>
            <dd>{{ reserva.canchaNombre }} · {{ reserva.fecha }} ({{ reserva.horarioTexto }})</dd>
          </div>
          <div>
            <dt>Método</dt>
            <dd>
              {{ comprobanteAprobado.metodo === 'tarjeta' ? 'Tarjeta' : 'Transferencia' }} ({{
                comprobanteAprobado.mascaraCuenta
              }})
            </dd>
          </div>
          <div class="recibo-fila-total">
            <dt>Monto pagado</dt>
            <dd>{{ formatearMoneda(comprobanteAprobado.monto) }}</dd>
          </div>
        </dl>

        <button type="button" class="btn-reserva btn-reserva-ancho" @click="emit('cerrar')">
          Finalizar y volver
        </button>
      </div>

      <!-- Formulario de Pasarela -->
      <form v-else class="pasarela-formulario" novalidate @submit.prevent="procesarCobro">
        <div class="pasarela-resumen-reserva">
          <div>
            <span class="pasarela-badge-codigo cifra-tabular">{{ reserva.id }}</span>
            <strong>{{ reserva.canchaNombre }} · {{ reserva.disciplinaNombre }}</strong>
            <p class="texto-auxiliar cifra-tabular">
              {{ reserva.fecha }} · {{ reserva.horarioTexto }} ({{ reserva.cantidadHoras }}
              {{ reserva.cantidadHoras === 1 ? 'hora' : 'horas' }})
            </p>
          </div>
          <div class="pasarela-importe cifra-tabular">
            <span>Total a pagar</span>
            <strong>{{ formatearMoneda(reserva.montoTotal) }}</strong>
          </div>
        </div>

        <div class="ejemplos-barra">
          <span class="ejemplos-texto">Tarjetas de simulación:</span>
          <div class="ejemplos-acciones">
            <button
              type="button"
              class="btn-ejemplo btn-ejemplo-exito"
              @click="rellenarTarjetaAprobada"
            >
              Cargar tarjeta aprobada
            </button>
            <button
              type="button"
              class="btn-ejemplo btn-ejemplo-fallo"
              @click="rellenarTarjetaDeclinada"
            >
              Simular pago rechazado
            </button>
          </div>
        </div>

        <div class="pasarela-metodos" role="radiogroup" aria-label="Método de pago">
          <button
            type="button"
            class="metodo-opcion"
            :class="{ activo: metodo === 'tarjeta' }"
            @click="metodo = 'tarjeta'"
          >
            <CreditCard :size="18" aria-hidden="true" />
            <span>Tarjeta Crédito / Débito</span>
          </button>
          <button
            type="button"
            class="metodo-opcion"
            :class="{ activo: metodo === 'transferencia' }"
            @click="metodo = 'transferencia'"
          >
            <Landmark :size="18" aria-hidden="true" />
            <span>Transferencia Bancaria</span>
          </button>
        </div>

        <div v-if="metodo === 'tarjeta'" class="tarjeta-visual" aria-hidden="true">
          <div class="tarjeta-visual-top">
            <span>SPORTZONE CARD</span>
            <span>VISA / MC</span>
          </div>
          <div class="tarjeta-visual-numero cifra-tabular">{{ tarjetaPrevia }}</div>
          <div class="tarjeta-visual-bottom">
            <span>{{ titular || 'NOMBRE DEL TITULAR' }}</span>
            <span class="cifra-tabular">{{ vencimiento || 'MM/AA' }}</span>
          </div>
        </div>

        <div class="campos-cuadricula">
          <div class="campo-control campo-span-2">
            <label for="pago-titular">
              Nombre del titular <span class="marca-obligatorio">*</span>
            </label>
            <input
              id="pago-titular"
              v-model="titular"
              v-bind="titularAttrs"
              type="text"
              placeholder="Ej. LUIS RAMIREZ"
              :aria-invalid="Boolean(errors.titular) || undefined"
            />
            <span class="campo-error" role="alert">{{ errors.titular }}</span>
          </div>

          <template v-if="metodo === 'tarjeta'">
            <div class="campo-control campo-span-2">
              <label for="pago-numero">
                Número de tarjeta (16 dígitos) <span class="marca-obligatorio">*</span>
              </label>
              <input
                id="pago-numero"
                :value="numeroTarjeta"
                v-bind="numeroTarjetaAttrs"
                type="text"
                inputmode="numeric"
                maxlength="19"
                placeholder="4532 8910 3412 4242"
                :aria-invalid="Boolean(errors.numeroTarjeta) || undefined"
                @input="formatearInputTarjeta"
              />
              <span class="campo-error" role="alert">{{ errors.numeroTarjeta }}</span>
            </div>

            <div class="campo-control">
              <label for="pago-exp">
                Vencimiento (MM/AA) <span class="marca-obligatorio">*</span>
              </label>
              <input
                id="pago-exp"
                :value="vencimiento"
                v-bind="vencimientoAttrs"
                type="text"
                inputmode="numeric"
                maxlength="5"
                placeholder="09/29"
                :aria-invalid="Boolean(errors.vencimiento) || undefined"
                @input="formatearInputVencimiento"
              />
              <span class="campo-error" role="alert">{{ errors.vencimiento }}</span>
            </div>

            <div class="campo-control">
              <label for="pago-cvv">
                Código CVV <span class="marca-obligatorio">*</span>
              </label>
              <input
                id="pago-cvv"
                v-model="cvv"
                v-bind="cvvAttrs"
                type="password"
                inputmode="numeric"
                maxlength="4"
                placeholder="•••"
                :aria-invalid="Boolean(errors.cvv) || undefined"
              />
              <span class="campo-error" role="alert">{{ errors.cvv }}</span>
            </div>
          </template>

          <div v-else class="campo-control campo-span-2">
            <label for="pago-referencia">
              Número de comprobante bancario <span class="marca-obligatorio">*</span>
            </label>
            <input
              id="pago-referencia"
              v-model="numeroReferenciaBanco"
              v-bind="referenciaAttrs"
              type="text"
              placeholder="Ej. BHD-984512"
              :aria-invalid="Boolean(errors.numeroReferenciaBanco) || undefined"
            />
            <span class="campo-ayuda">
              Cuenta simulada SportZone: Banco Popular / BHD · Cta. 790-124589-2.
            </span>
            <span class="campo-error" role="alert">{{ errors.numeroReferenciaBanco }}</span>
          </div>
        </div>

        <div class="modal-acciones">
          <button
            type="button"
            class="btn-secundario"
            :disabled="pagoMutation.isPending.value"
            @click="emit('cerrar')"
          >
            Cancelar
          </button>
          <button
            type="submit"
            class="btn-reserva"
            :disabled="pagoMutation.isPending.value"
          >
            {{
              pagoMutation.isPending.value
                ? 'Procesando pago...'
                : `Pagar ${formatearMoneda(reserva.montoTotal)}`
            }}
          </button>
        </div>
      </form>
    </div>
  </dialog>
</template>
