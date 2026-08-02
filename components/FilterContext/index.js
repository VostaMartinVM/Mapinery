import React, { createContext, useContext, useState } from 'react';

const FilterContext = createContext();

export const useFilter = () => {
  const context = useContext(FilterContext);
  if (!context) {
    throw new Error('useFilter must be used within a FilterProvider');
  }
  return context;
};

// visitedFilter: 'unvisited' (default) | 'visited' | 'all'
// selectedFilters: type keys currently selected, ANDed together — a place
// must have every selected type to match. Empty array means no type filter
// ("All").
export const FilterProvider = ({ children }) => {
  const [selectedFilters, setSelectedFilters] = useState([]);
  const [visitedFilter, setVisitedFilter] = useState('unvisited');

  const toggleTypeFilter = (key) => {
    setSelectedFilters((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };
  const clearTypeFilters = () => setSelectedFilters([]);

  return (
    <FilterContext.Provider
      value={{
        selectedFilters,
        toggleTypeFilter,
        clearTypeFilters,
        visitedFilter,
        setVisitedFilter,
      }}
    >
      {children}
    </FilterContext.Provider>
  );
};
