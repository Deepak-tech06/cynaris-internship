import type {
  CreateOrderPayload,
  DailySalesReport,
  DashboardSummary,
  Kitchen,
  KitchenOrdersResponse,
  KitchenPayload,
  MenuItem,
  MenuItemPayload,
  Order,
  OrderStatus,
  OrderStatusHistoryEntry,
  UpdateOrderPayload,
  User,
} from '../types';

const TOKEN_KEY = 'spicebox_token';
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '');

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('Network error: Unable to reach the server. Please check your connection.');
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && path !== '/login' && unauthorizedHandler) {
      unauthorizedHandler();
      throw new Error('Your session has expired. Please sign in again.');
    }

    if (response.status >= 500) {
      throw new Error('Server error occurred. Please try again in a moment.');
    }

    const firstFieldError =
      data?.errors && typeof data.errors === 'object'
        ? (Object.values(data.errors).flat()[0] as string | undefined)
        : undefined;
    throw new Error(firstFieldError || data?.message || `Request failed (${response.status})`);
  }

  return data as T;
}

export async function login(email: string, password: string): Promise<{ token: string; user: User }> {
  return request<{ token: string; user: User }>('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function getMe(): Promise<{ user: User }> {
  return request<{ user: User }>('/me');
}

export async function logout(): Promise<void> {
  await request('/logout', { method: 'POST' });
}

export async function getKitchens(): Promise<Kitchen[]> {
  const res = await request<{ data: Kitchen[] }>('/kitchens');
  return res.data;
}

export async function getMenuItems(): Promise<MenuItem[]> {
  const res = await request<{ data: MenuItem[] }>('/menu-items');
  return res.data;
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const res = await request<{ data: DashboardSummary }>('/dashboard/summary');
  return res.data;
}

export async function getOrders(filters?: {
  kitchen_id?: string;
  status?: string;
  search?: string;
}): Promise<Order[]> {
  const params = new URLSearchParams();
  if (filters?.kitchen_id) params.set('kitchen_id', filters.kitchen_id);
  if (filters?.status) params.set('status', filters.status);
  if (filters?.search) params.set('search', filters.search);
  const query = params.toString();
  const res = await request<{ data: Order[] }>(`/orders${query ? `?${query}` : ''}`);
  return res.data;
}

export async function getOrder(id: number): Promise<Order> {
  const res = await request<{ data: Order }>(`/orders/${id}`);
  return res.data;
}

export async function createOrder(payload: CreateOrderPayload): Promise<{ message: string; data: Order }> {
  return request<{ message: string; data: Order }>('/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getKitchenOrders(
  kitchenId: number,
  status?: string
): Promise<KitchenOrdersResponse> {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  const query = params.toString();
  return request<KitchenOrdersResponse>(`/kitchens/${kitchenId}/orders${query ? `?${query}` : ''}`);
}

export async function updateOrderStatus(
  orderId: number,
  status: OrderStatus
): Promise<{ message: string; data: Order }> {
  return request<{ message: string; data: Order }>(`/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function getDailySalesReport(params: {
  date?: string;
  kitchen_id?: string;
}): Promise<DailySalesReport> {
  const search = new URLSearchParams();
  if (params.date) search.set('date', params.date);
  if (params.kitchen_id) search.set('kitchen_id', params.kitchen_id);
  const query = search.toString();
  const res = await request<{ data: DailySalesReport }>(
    `/reports/daily-sales${query ? `?${query}` : ''}`
  );
  return res.data;
}

export async function getAdminKitchens(): Promise<Kitchen[]> {
  const res = await request<{ data: Kitchen[] }>('/kitchens?include_inactive=1');
  return res.data;
}

export async function createKitchen(
  payload: KitchenPayload
): Promise<{ message: string; data: Kitchen }> {
  return request<{ message: string; data: Kitchen }>('/kitchens', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateKitchen(
  id: number,
  payload: Partial<KitchenPayload>
): Promise<{ message: string; data: Kitchen }> {
  return request<{ message: string; data: Kitchen }>(`/kitchens/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function getAdminMenuItems(): Promise<MenuItem[]> {
  const res = await request<{ data: MenuItem[] }>('/menu-items?include_unavailable=1');
  return res.data;
}

export async function createMenuItem(
  payload: MenuItemPayload
): Promise<{ message: string; data: MenuItem }> {
  return request<{ message: string; data: MenuItem }>('/menu-items', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateMenuItem(
  id: number,
  payload: Partial<MenuItemPayload>
): Promise<{ message: string; data: MenuItem }> {
  return request<{ message: string; data: MenuItem }>(`/menu-items/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteMenuItem(id: number): Promise<{ message: string }> {
  return request<{ message: string }>(`/menu-items/${id}`, {
    method: 'DELETE',
  });
}

export async function updateOrderDetails(
  id: number,
  payload: UpdateOrderPayload
): Promise<{ message: string; data: Order }> {
  return request<{ message: string; data: Order }>(`/orders/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function cancelOrder(id: number): Promise<{ message: string; data: Order }> {
  return request<{ message: string; data: Order }>(`/orders/${id}/cancel`, {
    method: 'POST',
  });
}

export async function getOrderHistory(id: number): Promise<OrderStatusHistoryEntry[]> {
  const res = await request<{ data: OrderStatusHistoryEntry[] }>(`/orders/${id}/history`);
  return res.data;
}
