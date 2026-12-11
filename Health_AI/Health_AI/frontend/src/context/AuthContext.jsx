import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isGuest, setIsGuest] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('healthai_session');
    if (saved) {
      const session = JSON.parse(saved);
      if (session.isGuest) {
        setIsGuest(true);
      } else {
        setUser(session.user);
      }
    }
  }, []);

  const signup = (name, email, password) => {
    const users = JSON.parse(localStorage.getItem('healthai_users') || '{}');
    if (users[email]) return { error: 'Email already registered' };
    const newUser = { name, email, createdAt: new Date().toISOString() };
    users[email] = { ...newUser, password };
    localStorage.setItem('healthai_users', JSON.stringify(users));
    setUser(newUser);
    setIsGuest(false);
    localStorage.setItem('healthai_session', JSON.stringify({ user: newUser }));
    return { success: true };
  };

  const login = (email, password) => {
    const users = JSON.parse(localStorage.getItem('healthai_users') || '{}');
    const found = users[email];
    if (!found) return { error: 'No account found with this email' };
    if (found.password !== password) return { error: 'Incorrect password' };
    const { password: _, ...userData } = found;
    setUser(userData);
    setIsGuest(false);
    localStorage.setItem('healthai_session', JSON.stringify({ user: userData }));
    return { success: true };
  };

  const enterGuest = () => {
    setUser(null);
    setIsGuest(true);
    localStorage.setItem('healthai_session', JSON.stringify({ isGuest: true }));
  };

  const logout = () => {
    setUser(null);
    setIsGuest(false);
    localStorage.removeItem('healthai_session');
  };

  const savePrediction = (prediction) => {
    if (!user) return;
    const key = `healthai_history_${user.email}`;
    const history = JSON.parse(localStorage.getItem(key) || '[]');
    history.unshift({ ...prediction, date: new Date().toISOString(), id: Date.now() });
    localStorage.setItem(key, JSON.stringify(history));
  };

  const getHistory = () => {
    if (!user) return [];
    const key = `healthai_history_${user.email}`;
    return JSON.parse(localStorage.getItem(key) || '[]');
  };

  return (
    <AuthContext.Provider value={{ user, isGuest, isAuthenticated: !!user || isGuest, signup, login, logout, enterGuest, savePrediction, getHistory }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
