import { Router } from "express";

import railTripsRouter from "./trips.js";
import { trainsPage } from "./trains.js";

import {
  processRegisterForm,
  processLoginForm,
  processLogout,
} from "../controllers/users.js";

import { adminDashboard, accountPage } from "./accounts.js";

import {
  homePage,
  aboutPage,
  testErrorPage,
  registerPage,
  loginPage,
} from "./index.js";

import {
  requirePageLogin,
  requirePageRole,
} from "../middleware/auth.js";

import { bookingsAdminPage } from "../controllers/bookings.js";

const router = Router();

// Home page
router.get("/", homePage);

// About page
router.get("/about", aboutPage);

// Trains page
router.get("/trains", trainsPage);

// Registration
router.get("/register", registerPage);
router.post("/register", processRegisterForm);

// Login
router.get("/login", loginPage);
router.post("/login", processLoginForm);

// Logout
router.get("/logout", processLogout);

// Account
router.get("/account", requirePageLogin, accountPage);

// Admin dashboard
router.get(
  "/admin/dashboard",
  requirePageLogin,
  requirePageRole("admin"),
  adminDashboard
);

// Standard user dashboard
router.get(
  ["/dashboard", "/standard-user/dashboard"],
  requirePageLogin,
  (req, res) => {
    res.render("standard-user/dashboard", {
      title: "Dashboard",
      user: req.user || req.session?.user,
    });
  }
);

router.get('/trips-admin', requirePageLogin, requirePageRole('admin'), (req, res) => {
  res.render('trips/admin', {
    title: 'Trips Administration',
    user: req.user || req.session?.user,
  });
});

// Rail trips
router.use('/trips', railTripsRouter);
// Booking administration page
router.get(
  "/booking",
  requirePageLogin,
  requirePageRole("admin"),
  (req, res) => {
    res.render("admin/booking", {
      title: "Booking Admin",
      user: req.user || req.session?.user,
    });
  }
);

// User administration page
router.get(
  "/user",
  requirePageLogin,
  requirePageRole("admin"),
  (req, res) => {
    res.render("admin/user", {
      title: "User Admin",
      user: req.user || req.session?.user,
    });
  }
);

// Rail trips
router.use("/trips", railTripsRouter);

// Test error page
router.get("/500", testErrorPage);

// Bookings administration page
router.get(
  "/bookings",
  requirePageLogin,
  bookingsAdminPage
);

// Keep the previous Week 03 URL working.
router.get(
  "/bookings-admin",
  requirePageLogin,
  bookingsAdminPage
);

// User administration page
router.get(
  "/users-admin",
  requirePageLogin,
  (req, res) => {
    return res.render("users/admin", {
      title: "User Administration",
    });
  }
);

export default router;
