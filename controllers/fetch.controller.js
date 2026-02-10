import expressEnv from "../utils/loadEnvironmaneVariables.js";
import { createClient } from '@supabase/supabase-js';
import supabaseErrorHandler from "../utils/supabaseErrorHandler.js";

import getSupabasePublicClient from "../lib/supabasePublicClient.js";
import getSupabasePrivateClient from "../lib/supabasePrivateClient.js";

// Initialize Supabase client
const supabase = createClient(expressEnv().SUPABASE_URL, expressEnv().SUPABASE_KEY);

// Function to fetch all packages from Supabase
export const getAllPackages = async (req, res) => {
  try {
    // Fetch data from the 'packages' table
    const { data, error } = await getSupabasePublicClient()
      .from('packages')
      .select('*');

    if (error) {
      throw error;
    }

    // Send the data as JSON
    res.status(200).json(data);
  } catch (error) {
    console.error('Error fetching data from Supabase:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

export const getPackageById = async (req, res) => {
  try {
    const { subRoute } = req.params;
    // Fetch data from the 'packages' table
    const { data, error } = await getSupabasePublicClient()
      .from('packages') // Replace with your Supabase table name
      .select('*') // Modify the select query if needed
      .eq('sub_route', subRoute)
      .single(); // Ensure only one row is returned

    if (error) {
      throw error;
    }

    // Send the data as JSON
    res.status(200).json(data);
  } catch (error) {
    supabaseErrorHandler(res, error)
  }
}

// Function to fetch country data from Supabase
export const getCountryDataFromDB = async (req, res) => {
  try {
    // Fetch data from the 'countries' table
    const { data, error } = await getSupabasePublicClient()
      .from('countries') // Replace with your Supabase table name
      .select('*'); // Modify the select query if needed

    if (error) {
      throw error;
    }

    // Send the data as JSON
    res.status(200).json(data);
  } catch (error) {
    console.error('Error fetching country data from Supabase:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

export const getCountryById = async (req, res) => {
  try {
    const { subRoute } = req.params;

    // Fetch data from the 'countries' table
    const { data: countryData, error: countryError } = await getSupabasePublicClient()
      .from('countries')
      .select('*')
      .eq('sub_route', subRoute)
      .single();

    if (countryError) {
      throw countryError;
    }

    // Fetch meta_data from the 'packages' table
    const { data: packagesData, error: packageError } = await getSupabasePublicClient()
      .from('packages')
      .select('meta_data, sub_route')
      .eq('country_id', countryData.id);

    if (packageError) {
      throw packageError;
    }

    // Combine the data
    const responseData = {
      ...countryData,
      packages: packagesData.map(pkg => ({
        meta_data: pkg.meta_data,
        sub_route: pkg.sub_route
      }))
    };

    // Send the combined data as JSON
    res.status(200).json(responseData);

  } catch (error) {
    supabaseErrorHandler(res, error);
  }
}

// Function to fetch collections data from Supabase
export const getCollectionDataFromDB = async (req, res) => {
  try {
    // Fetch data from the 'collections' table
    const { data, error } = await getSupabasePublicClient()
      .from('collections') // Replace with your Supabase table name
      .select('*'); // Modify the select query if needed

    if (error) {
      throw error;
    }

    // Send the data as JSON
    res.status(200).json(data);
  } catch (error) {
    console.error('Error fetching collections data from Supabase:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// Function to fetch events data by ID from Supabase
export const getEventById = async (req, res) => {
  try {
    const { subRoute } = req.params;

    // Fetch data from the 'events' table
    const { data, error } = await getSupabasePublicClient()
      .from('events')
      .select('event_data')
      .eq('sub_route', subRoute)
      .single();

    if (error) {
      throw error;
    }

    // Send the data as JSON
    res.status(200).json(data);
  } catch (error) {
    console.error('Error fetching event data from Supabase:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

/*

 Return the header route date from the database

*/

export const getHeaderDataFromDB = async (req, res) => {
  try {
    // Fetch data from the 'header' table
    const { data, error } = await getSupabasePublicClient()
      .from('header') // Replace with your Supabase table name
      .select('*'); // Modify the select query if needed

    if (error) {
      throw error;
    }

    // Send the data as JSON
    res.status(200).json(data);
  } catch (error) {
    console.error('Error fetching header data from Supabase:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};