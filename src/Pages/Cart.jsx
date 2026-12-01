import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "../Components/Header";
import { useDispatch, useSelector } from "react-redux";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faKey, faShieldHalved, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import { emptyCart, placeOrder, removeCartItem } from "../redux/slices/cartSlice";
import Swal from "sweetalert2";
import { formatINR } from "../utils/formatINR";

function Cart() {
  const allBookings = useSelector((state) => state.cartReducer);
  const auth = useSelector((state) => state.authReducer);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [buyerEmail, setBuyerEmail] = useState("");

  const userBookings =
    auth.role === "user" ? allBookings.filter((item) => item.userPhone === auth.phone) : [];

  const totalUnits = userBookings.length;
  const totalAmount = userBookings.reduce((sum, item) => sum + Number(item.totalPrice), 0);
  const refundableDeposit = totalUnits * 25000;

  const handleCheckout = async (e) => {
    e.preventDefault();
    await dispatch(
      placeOrder({
        buyerName: auth.name,
        userPhone: auth.phone,
        buyerEmail,
        items: userBookings.map((item) => ({
          id: item.carId || item.id,
          carId: item.carId || item.id,
          title: item.title,
          quantity: 1,
          totalPrice: item.totalPrice,
        })),
        totalAmount,
        bookedAt: new Date().toISOString(),
      })
    );
    Swal.fire({
      title: "Reservation Application Submitted!",
      text: `Thank you, ${auth.name}. Your reservation request is pending admin approval.`,
      icon: "success",
      confirmButtonText: "OK",
    });
    navigate("/test-drives");
  };

  const handleClearReservations = async () => {
    const res = await Swal.fire({
      title: "Clear Reservations?",
      text: "Are you sure you want to remove all vehicles from your reservation list?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc3545",
      confirmButtonText: "Yes, Clear All",
    });
    if (res.isConfirmed) {
      dispatch(emptyCart());
    }
  };

  if (auth.role !== "user") {
    return (
      <>
        <Header />
        <div className="container my-5 pt-5">
          <div className="d-flex justify-content-center align-items-center flex-column pt-5 my-5 text-center">
            <div className="empty-state-icon mb-3">
              <FontAwesomeIcon icon={faKey} />
            </div>
            <h2 className="luxury-heading fw-bold text-white mt-2">Customer Login Required</h2>
            <p className="text-light opacity-75" style={{ maxWidth: "420px" }}>
              Sign in with your name and mobile number to reserve vehicles and manage bookings.
            </p>
            <Link to="/login" className="btn btn-warning text-dark px-4 fw-bold">
              Sign In
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="container my-5 pt-4">
        {userBookings?.length > 0 ? (
          <>
            <div className="pt-4 mb-3 border-bottom border-secondary border-opacity-50 pb-3">
              <h1 className="luxury-heading fw-bold text-white mb-1">
                <FontAwesomeIcon icon={faKey} className="me-2 text-warning" />
                Vehicle Reservations
              </h1>
              <p className="text-light opacity-75 mb-0">
                Review your selected vehicles and lock in your dealership reservation.
              </p>
            </div>
            <div className="row g-4">
              <div className="col-lg-8">
                <div className="filter-bar-card p-3 p-md-4">
                  <div className="table-responsive">
                    <table
                      className="table table-dark table-borderless align-middle mb-2"
                      style={{ "--bs-table-bg": "transparent" }}
                    >
                      <thead className="border-bottom border-secondary">
                        <tr className="text-warning small text-uppercase">
                          <th>#</th>
                          <th>Vehicle</th>
                          <th>Preview</th>
                          <th>Unit</th>
                          <th>Price</th>
                          <th className="text-end">Remove</th>
                        </tr>
                      </thead>
                      <tbody>
                        {userBookings.map((item, index) => (
                          <tr
                            key={item.id}
                            className="border-bottom border-secondary border-opacity-25"
                          >
                            <td className="text-light opacity-75 fw-semibold">{index + 1}</td>
                            <td>
                              <Link
                                to={`/products/${item.carId || item.id}`}
                                className="fw-bold text-decoration-none text-white"
                              >
                                {item.title}
                              </Link>
                              <div className="small text-light opacity-75">
                                {item.brand} &bull; {item.year}
                              </div>
                            </td>
                            <td>
                              <img
                                width="78"
                                height="50"
                                style={{ objectFit: "cover", borderRadius: "6px" }}
                                src={item.thumbnail}
                                alt={item.title}
                              />
                            </td>
                            <td>
                              <span className="badge bg-dark border border-secondary px-2 py-1">
                                1 Vehicle
                              </span>
                            </td>
                            <td className="fw-bold text-warning">{formatINR(item.totalPrice)}</td>
                            <td className="text-end">
                              <button
                                onClick={() => dispatch(removeCartItem(item.id))}
                                className="btn btn-outline-danger btn-sm"
                                title="Cancel reservation"
                              >
                                <FontAwesomeIcon icon={faTrashCan} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="d-flex justify-content-end gap-2 pt-3 border-top border-secondary border-opacity-50">
                    <button
                      onClick={handleClearReservations}
                      className="btn btn-outline-danger btn-sm"
                    >
                      CLEAR RESERVATIONS
                    </button>
                    <Link to="/" className="btn btn-warning text-dark fw-semibold btn-sm">
                      BROWSE MORE CARS
                    </Link>
                  </div>
                </div>
              </div>

              <div className="col-lg-4">
                <div className="filter-bar-card p-4">
                  <h4 className="luxury-heading fw-bold mb-3 text-warning">Reservation Summary</h4>
                  <div className="d-flex justify-content-between mb-2 small">
                    <span className="text-light opacity-75">Reserved Vehicles</span>
                    <strong>{totalUnits}</strong>
                  </div>
                  <div className="d-flex justify-content-between mb-2 small">
                    <span className="text-light opacity-75">Due Today (Refundable Deposit)</span>
                    <strong className="text-warning">{formatINR(refundableDeposit)}</strong>
                  </div>
                  <div className="d-flex justify-content-between align-items-center my-3 pt-2 border-top border-secondary">
                    <span className="text-light opacity-75">Estimated Vehicle Total</span>
                    <h4 className="text-success fw-bold mb-0">{formatINR(totalAmount)}</h4>
                  </div>
                  <form onSubmit={handleCheckout}>
                    <div className="mb-2">
                      <input
                        type="text"
                        readOnly
                        className="form-control form-control-sm bg-dark text-light border-secondary"
                        value={`${auth.name} (${auth.phone})`}
                      />
                    </div>
                    <div className="mb-3">
                      <input
                        type="email"
                        required
                        className="form-control form-control-sm bg-dark text-white border-secondary"
                        placeholder="Email Address"
                        value={buyerEmail}
                        onChange={(e) => setBuyerEmail(e.target.value)}
                      />
                    </div>
                    <button type="submit" className="btn btn-warning text-dark w-100 fw-bold">
                      APPLY FOR RESERVATION
                    </button>
                  </form>
                  <p className="small text-light opacity-75 mt-3 mb-0 text-center">
                    <FontAwesomeIcon icon={faShieldHalved} className="me-1 text-warning" />
                    Subject to Admin approval &bull; 100% refundable
                  </p>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="d-flex justify-content-center align-items-center flex-column pt-5 my-5 text-center">
            <div className="empty-state-icon mb-3">
              <FontAwesomeIcon icon={faKey} />
            </div>
            <h2 className="luxury-heading fw-bold text-white mt-2">No Vehicles Reserved</h2>
            <p className="text-light opacity-75" style={{ maxWidth: "420px" }}>
              Select a vehicle from the showroom or your saved garage to start a reservation.
            </p>
            <Link to="/" className="btn btn-warning text-dark px-4 fw-bold">
              Explore Showroom
            </Link>
          </div>
        )}
      </div>
    </>
  );
}

export default Cart;
