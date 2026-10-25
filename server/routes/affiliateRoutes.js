const express = require('express');
const router = express.Router();
const { redirectAffiliate, getAffiliateStats } = require('../controllers/affiliateController');

router.get('/redirect/:productId/:store', redirectAffiliate);
router.get('/stats', getAffiliateStats);

module.exports = router;
