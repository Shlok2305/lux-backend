import express from 'express';
import {body, checkExact, query} from "express-validator";
import { getUserProfileById, updateProfileById, getPaymentHistory } from '../controllers/user.controller.js'; // Controller to handle fetching data from MongoDB
import {checkAuthorization} from "../utils/checkAuthorization.js";

const router = express.Router();

router.get('/profile',
  checkAuthorization,
  query('userId').isUUID().withMessage('Invalid userId'),
  getUserProfileById
);
router.post('/update-profile', checkAuthorization, [
  query('userId').isUUID().withMessage('Invalid userId'),
  body("first_name").isLength({min: 1, max: 50}).trim(),
  body("last_name").isLength({min: 1, max: 50}).trim(),
  body("phone").isLength({min: 10, max: 10}).trim(),
  ], updateProfileById
);

router.get('/payment-history',
  checkAuthorization,
  query('userId').isUUID().withMessage('Invalid userId'),
  getPaymentHistory
);

export default router;
