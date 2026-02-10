
import express from 'express';
import {body, checkExact, query} from "express-validator";

import {generateOrderId, generateNewPaymentId, paymentWebhookVerification, getPaymentStatus} from '../controllers/razorpay.controller.js';
import {checkAuthorization} from "../utils/checkAuthorization.js";

const router = express.Router();

// For Package Form Usage
router.post("/generate-new-payment-id",
 body('soloAmount').isNumeric().withMessage('Invalid Solo amount'),
 body('groupAmount').isNumeric().withMessage('Invalid Group amount'),
 body('packageId').isUUID().withMessage('Invalid packageId'),
 body('canMakePayment').isBoolean().withMessage('Invalid canMakePayment')

 ,generateNewPaymentId);


router.post("/generate-order-id", 
 checkAuthorization, 
 body('userId').isUUID().withMessage('Invalid userId'),
 body('packageId').isUUID().withMessage('Invalid packageId'),
 body('packageType').isIn(['SOLO', 'GROUP']).withMessage('Invalid packageType'),
 body('packageDate').isDate({format: 'YYYY-MM-DD'}).withMessage('Invalid packageDate')
 ,generateOrderId);

router.post("/webhook-verification", paymentWebhookVerification);

router.post("/payment-status",
  body('razorpay_payment_id').isString().withMessage('Invalid razorpayPaymentId'),
  body('razorpay_order_id').isString().withMessage('Invalid razorpay order id'),
  body('razorpay_signature').isString().withMessage('Invalid razorpay signature')
  ,checkAuthorization, getPaymentStatus);


export default router;