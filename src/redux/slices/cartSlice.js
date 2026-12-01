import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { api } from "../../services/api";

export const fetchBookings = createAsyncThunk("cart/fetchBookings", async () => {
  const result = await api.get("/bookings");
  return result.data;
});

export const addCart = createAsyncThunk(
  "cart/addCart",
  async (car, { getState, rejectWithValue }) => {
    const state = getState();
    const auth = state.authReducer;
    if (auth.role !== "user") {
      return rejectWithValue("Please sign in as a customer to apply for a reservation.");
    }

    const carIdStr = String(car.id);
    const alreadyApproved = state.testDriveReducer.orders.some(
      (order) =>
        order.status === "Approved" &&
        order.items?.some((item) => String(item.carId || item.id) === carIdStr)
    );
    if (alreadyApproved) {
      return rejectWithValue("This vehicle has already been reserved and approved.");
    }

    const alreadyInUserCart = state.cartReducer.some(
      (item) => String(item.carId || item.id) === carIdStr && item.userPhone === auth.phone
    );
    if (alreadyInUserCart) {
      return rejectWithValue("You have already added this vehicle to your reservation list.");
    }

    const payload = {
      ...car,
      id: `${auth.phone}_${carIdStr}`,
      carId: carIdStr,
      userPhone: auth.phone,
      userName: auth.name,
      quantity: 1,
      totalPrice: Number(car.price),
    };
    const result = await api.post("/bookings", payload);
    return result.data;
  }
);

export const removeCartItem = createAsyncThunk("cart/removeCartItem", async (id) => {
  await api.delete(`/bookings/${id}`);
  return id;
});

export const emptyCart = createAsyncThunk("cart/emptyCart", async (_arg, { getState }) => {
  const state = getState();
  const auth = state.authReducer;
  const userItems = state.cartReducer.filter((item) => item.userPhone === auth.phone);
  await Promise.all(userItems.map((item) => api.delete(`/bookings/${item.id}`)));
  return auth.phone;
});

export const placeOrder = createAsyncThunk("cart/placeOrder", async (orderData, { dispatch }) => {
  const result = await api.post("/orders", {
    ...orderData,
    status: "Pending",
  });
  await dispatch(emptyCart());
  return result.data;
});

const cartSlice = createSlice({
  name: "cart",
  initialState: [],
  reducers: {
    clearBookingsState: () => [],
  },
  extraReducers: (builder) => {
    builder.addCase(fetchBookings.fulfilled, (_state, action) => {
      return action.payload;
    });
    builder.addCase(addCart.fulfilled, (state, action) => {
      const existing = state.find((item) => item.id === action.payload.id);
      if (!existing) {
        state.push(action.payload);
      }
    });
    builder.addCase(removeCartItem.fulfilled, (state, action) => {
      return state.filter((item) => item.id !== action.payload);
    });
    builder.addCase(emptyCart.fulfilled, (state, action) => {
      return state.filter((item) => item.userPhone !== action.payload);
    });
  },
});

export const { clearBookingsState } = cartSlice.actions;
export default cartSlice.reducer;
