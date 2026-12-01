import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Header from "../Components/Header";
import { addCar, deleteCar, getAllProducts, updateCar } from "../redux/slices/productSlice";
import {
  fetchCustomers,
  fetchOrders,
  fetchTestDrives,
  resetAllDealershipData,
  updateOrderStatus,
  updateTestDriveStatus,
} from "../redux/slices/testDriveSlice";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarCheck,
  faCar,
  faCheck,
  faEdit,
  faKey,
  faPlus,
  faRotate,
  faTrash,
  faUsers,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import { formatINR } from "../utils/formatINR";

const EMPTY_FORM = {
  title: "",
  brand: "",
  year: 2023,
  price: "",
  category: "SUV",
  fuelType: "Petrol",
  transmission: "Automatic",
  mileage: "15,000 km",
  horsepower: 200,
  color: "",
  thumbnail: "",
  description: "",
};

function ManageInventory() {
  const dispatch = useDispatch();
  const { dummyAllProducts } = useSelector((state) => state.productReducer);
  const { testDrives, orders, customers } = useSelector((state) => state.testDriveReducer);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    if (dummyAllProducts.length === 0) {
      dispatch(getAllProducts());
    }
    dispatch(fetchTestDrives());
    dispatch(fetchOrders());
    dispatch(fetchCustomers());
  }, [dispatch, dummyAllProducts.length]);

  const totalInventoryValue = dummyAllProducts.reduce((sum, c) => sum + Number(c.price || 0), 0);
  const approvedReservationsCount = orders.filter((o) => o.status === "Approved").length;
  const activeDrivesCount = testDrives.filter((td) => td.status === "Approved").length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      year: Number(form.year),
      price: Number(form.price),
      horsepower: Number(form.horsepower),
    };

    if (editingId) {
      await dispatch(updateCar({ id: editingId, data: payload }));
      Swal.fire("Updated!", "Vehicle listing updated in JSON Server.", "success");
      setEditingId(null);
    } else {
      await dispatch(
        addCar({
          ...payload,
          id: String(Date.now()),
          reviews: [],
        })
      );
      Swal.fire("Added!", "New vehicle added to showroom inventory.", "success");
    }
    setForm(EMPTY_FORM);
  };

  const handleEdit = (car) => {
    setEditingId(car.id);
    setForm({
      title: car.title,
      brand: car.brand,
      year: car.year,
      price: car.price,
      category: car.category,
      fuelType: car.fuelType,
      transmission: car.transmission,
      mileage: car.mileage,
      horsepower: car.horsepower,
      color: car.color,
      thumbnail: car.thumbnail,
      description: car.description,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id, title) => {
    const res = await Swal.fire({
      title: "Remove Vehicle?",
      text: `Are you sure you want to remove ${title} from inventory?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc3545",
      confirmButtonText: "Yes, Remove",
    });
    if (!res.isConfirmed) return;
    await dispatch(deleteCar(id));
    Swal.fire("Deleted", `${title} was removed from inventory.`, "info");
  };

  const handleRejectDrive = async (drive) => {
    const res = await Swal.fire({
      title: "Reject & Request Another Date?",
      input: "text",
      inputLabel: "Message for customer (optional)",
      inputPlaceholder: "e.g. Slot unavailable on this date — please choose another date.",
      showCancelButton: true,
      confirmButtonColor: "#dc3545",
      confirmButtonText: "Reject Slot",
    });
    if (!res.isConfirmed) return;
    await dispatch(
      updateTestDriveStatus({
        id: drive.id,
        status: "Rejected",
        adminNote:
          res.value?.trim() || "Slot unavailable — please select another date with a free slot.",
      })
    );
    Swal.fire(
      "Rejected",
      "Test drive rejected. The customer can now select another available date.",
      "info"
    );
  };

  const handleOrderDecision = async (id, status) => {
    if (status === "Cancelled" || status === "Rejected") {
      const confirmRes = await Swal.fire({
        title: status === "Cancelled" ? "Cancel Reservation?" : "Reject Reservation?",
        text:
          status === "Cancelled"
            ? "Are you sure you want to cancel this approved reservation? The vehicle will be listed as available again."
            : "Are you sure you want to reject this reservation request?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#dc3545",
        confirmButtonText: status === "Cancelled" ? "Yes, Cancel Reservation" : "Yes, Reject",
      });
      if (!confirmRes.isConfirmed) return;
    }

    await dispatch(updateOrderStatus({ id, status }));
    Swal.fire(
      "Updated",
      status === "Approved"
        ? "Reservation approved! Competing requests for the same vehicle were automatically cancelled."
        : status === "Cancelled"
        ? "Reservation cancelled. The vehicle is now listed as available again."
        : `Reservation marked as ${status}.`,
      "success"
    );
  };

  const handleResetData = async () => {
    const res = await Swal.fire({
      title: "Reset Dealership Data?",
      text: "This will clear all saved garages, reservations, confirmed orders, and test drive requests.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc3545",
      confirmButtonText: "Yes, Reset All",
    });
    if (res.isConfirmed) {
      await dispatch(resetAllDealershipData());
      Swal.fire("Reset Complete", "All reservations, garages, and test drives have been cleared.", "success");
    }
  };

  const statusBadgeClass = (status) => {
    if (status === "Approved") return "bg-success";
    if (status === "Rejected") return "bg-danger";
    if (status === "Cancelled") return "bg-secondary";
    return "bg-warning text-dark";
  };

  return (
    <>
      <Header />
      <div className="container my-5 pt-5">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <h2 className="luxury-heading fw-bold text-white mb-1">Admin Dealership Console</h2>
            <p className="text-light opacity-75 mb-0">
              Approve test drives, manage vehicle inventory, or reset customer data.
            </p>
          </div>
          <button onClick={handleResetData} className="btn btn-outline-danger btn-sm fw-semibold">
            <FontAwesomeIcon icon={faRotate} className="me-1" /> Reset All Data
          </button>
        </div>

        {/* Admin KPI Summary Cards */}
        <div className="row g-3 mb-5">
          <div className="col-6 col-lg-3">
            <div className="filter-bar-card p-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <small className="text-light opacity-75 fw-semibold">Total Inventory</small>
                <FontAwesomeIcon icon={faCar} className="text-info" />
              </div>
              <h3 className="fw-bold text-white mb-0">{dummyAllProducts.length}</h3>
              <small className="text-warning">{formatINR(totalInventoryValue)}</small>
            </div>
          </div>
          <div className="col-6 col-lg-3">
            <div className="filter-bar-card p-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <small className="text-light opacity-75 fw-semibold">Reserved / Sold</small>
                <FontAwesomeIcon icon={faKey} className="text-warning" />
              </div>
              <h3 className="fw-bold text-warning mb-0">{approvedReservationsCount}</h3>
              <small className="text-light opacity-75">{orders.length} total requests</small>
            </div>
          </div>
          <div className="col-6 col-lg-3">
            <div className="filter-bar-card p-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <small className="text-light opacity-75 fw-semibold">Active Test Drives</small>
                <FontAwesomeIcon icon={faCalendarCheck} className="text-success" />
              </div>
              <h3 className="fw-bold text-success mb-0">{activeDrivesCount}</h3>
              <small className="text-light opacity-75">{testDrives.length} total bookings</small>
            </div>
          </div>
          <div className="col-6 col-lg-3">
            <div className="filter-bar-card p-3 h-100">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <small className="text-light opacity-75 fw-semibold">Registered Customers</small>
                <FontAwesomeIcon icon={faUsers} className="text-primary" />
              </div>
              <h3 className="fw-bold text-white mb-0">{customers.length}</h3>
              <small className="text-light opacity-75">Verified accounts</small>
            </div>
          </div>
        </div>

        {/* Test Drive Slots Section */}
        <div className="filter-bar-card p-4 mb-5">
          <h5 className="fw-bold text-warning mb-1">
            <FontAwesomeIcon icon={faCalendarCheck} className="me-2" />
            Test Drive Bookings ({testDrives?.length || 0})
          </h5>
          <p className="small text-light opacity-75 mb-3">
            Slots are automatically confirmed (max 2 per vehicle per day). You can reject a booking
            to free the slot and ask the customer for another date.
          </p>
          {testDrives?.length > 0 ? (
            <div className="table-responsive">
              <table
                className="table table-dark table-borderless align-middle mb-0"
                style={{ "--bs-table-bg": "transparent" }}
              >
                <thead className="border-bottom border-secondary">
                  <tr className="text-warning small text-uppercase">
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Vehicle</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {testDrives.map((drive) => (
                    <tr
                      key={drive.id}
                      className="border-bottom border-secondary border-opacity-25"
                    >
                      <td className="fw-semibold text-white">{drive.customerName}</td>
                      <td className="text-light opacity-75">{drive.phone}</td>
                      <td className="text-white">{drive.carTitle}</td>
                      <td className="text-warning">{drive.preferredDate}</td>
                      <td>
                        <span className={`badge ${statusBadgeClass(drive.status)}`}>
                          {drive.status}
                        </span>
                      </td>
                      <td className="text-end">
                        <button
                          onClick={() => handleRejectDrive(drive)}
                          disabled={drive.status === "Rejected"}
                          className="btn btn-outline-danger btn-sm"
                          title="Reject and ask for another date"
                        >
                          <FontAwesomeIcon icon={faXmark} className="me-1" />
                          {drive.status === "Rejected" ? "Rejected" : "Reject & Request New Date"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-light opacity-75 small mb-0">No test drive bookings yet.</p>
          )}
        </div>

        {/* Reservation Approvals Section */}
        <div className="filter-bar-card p-4 mb-5">
          <h5 className="fw-bold text-warning mb-3">
            <FontAwesomeIcon icon={faKey} className="me-2" />
            Reservation Requests ({orders?.length || 0})
          </h5>
          {orders?.length > 0 ? (
            <div className="table-responsive">
              <table
                className="table table-dark table-borderless align-middle mb-0"
                style={{ "--bs-table-bg": "transparent" }}
              >
                <thead className="border-bottom border-secondary">
                  <tr className="text-warning small text-uppercase">
                    <th>Customer</th>
                    <th>Vehicles</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th className="text-end">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-bottom border-secondary border-opacity-25"
                    >
                      <td>
                        <div className="fw-semibold text-white">{order.buyerName}</div>
                        <small className="text-light opacity-75">
                          {order.userPhone} &bull; {order.buyerEmail}
                        </small>
                      </td>
                      <td className="text-light">
                        {order.items?.map((i) => i.title).join(", ")}
                      </td>
                      <td className="fw-bold text-warning">{formatINR(order.totalAmount)}</td>
                      <td>
                        <span className={`badge ${statusBadgeClass(order.status || "Pending")}`}>
                          {order.status || "Pending"}
                        </span>
                      </td>
                      <td className="text-end">
                        <button
                          onClick={() => handleOrderDecision(order.id, "Approved")}
                          disabled={order.status === "Approved" || order.status === "Cancelled"}
                          className={`btn btn-sm me-2 ${
                            order.status === "Approved" ? "btn-success" : "btn-outline-success"
                          }`}
                        >
                          <FontAwesomeIcon icon={faCheck} className="me-1" />
                          {order.status === "Approved" ? "Approved" : "Approve"}
                        </button>
                        {order.status === "Approved" ? (
                          <button
                            onClick={() => handleOrderDecision(order.id, "Cancelled")}
                            className="btn btn-outline-danger btn-sm"
                          >
                            <FontAwesomeIcon icon={faXmark} className="me-1" />
                            Cancel Reservation
                          </button>
                        ) : (
                          <button
                            onClick={() => handleOrderDecision(order.id, "Rejected")}
                            disabled={order.status === "Rejected" || order.status === "Cancelled"}
                            className={`btn btn-sm ${
                              order.status === "Rejected" ? "btn-danger" : "btn-outline-danger"
                            }`}
                          >
                            <FontAwesomeIcon icon={faXmark} className="me-1" />
                            {order.status === "Rejected"
                              ? "Rejected"
                              : order.status === "Cancelled"
                              ? "Cancelled"
                              : "Reject"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-light opacity-75 small mb-0">No reservation requests yet.</p>
          )}
        </div>

        {/* Add / Edit Vehicle Form */}
        <div className="filter-bar-card p-4 mb-5">
          <h5 className="fw-bold text-warning mb-3">
            <FontAwesomeIcon icon={faPlus} className="me-2" />
            {editingId ? "Edit Vehicle Listing" : "Add New Vehicle"}
          </h5>
          <form onSubmit={handleSubmit} className="row g-3">
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Model Title</label>
              <input
                type="text"
                required
                className="form-control form-control-sm"
                placeholder="e.g. Mahindra XUV700 AX7L"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Brand</label>
              <input
                type="text"
                required
                className="form-control form-control-sm"
                placeholder="e.g. Mahindra"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
              />
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Year</label>
              <input
                type="number"
                required
                className="form-control form-control-sm"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Price (₹ INR)</label>
              <input
                type="number"
                required
                className="form-control form-control-sm"
                placeholder="e.g. 1945000"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Category</label>
              <select
                className="form-select form-select-sm"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="SUV">SUV</option>
                <option value="Sedan">Sedan</option>
                <option value="Electric">Electric</option>
                <option value="Sports">Sports</option>
                <option value="Truck">Truck</option>
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Fuel Type</label>
              <select
                className="form-select form-select-sm"
                value={form.fuelType}
                onChange={(e) => setForm({ ...form, fuelType: e.target.value })}
              >
                <option value="Petrol">Petrol</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Electric">Electric</option>
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Mileage</label>
              <input
                type="text"
                required
                className="form-control form-control-sm"
                placeholder="e.g. 15,000 km"
                value={form.mileage}
                onChange={(e) => setForm({ ...form, mileage: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Exterior Color</label>
              <input
                type="text"
                required
                className="form-control form-control-sm"
                placeholder="e.g. Everest White"
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Image URL</label>
              <input
                type="url"
                required
                className="form-control form-control-sm"
                placeholder="https://..."
                value={form.thumbnail}
                onChange={(e) => setForm({ ...form, thumbnail: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Description</label>
              <input
                type="text"
                required
                className="form-control form-control-sm"
                placeholder="Brief vehicle highlights..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="col-12 d-flex gap-2">
              <button type="submit" className="btn btn-warning text-dark btn-sm px-4 fw-bold">
                {editingId ? "Update Vehicle" : "Add Vehicle"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setForm(EMPTY_FORM);
                  }}
                  className="btn btn-outline-light btn-sm"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Inventory Table */}
        <div className="table-responsive filter-bar-card p-3">
          <table
            className="table table-dark table-borderless align-middle mb-0"
            style={{ "--bs-table-bg": "transparent" }}
          >
            <thead className="border-bottom border-secondary">
              <tr className="text-warning small text-uppercase">
                <th>Vehicle</th>
                <th>Category</th>
                <th>Fuel</th>
                <th>Price</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {dummyAllProducts.map((car) => (
                <tr key={car.id} className="border-bottom border-secondary border-opacity-25">
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <img
                        src={car.thumbnail}
                        alt={car.title}
                        width="56"
                        height="38"
                        style={{ objectFit: "cover", borderRadius: "4px" }}
                      />
                      <div>
                        <div className="fw-semibold text-white">{car.title}</div>
                        <small className="text-light opacity-75">
                          {car.brand} &bull; {car.year}
                        </small>
                      </div>
                    </div>
                  </td>
                  <td>{car.category}</td>
                  <td>{car.fuelType}</td>
                  <td className="fw-bold text-warning">{formatINR(car.price)}</td>
                  <td className="text-end">
                    <button
                      onClick={() => handleEdit(car)}
                      className="btn btn-outline-primary btn-sm me-2"
                    >
                      <FontAwesomeIcon icon={faEdit} />
                    </button>
                    <button
                      onClick={() => handleDelete(car.id, car.title)}
                      className="btn btn-outline-danger btn-sm"
                    >
                      <FontAwesomeIcon icon={faTrash} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Registered Customers Directory */}
        <div className="filter-bar-card p-4 mt-5">
          <h5 className="fw-bold text-warning mb-3">
            <FontAwesomeIcon icon={faUsers} className="me-2" />
            Registered Customers ({customers?.length || 0})
          </h5>
          {customers?.length > 0 ? (
            <div className="table-responsive">
              <table
                className="table table-dark table-borderless align-middle mb-0"
                style={{ "--bs-table-bg": "transparent" }}
              >
                <thead className="border-bottom border-secondary">
                  <tr className="text-warning small text-uppercase">
                    <th>#</th>
                    <th>Customer Name</th>
                    <th>Mobile Number</th>
                    <th>Registered On</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c, idx) => (
                    <tr key={c.id} className="border-bottom border-secondary border-opacity-25">
                      <td className="text-light opacity-75">{idx + 1}</td>
                      <td className="fw-semibold text-white">{c.name}</td>
                      <td className="text-warning">{c.phone}</td>
                      <td className="text-light opacity-75">
                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-light opacity-75 small mb-0">No registered customers yet.</p>
          )}
        </div>
      </div>
    </>
  );
}

export default ManageInventory;
