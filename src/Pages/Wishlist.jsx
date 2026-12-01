import { useState } from "react";
import {
  faBolt,
  faCodeCompare,
  faGasPump,
  faGaugeHigh,
  faKey,
  faLock,
  faTrashCan,
  faWarehouse,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Card from "react-bootstrap/Card";
import Modal from "react-bootstrap/Modal";
import Header from "../Components/Header";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { removeWishlistItem } from "../redux/slices/wishlistSlice";
import Swal from "sweetalert2";
import { addCart } from "../redux/slices/cartSlice";
import { formatINR } from "../utils/formatINR";

function Wishlist() {
  const dispatch = useDispatch();
  const allGarage = useSelector((state) => state.wishlistReducer);
  const { orders } = useSelector((state) => state.testDriveReducer);
  const auth = useSelector((state) => state.authReducer);

  const [compareIds, setCompareIds] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  const userGarage =
    auth.role === "user" ? allGarage.filter((item) => item.userPhone === auth.phone) : [];

  const getApprovedOrder = (carId) => {
    const idStr = String(carId);
    return orders?.find(
      (order) =>
        order.status === "Approved" &&
        order.items?.some((item) => String(item.carId || item.id) === idStr)
    );
  };

  const toggleCompare = (id) => {
    if (compareIds.includes(id)) {
      setCompareIds(compareIds.filter((c) => c !== id));
    } else {
      if (compareIds.length >= 3) {
        Swal.fire("Limit Reached", "You can compare up to 3 vehicles at a time.", "info");
        return;
      }
      setCompareIds([...compareIds, id]);
    }
  };

  const compareCars = userGarage.filter((item) => compareIds.includes(item.id));

  const handleMoveToBooking = async (item) => {
    const targetCarId = item.carId || item.id;
    if (getApprovedOrder(targetCarId)) {
      Swal.fire("Already Reserved", "This vehicle has already been reserved and sold.", "warning");
      return;
    }
    const res = await dispatch(addCart({ ...item, id: targetCarId }));
    if (addCart.fulfilled.match(res)) {
      await dispatch(removeWishlistItem(item.id));
      setCompareIds((prev) => prev.filter((c) => c !== item.id));
      Swal.fire({
        title: "Moved to Reservations",
        text: `${item.title} moved from Dream Garage to Reservations.`,
        icon: "success",
        confirmButtonText: "OK",
      });
    } else {
      Swal.fire("Notice", res.payload || "Unable to apply for reservation.", "warning");
    }
  };

  if (auth.role !== "user") {
    return (
      <>
        <Header />
        <div className="container my-5 pt-5">
          <div className="d-flex justify-content-center align-items-center flex-column pt-5 my-5 text-center">
            <div className="empty-state-icon mb-3">
              <FontAwesomeIcon icon={faWarehouse} />
            </div>
            <h2 className="luxury-heading fw-bold text-white mt-2">Customer Login Required</h2>
            <p className="text-light opacity-75" style={{ maxWidth: "420px" }}>
              Sign in with your mobile number and password to view your Dream Garage.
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
        {userGarage?.length > 0 ? (
          <>
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 pt-4 mb-4 border-bottom border-secondary border-opacity-50 pb-3">
              <div>
                <h1 className="luxury-heading fw-bold text-white mb-1">
                  <FontAwesomeIcon icon={faWarehouse} className="me-2 text-warning" />
                  My Dream Garage
                </h1>
                <p className="text-light opacity-75 mb-0">
                  Compare up to 3 shortlisted vehicles side-by-side or apply for reservation.
                </p>
              </div>
              <div className="d-flex gap-2">
                {compareCars.length >= 2 && (
                  <button
                    onClick={() => setShowCompareModal(true)}
                    className="btn btn-warning text-dark btn-sm fw-bold px-3"
                  >
                    <FontAwesomeIcon icon={faCodeCompare} className="me-1" />
                    Compare ({compareCars.length})
                  </button>
                )}
                <Link to="/" className="btn btn-outline-warning btn-sm px-3">
                  Explore Showroom
                </Link>
              </div>
            </div>
            <div className="row g-4 pt-1">
              {userGarage.map((item) => {
                const carId = item.carId || item.id;
                const approvedOrder = getApprovedOrder(carId);
                const reserved = Boolean(approvedOrder);
                const reservedByYou = approvedOrder && approvedOrder.userPhone === auth.phone;
                const isSelected = compareIds.includes(item.id);
                return (
                  <div key={item.id} className="col-12 col-md-6 col-lg-4">
                    <Card className="h-100 shadow-sm car-card">
                      <div className="car-card-media">
                        <Card.Img
                          className="car-card-img"
                          variant="top"
                          src={item.thumbnail}
                          alt={item.title}
                        />
                        <div className="car-card-overlay" />
                        <div className="position-absolute top-0 start-0 m-3 d-flex flex-wrap gap-2">
                          <span className="badge bg-dark bg-opacity-75 border border-secondary px-2 py-1">
                            {item.year}
                          </span>
                          <span className="badge bg-warning text-dark fw-semibold px-2 py-1">
                            {item.category}
                          </span>
                          {reserved && (
                            <span
                              className={`badge px-2 py-1 fw-bold ${
                                reservedByYou ? "bg-success" : "bg-danger"
                              }`}
                            >
                              <FontAwesomeIcon icon={faLock} className="me-1" />
                              {reservedByYou ? "RESERVED BY YOU" : "RESERVED / SOLD"}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCompare(item.id)}
                          className={`btn btn-sm position-absolute top-0 end-0 m-3 ${
                            isSelected ? "btn-warning text-dark fw-bold" : "btn-dark bg-opacity-75 text-white border-secondary"
                          }`}
                          title="Select to compare"
                        >
                          <FontAwesomeIcon icon={faCodeCompare} className="me-1" />
                          {isSelected ? "Selected" : "Compare"}
                        </button>
                        <div className="position-absolute bottom-0 start-0 m-3 text-white">
                          <small
                            className="text-warning fw-semibold text-uppercase"
                            style={{ letterSpacing: "0.08em" }}
                          >
                            {item.brand}
                          </small>
                        </div>
                      </div>
                      <Card.Body className="d-flex flex-column justify-content-between p-4">
                        <div>
                          <Card.Title className="fs-5 fw-bold text-white mb-2">{item.title}</Card.Title>
                          <div className="row g-2 mb-3">
                            <div className="col-4">
                              <div className="spec-chip">
                                <FontAwesomeIcon icon={faBolt} className="text-warning me-1" />
                                {item.horsepower} hp
                              </div>
                            </div>
                            <div className="col-4">
                              <div className="spec-chip">
                                <FontAwesomeIcon icon={faGasPump} className="text-info me-1" />
                                {item.fuelType}
                              </div>
                            </div>
                            <div className="col-4">
                              <div className="spec-chip">
                                <FontAwesomeIcon icon={faGaugeHigh} className="text-success me-1" />
                                {item.mileage}
                              </div>
                            </div>
                          </div>
                          <p className="fw-bold text-warning fs-5 mb-3">{formatINR(item.price)}</p>
                        </div>
                        <div className="d-flex justify-content-between align-items-center border-top border-secondary border-opacity-50 pt-3 gap-2">
                          <button
                            className="btn btn-outline-danger btn-sm"
                            title="Remove from Dream Garage"
                            onClick={() => {
                              dispatch(removeWishlistItem(item.id));
                              setCompareIds((prev) => prev.filter((c) => c !== item.id));
                            }}
                          >
                            <FontAwesomeIcon icon={faTrashCan} />
                          </button>
                          <Link
                            to={`/products/${carId}`}
                            className="btn btn-outline-light btn-sm flex-grow-1 fw-semibold"
                          >
                            Inspect
                          </Link>
                          <button
                            disabled={reserved}
                            className={`btn btn-sm fw-bold px-3 ${
                              reserved ? "btn-secondary" : "btn-warning text-dark"
                            }`}
                            title={reserved ? "Already Reserved" : "Reserve Vehicle"}
                            onClick={() => handleMoveToBooking(item)}
                          >
                            <FontAwesomeIcon icon={reserved ? faLock : faKey} className="me-1" />
                            {reserved ? "Reserved" : "Reserve"}
                          </button>
                        </div>
                      </Card.Body>
                    </Card>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="d-flex justify-content-center align-items-center flex-column pt-5 my-5 text-center">
            <div className="empty-state-icon mb-3">
              <FontAwesomeIcon icon={faWarehouse} />
            </div>
            <h2 className="luxury-heading fw-bold text-white mt-2">Your Dream Garage is Empty</h2>
            <p className="text-light opacity-75" style={{ maxWidth: "420px" }}>
              Save vehicles from the AutoVault showroom to compare specs and pricing here.
            </p>
            <Link to="/" className="btn btn-warning text-dark px-4 fw-bold">
              Explore Showroom
            </Link>
          </div>
        )}
      </div>

      {/* Side-by-Side Comparison Modal */}
      <Modal
        show={showCompareModal}
        onHide={() => setShowCompareModal(false)}
        size="lg"
        centered
        contentClassName="bg-dark text-white border border-warning border-opacity-50"
      >
        <Modal.Header closeButton closeVariant="white" className="border-secondary">
          <Modal.Title className="luxury-heading fw-bold text-warning">
            <FontAwesomeIcon icon={faCodeCompare} className="me-2" />
            Side-by-Side Vehicle Comparison
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="table-responsive">
            <table
              className="table table-dark table-bordered border-secondary align-middle mb-0"
              style={{ "--bs-table-bg": "transparent" }}
            >
              <thead>
                <tr>
                  <th className="text-warning small text-uppercase">Specification</th>
                  {compareCars.map((car) => (
                    <th key={car.id} className="text-center">
                      <img
                        src={car.thumbnail}
                        alt={car.title}
                        style={{ width: "140px", height: "84px", objectFit: "cover", borderRadius: "6px" }}
                        className="mb-2 d-block mx-auto"
                      />
                      <span className="fw-bold small">{car.title}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="small">
                <tr>
                  <td className="text-light opacity-75 fw-semibold">Price</td>
                  {compareCars.map((car) => (
                    <td key={car.id} className="text-center fw-bold text-warning">
                      {formatINR(car.price)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="text-light opacity-75 fw-semibold">Brand &amp; Year</td>
                  {compareCars.map((car) => (
                    <td key={car.id} className="text-center">
                      {car.brand} ({car.year})
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="text-light opacity-75 fw-semibold">Category</td>
                  {compareCars.map((car) => (
                    <td key={car.id} className="text-center">{car.category}</td>
                  ))}
                </tr>
                <tr>
                  <td className="text-light opacity-75 fw-semibold">Fuel / Power</td>
                  {compareCars.map((car) => (
                    <td key={car.id} className="text-center">
                      {car.fuelType} &bull; {car.horsepower} hp
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="text-light opacity-75 fw-semibold">Transmission</td>
                  {compareCars.map((car) => (
                    <td key={car.id} className="text-center">{car.transmission}</td>
                  ))}
                </tr>
                <tr>
                  <td className="text-light opacity-75 fw-semibold">Mileage</td>
                  {compareCars.map((car) => (
                    <td key={car.id} className="text-center">{car.mileage}</td>
                  ))}
                </tr>
                <tr>
                  <td className="text-light opacity-75 fw-semibold">Exterior Color</td>
                  {compareCars.map((car) => (
                    <td key={car.id} className="text-center">{car.color}</td>
                  ))}
                </tr>
                <tr>
                  <td className="text-light opacity-75 fw-semibold">Ownership &amp; RTO</td>
                  {compareCars.map((car) => (
                    <td key={car.id} className="text-center">
                      {car.ownership || "1st Owner"}
                      {car.registration ? ` • ${car.registration}` : ""}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </Modal.Body>
      </Modal>
    </>
  );
}

export default Wishlist;
