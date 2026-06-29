// composables/useApi.ts

export interface ApiResponse<T> {
  success: boolean
  error: { statusCode: number; message: string; details?: { field: string; message: string; type: string }[] } | null
  data: T | null
}

let refreshPromise: Promise<string> | null = null

export const useApi = () => {
  const config = useRuntimeConfig()
  const router = useRouter()
  const baseURL = config.public.apiBaseUrl as string

  const getToken = (): string | null =>
    import.meta.client ? localStorage.getItem('access_token') : null

  const getRefreshToken = (): string | null =>
    import.meta.client ? localStorage.getItem('refresh_token') : null

  const clearTokens = () => {
    if (!import.meta.client) return
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
  }

  const saveTokens = (access: string, refresh: string) => {
    if (!import.meta.client) return
    localStorage.setItem('access_token', access)
    localStorage.setItem('refresh_token', refresh)
  }

  const doRefresh = async (): Promise<string> => {
    const refreshToken = getRefreshToken()
    if (!refreshToken) throw new Error('No refresh token')

    const res = await $fetch<ApiResponse<{ access_token: string; refresh_token: string; user_id: string }>>(
      `${baseURL}/auth/refresh`,
      { method: 'POST', body: { refresh_token: refreshToken } }
    )

    if (!res.success || !res.data) throw new Error('Refresh failed')
    saveTokens(res.data.access_token, res.data.refresh_token)
    return res.data.access_token
  }

  const refreshTokens = (): Promise<string> => {
    if (!refreshPromise) {
      refreshPromise = doRefresh().finally(() => { refreshPromise = null })
    }
    return refreshPromise
  }

  const request = async <T>(
    path: string,
    options: Parameters<typeof $fetch>[1] = {}
  ): Promise<ApiResponse<T>> => {
    const token = getToken()
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string> || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }

    try {
      return await $fetch<ApiResponse<T>>(path, { ...options, baseURL, headers })
    } catch (err: unknown) {
      const fetchErr = err as { status?: number; response?: { status?: number } }
      const status = fetchErr.status ?? fetchErr.response?.status

      if (status === 401) {
        try {
          const newToken = await refreshTokens()
          return await $fetch<ApiResponse<T>>(path, {
            ...options,
            baseURL,
            headers: { ...headers, Authorization: `Bearer ${newToken}` },
          })
        } catch {
          clearTokens()
          await router.push('/login')
          throw err
        }
      }
      throw err
    }
  }

  return { request, saveTokens, clearTokens, getToken, getRefreshToken }
}

export const extractApiError = (err: unknown): string => {
  const e = err as { data?: { error?: { message?: string } }; message?: string }
  return e?.data?.error?.message ?? e?.message ?? '操作失敗，請稍後再試'
}
