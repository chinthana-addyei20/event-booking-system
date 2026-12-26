import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

// Redux holds ONE small thing: the event filters. (Honest note: plain React state
// would also work here. Redux is used to practise it, as the job listing mentions it.)
export interface FiltersState {
  search: string;
  category: string;
  maxPrice: number | null;
  onlyAvailable: boolean;
}

const initialState: FiltersState = { search: "", category: "", maxPrice: null, onlyAvailable: false };

const filtersSlice = createSlice({
  name: "filters",
  initialState,
  reducers: {
    setSearch(state, action: PayloadAction<string>) {
      state.search = action.payload;
    },
    setCategory(state, action: PayloadAction<string>) {
      state.category = action.payload;
    },
    setMaxPrice(state, action: PayloadAction<number | null>) {
      state.maxPrice = action.payload;
    },
    setOnlyAvailable(state, action: PayloadAction<boolean>) {
      state.onlyAvailable = action.payload;
    },
    resetFilters: () => initialState,
  },
});

export const { setSearch, setCategory, setMaxPrice, setOnlyAvailable, resetFilters } = filtersSlice.actions;
export default filtersSlice.reducer;
