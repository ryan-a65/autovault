import { useState } from "react";
import { FaFacebook, FaInstagram, FaTwitter, FaWhatsapp } from "react-icons/fa";
import { MdEmail } from "react-icons/md";
import { IoCall } from "react-icons/io5";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import BrandLogo from "./BrandLogo";

function Footer() {
  const [email, setEmail] = useState("");

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    Swal.fire({
      title: "Subscribed!",
      text: `We'll send new luxury arrivals to ${email}.`,
      icon: "success",
      timer: 2000,
      showConfirmButton: false,
    });
    setEmail("");
  };

  return (
    <footer
      className="container-fluid text-light p-5 mt-auto border-top border-warning border-opacity-25"
      style={{ background: "rgba(6, 9, 19, 0.96)", backdropFilter: "blur(10px)" }}
    >
      <div className="container">
        <div className="row gy-4">
          <div className="col-lg-4">
            <div className="mb-3">
              <BrandLogo size={38} />
            </div>
            <p className="text-light opacity-75 small lh-lg mb-0">
              Curated luxury, electric, and performance vehicles. Browse our showroom, save
              favorites to your garage, schedule private test drives, and reserve online.
            </p>
          </div>

          <div className="col-lg-2 col-6">
            <h6 className="mb-3 fw-bold text-warning text-uppercase" style={{ letterSpacing: "0.08em" }}>
              Showroom
            </h6>
            <p className="mb-2">
              <Link to="/" className="text-light opacity-75 text-decoration-none footer-link">
                Inventory
              </Link>
            </p>
            <p className="mb-2">
              <Link to="/wishlist" className="text-light opacity-75 text-decoration-none footer-link">
                My Dream Garage
              </Link>
            </p>
            <p className="mb-2">
              <Link to="/cart" className="text-light opacity-75 text-decoration-none footer-link">
                Reservations
              </Link>
            </p>
            <p className="mb-0">
              <Link to="/test-drives" className="text-light opacity-75 text-decoration-none footer-link">
                Test Drives
              </Link>
            </p>
          </div>

          <div className="col-lg-3 col-6">
            <h6 className="mb-3 fw-bold text-warning text-uppercase" style={{ letterSpacing: "0.08em" }}>
              Dealership Hours
            </h6>
            <p className="mb-2 text-light opacity-75 small">Mon - Fri: 9:00 AM - 8:00 PM</p>
            <p className="mb-2 text-light opacity-75 small">Saturday: 10:00 AM - 6:00 PM</p>
            <p className="mb-0 text-light opacity-75 small">Sunday: Private Appointments</p>
          </div>

          <div className="col-lg-3">
            <h6 className="mb-3 fw-bold text-warning text-uppercase" style={{ letterSpacing: "0.08em" }}>
              VIP Arrivals
            </h6>
            <form onSubmit={handleSubscribe} className="d-flex mb-3 gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email for new arrivals"
                className="form-control form-control-sm bg-dark text-white border-secondary"
              />
              <button type="submit" className="btn btn-warning text-dark btn-sm fw-bold px-3">
                Join
              </button>
            </form>
            <div className="d-flex gap-3 fs-5 text-light opacity-75">
              <FaFacebook className="footer-icon" />
              <FaTwitter className="footer-icon" />
              <FaWhatsapp className="footer-icon" />
              <FaInstagram className="footer-icon" />
              <MdEmail className="footer-icon" />
              <IoCall className="footer-icon" />
            </div>
          </div>
        </div>
        <hr className="border-secondary border-opacity-50 my-4" />
        <p className="text-center text-light opacity-75 small mb-0">
          Copyright &copy; {new Date().getFullYear()} AutoVault Motors. Built with React, Redux
          Toolkit &amp; JSON Server.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
