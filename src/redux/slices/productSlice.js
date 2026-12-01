import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { api } from "../../services/api";

export const getAllProducts = createAsyncThunk("products/getAllProducts", async () => {
  const result = await api.get("/cars");
  return result.data;
});

export const addCar = createAsyncThunk("products/addCar", async (carData) => {
  const result = await api.post("/cars", carData);
  return result.data;
});

export const updateCar = createAsyncThunk("products/updateCar", async ({ id, data }) => {
  const result = await api.patch(`/cars/${id}`, data);
  return result.data;
});

export const deleteCar = createAsyncThunk("products/deleteCar", async (id) => {
  await api.delete(`/cars/${id}`);
  return id;
});

export const addCarReview = createAsyncThunk("products/addCarReview", async ({ id, reviews }) => {
  const result = await api.patch(`/cars/${id}`, { reviews });
  return result.data;
});

const applyFilters = (cars, { search, category, fuelType, budget, sortBy }) => {
  let filtered = [...cars];

  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }

  if (category && category !== "All") {
    filtered = filtered.filter((item) => item.category === category);
  }

  if (fuelType && fuelType !== "All") {
    filtered = filtered.filter((item) => item.fuelType === fuelType);
  }

  if (budget === "under20") {
    filtered = filtered.filter((item) => Number(item.price) < 2000000);
  } else if (budget === "20to40") {
    filtered = filtered.filter(
      (item) => Number(item.price) >= 2000000 && Number(item.price) <= 4000000
    );
  } else if (budget === "above40") {
    filtered = filtered.filter((item) => Number(item.price) > 4000000);
  }

  if (sortBy === "price-asc") {
    filtered.sort((a, b) => a.price - b.price);
  } else if (sortBy === "price-desc") {
    filtered.sort((a, b) => b.price - a.price);
  } else if (sortBy === "year-desc") {
    filtered.sort((a, b) => b.year - a.year);
  }

  return filtered;
};

const productSlice = createSlice({
  name: "products",
  initialState: {
    loading: true,
    allProducts: [],
    dummyAllProducts: [],
    filters: {
      search: "",
      category: "All",
      fuelType: "All",
      budget: "All",
      availableOnly: false,
      sortBy: "default",
    },
    error: "",
  },
  reducers: {
    searchProduct: (state, action) => {
      state.filters.search = action.payload;
      state.allProducts = applyFilters(state.dummyAllProducts, state.filters);
    },
    setFilter: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
      state.allProducts = applyFilters(state.dummyAllProducts, state.filters);
    },
    resetFilters: (state) => {
      state.filters = {
        search: "",
        category: "All",
        fuelType: "All",
        budget: "All",
        availableOnly: false,
        sortBy: "default",
      };
      state.allProducts = [...state.dummyAllProducts];
    },
  },
  extraReducers: (builder) => {
    builder.addCase(getAllProducts.pending, (state) => {
      state.loading = true;
      state.error = "";
    });
    builder.addCase(getAllProducts.fulfilled, (state, action) => {
      state.loading = false;
      state.dummyAllProducts = action.payload;
      state.allProducts = applyFilters(action.payload, state.filters);
      state.error = "";
    });
    builder.addCase(getAllProducts.rejected, (state) => {
      state.loading = false;
      state.allProducts = [];
      state.dummyAllProducts = [];
      state.error = "Unable to connect to JSON Server. Make sure `npm run server` is running on port 3000.";
    });
    builder.addCase(addCar.fulfilled, (state, action) => {
      state.dummyAllProducts.push(action.payload);
      state.allProducts = applyFilters(state.dummyAllProducts, state.filters);
    });
    builder.addCase(updateCar.fulfilled, (state, action) => {
      state.dummyAllProducts = state.dummyAllProducts.map((car) =>
        car.id === action.payload.id ? action.payload : car
      );
      state.allProducts = applyFilters(state.dummyAllProducts, state.filters);
    });
    builder.addCase(deleteCar.fulfilled, (state, action) => {
      state.dummyAllProducts = state.dummyAllProducts.filter((car) => car.id !== action.payload);
      state.allProducts = applyFilters(state.dummyAllProducts, state.filters);
    });
    builder.addCase(addCarReview.fulfilled, (state, action) => {
      state.dummyAllProducts = state.dummyAllProducts.map((car) =>
        car.id === action.payload.id ? action.payload : car
      );
      state.allProducts = applyFilters(state.dummyAllProducts, state.filters);
    });
  },
});

export const { searchProduct, setFilter, resetFilters } = productSlice.actions;
export default productSlice.reducer;
