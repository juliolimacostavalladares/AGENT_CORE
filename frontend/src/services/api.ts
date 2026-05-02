const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

// Get auth token from localStorage
function getAuthToken(): string | null {
  return localStorage.getItem('token')
}

// Create headers with auth token
function getHeaders(): HeadersInit {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  }

  const token = getAuthToken()
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  return headers
}

// Handle API errors
async function handleResponse(response: Response) {
  if (!response.ok) {
    if (response.status === 401) {
      // Unauthorized - clear token and redirect to login
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
      throw new Error('Unauthorized')
    }

    const error = await response.json().catch(() => ({ error: 'Request failed' }))
    throw new Error(error.error || 'Request failed')
  }

  return response.json()
}

// Accounts API
export const accountsApi = {
  getAll: async () => {
    const response = await fetch(`${API_URL}/api/accounts`, {
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  getById: async (id: string) => {
    const response = await fetch(`${API_URL}/api/accounts/${id}`, {
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  create: async (data: any) => {
    const response = await fetch(`${API_URL}/api/accounts`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  update: async (id: string, data: any) => {
    const response = await fetch(`${API_URL}/api/accounts/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  delete: async (id: string) => {
    const response = await fetch(`${API_URL}/api/accounts/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  bulkDelete: async (ids: string[]) => {
    const response = await fetch(`${API_URL}/api/accounts/bulk/delete`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ ids }),
    })
    return handleResponse(response)
  },

  export: async () => {
    const response = await fetch(`${API_URL}/api/accounts/export/json`, {
      headers: getHeaders(),
    })
    return handleResponse(response)
  },
}

// Proxies API
export const proxiesApi = {
  getAll: async () => {
    const response = await fetch(`${API_URL}/api/proxies`, {
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  create: async (data: any) => {
    const response = await fetch(`${API_URL}/api/proxies`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  update: async (id: string, data: any) => {
    const response = await fetch(`${API_URL}/api/proxies/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  test: async (id: string) => {
    const response = await fetch(`${API_URL}/api/proxies/${id}/test`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  delete: async (id: string) => {
    const response = await fetch(`${API_URL}/api/proxies/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleResponse(response)
  },
}

// Scripts API
export const scriptsApi = {
  getAll: async () => {
    const response = await fetch(`${API_URL}/api/scripts`, {
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  getById: async (id: string) => {
    const response = await fetch(`${API_URL}/api/scripts/${id}`, {
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  create: async (data: any) => {
    const response = await fetch(`${API_URL}/api/scripts`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  update: async (id: string, data: any) => {
    const response = await fetch(`${API_URL}/api/scripts/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  delete: async (id: string) => {
    const response = await fetch(`${API_URL}/api/scripts/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  execute: async (id: string) => {
    const response = await fetch(`${API_URL}/api/scripts/${id}/run`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  getLogs: async (id: string) => {
    const response = await fetch(`${API_URL}/api/scripts/${id}/logs`, {
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  // Automation job methods
  createJob: async (data: any) => {
    const response = await fetch(`${API_URL}/api/automation/jobs`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  // Run script with browser via proxy — returns { executionId }
  runWithProxy: async (id: string, options: { proxyUrl?: string; headless?: boolean; timeoutMs?: number }) => {
    const response = await fetch(`${API_URL}/api/scripts/${id}/run-with-proxy`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(options),
    })
    return handleResponse(response)
  },

  // Stop a running execution
  stopRun: async (id: string, executionId: string) => {
    const response = await fetch(`${API_URL}/api/scripts/${id}/run/${executionId}/stop`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  // Open SSE stream for real-time logs
  openRunStream: (scriptId: string, executionId: string): EventSource => {
    const token = getAuthToken()
    // EventSource doesn't support custom headers; pass token as query param
    const url = `${API_URL}/api/scripts/${scriptId}/run-stream/${executionId}?token=${token ?? ''}`
    return new EventSource(url)
  },
}

// Automation API
export const automationApi = {
  getAll: async () => {
    const response = await fetch(`${API_URL}/api/automation/jobs`, {
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  getStats: async () => {
    const response = await fetch(`${API_URL}/api/automation/stats`, {
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  create: async (data: any) => {
    const response = await fetch(`${API_URL}/api/automation/jobs`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  update: async (id: string, data: any) => {
    const response = await fetch(`${API_URL}/api/automation/jobs/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    })
    return handleResponse(response)
  },

  delete: async (id: string) => {
    const response = await fetch(`${API_URL}/api/automation/jobs/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  toggle: async (id: string) => {
    const response = await fetch(`${API_URL}/api/automation/jobs/${id}/toggle`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleResponse(response)
  },
}

// Tor API
export const torApi = {
  getStatus: async () => {
    const response = await fetch(`${API_URL}/api/tor/status`, {
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  getCurrentIp: async () => {
    const response = await fetch(`${API_URL}/api/tor/current-ip`, {
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  newIdentity: async () => {
    const response = await fetch(`${API_URL}/api/tor/new-identity`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleResponse(response)
  },

  connect: async (config: any) => {
    const response = await fetch(`${API_URL}/api/tor/connect`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(config),
    })
    return handleResponse(response)
  },

  disconnect: async () => {
    const response = await fetch(`${API_URL}/api/tor/disconnect`, {
      method: 'POST',
      headers: getHeaders(),
    })
    return handleResponse(response)
  }
}
