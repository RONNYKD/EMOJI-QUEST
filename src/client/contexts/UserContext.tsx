import React, { createContext, useContext, useEffect, useState } from 'react';

interface UserContextType {
  username: string | null;
  isLoading: boolean;
}

const UserContext = createContext<UserContextType>({ username: null, isLoading: true });

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [username, setUsername] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchUsername = async () => {
      try {
        const response = await fetch('/api/init');
        if (response.ok) {
          const data = await response.json();
          setUsername(data.username || 'anonymous');
        } else {
          setUsername('anonymous');
        }
      } catch {
        setUsername('anonymous');
      } finally {
        setIsLoading(false);
      }
    };

    fetchUsername();
  }, []);

  return (
    <UserContext.Provider value={{ username, isLoading }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => useContext(UserContext);
