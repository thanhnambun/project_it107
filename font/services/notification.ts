  import { api, ApiResponse } from './api';
import { User } from './user';

export type NotificationType = 
  | 'FRIEND_REQUEST'
  | 'FRIEND_ACCEPTED'
  | 'NEW_MESSAGE'
  | 'POST_LIKE'
  | 'POST_COMMENT'
  | 'COMMENT_REPLY';

export type Notification = {
  id: number;
  user: User; // Người nhận
  actor: User; // Người gây ra thông báo
  type: NotificationType;
  content: string;
  isRead: boolean;
  createdAt: string;
  referenceId?: number;
};

function normalizeResponse<T>(res: any): ApiResponse<T> {
  if (res?.response && !res?.data) {
    res.data = res.response;
  }
  return res as ApiResponse<T>;
}

// Lấy danh sách thông báo
export async function getNotifications(): Promise<ApiResponse<Notification[]>> {
  const res = await api.get('/api/v1/notifications');
  return normalizeResponse<Notification[]>(res);
}

// Đánh dấu đã đọc một thông báo
export async function markAsRead(notificationId: number): Promise<ApiResponse<void>> {
  const res = await api.put(`/api/v1/notifications/${notificationId}/read`);
  return normalizeResponse<void>(res);
}

// Đánh dấu đã đọc tất cả
export async function markAllAsRead(): Promise<ApiResponse<void>> {
  const res = await api.put('/api/v1/notifications/read-all');
  return normalizeResponse<void>(res);
}
