export type OrderSource = 'Walk-in' | 'Phone' | 'Online' | 'Other';

export type OrderStatus = 'New' | 'Preparing' | 'Ready' | 'Completed' | 'Cancelled';

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'kitchen_staff';
  kitchen_id: number | null;
}

export interface Kitchen {
  id: number;
  name: string;
  location: string;
  is_active: boolean;
  orders_today_count?: number;
  pending_orders_count?: number;
  preparing_orders_count?: number;
  ready_orders_count?: number;
}

export interface MenuItem {
  id: number;
  name: string;
  description: string | null;
  price: string;
  is_available: boolean;
}

export interface OrderItem {
  id: number;
  order_id: number;
  menu_item_id: number;
  item_name: string;
  quantity: number;
  unit_price: string;
  subtotal: string;
  created_at: string;
}

export interface Order {
  id: number;
  order_number: string;
  customer_name: string | null;
  order_source: OrderSource;
  kitchen_id: number;
  table_number: string | null;
  delivery_details: string | null;
  special_instructions: string | null;
  total_amount: string;
  status: OrderStatus;
  payment_method: string | null;
  created_at: string;
  updated_at: string;
  kitchen?: Kitchen;
  items?: OrderItem[];
}

export interface DashboardSummary {
  total_orders_today: number;
  pending_orders: number;
  preparing_orders?: number;
  ready_orders?: number;
  active_kitchens: number;
  kitchens: Kitchen[];
}

export interface KitchenOrdersResponse {
  data: Order[];
  kitchen: Kitchen;
  server_time: string;
}

export interface CreateOrderPayload {
  customer_name?: string;
  order_source: OrderSource;
  kitchen_id: number;
  table_number?: string;
  delivery_details?: string;
  special_instructions?: string;
  items: { menu_item_id: number; quantity: number }[];
}

export interface DailySalesSummary {
  total_sales: number;
  completed_orders: number;
  average_order_value: number;
  total_items_sold: number;
}

export interface KitchenSalesBreakdown {
  kitchen_id: number;
  kitchen_name: string;
  kitchen_location: string;
  completed_orders: number;
  items_sold: number;
  total_sales: number;
}

export interface DailySalesOrderRow {
  id: number;
  order_number: string;
  kitchen_id: number;
  kitchen?: Kitchen;
  created_at: string;
  order_source: OrderSource;
  table_number: string | null;
  delivery_details: string | null;
  items_count: number;
  total_amount: number;
  status: OrderStatus;
}

export interface DailySalesReport {
  date: string;
  timezone: string;
  kitchen_id: number | null;
  summary: DailySalesSummary;
  breakdown: KitchenSalesBreakdown[];
  orders: DailySalesOrderRow[];
}

export interface OrderStatusHistoryEntry {
  id: number;
  order_id: number;
  previous_status: OrderStatus;
  new_status: OrderStatus;
  changed_by: number | null;
  changed_at: string;
  changed_by_user?: {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'kitchen_staff';
  } | null;
  changedBy?: {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'kitchen_staff';
  } | null;
}

export interface KitchenPayload {
  name: string;
  location: string;
  is_active?: boolean;
}

export interface MenuItemPayload {
  name: string;
  description?: string | null;
  price: number;
  is_available?: boolean;
}

export interface UpdateOrderPayload {
  customer_name?: string | null;
  table_number?: string | null;
  delivery_details?: string | null;
  special_instructions?: string | null;
}
