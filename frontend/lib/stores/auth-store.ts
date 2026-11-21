import { create } from 'zustand';
import { apiClient, setAccessToken } from '../api-client';

export interface CurrentUser {
  id: string;
  email: string | null;
  fullName: string;
}

export interface Workspace {
  id: string;
  type: 'BUSINESS' | 'FAMILY';
  name: string;
  currency: string;
  role: string;
}

interface AuthState {
  user: CurrentUser | null;
  workspaces: Workspace[];
  activeWorkspaceId: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, fullName: string) => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  setActiveWorkspace: (workspaceId: string) => void;
  refreshWorkspaces: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  workspaces: [],
  activeWorkspaceId: null,
  isLoading: true,
  isAuthenticated: false,

  login: async (email, password) => {
    const result = await apiClient.post<{ accessToken: string }>('/auth/login', {
      email,
      password,
    });
    setAccessToken(result.data.accessToken);
    await get().hydrate();
  },

  signup: async (email, password, fullName) => {
    const result = await apiClient.post<{ accessToken: string }>('/auth/signup', {
      email,
      password,
      fullName,
    });
    setAccessToken(result.data.accessToken);
    await get().hydrate();
  },

  logout: async () => {
    await apiClient.post('/auth/logout');
    setAccessToken(null);
    set({ user: null, workspaces: [], activeWorkspaceId: null, isAuthenticated: false });
  },

  hydrate: async () => {
    set({ isLoading: true });
    try {
      const meResult = await apiClient.get<CurrentUser>('/auth/me');
      await get().refreshWorkspaces();
      set({ user: meResult.data, isAuthenticated: true, isLoading: false });
    } catch {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  refreshWorkspaces: async () => {
    const result = await apiClient.get<Workspace[]>('/workspaces');
    const workspaces = result.data;
    const current = get().activeWorkspaceId;
    set({
      workspaces,
      activeWorkspaceId: current ?? workspaces[0]?.id ?? null,
    });
  },

  setActiveWorkspace: (workspaceId) => set({ activeWorkspaceId: workspaceId }),
}));
