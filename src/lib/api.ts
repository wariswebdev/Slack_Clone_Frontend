/**
 * API Client for Backend Integration with Clerk Authentication
 * Handles all HTTP requests to the FastAPI backend
 */
  
import { useAuth } from "@clerk/clerk-react";
import { config } from './config';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// Types for API responses
export interface User {
  id: string;
  clerk_id: string;
  email: string;
  username?: string;
  full_name?: string;
  avatar_url?: string;
  bio?: string;
  phone?: string;
  timezone: string;
  status: 'online' | 'away' | 'busy' | 'offline';
  last_seen?: string;
  last_login?: string;
  created_at: string;
  updated_at: string;
}

export interface Workspace {
  id: string;
  name: string;
  description?: string;
  slug: string;
  is_active: boolean;
  allow_guest_access: boolean;
  require_approval: boolean;
  owner_id: string;
  member_count: number;
  created_at: string;
  updated_at: string;
}

export interface Channel {
  id: string;
  name: string;
  description?: string;
  channel_type: 'public' | 'private' | 'dm';
  is_private: boolean; // New field for private channels
  is_archived: boolean;
  allow_file_sharing: boolean;
  allow_threads: boolean;
  allow_reactions: boolean;
  workspace_id: string;
  created_by: string;
  member_count: number;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  content: string;
  message_type: 'text' | 'file' | 'system';
  parent_message_id?: string;
  user: {
    id: string;
    name: string;
    avatar?: string;
    isOnline: boolean;
    role?: string;
  };
  channel_id: string;
  timestamp: string;
  reactions: Array<{
    id: string;
    user_id: string;
    emoji: string;
    count: number;
    users: string[];
    created_at: string;
  }>;
  replies: number;
  isOwn: boolean;
  readStatus?: 'sent' | 'delivered' | 'read';
  attachments: Array<{
    id: string;
    filename: string;
    original_filename: string;
    file_size: number;
    mime_type: string;
    file_url: string;
    width?: number;
    height?: number;
    duration?: number;
    created_at: string;
  }>;
  is_edited: boolean;
  is_deleted: boolean;
  edit_count: number;
  created_at: string;
  updated_at: string;
  edited_at?: string;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'submitted' | 'approved' | 'rejected' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category?: string;
  tags?: string;
  due_date?: string;
  created_by: string;
  creator_name: string;
  creator_avatar?: string;
  assigned_to?: string[];
  assignee_names?: string[];
  assignee_avatars?: string[];
  workspace_id: string;
  workspace_name: string;
  completed_at?: string;
  is_overdue: boolean;
  linked_channels?: string[]; // New field for channel linking
  created_at: string;
  updated_at: string;
  comments: Array<{
    id: string;
    ticket_id: string;
    user_id: string;
    user_name: string;
    user_avatar?: string;
    content: string;
    is_internal: boolean;
    created_at: string;
    updated_at: string;
  }>;
  attachments: Array<{
    id: string;
    filename: string;
    original_filename: string;
    file_size: number;
    mime_type: string;
    file_url: string;
    created_at: string;
  }>;
  history: Array<{
    id: string;
    ticket_id: string;
    user_id?: string;
    user_name?: string;
    action: string;
    old_value?: string;
    new_value?: string;
    description?: string;
    created_at: string;
  }>;
}

// Request/Response types
export interface TicketCreate {
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category?: string;
  tags?: string;
  due_date?: string;
  workspace_id: string;
  assigned_to?: string[];
  linked_channels?: string[];
  attachments?: Array<{
    filename: string;
    original_filename: string;
    file_size: number;
    mime_type: string;
    file_url: string;
  }>;
}

export interface TicketUpdate {
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  category?: string;
  tags?: string;
  due_date?: string;
  assigned_to?: string[];
}

export interface TicketCommentCreate {
  content: string;
  is_internal?: boolean;
}

export interface TicketAcknowledge {
  comment?: string;
}

export interface TicketSubmit {
  comment?: string;
  attachments?: Array<{
    filename: string;
    original_filename: string;
    file_size: number;
    mime_type: string;
    file_url: string;
  }>;
}

export interface TicketApprove {
  comment?: string;
}

export interface TicketReject {
  reason: string;
  comment?: string;
}

export interface TicketListResponse {
  tickets: Ticket[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface TicketCommentResponse {
  id: string;
  ticket_id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  content: string;
  is_internal: boolean;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  entityId?: string;
  entityType?: string;
  createdAt: string;
  readAt?: string;
}

export interface NotificationListResponse {
  notifications: Notification[];
  total: number;
  unread_count: number;
  page: number;
  size: number;
}

export interface NotificationStats {
  total: number;
  unread: number;
  by_type: Record<string, number>;
}

export interface WorkspaceCreate {
  name: string;
  description?: string;
  slug: string;
  allow_guest_access?: boolean;
  require_approval?: boolean;
}

export interface MessageCreate {
  channel_id: string;
  content: string;
  message_type?: 'text' | 'file' | 'system';
  parent_message_id?: string;
  attachments?: Array<{
    filename: string;
    original_filename: string;
    file_size: number;
    mime_type: string;
    file_url: string;
    width?: number;
    height?: number;
    duration?: number;
  }>;
}

export interface Thread {
  id: string;
  parent_message: Message;
  replies: Message[];
  reply_count: number;
  last_activity: string;
  is_unread: boolean;
  is_pinned: boolean;
  channel_name: string;
  channel_id: string;
}

export interface ThreadCreate {
  content: string;
  message_type?: 'text' | 'file' | 'system';
}

// API Client Class
class ApiClient {
  private baseURL: string;
  private requestQueue: Array<() => Promise<any>> = [];
  private isProcessingQueue = false;
  private requestDelay = 100; // 100ms delay between requests

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL;
  }

  // Throttle requests to prevent overwhelming the server
  private async throttleRequest<T>(requestFn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.requestQueue.push(async () => {
        try {
          const result = await requestFn();
          resolve(result);
        } catch (error) {
          reject(error);
        }
      });
      
      this.processQueue();
    });
  }

  private async processQueue() {
    if (this.isProcessingQueue || this.requestQueue.length === 0) {
      return;
    }

    this.isProcessingQueue = true;
    
    while (this.requestQueue.length > 0) {
      const request = this.requestQueue.shift();
      if (request) {
        await request();
        // Add delay between requests to prevent rate limiting
        await new Promise(resolve => setTimeout(resolve, this.requestDelay));
      }
    }
    
    this.isProcessingQueue = false;
  }

  public async request<T>(
    endpoint: string,
    options: RequestInit = {},
    token?: string
  ): Promise<T> {
    return this.throttleRequest(async () => {
      return await this.requestWithTokenRefresh<T>(endpoint, options, token);
    });
  }

  private async requestWithTokenRefresh<T>(
    endpoint: string,
    options: RequestInit = {},
    token?: string,
    isRetry: boolean = false
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    // Add authorization header if token is provided
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config: RequestInit = {
      ...options,
      headers,
      credentials: 'include', // Always include credentials for CORS compatibility
    };

    try {
      const startTime = performance.now();
      const response = await fetch(url, config);
      const endTime = performance.now();
      const duration = Math.round(endTime - startTime);
    
      // API response received
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        console.error(`[API ${requestId}] Request failed`, {
          status: response.status,
          statusText: response.statusText,
          errorData,
          url,
          method: options.method || 'GET'
        });
        
        // Log structured error information for debugging
        if (errorData.error_code && errorData.hint) {
          console.error(`[API ${requestId}] Structured Error [${errorData.error_code}]:`, errorData.detail);
          console.error(`[API ${requestId}] Hint:`, errorData.hint);
        }
        
        const errorMessage = typeof errorData.detail === 'string' 
          ? errorData.detail 
          : JSON.stringify(errorData.detail) || `HTTP ${response.status}: ${response.statusText}`;
        throw new Error(errorMessage);
      }

      // Handle empty responses
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = await response.json();
        // console.log(`[API ${requestId}] Success`, {
        //   dataKeys: Object.keys(data),
        //   dataType: typeof data,
        //   isArray: Array.isArray(data)
        // });
        
        // Handle new consistent response format
        if (data && typeof data === 'object' && 'success' in data) {
          if (data.success) {
            return data.data || data;
          } else {
            throw new Error(data.error || 'API request failed');
          }
        }
        
        return data;
      }
      
      // console.log(`[API ${requestId}] Empty response`);
      return {} as T;
    } catch (error) {
      console.error(`[API ${requestId}] Request error`, {
        error: error instanceof Error ? error.message : String(error),
        errorType: error instanceof Error ? error.constructor.name : typeof error,
        url,
        method: options.method || 'GET'
      });
      
      // Handle token expiration with retry logic
      if (error instanceof Error && 
          (error.message.includes('401') || 
           error.message.includes('Invalid token') || 
           error.message.includes('expired')) && 
          !isRetry && token) {
        
        console.log(`[API ${requestId}] Token expired, attempting refresh and retry...`);
        
        try {
          // This will be handled by the useApiClient hook which has access to getToken
          // For now, we'll throw the original error and let the hook handle the retry
          throw new Error('TOKEN_EXPIRED_RETRY_NEEDED');
        } catch (retryError) {
          throw error; // Re-throw original error if retry mechanism not available
        }
      }
      
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('An unexpected error occurred');
    }
  }

  // User endpoints
  async getCurrentUser(token: string): Promise<User> {
    return this.request<User>('/api/v1/users/me', { method: 'GET' }, token);
  }

  async getUsers(token: string): Promise<User[]> {
    const response = await this.request<{users: User[]}>('/api/v1/users/', { method: 'GET' }, token);
    return response.users || [];
  }

  async getUser(id: string, token: string): Promise<User> {
    return this.request<User>(`/api/v1/users/${id}`, { method: 'GET' }, token);
  }

  async updateUser(id: string, data: Partial<User>, token: string): Promise<User> {
    return this.request<User>(`/api/v1/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }, token);
  }

  // Workspace endpoints
  async getWorkspaces(token: string): Promise<{ workspaces: Workspace[]; total: number; page: number; size: number; pages: number; has_more: boolean }> {
    return this.request<{ workspaces: Workspace[]; total: number; page: number; size: number; pages: number; has_more: boolean }>('/api/v1/workspaces', { method: 'GET' }, token);
  }

  async createWorkspace(data: WorkspaceCreate, token: string): Promise<Workspace> {
    return this.request<Workspace>('/api/v1/workspaces', {
      method: 'POST',
      body: JSON.stringify(data),
    }, token);
  }

  async getWorkspace(id: string, token: string): Promise<Workspace> {
    return this.request<Workspace>(`/api/v1/workspaces/${id}`, { method: 'GET' }, token);
  }

  async getWorkspaceMembers(workspaceId: string, token: string): Promise<User[]> {
    const response = await this.request<{members: any[]}>(`/api/v1/workspaces/${workspaceId}/members`, { method: 'GET' }, token);
    // Transform the response to match User interface
    return (response.members || []).map((member: any) => ({
      id: member.user_id,
      clerk_id: member.user.clerkId,
      email: member.user.email,
      username: member.user.username,
      full_name: member.user.fullName,
      avatar_url: member.user.avatarUrl,
      bio: member.user.bio,
      phone: member.user.phone,
      timezone: member.user.timezone,
      status: member.user.status,
      last_seen: member.user.lastSeen,
      last_login: member.user.lastLogin,
      created_at: member.user.createdAt,
      updated_at: member.user.updatedAt
    }));
  }

  // Channel endpoints
  async getChannels(workspaceId: string, token: string): Promise<{ channels: Channel[]; total: number; page: number; size: number; pages: number; has_more: boolean }> {
    return this.request<{ channels: Channel[]; total: number; page: number; size: number; pages: number; has_more: boolean }>(`/api/v1/channels?workspace_id=${workspaceId}`, { method: 'GET' }, token);
  }

  async createChannel(workspaceId: string, data: any, token: string): Promise<Channel> {
    return this.request<Channel>(`/api/v1/channels?workspace_id=${workspaceId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    }, token);
  }

  async getChannel(channelId: string, token: string): Promise<Channel> {
    return this.request<Channel>(`/api/v1/channels/${channelId}`, { method: 'GET' }, token);
  }

  async updateChannel(channelId: string, data: any, token: string): Promise<Channel> {
    return this.request<Channel>(`/api/v1/channels/${channelId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }, token);
  }

  async deleteChannel(channelId: string, token: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/api/v1/channels/${channelId}`, { method: 'DELETE' }, token);
  }

  // Message endpoints
  async getMessages(channelId: string, page: number = 1, limit: number = 50, token: string): Promise<{ messages: Message[]; total: number; page: number; size: number; pages: number; has_more: boolean }> {
    return this.request<{ messages: Message[]; total: number; page: number; size: number; pages: number; has_more: boolean }>(`/api/v1/messages?channel_id=${channelId}&page=${page}&size=${limit}`, { method: 'GET' }, token);
  }

  async sendMessage(data: MessageCreate, token: string): Promise<Message> {
    return this.request<Message>('/api/v1/messages', {
      method: 'POST',
      body: JSON.stringify(data),
    }, token);
  }

  async updateMessage(id: string, content: string, token: string): Promise<Message> {
    return this.request<Message>(`/api/v1/messages/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ content }),
    }, token);
  }

  async deleteMessage(id: string, token: string): Promise<void> {
    return this.request<void>(`/api/v1/messages/${id}`, { method: 'DELETE' }, token);
  }

  async addMessageReaction(messageId: string, emoji: string, token: string): Promise<{ message: string; reaction_id: string }> {
    return this.request<{ message: string; reaction_id: string }>(`/api/v1/messages/${messageId}/reactions`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    }, token);
  }

  async removeMessageReaction(messageId: string, emoji: string, token: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/api/v1/messages/${messageId}/reactions/${emoji}`, {
      method: 'DELETE',
    }, token);
  }

  async editMessage(messageId: string, content: string, token: string): Promise<Message> {
    return this.request<Message>(`/api/v1/messages/${messageId}`, {
      method: 'PUT',
      body: JSON.stringify({ content }),
    }, token);
  }

  async getMessageReplies(messageId: string, page: number = 1, limit: number = 50, token: string): Promise<{ messages: Message[]; total: number; page: number; size: number; pages: number; has_more: boolean }> {
    return this.request<{ messages: Message[]; total: number; page: number; size: number; pages: number; has_more: boolean }>(`/api/v1/messages/${messageId}/replies?page=${page}&size=${limit}`, { method: 'GET' }, token);
  }

  // Ticket endpoints
  async getTickets(params?: {
    page?: number;
    size?: number;
    status?: string[];  // Keep this for frontend interface
    priority?: string[];
    category?: string;
    assigned_to?: string;
    created_by?: string;
    workspace_id?: string;
    is_overdue?: boolean;
    search?: string;
    created_from?: string;
    created_to?: string;
    updated_from?: string;
    updated_to?: string;
    channel_id?: string;
  }, token?: string): Promise<TicketListResponse> {
    const searchParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          // Map frontend parameter names to backend parameter names
          const backendKey = key === 'status' ? 'ticket_status' : key;
          
          if (Array.isArray(value)) {
            value.forEach(v => searchParams.append(backendKey, v));
          } else {
            searchParams.append(backendKey, String(value));
          }
        }
      });
    }
    
    const queryString = searchParams.toString();
    // Prefer trailing slash endpoint
    const endpoint = queryString ? `/api/v1/tickets/?${queryString}` : '/api/v1/tickets/';
    
    try {
      return await this.request<TicketListResponse>(endpoint, { method: 'GET' }, token);
    } catch (error) {
      // Fallback: retry without trailing slash if the request fails with redirect or 500
      if (error instanceof Error && (
        error.message.includes('HTTP 3') || // Redirect
        error.message.includes('HTTP 5') || // Server error
        error.message.includes('Failed to load tickets')
      )) {
        console.warn('Retrying tickets request without trailing slash...');
        const fallbackEndpoint = queryString ? `/api/v1/tickets?${queryString}` : '/api/v1/tickets';
        return await this.request<TicketListResponse>(fallbackEndpoint, { method: 'GET' }, token);
      }
      throw error;
    }
  }

  async createTicket(data: TicketCreate, token: string): Promise<Ticket> {
    try {
      // Prefer trailing slash endpoint
      return await this.request<Ticket>('/api/v1/tickets/', {
        method: 'POST',
        body: JSON.stringify(data),
      }, token);
    } catch (error) {
      // Fallback: retry without trailing slash if the request fails
      if (error instanceof Error && (
        error.message.includes('HTTP 3') || // Redirect
        error.message.includes('HTTP 5') || // Server error
        error.message.includes('Failed to create ticket')
      )) {
        console.warn('Retrying create ticket request without trailing slash...');
        return await this.request<Ticket>('/api/v1/tickets', {
          method: 'POST',
          body: JSON.stringify(data),
        }, token);
      }
      throw error;
    }
  }

  async getTicket(id: string, token: string): Promise<Ticket> {
    return this.request<Ticket>(`/api/v1/tickets/${id}`, { method: 'GET' }, token);
  }

  async updateTicket(id: string, data: TicketUpdate, token: string): Promise<Ticket> {
    return this.request<Ticket>(`/api/v1/tickets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }, token);
  }

  async deleteTicket(id: string, token: string): Promise<void> {
    return this.request<void>(`/api/v1/tickets/${id}`, { method: 'DELETE' }, token);
  }

  async acknowledgeTicket(id: string, data: TicketAcknowledge, token: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/api/v1/tickets/${id}/acknowledge`, {
      method: 'POST',
      body: JSON.stringify(data),
    }, token);
  }

  async submitTicket(id: string, data: TicketSubmit, token: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/api/v1/tickets/${id}/submit`, {
      method: 'POST',
      body: JSON.stringify(data),
    }, token);
  }

  async approveTicket(id: string, data: TicketApprove, token: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/api/v1/tickets/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify(data),
    }, token);
  }

  async rejectTicket(id: string, data: TicketReject, token: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/api/v1/tickets/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify(data),
    }, token);
  }

  async addTicketComment(ticketId: string, data: TicketCommentCreate, token: string): Promise<TicketCommentResponse> {
    return this.request<TicketCommentResponse>(`/api/v1/tickets/${ticketId}/comments`, {
      method: 'POST',
      body: JSON.stringify(data),
    }, token);
  }

  // Notification methods
  async getNotifications(page: number = 1, size: number = 20, unreadOnly: boolean = false, token: string): Promise<NotificationListResponse> {
    const params = new URLSearchParams({
      page: page.toString(),
      size: size.toString(),
      unread_only: unreadOnly.toString()
    });
    return this.request<NotificationListResponse>(`/api/v1/notifications?${params}`, {
      method: 'GET',
    }, token);
  }

  async getNotificationStats(token: string): Promise<NotificationStats> {
    return this.request<NotificationStats>(`/api/v1/notifications/stats`, {
      method: 'GET',
    }, token);
  }

  async markNotificationsRead(notificationIds: string[], token: string): Promise<{ message: string; data: { marked_count: number } }> {
    return this.request<{ message: string; data: { marked_count: number } }>(`/api/v1/notifications/mark-read`, {
      method: 'POST',
      body: JSON.stringify({ notification_ids: notificationIds }),
    }, token);
  }

  async markAllNotificationsRead(token: string): Promise<{ message: string; data: { marked_count: number } }> {
    return this.request<{ message: string; data: { marked_count: number } }>(`/api/v1/notifications/mark-all-read`, {
      method: 'POST',
    }, token);
  }

  async deleteNotification(notificationId: string, token: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/api/v1/notifications/${notificationId}`, {
      method: 'DELETE',
    }, token);
  }

  // User search for mentions
  async searchUsers(query: string, limit: number = 10, token: string): Promise<{ users: User[]; total: number; query: string }> {
    const params = new URLSearchParams({
      q: query,
      limit: limit.toString()
    });
    return this.request<{ users: User[]; total: number; query: string }>(`/api/v1/users/search?${params}`, {
      method: 'GET',
    }, token);
  }

  // Thread methods
  async getThread(threadId: string, token: string): Promise<Thread> {
    return this.request<Thread>(`/api/v1/threads/${threadId}`, {
      method: 'GET',
    }, token);
  }

  async addThreadReply(threadId: string, replyData: ThreadCreate, token: string): Promise<Message> {
    return this.request<Message>(`/api/v1/threads/${threadId}/replies`, {
      method: 'POST',
      body: JSON.stringify(replyData),
    }, token);
  }


  async getTicketDashboard(workspaceId?: string, token?: string): Promise<{
    stats: {
      total: number;
      pending: number;
      in_progress: number;
      submitted: number;
      approved: number;
      rejected: number;
      cancelled: number;
      overdue: number;
      by_priority: Record<string, number>;
      by_category: Record<string, number>;
    };
    recent_tickets: Ticket[];
    my_tickets: Ticket[];
    overdue_tickets: Ticket[];
  }> {
    const endpoint = workspaceId ? `/api/v1/tickets/dashboard?workspace_id=${workspaceId}` : '/api/v1/tickets/dashboard';
    return this.request(endpoint, { method: 'GET' }, token);
  }

  // Health check
  async healthCheck(): Promise<{ status: string; message: string }> {
    return this.request<{ status: string; message: string }>('/health', { method: 'GET' });
  }

  // Channel-ticket linking methods
  async linkTicketToChannel(channelId: string, ticketId: string, token: string): Promise<{ id: string; ticket_id: string; channel_id: string; created_at: string }> {
    return this.request<{ id: string; ticket_id: string; channel_id: string; created_at: string }>(`/api/v1/channels/${channelId}/tickets`, {
      method: 'POST',
      body: JSON.stringify({ ticket_id: ticketId }),
    }, token);
  }

  async getChannelLinkedTickets(channelId: string, page: number = 1, size: number = 20, statusFilter?: string, token?: string): Promise<{ tickets: any[]; total: number; page: number; size: number; pages: number; has_more: boolean }> {
    const params = new URLSearchParams({
      page: page.toString(),
      size: size.toString()
    });
    if (statusFilter) {
      params.append('status_filter', statusFilter);
    }
    return this.request<{ tickets: any[]; total: number; page: number; size: number; pages: number; has_more: boolean }>(`/api/v1/channels/${channelId}/tickets?${params}`, {
      method: 'GET',
    }, token);
  }

  async unlinkTicketFromChannel(channelId: string, ticketId: string, token: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/api/v1/channels/${channelId}/tickets/${ticketId}`, {
      method: 'DELETE',
    }, token);
  }

  // System bot methods
  async getSystemBotUser(token: string): Promise<{ id: string; email: string; username: string; full_name: string; avatar_url?: string; is_system_bot: boolean; status: string; created_at: string }> {
    return this.request<{ id: string; email: string; username: string; full_name: string; avatar_url?: string; is_system_bot: boolean; status: string; created_at: string }>('/api/v1/system-bot/user', {
      method: 'GET',
    }, token);
  }
}

// Create and export API client instance
export const apiClient = new ApiClient();

// Hook for using API client with Clerk authentication
export function useApiClient() {
  const { getToken } = useAuth();
  
  // Helper function to get fresh token with enhanced error handling
  const getFreshToken = async (): Promise<string> => {
    try {
      // Get token from Clerk (Clerk automatically handles refresh)
      const token = await getToken();
      if (!token) throw new Error('No authentication token available');
      return token;
    } catch (error) {
      console.error('Failed to get fresh token:', error);
      // Try without refresh flag as fallback
      try {
        const fallbackToken = await getToken();
        if (fallbackToken) return fallbackToken;
      } catch (fallbackError) {
        console.error('Fallback token retrieval also failed:', fallbackError);
      }
      throw new Error('No authentication token available');
    }
  };

  // Circuit breaker to prevent infinite loops
  const retryCounts = new Map<string, number>();
  const RETRY_LIMIT = 2;
  const RETRY_COOLDOWN = 5000; // 5 seconds

  // Enhanced request method with token refresh retry and circuit breaker
  const requestWithRetry = async <T>(endpoint: string, options: RequestInit = {}): Promise<T> => {
    const requestKey = `${endpoint}-${options.method || 'GET'}`;
    const retryCount = retryCounts.get(requestKey) || 0;
    
    // Circuit breaker: if we've retried too many times, wait before trying again
    if (retryCount >= RETRY_LIMIT) {
      console.warn(`🚫 Circuit breaker activated for ${requestKey}. Waiting ${RETRY_COOLDOWN}ms before retry.`);
      await new Promise(resolve => setTimeout(resolve, RETRY_COOLDOWN));
      retryCounts.delete(requestKey); // Reset after cooldown
    }
    
    try {
      // First attempt with current token
      const token = await getToken();
      if (!token) throw new Error('No authentication token available');
      
      const result = await apiClient.request<T>(endpoint, options, token);
      
      // Reset retry count on success
      retryCounts.delete(requestKey);
      return result;
      
    } catch (error) {
      // Check if it's a token expiration error
      if (error instanceof Error && 
          (error.message.includes('401') || 
           error.message.includes('Invalid token') || 
           error.message.includes('expired') ||
           error.message.includes('TOKEN_EXPIRED_RETRY_NEEDED'))) {
        
        // Increment retry count
        retryCounts.set(requestKey, retryCount + 1);
        
        console.log(`🔄 Token expired, refreshing and retrying... (attempt ${retryCount + 1}/${RETRY_LIMIT})`);
        
        try {
          // Get fresh token and retry once
          const freshToken = await getFreshToken();
          const result = await apiClient.request<T>(endpoint, options, freshToken);
          
          // Reset retry count on success
          retryCounts.delete(requestKey);
          return result;
          
        } catch (retryError) {
          console.error('❌ Token refresh retry failed:', retryError);
          throw retryError;
        }
      }
      
      // Re-throw non-token errors
      throw error;
    }
  };
  
  return {
    async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
      return requestWithRetry<T>(endpoint, options);
    },
    
    // Convenience methods that automatically include auth with retry logic
    async getCurrentUser(): Promise<User> {
      return requestWithRetry<User>('/api/v1/users/me', { method: 'GET' });
    },
    
    async getWorkspaces(): Promise<Workspace[]> {
      const response = await requestWithRetry<{ workspaces: Workspace[]; total: number; page: number; size: number; pages: number; has_more: boolean }>('/api/v1/workspaces', { method: 'GET' });
      return response.workspaces || [];
    },
    
    async getTickets(params?: Parameters<typeof apiClient.getTickets>[0]): Promise<TicketListResponse> {
      const searchParams = new URLSearchParams();
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined) {
            const backendKey = key === 'status' ? 'ticket_status' : key;
            if (Array.isArray(value)) {
              value.forEach(v => searchParams.append(backendKey, v));
            } else {
              searchParams.append(backendKey, String(value));
            }
          }
        });
      }
      const queryString = searchParams.toString();
      const endpoint = queryString ? `/api/v1/tickets/?${queryString}` : '/api/v1/tickets/';
      return requestWithRetry<TicketListResponse>(endpoint, { method: 'GET' });
    },
    
    async createTicket(data: TicketCreate): Promise<Ticket> {
      return requestWithRetry<Ticket>('/api/v1/tickets/', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    
    async getTicket(id: string): Promise<Ticket> {
      return requestWithRetry<Ticket>(`/api/v1/tickets/${id}`, { method: 'GET' });
    },
    
    async updateTicket(id: string, data: TicketUpdate): Promise<Ticket> {
      return requestWithRetry<Ticket>(`/api/v1/tickets/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
    
    async deleteTicket(id: string): Promise<void> {
      return requestWithRetry<void>(`/api/v1/tickets/${id}`, { method: 'DELETE' });
    },
    
    async addTicketComment(ticketId: string, data: TicketCommentCreate): Promise<TicketCommentResponse> {
      return requestWithRetry<TicketCommentResponse>(`/api/v1/tickets/${ticketId}/comments`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    
    async acknowledgeTicket(id: string, data: TicketAcknowledge): Promise<{ message: string }> {
      return requestWithRetry<{ message: string }>(`/api/v1/tickets/${id}/acknowledge`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    
    async submitTicket(id: string, data: TicketSubmit): Promise<{ message: string }> {
      return requestWithRetry<{ message: string }>(`/api/v1/tickets/${id}/submit`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    
    async approveTicket(id: string, data: TicketApprove): Promise<{ message: string }> {
      return requestWithRetry<{ message: string }>(`/api/v1/tickets/${id}/approve`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    
    async rejectTicket(id: string, data: TicketReject): Promise<{ message: string }> {
      return requestWithRetry<{ message: string }>(`/api/v1/tickets/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    
    async getMessages(channelId: string, page?: number, limit?: number): Promise<{ messages: Message[]; total: number; page: number; size: number; pages: number; has_more: boolean }> {
      return requestWithRetry<{ messages: Message[]; total: number; page: number; size: number; pages: number; has_more: boolean }>(`/api/v1/messages?channel_id=${channelId}&page=${page || 1}&size=${limit || 50}`, { method: 'GET' });
    },
    
    async sendMessage(data: MessageCreate): Promise<Message> {
      return requestWithRetry<Message>('/api/v1/messages', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    
    async addMessageReaction(messageId: string, emoji: string): Promise<{ message: string; reaction_id: string }> {
      return requestWithRetry<{ message: string; reaction_id: string }>(`/api/v1/messages/${messageId}/reactions`, {
        method: 'POST',
        body: JSON.stringify({ emoji }),
      });
    },
    
    async removeMessageReaction(messageId: string, emoji: string): Promise<{ message: string }> {
      return requestWithRetry<{ message: string }>(`/api/v1/messages/${messageId}/reactions`, {
        method: 'DELETE',
        body: JSON.stringify({ emoji }),
      });
    },
    
    async editMessage(messageId: string, content: string): Promise<Message> {
      return requestWithRetry<Message>(`/api/v1/messages/${messageId}`, {
        method: 'PUT',
        body: JSON.stringify({ content }),
      });
    },
    
    async deleteMessage(messageId: string): Promise<{ message: string }> {
      return requestWithRetry<{ message: string }>(`/api/v1/messages/${messageId}`, {
        method: 'DELETE',
      });
    },
    
    async getMessageReplies(messageId: string, page?: number, limit?: number): Promise<{ messages: Message[]; total: number; page: number; size: number; pages: number; has_more: boolean }> {
      return requestWithRetry<{ messages: Message[]; total: number; page: number; size: number; pages: number; has_more: boolean }>(`/api/v1/messages/${messageId}/replies?page=${page || 1}&size=${limit || 50}`, { method: 'GET' });
    },
    
    async getChannels(workspaceId: string): Promise<Channel[]> {
      const response = await requestWithRetry<{ channels: Channel[]; total: number; page: number; size: number; pages: number; has_more: boolean }>(`/api/v1/channels?workspace_id=${workspaceId}`, { method: 'GET' });
      return response.channels || [];
    },
    
    async createChannel(workspaceId: string, data: { 
      name: string; 
      description?: string; 
      type?: string;
      is_private?: boolean;
      members?: string[];
    }): Promise<Channel> {
      const channelData = {
        name: data.name,
        description: data.description,
        channel_type: data.type || 'public',
        is_private: data.is_private || false,
        workspace_id: workspaceId,
        members: data.members || []
      };
      
      return requestWithRetry<Channel>(`/api/v1/channels?workspace_id=${workspaceId}`, {
        method: 'POST',
        body: JSON.stringify(channelData),
      });
    },
    
    async getChannel(channelId: string): Promise<Channel> {
      return requestWithRetry<Channel>(`/api/v1/channels/${channelId}`, { method: 'GET' });
    },
    
    async updateChannel(channelId: string, data: { name?: string; description?: string; type?: string; is_archived?: boolean }): Promise<Channel> {
      return requestWithRetry<Channel>(`/api/v1/channels/${channelId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
    
    async deleteChannel(channelId: string): Promise<{ message: string }> {
      return requestWithRetry<{ message: string }>(`/api/v1/channels/${channelId}`, { method: 'DELETE' });
    },
    
    async createWorkspace(data: WorkspaceCreate): Promise<Workspace> {
      return requestWithRetry<Workspace>('/api/v1/workspaces', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    
    async getWorkspace(id: string): Promise<Workspace> {
      return requestWithRetry<Workspace>(`/api/v1/workspaces/${id}`, { method: 'GET' });
    },
    
    async getUsers(): Promise<User[]> {
      const response = await requestWithRetry<{users: User[]}>('/api/v1/users/', { method: 'GET' });
      return response.users || [];
    },
    
    async getUser(id: string): Promise<User> {
      return requestWithRetry<User>(`/api/v1/users/${id}`, { method: 'GET' });
    },
    
    async updateUser(id: string, data: Partial<User>): Promise<User> {
      return requestWithRetry<User>(`/api/v1/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
    
    async getTicketDashboard(workspaceId?: string): Promise<{
      stats: {
        total: number;
        pending: number;
        in_progress: number;
        submitted: number;
        approved: number;
        rejected: number;
        cancelled: number;
        overdue: number;
        by_priority: Record<string, number>;
        by_category: Record<string, number>;
      };
      recent_tickets: Ticket[];
      my_tickets: Ticket[];
      overdue_tickets: Ticket[];
    }> {
      const endpoint = workspaceId ? `/api/v1/tickets/dashboard?workspace_id=${workspaceId}` : '/api/v1/tickets/dashboard';
      return requestWithRetry(endpoint, { method: 'GET' });
    },

    // Notification methods
    async getNotifications(page: number = 1, size: number = 20, unreadOnly: boolean = false): Promise<NotificationListResponse> {
      const params = new URLSearchParams({
        page: page.toString(),
        size: size.toString(),
        unread_only: unreadOnly.toString()
      });
      return requestWithRetry<NotificationListResponse>(`/api/v1/notifications?${params}`, { method: 'GET' });
    },

    async getNotificationStats(): Promise<NotificationStats> {
      return requestWithRetry<NotificationStats>('/api/v1/notifications/stats', { method: 'GET' });
    },

    async markNotificationsRead(notificationIds: string[]): Promise<{ message: string; data: { marked_count: number } }> {
      return requestWithRetry<{ message: string; data: { marked_count: number } }>('/api/v1/notifications/mark-read', {
        method: 'POST',
        body: JSON.stringify({ notification_ids: notificationIds }),
      });
    },

    async markAllNotificationsRead(): Promise<{ message: string; data: { marked_count: number } }> {
      return requestWithRetry<{ message: string; data: { marked_count: number } }>('/api/v1/notifications/mark-all-read', { method: 'POST' });
    },

    async deleteNotification(notificationId: string): Promise<{ message: string }> {
      return requestWithRetry<{ message: string }>(`/api/v1/notifications/${notificationId}`, { method: 'DELETE' });
    },

    // User search for mentions
    async searchUsers(query: string, limit: number = 10): Promise<{ users: User[]; total: number; query: string }> {
      const params = new URLSearchParams({
        q: query,
        limit: limit.toString()
      });
      return requestWithRetry<{ users: User[]; total: number; query: string }>(`/api/v1/users/search?${params}`, { method: 'GET' });
    },

    // Thread methods
    async getThread(threadId: string): Promise<Thread> {
      return requestWithRetry<Thread>(`/api/v1/threads/${threadId}`, { method: 'GET' });
    },

    async addThreadReply(threadId: string, replyData: ThreadCreate): Promise<Message> {
      return requestWithRetry<Message>(`/api/v1/threads/${threadId}/replies`, {
        method: 'POST',
        body: JSON.stringify(replyData),
      });
    },

    // Channel-ticket linking
    async linkTicketToChannel(channelId: string, ticketId: string): Promise<{ id: string; ticket_id: string; channel_id: string; created_at: string }> {
      return requestWithRetry<{ id: string; ticket_id: string; channel_id: string; created_at: string }>(`/api/v1/channels/${channelId}/tickets`, {
        method: 'POST',
        body: JSON.stringify({ ticket_id: ticketId }),
      });
    },

    async getChannelLinkedTickets(channelId: string, page: number = 1, size: number = 20, statusFilter?: string): Promise<{ tickets: any[]; total: number; page: number; size: number; pages: number; has_more: boolean }> {
      const params = new URLSearchParams({
        page: page.toString(),
        size: size.toString()
      });
      if (statusFilter) {
        params.append('status_filter', statusFilter);
      }
      return requestWithRetry<{ tickets: any[]; total: number; page: number; size: number; pages: number; has_more: boolean }>(`/api/v1/channels/${channelId}/tickets?${params}`, { method: 'GET' });
    },

    async unlinkTicketFromChannel(channelId: string, ticketId: string): Promise<{ message: string }> {
      return requestWithRetry<{ message: string }>(`/api/v1/channels/${channelId}/tickets/${ticketId}`, { method: 'DELETE' });
    },

    // System bot
    async getSystemBotUser(): Promise<{ id: string; email: string; username: string; full_name: string; avatar_url?: string; is_system_bot: boolean; status: string; created_at: string }> {
      return requestWithRetry<{ id: string; email: string; username: string; full_name: string; avatar_url?: string; is_system_bot: boolean; status: string; created_at: string }>('/api/v1/system-bot/user', { method: 'GET' });
    },

    async getWorkspaceMembers(workspaceId: string): Promise<User[]> {
      const response = await requestWithRetry<{members: any[]}>(`/api/v1/workspaces/${workspaceId}/members`, { method: 'GET' });
      return (response.members || []).map((member: any) => ({
        id: member.user_id,
        clerk_id: member.user.clerkId,
        email: member.user.email,
        username: member.user.username,
        full_name: member.user.fullName,
        avatar_url: member.user.avatarUrl,
        bio: member.user.bio,
        phone: member.user.phone,
        timezone: member.user.timezone,
        status: member.user.status,
        last_seen: member.user.lastSeen,
        last_login: member.user.lastLogin,
        created_at: member.user.createdAt,
        updated_at: member.user.updatedAt
      }));
    }
  };
}