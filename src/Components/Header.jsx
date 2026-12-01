import {
  faCalendarCheck,
  faCar,
  faKey,
  faRightFromBracket,
  faRightToBracket,
  faSliders,
  faUser,
  faUserShield,
  faWarehouse,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Container from "react-bootstrap/Container";
import Nav from "react-bootstrap/Nav";
import Navbar from "react-bootstrap/Navbar";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Badge from "react-bootstrap/Badge";
import { useDispatch, useSelector } from "react-redux";
import { searchProduct } from "../redux/slices/productSlice";
import { logout } from "../redux/slices/authSlice";
import BrandLogo from "./BrandLogo";

function Header({ insideProduct }) {
  const allGarage = useSelector((state) => state.wishlistReducer);
  const allBookings = useSelector((state) => state.cartReducer);
  const auth = useSelector((state) => state.authReducer);
  const { search } = useSelector((state) => state.productReducer.filters);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const userGarageCount =
    auth.role === "user"
      ? allGarage.filter((item) => item.userPhone === auth.phone).length
      : 0;

  const userBookingsCount =
    auth.role === "user"
      ? allBookings.filter((item) => item.userPhone === auth.phone).length
      : 0;

  const navClass = (path) =>
    `text-light text-decoration-none fw-semibold small nav-pill-link ${
      pathname === path ? "active-nav" : ""
    }`;

  const handleLogout = () => {
    dispatch(logout());
    navigate("/login");
  };

  return (
    <Navbar expand="lg" variant="dark" className="fixed-top shadow-sm dealership-nav py-2">
      <Container>
        <Navbar.Brand className="py-0">
          <Link to="/" className="text-decoration-none">
            <BrandLogo size={36} />
          </Link>
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="ms-auto align-items-lg-center gap-2 mt-2 mt-lg-0">
            {insideProduct && (
              <Nav.Item className="me-lg-2">
                <input
                  value={search}
                  onChange={(e) => dispatch(searchProduct(e.target.value))}
                  type="text"
                  className="form-control form-control-sm bg-dark text-white border-secondary"
                  style={{ minWidth: "200px" }}
                  placeholder="Search model, brand, type..."
                />
              </Nav.Item>
            )}
            <Link to="/" className={navClass("/")}>
              <FontAwesomeIcon icon={faCar} className="me-1 text-info" /> Showroom
            </Link>
            <Link to="/test-drives" className={navClass("/test-drives")}>
              <FontAwesomeIcon icon={faCalendarCheck} className="me-1 text-warning" /> Test Drives
            </Link>
            {auth.role === "admin" && (
              <Link to="/manage" className={navClass("/manage")}>
                <FontAwesomeIcon icon={faSliders} className="me-1 text-warning" /> Manage
              </Link>
            )}
            {auth.role !== "admin" && (
              <>
                <Link to="/wishlist" className={navClass("/wishlist")}>
                  <FontAwesomeIcon icon={faWarehouse} className="text-danger me-1" />
                  Dream Garage <Badge bg="danger" pill>{userGarageCount}</Badge>
                </Link>
                <Link
                  to="/cart"
                  className={`${navClass("/cart")} border border-warning border-opacity-50`}
                >
                  <FontAwesomeIcon icon={faKey} className="text-warning me-1" />
                  Reserve <Badge bg="warning" text="dark" pill>{userBookingsCount}</Badge>
                </Link>
              </>
            )}

            {auth.role === "guest" ? (
              <Link to="/login" className="btn btn-warning text-dark btn-sm fw-bold ms-lg-2">
                <FontAwesomeIcon icon={faRightToBracket} className="me-1" /> Login
              </Link>
            ) : (
              <div className="d-flex align-items-center gap-2 ms-lg-2">
                <span className="badge bg-dark border border-warning border-opacity-50 text-warning py-2 px-2">
                  <FontAwesomeIcon
                    icon={auth.role === "admin" ? faUserShield : faUser}
                    className="me-1"
                  />
                  {auth.name}
                </span>
                <button
                  onClick={handleLogout}
                  title="Sign Out"
                  className="btn btn-outline-light btn-sm"
                >
                  <FontAwesomeIcon icon={faRightFromBracket} />
                </button>
              </div>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default Header;
