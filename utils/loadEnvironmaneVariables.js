import dotenv from 'dotenv';
dotenv.config();

const expressEnv = () => {
  return {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_KEY: process.env.SUPABASE_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  
  
    RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
    RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
    RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET,
    RAZORPAY_WEBHOOK_SECRET_TEST: process.env.RAZORPAY_WEBHOOK_SECRET_TEST,

  
    RESEND_API_PASSWORD: process.env.RESEND_API_PASSWORD,
  }
  
}

export default expressEnv;