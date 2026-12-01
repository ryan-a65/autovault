import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Header from "../Components/Header";
import {
  cancelTestDrive,
  fetchOrders,
  fetchTestDrives,
  getAvailableSlots,
  MAX_SLOTS_PER_DAY,
  rescheduleTestDrive,
} from "../redux/slices/testDriveSlice";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarCheck, faPrint, faReceipt, faTrash } from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import { formatINR } from "../utils/formatINR";

function TestDrives() {
  const dispatch = useDispatch();
  const { testDrives, orders } = useSelector((state) => state.testDriveReducer);
  const auth = useSelector((state) => state.authReducer);
  const [rescheduleDates, setRescheduleDates] = useState({});

  useEffect(() => {
    dispatch(fetchTestDrives());
    dispatch(fetchOrders());
  }, [dispatch]);

  const visibleDrives =
    auth.role === "admin"
      ? testDrives
      : auth.role === "user"
      ? testDrives.filter((td) => td.userPhone === auth.phone)
      : [];

  const visibleOrders =
    auth.role === "admin"
      ? orders
      : auth.role === "user"
      ? orders.filter((o) => o.userPhone === auth.phone)
      : [];

  const todayStr = new Date().toISOString().split("T")[0];

  const handleCancel = async (id) => {
    const res = await Swal.fire({
      title: "Cancel Test Drive?",
      text: "Are you sure you want to cancel this test drive appointment? This slot will be freed.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc3545",
      confirmButtonText: "Yes, Cancel",
    });
    if (!res.isConfirmed) return;
    await dispatch(cancelTestDrive(id));
    Swal.fire({
      title: "Cancelled",
      text: "Your test drive appointment has been cancelled.",
      icon: "info",
      confirmButtonText: "OK",
    });
  };

  const handleReschedule = async (drive) => {
    const newDate = rescheduleDates[drive.id];
    if (!newDate) {
      Swal.fire("Select Date", "Please pick a new date with an available slot.", "info");
      return;
    }
    const res = await dispatch(
      rescheduleTestDrive({
        id: drive.id,
        carId: drive.carId,
        preferredDate: newDate,
      })
    );
    if (rescheduleTestDrive.fulfilled.match(res)) {
      Swal.fire(
        "Rescheduled & Confirmed!",
        `Your test drive for ${drive.carTitle} is confirmed for ${newDate}.`,
        "success"
      );
    } else {
      Swal.fire("Slot Full", res.payload || "Please select another date.", "warning");
    }
  };

  const statusBadgeClass = (status) => {
    if (status === "Approved") return "bg-success";
    if (status === "Rejected") return "bg-danger";
    if (status === "Cancelled") return "bg-secondary";
    return "bg-warning text-dark";
  };

  const handlePrintReceipt = (order) => {
    const win = window.open("", "_blank", "width=800,height=650");
    if (!win) return;
    const deposit = (order.items?.length || 1) * 25000;
    const rowsHtml = (order.items || [])
      .map(
        (item) => `
        <tr>
          <td style="padding:10px;border-bottom:1px solid #e2e8f0;">${item.title}</td>
          <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:center;">${item.quantity}</td>
          <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:right;">${formatINR(item.totalPrice)}</td>
        </tr>`
      )
      .join("");

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Reservation Slip #${order.id} - AutoVault Motors</title>
          <style>
            body { font-family: Arial, sans-serif; color: #0f172a; padding: 36px; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px; }
            .brand { font-size: 24px; font-weight: 700; letter-spacing: 2px; }
            .stamp { display: inline-block; padding: 6px 14px; border: 2px solid #16a34a; color: #16a34a; font-weight: 700; border-radius: 6px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background: #f1f5f9; text-align: left; padding: 10px; border-bottom: 2px solid #cbd5e1; }
            .totals { margin-top: 20px; text-align: right; font-size: 16px; }
            .footer { margin-top: 40px; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="brand">AUTOVAULT MOTORS</div>
              <div style="color:#64748b;font-size:13px;">Certified Pre-Owned Luxury Dealership</div>
            </div>
            <div class="stamp">APPROVED RESERVATION</div>
          </div>
          <p><strong>Reservation ID:</strong> #${order.id}</p>
          <p><strong>Date:</strong> ${new Date(order.bookedAt).toLocaleString()}</p>
          <p><strong>Customer:</strong> ${order.buyerName} (${order.userPhone || ""})</p>
          <p><strong>Email:</strong> ${order.buyerEmail}</p>
          <table>
            <thead>
              <tr>
                <th>Vehicle</th>
                <th style="text-align:center;">Units</th>
                <th style="text-align:right;">Price</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <div class="totals">
            <p><strong>Refundable Booking Deposit:</strong> ${formatINR(deposit)}</p>
            <p style="font-size:20px;"><strong>Total Vehicle Price:</strong> ${formatINR(order.totalAmount)}</p>
          </div>
          <div class="footer">
            This is an official AutoVault Motors reservation confirmation slip. Please bring a valid government ID at the time of delivery.
          </div>
          <script>window.onload = function() { window.print(); }</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  if (auth.role === "guest") {
    return (
      <>
        <Header />
        <div className="container my-5 pt-5">
          <div className="d-flex justify-content-center align-items-center flex-column pt-5 my-5 text-center">
            <div className="empty-state-icon mb-3">
              <FontAwesomeIcon icon={faCalendarCheck} />
            </div>
            <h2 className="luxury-heading fw-bold text-white mt-2">Customer Login Required</h2>
            <p className="text-light opacity-75" style={{ maxWidth: "420px" }}>
              Sign in with your mobile number and password to view your scheduled test drives and
              reservation applications.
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
      <div className="container my-5 pt-5">
        <div className="mb-5">
          <h2 className="luxury-heading fw-bold text-white mb-1">
            <FontAwesomeIcon icon={faCalendarCheck} className="me-2 text-warning" />
            Scheduled Test Drives
          </h2>
          <p className="text-light opacity-75">
            {auth.role === "admin"
              ? "All customer test drive slots (max 2 per vehicle per day)."
              : "Confirmed test drive appointments (max 2 slots per vehicle per day)."}
          </p>

          {visibleDrives?.length > 0 ? (
            <div className="row g-3">
              {visibleDrives.map((drive) => {
                const selectedDate = rescheduleDates[drive.id] || "";
                const freeSlots = selectedDate
                  ? getAvailableSlots(testDrives, drive.carId, selectedDate)
                  : MAX_SLOTS_PER_DAY;
                const carReserved = orders?.some(
                  (order) =>
                    order.status === "Approved" &&
                    order.items?.some((item) => String(item.carId || item.id) === String(drive.carId))
                );
                return (
                  <div key={drive.id} className="col-md-6 col-lg-4">
                    <div className="card car-card h-100">
                      <div className="card-body d-flex flex-column justify-content-between p-4">
                        <div>
                          <div className="d-flex justify-content-between align-items-start mb-2">
                            <span className={`badge ${statusBadgeClass(drive.status)}`}>
                              {drive.status}
                            </span>
                            <small className="text-warning fw-semibold">{drive.preferredDate}</small>
                          </div>
                          <h5 className="fw-bold text-white mb-2">{drive.carTitle}</h5>
                          <p className="small text-light opacity-75 mb-1">
                            <strong>Customer:</strong> {drive.customerName}
                          </p>
                          <p className="small text-light opacity-75 mb-3">
                            <strong>Phone:</strong> {drive.phone}
                          </p>

                          {drive.status === "Cancelled" && drive.adminNote && (
                            <div className="alert alert-secondary py-2 px-3 small mb-3">
                              {drive.adminNote}
                            </div>
                          )}

                          {drive.status === "Rejected" && auth.role === "user" && (
                            <div className="border border-danger border-opacity-50 rounded p-2 mb-3 bg-dark">
                              {carReserved ? (
                                <small className="text-danger d-block fw-semibold">
                                  This vehicle is now reserved and unavailable for test drives.
                                </small>
                              ) : (
                                <>
                                  <small className="text-danger d-block fw-semibold mb-2">
                                    {drive.adminNote || "Rejected — please pick another date with a free slot:"}
                                  </small>
                                  <div className="d-flex gap-2">
                                    <input
                                      type="date"
                                      min={todayStr}
                                      className="form-control form-control-sm bg-dark text-white border-secondary"
                                      value={selectedDate}
                                      onChange={(e) =>
                                        setRescheduleDates({
                                          ...rescheduleDates,
                                          [drive.id]: e.target.value,
                                        })
                                      }
                                    />
                                    <button
                                      type="button"
                                      disabled={!selectedDate || freeSlots <= 0}
                                      onClick={() => handleReschedule(drive)}
                                      className="btn btn-warning text-dark btn-sm fw-bold"
                                    >
                                      Re-apply
                                    </button>
                                  </div>
                                  {selectedDate && (
                                    <small
                                      className={`d-block mt-1 ${
                                        freeSlots > 0 ? "text-success" : "text-danger"
                                      }`}
                                    >
                                      {freeSlots > 0
                                        ? `${freeSlots}/${MAX_SLOTS_PER_DAY} slots free`
                                        : "Slot full — pick another date"}
                                    </small>
                                  )}
                                </>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="d-flex justify-content-between border-top border-secondary border-opacity-50 pt-3">
                          <Link
                            to={`/products/${drive.carId}`}
                            className="btn btn-outline-light btn-sm"
                          >
                            View Car
                          </Link>
                          <button
                            onClick={() => handleCancel(drive.id)}
                            className="btn btn-outline-danger btn-sm"
                          >
                            <FontAwesomeIcon icon={faTrash} className="me-1" /> Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="alert alert-dark border-secondary text-light">
              No test drives scheduled yet. Visit any vehicle in the{" "}
              <Link to="/" className="text-warning">
                Showroom
              </Link>{" "}
              to book one!
            </div>
          )}
        </div>

        <div>
          <h2 className="luxury-heading fw-bold text-white mb-1">
            <FontAwesomeIcon icon={faReceipt} className="me-2 text-success" />
            Reservation Applications
          </h2>
          <p className="text-light opacity-75">
            Track your vehicle reservation requests and admin approval status.
          </p>

          {visibleOrders?.length > 0 ? (
            <div className="row g-3">
              {visibleOrders.map((order) => (
                <div key={order.id} className="col-md-6">
                  <div className="card car-card">
                    <div className="card-body p-4">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <span className="fw-bold text-white">Reservation #{order.id}</span>
                        <div className="d-flex gap-2 align-items-center">
                          <span className={`badge ${statusBadgeClass(order.status || "Pending")}`}>
                            {order.status || "Pending"}
                          </span>
                          <span className="badge bg-dark border border-secondary text-light">
                            {new Date(order.bookedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <p className="small text-light opacity-75 mb-2">
                        <strong>Buyer:</strong> {order.buyerName} ({order.buyerEmail})
                      </p>
                      <ul className="list-group list-group-flush mb-2">
                        {order.items?.map((item, idx) => (
                          <li
                            key={idx}
                            className="list-group-item bg-transparent text-light border-secondary border-opacity-25 px-0 d-flex justify-content-between small"
                          >
                            <span>
                              {item.title} &times; {item.quantity}
                            </span>
                            <span className="fw-semibold text-warning">
                              {formatINR(item.totalPrice)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="d-flex justify-content-between align-items-center border-top border-secondary border-opacity-50 pt-2">
                        <div>
                          <span className="fw-bold text-white me-2">Total:</span>
                          <span className="fw-bold text-success">{formatINR(order.totalAmount)}</span>
                        </div>
                        {order.status === "Approved" && (
                          <button
                            onClick={() => handlePrintReceipt(order)}
                            className="btn btn-outline-warning btn-sm fw-semibold"
                          >
                            <FontAwesomeIcon icon={faPrint} className="me-1" /> Print Receipt
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="alert alert-dark border-secondary text-light">
              No reservation applications yet.
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default TestDrives;
