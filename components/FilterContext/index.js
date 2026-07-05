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
export const FilterProvider = ({ children }) => {
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [visitedFilter, setVisitedFilter] = useState('unvisited');

  return (
    <FilterContext.Provider
      value={{
        selectedFilter,
        setSelectedFilter,
        visitedFilter,
        setVisitedFilter,
      }}
    >
      {children}
    </FilterContext.Provider>
  );
};
