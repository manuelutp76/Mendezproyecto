import { ref } from 'vue'

import {
  agregarPendiente,
  obtenerPendientes,
  borrarPendiente,
  borrarTodosLosPendientes
} from './db.js'

import {
  crearItem,
  actualizarItem,
  eliminarItem
} from './api.js'

// Lista compartida de operaciones pendientes
export const pendientes = ref([])

// Estado de sincronización
export const sincronizando = ref(false)

// Cargar pendientes desde IndexedDB
export async function cargarPendientes() {
  pendientes.value = await obtenerPendientes()
}

// Guardar un cambio realizado sin conexión
export async function guardarPendiente(tipo, idItem, datos = null) {
  await agregarPendiente({
    tipo,
    idItem,
    datos,
    fecha: new Date().toISOString()
  })

  await cargarPendientes()
}

// Sincronizar operaciones con la API
export async function sincronizarPendientes() {
  if (sincronizando.value || !navigator.onLine) {
    return null
  }

  sincronizando.value = true

  const resultado = {
    enviados: 0,
    rechazados: 0,
    detenido: false
  }

  try {
    const lista = await obtenerPendientes()

    // Procesar las operaciones en el orden guardado
    for (const op of lista) {
      try {
        if (op.tipo === 'crear') {
          await crearItem(op.datos)

        } else if (op.tipo === 'editar') {
          await actualizarItem(op.idItem, op.datos)

        } else if (op.tipo === 'eliminar') {
          await eliminarItem(op.idItem)
        }

        // Si se envió correctamente, eliminar el pendiente
        await borrarPendiente(op.idLocal)

        resultado.enviados++

      } catch (e) {

        // Errores de red, token o servidor:
        // conservar el pendiente e intentar después
        if (
          !e.status ||
          e.status === 401 ||
          e.status === 429 ||
          e.status >= 500
        ) {
          resultado.detenido = true
          break
        }

        // Errores 400, 404 y 422:
        // eliminar el pendiente rechazado
        await borrarPendiente(op.idLocal)

        resultado.rechazados++
      }
    }

  } finally {
    // Actualizar la lista de pendientes
    await cargarPendientes()

    sincronizando.value = false
  }

  return resultado
}

// Descartar todos los pendientes al cerrar sesión
export async function descartarPendientes() {
  await borrarTodosLosPendientes()
  await cargarPendientes()
}