<script setup>
import { ref, watch, onMounted } from 'vue'

import LoginForm from './components/LoginForm.vue'
import PerfilUsuario from './components/PerfilUsuario.vue'
import ListaItems from './components/ListaItems.vue'
import DetalleItem from './components/DetalleItem.vue'
import FormularioItem from './components/FormularioItem.vue'
import PendientesSync from './components/PendientesSync.vue'

import { enLinea } from './services/conexion.js'

import {
  pendientes,
  cargarPendientes,
  sincronizarPendientes,
  descartarPendientes
} from './services/sincronizacion.js'

// Estado de sesión
const token = ref(localStorage.getItem('token'))

// Control de vistas
const itemSeleccionado = ref(null)
const mostrarFormulario = ref(false)
const itemEditando = ref(null)

// Actualización de componentes
const recargarPerfil = ref(0)
const recargarLista = ref(0)

// Mensajes
const mensaje = ref('')

// Sincronizar pendientes y actualizar información
async function sincronizar() {
  const resultado = await sincronizarPendientes()

  if (!resultado) return

  if (
    resultado.enviados > 0 ||
    resultado.rechazados > 0
  ) {
    mensaje.value =
      `Sincronización: ${resultado.enviados} enviados, ` +
      `${resultado.rechazados} rechazados.`
  }

  if (resultado.detenido) {
    mensaje.value =
      'Algunos cambios no se pudieron enviar. Se intentará de nuevo.'
  }

  // Actualizar perfil y lista
  recargarPerfil.value++
  recargarLista.value++
}

// Cuando vuelve Internet, sincronizar automáticamente
watch(enLinea, (hayConexion) => {
  if (hayConexion && token.value) {
    sincronizar()
  }
})

// Al abrir la aplicación, recuperar pendientes
onMounted(async () => {
  await cargarPendientes()

  if (
    token.value &&
    enLinea.value &&
    pendientes.value.length > 0
  ) {
    sincronizar()
  }
})

// Inicio de sesión
function alIniciarSesion(nuevoToken) {
  token.value = nuevoToken
}

// Cerrar sesión
async function alCerrarSesion() {
  // Confirmar si existen operaciones pendientes
  if (pendientes.value.length > 0) {
    const seguro = confirm(
      `Tienes ${pendientes.value.length} cambios sin enviar. ` +
      'Si cierras sesión se perderán. ¿Continuar?'
    )

    if (!seguro) return
  }

  // Descartar operaciones pendientes
  await descartarPendientes()

  // Eliminar token
  localStorage.removeItem('token')

  // Eliminar caché de la API
  if ('caches' in window) {
    await caches.delete('api-rubrika')
  }

  // Reiniciar estados
  token.value = null
  itemSeleccionado.value = null
  mensaje.value = ''

  cerrarFormulario()
}

// Mostrar detalles
function verDetalle(id) {
  itemSeleccionado.value = id
}

// Volver a la lista
function volverALista() {
  itemSeleccionado.value = null
}

// Mostrar formulario nuevo
function nuevoItem() {
  itemEditando.value = null
  itemSeleccionado.value = null
  mostrarFormulario.value = true
}

// Mostrar formulario de edición
function editarItem(item) {
  itemEditando.value = item
  itemSeleccionado.value = null
  mostrarFormulario.value = true
}

// Cerrar formulario
function cerrarFormulario() {
  mostrarFormulario.value = false
  itemEditando.value = null
}

// Después de guardar
function alGuardar(texto) {
  cerrarFormulario()

  mensaje.value = texto

  recargarPerfil.value++
  recargarLista.value++
}

// Después de eliminar
function alEliminar() {
  recargarPerfil.value++
}
</script>

<template>
  <p
    v-if="!enLinea"
    class="aviso-offline"
  >
    Sin conexión. Estás viendo los últimos datos guardados.
  </p>

  <p
    v-if="mensaje"
    class="mensaje"
  >
    {{ mensaje }}
  </p>

  <template v-if="token">

    <PerfilUsuario
      :key="recargarPerfil"
      @sesion-cerrada="alCerrarSesion"
    />

    <PendientesSync
      @sincronizar="sincronizar"
    />

    <FormularioItem
      v-if="mostrarFormulario"
      :item="itemEditando"
      @guardado="alGuardar"
      @cancelar="cerrarFormulario"
    />

    <DetalleItem
      v-else-if="itemSeleccionado"
      :id="itemSeleccionado"
      @volver="volverALista"
    />

    <ListaItems
      v-else
      :key="recargarLista"
      @ver-detalle="verDetalle"
      @nuevo="nuevoItem"
      @editar="editarItem"
      @eliminado="alEliminar"
    />

  </template>

  <LoginForm
    v-else
    @sesion-iniciada="alIniciarSesion"
  />
</template>

<style>
.aviso-offline {
  background: #fff3cd;
  color: #664d03;
  padding: 8px 12px;
  border-radius: 6px;
}

.mensaje {
  background: #d1e7dd;
  color: #0f5132;
  padding: 8px 12px;
  border-radius: 6px;
}
</style>