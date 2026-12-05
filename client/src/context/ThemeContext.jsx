import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

const ThemeContext =
  createContext(null);

export function ThemeProvider({
  children
}) {
  const [theme, setTheme] =
    useState("dark");

  useEffect(() => {
    document.documentElement.classList.remove("light");
    document.documentElement.classList.add("dark");

    localStorage.setItem(
      "career-planner-theme",
      "dark"
    );
  }, [theme]);

  const toggleTheme = () => {
    setTheme("dark");
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(
    ThemeContext
  );
}