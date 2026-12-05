<script setup>
import { ref, onMounted } from 'vue'

import {
  obtenerItems,
  eliminarItem
} from '../services/api.js'

import { enLinea } from '../services/conexion.js'

import {
  guardarPendiente
} from '../services/sincronizacion.js'

// Eventos del componente
const emit = defineEmits([
  'ver-detalle',
  'nuevo',
  'editar',
  'eliminado'
])

// Variables
const items = ref([])
const meta = ref(null)
const busqueda = ref('')
const pagina = ref(1)
const cargando = ref(true)
const error = ref('')

// Obtener items de la API
async function cargarItems() {
  cargando.value = true
  error.value = ''

  try {
    const respuesta = await obtenerItems(
      busqueda.value,
      pagina.value
    )

    items.value = respuesta.data
    meta.value = respuesta.meta

  } catch (e) {
    error.value = e.message

  } finally {
    cargando.value = false
  }
}

// Buscar items
function buscar() {
  pagina.value = 1
  cargarItems()
}

// Limpiar búsqueda
function limpiarBusqueda() {
  busqueda.value = ''
  buscar()
}

// Cambiar de página
function irAPagina(numero) {
  pagina.value = numero
  cargarItems()
}

// Eliminar un item
async function borrar(item) {
  const confirmado = confirm(
    `¿Eliminar "${item.name}"? Esta acción no se puede deshacer.`
  )

  if (!confirmado) return

  // Si no hay conexión, guardar operación pendiente
  if (!enLinea.value) {
    try {
      await guardarPendiente(
        'eliminar',
        item.id,
        { name: item.name }
      )

      // Quitar el item de la lista visualmente
      items.value = items.value.filter(
        (i) => i.id !== item.id
      )

      emit('eliminado')

    } catch (e) {
      error.value = e.message
    }

    return
  }

  // Si hay conexión, eliminar mediante la API
  try {
    await eliminarItem(item.id)

    // Si era el único item de la página,
    // regresar a la página anterior
    if (items.value.length === 1 && pagina.value > 1) {
      pagina.value--
    }

    await cargarItems()

    emit('eliminado')

  } catch (e) {
    error.value = e.message
  }
}

// Cargar items al iniciar el componente
onMounted(cargarItems)
</script>

<template>
  <h2>Mis items</h2>

  <button @click="emit('nuevo')">
    + Nuevo item
  </button>

  <small v-if="!enLinea">
    Sin conexión: tus cambios se guardarán y se enviarán
    cuando vuelva Internet.
  </small>

  <form @submit.prevent="buscar">
    <input
      v-model="busqueda"
      type="search"
      placeholder="Buscar por nombre"
    />

    <button type="submit">
      Buscar
    </button>

    <button
      type="button"
      @click="limpiarBusqueda"
    >
      Limpiar
    </button>
  </form>

  <p v-if="cargando">
    Cargando items...
  </p>

  <p v-else-if="error">
    Error: {{ error }}
  </p>

  <p v-else-if="items.length === 0">
    No hay items para mostrar.
  </p>

  <template v-else>
    <table>
      <thead>
        <tr>
          <th>Nombre</th>
          <th>Precio</th>
          <th>Cantidad</th>
          <th></th>
        </tr>
      </thead>

      <tbody>
        <tr
          v-for="item in items"
          :key="item.id"
        >
          <td>{{ item.name }}</td>

          <td>
            ${{ Number(item.price).toFixed(2) }}
          </td>

          <td>{{ item.quantity }}</td>

          <td>
            <button
              @click="emit('ver-detalle', item.id)"
            >
              Ver detalle
            </button>

            <button
              @click="emit('editar', item)"
            >
              Editar
            </button>

            <button
              @click="borrar(item)"
            >
              Eliminar
            </button>
          </td>
        </tr>
      </tbody>
    </table>

    <p>
      <button
        :disabled="pagina <= 1"
        @click="irAPagina(pagina - 1)"
      >
        Anterior
      </button>

      Página {{ meta.page }} de {{ meta.total_pages }}
      ({{ meta.total }} items)

      <button
        :disabled="pagina >= meta.total_pages"
        @click="irAPagina(pagina + 1)"
      >
        Siguiente
      </button>
    </p>
  </template>
</template>