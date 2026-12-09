import { configureStore } from "@reduxjs/toolkit";
import authReducer from "@/slices/auth";
import leadsReducer from "@/slices/leads";
import propertiesReducer from "@/slices/properties";
import rentalsReducer from "@/slices/rentals";
import visitsReducer from "@/slices/visits";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    leads: leadsReducer,
    properties: propertiesReducer,
    rentals: rentalsReducer,
    visits: visitsReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
