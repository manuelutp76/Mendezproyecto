const API_URL = 'https://rubrika.mx/api/v1'

// Obtener token de autenticación
export async function obtenerToken(correo, licencia) {
  const respuesta = await fetch(`${API_URL}/auth/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      email: correo,
      license_key: licencia
    })
  })

  const datos = await respuesta.json()

  if (!respuesta.ok) {
    throw new Error(datos.error || 'No se pudo obtener el token')
  }

  return datos
}

// Obtener perfil del usuario
export async function obtenerPerfil() {
  return peticionConToken('/me')
}

// Función general para realizar peticiones autenticadas
async function peticionConToken(ruta, opciones = {}) {
  const token = localStorage.getItem('token')

  if (!token) {
    throw new Error('No hay token guardado. Inicia sesión primero.')
  }

  let respuesta

  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      ...opciones,
      headers: {
        ...opciones.headers,
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    })
  } catch {
    throw new Error(
      navigator.onLine
        ? 'No se pudo conectar con la API. Intenta de nuevo.'
        : 'Sin conexión y sin datos guardados para esta consulta.'
    )
  }

  // Token inválido o expirado
  if (respuesta.status === 401) {
    localStorage.removeItem('token')

    const error = new Error(
      'Tu token no es válido o ya expiró. Vuelve a iniciar sesión.'
    )

    error.status = 401
    throw error
  }

  // Peticiones que no devuelven contenido
  if (respuesta.status === 204) {
    return null
  }

  const datos = await respuesta.json()

  if (!respuesta.ok) {
    const error = new Error(
      datos.error || `Error ${respuesta.status}`
    )

    error.detalles = datos.details || {}
    error.status = respuesta.status

    throw error
  }

  return datos
}

// Obtener lista de items
export async function obtenerItems(busqueda = '', pagina = 1) {
  const parametros = new URLSearchParams({
    page: pagina,
    per_page: 5
  })

  if (busqueda) {
    parametros.append('q', busqueda)
  }

  return peticionConToken(`/items?${parametros}`)
}

// Obtener un item específico
export async function obtenerItem(id) {
  return peticionConToken(`/items/${id}`)
}

// Crear un item
export async function crearItem(datos) {
  return peticionConToken('/items', {
    method: 'POST',
    body: JSON.stringify(datos)
  })
}

// Actualizar un item
export async function actualizarItem(id, datos) {
  return peticionConToken(`/items/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(datos)
  })
}

// Eliminar un item
export async function eliminarItem(id) {
  return peticionConToken(`/items/${id}`, {
    method: 'DELETE'
  })
}