// utils/supabaseClient.js
import { createClient } from '@supabase/supabase-js';
import expressEnv from "../utils/loadEnvironmaneVariables.js";

let instance = null;

const getSupabasePrivateClient = () => {
  if (!instance) {
    instance = createClient(
      expressEnv().SUPABASE_URL, 
      expressEnv().SUPABASE_SERVICE_ROLE_KEY, // Use service role key for backend
      { db: { schema: 'private' } }
    );
  }
  return instance;
};

export default getSupabasePrivateClient;