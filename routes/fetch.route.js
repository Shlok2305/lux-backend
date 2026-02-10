import express from 'express';
import { getCountryDataFromDB, getAllPackages, getPackageById, getCollectionDataFromDB, getCountryById, getEventById } from '../controllers/fetch.controller.js'; // Controller to handle fetching data from MongoDB

const router = express.Router();

// Endpoint to fetch data from MongoDB
router.get('/collectionData', getCollectionDataFromDB);
router.get('/all-packages', getAllPackages);
router.get('/package/:subRoute', getPackageById);
router.get('/countryData', getCountryDataFromDB);
router.get('/countries/:subRoute', getCountryById);
router.get('/events/:subRoute', getEventById);

export default router;
