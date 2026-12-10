import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { ElMessage } from 'element-plus'

const TOKEN_KEY = 'matrix-admin-token'

interface ApiErrorData {
  detail?: string
}

/**
 * 网络层：统一封装请求实例、令牌管理、响应拦截与错误提示。
 * 业务模块只通过这里的 network 发送请求，不直接使用 axios。
 */
class NetWork {
  private readonly http: AxiosInstance
  private token = ''

  constructor(baseURL = '/api', timeout = 30000) {
    this.token = sessionStorage.getItem(TOKEN_KEY) || ''
    this.http = axios.create({ baseURL, timeout })

    this.http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      if (this.token) {
        config.headers.Authorization = `Bearer ${this.token}`
      }
      return config
    })

    this.http.interceptors.response.use(
      (response: AxiosResponse) => response.data,
      (error: AxiosError<ApiErrorData>) => {
        const status = error.response?.status
        if (status === 401) {
          // 令牌无效/过期时清除，并通知页面弹出登录框
          this.clearToken()
          window.dispatchEvent(new CustomEvent('admin-auth-required'))
        }
        const detail = error.response?.data?.detail
        const message =
          typeof detail === 'string' && detail
            ? detail
            : status === 401
              ? '登录已失效，请重新登录'
              : '请求失败，请稍后重试'
        ElMessage.error(message)
        return Promise.reject(error)
      },
    )
  }

  /** 保存管理员令牌（sessionStorage，关闭标签页后失效） */
  setToken(token: string): void {
    this.token = token
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token)
    } else {
      sessionStorage.removeItem(TOKEN_KEY)
    }
  }

  getToken(): string {
    return this.token
  }

  clearToken(): void {
    this.setToken('')
  }

  get<T = unknown>(url: string, params?: Record<string, unknown>): Promise<T> {
    return this.http.get(url, { params }) as unknown as Promise<T>
  }

  post<T = unknown>(url: string, data?: unknown): Promise<T> {
    return this.http.post(url, data) as unknown as Promise<T>
  }

  put<T = unknown>(url: string, data?: unknown): Promise<T> {
    return this.http.put(url, data) as unknown as Promise<T>
  }

  delete<T = unknown>(url: string): Promise<T> {
    return this.http.delete(url) as unknown as Promise<T>
  }

  /** 生成可直接用于 a[href] / img[src] 的资源地址，并自动附上令牌 */
  resource(path: string, token?: string): string {
    const full = `/api${path.startsWith('/') ? path : `/${path}`}`
    const authToken = token ?? this.token
    return authToken ? `${full}?token=${encodeURIComponent(authToken)}` : full
  }
}

export const network = new NetWork()
export default network
