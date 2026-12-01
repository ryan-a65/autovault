import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { api } from "../../services/api";

export const fetchGarage = createAsyncThunk("wishlist/fetchGarage", async () => {
  const result = await api.get("/garage");
  return result.data;
});

export const addToWishlist = createAsyncThunk(
  "wishlist/addToWishlist",
  async (car, { getState, rejectWithValue }) => {
    const state = getState();
    const auth = state.authReducer;
    if (auth.role !== "user") {
      return rejectWithValue("Please sign in as a customer to save vehicles to your Dream Garage.");
    }

    const carIdStr = String(car.id);
    const isReserved = state.testDriveReducer.orders.some(
      (order) =>
        order.status === "Approved" &&
        order.items?.some((item) => String(item.carId || item.id) === carIdStr)
    );
    if (isReserved) {
      return rejectWithValue("This vehicle is already reserved and cannot be added to Dream Garage.");
    }

    const existing = state.wishlistReducer.find(
      (item) => String(item.carId) === carIdStr && item.userPhone === auth.phone
    );
    if (existing) {
      return rejectWithValue("This vehicle is already in your Dream Garage.");
    }

    const payload = {
      ...car,
      id: `${auth.phone}_${carIdStr}`,
      carId: carIdStr,
      userPhone: auth.phone,
    };
    const result = await api.post("/garage", payload);
    return result.data;
  }
);

export const removeWishlistItem = createAsyncThunk("wishlist/removeWishlistItem", async (id) => {
  await api.delete(`/garage/${id}`);
  return id;
});

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState: [],
  reducers: {
    clearGarageState: () => [],
  },
  extraReducers: (builder) => {
    builder.addCase(fetchGarage.fulfilled, (_state, action) => {
      return action.payload;
    });
    builder.addCase(addToWishlist.fulfilled, (state, action) => {
      const existing = state.find((item) => item.id === action.payload.id);
      if (!existing) {
        state.push(action.payload);
      }
    });
    builder.addCase(removeWishlistItem.fulfilled, (state, action) => {
      return state.filter((item) => item.id !== action.payload);
    });
  },
});

export const { clearGarageState } = wishlistSlice.actions;
export default wishlistSlice.reducer;
