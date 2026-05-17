const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

export type Role = 'RESIDENT' | 'BUSINESS' | 'ADMIN';

export type RankLabel = 'HOT' | 'RISING' | 'NORMAL';

export type User = {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  role: Role;
  areaName: string;
  latitude: number;
  longitude: number;
  subscriptionActive?: boolean;
};

export type AuthResponse = {
  token: string;
  user: User;
};

export type RegisterRequest = {
  name: string;
  email?: string;
  phone?: string;
  password: string;
  role: Role;
  areaName: string;
  latitude: number;
  longitude: number;
};

export type LoginRequest = {
  email?: string;
  phone?: string;
  password: string;
};

export type Need = {
  id: number;
  title: string;
  description: string;
  category: string;
  areaName: string;
  distanceKm?: number;
  rankLabel: RankLabel;
  userHasVoted: boolean;
  createdAt?: string;

  // Keep these because backend/business dashboard may use them,
  // but do not display them in resident FeedPage.
  displayedVoteCount?: number;
  realTimeVoteCount?: number;
  voteCount?: number;
};

export type CreateNeedRequest = {
  title: string;
  description: string;
  category: string;
  areaName: string;
  latitude: number;
  longitude: number;
};

export type PageResponse<T> = {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
};

function getToken() {
  return localStorage.getItem('localneeds_token');
}

function saveAuth(auth: AuthResponse) {
  localStorage.setItem('localneeds_token', auth.token);
  localStorage.setItem('localneeds_user', JSON.stringify(auth.user));
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();

  const headers: HeadersInit = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;

    try {
      const errorData = await response.json();

      if (typeof errorData === 'string') {
        message = errorData;
      } else if (errorData.message) {
        message = errorData.message;
      } else if (errorData.details?.message) {
        message = errorData.details.message;
      } else if (errorData.error) {
        message = errorData.error;
      } else if (errorData.details) {
        const firstDetail = Object.values(errorData.details)[0];
        if (typeof firstDetail === 'string') {
          message = firstDetail;
        }
      }
    } catch {
      try {
        const text = await response.text();
        if (text) message = text;
      } catch {
        // keep default message
      }
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();

  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}

export const api = {
  register: async (payload: RegisterRequest) => {
    const auth = await request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    saveAuth(auth);
    return auth;
  },

  login: async (payload: LoginRequest) => {
    const auth = await request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    saveAuth(auth);
    return auth;
  },

  logout: () => {
    localStorage.removeItem('localneeds_token');
    localStorage.removeItem('localneeds_user');
  },

  currentUser: (): User | null => {
    const value = localStorage.getItem('localneeds_user');

    if (!value) return null;

    try {
      return JSON.parse(value) as User;
    } catch {
      return null;
    }
  },

  /**
   * Resident feed.
   * This now requires browser-detected latitude and longitude.
   * It loads only needs within 5 km of the current user.
   */
  feed: (
    latitude: number,
    longitude: number,
    page = 0,
    size = 20,
  ) => {
    const params = new URLSearchParams({
      lat: String(latitude),
      lng: String(longitude),
      radiusKm: '5',
      page: String(page),
      size: String(size),
    });

    return request<PageResponse<Need>>(`/needs?${params.toString()}`);
  },

  /**
   * Create need using automatically detected location.
   * Do not show latitude/longitude fields in the form.
   */
  createNeed: (payload: CreateNeedRequest) =>
    request<Need>('/needs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  /**
   * Vote toggle.
   * First click votes, second click withdraws vote.
   */
  vote: (needId: number) =>
    request<Need>(`/needs/${needId}/vote`, {
      method: 'POST',
    }),

  /**
   * Business dashboard.
   * Exact vote counts should be shown only here, not in resident feed.
   */
  dashboard: () =>
    request<{
      totalNeeds: number;
      hotNeeds: Need[];
    }>('/business/dashboard'),

  createSubscriptionOrder: () =>
    request<{
      orderId: string;
      amount: number;
      currency: string;
      keyId: string;
    }>('/subscriptions/order', {
      method: 'POST',
    }),

  activateDemoSubscription: () =>
    request<AuthResponse>('/subscriptions/demo-activate', {
      method: 'POST',
    }),
};
