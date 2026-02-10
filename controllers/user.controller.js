import expressEnv from "../utils/loadEnvironmaneVariables.js";
import { createClient } from '@supabase/supabase-js';
import supabaseErrorHandler from "../utils/supabaseErrorHandler.js";
import {validationResult} from "express-validator";
import { RazorpayEventMapping } from "../models/raporPayEnums.js";
import getSupabasePublicClient from "../lib/supabasePublicClient.js";
import getSupabasePrivateClient from "../lib/supabasePrivateClient.js";
// Initialize Supabase client
// const supabase = createClient(expressEnv().SUPABASE_URL, expressEnv().SUPABASE_KEY);

export const getUserProfileById = async (req, res) => {
    // Validate the request
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
  try {

    // supabase.auth.setAuth(accessToken);
    // console.log(req.user, "req.user")
    const { userId } = req.query;
    // Fetch data from the 'packages' table
    const { data, error } = await getSupabasePrivateClient()
      .from('users')
      .select('*')
      .eq('supa_auth_id', userId)
      .single();

    if (error) {
      throw error;
    }

    // Send the data as JSON
    res.status(200).json(data);
  } catch (error) {
    console.log(error, "error1")
    supabaseErrorHandler(res, error)
  }
}

//read the first name, last name, email, phone number, address, city, state, country, zip code, and profile picture and update users table if user exists
export const updateProfileById = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const {first_name, last_name, email, address, phone, postal_code, city, state, country, profile_avatar, send_happy_package } = req.body;
    const { userId } = req.query;

    const updateFields = {};

    // Fetch the user to check if email can be updated
    const { data: existingUser, error: fetchError } = await getSupabasePrivateClient()
      .from('users')
      .select('is_email_verified')
      .eq('supa_auth_id', userId)
      .single();

    if (fetchError) {
      throw fetchError;
    }

    if (existingUser.is_email_verified && email !== undefined) {
      return res.status(400).json({ error: 'Please contact us to update your email' });
    } else {
      if(email !== undefined) updateFields.email = email;
    }

    // Update fields only if they are present in req.body, otherwise keep existing values
    updateFields.first_name = first_name;
    updateFields.last_name = last_name;
    updateFields.phone = phone;
    updateFields.address = address;
    updateFields.postal_code = postal_code;
    if (city !== undefined) updateFields.city = city;
    if (state !== undefined) updateFields.state = state;
    if (country !== undefined) updateFields.country = country;
    if (profile_avatar !== undefined) updateFields.profile_avatar = profile_avatar;
    if (send_happy_package !== undefined) updateFields.send_happy_package = send_happy_package;
    const { data, error } = await getSupabasePrivateClient()
      .from('users')
      .update(updateFields)
      .eq('supa_auth_id', userId)
      .select()


    if (error) {
      throw error;
    }

    // Send the data as JSON
    res.status(200).json(data);
  } catch (error) {
    console.log(error, "error")
    supabaseErrorHandler(res, error)
  }
}

//return payment history of user
export const getPaymentHistory = async (req, res) => {
  try {
    const { userId } = req.query;
    // Fetch amount, amount_paid, amount_due, status,  package_type, send_happy_pacakge from the 'packages' table 
    const { data, error } = await getSupabasePrivateClient()
      .from('payments')
      .select('amount, amount_paid, amount_due, status, package_type, package_date, send_happy_package, booking_reference_number, order_id, package_id')
      .eq('supa_auth_id', userId)
      console.log(data, "qwr-----------------------------------")

    if(data.length === 0) {
      return res.status(200).json([]);
    }

    const {data: packageData, error: packageError}  = await getSupabasePublicClient()
      .from('packages')
      .select('sub_route')
      .eq('id', data[0].package_id)


    if (error) {
      throw error;
    }
    console.log(packageData.sub_route, "111111-----------------------------------")

    const formattedData = data.map(payment => {
      return {
        amount: payment.amount/100,
        amount_paid: payment.amount_paid !== 0 ? payment.amount_paid/100 : 0,
        amount_due: payment.amount_due !== 0 ? payment.amount_due/100 : 0,
        status: payment.status,
        package_type: payment.package_type,
        package_date: payment.package_date,
        send_happy_package: payment.send_happy_package,
        booking_reference_number: payment.booking_reference_number,
        order_id: payment.status !== RazorpayEventMapping.Paid ? payment.order_id : null,
        package_id: payment.package_id,
        package_link: packageData[0].sub_route
      }
    })

    // Send the data as JSON
    res.status(200).json(formattedData);
  } catch (error) {
    console.log(error)
    supabaseErrorHandler(res, error)
  }
}