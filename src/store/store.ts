import { configureStore } from "@reduxjs/toolkit";
import filters from "./filtersSlice";

export const makeStore = () => configureStore({ reducer: { filters } });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
