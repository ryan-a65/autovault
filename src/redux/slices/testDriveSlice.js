import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { api } from "../../services/api";
import { clearGarageState } from "./wishlistSlice";
import { clearBookingsState, placeOrder } from "./cartSlice";

export const MAX_SLOTS_PER_DAY = 2;

export const getAvailableSlots = (testDrives, carId, date) => {
  if (!date) return MAX_SLOTS_PER_DAY;
  const taken = testDrives.filter(
    (td) =>
      String(td.carId) === String(carId) &&
      td.preferredDate === date &&
      td.status === "Approved"
  ).length;
  return Math.max(0, MAX_SLOTS_PER_DAY - taken);
};

export const fetchTestDrives = createAsyncThunk("testDrives/fetchTestDrives", async () => {
  const result = await api.get("/testDrives");
  return result.data;
});

export const bookTestDrive = createAsyncThunk(
  "testDrives/bookTestDrive",
  async (driveData, { getState, rejectWithValue }) => {
    const state = getState();
    const auth = state.authReducer;
    if (auth.role !== "user") {
      return rejectWithValue("Please sign in as a customer to book a test drive.");
    }

    const isCarReserved = state.testDriveReducer.orders.some(
      (order) =>
        order.status === "Approved" &&
        order.items?.some((item) => String(item.carId || item.id) === String(driveData.carId))
    );
    if (isCarReserved) {
      return rejectWithValue("This vehicle is already reserved and is not available for test drives.");
    }

    const existing = state.testDriveReducer.testDrives.find(
      (td) => String(td.carId) === String(driveData.carId) && td.userPhone === auth.phone
    );
    if (existing) {
      return rejectWithValue("You have already requested a test drive for this vehicle.");
    }

    const freeSlots = getAvailableSlots(
      state.testDriveReducer.testDrives,
      driveData.carId,
      driveData.preferredDate
    );
    if (freeSlots <= 0) {
      return rejectWithValue(
        "All 2 test drive slots for this vehicle on the selected date are full. Please choose another date."
      );
    }

    const result = await api.post("/testDrives", {
      ...driveData,
      userPhone: auth.phone,
      status: "Approved",
      adminNote: "",
    });
    return result.data;
  }
);

export const rescheduleTestDrive = createAsyncThunk(
  "testDrives/rescheduleTestDrive",
  async ({ id, carId, preferredDate }, { getState, rejectWithValue }) => {
    const state = getState();
    const isCarReserved = state.testDriveReducer.orders.some(
      (order) =>
        order.status === "Approved" &&
        order.items?.some((item) => String(item.carId || item.id) === String(carId))
    );
    if (isCarReserved) {
      return rejectWithValue("This vehicle is already reserved and is not available for test drives.");
    }
    const freeSlots = getAvailableSlots(state.testDriveReducer.testDrives, carId, preferredDate);
    if (freeSlots <= 0) {
      return rejectWithValue(
        "All 2 test drive slots for this vehicle on the selected date are full. Please choose another date."
      );
    }
    const result = await api.patch(`/testDrives/${id}`, {
      preferredDate,
      status: "Approved",
      adminNote: "",
    });
    return result.data;
  }
);

export const updateTestDriveStatus = createAsyncThunk(
  "testDrives/updateTestDriveStatus",
  async ({ id, status, adminNote = "" }) => {
    const result = await api.patch(`/testDrives/${id}`, { status, adminNote });
    return result.data;
  }
);

export const cancelTestDrive = createAsyncThunk("testDrives/cancelTestDrive", async (id) => {
  await api.delete(`/testDrives/${id}`);
  return id;
});

export const fetchOrders = createAsyncThunk("testDrives/fetchOrders", async () => {
  const result = await api.get("/orders");
  return result.data;
});

export const fetchCustomers = createAsyncThunk("testDrives/fetchCustomers", async () => {
  const result = await api.get("/customers");
  return result.data;
});

export const updateOrderStatus = createAsyncThunk(
  "testDrives/updateOrderStatus",
  async ({ id, status }, { getState, dispatch }) => {
    const result = await api.patch(`/orders/${id}`, { status });
    const updatedOrder = result.data;
    let cancelledOrderIds = [];
    let cancelledDriveIds = [];

    if (status === "Approved") {
      const state = getState();
      const approvedCarIds = new Set(
        (updatedOrder.items || []).map((item) => String(item.carId || item.id))
      );

      // Cancel all other pending reservation requests for the same vehicle(s)
      const competingOrders = state.testDriveReducer.orders.filter(
        (o) =>
          o.id !== updatedOrder.id &&
          (o.status || "Pending") === "Pending" &&
          o.items?.some((item) => approvedCarIds.has(String(item.carId || item.id)))
      );

      await Promise.all(
        competingOrders.map((o) => api.patch(`/orders/${o.id}`, { status: "Cancelled" }))
      );
      cancelledOrderIds = competingOrders.map((o) => o.id);

      // Auto-cancel active test drives for the reserved vehicle(s)
      const activeDrives = state.testDriveReducer.testDrives.filter(
        (td) =>
          approvedCarIds.has(String(td.carId)) &&
          td.status !== "Cancelled" &&
          td.status !== "Rejected"
      );
      await Promise.all(
        activeDrives.map((td) =>
          api.patch(`/testDrives/${td.id}`, {
            status: "Cancelled",
            adminNote: "Vehicle has been reserved and is no longer available for test drives.",
          })
        )
      );
      cancelledDriveIds = activeDrives.map((td) => td.id);

      // Clear any active cart bookings for the approved vehicle(s)
      const staleBookings = state.cartReducer.filter((b) =>
        approvedCarIds.has(String(b.carId || b.id))
      );
      await Promise.all(staleBookings.map((b) => api.delete(`/bookings/${b.id}`)));
      if (staleBookings.length > 0) {
        dispatch(clearBookingsState());
        const remaining = await api.get("/bookings");
        if (remaining.data.length > 0) {
          const { fetchBookings } = await import("./cartSlice");
          dispatch(fetchBookings());
        }
      }
    }

    return { updatedOrder, cancelledOrderIds, cancelledDriveIds };
  }
);

export const resetAllDealershipData = createAsyncThunk(
  "testDrives/resetAllDealershipData",
  async (_arg, { dispatch }) => {
    const [garageRes, bookingsRes, drivesRes, ordersRes] = await Promise.all([
      api.get("/garage"),
      api.get("/bookings"),
      api.get("/testDrives"),
      api.get("/orders"),
    ]);

    await Promise.all([
      ...garageRes.data.map((i) => api.delete(`/garage/${i.id}`)),
      ...bookingsRes.data.map((i) => api.delete(`/bookings/${i.id}`)),
      ...drivesRes.data.map((i) => api.delete(`/testDrives/${i.id}`)),
      ...ordersRes.data.map((i) => api.delete(`/orders/${i.id}`)),
    ]);

    dispatch(clearGarageState());
    dispatch(clearBookingsState());
    return [];
  }
);

const testDriveSlice = createSlice({
  name: "testDrives",
  initialState: {
    testDrives: [],
    orders: [],
    customers: [],
  },
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(fetchTestDrives.fulfilled, (state, action) => {
      state.testDrives = action.payload;
    });
    builder.addCase(bookTestDrive.fulfilled, (state, action) => {
      state.testDrives.push(action.payload);
    });
    builder.addCase(rescheduleTestDrive.fulfilled, (state, action) => {
      state.testDrives = state.testDrives.map((item) =>
        item.id === action.payload.id ? action.payload : item
      );
    });
    builder.addCase(updateTestDriveStatus.fulfilled, (state, action) => {
      state.testDrives = state.testDrives.map((item) =>
        item.id === action.payload.id ? action.payload : item
      );
    });
    builder.addCase(cancelTestDrive.fulfilled, (state, action) => {
      state.testDrives = state.testDrives.filter((item) => item.id !== action.payload);
    });
    builder.addCase(fetchOrders.fulfilled, (state, action) => {
      state.orders = action.payload;
    });
    builder.addCase(fetchCustomers.fulfilled, (state, action) => {
      state.customers = action.payload;
    });
    builder.addCase(placeOrder.fulfilled, (state, action) => {
      state.orders.push(action.payload);
    });
    builder.addCase(updateOrderStatus.fulfilled, (state, action) => {
      const { updatedOrder, cancelledOrderIds, cancelledDriveIds } = action.payload;
      state.orders = state.orders.map((order) => {
        if (order.id === updatedOrder.id) return updatedOrder;
        if (cancelledOrderIds.includes(order.id)) return { ...order, status: "Cancelled" };
        return order;
      });
      if (cancelledDriveIds?.length > 0) {
        state.testDrives = state.testDrives.map((td) =>
          cancelledDriveIds.includes(td.id)
            ? {
                ...td,
                status: "Cancelled",
                adminNote: "Vehicle has been reserved and is no longer available for test drives.",
              }
            : td
        );
      }
    });
    builder.addCase(resetAllDealershipData.fulfilled, (state) => {
      state.testDrives = [];
      state.orders = [];
    });
  },
});

export default testDriveSlice.reducer;
