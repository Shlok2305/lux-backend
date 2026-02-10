// utils/supabaseClient.js
import { createClient } from '@supabase/supabase-js';
import expressEnv from "../utils/loadEnvironmaneVariables.js";

let instance = null;

const getSupabasePublicClient = () => {
  if (!instance) {
    instance = createClient(
      expressEnv().SUPABASE_URL, 
      expressEnv().SUPABASE_KEY // Use public role key public endpoints
    );
  }
  return instance;
};

export default getSupabasePublicClient;