import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import type { UserProfile, DepartmentConfig } from '../types/infrasetu.types';

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  departments: DepartmentConfig[];
  activeDepartment: DepartmentConfig | null;
  setActiveDepartment: (dept: DepartmentConfig | null) => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hasPermission: (perm: string) => boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('infrasetu_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem('infrasetu_token')
  );
  const [departments, setDepartments] = useState<DepartmentConfig[]>([]);
  const [activeDepartment, setActiveDepartment] = useState<DepartmentConfig | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function initSession() {
      if (!token) {
        setIsLoading(false);
        return;
      }
      try {
        const [meRes, deptRes] = await Promise.all([
          apiClient.get('/auth/me'),
          apiClient.get('/departments'),
        ]);
        const currentUser: UserProfile = meRes.data.data;
        const deptList: DepartmentConfig[] = deptRes.data.data;

        setUser(currentUser);
        setDepartments(deptList);

        if (currentUser.departmentId) {
          const homeDept = deptList.find((d) => d.id === currentUser.departmentId) || deptList[0];
          setActiveDepartment(homeDept ?? null);
        } else {
          setActiveDepartment(deptList[0] ?? null);
        }
      } catch {
        localStorage.removeItem('infrasetu_token');
        localStorage.removeItem('infrasetu_user');
        setToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }
    initSession();
  }, [token]);

  async function login(email: string, password: string) {
    const res = await apiClient.post('/auth/login', { email, password });
    const { token: newToken, user: loggedInUser } = res.data.data;

    localStorage.setItem('infrasetu_token', newToken);
    localStorage.setItem('infrasetu_user', JSON.stringify(loggedInUser));
    setToken(newToken);
    setUser(loggedInUser);
  }

  function logout() {
    localStorage.removeItem('infrasetu_token');
    localStorage.removeItem('infrasetu_user');
    setToken(null);
    setUser(null);
    setDepartments([]);
    setActiveDepartment(null);
  }

  function hasPermission(perm: string): boolean {
    if (!user) return false;
    if (user.roleCode === 'SUPER_ADMIN') return true;
    return user.permissions.includes(perm);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        departments,
        activeDepartment,
        setActiveDepartment,
        login,
        logout,
        hasPermission,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
