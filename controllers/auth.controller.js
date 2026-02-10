import bcrypt from "bcryptjs";
import {validationResult} from "express-validator";
import {generateVerificationToken} from "../utils/generateVerificationToken.js";
import {generateTokenAndSetCookie} from "../utils/generateTokenAndSetCookie.js";
import expressEnv from "../utils/loadEnvironmaneVariables.js";
import { Resend } from 'resend';

import getSupabasePrivateClient from "../lib/supabasePrivateClient.js";

import { createClient } from '@supabase/supabase-js';


const supabase = createClient(expressEnv().SUPABASE_URL, expressEnv().SUPABASE_KEY);
// const supabaseAdmin = createClient(expressEnv().SUPABASE_URL, expressEnv().SUPABASE_SERVICE_ROLE_KEY, {auth: {
//   autoRefreshToken: false,
//   persistSession: false
// }});
const resend = new Resend(expressEnv().RESEND_API_PASSWORD);

export const signUpWithPassword = async(req, res) => {
  const { email, password} = req.body;
  console.log(email, password);
  try {
    // handling validation middleware data
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Check if a user existis with the same email in supabase
    
    const {data:userData, error:userError} = await getSupabasePrivateClient()
      .from('users')
      .select('*')
      .eq('email', email)
      .eq('is_verified', true);
    
    if(userError) {
      console.log(userError, "userErroruserErroruserErroruserError-----------------");
      return res.status(400).json({message: "Something went wrong, Sign In or reset password", success: false});
    }

    if(userData.length) {
      // This is for testing, Security issue, since we tell the user that the email is already present or not. Brute Force?
      return res.status(400).json({message: "Something went wrong. Sign In or reset password", success: false});
    }


    
    const { data:authLink, error:authError } = await getSupabasePrivateClient().auth.admin.generateLink({
      type: 'signup',
      email: email,
      password: password
    })

    if(authError) {
      console.log(authError);
      res.status(400).json({message: "Something went wrong. Sign In or reset password", success: false});
    }
    let isEmailSent=false
    if(authLink?.properties?.action_link && authLink?.properties?.email_otp && authLink?.user?.email) {
      // store the otp in public.users table
        const { data:resendData, error:resendError } = await resend.emails.send({
          from: 'LuxPackers <auth@suyash.cc>',
          to: [authLink?.user?.email],
          subject: 'Signup OTP for LuxPackers',
          html: `<strong>${authLink.properties.email_otp}</strong>`,
        });
        
        if (resendError) {
          res.status(400).json({message: `Could not send email to ${authLink?.user?.email}`, success: false});
        }
        const { data:otpData, error:otpError } = await getSupabasePrivateClient()
        .from('users')
        .update({ sign_up_otp: authLink.properties.email_otp })
        .eq('email', authLink.user.email)
        if(otpError){
          res.status(400).json({message: "Trouble connecting to the users", success: false});
        }

        isEmailSent = true
    }
    if(isEmailSent){
      return res.status(200).json({message: "Signup link sent to email", success: true});
    } else {
      return res.status(400).json({message: "Something went wrong, please try after some time", success: false});
    }
  } catch (error) {
    res.status(400).json({message: "Something went wrong, please try after some time", success: false});
  }
}


export const verifySignUpEmailWithOtp = async(req, res) => {
  const { email, otp } = req.body;
  console.log("here")
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    // Check if a user existis with the same email in supabase
    const {data:userData, error:userError} = await getSupabasePrivateClient()
      .from('users')
      .select('*')
      .eq('email', email);
    
    if(userError) {
      return res.status(400).json({message: "Something went wrong, please try again later", success: false});
    }

    if(!userData.length) {
      // This is for testing, Security issue, since we tell the user that the email is already present or not. Brute Force?
      return res.status(400).json({message: "Account not present. try signing up", success: false});
    }

    // //check supabase for the otp from users table
    // const { data:otpData, error:otpError } = await supabaseAdmin
    // .from('users')
    // .select('sign_up_otp')
    // .eq('email', email)

    // if(otpError) {
    //   res.status(400).json({message: "Something went wrong, please try again later", success: false});
    // }
    // if(otpData.length && otpData[0].sign_up_otp === parseInt(otp)) {
    //   return res.status(200).json({message: "Email verified successfully", success: true});
    // } else {
    //   return res.status(400).json({message: "Invalid OTP", success: false});
    // }

     // Sign in using email and the OTP
     const { error, user } = await getSupabasePrivateClient().auth.verifyOtp({
      email: email,
      token: otp,   // OTP sent by the client
      type: 'signup'  // Or 'email' based on your configuration
      });

      if (error) {
          return res.status(400).json({ error: error.message });
      }

      //update is_verified field to true
      const { data:updateData, error:updateError } = await createClient(
        expressEnv().SUPABASE_URL, 
        expressEnv().SUPABASE_SERVICE_ROLE_KEY, // Use service role key for backend
        { db: { schema: 'private' } }
      )
      .from('users')
      .update({ is_verified: true })
      .eq('email', email)
      if(updateError){
        console.log(updateError, "updateErrorupdateErrorupdateErrorupdateError-----------------")
        res.status(400).json({message: "Email Could not be verified", success: false});
      }



      // // Check if the email is already confirmed (optional)
      // if (user?.confirmed_at) {
      //     return res.status(200).json({ message: 'Email already verified' });
      // }

      // Return success if verification passed
      res.status(200).json({ message: 'Email verified successfully' });
  } catch (error) {
    res.status(400).json({message: "Something went wrong, please try after some time", success: false});
  }
}

// export const loginInWithEmailPassword = async(req, res) => {
//   const { email, password } = req.body;
//   try {
//     const errors = validationResult(req);
//     if (!errors.isEmpty()) {
//       return res.status(400).json({ errors: errors.array() });
//     }
//     // Check if a user existis with the same email in supabase
//     const { email, password } = req.body;

//     // Perform the sign-in using Supabase
//     const { data, error } = await supabase.auth.signInWithPassword({
//       email,
//       password,
//     });

//     if (error) {
//       // Send error response if sign-in fails
//       return res.status(401).json({ message: 'Invalid email or password', error });
//     }

//     // Return session data (including access token)
//     res.status(200).json({
//       message: 'Sign in successful!',
//       session: data.session,  // Contains access token, refresh token, etc.
//       user: data.user,  // Contains user information
//     });
//   } catch (err) {
//     res.status(500).json({ message: 'An error occurred during sign-in', error: err });
//   }
// }





export const login = async(req, res) => {
  res.send("Login route");
};

export const logout = async(req, res) => {
  res.send("Logout route");
}
