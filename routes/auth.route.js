import express from 'express';
import {signUpWithPassword, login, logout, verifySignUpEmailWithOtp} from '../controllers/auth.controller.js';
import {body, checkExact} from "express-validator";

const router = express.Router();

router.post("/signup",[
  // body("email").isEmail().trim(),
  // body("password").isLength({min: 6, max: 30}).trim(),
  // checkExact()
], signUpWithPassword);

router.post("/verify-signup-email-otp", [
  body("email").isEmail().trim(),
  body("otp").isLength({min: 6, max: 6}).trim(),
  checkExact()
], verifySignUpEmailWithOtp);

// router.post("/login", [
//     body("email").isEmail().trim(),
//     body("password").isLength({min: 6, max: 30}).trim(),
//     checkExact()
// ],
// loginInWithEmailPassword);

router.post("/logout", logout);


export default router;