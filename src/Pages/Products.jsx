import { useEffect, useState } from "react";
import Card from "react-bootstrap/Card";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { getAllProducts, resetFilters, setFilter } from "../redux/slices/productSlice";
import { addToWishlist, removeWishlistItem } from "../redux/slices/wishlistSlice";
import Header from "../Components/Header";
import LoadingSpinner from "../Components/LoadingSpinner";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faBackward,
  faBolt,
  faForward,
  faGasPump,
  faGaugeHigh,
  faLock,
  faRotateLeft,
  faShieldHalved,
  faWarehouse,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import { formatINR } from "../utils/formatINR";

const CATEGORIES = ["All", "SUV", "Sedan", "Electric", "Sports", "Truck"];
const FUEL_TYPES = ["All", "Petrol", "Hybrid", "Electric"];

function Products() {
  const { loading, allProducts, filters, error } = useSelector((state) => state.productReducer);
  const allGarage = useSelector((state) => state.wishlistReducer);
  const { orders } = useSelector((state) => state.testDriveReducer);
  const auth = useSelector((state) => state.authReducer);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const isCarReserved = (carId) => {
    const idStr = String(carId);
    return orders?.some(
      (order) =>
        order.status === "Approved" &&
        order.items?.some((item) => String(item.carId || item.id) === idStr)
    );
  };

  const filteredByAvailability = filters.availableOnly
    ? allProducts?.filter((car) => !isCarReserved(car.id))
    : allProducts;

  const [currentPage, setCurrentPage] = useState(1);
  const productPerPage = 6;
  const totalPages = Math.ceil((filteredByAvailability?.length || 0) / productPerPage);
  const safeCurrentPage = totalPages > 0 ? Math.min(currentPage, totalPages) : 1;
  const currentPageLastIndex = safeCurrentPage * productPerPage;
  const currentPageFirstIndex = currentPageLastIndex - productPerPage;
  const visibleProductArray = filteredByAvailability?.slice(
    currentPageFirstIndex,
    currentPageLastIndex
  );

  const navigateNextPage = () => {
    if (safeCurrentPage < totalPages) {
      setCurrentPage(safeCurrentPage + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const navigatePrevPage = () => {
    if (safeCurrentPage > 1) {
      setCurrentPage(safeCurrentPage - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  useEffect(() => {
    dispatch(getAllProducts());
  }, [dispatch]);

  const getGarageEntry = (carId) => {
    if (auth.role !== "user") return null;
    return allGarage?.find(
      (item) => String(item.carId || item.id) === String(carId) && item.userPhone === auth.phone
    );
  };

  const toggleGarage = async (car) => {
    if (auth.role !== "user") {
      const res = await Swal.fire({
        title: "Customer Login Required",
        text: "Please sign in with your mobile number and password to save vehicles to your Dream Garage.",
        icon: "info",
        showCancelButton: true,
        confirmButtonText: "Go to Login",
      });
      if (res.isConfirmed) navigate("/login");
      return;
    }

    if (isCarReserved(car.id)) {
      Swal.fire("Vehicle Reserved", "Reserved vehicles cannot be added to Dream Garage.", "warning");
      return;
    }

    const existing = getGarageEntry(car.id);
    if (existing) {
      await dispatch(removeWishlistItem(existing.id));
    } else {
      const res = await dispatch(addToWishlist(car));
      if (addToWishlist.fulfilled.match(res)) {
        Swal.fire({
          title: "Saved to Dream Garage",
          text: `${car.title} added to your Dream Garage.`,
          icon: "success",
          timer: 1500,
          showConfirmButton: false,
        });
      }
    }
  };

  return (
    <>
      <Header insideProduct={true} />

      <div className="hero-banner text-white pt-5 pb-5 mt-5">
        <div className="container py-4">
          <div className="row align-items-center g-4">
            <div className="col-lg-8">
              <span className="badge bg-warning text-dark px-3 py-2 rounded-pill fw-semibold mb-3">
                AUTOVAULT CERTIFIED PRE-OWNED
              </span>
              <h1 className="luxury-heading fw-bold display-5 mb-3">
                Curated Pre-Owned Luxury &amp; Performance Cars
              </h1>
              <p className="text-light opacity-75 fs-6 mb-4" style={{ maxWidth: "620px" }}>
                Every vehicle in our showroom is low-mileage, single-owner verified, 150-point
                inspected, and priced transparently to drive home today.
              </p>
              <div className="d-flex flex-wrap gap-4 small text-warning fw-semibold">
                <span>
                  <FontAwesomeIcon icon={faShieldHalved} className="me-2" />
                  150-Point Certified
                </span>
                <span>
                  <FontAwesomeIcon icon={faBolt} className="me-2" />
                  Instant Online Reservation
                </span>
                <span>
                  <FontAwesomeIcon icon={faWarehouse} className="me-2" />
                  Concierge Delivery
                </span>
              </div>
            </div>
            <div className="col-lg-4 text-lg-end">
              {auth.role === "admin" ? (
                <Link to="/manage" className="btn btn-outline-warning px-4 py-2 fw-semibold">
                  + Manage Inventory
                </Link>
              ) : auth.role === "guest" ? (
                <Link to="/login" className="btn btn-warning text-dark px-4 py-2 fw-bold">
                  Sign In to Reserve / Test Drive
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="container my-4">
        <div className="filter-bar-card p-3 p-md-4 mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-3 border-bottom border-secondary border-opacity-50">
            <div className="d-flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
                const active = filters.category === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => {
                      dispatch(setFilter({ category: cat }));
                      setCurrentPage(1);
                    }}
                    className={`btn category-pill ${
                      active ? "btn-warning text-dark" : "btn-outline-light border-opacity-25"
                    }`}
                  >
                    {cat === "All" ? "All Vehicles" : cat}
                  </button>
                );
              })}
            </div>
            <span className="small text-warning fw-semibold">
              Showing {filteredByAvailability?.length || 0} vehicles
            </span>
          </div>

          <div className="row g-3 align-items-end">
            <div className="col-md-3">
              <label className="form-label small fw-bold text-light opacity-75 mb-1">
                Powertrain / Fuel
              </label>
              <select
                className="form-select form-select-sm bg-dark text-white border-secondary"
                value={filters.fuelType}
                onChange={(e) => {
                  dispatch(setFilter({ fuelType: e.target.value }));
                  setCurrentPage(1);
                }}
              >
                {FUEL_TYPES.map((fuel) => (
                  <option key={fuel} value={fuel}>
                    {fuel === "All" ? "All Fuel Types" : fuel}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-bold text-light opacity-75 mb-1">
                Budget Range
              </label>
              <select
                className="form-select form-select-sm bg-dark text-white border-secondary"
                value={filters.budget || "All"}
                onChange={(e) => {
                  dispatch(setFilter({ budget: e.target.value }));
                  setCurrentPage(1);
                }}
              >
                <option value="All">All Budgets</option>
                <option value="under20">Under ₹20 Lakhs</option>
                <option value="20to40">₹20L – ₹40 Lakhs</option>
                <option value="above40">Above ₹40 Lakhs</option>
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-bold text-light opacity-75 mb-1">
                Sort Inventory
              </label>
              <select
                className="form-select form-select-sm bg-dark text-white border-secondary"
                value={filters.sortBy}
                onChange={(e) => dispatch(setFilter({ sortBy: e.target.value }))}
              >
                <option value="default">Featured Selection</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="year-desc">Newest Model Year</option>
              </select>
            </div>
            <div className="col-md-3 d-flex justify-content-md-end align-items-center gap-3">
              <div className="form-check form-switch mb-0">
                <input
                  id="availableOnlySwitch"
                  className="form-check-input"
                  type="checkbox"
                  checked={Boolean(filters.availableOnly)}
                  onChange={(e) => {
                    dispatch(setFilter({ availableOnly: e.target.checked }));
                    setCurrentPage(1);
                  }}
                />
                <label className="form-check-label small text-light" htmlFor="availableOnlySwitch">
                  Available Only
                </label>
              </div>
              <button
                onClick={() => {
                  dispatch(resetFilters());
                  setCurrentPage(1);
                }}
                className="btn btn-outline-warning btn-sm px-3"
              >
                <FontAwesomeIcon icon={faRotateLeft} className="me-1" /> Reset
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner text="Loading Showroom Inventory..." />
        ) : error ? (
          <div className="alert alert-danger text-center fw-semibold">{error}</div>
        ) : (
          <div className="row g-4">
            {filteredByAvailability.length > 0 ? (
              visibleProductArray.map((car) => {
                const saved = Boolean(getGarageEntry(car.id));
                const reserved = isCarReserved(car.id);
                return (
                  <div key={car.id} className="col-12 col-md-6 col-lg-4">
                    <Card className="h-100 shadow-sm car-card">
                      <div className="car-card-media">
                        <Card.Img
                          className="car-card-img"
                          variant="top"
                          src={car.thumbnail}
                          alt={car.title}
                        />
                        <div className="car-card-overlay" />
                        <div className="position-absolute top-0 start-0 m-3 d-flex flex-wrap gap-2">
                          <span className="badge bg-dark bg-opacity-75 border border-secondary px-2 py-1">
                            {car.year}
                          </span>
                          <span className="badge bg-warning text-dark fw-semibold px-2 py-1">
                            {car.category}
                          </span>
                          {reserved && (
                            <span className="badge bg-danger px-2 py-1 fw-bold">
                              <FontAwesomeIcon icon={faLock} className="me-1" /> RESERVED
                            </span>
                          )}
                        </div>
                        {auth.role !== "admin" && !reserved && (
                          <button
                            onClick={() => toggleGarage(car)}
                            title={saved ? "Remove from Dream Garage" : "Save to Dream Garage"}
                            className={`btn btn-sm position-absolute top-0 end-0 m-3 rounded-circle ${
                              saved ? "btn-danger" : "btn-dark bg-opacity-75 text-white border-secondary"
                            }`}
                            style={{ width: "34px", height: "34px" }}
                          >
                            <FontAwesomeIcon icon={faWarehouse} />
                          </button>
                        )}
                        <div className="position-absolute bottom-0 start-0 m-3 text-white">
                          <small className="text-warning fw-semibold text-uppercase" style={{ letterSpacing: "0.08em" }}>
                            {car.brand}
                          </small>
                        </div>
                      </div>

                      <Card.Body className="d-flex flex-column justify-content-between p-4">
                        <div>
                          <Card.Title className="fs-5 fw-bold text-white mb-1">{car.title}</Card.Title>
                          <div className="d-flex align-items-center gap-2 small text-light opacity-75 mb-2">
                            <span
                              className="d-inline-block rounded-circle border border-light border-opacity-50"
                              style={{
                                width: "11px",
                                height: "11px",
                                backgroundColor: car.colorHex || "#94a3b8",
                              }}
                            />
                            <span>{car.color}</span>
                            {car.ownership && <span>&bull; {car.ownership}</span>}
                          </div>
                          <p className="text-light opacity-75 small mb-3" style={{ minHeight: "38px" }}>
                            {car.description?.slice(0, 82)}...
                          </p>
                          <div className="row g-2 mb-3">
                            <div className="col-4">
                              <div className="spec-chip">
                                <FontAwesomeIcon icon={faBolt} className="text-warning me-1" />
                                {car.horsepower} hp
                              </div>
                            </div>
                            <div className="col-4">
                              <div className="spec-chip">
                                <FontAwesomeIcon icon={faGasPump} className="text-info me-1" />
                                {car.fuelType}
                              </div>
                            </div>
                            <div className="col-4">
                              <div className="spec-chip">
                                <FontAwesomeIcon icon={faGaugeHigh} className="text-success me-1" />
                                {car.mileage}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="d-flex justify-content-between align-items-center pt-3 border-top border-secondary border-opacity-50">
                          <div>
                            <small className="text-light opacity-50 d-block" style={{ fontSize: "0.7rem" }}>
                              PRICE
                            </small>
                            <span className="fw-bold text-warning fs-5">
                              {formatINR(car.price)}
                            </span>
                          </div>
                          <Link
                            to={`/products/${car.id}`}
                            className="btn btn-warning text-dark btn-sm px-3 py-2 fw-bold"
                          >
                            Inspect <FontAwesomeIcon icon={faArrowRight} className="ms-1" />
                          </Link>
                        </div>
                      </Card.Body>
                    </Card>
                  </div>
                );
              })
            ) : (
              <div className="text-center p-5 fw-bolder text-muted">
                No vehicles match your search or filters.
              </div>
            )}
          </div>
        )}

        {totalPages > 0 && (
          <div className="d-flex justify-content-center align-items-center gap-3 my-5 fw-bold text-light">
            <button
              onClick={navigatePrevPage}
              disabled={safeCurrentPage === 1}
              className="btn btn-outline-warning btn-sm px-3"
            >
              <FontAwesomeIcon icon={faBackward} />
            </button>
            <span className="small text-uppercase" style={{ letterSpacing: "0.08em" }}>
              Page {safeCurrentPage} of {totalPages}
            </span>
            <button
              onClick={navigateNextPage}
              disabled={safeCurrentPage === totalPages}
              className="btn btn-outline-warning btn-sm px-3"
            >
              <FontAwesomeIcon icon={faForward} />
            </button>
          </div>
        )}
      </div>
    </>
  );
}

export default Products;
