<script setup>
import { ref } from 'vue'

import {
  crearItem,
  actualizarItem
} from '../services/api.js'

import { enLinea } from '../services/conexion.js'

import {
  guardarPendiente
} from '../services/sincronizacion.js'

// Recibir el item cuando se está editando
const props = defineProps({
  item: {
    type: Object,
    default: null
  }
})

// Eventos del componente
const emit = defineEmits(['guardado', 'cancelar'])

// Determinar si se está creando o editando
const editando = props.item !== null

// Campos del formulario
const nombre = ref(
  editando ? props.item.name : ''
)

const descripcion = ref(
  editando ? (props.item.description || '') : ''
)

const precio = ref(
  editando ? Number(props.item.price) : 0
)

const cantidad = ref(
  editando ? props.item.quantity : 0
)

// Estados
const guardando = ref(false)
const error = ref('')
const errores = ref({})

// Guardar formulario
async function guardar() {
  error.value = ''
  errores.value = {}

  // Validación local del nombre
  if (!nombre.value.trim()) {
    errores.value = {
      name: ['El nombre es obligatorio']
    }
    return
  }

  guardando.value = true

  // Crear un objeto nuevo con los datos del formulario
  const datos = {
    name: nombre.value,
    description: descripcion.value || null,
    price: precio.value,
    quantity: cantidad.value
  }

  try {
    // Si no hay conexión, guardar en IndexedDB
    if (!enLinea.value) {
      await guardarPendiente(
        editando ? 'editar' : 'crear',
        editando ? props.item.id : null,
        datos
      )

      emit(
        'guardado',
        'Guardado sin conexión. Se enviará cuando vuelva Internet.'
      )

      return
    }

    // Si hay conexión, utilizar la API normalmente
    if (editando) {
      await actualizarItem(props.item.id, datos)
    } else {
      await crearItem(datos)
    }

    emit(
      'guardado',
      editando ? 'Item actualizado.' : 'Item creado.'
    )

  } catch (e) {
    error.value = e.message
    errores.value = e.detalles || {}

  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <h2>{{ editando ? 'Editar item' : 'Nuevo item' }}</h2>

  <form @submit.prevent="guardar">

    <label>Nombre</label>
    <input v-model="nombre" type="text" />

    <small v-if="errores.name">
      {{ errores.name.join(', ') }}
    </small>

    <label>Descripción (opcional)</label>
    <textarea v-model="descripcion" rows="3"></textarea>

    <small v-if="errores.description">
      {{ errores.description.join(', ') }}
    </small>

    <label>Precio</label>
    <input
      v-model.number="precio"
      type="number"
      step="0.01"
    />

    <small v-if="errores.price">
      {{ errores.price.join(', ') }}
    </small>

    <label>Cantidad</label>
    <input
      v-model.number="cantidad"
      type="number"
      step="1"
    />

    <small v-if="errores.quantity">
      {{ errores.quantity.join(', ') }}
    </small>

    <button type="submit" :disabled="guardando">
      {{ guardando ? 'Guardando...' : 'Guardar' }}
    </button>

    <button
      type="button"
      @click="emit('cancelar')"
    >
      Cancelar
    </button>

  </form>

  <p v-if="error">
    Error: {{ error }}
  </p>
</template>