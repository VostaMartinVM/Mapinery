import React, {createContext, useContext, useState, useEffect} from "react";
import authService from "../../utils/auth";

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({children}) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  // Firebase mutates the user object in place on profile updates, so the
  // reference never changes — bump a counter to push a re-render through.
  const [, setProfileVersion] = useState(0);

  useEffect(() => {
    const unsubscribe = authService.subscribe((firebaseUser) => {
      setUser(firebaseUser);
      setIsLoading(false);
    });
    return unsubscribe;
  }, []);

  const updateDisplayName = async (name) => {
    await authService.updateDisplayName(name);
    setProfileVersion((v) => v + 1);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isConfigured: authService.isInitialized(),
        hasPasswordProvider: authService.hasPasswordProvider(),
        signUp: authService.signUp.bind(authService),
        signIn: authService.signIn.bind(authService),
        signInWithGoogle: authService.signInWithGoogle.bind(authService),
        signOut: authService.signOut.bind(authService),
        updateDisplayName,
        changePassword: authService.changePassword.bind(authService),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
