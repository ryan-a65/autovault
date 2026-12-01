import {
  faCalculator,
  faCalendarCheck,
  faCheckCircle,
  faKey,
  faLock,
  faStar,
  faWarehouse,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useState } from "react";
import Header from "../Components/Header";
import LoadingSpinner from "../Components/LoadingSpinner";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Swal from "sweetalert2";
import { addToWishlist } from "../redux/slices/wishlistSlice";
import { addCart } from "../redux/slices/cartSlice";
import { addCarReview, getAllProducts } from "../redux/slices/productSlice";
import {
  bookTestDrive,
  getAvailableSlots,
  MAX_SLOTS_PER_DAY,
  rescheduleTestDrive,
} from "../redux/slices/testDriveSlice";
import { formatINR } from "../utils/formatINR";

function View() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { allProducts, loading } = useSelector((state) => state.productReducer);
  const product = allProducts?.find((item) => String(item.id) === String(id));
  const allGarage = useSelector((state) => state.wishlistReducer);
  const allBookings = useSelector((state) => state.cartReducer);
  const { testDrives, orders } = useSelector((state) => state.testDriveReducer);
  const auth = useSelector((state) => state.authReducer);

  const [driveDate, setDriveDate] = useState("");
  const [reviewForm, setReviewForm] = useState({ reviewerName: "", rating: 5, comment: "" });
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [tenureMonths, setTenureMonths] = useState(60);
  const [interestRate, setInterestRate] = useState(8.9);

  const vehiclePrice = Number(product?.price || 0);
  const downPaymentAmount = Math.round((vehiclePrice * downPaymentPct) / 100);
  const loanPrincipal = Math.max(0, vehiclePrice - downPaymentAmount);
  const monthlyRate = Number(interestRate) / 12 / 100;
  const estimatedEmi =
    loanPrincipal > 0 && monthlyRate > 0
      ? Math.round(
          (loanPrincipal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) /
            (Math.pow(1 + monthlyRate, tenureMonths) - 1)
        )
      : Math.round(loanPrincipal / Math.max(1, tenureMonths));

  useEffect(() => {
    if (allProducts?.length === 0) {
      dispatch(getAllProducts());
    }
  }, [allProducts?.length, dispatch]);

  const inUserGarage =
    auth.role === "user" &&
    allGarage?.some(
      (item) => String(item.carId || item.id) === String(id) && item.userPhone === auth.phone
    );

  const userBookingEntry =
    auth.role === "user" &&
    allBookings?.find(
      (item) => String(item.carId || item.id) === String(id) && item.userPhone === auth.phone
    );
  const approvedOrder = orders?.find(
    (order) =>
      order.status === "Approved" &&
      order.items?.some((item) => String(item.carId || item.id) === String(id))
  );
  const userPendingOrder =
    auth.role === "user" &&
    orders?.find(
      (order) =>
        order.status === "Pending" &&
        order.userPhone === auth.phone &&
        order.items?.some((item) => String(item.carId || item.id) === String(id))
    );

  const isReserved = Boolean(approvedOrder);
  const reservedByCurrentUser =
    auth.role === "user" && approvedOrder && approvedOrder.userPhone === auth.phone;
  const userAlreadyApplied = Boolean(userBookingEntry || userPendingOrder);

  const existingTestDrive =
    auth.role === "user" &&
    testDrives?.find(
      (td) => String(td.carId) === String(id) && td.userPhone === auth.phone
    );

  const todayStr = new Date().toISOString().split("T")[0];
  const freeSlotsForDate = driveDate ? getAvailableSlots(testDrives, id, driveDate) : MAX_SLOTS_PER_DAY;

  const requireCustomerLogin = async (actionText) => {
    const res = await Swal.fire({
      title: "Customer Login Required",
      text: `Please sign in with your name and mobile number to ${actionText}.`,
      icon: "info",
      showCancelButton: true,
      confirmButtonText: "Go to Login",
    });
    if (res.isConfirmed) navigate("/login");
  };

  const handleWishlist = async () => {
    if (!product) return;
    if (auth.role !== "user") {
      await requireCustomerLogin("save vehicles to your Dream Garage");
      return;
    }
    if (isReserved) {
      Swal.fire("Vehicle Reserved", "Reserved vehicles cannot be added to Dream Garage.", "warning");
      return;
    }
    if (inUserGarage) {
      Swal.fire("Already Saved", "This vehicle is already in your Dream Garage.", "info");
      return;
    }
    const res = await dispatch(addToWishlist(product));
    if (addToWishlist.fulfilled.match(res)) {
      Swal.fire(
        "Saved to Dream Garage",
        `${product.title} has been added to your Dream Garage.`,
        "success"
      );
    } else {
      Swal.fire("Notice", res.payload || "Unable to save vehicle.", "info");
    }
  };

  const handleCart = async () => {
    if (!product) return;
    if (auth.role !== "user") {
      await requireCustomerLogin("apply to reserve this vehicle");
      return;
    }
    if (isReserved) {
      Swal.fire("Already Reserved", "This vehicle has already been reserved and approved.", "warning");
      return;
    }
    if (userAlreadyApplied) {
      Swal.fire("Already Applied", "You have already applied to reserve this vehicle.", "info");
      return;
    }
    const res = await dispatch(addCart(product));
    if (addCart.fulfilled.match(res)) {
      Swal.fire("Added to Reservations", `${product.title} added to your Reservation list.`, "success");
    } else {
      Swal.fire("Notice", res.payload || "Unable to reserve vehicle.", "warning");
    }
  };

  const handleTestDriveSubmit = async (e) => {
    e.preventDefault();
    if (!product) return;
    if (auth.role !== "user") {
      await requireCustomerLogin("book a test drive");
      return;
    }
    if (existingTestDrive && existingTestDrive.status !== "Rejected") {
      Swal.fire("Already Booked", "You have already booked a test drive for this vehicle.", "info");
      return;
    }
    if (freeSlotsForDate <= 0) {
      Swal.fire(
        "Slot Full",
        "All 2 slots for this vehicle on the selected date are full. Please choose another date.",
        "warning"
      );
      return;
    }

    if (existingTestDrive && existingTestDrive.status === "Rejected") {
      const res = await dispatch(
        rescheduleTestDrive({
          id: existingTestDrive.id,
          carId: product.id,
          preferredDate: driveDate,
        })
      );
      if (rescheduleTestDrive.fulfilled.match(res)) {
        setDriveDate("");
        Swal.fire(
          "Test Drive Confirmed!",
          `Your test drive for ${product.title} is now confirmed for ${driveDate}.`,
          "success"
        );
      } else {
        Swal.fire("Slot Full", res.payload || "Please choose another date.", "warning");
      }
      return;
    }

    const res = await dispatch(
      bookTestDrive({
        carId: product.id,
        carTitle: product.title,
        carThumbnail: product.thumbnail,
        customerName: auth.name,
        phone: auth.phone,
        preferredDate: driveDate,
      })
    );
    if (bookTestDrive.fulfilled.match(res)) {
      setDriveDate("");
      Swal.fire(
        "Test Drive Confirmed!",
        `Your test drive slot for ${product.title} has been automatically confirmed.`,
        "success"
      );
    } else {
      Swal.fire("Slot Full", res.payload || "Unable to book test drive.", "warning");
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!product) return;
    const updatedReviews = [
      ...(product.reviews || []),
      {
        reviewerName: reviewForm.reviewerName,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment,
      },
    ];
    await dispatch(addCarReview({ id: product.id, reviews: updatedReviews }));
    setReviewForm({ reviewerName: "", rating: 5, comment: "" });
    Swal.fire("Review Added", "Thank you for sharing your feedback!", "success");
  };

  return (
    <>
      <Header />
      <div className="container my-5 pt-5">
        {loading && !product ? (
          <LoadingSpinner text="Loading Vehicle Details..." />
        ) : !product ? (
          <div className="text-center p-5">
            <h3 className="fw-bold">Vehicle not found</h3>
            <Link to="/" className="btn btn-dark mt-3">
              Back to Showroom
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-3 d-flex justify-content-between align-items-center">
              <Link to="/" className="btn btn-outline-warning btn-sm">
                &larr; Back to Showroom
              </Link>
              {isReserved && (
                <span className="badge bg-danger px-3 py-2 fs-6">
                  <FontAwesomeIcon icon={faLock} className="me-2" />
                  {reservedByCurrentUser ? "RESERVED BY YOU" : "VEHICLE RESERVED"}
                </span>
              )}
            </div>

            <div className="row g-4 align-items-start">
              <div className="col-lg-6">
                <div className="card border border-warning border-opacity-25 shadow-sm overflow-hidden">
                  <img
                    className="img-fluid w-100"
                    style={{ maxHeight: "420px", objectFit: "cover" }}
                    src={product.thumbnail}
                    alt={product.title}
                  />
                </div>

                {auth.role !== "admin" && (
                  <div className="d-flex gap-3 mt-4">
                    <button
                      onClick={handleWishlist}
                      disabled={inUserGarage || isReserved}
                      className={`btn flex-grow-1 fw-semibold ${
                        inUserGarage
                          ? "btn-danger"
                          : isReserved
                          ? "btn-secondary"
                          : "btn-outline-light"
                      }`}
                    >
                      <FontAwesomeIcon icon={faWarehouse} className="me-2 text-warning" />
                      {inUserGarage
                        ? "IN DREAM GARAGE"
                        : isReserved
                        ? "UNAVAILABLE"
                        : "SAVE TO DREAM GARAGE"}
                    </button>
                    <button
                      onClick={handleCart}
                      disabled={isReserved || userAlreadyApplied}
                      className={`btn flex-grow-1 fw-bold ${
                        isReserved || userAlreadyApplied ? "btn-secondary" : "btn-warning text-dark"
                      }`}
                    >
                      <FontAwesomeIcon
                        icon={isReserved ? faLock : faKey}
                        className="me-2"
                      />
                      {reservedByCurrentUser
                        ? "RESERVED BY YOU"
                        : isReserved
                        ? "RESERVED"
                        : userAlreadyApplied
                        ? "RESERVATION APPLIED"
                        : "APPLY TO RESERVE"}
                    </button>
                  </div>
                )}

                {/* Book Test Drive Card */}
                {auth.role !== "admin" && (
                  <div className="filter-bar-card p-4 mt-4">
                    <h5 className="fw-bold text-white mb-3">
                      <FontAwesomeIcon icon={faCalendarCheck} className="me-2 text-warning" />
                      Book a Test Drive
                    </h5>

                    {isReserved ? (
                      <div className="alert alert-dark border-danger border-opacity-50 text-light mb-0">
                        <FontAwesomeIcon icon={faLock} className="text-danger me-2" />
                        This vehicle is currently reserved and is not available for test drives.
                      </div>
                    ) : auth.role !== "user" ? (
                      <div className="d-flex justify-content-between align-items-center gap-3">
                        <p className="small text-light opacity-75 mb-0">
                          Sign in with your name and mobile number to request a test drive.
                        </p>
                        <Link to="/login" className="btn btn-warning text-dark btn-sm fw-bold">
                          Customer Login
                        </Link>
                      </div>
                    ) : existingTestDrive && existingTestDrive.status !== "Rejected" ? (
                      <div className="alert alert-dark border-warning border-opacity-50 text-white mb-0">
                        <FontAwesomeIcon icon={faCheckCircle} className="text-warning me-2" />
                        Test drive confirmed for{" "}
                        <strong>{existingTestDrive.preferredDate}</strong> &mdash; Status:{" "}
                        <span className="badge bg-success ms-1">
                          {existingTestDrive.status}
                        </span>
                      </div>
                    ) : (
                      <form onSubmit={handleTestDriveSubmit} className="row g-2">
                        {existingTestDrive?.status === "Rejected" && (
                          <div className="col-12">
                            <div className="alert alert-danger py-2 px-3 small mb-2">
                              <strong>Previous date ({existingTestDrive.preferredDate}) was rejected.</strong>{" "}
                              {existingTestDrive.adminNote ||
                                "Please select another date with a free slot and apply again."}
                            </div>
                          </div>
                        )}
                        <div className="col-md-6">
                          <input
                            type="text"
                            readOnly
                            className="form-control form-control-sm bg-dark text-light border-secondary"
                            value={auth.name}
                          />
                        </div>
                        <div className="col-md-6">
                          <input
                            type="text"
                            readOnly
                            className="form-control form-control-sm bg-dark text-light border-secondary"
                            value={auth.phone}
                          />
                        </div>
                        <div className="col-md-8">
                          <input
                            type="date"
                            required
                            min={todayStr}
                            className="form-control form-control-sm bg-dark text-white border-secondary"
                            value={driveDate}
                            onChange={(e) => setDriveDate(e.target.value)}
                          />
                        </div>
                        <div className="col-md-4">
                          <button
                            type="submit"
                            disabled={Boolean(driveDate) && freeSlotsForDate <= 0}
                            className="btn btn-warning text-dark btn-sm w-100 fw-bold"
                          >
                            {existingTestDrive?.status === "Rejected"
                              ? "Reschedule"
                              : "Book Slot"}
                          </button>
                        </div>
                        {driveDate && (
                          <div className="col-12">
                            <small
                              className={`fw-semibold ${
                                freeSlotsForDate > 0 ? "text-success" : "text-danger"
                              }`}
                            >
                              {freeSlotsForDate > 0
                                ? `${freeSlotsForDate} of ${MAX_SLOTS_PER_DAY} slots available on ${driveDate}`
                                : `Slot full (0/${MAX_SLOTS_PER_DAY} available) on ${driveDate} — please select another date`}
                            </small>
                          </div>
                        )}
                      </form>
                    )}
                  </div>
                )}

                {/* EMI / Finance Calculator */}
                <div className="filter-bar-card p-4 mt-4">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="fw-bold text-white mb-0">
                      <FontAwesomeIcon icon={faCalculator} className="me-2 text-warning" />
                      EMI &amp; Finance Estimator
                    </h5>
                    <span className="badge bg-warning text-dark fw-bold fs-6">
                      {formatINR(estimatedEmi)} / mo
                    </span>
                  </div>
                  <div className="row g-3">
                    <div className="col-12">
                      <div className="d-flex justify-content-between small text-light opacity-75 mb-1">
                        <span>Down Payment ({downPaymentPct}%)</span>
                        <strong className="text-white">{formatINR(downPaymentAmount)}</strong>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={70}
                        step={5}
                        className="form-range"
                        value={downPaymentPct}
                        onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label small text-light opacity-75 mb-1">
                        Tenure (Months)
                      </label>
                      <select
                        className="form-select form-select-sm bg-dark text-white border-secondary"
                        value={tenureMonths}
                        onChange={(e) => setTenureMonths(Number(e.target.value))}
                      >
                        <option value={12}>12 Months</option>
                        <option value={24}>24 Months</option>
                        <option value={36}>36 Months</option>
                        <option value={48}>48 Months</option>
                        <option value={60}>60 Months</option>
                        <option value={72}>72 Months</option>
                      </select>
                    </div>
                    <div className="col-6">
                      <label className="form-label small text-light opacity-75 mb-1">
                        Interest Rate (% p.a.)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="6"
                        max="18"
                        className="form-control form-control-sm bg-dark text-white border-secondary"
                        value={interestRate}
                        onChange={(e) => setInterestRate(e.target.value)}
                      />
                    </div>
                    <div className="col-12 pt-2 border-top border-secondary border-opacity-50 d-flex justify-content-between small">
                      <span className="text-light opacity-75">Loan Amount</span>
                      <strong className="text-warning">{formatINR(loanPrincipal)}</strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-lg-6">
                <span className="badge bg-warning text-dark fw-semibold px-3 py-1 mb-2">
                  {product.category} &bull; {product.year}
                </span>
                <h1 className="luxury-heading fw-bold text-white mb-1">{product.title}</h1>
                <h3 className="fw-bold text-warning mb-3">
                  {formatINR(product.price)}{" "}
                  <small className="fs-6 text-light opacity-75 fw-normal">Price</small>
                </h3>
                <p className="text-light opacity-75">{product.description}</p>

                <div className="row g-2 my-3">
                  <div className="col-6">
                    <div className="spec-chip text-start p-3">
                      <small className="text-light opacity-75 d-block">Brand &amp; Year</small>
                      <strong className="text-white">
                        {product.brand} ({product.year})
                      </strong>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="spec-chip text-start p-3">
                      <small className="text-light opacity-75 d-block">Fuel Type</small>
                      <strong className="text-white">{product.fuelType}</strong>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="spec-chip text-start p-3">
                      <small className="text-light opacity-75 d-block">Transmission</small>
                      <strong className="text-white">{product.transmission}</strong>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="spec-chip text-start p-3">
                      <small className="text-light opacity-75 d-block">Mileage &amp; Power</small>
                      <strong className="text-white">
                        {product.mileage} &bull; {product.horsepower} hp
                      </strong>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="spec-chip text-start p-3">
                      <small className="text-light opacity-75 d-block">Exterior Color</small>
                      <strong className="text-white d-inline-flex align-items-center gap-2">
                        <span
                          className="d-inline-block rounded-circle border border-light border-opacity-50"
                          style={{
                            width: "12px",
                            height: "12px",
                            backgroundColor: product.colorHex || "#94a3b8",
                          }}
                        />
                        {product.color}
                      </strong>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="spec-chip text-start p-3">
                      <small className="text-light opacity-75 d-block">Ownership &amp; RTO</small>
                      <strong className="text-white">
                        {product.ownership || "1st Owner"}
                        {product.registration ? ` • ${product.registration}` : ""}
                      </strong>
                    </div>
                  </div>
                  {product.insurance && (
                    <div className="col-12">
                      <div className="spec-chip text-start p-3">
                        <small className="text-light opacity-75 d-block">Insurance Coverage</small>
                        <strong className="text-white">{product.insurance}</strong>
                      </div>
                    </div>
                  )}
                </div>

                {/* Reviews Section */}
                <h5 className="fw-bold text-white mt-4">Owner &amp; Driver Reviews</h5>
                {product.reviews?.length > 0 ? (
                  product.reviews.map((item, index) => (
                    <div
                      key={index}
                      className="border border-secondary border-opacity-50 rounded p-3 shadow-sm my-2 bg-dark text-white"
                    >
                      <div className="d-flex justify-content-between">
                        <span className="fw-bold">{item.reviewerName}</span>
                        <span>
                          {item.rating} <FontAwesomeIcon icon={faStar} className="text-warning" />
                        </span>
                      </div>
                      <p className="mb-0 text-light opacity-75 small mt-1">{item.comment}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-light opacity-75 small">
                    No reviews yet. Be the first to review this vehicle!
                  </p>
                )}

                <form
                  onSubmit={handleReviewSubmit}
                  className="border border-secondary border-opacity-50 rounded p-3 mt-3 bg-dark text-white"
                >
                  <h6 className="fw-bold mb-2">Leave a Review</h6>
                  <div className="row g-2">
                    <div className="col-md-8">
                      <input
                        type="text"
                        required
                        className="form-control form-control-sm"
                        placeholder="Your Name"
                        value={reviewForm.reviewerName}
                        onChange={(e) =>
                          setReviewForm({ ...reviewForm, reviewerName: e.target.value })
                        }
                      />
                    </div>
                    <div className="col-md-4">
                      <select
                        className="form-select form-select-sm"
                        value={reviewForm.rating}
                        onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                      >
                        <option value={5}>5 Stars</option>
                        <option value={4}>4 Stars</option>
                        <option value={3}>3 Stars</option>
                        <option value={2}>2 Stars</option>
                        <option value={1}>1 Star</option>
                      </select>
                    </div>
                    <div className="col-12">
                      <textarea
                        required
                        rows={2}
                        className="form-control form-control-sm"
                        placeholder="Share your thoughts on this vehicle..."
                        value={reviewForm.comment}
                        onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                      />
                    </div>
                    <div className="col-12 text-end">
                      <button type="submit" className="btn btn-primary btn-sm">
                        Post Review
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

export default View;
