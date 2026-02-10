import expressEnv from "../utils/loadEnvironmaneVariables.js";

import Razorpay from "razorpay";
import crypto from "crypto"; 
import { createClient } from '@supabase/supabase-js';
import {validationResult} from "express-validator";

import getSupabasePrivateClient from "../lib/supabasePrivateClient.js";

import {OrderStatusMapping, RazorpayEventMapping, RazorpayEventsOrder, RazorpayEventReverseMapping, RazoprayWerbookStatusMapping} from "../models/raporPayEnums.js";
import { Resend } from "resend";
import getSupabasePublicClient from "../lib/supabasePublicClient.js";

// Initialize Supabase client
// const supabase = createClient(expressEnv().SUPABASE_URL, expressEnv().SUPABASE_KEY);
const {validateWebhookSignature} = Razorpay;

const resend = new Resend(expressEnv().RESEND_API_PASSWORD);


// const supabaseAdmin = createClient(expressEnv().SUPABASE_URL, expressEnv().SUPABASE_SERVICE_ROLE_KEY, {auth: {
//   autoRefreshToken: false,
//   persistSession: false
// }});
const razorpay = new Razorpay({
  key_id: expressEnv().RAZORPAY_KEY_ID,
  key_secret: expressEnv().RAZORPAY_KEY_SECRET,
});

/*
 * Generate a new payment id
 * endpoint is not supposed to be exposed for the main web app
 * Supposed to be consumed on the package form creation page.
 */

export const generateNewPaymentId = async (req, res) => {
  const { soloAmount, groupAmount, packageId, canMakePayment } = req.body;

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  
  try {
    // Insert new payment data into the 'package_payments' table
    const { data, error } = await getSupabasePrivateClient()
      .from('lux_price_tracker')
      .insert([{ 
        solo_amount: soloAmount,
        group_amount: groupAmount,
        package_id: packageId, 
        can_make_payment: canMakePayment 
      }])
      .select();  // Include the inserted data in the response

    // Check for errors during insertion
    if (error) {
      throw error;
    }

    // Send a success response with the inserted data
    res.status(201).json({ success: true, data });
  } catch (err) {
    res.status(400).json({ message: err.message, success: false });
  }
};


export const generateOrderId = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { packageId, userId, packageType, packageDate } = req.body;

  // Fetch user data from Supabase
  const { data: userData, error: userError } = await getSupabasePrivateClient()
    .from('users')
    .select('*')
    .eq('supa_auth_id', userId)
    .single();

  if (userError || !userData) {
    return res.status(400).json({ message: "User not found", success: false });
  }

  // check if user has first_name, last_name, phone and email assigned, if not return back a 400 with appropriate error message
  if (!userData.first_name || !userData.last_name || !userData.phone || !userData.email) {
    return res.status(400).json({ message: "Please complete your profile, before continuing with purchase ", success: false });
  }

  let packageTypeAmount;
  if(packageType === "SOLO") {
    packageTypeAmount = "solo_amount";
  } else {
    packageTypeAmount = "group_amount";
  }

  // FEtch payment details from lux_price_tracker
  const { data: paymentData, error: paymentError } = await getSupabasePrivateClient()
    .from('lux_price_tracker')
    .select('*')
    .eq('package_id', packageId)
    .single();

    if(paymentError || !paymentData) {
      return res.status(400).json({ message: "Payment data not found", success: false });
    }

    if(paymentData.can_make_payment === false) {
      return res.status(400).json({ message: "Payment not allowed for this package", success: false });
    }

  const amount = paymentData[packageTypeAmount];

  // Dont think this is needed since, we wnat to create another orderId for the same user and same package
  // const { data: existingPayment, error: existingPaymentError } = await supabase
  //   .from('payments')
  //   .select('*')
  //   .eq('supa_auth_id', userId)
  //   .eq('package_id', packageId)
  //   .neq('status', 'Paid')

  // if (existingPaymentError) {
  //   return res.status(400).json({ message: "Error fetching existing payment", success: false });
  // }

  // if (Object.keys(existingPayment).length) {
  //   return res.status(200).json({ data: {orderId: existingPayment[0].order_id, amount: existingPayment[0].amount}, success: true, message: "I am so good" });
  // }
  

  try {
    const options = {
      amount: amount * 100, // amount in the smallest currency unit (paise for INR)
      currency: "INR",
      receipt: `${packageId}`,
      payment_capture: 1,  // auto-capture payments
    };

    // Create an order using Razorpay
    const response = await razorpay.orders.create(options);

    // Prepare payment data for Supabase
    const paymentData = {
      order_id: response.id,
      amount: response.amount,
      amount_paid: response.amount_paid,
      amount_due: response.amount_due,
      currency: response.currency,
      receipt: response.receipt,
      status: OrderStatusMapping[response.status],
      attempts: response.attempts,
      notes: response.notes,
      created_at: new Date(response.created_at * 1000).toISOString(), // Convert timestamp
      supa_auth_id: userId,
      package_id: packageId,
      is_payment_verified: false, // Default verification status
      package_type: packageType,
      package_date: packageDate,
    };

    // Insert payment data into Supabase
    const { data, status, statusText } = await getSupabasePrivateClient()
      .from('payments')
      .insert([paymentData])
      .select()
      
    // Return success response
    res.status(201).json({ success: true, data:  {orderId: data[0].order_id, amount: data[0].amount} });
  } catch (err) {
    res.status(400).json({ message: err.message, success: false });
  }
};


export const paymentWebhookVerification = async (req, res) => {
  const secret = expressEnv().RAZORPAY_WEBHOOK_SECRET_TEST;
  console.log("1-------------------WEBHOOK CALLED")

  const razorPayEventId = req.headers["x-razorpay-event-id"];


  

  const isWebhookValid = validateWebhookSignature(JSON.stringify(req.body), req.headers["x-razorpay-signature"], secret);
  if (isWebhookValid) {
    // Payment is successful
    console.log("2-------------------VALID WEBHOOK payment",req.body.payload.payment )
    console.log("2-------------------VALID WEBHOOK order",req.body.payload.order )
    console.log("3-------------------VALID WEBHOOK TITY TYPE",req.body.event )

    
    //check if the event id is already present in the database in razorpay_identifiers collection, if yes, return a 200 status code
    const { data: existingEvent, error: existingEventError } = await getSupabasePrivateClient() 
      .from('razorpay_identifiers')
      .select('*')
      .eq('event_id', razorPayEventId)

    if (existingEventError) {
      return res.status(400);
    }

    if (Object.keys(existingEvent).length) {
      return res.status(200);
    }

    const razorpayEvent = RazorpayEventReverseMapping[req.body.event];
    let orderId;
    let status;
    let amount_due;
    let amount_paid;
    let attempts;
    let isUnknownEvent = false;
    let eventsUserId=null;
    let eventsPackageId=null;
    switch (razorpayEvent) {
      case RazorpayEventMapping.Captured:
        eventsUserId=req.body.payload.payment.entity.description.split("---")[1];
        eventsPackageId=req.body.payload.payment.entity.description.split("---")[0];
      case RazorpayEventMapping.Authorized:
      case RazorpayEventMapping.Failed:
      case RazorpayEventMapping.Refunded:
        status = RazoprayWerbookStatusMapping[req.body.payload.payment.entity.status];
        orderId = req.body.payload.payment.entity.order_id;
        break;
      case RazorpayEventMapping.Paid:
        status= RazoprayWerbookStatusMapping[req.body.payload.order.entity.status];
        orderId = req.body.payload.order.entity.id;
        amount_due = req.body.payload.order.entity.amount_due;
        amount_paid = req.body.payload.order.entity.amount_paid;
        attempts = req.body.payload.order.entity.attempts;
        break;
      default:
        isUnknownEvent = true;
        break;
    }

    let canEnterEventInDB = false;

    if(isUnknownEvent) {
      //store the req.body in the razorpay_unknown_events collection as a json object 
      const { error } = await getSupabasePrivateClient()
        .from('razorpay_unknown_events')
        .insert([{ event_data: req.body }])
        console.log(error, "4-------------------WEBHOOK DATABASE ERROR");
      
      if (error) {
      }
      canEnterEventInDB = true;
    }


    try {
      // Fetch payment from Supabase by order ID
      const { data: payment, error } = await getSupabasePrivateClient()
        .from('payments')
        .select('*')
        .eq('order_id', orderId)
        console.log( "5-------------------WEBHOOK DATABASE",payment, error,orderId, status)

      if( (RazorpayEventsOrder.indexOf(payment.status) >= RazorpayEventsOrder.indexOf(status)) || (payment.status === RazoprayWerbookStatusMapping.paid && status === RazoprayWerbookStatusMapping.failed)) {
        console.log("6-------------------WEBHOOK DATABASE OOO", RazorpayEventsOrder.indexOf(status), RazorpayEventsOrder.indexOf(payment.status))
        //Event is out of order, an order is already present in the database with a higher status
        return res.status(200);
      }

      if (error || !payment) {
        // If payment is not found, log it to missing payments
        const { error: missingPaymentError } = await getSupabasePrivateClient()
          .from('missing_payments')
          .insert([{ order_id: orderId }]);

        console.log("7-------------------WEBHOOK DATABASE ERROR",missingPaymentError);
        if (missingPaymentError) {
          return res.status(400);
        } else {
          canEnterEventInDB = true;
        }
      } else {
        // Update payment status to verified
        const payloadForPaymentUpdate = {
          status: RazorpayEventMapping[status],
        }
        if(status == RazorpayEventMapping.Paid) {
          payloadForPaymentUpdate.is_payment_verified = true;
          payloadForPaymentUpdate.amount_due = amount_due;
          payloadForPaymentUpdate.amount_paid = amount_paid;
          payloadForPaymentUpdate.attempts = attempts;
        } else if (status == RazorpayEventMapping.Failed) {
          payloadForPaymentUpdate.is_payment_verified = false;
        }
        console.log("8-------------------WEBHOOK DATABASE PAYLOAD",payloadForPaymentUpdate)
        const {data:updatedRecord, error: updateError } = await getSupabasePrivateClient()
          .from('payments')
          .update({ ...payloadForPaymentUpdate })
          .eq('order_id', orderId)
          .select();
          console.log( "9-------------------WEBHOOK DATABASE UPDATE",updatedRecord, updateError)

        if (updateError) {

          return res.status(400);
        } else {
          canEnterEventInDB = true;
        }
      }
    } catch (err) {
      console.log( "10-------------------WEBHOOK DATABASE ERROR",err);
      // return res.status(400).json({ status: "Webhook Error", message: err.message });
    }
    finally {
      // Insert event id in the database
      if (canEnterEventInDB) {
        const { data, error } = await getSupabasePrivateClient()
          .from('razorpay_identifiers')
          .insert([{ event_id: razorPayEventId }])
          .select();
          console.log( "11-------------------WEBHOOK DATABASE ERROR", data, error);


          const { data: userData, error: userError } = await getSupabasePrivateClient()
            .from('users')
            .select('*')
            .eq('supa_auth_id', eventsUserId)
            .single();

          if (userError || !userData) {
            return res.status(400).json({ message: "User not found, could not send booking confirmation email", success: false });
          }

          const { data:packageData, error:packageError } = await getSupabasePublicClient()
            .from('packages') // Replace with your Supabase table name
            .select('*') // Modify the select query if needed
            .eq('id', eventsPackageId)
            .single(); 
          
            if (packageError || !packageData) {
              return res.status(400).json({ message: "Package Details not found. could not send confirmation email", success: false });
            }

            console.log(packageData, "PackageData------1111", userData, "hooka chaka");
          const { data:resendData, error:resendError } = await resend.emails.send({
            from: 'LuxPackers <confirmation@suyash.cc>',
            to: [userData?.email],
            subject: 'Booking Details for ',
            html: `<!DOCTYPE html>
                    <html lang="en">
                    <head>
                      <meta charset="UTF-8">
                      <meta name="viewport" content="width=device-width, initial-scale=1.0">
                      <title>Booking Confirmation</title>
                      <style>
                        body {
                          font-family: Arial, sans-serif;
                          background-color: #f4f4f4;
                          margin: 0;
                          padding: 0;
                        }
                        .container {
                          max-width: 600px;
                          margin: 20px auto;
                          background-color: #ffffff;
                          border-radius: 8px;
                          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
                        }
                        .header {
                          background-color: #2c3e50;
                          padding: 20px;
                          color: white;
                          text-align: center;
                          border-radius: 8px 8px 0 0;
                        }
                        .header h1 {
                          margin: 0;
                        }
                        .content {
                          padding: 20px;
                          color: #333;
                        }
                        .content p {
                          margin: 0 0 10px;
                        }
                        .details {
                          margin-top: 20px;
                          padding: 10px;
                          background-color: #ecf0f1;
                          border-radius: 5px;
                        }
                        .details p {
                          margin: 5px 0;
                        }
                        .cta {
                          text-align: center;
                          padding: 15px;
                          background-color: #3498db;
                          color: white;
                          font-weight: bold;
                          text-decoration: none;
                          border-radius: 5px;
                          display: inline-block;
                          margin-top: 20px;
                        }
                        .cta:hover {
                          background-color: #2980b9;
                        }
                        .footer {
                          background-color: #ecf0f1;
                          padding: 10px;
                          text-align: center;
                          font-size: 12px;
                          color: #7f8c8d;
                        }
                      </style>
                    </head>
                    <body>
                      <div class="container">
                        <div class="header">
                          <h1>Package Name</h1>
                          <p>Tag Line</p>
                        </div>
                        <div class="content">
                          <h2>Hi [Guest Name],</h2>
                          <p>Thank you for booking your trip with us! We're excited to confirm your reservation details.</p>
                          
                          <div class="details">
                            <p><strong>Travel Date</strong> March 15, 2025</p>
                          </div>

                          <p>If you have any questions or need further assistance, feel free to contact us anytime.</p>
                          
                          <a href="https://luxpackers.com/profile?tab=bookings" class="cta">View Your Booking</a>
                        </div>
                        
                        <div class="footer">
                          <p>&copy; 2025 Luxpackers. All rights reserved.</p>
                          <p>If you did not make this booking, please contact us immediately.</p>
                        </div>
                      </div>
                    </body>
                    </html>`,
          });
          
          if (resendError) {
            res.status(400).json({message: `Could not send email to ${authLink?.user?.email}`, success: false});
          }

          

        if (error) {
        }
      }
    }
  }

  res.json({ status: "ok" });
};

export const getPaymentStatus = async (req, res) => {
  //use razorpaysignature, razorpaypaymentid and razorpayorderid from request to verify the status of the payment
  const {razorpay_signature, razorpay_payment_id, razorpay_order_id} = req.body;
  // console.log(req.body, "hmmns")

  const secret = expressEnv().RAZORPAY_KEY_SECRET;
  
  const generatedSignature = crypto.createHmac("sha256", secret).update(razorpay_order_id + "|" + razorpay_payment_id).digest("hex");
  // console.log(generatedSignature, "hmmns222", razorpay_signature)

  if (generatedSignature === razorpay_signature) {
    // Payment is successful
    res.json({ status: "success" });
  } else {
    res.json({ status: "failure" });
  }



};
